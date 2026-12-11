// Link between 2048 and TagTheTop. The game's own files are not changed: this file wraps three of
// its functions, runs the start screen in index.html, and tells the site when a round starts and
// ends. Loaded after game_manager.js and before application.js.
(function () {
  var T = window.TagTheTop;
  if (!T || !window.GameManager) return;
  T.setup({ version: '1.0.0' });

  var manager = null, told = false, first = true, started = false;
  var setup = GameManager.prototype.setup, actuate = GameManager.prototype.actuate, move = GameManager.prototype.move;

  // The first board waits behind a start screen; a round starts with PLAY (or the site's Try again).
  GameManager.prototype.setup = function () {
    manager = this; told = false;
    if (first) { first = false; T.ready(); }
    if (started) T.start();
    return setup.apply(this, arguments);
  };
  GameManager.prototype.move = function () {
    if (!started) return;
    return move.apply(this, arguments);
  };
  var screen = document.querySelector('[data-ttt-start]'), playBtn = document.querySelector('[data-ttt-play]');
  var begin = function () {
    if (started) return;
    started = true; told = false;
    if (screen) screen.hidden = true;
    T.start();
  };
  if (playBtn) {
    playBtn.addEventListener('click', begin);
    window.addEventListener('load', function () { playBtn.focus(); });
  }

  GameManager.prototype.actuate = function () {
    var out = actuate.apply(this, arguments);
    if (this.over && !told) {
      told = true;
      var top = 0;
      this.grid.eachCell(function (x, y, tile) { if (tile && tile.value > top) top = tile.value; });
      T.gameOver(this.score, { maxTile: top, won: !!this.won });
    }
    return out;
  };

  T.onTryAgain(function () {
    if (!started) { started = true; if (screen) screen.hidden = true; }
    if (manager) manager.restart();
  });

  // The game is laid out 500px wide and taller than a 16:9 frame. Shrink it to fit the frame it is shown in.
  var PAD = 12;
  var fit = function () {
    var box = document.querySelector('.container');
    if (!box) return;
    box.style.zoom = '';
    var scale = Math.min(1, (window.innerHeight - PAD * 2) / box.offsetHeight, (window.innerWidth - PAD * 2) / box.offsetWidth);
    box.style.zoom = scale < 1 ? String(Math.floor(scale * 1000) / 1000) : '';
  };
  window.addEventListener('resize', fit);
  window.addEventListener('load', fit);
  fit();
})();
