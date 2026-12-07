// TagTheTop prototype: sample data only. No scores are saved.
(function () {
  // Hall of Fame: filter boards by genre
  var filter = document.querySelector('.t-tabs[data-filter]');
  if (filter) {
    filter.addEventListener('click', function (e) {
      var tab = e.target.closest('button[role="tab"]');
      if (!tab) return;
      filter.querySelectorAll('button[role="tab"]').forEach(function (b) {
        b.setAttribute('aria-selected', b === tab ? 'true' : 'false');
      });
      var genre = tab.getAttribute('data-genre');
      document.querySelectorAll('[data-board]').forEach(function (board) {
        board.hidden = genre !== 'All' && board.getAttribute('data-genre') !== genre;
      });
    });
  }
  // Share screen: card format tabs (visual only)
  document.querySelectorAll('.t-tabs:not([data-filter])').forEach(function (tabs) {
    tabs.addEventListener('click', function (e) {
      var tab = e.target.closest('button[role="tab"]');
      if (!tab) return;
      tabs.querySelectorAll('button[role="tab"]').forEach(function (b) {
        b.setAttribute('aria-selected', b === tab ? 'true' : 'false');
      });
    });
  });
  // Home: promotions advance on their own, pause while the pointer or focus is on them, and can be swiped
  var promo = document.querySelector('.t-promo');
  if (promo) {
    var radios = Array.prototype.slice.call(promo.querySelectorAll('input[name="promo"]'));
    var go = function (step) {
      var i = radios.findIndex(function (r) { return r.checked; });
      radios[(i + step + radios.length) % radios.length].checked = true;
    };
    var paused = false;
    ['mouseenter', 'focusin'].forEach(function (ev) { promo.addEventListener(ev, function () { paused = true; }); });
    ['mouseleave', 'focusout'].forEach(function (ev) { promo.addEventListener(ev, function () { paused = false; }); });
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!calm) setInterval(function () { if (!paused && !document.hidden) go(1); }, 6000);
    var startX = null;
    promo.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
    promo.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX; startX = null;
      if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
    });
  }
  // Share screen: the chosen network sets the shape of the preview images
  var pick = document.getElementById('sns-pick');
  var share = document.querySelector('.t-share');
  if (pick && share) {
    var apply = function () { share.setAttribute('data-sns', pick.value); };
    pick.addEventListener('change', apply);
    apply();
  }
  // Game page: the record popup can be closed
  var popup = document.querySelector('form[data-popup]');
  if (popup) {
    popup.addEventListener('submit', function (e) { e.preventDefault(); });
    var close = popup.querySelector('button[aria-label="Close"]');
    if (close) close.addEventListener('click', function () { (popup.closest('.t-pop') || popup).hidden = true; });
    // labels that act as buttons also answer to the keyboard
    document.querySelectorAll('label[role="button"]').forEach(function (l) {
      l.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); l.click(); } });
    });
  }
})();
