// Link between the LittleJS Arcade games and TagTheTop. Loaded after templates/menus.js and before
// each game's own script. The game files are not changed beyond the script and style tags: this
// file wraps a few shared helpers from menus.js.
//   Round start: setPlaying(true).   Round end: the game-over dialog or "game over" menu, which this
//   file does not show; the site's record popup takes its place. Try again reloads the game and
//   presses its PLAY button. The games' own best-score lines and medal menus are left out, since
//   the site keeps the ranking.
(function () {
  'use strict';
  var T = window.TagTheTop;
  if (!T || typeof window.setPlaying !== 'function' || typeof window.createMenu !== 'function') return;
  T.setup({ version: '1.0.0' });

  var inRound = false, told = false, playButton = null;
  var current = function () {
    // the games keep the score in a top-level `score` (Moon Lander: `totalScore`)
    try { if (typeof totalScore === 'number') return totalScore; } catch (e) {}
    try { if (typeof score === 'number') return score; } catch (e) {}
    return 0;
  };
  var end = function (value) {
    if (!inRound || told) return false;
    told = true; inRound = false;
    var n = Math.max(0, Math.floor(Number(value) || 0));
    T.gameOver(n);
    return true;
  };
  var backToTitle = function () {
    try { if (typeof quitToTitleWithCleanup === 'function') { quitToTitleWithCleanup(); return; } } catch (e) {}
    try { quitToTitle(); } catch (e) {}
  };

  var setPlaying = window.setPlaying;
  window.setPlaying = function (p) {
    var was = typeof isPlaying === 'function' ? isPlaying() : false;
    var out = setPlaying.apply(this, arguments);
    if (p && !was) { inRound = true; told = false; T.start(); }
    return out;
  };

  // Menus: no best-score line, no medals or two-player buttons; remember the title's PLAY button.
  var LEAVE_OUT = /^(MEDALS|VERSUS|2 PLAYERS?|TWO PLAYERS?)$/i;
  var createMenu = window.createMenu;
  window.createMenu = function (cfg) {
    if (cfg && Array.isArray(cfg.items)) {
      cfg.items = cfg.items.filter(function (it) {
        if (!it) return false;
        // best-score lines only come out of the title menu; other menus may still look them up by id
        if (cfg.id === 'title' && (it.id === 'bestLabel' || it.id === 'bestScore' || (typeof it.text === 'string' && /^best\b/i.test(it.text)))) return false;
        if (typeof it.label === 'string' && LEAVE_OUT.test(it.label.trim())) return false;
        return true;
      });
      if (cfg.id === 'title') {
        var play = cfg.items.filter(function (it) { return it.type === 'button' && (it.id === 'play' || /^PLAY$/i.test(String(it.label || '').trim())); })[0];
        if (play && typeof play.onClick === 'function') {
          // A game that starts its round without setPlaying (Free Throw) still starts one here.
          var onPlay = play.onClick;
          play.onClick = function () {
            var out = onPlay.apply(this, arguments);
            if (!inRound) { inRound = true; told = false; T.start(); }
            return out;
          };
          playButton = play.onClick;
        }
      }
    }
    return createMenu.apply(this, arguments);
  };
  if (typeof window.createTitleMenu === 'function') {
    var createTitleMenu = window.createTitleMenu;
    window.createTitleMenu = function (cfg) { if (cfg) { cfg.showBest = false; cfg.playGlow = false; } return createTitleMenu.apply(this, arguments); };
  }

  // Round end, path 1: the shared GAME OVER dialog.
  if (typeof window.showGameOverDialog === 'function') {
    var showGameOverDialog = window.showGameOverDialog;
    window.showGameOverDialog = function (opts) {
      opts = opts || {};
      if (end(typeof opts.score === 'number' ? opts.score : current())) {
        if (typeof opts.onContinue === 'function') { try { opts.onContinue(); } catch (e) { backToTitle(); } } else backToTitle();
        return;
      }
      return showGameOverDialog.apply(this, arguments);
    };
  }
  // Round end, path 2: a game's own "game over" menu.
  var showMenu = window.showMenu;
  window.showMenu = function (id) {
    if (/^game ?over$/i.test(String(id)) && end(current())) { backToTitle(); return; }
    return showMenu.apply(this, arguments);
  };

  // The game screens in TagTheTop colors and type: the night-ink background where a game shows
  // its clear color, and the display face for score and HUD text. HUD "best" lines are left out.
  var INK = '#17142b', FONT = '"Bagel Fat One", "Pretendard Variable", sans-serif';
  var paint = function () {
    try { if (typeof setCanvasClearColor === 'function' && typeof Color === 'function') setCanvasClearColor(new Color().setHex(INK)); } catch (e) {}
    try { if (typeof setFontDefault === 'function') setFontDefault(FONT); } catch (e) {}
  };
  ['drawTextScreen', 'drawText'].forEach(function (name) {
    var fn = window[name];
    if (typeof fn !== 'function') return;
    window[name] = function (text, pos, size, color, lineWidth, lineColor, textAlign, font) {
      if (typeof text === 'string' && /^\s*best\b/i.test(text)) return;
      var args = Array.prototype.slice.call(arguments);
      while (args.length < 8) args.push(undefined);
      args[7] = FONT;
      return fn.apply(this, args);
    };
  });

  // Try again: a fresh page, straight into a new round.
  T.onTryAgain(function () { location.replace(location.pathname + '?play=1'); });
  T.onPause(function () {
    try { if (inRound && typeof getMenu === 'function' && getMenu('pause') && !isMenuVisible()) showMenu('pause'); } catch (e) {}
  });

  var autoplay = /[?&]play=1(&|$)/.test(location.search);
  var waited = 0;
  var whenReady = setInterval(function () {
    waited++;
    var title = typeof getMenu === 'function' ? getMenu('title') : null;
    if (!title && waited < 200) return;
    clearInterval(whenReady);
    paint();
    // credit line, as the MIT license asks for the notice to travel with the game
    var credit = document.createElement('p');
    credit.className = 'ttt-credit';
    credit.innerHTML = 'Game by <a href="https://github.com/KilledByAPixel/LittleJSArcade" target="_blank" rel="noopener">Frank Force</a> (LittleJS Arcade), MIT license';
    document.body.appendChild(credit);
    T.ready();
    if (autoplay && playButton) {
      try { hideMenu('title'); } catch (e) {}
      playButton();
    }
  }, 100);
})();
