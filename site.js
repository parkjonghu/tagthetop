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
    // the game calls tagTheTop.gameOver(score) to open the record popup with that score
    var marks = [], labelled = [], beatsEl = null, labelEl = null, best = 0, THRONE = 212300;
    var walk = document.createTreeWalker(pop, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) if (walk.currentNode.nodeValue.indexOf('215,800') !== -1) marks.push({ n: walk.currentNode, v: walk.currentNode.nodeValue });
    pop.querySelectorAll('[aria-label]').forEach(function (e) { var v = e.getAttribute('aria-label'); if (v.indexOf('215,800') !== -1) labelled.push({ e: e, v: v }); });
    popup.querySelectorAll('span').forEach(function (e) {
      var t = e.textContent.trim();
      if (!beatsEl && t.indexOf('Beats ') === 0) beatsEl = e;
      if (!labelEl && t === 'New record') labelEl = e;
    });
    var gameOver = function (score) {
      score = Math.max(0, Math.floor(Number(score) || 0));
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
      pop.hidden = false;
      var first = popup.querySelector('input[type="text"]'); if (first) first.focus();
    };
    // Try again closes the popup; the game shows the ad and starts the next run
    Array.prototype.forEach.call(popup.querySelectorAll('button'), function (b) {
      if (b.textContent.indexOf('Try again') === -1) return;
      b.addEventListener('click', function () {
        pop.hidden = true;
        document.dispatchEvent(new CustomEvent('tagthetop:tryagain'));
      });
    });
    window.tagTheTop = { gameOver: gameOver };
    // preview without a game: game.html#game-over or #game-over=123456
    var fromHash = function () {
      var h = location.hash;
      if (h.indexOf('#game-over') !== 0) return;
      var v = h.split('=')[1];
      gameOver(v ? v : 215800);
    };
    window.addEventListener('hashchange', fromHash);
    fromHash();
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
