/* TagTheTop game SDK, version 1.
 *
 * Add this file to a game:
 *   <script src="https://tagthetop.com/sdk/v1/tagthetop.js"></script>
 *
 * Then tell the site three things:
 *   TagTheTop.ready();                         // the game has loaded
 *   TagTheTop.start();                         // a round begins (every round)
 *   TagTheTop.gameOver(12345);                 // the round ended, with a whole-number score
 *
 * Optional:
 *   TagTheTop.setup({ version: '1.2.0' });     // the game's own version, once, before start()
 *   TagTheTop.start({ mode: 'hard' });         // when the game has modes
 *   TagTheTop.gameOver(12345, { stage: 7 });   // extra facts about the round, a small plain object
 *   TagTheTop.onTryAgain(function () {});      // the player pressed "Try again" on the site: start a new round
 *   TagTheTop.onPause(function () {});         // the site asks the game to pause
 *   TagTheTop.onResume(function () {});        // and to carry on
 *
 * The game runs inside a frame on tagthetop.com. This file only passes messages to the page around
 * it. It draws nothing, never talks to the TagTheTop server and holds no keys. The page shows the
 * record popup, sign-up and ranking, and measures the play time itself.
 * Calls are only ever added to this version, never changed or removed.
 */
(function (global) {
  'use strict';
  var FROM_GAME = 'tagthetop-game', FROM_SITE = 'tagthetop-site';
  var listeners = { tryagain: [], pause: [], resume: [] };
  var info = { version: null };

  function text(value, max) { return value == null ? null : String(value).slice(0, max); }
  function send(type, data) {
    var message = { source: FROM_GAME, sdk: 1, type: type };
    for (var k in data) message[k] = data[k];
    if (global.parent && global.parent !== global) global.parent.postMessage(message, '*');
  }
  function on(name) {
    return function (fn) { if (typeof fn === 'function') listeners[name].push(fn); };
  }

  global.addEventListener('message', function (event) {
    var m = event.data;
    if (event.source !== global.parent || !m || m.source !== FROM_SITE || !listeners[m.type]) return;
    listeners[m.type].forEach(function (fn) { try { fn(); } catch (e) { /* one listener must not stop the others */ } });
  });

  global.TagTheTop = {
    sdk: 1,
    setup: function (options) { info.version = text(options && options.version, 20); },
    ready: function () { send('ready', { version: info.version }); },
    start: function (options) { send('start', { version: info.version, mode: text(options && options.mode, 20) }); },
    gameOver: function (score, extra) {
      score = Math.floor(Number(score));
      if (!isFinite(score) || score < 0) throw new Error('TagTheTop.gameOver needs a whole number, 0 or more');
      var facts = null;
      if (extra && typeof extra === 'object') { try { facts = JSON.parse(JSON.stringify(extra)); } catch (e) { facts = null; } }
      send('gameover', { score: score, extra: facts });
    },
    onTryAgain: on('tryagain'),
    onPause: on('pause'),
    onResume: on('resume')
  };
})(window);
