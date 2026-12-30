/* Socially Middle East — renders editable content (managed in /SociallyAdmin) */
(function () {
  var V = '?v=' + Date.now();   // always read the latest saved content
  function get(path) {
    return fetch('content/' + path + V, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function safeUrl(u) { u = String(u || '').trim(); return /^(https?:\/\/|\/|\.\/|\.\.\/|assets\/|mailto:|tel:)/i.test(u) || /^[\w.-]+\.(png|jpe?g|webp|gif|svg|html)$/i.test(u) ? u : ''; }
  function pick(o, path) { return path.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function fmtDate(d) { var p = String(d || '').split('-'); return p.length === 3 ? (+p[2]) + ' ' + MONTHS[+p[1] - 1] + ' ' + p[0] : esc(d); }

  // Tiny, safe formatting: **bold**, *italic*, [link](url), "## heading", "- list", blank line = new paragraph
  function rich(text) {
    var blocks = String(text || '').replace(/\r/g, '').split(/\n{2,}/);
    function inline(s) {
      return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, t, u) { var su = safeUrl(u.replace(/&amp;/g, '&')); return su ? '<a href="' + esc(su) + '">' + t + '</a>' : t; });
    }
    function block(b) {
      b = b.trim(); if (!b) return '';
      var m = /^##\s+([^\n]*)\n([\s\S]+)$/.exec(b);
      if (m) return block('## ' + m[1]) + block(m[2]);
      if (/^##\s+/.test(b)) return '<h3>' + inline(b.replace(/^##\s+/, '')) + '</h3>';
      var lines = b.split('\n');
      if (lines.every(function (l) { return /^\s*-\s+/.test(l); }))
        return '<ul>' + lines.map(function (l) { return '<li>' + inline(l.replace(/^\s*-\s+/, '')) + '</li>'; }).join('') + '</ul>';
      return '<p>' + lines.map(inline).join('<br>') + '</p>';
    }
    return blocks.map(block).join('');
  }
  window.SociallyRich = rich;

  // ---------- site text & contact ----------
  get('site.json').then(function (site) {
    document.querySelectorAll('[data-cms]').forEach(function (el) {
      var v = pick(site, el.getAttribute('data-cms'));
      if (typeof v === 'string' && v.trim()) el.textContent = v;
    });
    document.querySelectorAll('[data-cms-rich]').forEach(function (el) {
      var v = pick(site, el.getAttribute('data-cms-rich'));
      if (typeof v === 'string' && v.trim()) el.innerHTML = rich(v);
    });
    var im = site.images || {};
    document.querySelectorAll('[data-cms-img]').forEach(function (el) {
      var u = safeUrl(pick(site, el.getAttribute('data-cms-img')));
      if (u) { el.removeAttribute('srcset'); el.src = u; el.style.visibility = ''; }
    });
    var c = site.contact || {};
    if (c.phone) document.querySelectorAll('[data-cms-tel]').forEach(function (a) { a.textContent = c.phone; a.setAttribute('href', 'tel:' + c.phone.replace(/[^\d+]/g, '')); });
    if (c.email) document.querySelectorAll('[data-cms-email]').forEach(function (a) { a.textContent = c.email; a.setAttribute('href', 'mailto:' + c.email); });
  }).catch(function () {});

  // ---------- customers ----------
  var cust = document.querySelectorAll('[data-cms-customers]');
  if (cust.length) get('customers.json').then(function (list) {
    var html = (list || []).filter(function (c) { return c && c.name && c.visible !== false; }).map(function (c) {
      var logo = safeUrl(c.logo), url = safeUrl(c.url);
      if (url && !/^(https?:|\/|\.)/i.test(url) && /\.[a-z]{2,}$/i.test(url)) url = 'https://' + url;
      var tag = url ? 'a' : 'div', attrs = url ? ' href="' + esc(url) + '" target="_blank" rel="noopener"' : '';
      return '<' + tag + attrs + ' class="client">' + (logo ? '<img src="' + esc(logo) + '" alt="' + esc(c.name) + '" loading="lazy">' : '<b>' + esc(c.name) + '</b>') +
        '<small>' + esc(c.label || '') + '</small></' + tag + '>';
    }).join('');
    cust.forEach(function (box) {
      var keep = box.querySelector('[data-cms-keep]');
      box.innerHTML = html; if (keep) box.appendChild(keep);
    });
  }).catch(function () {});

  // ---------- news ----------
  function card(n) {
    var img = safeUrl(n.image);
    return '<a class="news-card" href="news.html?id=' + encodeURIComponent(n.id) + '">' +
      (img ? '<div class="news-media"><img class="cover" src="' + esc(img) + '" alt="" loading="lazy"></div>' : '<div class="news-media empty">Socially news</div>') +
      '<time>' + fmtDate(n.date) + '</time><h3>' + esc(n.title) + '</h3><p>' + esc(n.summary || '') + '</p>' +
      '<span class="more">Read more <svg class="ar" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4-5 5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span></a>';
  }
  var latest = document.querySelectorAll('[data-cms-news-latest]'), listEl = document.querySelector('[data-cms-news-list]'), postEl = document.querySelector('[data-cms-news-post]');
  if (latest.length || listEl || postEl) get('news.json').then(function (all) {
    var news = (all || []).filter(function (n) { return n && n.title && n.published !== false; }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    latest.forEach(function (box) {
      var sec = box.closest('section');
      if (!news.length) { if (sec) sec.style.display = 'none'; return; }
      if (sec) sec.style.display = '';
      box.innerHTML = news.slice(0, 3).map(card).join('');
    });
    var id = new URLSearchParams(location.search).get('id');
    if (postEl && id) { postEl.closest('.sec') && postEl.closest('.sec').classList.remove('pt0'); postEl.closest('.sec') && (postEl.closest('.sec').style.paddingTop = '120px');
      var n = news.filter(function (x) { return x.id === id; })[0];
      if (listEl) listEl.style.display = 'none';
      if (!n) { postEl.innerHTML = '<p class="muted">This article could not be found. <a href="news.html">See all news</a></p>'; return; }
      document.title = n.title + ' — Socially Middle East';
      var img = safeUrl(n.image);
      postEl.innerHTML = '<a class="link" href="news.html">← All news</a>' +
        '<time style="display:block;margin-top:28px;color:var(--mut)">' + fmtDate(n.date) + '</time>' +
        '<h1>' + esc(n.title) + '</h1>' + (img ? '<img src="' + esc(img) + '" alt="">' : '') +
        '<div class="prose">' + rich(n.body) + '</div>';
      var head = document.querySelector('.pagehead'); if (head) head.style.display = 'none';
      postEl.style.display = '';
      var crumb = document.querySelector('[data-cms-news-crumb]'); if (crumb) crumb.style.display = 'none';
      return;
    }
    if (listEl) listEl.innerHTML = news.length ? news.map(card).join('') : '<p class="muted">No news yet — check back soon.</p>';
  }).catch(function () { if (listEl) listEl.innerHTML = '<p class="muted">News could not be loaded right now.</p>'; });
})();
