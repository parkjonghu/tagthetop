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
    var pop = popup.closest('.t-pop') || popup;
    var shareBox = document.getElementById('pop-share');
    if (close) close.addEventListener('click', function () { pop.hidden = true; });
    var game = document.querySelector('[data-game]');
    if (game) {
      // Block Stack: a small falling-block game drawn on canvas
      var dpr = window.devicePixelRatio || 1;
      var prep = function (c, w, h) {
        c.style.width = w + 'px'; c.style.height = h + 'px';
        c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
        var x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); return x;
      };
      var CELL = 26, W = 10, H = 20, THRONE = 212300;
      var bx = prep(game.querySelector('[data-board]'), W * CELL, H * CELL);
      var hx = prep(game.querySelector('[data-hold]'), 118, 64);
      var nx = prep(game.querySelector('[data-next]'), 118, 196);
      var COLORS = { I: '#2ee6d6', O: '#ffd23f', T: '#7b5cff', S: '#b6f23a', Z: '#ff3d8b', J: '#5aa9ff', L: '#ff9f43' };
      var SHAPES = { I: [[0, 1], [1, 1], [2, 1], [3, 1]], O: [[1, 0], [2, 0], [1, 1], [2, 1]], T: [[1, 0], [0, 1], [1, 1], [2, 1]], S: [[1, 0], [2, 0], [0, 1], [1, 1]], Z: [[0, 0], [1, 0], [1, 1], [2, 1]], J: [[0, 0], [0, 1], [1, 1], [2, 1]], L: [[2, 0], [0, 1], [1, 1], [2, 1]] };
      var g = function (sel) { return game.querySelector(sel); };
      var scoreEl = g('[data-g-score]'), linesEl = g('[data-g-lines]'), levelEl = g('[data-g-level]');
      var msg = g('[data-g-msg]'), msgTitle = g('[data-g-title]'), msgSub = g('[data-g-sub]'), msgKey = g('[data-g-key]');
      var startBtn = g('[data-g-start]'), pauseBtn = g('[data-g-pause]'), restartBtn = g('[data-g-restart]');
      var board, cur = null, queue, bag, hold, held, score, lines, b2b, best = 0, state = 'ready', acc = 0, last = 0;
      var empty = function () { var b = []; for (var y = 0; y < H; y++) { var r = []; for (var x = 0; x < W; x++) r.push(null); b.push(r); } return b; };
      var pick = function () {
        if (!bag.length) {
          bag = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
          for (var i = bag.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = bag[i]; bag[i] = bag[j]; bag[j] = t; }
        }
        return bag.pop();
      };
      var make = function (t) { return { t: t, c: SHAPES[t].map(function (p) { return [p[0], p[1]]; }), x: 3, y: t === 'I' ? -1 : 0 }; };
      var fits = function (c, x, y) {
        for (var i = 0; i < c.length; i++) {
          var cx = x + c[i][0], cy = y + c[i][1];
          if (cx < 0 || cx >= W || cy >= H) return false;
          if (cy >= 0 && board[cy][cx]) return false;
        }
        return true;
      };
      var level = function () { return Math.floor(lines / 10) + 1; };
      var speed = function () { return Math.max(90, 800 - (level() - 1) * 70); };
      var stats = function () { scoreEl.textContent = score.toLocaleString('en-US'); linesEl.textContent = lines; levelEl.textContent = level(); };
      var showMsg = function (title, sub, btn) {
        msg.hidden = false; msgTitle.textContent = title; msgSub.textContent = sub;
        startBtn.hidden = !btn; msgKey.hidden = !btn; if (btn) startBtn.textContent = btn;
      };
      var spawn = function () {
        cur = make(queue.shift()); queue.push(pick()); held = false;
        if (!fits(cur.c, cur.x, cur.y)) over();
      };
      var move = function (dx, dy) { if (fits(cur.c, cur.x + dx, cur.y + dy)) { cur.x += dx; cur.y += dy; return true; } return false; };
      var turn = function (dir) {
        if (cur.t === 'O') return;
        var n = cur.t === 'I' ? 4 : 3;
        var c = cur.c.map(function (p) { return dir > 0 ? [n - 1 - p[1], p[0]] : [p[1], n - 1 - p[0]]; });
        var kicks = [0, -1, 1, -2, 2];
        for (var i = 0; i < kicks.length; i++) { if (fits(c, cur.x + kicks[i], cur.y)) { cur.c = c; cur.x += kicks[i]; return; } }
      };
      var lock = function () {
        var top = false;
        cur.c.forEach(function (p) { var cx = cur.x + p[0], cy = cur.y + p[1]; if (cy < 0) top = true; else board[cy][cx] = cur.t; });
        if (top) { over(); return; }
        var n = 0;
        for (var y = H - 1; y >= 0; y--) {
          if (board[y].every(function (v) { return v; })) {
            board.splice(y, 1); var r = []; for (var x = 0; x < W; x++) r.push(null); board.unshift(r); n++; y++;
          }
        }
        if (n) { score += [0, 100, 300, 500, 800][n] + (b2b ? 50 : 0); b2b = true; lines += n; } else b2b = false;
        stats(); acc = 0; spawn();
      };
      var drop = function () { var d = 0; while (move(0, 1)) d++; score += d * 2; stats(); lock(); };
      var keep = function () {
        if (held) return;
        var t = cur.t;
        if (hold) cur = make(hold); else { cur = make(queue.shift()); queue.push(pick()); }
        hold = t; held = true; acc = 0;
      };
      var cell = function (x, px, py, s, color, ghost) {
        x.beginPath();
        if (x.roundRect) x.roundRect(px + 1, py + 1, s - 2, s - 2, Math.max(2, s / 6)); else x.rect(px + 1, py + 1, s - 2, s - 2);
        if (ghost) { x.setLineDash([3, 3]); x.lineWidth = 1.5; x.strokeStyle = 'rgba(23, 20, 43, 0.45)'; x.stroke(); x.setLineDash([]); return; }
        x.fillStyle = color; x.fill(); x.lineWidth = 2; x.strokeStyle = '#17142b'; x.stroke();
      };
      var mini = function (x, t, cx, cy, s) {
        var c = SHAPES[t], minx = 9, maxx = -9, miny = 9, maxy = -9;
        c.forEach(function (p) { minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]); miny = Math.min(miny, p[1]); maxy = Math.max(maxy, p[1]); });
        var ox = cx - (maxx - minx + 1) * s / 2, oy = cy - (maxy - miny + 1) * s / 2;
        c.forEach(function (p) { cell(x, ox + (p[0] - minx) * s, oy + (p[1] - miny) * s, s, COLORS[t]); });
      };
      var render = function () {
        bx.clearRect(0, 0, W * CELL, H * CELL);
        bx.lineWidth = 1; bx.strokeStyle = '#efecf9';
        for (var i = 1; i < W; i++) { bx.beginPath(); bx.moveTo(i * CELL + 0.5, 0); bx.lineTo(i * CELL + 0.5, H * CELL); bx.stroke(); }
        for (var j = 1; j < H; j++) { bx.beginPath(); bx.moveTo(0, j * CELL + 0.5); bx.lineTo(W * CELL, j * CELL + 0.5); bx.stroke(); }
        for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) if (board[y][x]) cell(bx, x * CELL, y * CELL, CELL, COLORS[board[y][x]]);
        if (cur && state !== 'ready') {
          var gy = cur.y; while (fits(cur.c, cur.x, gy + 1)) gy++;
          if (state === 'playing' || state === 'paused') cur.c.forEach(function (p) { if (gy + p[1] >= 0) cell(bx, (cur.x + p[0]) * CELL, (gy + p[1]) * CELL, CELL, '', true); });
          cur.c.forEach(function (p) { if (cur.y + p[1] >= 0) cell(bx, (cur.x + p[0]) * CELL, (cur.y + p[1]) * CELL, CELL, COLORS[cur.t]); });
        }
        hx.clearRect(0, 0, 118, 64); if (hold) mini(hx, hold, 59, 32, 18);
        nx.clearRect(0, 0, 118, 196); for (var k = 0; k < 3; k++) mini(nx, queue[k], 59, 32 + k * 66, 18);
      };
      var frame = function (ts) {
        if (state === 'playing') {
          if (last) acc += ts - last;
          last = ts;
          if (acc >= speed()) { acc = 0; if (!move(0, 1)) lock(); }
        } else last = 0;
        render();
        requestAnimationFrame(frame);
      };
      var reset = function () { board = empty(); bag = []; queue = [pick(), pick(), pick()]; hold = null; held = false; score = 0; lines = 0; b2b = false; acc = 0; last = 0; cur = null; stats(); };
      var start = function () {
        reset(); state = 'playing'; msg.hidden = true; pauseBtn.textContent = 'Pause'; spawn();
        // keep the whole game area in view, clear of the sticky footer
        var area = game.closest('#play'), r = area.getBoundingClientRect(), foot = document.querySelector('footer');
        var room = window.innerHeight - (foot ? foot.offsetHeight : 0), gap = room > r.height ? (room - r.height) / 2 : 8;
        if (r.top < gap - 1 || r.bottom > room - gap + 1) window.scrollTo({ top: window.scrollY + r.top - gap, behavior: 'smooth' });
      };
      var pause = function () {
        if (state === 'playing') { state = 'paused'; pauseBtn.textContent = 'Resume'; showMsg('Paused', 'Press P or Resume to keep going', 'Resume'); }
        else if (state === 'paused') { state = 'playing'; pauseBtn.textContent = 'Pause'; msg.hidden = true; }
      };
      // the result popup shows this run's score
      var marks = [], labelled = [], beatsEl = null, labelEl = null;
      var walk = document.createTreeWalker(pop, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) if (walk.currentNode.nodeValue.indexOf('215,800') !== -1) marks.push({ n: walk.currentNode, v: walk.currentNode.nodeValue });
      pop.querySelectorAll('[aria-label]').forEach(function (e) { var v = e.getAttribute('aria-label'); if (v.indexOf('215,800') !== -1) labelled.push({ e: e, v: v }); });
      popup.querySelectorAll('span').forEach(function (e) {
        var t = e.textContent.trim();
        if (!beatsEl && t.indexOf('Beats ') === 0) beatsEl = e;
        if (!labelEl && t === 'New record') labelEl = e;
      });
      var result = function () {
        var s = score.toLocaleString('en-US');
        marks.forEach(function (m) { m.n.nodeValue = m.v.split('215,800').join(s); });
        labelled.forEach(function (m) { m.e.setAttribute('aria-label', m.v.split('215,800').join(s)); });
        if (beatsEl) {
          var b = document.createElement('b'); b.style.color = 'var(--ink)'; b.textContent = 'PHT';
          beatsEl.textContent = '';
          if (score > THRONE) beatsEl.append('Beats ', b, "'s 212,300 by " + (score - THRONE).toLocaleString('en-US'));
          else beatsEl.append((THRONE - score).toLocaleString('en-US') + ' points short of ', b, "'s 212,300");
        }
        if (labelEl) labelEl.textContent = score > best ? 'New record' : 'Game over';
        best = Math.max(best, score);
        var rb = popup.querySelector('[data-register]'); if (rb) { rb.disabled = false; rb.textContent = 'Register'; }
        if (shareBox) shareBox.checked = false;
        showMsg('Game over', 'Score ' + s, 'Play again');
        pop.hidden = false;
        var first = popup.querySelector('input[type="text"]'); if (first) first.focus();
      };
      var over = function () { state = 'over'; setTimeout(result, 600); };
      startBtn.addEventListener('click', function () { if (state === 'paused') pause(); else start(); });
      pauseBtn.addEventListener('click', pause);
      restartBtn.addEventListener('click', function () { if (state !== 'ad') start(); });
      Array.prototype.forEach.call(popup.querySelectorAll('button'), function (b) {
        if (b.textContent.indexOf('Try again') === -1) return;
        b.addEventListener('click', function () {
          pop.hidden = true; state = 'ad';
          showMsg('A short video ad plays here', '15 to 30 seconds, then the next run starts', '');
          setTimeout(start, 1800);
        });
      });
      document.querySelectorAll('a[href="#play"]').forEach(function (a) {
        a.addEventListener('click', function () { if ((state === 'ready' || state === 'over') && pop.hidden) start(); });
      });
      document.addEventListener('visibilitychange', function () { if (document.hidden && state === 'playing') pause(); });
      document.addEventListener('keydown', function (e) {
        var t = e.target, tag = t && t.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !pop.hidden) return;
        var auth = document.querySelector('.t-auth'); if (auth && !auth.hidden) return;
        var k = e.key;
        if (state === 'ready' || state === 'over') { if (k === 'Enter' && tag !== 'BUTTON' && tag !== 'A') { e.preventDefault(); start(); } return; }
        if (k === 'p' || k === 'P') { e.preventDefault(); pause(); return; }
        if (k === 'f' || k === 'F') {
          var area = game.closest('#play');
          if (document.fullscreenElement) document.exitFullscreen(); else if (area.requestFullscreen) area.requestFullscreen();
          return;
        }
        if (state !== 'playing') return;
        var used = true;
        if (k === 'ArrowLeft') move(-1, 0);
        else if (k === 'ArrowRight') move(1, 0);
        else if (k === 'ArrowDown') { if (move(0, 1)) acc = 0; }
        else if (k === 'ArrowUp' || k === 'x' || k === 'X') turn(1);
        else if (k === 'z' || k === 'Z') turn(-1);
        else if (k === ' ') drop();
        else if (k === 'c' || k === 'C') keep();
        else used = false;
        if (used) e.preventDefault();
      });
      reset();
      showMsg('Block Stack', 'Beat 212,300 to take the throne', 'Start');
      requestAnimationFrame(frame);
      window.__blockStack = { state: function () { return state; }, score: function () { return score; }, end: function () { if (state === 'playing') over(); } };
    }
    // labels that act as buttons also answer to the keyboard
    document.querySelectorAll('label[role="button"]').forEach(function (l) {
      l.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); l.click(); } });
    });
  }
  // Header: the account menu closes on a click elsewhere or Escape
  document.addEventListener('click', function (e) {
    document.querySelectorAll('details.t-menu[open]').forEach(function (d) { if (!d.contains(e.target)) d.open = false; });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    document.querySelectorAll('details.t-menu[open]').forEach(function (d) { d.open = false; d.querySelector('summary').focus(); });
  });
  // My records: filter, search, sort and show more (sample data)
  var recs = document.querySelector('[data-recs]');
  if (recs) {
    var PAGE = 6;
    var list = recs.querySelector('[data-rec-list]');
    var rows = Array.prototype.slice.call(list.querySelectorAll('[data-rec]'));
    var rs = { q: '', f: 'all', sort: 'latest', shown: PAGE };
    var countEl = recs.querySelector('[data-rec-count]'), moreBtn = recs.querySelector('[data-rec-more]'), emptyEl = recs.querySelector('[data-rec-empty]');
    var searchEl = recs.querySelector('[data-rec-search]'), sortEl = recs.querySelector('[data-rec-sort]');
    var num = function (r, k) { return parseInt(r.getAttribute(k), 10); };
    var keep = function (r) {
      var rank = num(r, 'data-rank');
      if (rs.f === 'top10' && rank > 10) return false;
      if (rs.f === 'out' && rank <= 10) return false;
      if (rs.f === 'dropped' && !r.hasAttribute('data-dropped')) return false;
      return r.getAttribute('data-game').indexOf(rs.q) !== -1;
    };
    var draw = function () {
      var hit = rows.filter(keep);
      hit.sort(function (a, b) {
        if (rs.sort === 'rank') return num(a, 'data-rank') - num(b, 'data-rank');
        if (rs.sort === 'name') return a.getAttribute('data-game') < b.getAttribute('data-game') ? -1 : 1;
        return num(a, 'data-order') - num(b, 'data-order');
      });
      rows.forEach(function (r) { r.hidden = true; });
      hit.forEach(function (r, i) { list.appendChild(r); r.hidden = i >= rs.shown; });
      var showing = Math.min(rs.shown, hit.length), left = hit.length - showing;
      countEl.textContent = hit.length ? 'Showing ' + showing + ' of ' + hit.length + (hit.length === rows.length ? ', your best in each game' : ' matching records') : 'No matching records';
      moreBtn.hidden = left <= 0;
      moreBtn.textContent = 'Show ' + Math.min(PAGE, left) + ' more';
      emptyEl.hidden = hit.length > 0;
      recs.querySelectorAll('[data-rec-filter]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-rec-filter') === rs.f ? 'true' : 'false'); });
    };
    recs.querySelectorAll('[data-rec-filter]').forEach(function (b) {
      b.addEventListener('click', function () { rs.f = b.getAttribute('data-rec-filter'); rs.shown = PAGE; draw(); });
    });
    searchEl.addEventListener('input', function () { rs.q = searchEl.value.trim().toLowerCase(); rs.shown = PAGE; draw(); });
    sortEl.addEventListener('change', function () { rs.sort = sortEl.value; rs.shown = PAGE; draw(); });
    moreBtn.addEventListener('click', function () { rs.shown += PAGE; draw(); });
    recs.querySelector('[data-rec-clear]').addEventListener('click', function () { rs.q = ''; rs.f = 'all'; rs.shown = PAGE; searchEl.value = ''; draw(); });
    draw();
  }
  // Accounts: a simulated sign-up. Nothing leaves this browser.
  var auth = document.querySelector('.t-auth');
  if (auth) {
    var KEY = 'ttt-account', mem = null;
    var load = function () { try { return JSON.parse(localStorage.getItem(KEY)) || mem; } catch (e) { return mem; } };
    var save = function (a) { mem = a; try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} };
    var steps = {};
    auth.querySelectorAll('[data-step]').forEach(function (el) { steps[el.getAttribute('data-step')] = el; });
    var st = { mode: 'signup', record: false, method: '', email: '', back: false };
    var opener = null;
    var regBtn = document.querySelector('[data-register]');
    var recIni = document.querySelector('[data-record-initials]');
    var q = function (step, sel) { return steps[step].querySelector(sel); };
    var show = function (name) {
      Object.keys(steps).forEach(function (k) { steps[k].hidden = k !== name; });
      var first = steps[name].querySelector('input:not([type="checkbox"]), [data-auth-finish]') || steps[name].querySelector('button:not([data-auth-close])');
      if (first) first.focus();
    };
    var paint = function () {
      var a = load(), on = !!(a && a.signedIn);
      document.querySelectorAll('.t-guest').forEach(function (el) { el.hidden = on; });
      document.querySelectorAll('.t-user').forEach(function (el) { el.hidden = !on; });
      document.querySelectorAll('[data-user-ini]').forEach(function (el) {
        if (on) { el.textContent = a.initials; var sm = el.closest('summary'); if (sm) sm.setAttribute('aria-label', 'Account menu, signed in as ' + a.initials); }
      });
      if (on && recIni && !recIni.value) recIni.value = a.initials;
      // My records page
      document.querySelectorAll('[data-acct-in]').forEach(function (el) { el.hidden = !on; });
      document.querySelectorAll('[data-acct-out]').forEach(function (el) { el.hidden = on; });
      if (on) {
        document.querySelectorAll('[data-acct-ini]').forEach(function (el) { el.textContent = a.initials; });
        document.querySelectorAll('[data-acct-since]').forEach(function (el) { el.textContent = a.since || 'today'; });
        document.querySelectorAll('[data-acct-method]').forEach(function (el) { el.textContent = a.method === 'Email' ? 'Email, ' + a.email : a.method; });
        document.querySelectorAll('[data-acct-photo]').forEach(function (el) {
          var small = el.classList.contains('t-face-sm');
          el.style.backgroundImage = a.photo ? 'url(' + a.photo + ')' : '';
          el.classList.toggle('t-has-photo', !!a.photo);
          if (small) el.hidden = !a.photo;
        });
        document.querySelectorAll('[data-acct-photo-remove]').forEach(function (el) { el.hidden = !a.photo; });
        document.querySelectorAll('[data-acct-pref]').forEach(function (el) { el.checked = !!a[el.getAttribute('data-acct-pref')]; });
        document.querySelectorAll('[data-acct-initials] input[name="initials"]').forEach(function (el) { el.value = a.initials; });
      }
    };
    var registered = function () {
      if (!regBtn) return;
      var a = load();
      if (recIni && a) recIni.value = a.initials;
      regBtn.textContent = 'Registered';
      regBtn.disabled = true;
    };
    var setMode = function (mode) {
      st.mode = mode;
      var login = mode === 'login';
      q('method', '[data-auth-title]').textContent = login ? 'Log in' : 'Create your account';
      q('method', '[data-auth-lead]').textContent = login ? 'Welcome back. Use the same way you signed up.' : 'Your records stay on the board for good, and we tell you when someone beats you.';
      q('method', '[data-auth-switch-text]').textContent = login ? 'New here?' : 'Already have an account?';
      var sw = q('method', '[data-auth-switch]');
      sw.textContent = login ? 'Sign up' : 'Log in';
      sw.setAttribute('href', login ? '#signup' : '#login');
      q('method', '[data-auth-trouble]').hidden = !login;
      // on log in, point at the method this browser used last
      var a = load(), last = login && a && a.method ? a.method : '';
      auth.querySelectorAll('[data-auth-provider]').forEach(function (b) { b.querySelector('[data-auth-last]').hidden = b.getAttribute('data-auth-provider') !== last; });
      q('method', '[data-auth-provider-email] [data-auth-last]').hidden = last !== 'Email';
      var mail = q('method', 'input[name="email"]');
      if (last === 'Email' && !mail.value) mail.value = a.email;
    };
    var open = function (mode, record) {
      opener = document.activeElement;
      st.record = !!record; st.method = ''; st.email = ''; st.back = false; st.already = false; st.tries = 0;
      q('method', '[data-auth-record]').hidden = !st.record;
      auth.querySelectorAll('.t-err').forEach(function (el) { el.textContent = ''; });
      auth.querySelectorAll('form').forEach(function (f) { f.reset(); });
      auth.querySelectorAll('[data-auth-provider]').forEach(function (b) { b.disabled = false; b.querySelector('[data-auth-label]').textContent = 'Continue with ' + b.getAttribute('data-auth-provider'); });
      setMode(mode);
      auth.hidden = false;
      show('method');
    };
    var close = function () {
      auth.hidden = true;
      if (opener && opener.focus) opener.focus();
    };
    var done = function () {
      var a = load();
      q('done', '[data-auth-hello]').textContent = st.back ? 'Welcome back' : 'Welcome';
      q('done', '[data-auth-ini]').textContent = a.initials;
      q('done', '[data-auth-record]').hidden = !st.record;
      q('done', '[data-auth-already]').hidden = !st.already;
      q('done', '[data-alerts="on"]').hidden = !a.alerts;
      q('done', '[data-alerts="off"]').hidden = !!a.alerts;
      q('done', '[data-auth-finish]').textContent = st.record ? 'Back to my record' : 'Start playing';
      paint();
      if (st.record) registered();
      show('done');
    };
    // identity confirmed by Google, Apple or the email code
    var identified = function () {
      var a = load();
      // the same sign-in always lands in the same account, whichever button was pressed
      var same = a && a.initials && (st.method === 'Email' ? a.email === st.email : a.method === st.method);
      if (same) {
        a.signedIn = true; save(a); st.back = true; st.already = st.mode === 'signup'; done();
        return;
      }
      q('profile', '[data-auth-new]').hidden = st.mode !== 'login';
      q('profile', '[data-auth-with]').textContent = st.method === 'Email' ? 'Signing up as ' + st.email + '.' : 'Signing up with ' + st.method + '.';
      var typed = recIni && /^[A-Za-z0-9]{3}$/.test(recIni.value.trim()) ? recIni.value.trim().toUpperCase() : '';
      q('profile', 'input[name="initials"]').value = typed;
      show('profile');
    };
    auth.querySelectorAll('[data-auth-provider]').forEach(function (b) {
      b.addEventListener('click', function () {
        st.method = b.getAttribute('data-auth-provider');
        auth.querySelectorAll('[data-auth-provider]').forEach(function (o) { o.disabled = true; });
        b.querySelector('[data-auth-label]').textContent = 'Connecting to ' + st.method + '…';
        setTimeout(function () { if (!auth.hidden) identified(); }, 700);
      });
    });
    q('method', '[data-auth-email]').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = this.email.value.trim(), err = this.querySelector('.t-err');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { err.textContent = 'Enter an email address like you@example.com.'; this.email.focus(); return; }
      err.textContent = '';
      st.method = 'Email'; st.email = v.toLowerCase(); st.tries = 0;
      q('code', '[data-auth-email-show]').textContent = v;
      q('code', '[data-auth-resend-note]').textContent = '';
      q('code', 'button[type="submit"]').disabled = false;
      show('code');
    });
    q('code', '[data-auth-code]').addEventListener('submit', function (e) {
      e.preventDefault();
      var err = this.querySelector('.t-err');
      if (!/^\d{6}$/.test(this.code.value.trim())) {
        st.tries += 1;
        if (st.tries >= 5) { err.textContent = 'Too many wrong codes. Send a new code to keep going.'; this.querySelector('button[type="submit"]').disabled = true; return; }
        err.textContent = 'The code is 6 digits. Check the email and try again.'; this.code.focus(); return;
      }
      err.textContent = '';
      identified();
    });
    q('code', '[data-auth-back]').addEventListener('click', function (e) { e.preventDefault(); show('method'); });
    // a new code at most every 30 seconds
    var resendBtn = q('code', '[data-auth-resend]'), resendNote = q('code', '[data-auth-resend-note]'), resendTimer = null;
    resendBtn.addEventListener('click', function () {
      var left = 30;
      st.tries = 0;
      q('code', '.t-err').textContent = '';
      q('code', 'button[type="submit"]').disabled = false;
      resendBtn.disabled = true;
      resendNote.textContent = 'New code sent. Ask again in ' + left + 's.';
      clearInterval(resendTimer);
      resendTimer = setInterval(function () {
        left -= 1;
        if (left <= 0) { clearInterval(resendTimer); resendBtn.disabled = false; resendNote.textContent = ''; return; }
        resendNote.textContent = 'New code sent. Ask again in ' + left + 's.';
      }, 1000);
    });
    // find your account: the same answer whether or not the email has an account
    q('method', '[data-auth-find]').addEventListener('click', function (e) { e.preventDefault(); show('find'); });
    q('find', '[data-auth-find-form]').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = this.email.value.trim(), err = this.querySelector('.t-err'), a = load();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { err.textContent = 'Enter an email address like you@example.com.'; this.email.focus(); return; }
      err.textContent = '';
      q('sent', '[data-auth-find-show]').textContent = v;
      q('sent', '[data-auth-find-sim]').textContent = a && a.email && a.email === v.toLowerCase()
        ? 'email this address that the account signs in with an email code, with a log-in link.'
        : 'send nothing, because no account in this browser uses that email.';
      show('sent');
    });
    q('sent', '[data-auth-find-again]').addEventListener('click', function () { show('find'); });
    auth.querySelectorAll('[data-auth-to-login]').forEach(function (el) {
      el.addEventListener('click', function (e) { e.preventDefault(); setMode('login'); show('method'); });
    });
    q('method', '[data-auth-switch]').addEventListener('click', function (e) {
      e.preventDefault();
      setMode(st.mode === 'login' ? 'signup' : 'login');
    });
    q('profile', '[data-auth-profile]').addEventListener('submit', function (e) {
      e.preventDefault();
      var ini = this.initials.value.trim().toUpperCase(), err = this.querySelector('.t-err');
      if (!/^[A-Z0-9]{3}$/.test(ini)) { err.textContent = 'Initials need exactly 3 letters or numbers.'; this.initials.focus(); return; }
      if (!this.terms.checked) { err.textContent = 'Agree to the terms to create your account.'; this.terms.focus(); return; }
      err.textContent = '';
      save({ initials: ini, method: st.method, email: st.email, alerts: this.alerts.checked, signedIn: true, since: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) });
      st.back = false;
      done();
    });
    auth.querySelectorAll('[data-auth-close], [data-auth-finish]').forEach(function (b) { b.addEventListener('click', close); });
    auth.addEventListener('mousedown', function (e) { if (e.target === auth) close(); });
    document.addEventListener('keydown', function (e) {
      if (auth.hidden) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'Tab') return;
      var box = Object.keys(steps).map(function (k) { return steps[k]; }).filter(function (el) { return !el.hidden; })[0];
      var f = Array.prototype.filter.call(box.querySelectorAll('a[href], button, input'), function (el) { return !el.disabled && el.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
    document.querySelectorAll('[data-auth-open]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); open(a.getAttribute('data-auth-open'), false); });
    });
    document.querySelectorAll('[data-auth-logout]').forEach(function (b) {
      b.addEventListener('click', function () {
        var a = load(); if (a) { a.signedIn = false; save(a); }
        document.querySelectorAll('details.t-menu[open]').forEach(function (d) { d.open = false; });
        paint();
      });
    });
    // Registering a top 10 record needs an account
    if (regBtn) regBtn.addEventListener('click', function () {
      var a = load();
      if (a && a.signedIn) registered(); else open('signup', true);
    });
    // Account page: every edit is a draft until Save
    var saveBtn = document.querySelector('[data-acct-save]');
    if (saveBtn) {
      var statusEl = document.querySelector('[data-acct-status]');
      var iniEl = document.querySelector('#acct-initials'), iniErr = document.querySelector('[data-acct-initials] .t-err');
      var picCard = document.querySelector('[data-acct-picture]');
      var fileEl = picCard.querySelector('[data-acct-file]'), picErr = picCard.querySelector('.t-err');
      var picTile = picCard.querySelector('[data-acct-photo]'), picRemove = picCard.querySelector('[data-acct-photo-remove]');
      var draft = { touched: false, photo: '' };
      var dirty = function () { statusEl.style.color = 'var(--muted)'; statusEl.textContent = 'Unsaved changes'; };
      var preview = function (data) {
        draft.touched = true; draft.photo = data;
        picTile.style.backgroundImage = data ? 'url(' + data + ')' : '';
        picTile.classList.toggle('t-has-photo', !!data);
        picRemove.hidden = !data;
        dirty();
      };
      iniEl.addEventListener('input', dirty);
      document.querySelectorAll('[data-acct-pref]').forEach(function (box) { box.addEventListener('change', dirty); });
      fileEl.addEventListener('change', function () {
        var f = fileEl.files && fileEl.files[0];
        fileEl.value = '';
        if (!f) return;
        if (!/^image\/(png|jpeg|webp)$/.test(f.type)) { picErr.textContent = 'That file is not a JPG, PNG or WebP picture.'; return; }
        if (f.size > 5 * 1024 * 1024) { picErr.textContent = 'That picture is over 5 MB. Pick a smaller one.'; return; }
        var url = URL.createObjectURL(f), img = new Image();
        img.onload = function () {
          var side = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement('canvas');
          c.width = c.height = 256;
          c.getContext('2d').drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 256, 256);
          URL.revokeObjectURL(url);
          picErr.textContent = '';
          preview(c.toDataURL('image/jpeg', 0.85));
        };
        img.onerror = function () { URL.revokeObjectURL(url); picErr.textContent = 'That picture could not be opened. Try another file.'; };
        img.src = url;
      });
      picRemove.addEventListener('click', function () { picErr.textContent = ''; preview(''); });
      saveBtn.addEventListener('click', function () {
        var a = load(), v = iniEl.value.trim().toUpperCase();
        if (!a) return;
        if (!/^[A-Z0-9]{3}$/.test(v)) { iniErr.textContent = 'Initials need exactly 3 letters or numbers.'; statusEl.style.color = '#b3134f'; statusEl.textContent = 'Not saved. Fix the initials first.'; iniEl.focus(); return; }
        iniErr.textContent = '';
        a.initials = v;
        document.querySelectorAll('[data-acct-pref]').forEach(function (box) { a[box.getAttribute('data-acct-pref')] = box.checked; });
        if (draft.touched) { if (draft.photo) a.photo = draft.photo; else delete a.photo; }
        draft.touched = false;
        save(a); paint();
        statusEl.style.color = 'var(--ink)'; statusEl.textContent = 'Saved';
      });
    }
    paint();
  }
})();
