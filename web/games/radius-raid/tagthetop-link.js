// Link between Radius Raid and TagTheTop. Loaded after js/game.js. The game's own files are not
// changed: this file wraps a few of its functions and tells the site when a round starts and ends.
(function () {
  var T = window.TagTheTop, $ = window.$;
  if (!T || !$ || typeof $.setState !== 'function') return;
  T.setup({ version: '1.0.0' });

  // The game frame on TagTheTop has no storage of its own, so the game's saved stats (best score,
  // mute) are kept in memory for this visit instead.
  var hasStorage = true;
  try { window.localStorage.getItem('radiusraid'); } catch (e) { hasStorage = false; }
  if (!hasStorage) {
    var mem = {};
    var shim = {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
      setItem: function (k, v) { mem[k] = String(v); },
      removeItem: function (k) { delete mem[k]; }
    };
    shim.setObject = function (k, v) { this.setItem(k, JSON.stringify(v)); };
    shim.getObject = function (k) { var v = this.getItem(k); return v && JSON.parse(v); };
    shim.removeObject = function (k) { this.removeItem(k); };
    try { Object.defineProperty(window, 'localStorage', { configurable: true, get: function () { return shim; } }); } catch (e) { /* keep the original */ }
  }

  // Rounds: PLAY from the menu or PLAY AGAIN starts one, the game over screen ends it.
  var told = false, setState = $.setState;
  $.setState = function (state) {
    var from = $.state;
    var out = setState.apply(this, arguments);
    if (state === 'play' && (from === 'menu' || from === 'gameover')) { told = false; T.start(); }
    if (state === 'gameover' && !told) {
      told = true;
      T.gameOver(Math.max(0, Math.floor(Number($.score) || 0)), { level: ($.level && $.level.current + 1) || 0, kills: $.kills || 0 });
    }
    // The credits screen links away to js13kgames.com, which would replace the game in its frame.
    if (state === 'credits') {
      for (var i = $.buttons.length - 1; i >= 0; i--) if ($.buttons[i].title === 'JS13KGAMES') $.buttons.splice(i, 1);
    }
    return out;
  };

  T.onTryAgain(function () {
    if ($.state === 'play') return;
    $.reset();
    $.setState('play');
  });
  T.onPause(function () { if ($.state === 'play') $.setState('pause'); });

  // The game is drawn at 800 x 600 (820 x 620 with its frame). Shrink it to fit the frame it is shown
  // in, and map the mouse back to game pixels.
  var fit = function () {
    var wrap = document.getElementById('wrap');
    if (!wrap) return;
    var s = Math.min(1, (window.innerWidth - 16) / 820, (window.innerHeight - 16) / 620);
    wrap.style.transform = s < 1 ? 'scale(' + (Math.floor(s * 1000) / 1000) + ')' : '';
  };
  $.resizecb = function () { fit(); };
  $.mousescreen = function () {
    var r = $.cmg ? $.cmg.getBoundingClientRect() : { left: 0, top: 0, width: $.cw };
    var k = r.width && $.cw ? r.width / $.cw : 1;
    $.mouse.sx = ($.mouse.ax - r.left) / k;
    $.mouse.sy = ($.mouse.ay - r.top) / k;
    $.mouse.x = $.mouse.sx - $.screen.x;
    $.mouse.y = $.mouse.sy - $.screen.y;
  };

  window.addEventListener('load', function () { fit(); T.ready(); });
})();
