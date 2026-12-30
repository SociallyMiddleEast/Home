/* Socially Middle East — header, menu, theme, demo previews, contact form */
(function () {
  var root = document.documentElement;
  if (/[?&]embed=1/.test(location.search)) root.classList.add('embed');

  // light / dark
  document.querySelectorAll('.theme').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', t);
      try { localStorage.setItem('sme-theme', t); } catch (e) {}
    });
  });

  // header turns solid once the photo has scrolled under it
  var hd = document.querySelector('.hd.over');
  if (hd) {
    var onScroll = function () { hd.classList.toggle('solid', window.scrollY > 40 || hd.classList.contains('menu-open')); };
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
  }

  // mobile menu
  var btn = document.querySelector('.menu'), nav = document.getElementById('nav');
  if (btn && nav) {
    var set = function (open) {
      nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', open);
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      var h = btn.closest('.hd'); h.classList.toggle('menu-open', open);
      if (h.classList.contains('over')) h.classList.toggle('solid', open || window.scrollY > 40);
    };
    btn.addEventListener('click', function () { set(!nav.classList.contains('open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 1060) set(false); });
  }

  // live demo previews: draw the 1440×900 app scaled to its frame
  var frames = document.querySelectorAll('.device-screen');
  function fit() { frames.forEach(function (s) { var f = s.querySelector('iframe'); if (f) f.style.transform = 'scale(' + (s.clientWidth / 1440) + ')'; }); }
  if (frames.length) { fit(); if (window.ResizeObserver) { var ro = new ResizeObserver(fit); frames.forEach(function (s) { ro.observe(s); }); } else window.addEventListener('resize', fit); }

  // a photo that fails to load leaves the dark ground, not a broken icon
  document.querySelectorAll('img').forEach(function (i) {
    i.addEventListener('error', function () { i.style.visibility = 'hidden'; }, { once: true });
  });

  // contact form → FormSubmit (delivers to the inbox in the form's action)
  var form = document.getElementById('contact-form');
  if (form && window.fetch) {
    var status = document.getElementById('form-status');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var b = form.querySelector('button[type=submit]');
      b.disabled = true; b.setAttribute('aria-busy', 'true');
      status.className = ''; status.textContent = 'Sending…';
      var data = new FormData(form);
      var picks = data.getAll('interest'); data.delete('interest'); if (picks.length) data.append('interested_in', picks.join(', '));
      fetch(form.action.replace('formsubmit.co/', 'formsubmit.co/ajax/'), { method: 'POST', headers: { Accept: 'application/json' }, body: data })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (!res.ok || String(res.j.success) === 'false') throw new Error(res.j.message || 'Failed');
          status.className = 'ok'; status.textContent = 'Thank you — your request was sent. We’ll be in touch soon.';
          form.reset();
        })
        .catch(function () {
          status.className = 'err';
          status.textContent = 'Sorry, that didn’t go through. Please email info@sociallymiddleeast.com or call +961 70 234 138.';
        })
        .then(function () { b.disabled = false; b.removeAttribute('aria-busy'); });
    });
  }
})();
