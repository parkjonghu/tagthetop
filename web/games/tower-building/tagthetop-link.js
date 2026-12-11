// Link between Tower Building and TagTheTop. Loaded after dist/main.js and before the page's own
// script. The game's code is not changed: this file wraps the options the page passes to
// TowerGame and tells the site when a round starts and ends.
(function () {
  var T = window.TagTheTop, make = window.TowerGame;
  if (!T || typeof make !== 'function') return;
  T.setup({ version: '1.0.0' });

  // The game tries to start its music as soon as it loads. Browsers refuse sound before the first
  // click, so that try fails with an error; it is harmless, and the music starts with the Start button.
  var play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    var out = play.apply(this, arguments);
    if (out && typeof out.catch === 'function') out.catch(function () {});
    return out;
  };

  var score = 0, floors = 0, told = false, started = false;

  window.TowerGame = function (option) {
    option = option || {};
    var setScore = option.setGameScore, setSuccess = option.setGameSuccess, setFailed = option.setGameFailed;
    option.setGameScore = function (s) { score = s; if (setScore) return setScore.apply(this, arguments); };
    option.setGameSuccess = function (s) { floors = s; if (setSuccess) return setSuccess.apply(this, arguments); };
    option.setGameFailed = function (f) {
      var out = setFailed ? setFailed.apply(this, arguments) : undefined;
      // Three missed blocks end the round.
      if (f >= 3 && started && !told) { told = true; T.gameOver(Math.max(0, Math.floor(Number(score) || 0)), { floors: floors }); }
      return out;
    };
    return make(option);
  };

  // A round starts with the Start button. The game has no restart of its own: its Replay button reloads
  // the page, and so does the site's Try again, which then starts the next round straight away.
  var startBtn = document.getElementById('start');
  if (startBtn) startBtn.addEventListener('click', function () {
    if (started) return;
    started = true; told = false; score = 0; floors = 0;
    T.start();
  });
  T.onTryAgain(function () { location.replace(location.pathname + '?play=1'); });

  var autoplay = /[?&]play=1(&|$)/.test(location.search);
  var waitForLanding = setInterval(function () {
    var landing = document.querySelector('.landing');
    if (!landing || getComputedStyle(landing).display === 'none') return;
    clearInterval(waitForLanding);
    T.ready();
    if (autoplay && startBtn) startBtn.click();
  }, 150);
})();
