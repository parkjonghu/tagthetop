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
  // Game page: the record popup can be closed
  var popup = document.querySelector('form[data-popup]');
  if (popup) {
    popup.addEventListener('submit', function (e) { e.preventDefault(); });
    var close = popup.querySelector('button[aria-label="Close"]');
    if (close) close.addEventListener('click', function () { popup.hidden = true; });
  }
})();
