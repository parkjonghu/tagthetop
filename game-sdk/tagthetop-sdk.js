/* TagTheTop game SDK. Add this file to a game, then:
 *
 *   TagTheTop.gameOver(12345);            // when a round ends, with a whole-number score
 *   TagTheTop.onTryAgain(function () {}); // the player pressed "Try again" on the site
 *
 * The game runs inside a frame on tagthetop.com. The SDK only passes messages to the page
 * around it; it never talks to the TagTheTop server and holds no keys.
 */
(function (global) {
  'use strict';
  var SOURCE = 'tagthetop-game';
  var listeners = [];

  function send(type, data) {
    var message = { source: SOURCE, type: type };
    for (var k in data) message[k] = data[k];
    if (global.parent && global.parent !== global) global.parent.postMessage(message, '*');
    // Same-page fallback, for games hosted on the site itself.
    else if (global.tagTheTop && type === 'gameover') global.tagTheTop.gameOver(data.score);
  }

  global.addEventListener('message', function (event) {
    var m = event.data;
    if (!m || m.source !== 'tagthetop-site') return;
    if (m.type === 'tryagain') listeners.forEach(function (fn) { fn(); });
  });

  global.TagTheTop = {
    version: '1.0.0',
    ready: function () { send('ready', {}); },
    gameOver: function (score) {
      score = Math.floor(Number(score));
      if (!isFinite(score) || score < 0) throw new Error('TagTheTop.gameOver needs a whole number, 0 or more');
      send('gameover', { score: score });
    },
    onTryAgain: function (fn) { if (typeof fn === 'function') listeners.push(fn); },
  };
})(window);
