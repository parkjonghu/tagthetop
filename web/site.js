// TagTheTop site script. Accounts, games and scores go through the server under /api/.
(function () {
  // Admin pages stay hidden until the server confirms an admin is signed in.
  var adminPage = /^\/admin/.test(location.pathname);
  if (adminPage) document.documentElement.style.visibility = 'hidden';
  // Home page settings (slides, list layout, banners) come from the server. A copy is kept in this
  // browser so pages draw at once; when the server's copy differs, the copy is replaced and the
  // page is drawn again.
  var HOME_KEY = 'ttt-admin-home';
  // What each page shows (admin: Pages and Ads). Same defaults as server/src/lib/pages.js.
  var PAGE_DEFAULTS = {
    live: { on: true, rows: 5, which: 'all', phone: true },
    strip: { on: true },
    list: { firstTab: 'popular', slots: false },
    game: { rows: 10, when: true, flags: true, simBy: 'genre', simCount: 3, simHideEmpty: false, msgLen: 20, shareAfter: false, about: true, scoring: true, controls: true },
    hof: { top: 'both', games: true, countries: true, firstTab: 'games', list: 'all', order: 'newest', countryRows: 20, empty: true },
    shop: { hero: true, heroItems: ['avatar_champ', 'avatar_astro', 'avatar_ninja'], heroTitle: 'New avatars', order: 'skin,avatar,pack', firstTab: 'popular', packsSoon: true, newDays: 14 },
    record: { main: 'beat', ranking: true, history: true, views: true, tpls: true, preview: 'card' },
    ads: { code: '', video: true, videoLen: 30, firstFree: true, every: 1, noAdmins: true, noBuyers: false }
  };
  var pageOpts = function (part) {
    var saved = null; try { saved = JSON.parse(localStorage.getItem(HOME_KEY)); } catch (e) {}
    var o = {}, d = PAGE_DEFAULTS[part], s = saved && saved[part];
    Object.keys(d).forEach(function (k) { o[k] = s && s[k] !== undefined ? s[k] : d[k]; });
    return o;
  };
  window.tttPageOpts = pageOpts;
  // One hit per page view for the cookie-free visit counts (server/src/routes/traffic.js). Not on admin pages.
  if (!adminPage) {
    try {
      var hitBody = JSON.stringify({ path: location.pathname + location.search, ref: document.referrer || '' });
      if (navigator.sendBeacon) navigator.sendBeacon('/api/hit', new Blob([hitBody], { type: 'application/json' }));
      else fetch('/api/hit', { method: 'POST', body: hitBody, headers: { 'content-type': 'application/json' }, keepalive: true }).catch(function () {});
    } catch (e) { /* counting must never break the page */ }
  }
  if (!adminPage) {
    var homeHad = null; try { homeHad = localStorage.getItem(HOME_KEY); } catch (e) {}
    fetch('/api/home').then(function (r) { return r.ok ? r.json() : null; }).then(function (res) {
      if (!res) return;
      var fresh = res.home ? JSON.stringify(res.home) : null;
      if (fresh === homeHad) return;
      try {
        if (fresh) localStorage.setItem(HOME_KEY, fresh); else localStorage.removeItem(HOME_KEY);
        if (sessionStorage.getItem('ttt-home-fresh') === (fresh || '-')) return; // drawn again once already
        sessionStorage.setItem('ttt-home-fresh', fresh || '-');
      } catch (e) { return; }
      location.reload();
    }).catch(function () {});
  }
  // Tab rows with a search icon at the end (home, Hall of Fame). The icon never moves: it opens the search field
  // with itself as the field's right end, and pressing it again clears and closes the search. An empty field also
  // closes when you leave it, and Escape closes it. On a PC the tabs stay beside the field; on a phone the field
  // takes their place (styles.css).
  document.querySelectorAll('[data-find-row]').forEach(function (row) {
    var box = row.querySelector('.t-find'), btn = row.querySelector('[data-find-open]');
    if (!box || !btn) return;
    var input = box.querySelector('input'), label = btn.getAttribute('aria-label'), onBtn = false;
    var open = function () { box.hidden = false; row.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); btn.setAttribute('aria-label', 'Close search'); input.focus(); };
    var close = function () {
      if (input.value) { input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true })); }
      box.hidden = true; row.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', label);
    };
    btn.addEventListener('pointerdown', function () { onBtn = true; });
    btn.addEventListener('click', function () { onBtn = false; if (box.hidden) open(); else close(); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Escape') { close(); btn.focus(); } });
    input.addEventListener('blur', function () { setTimeout(function () { if (!onBtn && !input.value && !box.hidden) close(); }, 0); });
    row.tttCloseFind = close;
  });
  // Share screen: card format tabs (visual only)
  document.querySelectorAll('.t-tabs:not([data-views])').forEach(function (tabs) {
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
    var track = promo.querySelector('.t-track');
    var hcfg = null; try { hcfg = JSON.parse(localStorage.getItem('ttt-admin-home')); } catch (e) {}
    var every = 6;
    var slideEls = Array.prototype.slice.call(track.querySelectorAll('.t-slide'));
    if (hcfg && hcfg.slides) {
      every = hcfg.auto;
      var shown = hcfg.slides.filter(function (sl) { return sl && sl.on !== false; }).slice(0, 6);
      if (shown.length) {
        // The page ships with 3 slides. More are copies of those (their colors repeat), fewer are removed.
        var basis = slideEls.slice();
        slideEls = shown.map(function (sl, i) {
          var el = basis[i] || track.appendChild(basis[i % basis.length].cloneNode(true));
          var tag = el.querySelector('span[style*="border-radius: 999px"]'), h = el.querySelector('h1'), t = el.querySelector('p'), a = el.querySelector('a.t-btn');
          // Each part can be switched off in the admin (Pages, Home); the words sit where the admin put them.
          if (tag) { tag.textContent = sl.tag; tag.hidden = !sl.tag || sl.tagOn === false; }
          if (h) { h.textContent = ''; String(sl.head).split('\n').slice(0, 2).forEach(function (line, n) { if (n) h.appendChild(document.createElement('br')); h.appendChild(document.createTextNode(line)); }); h.hidden = !String(sl.head).trim() || sl.headOn === false; }
          if (t) { t.textContent = sl.text; t.hidden = !sl.text || sl.textOn === false; }
          if (a) { a.textContent = sl.btn; a.hidden = !sl.btn || sl.btnOn === false; a.setAttribute('href', sl.href || '#games'); }
          el.setAttribute('data-pc', sl.pc || 'middle'); el.setAttribute('data-phone', sl.phone || 'left'); el.setAttribute('data-ink', sl.ink || 'dark');
          if (sl.img) { el.style.backgroundImage = 'url(' + sl.img + ')'; el.style.backgroundSize = 'cover'; el.style.backgroundPosition = 'center'; el.firstElementChild.hidden = true; }
          else { el.style.backgroundImage = ''; el.firstElementChild.hidden = false; }
          return el;
        });
        basis.slice(shown.length).forEach(function (el) { el.remove(); });
      }
    }
    var total = slideEls.length, at = 0;
    slideEls.forEach(function (el, i) { el.setAttribute('aria-label', 'Promotion ' + (i + 1) + ' of ' + total); });
    // Arrows and dots are made here to match the number of slides. With one slide there are none.
    promo.querySelectorAll('input[name="promo"]').forEach(function (r) { r.remove(); });
    promo.setAttribute('data-js', '');
    var arrowBox = promo.querySelector('.t-arrows'), dotBox = promo.querySelector('.t-dots');
    var oldPrev = arrowBox && arrowBox.querySelector('.t-prev svg'), oldNext = arrowBox && arrowBox.querySelector('.t-next svg');
    var prevIcon = oldPrev ? oldPrev.cloneNode(true) : null, nextIcon = oldNext ? oldNext.cloneNode(true) : null;
    if (arrowBox) arrowBox.textContent = '';
    if (dotBox) dotBox.textContent = '';
    var dotEls = [];
    var showSlide = function (i) {
      at = (i + total) % total;
      track.style.transform = 'translateX(' + (-100 * at) + '%)';
      dotEls.forEach(function (d, n) { d.setAttribute('aria-current', n === at ? 'true' : 'false'); });
    };
    var go = function (step) { if (total > 1) showSlide(at + step); };
    if (total > 1) {
      [['t-prev', 'Previous promotion', prevIcon, -1], ['t-next', 'Next promotion', nextIcon, 1]].forEach(function (x) {
        if (!arrowBox) return;
        var bt = document.createElement('button'); bt.type = 'button'; bt.className = 't-arrow ' + x[0]; bt.setAttribute('aria-label', x[1]);
        if (x[2]) bt.appendChild(x[2]);
        bt.addEventListener('click', function () { go(x[3]); });
        arrowBox.appendChild(bt);
      });
      slideEls.forEach(function (el, i) {
        if (!dotBox) return;
        var d = document.createElement('button'); d.type = 'button'; d.setAttribute('aria-label', 'Promotion ' + (i + 1));
        d.addEventListener('click', function () { showSlide(i); });
        dotBox.appendChild(d); dotEls.push(d);
      });
    } else {
      if (arrowBox) arrowBox.hidden = true;
      if (dotBox) dotBox.hidden = true;
    }
    showSlide(0);
    var paused = false;
    ['mouseenter', 'focusin'].forEach(function (ev) { promo.addEventListener(ev, function () { paused = true; }); });
    ['mouseleave', 'focusout'].forEach(function (ev) { promo.addEventListener(ev, function () { paused = false; }); });
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!calm && every > 0 && total > 1) setInterval(function () { if (!paused && !document.hidden) go(1); }, every * 1000);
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
      var first = Array.prototype.filter.call(popup.querySelectorAll('input[type="text"]'), function (el) { return el.offsetParent; })[0]; if (first) first.focus();
    };
    // Try again closes the popup and starts the next run. Whether a video ad comes first follows the
    // admin (Ads, Video ad before Try again): on or off, the first Try again free, at most one every N rounds.
    // The badge and the line in the popup say so; the video itself plays once an ad network is connected.
    var vOpt = pageOpts('ads'), vAsked = 0, vLine = null, vBadge = null;
    Array.prototype.forEach.call(popup.querySelectorAll('p'), function (p) { if (/^Try again plays/.test(p.textContent.trim())) vLine = p; });
    var vDue = function () {
      if (!vOpt.video) return false;
      var n = vAsked + 1;                                   // this Try again, counted from the first one in this visit
      if (vOpt.firstFree && n === 1) return false;
      var k = vOpt.firstFree ? n - 1 : n;                   // among the Try agains that may have an ad
      return (k - 1) % Math.max(1, Number(vOpt.every) || 1) === 0;
    };
    var vShow = function () {
      if (vBadge) vBadge.hidden = !vDue();
      if (vLine) {
        vLine.hidden = !vOpt.video;
        var every = Math.max(1, Number(vOpt.every) || 1);
        vLine.textContent = 'Try again plays a short video ad (up to ' + (Number(vOpt.videoLen) || 30) + ' seconds) before the next run' + (every > 1 ? ', at most once every ' + every + ' runs' : '') + '.' + (vOpt.firstFree ? ' Your first Try again in each game has no ad.' : '');
      }
    };
    Array.prototype.forEach.call(popup.querySelectorAll('button'), function (b) {
      if (b.textContent.indexOf('Try again') === -1) return;
      Array.prototype.forEach.call(b.querySelectorAll('span'), function (s) { if (s.textContent.trim() === 'Ad') vBadge = s; });
      b.addEventListener('click', function () {
        var ad = vDue(); vAsked += 1;
        pop.hidden = true;
        document.dispatchEvent(new CustomEvent('tagthetop:tryagain', { detail: { ad: ad } }));
      });
    });
    vShow();
    document.addEventListener('tagthetop:tryagain', function () { setTimeout(vShow, 0); });
    window.tagTheTop = { gameOver: gameOver };
    // labels that act as buttons also answer to the keyboard
    document.querySelectorAll('label[role="button"]').forEach(function (l) {
      l.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); l.click(); } });
    });
  }
  // Admin: the game list lives in this browser (prototype)
  var AKEY = 'ttt-admin-games', aSeed = [{"id": "brick-breaker", "title": "Brick Breaker", "genre": "Arcade", "status": "live", "plays": "12,480", "avg": "9m 10s", "champ": "KJW", "score": "248,600", "dev": "Paddle & Co", "exclusive": false}, {"id": "block-stack", "title": "Block Stack", "genre": "Puzzle", "status": "live", "plays": "18,920", "avg": "11m 30s", "champ": "PHT", "score": "212,300", "dev": "Bricksmith", "exclusive": true}, {"id": "number-merge", "title": "Number Merge", "genre": "Puzzle", "status": "live", "plays": "7,310", "avg": "8m 05s", "champ": "YUN", "score": "65,536", "dev": "Two Tiles", "exclusive": false}, {"id": "bubble-shooter", "title": "Bubble Shooter", "genre": "Arcade", "status": "live", "plays": "6,040", "avg": "7m 20s", "champ": "AAA", "score": "54,100", "dev": "Pop Lab", "exclusive": false}, {"id": "jump-runner", "title": "Jump Runner", "genre": "Action", "status": "live", "plays": "3,980", "avg": "5m 45s", "champ": "JJH", "score": "18,250", "dev": "Leap Works", "exclusive": false}, {"id": "minesweeper", "title": "Minesweeper", "genre": "Puzzle", "status": "live", "plays": "2,760", "avg": "6m 30s", "champ": "SSH", "score": "9,870", "dev": "Grid Garden", "exclusive": false}, {"id": "solitaire", "title": "Solitaire", "genre": "Card & Board", "status": "live", "plays": "4,520", "avg": "9m 50s", "champ": "LEE", "score": "7,440", "dev": "Deck Hands", "exclusive": false}, {"id": "snake", "title": "Snake", "genre": "Arcade", "status": "live", "plays": "1,910", "avg": "4m 15s", "champ": "MIN", "score": "4,820", "dev": "Pixel Pond", "exclusive": false}, {"id": "tile-match", "title": "Tile Match", "genre": "Puzzle", "status": "live", "plays": "3,350", "avg": "7m 40s", "champ": "OHS", "score": "38,900", "dev": "Grid Garden", "exclusive": false}, {"id": "space-dodger", "title": "Space Dodger", "genre": "Action", "status": "live", "plays": "2,480", "avg": "5m 05s", "champ": "DKN", "score": "27,450", "dev": "Leap Works", "exclusive": false}, {"id": "word-hunt", "title": "Word Hunt", "genre": "Puzzle", "status": "live", "plays": "1,870", "avg": "6m 55s", "champ": "HJS", "score": "12,360", "dev": "Two Tiles", "exclusive": false}, {"id": "fruit-slice", "title": "Fruit Slice", "genre": "Action", "status": "live", "plays": "2,990", "avg": "4m 50s", "champ": "YUN", "score": "31,700", "dev": "Pop Lab", "exclusive": false}, {"id": "maze-escape", "title": "Maze Escape", "genre": "Puzzle", "status": "live", "plays": "1,450", "avg": "5m 30s", "champ": "LEE", "score": "8,240", "dev": "Pixel Pond", "exclusive": false}, {"id": "pixel-racer", "title": "Pixel Racer", "genre": "Arcade", "status": "live", "plays": "2,210", "avg": "6m 10s", "champ": "AAA", "score": "22,180", "dev": "Paddle & Co", "exclusive": false}, {"id": "sudoku", "title": "Sudoku", "genre": "Puzzle", "status": "new", "plays": "640", "avg": "7m 15s", "champ": "", "score": "", "dev": "Grid Garden", "exclusive": false}, {"id": "memory-match", "title": "Memory Match", "genre": "Card & Board", "status": "new", "plays": "520", "avg": "4m 40s", "champ": "", "score": "", "dev": "Deck Hands", "exclusive": false}, {"id": "pinball", "title": "Pinball", "genre": "Action", "status": "new", "plays": "810", "avg": "6m 20s", "champ": "", "score": "", "dev": "Bricksmith", "exclusive": true}, {"id": "color-sort", "title": "Color Sort", "genre": "Puzzle", "status": "draft", "plays": "", "avg": "", "champ": "", "score": "", "dev": "Pop Lab", "exclusive": false}, {"id": "tower-hop", "title": "Tower Hop", "genre": "Action", "status": "hidden", "plays": "", "avg": "", "champ": "", "score": "", "dev": "Leap Works", "exclusive": false}];
  var GD = { 'Arcade': '#ffd23f', 'Puzzle': '#2ee6d6', 'Action': '#ff3d8b', 'Card & Board': '#7b5cff' };
  var SL = { live: 'Live', 'new': 'New', draft: 'Draft', hidden: 'Hidden' };
  var STRIPES = 'repeating-linear-gradient(45deg, #efecf9 0 10px, #e4e0f3 10px 20px)';
  var aStored = function () { try { var v = JSON.parse(localStorage.getItem(AKEY)); return v && v.length ? v : null; } catch (e) { return null; } };
  var aLoad = function () {
    return aStored() || aSeed.map(function (g) { return Object.assign({ seeded: true, orig: g.title }, g); });
  };
  var aSave = function (list) { try { localStorage.setItem(AKEY, JSON.stringify(list)); } catch (e) {} };
  var fmtN = function (n) { return n == null ? '' : Number(n).toLocaleString('en-US'); };
  var gFromServer = function (g) {
    var d = g.details || {};
    return {
      id: g.id, slug: g.slug, title: g.title, genre: g.genreName || 'Arcade', status: g.status, newUntil: g.newUntil ? g.newUntil * 1000 : 0,
      plays: g.plays ? fmtN(g.plays) : '', avg: '', champ: g.champ || '', score: g.champScore == null ? '' : fmtN(g.champScore),
      dev: g.developerName || '', email: g.developerEmail || '', exclusive: !!g.exclusive, newDays: d.newDays == null ? 14 : d.newDays,
      blurb: g.blurb || '', about: g.description || '', build: g.buildUrl || '', max: g.reviewAbove == null ? '' : fmtN(g.reviewAbove),
      order: g.rankOrder || 'high', controls: d.controls || [], scoring: d.scoring || [], thumb: g.thumbUrl || '',
      tested: d.tested || { build: !!g.buildUrl }, detail: true, publishedAt: g.publishedAt ? g.publishedAt * 1000 : 0
    };
  };
  var adminGet = function (path) { return fetch(path, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('load'); return r.json(); }); };
  // Safe inside text and inside quoted attributes.
  var esc = function (t) { var d = document.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;'); };
  // Avatars: a picture before the initials. The free ones (same list as server/src/lib/avatars.js), then the
  // paid ones the Gift Shop sells. Pictures are /avatars/<slug>.svg (design/tools/avatars.py).
  var AVATARS = [['bravo', 'Bravo'], ['brava', 'Brava'], ['blob', 'Blob'], ['bot', 'Bot'], ['kit', 'Kit'], ['boo', 'Boo'], ['zip', 'Zip'], ['bun', 'Bun'], ['chick', 'Chick'], ['cube', 'Cube'],
    ['star', 'Star'], ['drop', 'Drop'], ['moon', 'Moon'], ['spike', 'Spike'], ['frog', 'Frog'], ['owl', 'Owl'], ['rock', 'Rock'], ['mush', 'Mush']];
  var AVATAR_FREE = {}, AVATAR_NAMES = { champ: 'Champ', astro: 'Astro', ninja: 'Ninja' };
  AVATARS.forEach(function (v) { AVATAR_FREE[v[0]] = true; AVATAR_NAMES[v[0]] = v[1]; });
  function avatarOk(v) { return typeof v === 'string' && /^[a-z0-9]{2,20}$/.test(v); }
  function avatarSrc(v) { return '/avatars/' + v + '.svg'; }
  var stat = function (g) { return g.status === 'new' && g.newUntil && Date.now() > g.newUntil ? 'live' : g.status; };
  var slugify = function (t) { return String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); };
  var flash = function (m) { try { sessionStorage.setItem('ttt-admin-flash', m); } catch (e) {} };

  // Admin: game list
  var glist = document.querySelector('[data-glist]');
  if (glist) {
    var gst = { f: 'all', q: '' }, gamesNow = [];
    var drawGames = function () {
      var list = gamesNow, counts = { live: 0, 'new': 0, draft: 0, hidden: 0 };
      list.forEach(function (g) { counts[stat(g)] += 1; });
      document.querySelector('[data-gsummary]').textContent = list.length + ' games: ' + counts.live + ' live, ' + counts['new'] + ' new, ' + counts.draft + ' draft, ' + counts.hidden + ' hidden';
      document.querySelectorAll('[data-gfilter]').forEach(function (b) {
        var k = b.getAttribute('data-gfilter');
        b.querySelector('span').textContent = k === 'all' ? list.length : counts[k];
        b.setAttribute('aria-selected', k === gst.f ? 'true' : 'false');
      });
      var hit = list.filter(function (g) {
        if (gst.f !== 'all' && stat(g) !== gst.f) return false;
        return (g.title + ' ' + g.dev).toLowerCase().indexOf(gst.q) !== -1;
      });
      glist.innerHTML = hit.map(function (g) {
        var st = stat(g), none = '<span style="color: var(--muted); font-weight: 400">None</span>';
        var thumb = g.thumb && g.thumb !== 'placeholder' ? 'url(' + g.thumb + ')' : STRIPES;
        var one = g.champ ? '<span style="font-weight: 800; letter-spacing: 0.04em">' + esc(g.champ) + '</span> <span style="color: var(--muted); font-variant-numeric: tabular-nums">' + esc(g.score) + '</span>' : '<span style="color: var(--muted)">No champion yet</span>';
        return '<div class="t-agrid t-row" style="min-height: 60px; border-top: 1px solid var(--line); font-size: 13px">' +
          '<span style="display: flex; align-items: center; gap: 12px; min-width: 0"><span aria-hidden="true" style="flex-shrink: 0; width: 64px; height: 36px; box-sizing: border-box; border: 1.5px solid var(--ink); border-radius: 6px; background: ' + thumb + '; background-size: cover; background-position: center"></span><span style="min-width: 0; display: flex; flex-direction: column"><span style="font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">' + esc(g.title) + '</span><span style="display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--muted)"><span aria-hidden="true" style="width: 8px; height: 8px; border-radius: 2px; background: ' + GD[g.genre] + '; border: 1.5px solid var(--ink)"></span>' + esc(g.genre) + '</span></span></span>' +
          '<span><span class="t-pill" data-s="' + st + '">' + SL[st] + '</span></span>' +
          '<span style="text-align: right; font-weight: 700; font-variant-numeric: tabular-nums">' + (g.plays ? esc(g.plays) : none) + '</span>' +
          '<span style="text-align: right; font-variant-numeric: tabular-nums">' + (g.avg ? esc(g.avg) : none) + '</span>' +
          '<span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis">' + one + '</span>' +
          '<span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap">' + esc(g.dev) + '</span>' +
          '<span>' + (g.exclusive ? '70:30' : '60:40') + '</span>' +
          '<a href="admin-game.html?id=' + encodeURIComponent(g.id) + '" class="t-link" style="text-align: right">Edit</a></div>';
      }).join('');
      document.querySelector('[data-gempty]').hidden = hit.length > 0;
    };
    document.querySelectorAll('[data-gfilter]').forEach(function (b) { b.addEventListener('click', function () { gst.f = b.getAttribute('data-gfilter'); drawGames(); }); });
    document.querySelector('[data-gsearch]').addEventListener('input', function (e) { gst.q = e.target.value.trim().toLowerCase(); drawGames(); });
    document.querySelector('[data-gadd]').setAttribute('href', 'admin-game.html?new=1');
    var fm = null; try { fm = sessionStorage.getItem('ttt-admin-flash'); sessionStorage.removeItem('ttt-admin-flash'); } catch (e) {}
    if (fm) {
      var note = document.createElement('p');
      note.setAttribute('role', 'status');
      note.style.cssText = 'margin: 0; padding: 12px 16px; border: 2px solid var(--ink); border-radius: 12px; background: var(--mint); font-weight: 700';
      note.textContent = fm;
      glist.parentNode.parentNode.insertBefore(note, glist.parentNode);
    }
    adminGet('/api/admin/games').then(function (res) { gamesNow = res.games.map(gFromServer); drawGames(); }, function () {
      document.querySelector('[data-gsummary]').textContent = 'The games could not be loaded. Reload the page.';
    });
  }

  // Admin: add or edit a game
  var gform = document.querySelector('[data-gform]');
  if (gform) {
    var qs = new URLSearchParams(location.search), gid = qs.get('id');
    var bootEditor = function (g) {
    var isNew = !g;
    if (isNew) g = { id: '', status: 'draft', genre: 'Arcade', exclusive: false, newDays: 14, controls: [], scoring: [], tested: {} };
    if (g.seeded && !g.detail) {
      // seeded games are already live; fill what the sample does not carry
      g.slug = g.id; g.tested = { build: true, score: true }; g.thumb = 'placeholder'; g.newDays = 14;
      g.email = 'hello@' + slugify(g.dev) + '.example';
      g.build = 'https://games.' + slugify(g.dev) + '.example/' + g.id + '/index.html';
      if (g.id !== 'block-stack') {
        g.blurb = 'Play ' + g.title + ' in your browser'; g.about = '';
        g.controls = [['Mouse', 'Click to play']]; g.scoring = [['Score', 'Counted by the game']];
        g.max = g.score ? (Number(g.score.split(',').join('')) * 2).toLocaleString('en-US') : '100,000';
        g.order = 'high';
      }
    }
    var F = function (n) { return gform.elements[n]; };
    var rowsOf = function (kind) { return gform.querySelector('[data-rows="' + kind + '"]'); };
    var rowHtml = function (kind, a, b) {
      var ctl = kind === 'controls';
      return '<div class="t-row2" data-row><input class="t-input" data-a value="' + esc(a) + '" placeholder="' + (ctl ? 'Key' : 'Event') + '" aria-label="' + (ctl ? 'Key' : 'Event') + '" style="height: 36px; font-size: 13px"><input class="t-input" data-b value="' + esc(b) + '" placeholder="' + (ctl ? 'What it does' : 'Points') + '" aria-label="' + (ctl ? 'What it does' : 'Points') + '" style="height: 36px; font-size: 13px"><button type="button" class="t-xbtn" data-xrow aria-label="Remove this row">×</button></div>';
    };
    var readRows = function (kind) {
      return Array.prototype.map.call(rowsOf(kind).querySelectorAll('[data-row]'), function (r) { return [r.querySelector('[data-a]').value.trim(), r.querySelector('[data-b]').value.trim()]; }).filter(function (r) { return r[0] || r[1]; });
    };
    var thumbView = gform.querySelector('[data-thumbview]');
    var paintThumb = function () { thumbView.style.backgroundImage = g.thumb && g.thumb !== 'placeholder' ? 'url(' + g.thumb + ')' : STRIPES; };
    var playOut = gform.querySelector('[data-testplay-out]'), scoreOut = document.createElement('span');
    var paintTests = function () {
      playOut.style.color = scoreOut.style.color = '';
      playOut.textContent = g.tested.build ? 'The address answers.' : 'Not checked yet';
      scoreOut.textContent = g.tested.score ? 'Received 12,345 from the game' : 'Not tested yet';
    };
    var slugTouched = !isNew;
    var fill = function () {
      if (g.seeded && !g.detail && g.id === 'block-stack') { paintThumb(); paintTests(); return; }
      F('title').value = g.title || ''; F('slug').value = g.slug || g.id || ''; F('genre').value = g.genre || 'Arcade';
      F('blurb').value = g.blurb || ''; F('about').value = g.about || ''; F('build').value = g.build || '';
      F('max').value = g.max || ''; F('dev').value = g.dev || ''; F('email').value = g.email || '';
      F('exclusive').checked = !!g.exclusive; F('newdays').value = g.newDays == null ? 14 : g.newDays;
      Array.prototype.forEach.call(gform.querySelectorAll('input[name="order"]'), function (r) { r.checked = r.value === (g.order || 'high'); });
      rowsOf('controls').innerHTML = (g.controls || []).map(function (r) { return rowHtml('controls', r[0], r[1]); }).join('');
      rowsOf('scoring').innerHTML = (g.scoring || []).map(function (r) { return rowHtml('scoring', r[0], r[1]); }).join('');
      if (isNew) { rowsOf('controls').innerHTML = rowHtml('controls', '', ''); rowsOf('scoring').innerHTML = rowHtml('scoring', '', ''); }
      paintThumb(); paintTests();
    };
    var read = function () {
      var o = Object.assign({}, g);
      o.title = F('title').value.trim(); o.slug = slugify(F('slug').value || o.title); o.genre = F('genre').value;
      o.blurb = F('blurb').value.trim(); o.about = F('about').value.trim(); o.build = F('build').value.trim();
      o.max = F('max').value.trim(); o.dev = F('dev').value.trim(); o.email = F('email').value.trim();
      o.exclusive = F('exclusive').checked; o.newDays = Math.max(0, Math.min(60, parseInt(F('newdays').value, 10) || 0));
      o.order = (gform.querySelector('input[name="order"]:checked') || {}).value || 'high';
      o.controls = readRows('controls'); o.scoring = readRows('scoring'); o.detail = true;
      return o;
    };
    var checks = function (o) {
      return {
        title: !!(o.title && o.slug), genre: !!(o.genre && o.blurb), thumb: !!o.thumb, build: !!o.tested.build,
        controls: o.controls.some(function (r) { return r[0] && r[1]; }),
        max: Number(String(o.max).split(',').join('')) > 0,
        dev: !!(o.dev && o.email.indexOf('@') > 0 && o.email.indexOf('.') > 0)
      };
    };
    var msgEl = gform.querySelector('[data-gmsg]');
    var say = function (t, bad) { msgEl.textContent = t; msgEl.style.color = bad ? '#b3134f' : 'var(--ink)'; };
    var refresh = function () {
      var o = read(), c = checks(o), ok = true;
      gform.querySelectorAll('[data-checklist] li').forEach(function (li) {
        var v = c[li.getAttribute('data-c')]; if (!v) ok = false;
        if (v) li.setAttribute('data-ok', ''); else li.removeAttribute('data-ok');
      });
      gform.querySelector('[data-slugview]').textContent = o.slug || 'game-name';
      gform.querySelector('[data-split]').innerHTML = o.exclusive
        ? '<b>Exclusive split.</b> Rewarded video and in-game revenue: developer 70, TagTheTop 30. Banner revenue: all TagTheTop.'
        : '<b>Standard split.</b> Rewarded video and in-game revenue: developer 60, TagTheTop 40. Banner revenue: all TagTheTop.';
      var st = stat(g);
      gform.querySelector('[data-acts-draft]').hidden = st !== 'draft';
      gform.querySelector('[data-acts-live]').hidden = !(st === 'live' || st === 'new');
      gform.querySelector('[data-acts-hidden]').hidden = st !== 'hidden';
      var pill = document.querySelector('[data-gpill]'); pill.setAttribute('data-s', st); pill.textContent = SL[st];
      var name = o.title || 'Add a game';
      document.querySelector('[data-gtitle]').textContent = isNew && !o.title ? 'Add a game' : name;
      document.querySelector('[data-gcrumb]').textContent = isNew ? 'Add a game' : (g.title || name);
      return ok;
    };
    var store = function (o, status, note) {
      var body = {
        title: o.title, slug: o.slug, genreName: o.genre, blurb: o.blurb, description: o.about, buildUrl: o.build,
        reviewAbove: o.max ? Number(String(o.max).split(',').join('')) : null, rankOrder: o.order, exclusive: o.exclusive,
        developerName: o.dev, developerEmail: o.email,
        controls: o.controls.map(function (r) { return r[0] + ': ' + r[1]; }).join('; ').slice(0, 300),
        details: { controls: o.controls, scoring: o.scoring, tested: o.tested, newDays: o.newDays },
        status: status
      };
      say('Saving…');
      var thumbStep = /^data:/.test(o.thumb || '') ? window.tttApi('POST', '/api/admin/images', { dataUrl: o.thumb, purpose: 'thumb' }).then(function (r) { g.thumb = r.url; return r.url; }) : Promise.resolve(o.thumb && o.thumb !== 'placeholder' ? o.thumb : '');
      thumbStep.then(function (url) {
        body.thumbUrl = url;
        return g.id ? window.tttApi('PATCH', '/api/admin/games/' + encodeURIComponent(g.id), body) : window.tttApi('POST', '/api/admin/games', body);
      }).then(function () { flash(note); location.href = 'admin.html'; }, function (err) { say(err.message, true); });
    };
    gform.addEventListener('input', function (e) {
      if (e.target.name === 'title' && !slugTouched) F('slug').value = slugify(e.target.value);
      if (e.target.name === 'slug') slugTouched = true;
      if (e.target.name === 'build' && (g.tested.build || g.tested.score)) { g.tested = {}; paintTests(); }
      refresh();
    });
    gform.addEventListener('change', refresh);
    gform.addEventListener('submit', function (e) { e.preventDefault(); });
    gform.addEventListener('click', function (e) {
      var add = e.target.closest('[data-addrow]'), x = e.target.closest('[data-xrow]');
      if (add) { var k = add.getAttribute('data-addrow'); rowsOf(k).insertAdjacentHTML('beforeend', rowHtml(k, '', '')); rowsOf(k).lastElementChild.querySelector('input').focus(); refresh(); }
      if (x) { x.closest('[data-row]').remove(); refresh(); }
    });
    gform.querySelector('[data-thumbfile]').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0], err = gform.querySelector('[data-thumberr]');
      e.target.value = '';
      if (!f) return;
      if (['image/png', 'image/jpeg', 'image/webp'].indexOf(f.type) === -1) { err.textContent = 'That file is not a JPG, PNG or WebP picture.'; return; }
      if (f.size > 2 * 1024 * 1024) { err.textContent = 'That picture is over 2 MB. Pick a smaller one.'; return; }
      var url = URL.createObjectURL(f), img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight, sw = w, sh = w * 9 / 16;
        if (sh > h) { sh = h; sw = h * 16 / 9; }
        var c = document.createElement('canvas'); c.width = 640; c.height = 360;
        c.getContext('2d').drawImage(img, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, 640, 360);
        URL.revokeObjectURL(url);
        err.textContent = w < 1280 || h < 720 ? 'Uploaded. It is smaller than 1280×720, so it may look soft.' : '';
        g.thumb = c.toDataURL('image/jpeg', 0.82); paintThumb(); refresh();
      };
      img.onerror = function () { URL.revokeObjectURL(url); err.textContent = 'That picture could not be opened. Try another file.'; };
      img.src = url;
    });
    gform.querySelector('[data-testplay]').addEventListener('click', function () {
      var b = F('build').value.trim();
      if (b.indexOf('https://') !== 0 || b.length < 12) { playOut.textContent = 'Enter an https:// address first.'; playOut.style.color = '#b3134f'; return; }
      playOut.style.color = ''; playOut.textContent = 'Opening the link…';
      fetch(b, { mode: 'no-cors', cache: 'no-store' }).then(function () { g.tested.build = true; paintTests(); refresh(); }, function () {
        g.tested.build = false; playOut.style.color = '#b3134f'; playOut.textContent = 'That address did not answer. Check it and try again.'; refresh();
      });
    });
    var need = function () { say('Finish the checklist first.', true); };
    gform.querySelector('[data-savedraft]').addEventListener('click', function () {
      var o = read(); if (!o.title) { say('Give the game a title first.', true); F('title').focus(); return; }
      store(o, 'draft', 'Saved "' + o.title + '" as a draft. It is not on the site yet.');
    });
    gform.querySelector('[data-publish]').addEventListener('click', function () {
      var o = read(); if (!refresh()) return need();
      store(o, o.newDays > 0 ? 'new' : 'live', 'Published "' + o.title + '". It is on the home page now.');
    });
    gform.querySelector('[data-savelive]').addEventListener('click', function () {
      // An open game can be saved with gaps in the checklist; the note says what is still missing.
      var o = read(), full = refresh();
      if (!o.title) { say('Give the game a title first.', true); F('title').focus(); return; }
      var gaps = [];
      if (!full) gform.querySelectorAll('[data-checklist] li:not([data-ok])').forEach(function (li) { gaps.push(li.textContent.trim()); });
      store(o, stat(g), 'Saved changes to "' + o.title + '".' + (gaps.length ? ' Still to fill in: ' + gaps.join(', ') + '.' : ''));
    });
    gform.querySelector('[data-hidegame]').addEventListener('click', function () {
      var o = read(); store(o, 'hidden', 'Hid "' + (o.title || g.title) + '" from the site. Its records are kept.');
    });
    gform.querySelector('[data-showgame]').addEventListener('click', function () {
      // A game that was open before comes back even with gaps in the checklist; the note lists them.
      // One that was never open needs the full checklist, like Publish.
      var o = read(), full = refresh();
      if (!g.publishedAt && !full) return need();
      if (!o.title) { say('Give the game a title first.', true); F('title').focus(); return; }
      var gaps = [];
      if (!full) gform.querySelectorAll('[data-checklist] li:not([data-ok])').forEach(function (li) { gaps.push(li.textContent.trim()); });
      var stillNew = g.publishedAt && o.newDays > 0 && Date.now() < g.publishedAt + o.newDays * 86400000;
      store(o, stillNew ? 'new' : 'live', '"' + o.title + '" is back on the site.' + (gaps.length ? ' Still to fill in: ' + gaps.join(', ') + '.' : ''));
    });
    gform.querySelector('[data-savehidden]').addEventListener('click', function () {
      var o = read(); if (!o.title) { say('Give the game a title first.', true); return; }
      store(o, 'hidden', 'Saved changes to "' + o.title + '". It is still hidden.');
    });
    fill(); refresh();
    };
    if (gid) adminGet('/api/admin/games/' + encodeURIComponent(gid)).then(function (res) { bootEditor(gFromServer(res.game)); }, function () { location.replace('admin.html'); });
    else bootEditor(null);
  }

  // Admin: Pages (what each page shows) and Ads. Both keep their settings in the one home settings
  // row every page reads: each admin page loads what is saved, changes only its own part, and sends it all back.
  var hform = document.querySelector('[data-hform]');
  var HKEY = 'ttt-admin-home';
  var hLoad = function () { try { return JSON.parse(localStorage.getItem(HKEY)); } catch (e) { return null; } };
  var SLIDE_DEFAULTS = { tagOn: true, headOn: true, textOn: true, btnOn: true, pc: 'middle', phone: 'left', ink: 'dark' };
  if (hform) {
    var hPart = hform.getAttribute('data-hpart') || 'pages';
    var hst = document.querySelector('[data-hstatus]');
    var hDirty = function () { hst.style.color = '#b3134f'; hst.textContent = 'Not saved yet. Press Save to show the changes on the site.'; };
    var hSaved = null;
    var imgs = { banners: {} };
    var shrink = function (file, w, h, done, fail) {
      if (['image/png', 'image/jpeg', 'image/webp'].indexOf(file.type) === -1) return fail('That file is not a JPG, PNG or WebP picture.');
      if (file.size > 5 * 1024 * 1024) return fail('That picture is over 5 MB. Pick a smaller one.');
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var iw = im.naturalWidth, ih = im.naturalHeight, sw = iw, sh = iw * h / w;
        if (sh > ih) { sh = ih; sw = ih * w / h; }
        var c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(im, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, w, h);
        URL.revokeObjectURL(url); done(c.toDataURL('image/jpeg', 0.8));
      };
      im.onerror = function () { URL.revokeObjectURL(url); fail('That picture could not be opened. Try another file.'); };
      im.src = url;
    };
    var fieldsOf = function (card) {
      var o = {};
      card.querySelectorAll('[data-f]').forEach(function (el) {
        var k = el.getAttribute('data-f');
        if (el.type === 'radio') { if (el.checked) o[k] = el.value; return; }
        o[k] = el.type === 'checkbox' ? el.checked : el.value;
      });
      return o;
    };
    var setFields = function (card, o) {
      card.querySelectorAll('[data-f]').forEach(function (el) {
        var k = el.getAttribute('data-f'); if (!(k in o)) return;
        if (el.type === 'radio') el.checked = String(o[k]) === el.value;
        else if (el.type === 'checkbox') el.checked = !!o[k];
        else el.value = o[k] == null ? '' : o[k];
      });
    };
    // Options written as data-p="part.key" (switches, lists, choices, numbers).
    var pEls = Array.prototype.slice.call(hform.querySelectorAll('[data-p]'));
    var pParts = {}; pEls.forEach(function (el) { pParts[el.getAttribute('data-p').split('.')[0]] = true; });
    var heroBox = hform.querySelector('[data-hero-items]'), heroWant = null;
    var pGet = function () {
      var out = {};
      Object.keys(pParts).forEach(function (p) { out[p] = {}; });
      pEls.forEach(function (el) {
        var path = el.getAttribute('data-p').split('.');
        if (el.type === 'radio' && !el.checked) return;
        var v = el.type === 'checkbox' ? el.checked : el.value;
        if (v === 'true') v = true; else if (v === 'false') v = false;
        out[path[0]][path[1]] = v;
      });
      if (heroBox && out.shop) out.shop.heroItems = heroWant || [];
      return out;
    };
    var heroDraw = function () {
      if (!heroBox || !heroBox.__items) return;
      var want = heroWant || [];
      heroBox.textContent = '';
      heroBox.__items.forEach(function (it) {
        var l = document.createElement('label'); l.className = 't-tog'; l.style.minHeight = '0';
        var c = document.createElement('input'); c.type = 'checkbox'; c.className = 't-sw'; c.value = it.id; c.checked = want.indexOf(it.id) !== -1;
        c.disabled = !c.checked && want.length >= 3;
        c.addEventListener('change', function () { var w = (heroWant || []).filter(function (x) { return x !== it.id; }); if (c.checked) w.push(it.id); heroWant = w.slice(0, 3); heroDraw(); hDirty(); });
        l.appendChild(c); l.appendChild(document.createTextNode(it.name + (it.kind === 'skin' ? ' (card template)' : ' (avatar)')));
        heroBox.appendChild(l);
      });
    };
    if (heroBox) fetch('/api/shop', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (res) {
      heroBox.__items = (res && res.items || []).filter(function (i) { return i.kind === 'avatar' || i.kind === 'skin'; });
      heroDraw();
    }).catch(function () {});
    var pSet = function (cfg) {
      pEls.forEach(function (el) {
        var path = el.getAttribute('data-p').split('.'), d = PAGE_DEFAULTS[path[0]] || {}, s = cfg && cfg[path[0]];
        var v = s && s[path[1]] !== undefined ? s[path[1]] : d[path[1]];
        if (el.type === 'checkbox') el.checked = !!v;
        else if (el.type === 'radio') el.checked = String(v) === el.value;
        else el.value = v == null ? '' : String(v);
      });
      var shopNow = (cfg && cfg.shop) || PAGE_DEFAULTS.shop;
      heroWant = (shopNow.heroItems || PAGE_DEFAULTS.shop.heroItems).slice(0, 3); heroDraw();
    };
    pSet(null);
    // Pages: tabs. #game, #hof, #shop or #record opens that tab.
    var pTabs = hform.querySelectorAll('[data-ptab]');
    var pShow = function (k) {
      pTabs.forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-ptab') === k ? 'true' : 'false'); });
      hform.querySelectorAll('[data-ppanel]').forEach(function (p) { p.hidden = p.getAttribute('data-ppanel') !== k; });
      try { history.replaceState(null, '', k === 'home' ? location.pathname : '#' + k); } catch (e) {}
    };
    pTabs.forEach(function (b) {
      b.addEventListener('click', function () { pShow(b.getAttribute('data-ptab')); });
      b.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var all = Array.prototype.slice.call(pTabs), n = (all.indexOf(b) + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length;
        all[n].focus(); pShow(all[n].getAttribute('data-ptab'));
      });
    });
    if (pTabs.length && /^#(game|hof|shop|record)$/.test(location.hash)) pShow(location.hash.slice(1));
    // Hall of Fame: at least one of the two tabs stays on.
    var hofG = hform.querySelector('[data-p="hof.games"]'), hofC = hform.querySelector('[data-p="hof.countries"]');
    if (hofG && hofC) [hofG, hofC].forEach(function (el) { el.addEventListener('change', function () { if (!hofG.checked && !hofC.checked) (el === hofG ? hofC : hofG).checked = true; }); });

    // Slides (Pages, Home): 1 to 6, listed top to bottom; each folds as a whole.
    var sList = hform.querySelector('[data-slist]');
    var S_MAX = 6, S_BG = ['var(--sun)', 'var(--mint)', 'var(--pink)'];
    var S_START = [
      { tag: 'Launch week', head: 'Every throne\nis empty', text: 'Set the first record in any game and your name and message go on top.', btn: 'Pick a game', href: '#games', img: '' },
      { tag: 'New games', head: '3 new games,\n0 champions', text: 'Sudoku, Memory Match and Pinball just arrived. The first record takes the top.', btn: 'Play the new games', href: '#games', img: '' },
      { tag: 'Share your rank', head: 'Say it\nfrom the top', text: 'Take a rank, write your message, and send the card to your friends.', btn: 'See the Hall of Fame', href: 'hall-of-fame.html', img: '' }
    ].map(function (s) { return Object.assign({}, SLIDE_DEFAULTS, s); });
    var slideCards = function () { return sList ? Array.prototype.slice.call(sList.querySelectorAll('[data-slide]')) : []; };
    var POS_NAME = { top: 'Top', middle: 'Middle', bottom: 'Bottom', left: 'Left', center: 'Center' };
    if (sList) {
      var sTpl = hform.querySelector('[data-stpl]'), sCount = hform.querySelector('[data-scount]');
      var sMinus = hform.querySelector('[data-sminus]'), sPlus = hform.querySelector('[data-splus]');
      var sDim = function (bt, off) { bt.disabled = off; bt.style.opacity = off ? '0.35' : ''; bt.style.cursor = off ? 'default' : 'pointer'; };
      var sSum = function (card) {
        var o = fieldsOf(card), i = slideCards().indexOf(card);
        card.querySelector('[data-shead]').textContent = String(o.head || '').replace(/\n/g, ' ') || '(no heading)';
        card.querySelector('[data-sinfo]').textContent = 'PC: ' + POS_NAME[o.pc] + ' · Phone: ' + POS_NAME[o.phone] + ' · ' + (o.ink === 'light' ? 'Light' : 'Dark') + ' text';
        var sw = card.querySelector('[data-ssw]'); sw.style.backgroundColor = S_BG[i % S_BG.length]; sw.style.backgroundImage = card.__img ? 'url(' + card.__img + ')' : '';
        // a part switched off greys out its box
        ['tag', 'head', 'text', 'btn'].forEach(function (k) { var f = card.querySelector('[data-f="' + k + '"]'); if (f) f.classList.toggle('t-off-field', o[k + 'On'] === false); });
        var href = card.querySelector('[data-f="href"]'); if (href) href.classList.toggle('t-off-field', o.btnOn === false);
      };
      var sRenumber = function () {
        var cards = slideCards();
        cards.forEach(function (card, i) {
          card.querySelector('[data-sname]').textContent = 'Slide ' + (i + 1);
          var del = card.querySelector('[data-sdel]'); del.setAttribute('aria-label', 'Delete slide ' + (i + 1)); sDim(del, cards.length < 2);
          card.querySelector('[data-sprev]').setAttribute('aria-label', 'Preview slide ' + (i + 1));
          card.querySelector('[data-simg]').style.backgroundColor = S_BG[i % S_BG.length];
          // radio groups need a name of their own in each slide
          card.querySelectorAll('input[type="radio"][data-f]').forEach(function (r) { r.name = 's' + i + '-' + r.getAttribute('data-f'); });
          sSum(card);
        });
        sCount.textContent = cards.length;
        sDim(sMinus, cards.length < 2); sDim(sPlus, cards.length >= S_MAX);
      };
      var sOpen = function (card, open) { card.setAttribute('data-open', open ? 'true' : 'false'); card.querySelector('[data-stoggle]').setAttribute('aria-expanded', open ? 'true' : 'false'); };
      var sAdd = function (o) {
        var card = sTpl.content.firstElementChild.cloneNode(true);
        var view = card.querySelector('[data-simg]'), clear = card.querySelector('[data-sclear]'), err = card.querySelector('[data-serr]');
        card.__img = '';
        card.__show = function (data) { card.__img = data || ''; view.style.backgroundImage = data ? 'url(' + data + ')' : ''; clear.hidden = !data; sSum(card); };
        card.querySelector('[data-sfile]').addEventListener('change', function (e) {
          var f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
          shrink(f, 1920, 600, function (d) { err.textContent = ''; card.__show(d); hDirty(); }, function (m) { err.textContent = m; });
        });
        clear.addEventListener('click', function () { card.__show(''); hDirty(); });
        card.querySelector('[data-sdel]').addEventListener('click', function () { if (slideCards().length < 2) return; card.remove(); sRenumber(); hDirty(); });
        card.querySelector('[data-stoggle]').addEventListener('click', function () { sOpen(card, card.getAttribute('data-open') !== 'true'); });
        card.querySelector('[data-sprev]').addEventListener('click', function () { spvOpen(card); });
        card.addEventListener('input', function () { sSum(card); }); card.addEventListener('change', function () { sSum(card); });
        sList.appendChild(card);
        setFields(card, Object.assign({}, SLIDE_DEFAULTS, o || {})); card.__show(o && o.img);
        return card;
      };
      var sSet = function (list) { sList.textContent = ''; list.slice(0, S_MAX).forEach(sAdd); sRenumber(); var c0 = slideCards()[0]; if (c0) sOpen(c0, true); };
      sPlus.addEventListener('click', function () { if (slideCards().length >= S_MAX) return; var card = sAdd(S_START[slideCards().length % S_START.length]); sRenumber(); sOpen(card, true); hDirty(); card.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
      sMinus.addEventListener('click', function () { var cards = slideCards(); if (cards.length < 2) return; cards[cards.length - 1].remove(); sRenumber(); hDirty(); });
      sSet(S_START);
      // Preview: the slide as a PC and a phone will show it, before it is saved.
      var spv = document.querySelector('[data-spv]'), spvBack = null;
      var spvWords = function (box, o, phone) {
        box.textContent = '';
        var light = o.ink === 'light', col = light ? '#ffffff' : 'var(--ink)';
        var words = document.createElement('div'), btn = null;
        words.style.cssText = phone
          ? 'position: absolute; left: 14px; right: ' + (o.phone === 'center' ? '14px' : '130px') + '; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center; gap: 4px;' + (o.phone === 'center' ? ' align-items: center; text-align: center' : ' align-items: flex-start')
          : 'position: absolute; left: 32px; top: 18px; bottom: 18px; width: 250px; display: flex; flex-direction: column; gap: 6px; align-items: flex-start; justify-content: ' + ({ top: 'flex-start', middle: 'center', bottom: 'flex-end' }[o.pc]);
        var add = function (on, el) { if (on) words.appendChild(el); };
        var tag = document.createElement('span'); tag.textContent = o.tag;
        tag.style.cssText = phone ? 'height: 18px; padding: 0 8px; display: inline-flex; align-items: center; border-radius: 999px; background: var(--ink); color: var(--paper); font-size: 10px; font-weight: 800'
          : 'height: 18px; padding: 0 8px; display: inline-flex; align-items: center; border: 1.5px solid var(--ink); border-radius: 999px; background: var(--pink); color: var(--ink); font-size: 9px; font-weight: 800';
        var h = document.createElement('span'); h.className = 't-display'; h.style.cssText = 'color: ' + col + '; line-height: 1.05; font-size: ' + (phone ? '16px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%' : '24px');
        String(o.head || '').split('\n').slice(0, phone ? 1 : 2).forEach(function (line, n) { if (n) h.appendChild(document.createElement('br')); h.appendChild(document.createTextNode(phone ? String(o.head).replace(/\n/g, ' ') : line)); });
        var t = document.createElement('span'); t.textContent = o.text; t.style.cssText = 'color: ' + col + '; font-size: ' + (phone ? '10px' : '9px') + '; line-height: 1.35; font-weight: 600';
        btn = document.createElement('span'); btn.textContent = o.btn;
        btn.style.cssText = 'height: ' + (phone ? '24px' : '22px') + '; padding: 0 10px; display: inline-flex; align-items: center; border-radius: ' + (phone ? '999px' : '6px') + '; background: var(--ink); color: var(--paper); font-size: 10px; font-weight: 800; box-shadow: 2px 2px 0 var(--pink); white-space: nowrap';
        add(o.tagOn && o.tag, tag); add(o.headOn && o.head, h); add(o.textOn && o.text, t);
        if (o.btnOn && o.btn) {
          if (phone && o.phone !== 'center') { btn.style.position = 'absolute'; btn.style.right = '12px'; btn.style.top = '50%'; btn.style.marginTop = '-12px'; box.appendChild(btn); }
          else { btn.style.marginTop = '2px'; words.appendChild(btn); }
        }
        box.appendChild(words);
        if (!phone) {
          var live = document.createElement('div'); live.style.cssText = 'position: absolute; right: 24px; top: 20px; width: 250px; height: 150px; box-sizing: border-box; border: 2px solid var(--ink); border-radius: 10px; background: var(--paper); box-shadow: 3px 3px 0 var(--ink); padding: 8px 10px; font-family: var(--display); font-size: 11px; color: var(--ink)';
          live.textContent = 'Live records'; box.appendChild(live);
        }
      };
      var spvOpen = function (card) {
        var o = fieldsOf(card), i = slideCards().indexOf(card), bg = S_BG[i % S_BG.length];
        spv.querySelector('#spv-h').textContent = 'Slide ' + (i + 1) + ' preview';
        spv.querySelector('[data-spv-info]').textContent = card.querySelector('[data-sinfo]').textContent + '. Not saved yet.';
        [['[data-spv-pc]', false], ['[data-spv-ph]', true]].forEach(function (x) {
          var box = spv.querySelector(x[0]); box.style.backgroundColor = bg; box.style.backgroundImage = card.__img ? 'url(' + card.__img + ')' : '';
          spvWords(box, o, x[1]);
        });
        spvBack = card.querySelector('[data-sprev]');
        spv.hidden = false; spv.querySelector('[data-spv-close]').focus();
      };
      var spvClose = function () { spv.hidden = true; if (spvBack) spvBack.focus(); };
      spv.querySelector('[data-spv-close]').addEventListener('click', spvClose);
      spv.addEventListener('click', function (e) { if (e.target === spv) spvClose(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !spv.hidden) spvClose(); });
    }

    // Ads: one card per place.
    var bannerCards = hform.querySelectorAll('[data-banner]');
    bannerCards.forEach(function (card) {
      var key = card.getAttribute('data-banner'), view = card.querySelector('[data-bimg]'), err = card.querySelector('[data-berr]'), type = card.querySelector('[data-f="type"]');
      var show = function (data) { imgs.banners[key] = data || ''; if (data) { view.style.backgroundImage = 'url(' + data + ')'; view.style.backgroundSize = 'cover'; } else { view.style.backgroundImage = ''; view.style.backgroundSize = ''; } };
      var mode = function () { card.querySelector('[data-b-network]').hidden = type.value !== 'network'; card.querySelector('[data-b-image]').hidden = type.value !== 'image'; };
      card.__show = show; card.__mode = mode;
      type.addEventListener('change', mode);
      card.querySelector('[data-bfile]').addEventListener('change', function (e) {
        var f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
        shrink(f, 600, 500, function (d) { err.textContent = ''; show(d); hDirty(); }, function (m) { err.textContent = m; });
      });
      setFields(card, { type: 'network', phone: true }); mode();
    });
    var BANNER_START = { type: 'network', img: '', href: '', from: '', until: '', phone: true };

    // What this admin page owns in the settings, read from the form.
    var readOwn = function () {
      var own = pGet();
      if (sList) {
        own.slides = slideCards().map(function (card) { var o = fieldsOf(card); o.on = true; o.img = card.__img || ''; return o; });
        own.auto = Math.max(0, Math.min(60, parseInt(hform.querySelector('[data-h="auto"]').value, 10) || 0));
        own.perPage = parseInt(hform.querySelector('[data-h="perPage"]').value, 10) || 18;
        own.sort = hform.querySelector('[data-h="sort"]').value;
      }
      if (bannerCards.length) {
        own.banners = {};
        bannerCards.forEach(function (card) { var k = card.getAttribute('data-banner'), o = fieldsOf(card); o.img = imgs.banners[k] || ''; own.banners[k] = o; });
      }
      return own;
    };
    var fillOwn = function (cfg) {
      cfg = cfg || {};
      pSet(cfg);
      if (sList) {
        var keep = (cfg.slides || []).filter(function (sl) { return sl && sl.on !== false; }); sSet(keep.length ? keep : S_START);
        hform.querySelector('[data-h="auto"]').value = cfg.auto == null ? 6 : cfg.auto; hform.querySelector('[data-h="perPage"]').value = cfg.perPage || 18; hform.querySelector('[data-h="sort"]').value = cfg.sort || 'listed';
      }
      bannerCards.forEach(function (card) { var o = Object.assign({}, BANNER_START, (cfg.banners || {})[card.getAttribute('data-banner')] || {}); setFields(card, o); card.__show(o.img); card.__mode(); });
    };
    var hCache = function (cfg) { try { if (cfg) localStorage.setItem(HKEY, JSON.stringify(cfg)); else localStorage.removeItem(HKEY); } catch (e) {} };
    // The saved settings come from the server, so every admin sees the same thing.
    fetch('/api/admin/home', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (res) {
      if (res && res.home && res.home.slides) { hSaved = res.home; fillOwn(res.home); hst.textContent = ''; }
    }).catch(function () { hst.style.color = '#b3134f'; hst.textContent = 'The saved settings could not be loaded. Reload the page.'; });
    hform.addEventListener('input', hDirty); hform.addEventListener('change', hDirty);
    var hSend = function (own, btn, done) {
      // Pictures chosen from this computer are uploaded first; the settings then point at them.
      var sendPic = function (data, purpose) {
        return /^data:/.test(data || '') ? window.tttApi('POST', '/api/admin/images', { dataUrl: data, purpose: purpose }).then(function (r) { return r.url; }) : Promise.resolve(data || '');
      };
      if (btn) btn.disabled = true; hst.style.color = 'var(--muted)'; hst.textContent = 'Saving…';
      var cardsNow = slideCards(), jobs = (own.slides || []).map(function (sl, i) { return sendPic(sl.img, 'slide').then(function (u) { sl.img = u; if (cardsNow[i]) cardsNow[i].__show(u); }); });
      bannerCards.forEach(function (card) { var k = card.getAttribute('data-banner'); if (own.banners && own.banners[k]) jobs.push(sendPic(own.banners[k].img, 'banner').then(function (u) { own.banners[k].img = u; card.__show(u); })); });
      Promise.all(jobs).then(function () {
        var base = hSaved ? JSON.parse(JSON.stringify(hSaved)) : { slides: S_START, auto: 6, perPage: 18, sort: 'listed' };
        return window.tttApi('PUT', '/api/admin/home', { home: Object.assign(base, own) });
      }).then(function (res) {
        hSaved = res.home; hCache(res.home);
        if (btn) btn.disabled = false; hst.style.color = 'var(--ink)'; hst.textContent = done;
      }).catch(function (err) { if (btn) btn.disabled = false; hst.style.color = '#b3134f'; hst.textContent = 'Not saved. ' + err.message; });
    };
    hform.querySelector('[data-hsave]').addEventListener('click', function () {
      var own = readOwn(), bad = '', badCard = null;
      (own.slides || []).forEach(function (sl, i) { if (!bad && sl.headOn !== false && !String(sl.head).trim()) { bad = 'Slide ' + (i + 1) + ' needs a heading, or switch the heading off.'; badCard = slideCards()[i]; } });
      Object.keys(own.banners || {}).forEach(function (k) { var bn = own.banners[k]; if (bn.type === 'image' && !bn.img) bad = 'Upload a picture for the place you set to "My own banner".'; if (bn.type === 'image' && bn.href && bn.href.indexOf('https://') !== 0) bad = 'A banner address has to start with https://'; });
      if (bad) {
        hst.style.color = '#b3134f'; hst.textContent = 'Not saved. ' + bad;
        if (badCard) { if (pTabs.length) pShow('home'); sOpen(badCard, true); var hf = badCard.querySelector('[data-f="head"]'); hf.scrollIntoView({ block: 'center' }); hf.focus(); }
        return;
      }
      hSend(own, this, hPart === 'ads' ? 'Saved. The ads change on the site now.' : 'Saved. The pages show it now.');
    });
    // Back to the defaults: only this admin page's part.
    var adsAtDefault = function (cfg) {
      if (!cfg) return true;
      var b = cfg.banners || {}, a = cfg.ads || {};
      return Object.keys(b).every(function (k) { return b[k].type === 'network' && !b[k].img && b[k].phone !== false; })
        && Object.keys(PAGE_DEFAULTS.ads).every(function (k) { return a[k] === undefined || a[k] === PAGE_DEFAULTS.ads[k]; });
    };
    hform.querySelector('[data-hreset]').addEventListener('click', function () {
      fillOwn({});
      // When nothing else is set either, the saved settings are removed altogether.
      if (hPart === 'pages' && adsAtDefault(hSaved)) {
        hst.style.color = 'var(--muted)'; hst.textContent = 'Saving…';
        window.tttApi('PUT', '/api/admin/home', { home: null }).then(function () { hSaved = null; hCache(null); hst.style.color = 'var(--ink)'; hst.textContent = 'Back to the defaults.'; },
          function (err) { hst.style.color = '#b3134f'; hst.textContent = 'Not changed. ' + err.message; });
        return;
      }
      hSend(readOwn(), null, 'Back to the defaults.');
    });
  }
  // Admin: records to review and each game's board, from the server
  var rec = document.querySelector('[data-queue]');
  if (rec) {
    var qcount = document.querySelector('[data-qcount]'), qempty = rec.querySelector('[data-qempty]');
    var qRows = Array.prototype.slice.call(rec.querySelectorAll('[data-rrow]'));
    var reviewTpl = qRows.filter(function (r) { return r.querySelector('[data-rm-row]'); })[0].cloneNode(true);
    var reportTpl = qRows.filter(function (r) { return r.querySelector('[data-hide-msg]'); })[0].cloneNode(true);
    var boardEl = document.querySelector('[data-board]'), boardTplRow = boardEl.querySelector('[data-rrow]').cloneNode(true);
    var bgame = document.querySelector('[data-bgame]'), bnote = document.querySelector('[data-bnote]');
    var nfmt = function (n) { return Number(n).toLocaleString('en-US'); };
    var agoText = function (at) {
      var s = Math.max(0, Math.floor(Date.now() / 1000) - at);
      return s < 3600 ? Math.max(1, Math.floor(s / 60)) + ' min ago' : s < 86400 ? Math.floor(s / 3600) + ' h ago' : Math.floor(s / 86400) + ' d ago';
    };
    var patchRec = function (id, body) { return window.tttApi('PATCH', '/api/admin/records/' + encodeURIComponent(id), body); };
    var msgCell = function (cell, r) {
      cell.textContent = '';
      if (r.messageHidden) { var h = document.createElement('span'); h.style.color = 'var(--muted)'; h.textContent = 'Hidden by admin'; cell.appendChild(h); }
      else cell.textContent = r.message || '';
    };
    var qPending = function () { var n = rec.querySelectorAll('[data-rrow]:not([data-done])').length; qcount.textContent = n; qempty.hidden = n > 0; };
    var qFail = function (row, err) { var acts = row.lastElementChild; var e = acts.querySelector('[data-err]') || acts.appendChild(document.createElement('span')); e.setAttribute('data-err', ''); e.style.color = '#b3134f'; e.textContent = err.message; };
    var qDone = function (row, what, undo) {
      var acts = row.lastElementChild;
      row.setAttribute('data-done', ''); row.__acts = acts.innerHTML;
      acts.innerHTML = '<span style="font-weight: 700">' + what + '</span>' + (undo ? '<button type="button" class="t-chipbtn" data-undo>Undo</button>' : '');
      row.__undo = undo; qPending();
    };
    var adminQueue = function () {
      Promise.all([adminGet('/api/admin/records?status=review&limit=100'), adminGet('/api/admin/records?reported=1&limit=100')]).then(function (res) {
        rec.querySelectorAll('[data-rrow]').forEach(function (r) { r.remove(); });
        var seen = {};
        res[0].records.concat(res[1].records).forEach(function (r) {
          if (seen[r.id]) return; seen[r.id] = true;
          var review = r.status === 'review', row = (review ? reviewTpl : reportTpl).cloneNode(true), c = row.children;
          row.__rec = r;
          c[0].textContent = r.game.title; c[1].textContent = review ? '' : (r.best ? 'Best' : '');
          putName(c[2], r.initials, r.country, r.countryHidden ? 't-nat-dim' : ''); c[3].textContent = nfmt(r.score); msgCell(c[4], r);
          c[5].firstElementChild.textContent = review ? 'Beyond the review limit (' + (r.game.reviewAbove == null ? 'none' : nfmt(r.game.reviewAbove)) + ')' : 'Reported by ' + r.openReports + (r.openReports === 1 ? ' player' : ' players');
          rec.insertBefore(row, qempty);
        });
        qPending();
      }, function () { qempty.hidden = false; qempty.textContent = 'The records could not be loaded. Reload the page.'; });
    };
    var adminBoard = function () {
      if (!bgame.value) return;
      adminGet('/api/admin/records?board=1&limit=100&game=' + encodeURIComponent(bgame.value)).then(function (res) {
        boardEl.querySelectorAll('[data-rrow]').forEach(function (r) { r.remove(); });
        var place = 0;
        res.records.forEach(function (r) {
          var row = boardTplRow.cloneNode(true), c = row.children, gone = r.status === 'removed';
          row.__rec = r;
          if (!gone) place += 1;
          c[0].textContent = gone ? '' : '#' + place; putName(c[1], r.initials, r.country, r.countryHidden ? 't-nat-dim' : ''); c[2].textContent = nfmt(r.score); msgCell(c[3], r); c[4].textContent = agoText(r.at);
          if (gone) row.setAttribute('data-removed', '');
          c[5].querySelector('[data-rm-row]').textContent = gone ? 'Restore' : 'Remove';
          c[5].querySelector('[data-hide-msg]').textContent = r.messageHidden ? 'Show message' : 'Hide message';
          c[5].querySelector('[data-hide-msg]').hidden = gone || (!r.message && !r.messageHidden);
          boardEl.appendChild(row);
        });
        if (bnote) { bnote.hidden = res.records.length > 0; bnote.textContent = 'No records in this game yet.'; }
      }, function () { if (bnote) { bnote.hidden = false; bnote.textContent = 'The board could not be loaded. Reload the page.'; } });
    };
    document.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var row = b.closest('[data-rrow]'); if (!row || !row.__rec) return;
      var r = row.__rec, inQueue = rec.contains(row);
      if (b.hasAttribute('data-undo')) {
        b.disabled = true;
        patchRec(r.id, row.__undo).then(function () { adminQueue(); adminBoard(); }, function (err) { b.disabled = false; qFail(row, err); });
        return;
      }
      b.disabled = true;
      var qAfter = function (what, undo) { return function () { if (inQueue) { qDone(row, what, undo); adminBoard(); } else { adminBoard(); adminQueue(); } }; };
      var qOops = function (err) { b.disabled = false; qFail(row, err); };
      if (b.hasAttribute('data-ok-row')) {
        if (r.status === 'review') patchRec(r.id, { status: 'public' }).then(qAfter('Approved', { status: 'review' }), qOops);
        else patchRec(r.id, {}).then(qAfter('Kept', null), qOops);
      } else if (b.hasAttribute('data-hide-msg')) {
        patchRec(r.id, { messageHidden: !r.messageHidden }).then(qAfter('Message hidden', { messageHidden: false }), qOops);
      } else if (b.hasAttribute('data-rm-row')) {
        var back = r.status === 'removed';
        patchRec(r.id, { status: back ? 'public' : 'removed' }).then(qAfter('Record removed', { status: r.status }), qOops);
      }
    });
    adminGet('/api/admin/games').then(function (res) {
      bgame.innerHTML = '';
      res.games.filter(function (g) { return g.status === 'live' || g.status === 'new'; }).forEach(function (g) {
        var o = document.createElement('option'); o.value = g.slug; o.textContent = g.title; bgame.appendChild(o);
      });
      var first = res.games.filter(function (g) { return g.recordCount > 0 && (g.status === 'live' || g.status === 'new'); })[0];
      if (first) bgame.value = first.slug;
      adminBoard();
    }, function () {});
    bgame.addEventListener('change', adminBoard);
    boardEl.querySelectorAll('[data-rrow]').forEach(function (r) { r.remove(); });
    adminQueue();
  }

  // Admin: messages from the Contact page. One list; a row opens in place (several can be open);
  // ticked rows get the bar above. Delete moves to Trash, which is emptied after 30 days.
  var inbox = document.querySelector('[data-inbox]');
  if (inbox) {
    var iList = inbox.querySelector('[data-inbox-list]'), iEmpty = inbox.querySelector('[data-inbox-empty]'), iBox = inbox.querySelector('[data-inbox-box]');
    var iBar = inbox.querySelector('[data-inbox-bar]'), iAll = inbox.querySelector('[data-inbox-all]');
    var iTab = 'new', iMail = { on: false, replyTo: '' }, iOpen = {}, iPicked = {}, iRows = [], iDays = 30;
    var ACTS = {
      new: [['done', 'Mark done'], ['hold', 'On hold'], ['trash', 'Delete']],
      done: [['new', 'Move to New'], ['hold', 'On hold'], ['trash', 'Delete']],
      hold: [['new', 'Move to New'], ['done', 'Mark done'], ['trash', 'Delete']],
      trash: [['restore', 'Restore']]
    };
    var iWhen = function (t) { var d = new Date(t * 1000); return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ', ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); };
    var iEl = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    var iBtn = function (label, cls) { var b = iEl('button', 't-btn ' + (cls || 't-btn-paper'), label); b.type = 'button'; return b; };
    var move = function (ids, to, btn) {
      if (btn) btn.disabled = true;
      return window.tttApi('POST', '/api/admin/messages/bulk', { ids: ids, status: to }).then(function () {
        ids.forEach(function (id) { delete iPicked[id]; });
        iLoad();
      }, function (e) { if (btn) { btn.disabled = false; btn.textContent = e.message; } });
    };
    var syncBar = function () {
      var ids = Object.keys(iPicked);
      iBar.hidden = !ids.length;
      inbox.querySelector('[data-inbox-picked]').textContent = ids.length + ' selected';
      iAll.checked = !!iRows.length && ids.length === iRows.length;
      iAll.indeterminate = !!ids.length && ids.length < iRows.length;
      iList.querySelectorAll('[data-inbox-row]').forEach(function (r) { var on = !!iPicked[r.getAttribute('data-inbox-row')]; r.toggleAttribute('data-picked', on); r.querySelector('input').checked = on; });
    };
    var fillBar = function () {
      var box = inbox.querySelector('[data-inbox-bulk]'); box.textContent = '';
      ACTS[iTab].forEach(function (a) {
        var b = iBtn(a[1], a[0] === 'trash' ? 't-mdel' : 't-btn-paper'); b.setAttribute('data-inbox-bulk-do', a[0]);
        b.addEventListener('click', function () { move(Object.keys(iPicked), a[0], b); });
        box.append(b);
      });
    };
    var panelFor = function (m) {
      var pnl = iEl('div', 't-mpanel'); pnl.setAttribute('data-inbox-panel', m.id);
      var meta = iEl('div', ''); meta.style.cssText = 'font-size: 13px; color: var(--muted)';
      var who = iEl('b', '', m.email); who.style.color = 'var(--ink)'; meta.append(who);
      var bit = function (t) { var x = iEl('span', '', t); x.style.marginLeft = '12px'; meta.append(x); };
      if (m.member) bit('Member ' + m.member.initials);
      if (m.page) bit('Sent after visiting ' + m.page);
      if (m.status === 'trash' && m.trashedAt) bit('Deleted for good on ' + new Date((m.trashedAt + iDays * 86400) * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
      var body = iEl('p', '', m.message); body.style.cssText = 'margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; font-size: 14px; line-height: 1.55';
      pnl.append(meta, body);
      (m.replies || []).forEach(function (x) {
        var b = iEl('div', ''); b.style.cssText = 'padding: 12px 14px; border-radius: 12px; background: var(--paper); border-left: 4px solid var(--lime)';
        var h = iEl('div', '', 'Replied' + (x.admin ? ' by ' + x.admin : '') + ', ' + iWhen(x.createdAt) + '. Answers go to ' + x.replyTo); h.style.cssText = 'font-size: 12px; color: var(--muted); margin-bottom: 4px';
        var t = iEl('p', '', x.body); t.style.cssText = 'margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; font-size: 14px; line-height: 1.55';
        b.append(h, t); pnl.append(b);
      });
      var acts = iEl('div', ''); acts.style.cssText = 'display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px';
      var mail = iEl('a', '', 'Open in mail app'); mail.style.cssText = 'font-size: 13px; font-weight: 600; text-decoration: underline; text-underline-offset: 3px';
      mail.href = 'mailto:' + encodeURIComponent(m.email) + '?subject=' + encodeURIComponent('Re: ' + (m.subject || 'your message to TagTheTop')) + '&body=' + encodeURIComponent('\n\n---\nYou wrote:\n' + m.message);
      acts.append(mail);
      ACTS[m.status].forEach(function (a) { var b = iBtn(a[1]); b.setAttribute('data-inbox-do', a[0]); b.addEventListener('click', function () { move([m.id], a[0], b); }); acts.append(b); });
      pnl.append(acts);
      if (m.status === 'trash') return pnl;
      var open = iBtn((m.replies || []).length ? 'Reply again' : 'Reply'); open.setAttribute('data-inbox-reply', ''); acts.append(open);
      // the reply box: where their answer goes, the text, Send
      var form = iEl('form', ''); form.noValidate = true; form.hidden = true; form.setAttribute('data-inbox-form', '');
      form.style.cssText = 'display: flex; flex-direction: column; gap: 12px; padding: 16px 18px; border-radius: 12px; background: var(--paper)';
      var toLab = iEl('label', 't-field'); toLab.style.cssText = 'width: 340px; max-width: 100%'; toLab.append('Answers go to');
      var toIn = document.createElement('input'); toIn.className = 't-input'; toIn.type = 'email'; toIn.name = 'replyTo'; toIn.value = iMail.replyTo || ''; toIn.style.fontWeight = '400'; toLab.append(toIn);
      var txLab = iEl('label', 't-field'); txLab.append('Your reply to ' + m.email);
      var tx = document.createElement('textarea'); tx.className = 't-input'; tx.name = 'body'; tx.rows = 5; tx.maxLength = 5000; tx.style.cssText = 'height: auto; min-height: 120px; padding: 12px 14px; line-height: 1.5; resize: vertical; font-weight: 400';
      var hint = iEl('span', '', 'Their message is quoted under your reply.'); hint.style.cssText = 'font-size: 12px; font-weight: 400; color: var(--muted)';
      txLab.append(tx, hint);
      var fErr = iEl('div', 't-err'); fErr.setAttribute('role', 'alert');
      var fRow = iEl('div', ''); fRow.style.cssText = 'display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px';
      var send = iEl('button', 't-btn t-btn-ink', 'Send reply'); send.type = 'submit'; send.setAttribute('data-inbox-send', ''); send.style.cssText = 'height: 40px; padding: 0 16px; font-size: 14px';
      var cancel = iEl('button', 't-textbtn', 'Cancel'); cancel.type = 'button'; cancel.style.fontSize = '13px';
      fRow.append(send, cancel);
      form.append(toLab, txLab, fErr, fRow);
      if (!iMail.on) {
        send.disabled = true;
        var off = iEl('p', '', 'Sending mail is not set up yet, so Send reply is off. Until then, use Open in mail app.');
        off.style.cssText = 'margin: 0; padding: 10px 12px; border: 2px dashed var(--line); border-radius: 10px; font-size: 13px; color: var(--muted)';
        form.insertBefore(off, toLab);
      }
      open.addEventListener('click', function () { form.hidden = false; open.hidden = true; tx.focus(); });
      cancel.addEventListener('click', function () { form.hidden = true; open.hidden = false; fErr.textContent = ''; });
      form.addEventListener('submit', function (e) {
        e.preventDefault(); fErr.textContent = '';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(toIn.value.trim())) { fErr.textContent = 'Enter the address answers should go to.'; toIn.focus(); return; }
        if (!tx.value.trim()) { fErr.textContent = 'Write your reply.'; tx.focus(); return; }
        send.disabled = true; send.textContent = 'Sending…';
        window.tttApi('POST', '/api/admin/messages/' + encodeURIComponent(m.id) + '/reply', { body: tx.value, replyTo: toIn.value.trim() })
          .then(iLoad, function (e2) { fErr.textContent = e2.message; send.disabled = false; send.textContent = 'Send reply'; });
      });
      pnl.append(form);
      return pnl;
    };
    var rowFor = function (m) {
      var row = iEl('div', 't-mrow'); row.setAttribute('data-inbox-row', m.id); row.setAttribute('role', 'button'); row.tabIndex = 0;
      var box = document.createElement('input'); box.type = 'checkbox'; box.setAttribute('aria-label', 'Select the message from ' + m.email);
      var from = iEl('span', 't-mell', m.email);
      var topic = iEl('span', ''); topic.append(iEl('span', 't-mchip', m.topicName));
      var subj = iEl('span', 't-mell');
      var sb = iEl('b', '', m.subject || 'No subject'); sb.style.fontSize = '14px'; if (!m.subject) sb.style.color = 'var(--muted)';
      var prev = iEl('span', '', '  ' + m.message.replace(/\s+/g, ' ')); prev.style.color = 'var(--muted)'; prev.style.whiteSpace = 'pre';
      subj.append(sb, prev);
      var when = iEl('span', '', iWhen(m.createdAt)); when.style.cssText = 'color: var(--muted); text-align: right; white-space: nowrap';
      var chev = iEl('span', ''); chev.innerHTML = '<svg class="t-mchev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#17142b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
      row.append(box, from, topic, subj, when, chev);
      var pnl = null;
      var setOpen = function (on) {
        row.setAttribute('aria-expanded', on ? 'true' : 'false');
        if (on) { iOpen[m.id] = 1; if (!pnl) { pnl = panelFor(m); row.after(pnl); } pnl.hidden = false; }
        else { delete iOpen[m.id]; if (pnl) pnl.hidden = true; }
      };
      box.addEventListener('click', function (e) { e.stopPropagation(); if (box.checked) iPicked[m.id] = 1; else delete iPicked[m.id]; syncBar(); });
      row.addEventListener('click', function () { setOpen(row.getAttribute('aria-expanded') !== 'true'); });
      row.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target === row) { e.preventDefault(); row.click(); } });
      iList.append(row);
      setOpen(!!iOpen[m.id]);
    };
    var iLoad = function () {
      inbox.querySelectorAll('[data-inbox-tab]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-inbox-tab') === iTab)); });
      adminGet('/api/admin/messages?status=' + iTab).then(function (r) {
        iMail = r.mail || { on: false, replyTo: '' }; iDays = r.trashDays || 30;
        ['new', 'done', 'hold', 'trash'].forEach(function (k) { inbox.querySelector('[data-inbox-count="' + k + '"]').textContent = r.counts[k] || 0; });
        iRows = r.messages;
        Object.keys(iPicked).forEach(function (id) { if (!iRows.some(function (m) { return m.id === id; })) delete iPicked[id]; });
        iList.textContent = '';
        iRows.forEach(rowFor);
        iBox.hidden = !iRows.length;
        iEmpty.hidden = iRows.length > 0;
        iEmpty.textContent = { new: 'No new messages.', done: 'Nothing marked done yet.', hold: 'Nothing on hold.', trash: 'Trash is empty. Deleted messages stay here for 30 days.' }[iTab];
        fillBar(); syncBar();
      }, function () { iList.textContent = ''; iBox.hidden = true; iEmpty.hidden = false; iEmpty.textContent = 'The messages could not be loaded. Log in as an admin and reload the page.'; });
    };
    iAll.addEventListener('change', function () { iPicked = {}; if (iAll.checked) iRows.forEach(function (m) { iPicked[m.id] = 1; }); syncBar(); });
    inbox.querySelector('[data-inbox-clear]').addEventListener('click', function () { iPicked = {}; syncBar(); });
    inbox.querySelectorAll('[data-inbox-tab]').forEach(function (b) { b.addEventListener('click', function () { iTab = b.getAttribute('data-inbox-tab'); iPicked = {}; iOpen = {}; iLoad(); }); });
    iLoad();
  }

  // Admin: traffic, from the server's daily counts
  var tbox = document.querySelector('[data-traffic]');
  if (tbox) {
    var tFmt = function (n) { return Number(n || 0).toLocaleString('en-US'); };
    var tDay = function (d) { var p = d.split('-'); return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+p[1] - 1] + ' ' + (+p[2]); };
    var tRatio = function (a, b) { return b ? (a / b).toFixed(1).replace(/\.0$/, '') : '0'; };
    var tPct = function (a, b) { return b ? Math.round(a * 100 / b) + '%' : '0%'; };
    var PAGES = { home: 'Home', record: 'Record pages (shared links)', 'hall-of-fame': 'Hall of Fame', 'gift-shop': 'Gift Shop', 'my-records': 'My records', 'my-items': 'My items', account: 'Account', contact: 'Contact', game: 'Game page', other: 'Other pages' };
    var SOURCES = { direct: 'Direct or unknown', 'shared record': 'Shared record links', 't.co': 't.co (X)', 'x.com': 'x.com (X)' };
    var cell = function (content) { var sp = document.createElement('span'); if (content && content.nodeType) sp.append(content); else sp.textContent = content; return sp; };
    var fillBox = function (name, rows, make) {
      var b = tbox.querySelector('[data-tbox="' + name + '"] [data-trows]');
      b.textContent = '';
      if (!rows.length) { var e = document.createElement('div'); e.className = 't-trow'; e.append(cell('Nothing yet')); e.style.color = 'var(--muted)'; b.append(e); return; }
      rows.slice(0, 12).forEach(function (r) { var d = document.createElement('div'); d.className = 't-trow'; make(r).forEach(function (c) { d.append(c); }); b.append(d); });
    };
    var setTile = function (k, v, sub) { var t = tbox.querySelector('[data-tt="' + k + '"]'); t.querySelector('[data-tv]').textContent = tFmt(v); t.querySelector('[data-ts]').textContent = sub; };
    var tLoad = function (days) {
      tbox.querySelectorAll('[data-trange]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-trange') === String(days))); });
      adminGet('/api/admin/traffic?days=' + days).then(function (r) {
        var T = r.totals;
        tbox.querySelector('[data-tsummary]').textContent = (days === 1 ? 'Today, ' + tDay(r.to) : 'Last ' + days + ' days, ' + tDay(r.from) + ' to ' + tDay(r.to)) + '. Days run on Korea time.';
        tbox.querySelector('[data-tempty]').hidden = T.visitors > 0 || T.plays > 0;
        setTile('visitors', T.visitors, 'Once a day per browser');
        setTile('pageviews', T.pageviews, tRatio(T.pageviews, T.visitors) + ' per visitor');
        setTile('plays', T.plays, tRatio(T.plays, T.visitors) + ' per visitor');
        setTile('records', T.records, tPct(T.records, T.plays) + ' of game starts');
        setTile('members', T.members, tPct(T.members, T.visitors) + ' of visitors');
        setTile('shared', T.sharePlays, tRatio(T.sharePlays, T.recordViews) + ' per record-page view (' + tFmt(T.recordViews) + ' views)');
        // visitors per day
        var bars = tbox.querySelector('[data-tbars]'), top = Math.max.apply(null, r.perDay.map(function (d) { return d.visitors; }).concat([1]));
        bars.textContent = '';
        if (r.perDay.length > 14) bars.setAttribute('data-dense', ''); else bars.removeAttribute('data-dense');
        r.perDay.forEach(function (d, i) {
          var bar = document.createElement('div'); bar.className = 't-tbar';
          if (i === r.perDay.length - 1) bar.setAttribute('data-today', '');
          bar.title = tDay(d.day) + ': ' + tFmt(d.visitors) + ' visitors, ' + tFmt(d.pageviews) + ' page views, ' + tFmt(d.plays) + ' game starts';
          var n = document.createElement('span'); n.className = 't-tbar-n'; n.textContent = tFmt(d.visitors);
          var b = document.createElement('span'); b.className = 't-tbar-b'; b.style.height = Math.max(2, Math.round(d.visitors * 100 / top)) + '%';
          var l = document.createElement('span'); l.className = 't-tbar-d'; l.textContent = tDay(d.day);
          // with many days, a date under every 7th bar counted back from today
          if (r.perDay.length > 14 && (r.perDay.length - 1 - i) % 7 !== 0) l.style.visibility = 'hidden';
          bar.append(n, b, l); bars.append(bar);
        });
        fillBox('pages', r.pages, function (p) { return [cell(p.title || PAGES[p.key] || p.key), cell(tFmt(p.n))]; });
        fillBox('games', r.games, function (g) { return [cell(g.title), cell(tFmt(g.plays)), cell(tFmt(g.sharePlays)), cell(tFmt(g.records))]; });
        fillBox('sources', r.sources, function (s) { return [cell(SOURCES[s.key] || s.key), cell(tFmt(s.n))]; });
        fillBox('countries', r.countries, function (c) {
          var name = document.createElement('span'); name.style.cssText = 'display: flex; align-items: center; gap: 8px; min-width: 0';
          var label = document.createElement('span'); label.textContent = c.key === 'ZZ' ? 'Unknown' : countryName(c.key);
          name.append(flagEl(c.key === 'ZZ' ? '' : c.key), label);
          return [cell(name), cell(tFmt(c.n))];
        });
        fillBox('devices', r.devices, function (d) { return [cell(d.key.charAt(0).toUpperCase() + d.key.slice(1)), cell(tFmt(d.n))]; });
      }, function () { tbox.querySelector('[data-tsummary]').textContent = 'The numbers could not be loaded. Reload the page.'; });
    };
    tbox.addEventListener('click', function (e) { var b = e.target.closest('[data-trange]'); if (b) tLoad(+b.getAttribute('data-trange')); });
    tLoad(7);
  }

  // Admin: members, from the server
  var mlist = document.querySelector('[data-mlist]');
  if (mlist) {
    var MKEY = 'ttt-admin-members', ML = { active: 'Active', muted: 'Muted', suspended: 'Suspended' };
    var roster = [];
    var mDay = function (at) {
      if (!at) return 'Never';
      var d = new Date(at * 1000), now = new Date();
      return d.toDateString() === now.toDateString() ? 'Today' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' });
    };
    var mHow = { google: 'Google', apple: 'Apple', email: 'Email code' };
    var mFromServer = function (m) {
      var len = m.statusUntil ? Math.max(1, Math.ceil((m.statusUntil - Date.now() / 1000) / 86400)) + ' more days' : 'Until lifted';
      return {
        key: m.id, id: m.id, ini: m.initials, email: m.email || 'No email', how: (m.methods || []).map(function (k) { return mHow[k] || k; }).join(', ') || 'None',
        joined: mDay(m.since), seen: mDay(m.lastLoginAt), recs: m.records || 0, thrones: m.thrones || 0, reports: m.reports || 0,
        status: m.status, held: m.status === 'active' ? '' : (m.statusReason || 'No reason given') + '|' + len, list: [], role: m.role, cc: m.country || null, ccHidden: !!m.hideCountry
      };
    };
    var loadRoster = function (keepMsg) {
      return adminGet('/api/admin/members?limit=100').then(function (res) {
        roster = res.members.map(mFromServer);
        if (!roster.some(function (x) { return x.key === mst.sel; })) mst.sel = roster.length ? (roster.filter(function (x) { return x.reports; })[0] || roster[0]).key : null;
        drawMembers();
      }, function () { document.querySelector('[data-msummary]').textContent = 'The members could not be loaded. Reload the page.'; });
    };
    var mst = { f: 'all', q: '', sel: null };
    var D = function (k) { return document.querySelector('[data-md-' + k + ']'); };
    var drawDetail = function () {
      var m = roster.filter(function (x) { return x.key === mst.sel; })[0], box = document.querySelector('[data-mdetail]');
      box.hidden = !m; if (!m) return;
      if (!m.loaded) {
        m.loaded = true;
        adminGet('/api/admin/members/' + encodeURIComponent(m.id)).then(function (res) {
          m.list = (res.records || []).map(function (r) { return [r.game, r.rank || '-', Number(r.score).toLocaleString('en-US'), r.message || '']; });
          if (mst.sel === m.key) drawDetail();
        }, function () {});
      }
      D('ini').textContent = m.ini; D('email').textContent = m.email; D('how').textContent = m.how; D('joined').textContent = m.joined; D('seen').textContent = m.seen;
      D('recs').textContent = m.recs + ' records, ' + m.thrones + (m.thrones === 1 ? ' throne' : ' thrones');
      var pill = D('pill'); pill.setAttribute('data-s', m.status); pill.textContent = m.status === 'muted' ? 'Messages muted' : ML[m.status];
      D('reports').hidden = !m.reports; D('reports').textContent = 'Reported by ' + m.reports + (m.reports === 1 ? ' player' : ' players');
      D('list').innerHTML = m.list.map(function (r) {
        return '<div style="padding: 8px 0; border-top: 1px solid var(--line)"><div style="display: flex; justify-content: space-between; gap: 8px; font-weight: 700"><span>' + esc(r[0]) + ' #' + r[1] + '</span><span style="font-variant-numeric: tabular-nums">' + esc(r[2]) + '</span></div><div style="color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap">' + esc(r[3] || 'No message') + '</div></div>';
      }).join('');
      var held = m.status !== 'active';
      D('act').hidden = held; D('held').hidden = !held;
      if (held) { var h = (m.held || '|').split('|'); D('heldtext').textContent = (m.status === 'muted' ? 'Messages muted' : 'Suspended') + ' for ' + h[0].toLowerCase() + (h[1] === 'Until lifted' ? ' until lifted.' : ' for ' + h[1] + '.'); }
      D('confirm').hidden = true;
    };
    var drawMembers = function () {
      var c = { active: 0, muted: 0, suspended: 0 }, rep = 0;
      roster.forEach(function (m) { c[m.status] += 1; if (m.reports) rep += 1; });
      document.querySelector('[data-msummary]').textContent = roster.length + ' members: ' + c.active + ' active, ' + c.muted + ' muted, ' + c.suspended + ' suspended';
      document.querySelectorAll('[data-mfilter]').forEach(function (b) {
        var k = b.getAttribute('data-mfilter');
        b.querySelector('span').textContent = k === 'all' ? roster.length : k === 'reported' ? rep : c[k];
        b.setAttribute('aria-selected', k === mst.f ? 'true' : 'false');
      });
      var hit = roster.filter(function (m) {
        if (mst.f === 'reported' && !m.reports) return false;
        if ((mst.f === 'muted' || mst.f === 'suspended') && m.status !== mst.f) return false;
        return (m.ini + ' ' + m.email).toLowerCase().indexOf(mst.q) !== -1;
      });
      mlist.innerHTML = hit.map(function (m) {
        var id = m.key;
        return '<div class="t-mgrid t-row t-mrow" data-mrow="' + esc(id) + '" role="button" tabindex="0" aria-selected="' + (id === mst.sel) + '" style="min-height: 56px; border-top: 1px solid var(--line); font-size: 13px">' +
          '<span style="display: flex; align-items: center; gap: 10px; min-width: 0"><span class="t-display" aria-hidden="true" style="flex-shrink: 0; width: 44px; height: 30px; box-sizing: border-box; border: 1.5px solid var(--ink); border-radius: 8px; background: var(--sun); display: flex; align-items: center; justify-content: center; font-size: 13px; letter-spacing: 0.03em">' + esc(m.ini) + '</span><img class="t-nat' + (m.ccHidden ? ' t-nat-dim' : '') + '" style="flex-shrink: 0; margin-right: 0" alt="' + esc(/^[A-Z]{2}$/.test(m.cc || '') ? countryName(m.cc) + (m.ccHidden ? ', hidden on the site' : '') : 'Country unknown') + '" title="' + esc(/^[A-Z]{2}$/.test(m.cc || '') ? countryName(m.cc) + (m.ccHidden ? ', hidden on the site' : '') : 'Country unknown') + '" src="/flags/' + flagCode(m.cc) + '.svg"><span style="min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">' + esc(m.email) + '</span></span>' +
          '<span style="color: var(--muted)">' + esc(m.joined) + '</span><span style="color: var(--muted)">' + esc(m.seen) + '</span><span style="text-align: right; font-weight: 700">' + m.recs + '</span>' +
          '<span style="text-align: right">' + (m.reports ? '<span class="t-flag">' + m.reports + '</span>' : '<span style="color: var(--muted)">0</span>') + '</span>' +
          '<span style="display: flex; justify-content: flex-end"><span class="t-pill" data-s="' + m.status + '">' + ML[m.status] + '</span></span></div>';
      }).join('');
      document.querySelector('[data-mempty]').hidden = hit.length > 0;
      drawDetail();
    };
    var pickRow = function (el) { mst.sel = el.getAttribute('data-mrow'); D('msg').textContent = ''; drawMembers(); };
    mlist.addEventListener('click', function (e) { var r = e.target.closest('[data-mrow]'); if (r) pickRow(r); });
    mlist.addEventListener('keydown', function (e) { var r = e.target.closest('[data-mrow]'); if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pickRow(r); } });
    document.querySelectorAll('[data-mfilter]').forEach(function (b) { b.addEventListener('click', function () { mst.f = b.getAttribute('data-mfilter'); drawMembers(); }); });
    document.querySelector('[data-msearch]').addEventListener('input', function (e) { mst.q = e.target.value.trim().toLowerCase(); drawMembers(); });
    var cur = function () { return roster.filter(function (x) { return x.key === mst.sel; })[0]; };
    D('kind').addEventListener('change', function () {
      D('explain').textContent = D('kind').value === 'muted' ? 'Records still count, but this member\'s messages are not shown.' : 'The member can\'t log in or register records. Existing records are hidden until it ends.';
    });
    var mPatch = function (m, body, note) {
      D('msg').style.color = ''; D('msg').textContent = 'Saving…';
      window.tttApi('PATCH', '/api/admin/members/' + encodeURIComponent(m.id), body).then(function () {
        return loadRoster().then(function () { D('msg').textContent = note; });
      }, function (err) { D('msg').style.color = '#b3134f'; D('msg').textContent = err.message; });
    };
    D('apply').addEventListener('click', function () {
      var m = cur(); if (!m) return;
      var kind = D('kind').value, days = parseInt(D('len').value, 10);
      mPatch(m, { status: kind, reason: D('reason').value, days: isNaN(days) ? null : days }, (kind === 'muted' ? 'Muted ' : 'Suspended ') + m.ini + '.');
    });
    D('lift').addEventListener('click', function () { var m = cur(); if (!m) return; mPatch(m, { status: 'active' }, m.ini + ' is active again.'); });
    D('del').addEventListener('click', function () { D('confirm').hidden = false; D('delno').focus(); });
    D('delno').addEventListener('click', function () { D('confirm').hidden = true; });
    D('delyes').addEventListener('click', function () {
      var m = cur(); if (!m) return;
      D('msg').style.color = ''; D('msg').textContent = 'Deleting…';
      window.tttApi('DELETE', '/api/admin/members/' + encodeURIComponent(m.id)).then(function () {
        mst.sel = null;
        return loadRoster().then(function () { D('msg').textContent = 'Deleted ' + m.ini + ' and their records.'; });
      }, function (err) { D('msg').style.color = '#b3134f'; D('msg').textContent = err.message; });
    });
    loadRoster();
  }
  // Admin menu: Add a game is highlighted while a new game is being entered
  var navAdd = document.querySelector('[data-nav-add]');
  if (navAdd && document.querySelector('[data-gform]') && !new URLSearchParams(location.search).get('id')) {
    document.querySelectorAll('.t-anav a[aria-current]').forEach(function (a) { a.removeAttribute('aria-current'); });
    navAdd.setAttribute('aria-current', 'page');
  }
  // Site pages: parts the admin shows or hides (Pages)
  if (!adminPage) {
    var optLive = pageOpts('live'), optHof = pageOpts('hof');
    // Home: the Live records box over the slides, and the strip under it
    var homeLiveBox = document.querySelector('.t-promo div[style*="pointer-events: auto"]');
    if (homeLiveBox && !optLive.on) homeLiveBox.hidden = true;
    if (!pageOpts('strip').on) Array.prototype.forEach.call(document.querySelectorAll('a > span'), function (s) { if (!s.children.length && /no champion yet$/.test(s.textContent)) s.parentNode.hidden = true; });
    // Hall of Fame: the newest #1, Live records, or both
    var hofTop = document.querySelector('section[aria-label="Live records"] > div');
    if (hofTop && hofTop.children.length > 1) {
      if (optHof.top === 'first') hofTop.children[1].hidden = true;
      if (optHof.top === 'live') { hofTop.children[0].hidden = true; hofTop.children[1].style.maxWidth = 'none'; }
    }
  }
  // Ads (admin, Ads): what each place shows on a PC and on a phone, the network's code in a closed frame,
  // and who sees no ads. One place per page.
  var adSlot = adminPage ? null : document.querySelector('[role="img"][aria-label^="Ad slot"]');
  if (adSlot) {
    adSlot.setAttribute('data-ad-slot', '');
    var adPage = location.pathname.split('/').pop().replace(/\.html$/, '');
    var bkey = adPage === 'game' ? 'game' : adPage === 'hall-of-fame' ? 'hof' : (adPage === '' || adPage === 'index') ? 'home' : adPage === 'gift-shop' ? 'shop'
      : ['my-records', 'my-items', 'account', 'contact'].indexOf(adPage) !== -1 ? 'member' : '';
    var hset = hLoad() || {}, bn = bkey && hset.banners ? hset.banners[bkey] : null, aOpt = pageOpts('ads'), day = new Date().toISOString().slice(0, 10);
    var adPhone = document.documentElement.classList.contains('m');
    if (bn && (bn.type === 'off' || (adPhone && bn.phone === false))) adSlot.hidden = true;
    else if (bn && bn.type === 'image') {
      if (bn.img && !(bn.from && day < bn.from) && !(bn.until && day > bn.until)) {
        adSlot.textContent = ''; adSlot.setAttribute('aria-label', 'Banner');
        adSlot.style.backgroundImage = 'url(' + bn.img + ')'; adSlot.style.backgroundSize = 'cover'; adSlot.style.backgroundPosition = 'center'; adSlot.style.borderStyle = 'solid'; adSlot.style.borderColor = 'var(--ink)'; adSlot.style.position = 'relative'; adSlot.style.overflow = 'hidden';
        if (bn.href && bn.href.indexOf('https://') === 0) { var ba = document.createElement('a'); ba.href = bn.href; ba.target = '_blank'; ba.rel = 'noopener sponsored'; ba.setAttribute('aria-label', 'Open the banner link'); ba.style.cssText = 'position: absolute; inset: 0'; adSlot.appendChild(ba); }
      } else adSlot.hidden = true;
    } else if (aOpt.code) {
      // The network's code runs in a sandboxed frame: it cannot reach this page, its cookies or the member's account.
      var adFrame = document.createElement('iframe');
      adFrame.className = 't-adframe'; adFrame.title = 'Advertisement';
      adFrame.setAttribute('sandbox', 'allow-scripts allow-popups allow-popups-to-escape-sandbox');
      adFrame.setAttribute('srcdoc', '<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;overflow:hidden}</style></head><body>' + aOpt.code + '</body></html>');
      adSlot.textContent = ''; adSlot.setAttribute('aria-label', 'Advertisement'); adSlot.style.borderStyle = 'none'; adSlot.style.padding = '0'; adSlot.style.overflow = 'hidden';
      adSlot.appendChild(adFrame);
    }
    document.addEventListener('tagthetop:account', function (e) {
      var who = e.detail;
      if (who && ((aOpt.noAdmins && who.role === 'admin') || (aOpt.noBuyers && who.boughtAt && Date.now() / 1000 - who.boughtAt < 30 * 86400))) adSlot.hidden = true;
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
    var rs = { sort: 'latest', shown: PAGE };
    var moreBtn = recs.querySelector('[data-rec-more]');
    var sortTabs = recs.querySelectorAll('[data-rec-sort]');
    var num = function (r, k) { return parseInt(r.getAttribute(k), 10); };
    var draw = function () {
      var hit = rows.slice();
      hit.sort(function (a, b) {
        if (rs.sort === 'rank') return num(a, 'data-rank') - num(b, 'data-rank');
        if (rs.sort === 'name') return a.getAttribute('data-game') < b.getAttribute('data-game') ? -1 : 1;
        return num(a, 'data-order') - num(b, 'data-order');
      });
      rows.forEach(function (r) { r.hidden = true; });
      hit.forEach(function (r, i) { list.appendChild(r); r.hidden = i >= rs.shown; });
      var showing = Math.min(rs.shown, hit.length), left = hit.length - showing;
      moreBtn.hidden = left <= 0;
      moreBtn.textContent = 'Show ' + Math.min(PAGE, left) + ' more';
      Array.prototype.forEach.call(sortTabs, function (b) { b.setAttribute('aria-selected', b.getAttribute('data-rec-sort') === rs.sort ? 'true' : 'false'); });
    };
    Array.prototype.forEach.call(sortTabs, function (b) {
      b.addEventListener('click', function () { rs.sort = b.getAttribute('data-rec-sort'); rs.shown = PAGE; draw(); });
    });
    moreBtn.addEventListener('click', function () { rs.shown += PAGE; draw(); });
    recs.__tpl = rows[0] ? rows[0].cloneNode(true) : null;
    recs.__set = function (made) { rows.forEach(function (r) { r.remove(); }); rows = made; rs.shown = PAGE; draw(); };
    recs.__set([]);
  }
  // Accounts: sign-up, log-in and the account page talk to the server under /api/.
  var auth = document.querySelector('.t-auth:not([data-leave]):not([data-avatar-pick]):not([data-spv])');
  if (auth) {
    var acct = null, cfg = { google: null, apple: null, email: true };
    // A note in this browser that someone was signed in last time, so pages draw the signed-in view at once
    // instead of flashing the signed-out one while the server is asked. It holds no email and grants nothing:
    // the server still checks the session cookie for everything, and its answer replaces this.
    var HINT = 'ttt-signed-in';
    var hintSave = function (a) {
      try {
        if (a && a.signedIn) localStorage.setItem(HINT, JSON.stringify({ initials: a.initials, avatar: a.avatar || '', role: a.role, since: a.since, method: a.method === 'Email' ? '' : a.method, alerts: a.alerts, newGames: a.newGames, hideCountry: a.hideCountry }));
        else localStorage.removeItem(HINT);
      } catch (e) {}
    };
    if (!adminPage) {
      try {
        var hint = JSON.parse(localStorage.getItem(HINT) || 'null');
        if (hint && /^[A-Z0-9]{3}$/.test(hint.initials || '')) acct = { id: '', initials: hint.initials, email: '', method: hint.method || '', alerts: !!hint.alerts, newGames: !!hint.newGames, hideCountry: !!hint.hideCountry, avatar: avatarOk(hint.avatar) ? hint.avatar : '', avatarsOwned: [], role: hint.role === 'admin' ? 'admin' : 'member', status: 'active', signedIn: true, since: String(hint.since || '').slice(0, 20), fromHint: true };
      } catch (e) { acct = null; }
    }
    var api = function (method, path, body) {
      return fetch(path, {
        method: method, credentials: 'same-origin',
        headers: body ? { 'content-type': 'application/json' } : {},
        body: body ? JSON.stringify(body) : undefined
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (res.ok) return data;
          var err = new Error((data.error && data.error.message) || 'Something went wrong. Try again.');
          err.code = data.error && data.error.code; err.info = data.error || {};
          throw err;
        });
      }, function () { throw new Error('No connection. Check the network and try again.'); });
    };
    window.tttApi = api;
    var LABEL = { google: 'Google', apple: 'Apple', email: 'Email' };
    // What this browser used last, to point at the right button next time. Never the account itself.
    var lastUsed = function () { try { return JSON.parse(localStorage.getItem('ttt-last-method')) || {}; } catch (e) { return {}; } };
    var remember = function (method, email) { try { localStorage.setItem('ttt-last-method', JSON.stringify({ method: method, email: method === 'Email' ? email : '' })); } catch (e) {} };
    var fromMember = function (m, method) {
      if (!m) return null;
      var label = method ? LABEL[method] || method : (m.methods && m.methods.length ? LABEL[m.methods[0]] || m.methods[0] : '');
      return {
        id: m.id, initials: m.initials, email: m.email || '', method: label, alerts: !!m.alerts, newGames: !!m.newGames, hideCountry: !!m.hideCountry,
        avatar: avatarOk(m.avatar) ? m.avatar : '', avatarsOwned: (m.avatarsOwned || []).filter(avatarOk), boughtAt: m.boughtAt || 0, role: m.role, status: m.status, statusReason: m.statusReason, signedIn: true,
        since: new Date(m.since * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      };
    };
    var load = function () { return acct; };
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
      if (!(a && a.fromHint)) hintSave(a);
      document.querySelectorAll('.t-guest').forEach(function (el) { el.hidden = on; });
      document.querySelectorAll('.t-user').forEach(function (el) { el.hidden = !on; });
      // Record popup: a member's initials are fixed text; only a guest types them (they go on to sign-up).
      document.querySelectorAll('[data-ini-guest]').forEach(function (el) { el.style.display = on ? 'none' : 'flex'; });
      document.querySelectorAll('[data-ini-member]').forEach(function (el) { el.style.display = on ? 'flex' : 'none'; });
      document.querySelectorAll('[data-user-ini]').forEach(function (el) {
        if (on) { el.textContent = a.initials; var sm = el.closest('summary'); if (sm) sm.setAttribute('aria-label', 'Account menu, signed in as ' + a.initials); }
      });
      if (on && recIni && !recIni.value) recIni.value = a.initials;
      document.querySelectorAll('[data-acct-in]').forEach(function (el) { el.hidden = !on; });
      document.querySelectorAll('[data-acct-out]').forEach(function (el) { el.hidden = on; });
      if (on) {
        document.querySelectorAll('[data-acct-ini]').forEach(function (el) { el.textContent = a.initials; });
        // Record popup and Account: the flag a new record would get (where this visitor is now), or the hidden one.
        var showMine = function () {
          var L = window.tttLocale, cc = a.hideCountry ? null : (L && L.country) || null, known = a.hideCountry || !!cc;
          document.querySelectorAll('[data-ini-member] [data-acct-ini]').forEach(function (el) { if (known) putName(el, a.initials, cc, 't-nat-pop'); });
          document.querySelectorAll('[data-acct-country]').forEach(function (el) {
            var now = (L && L.country) || null;
            el.textContent = '';
            if (now) { el.appendChild(flagEl(now)); el.appendChild(document.createTextNode(countryName(now))); } else el.textContent = 'Not known yet';
          });
        };
        setTimeout(function () { showMine(); var L = window.tttLocale; if (L && L.ready) L.ready.then(showMine, function () {}); }, 0);
        document.querySelectorAll('[data-acct-since]').forEach(function (el) { el.textContent = a.since || 'today'; });
        document.querySelectorAll('[data-acct-method]').forEach(function (el) { el.textContent = a.method === 'Email' ? 'Email, ' + a.email : a.method; });
        // The avatar fills every face tile; without one the big tiles show the initials and the small one hides.
        document.querySelectorAll('[data-acct-photo]').forEach(function (el) {
          var small = el.classList.contains('t-face-sm');
          el.style.backgroundImage = a.avatar ? 'url(' + avatarSrc(a.avatar) + ')' : '';
          el.classList.toggle('t-has-photo', !!a.avatar);
          if (small) el.hidden = !a.avatar;
        });
        document.querySelectorAll('[data-acct-pref]').forEach(function (el) { el.checked = !!a[el.getAttribute('data-acct-pref')]; });
        document.querySelectorAll('[data-acct-initials] input[name="initials"]').forEach(function (el) { el.value = a.initials; });
      }
      document.querySelectorAll('.t-menu-pop').forEach(function (pop) {
        var link = pop.querySelector('[data-menu-admin]');
        if (on && a.role === 'admin' && !link) {
          var first = pop.querySelector('a');
          if (first) { link = first.cloneNode(false); link.setAttribute('href', 'admin'); link.setAttribute('data-menu-admin', ''); link.removeAttribute('aria-current'); link.textContent = 'Admin'; pop.insertBefore(link, first); }
        } else if (link && !(on && a.role === 'admin')) link.remove();
      });
      document.dispatchEvent(new CustomEvent('tagthetop:account', { detail: on ? a : null }));
    };
    var registered = function () {
      if (!regBtn) return;
      var a = load();
      if (recIni && a) recIni.value = a.initials;
      document.dispatchEvent(new CustomEvent('tagthetop:register'));
    };
    var resetProviders = function () {
      auth.querySelectorAll('[data-auth-provider]').forEach(function (b) { b.disabled = false; b.querySelector('[data-auth-label]').textContent = 'Continue with ' + b.getAttribute('data-auth-provider'); });
    };
    var setMode = function (mode) {
      st.mode = mode;
      var login = mode === 'login';
      q('method', '[data-auth-title]').textContent = login ? 'Log in' : 'Create your account';
      q('method', '[data-auth-lead]').textContent = login ? 'Welcome back. Use the same way you signed up.' : 'Your records stay on the board for good, and we tell you when someone beats you.';
      q('method', '[data-auth-switch-text]').textContent = login ? 'New here?' : 'Already have an account?';
      q('method', '[data-auth-switch-text]').parentElement.hidden = login; // no Sign up link under Log in
      var sw = q('method', '[data-auth-switch]');
      sw.textContent = login ? 'Sign up' : 'Log in';
      sw.setAttribute('href', login ? '#signup' : '#login');
      q('method', '[data-auth-trouble]').hidden = !login;
      var used = lastUsed(), last = login && used.method ? used.method : '';
      auth.querySelectorAll('[data-auth-provider]').forEach(function (b) { b.querySelector('[data-auth-last]').hidden = b.getAttribute('data-auth-provider') !== last; });
      q('method', '[data-auth-provider-email] [data-auth-last]').hidden = last !== 'Email';
      var mail = q('method', 'input[name="email"]');
      if (last === 'Email' && !mail.value) mail.value = used.email || '';
    };
    var methodErr = function (text) {
      var el = q('method', '[data-auth-email] .t-err');
      if (el) el.textContent = text || '';
    };
    var open = function (mode, record) {
      opener = document.activeElement;
      st.record = !!record; st.method = ''; st.email = ''; st.back = false; st.already = false; st.ticket = '';
      q('method', '[data-auth-record]').hidden = !st.record;
      auth.querySelectorAll('.t-err').forEach(function (el) { el.textContent = ''; });
      auth.querySelectorAll('form').forEach(function (f) { f.reset(); });
      resetProviders();
      setMode(mode);
      auth.hidden = false;
      show('method');
      placeGoogle();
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
      q('done', '[data-auth-finish]').textContent = st.record ? 'Back to your record' : 'Start playing';
      paint();
      if (st.record) document.dispatchEvent(new CustomEvent('tagthetop:signedin-for-record'));
      show('done');
    };
    // The server confirmed who this is: either an existing member, or a ticket to finish sign-up with.
    var identified = function (res) {
      resetProviders();
      if (res.member) {
        acct = fromMember(res.member, res.method);
        remember(acct.method, acct.email);
        st.back = true; st.already = st.mode === 'signup'; done();
        return;
      }
      st.ticket = res.signupTicket;
      if (res.email) st.email = res.email;
      q('profile', '[data-auth-new]').hidden = st.mode !== 'login';
      q('profile', '[data-auth-with]').textContent = st.method === 'Email' ? 'Signing up as ' + st.email + '.' : 'Signing up with ' + st.method + '.';
      var typed = recIni && /^[A-Za-z0-9]{3}$/.test(recIni.value.trim()) ? recIni.value.trim().toUpperCase() : '';
      q('profile', 'input[name="initials"]').value = typed;
      show('profile');
    };
    // Google: its own button sits invisibly on top of ours, so a click opens Google's sign-in window.
    var googleBtn = auth.querySelector('[data-auth-provider="Google"]'), appleBtn = auth.querySelector('[data-auth-provider="Apple"]');
    var googleReady = false, googleHolder = null;
    var onGoogle = function (response) {
      st.method = 'Google';
      googleBtn.querySelector('[data-auth-label]').textContent = 'Connecting to Google…';
      api('POST', '/api/auth/oidc/google', { idToken: response.credential }).then(identified, function (err) { resetProviders(); methodErr(err.message); });
    };
    var placeGoogle = function () {
      if (!googleReady || !googleBtn || auth.hidden || googleBtn.hidden) return;
      var w = Math.max(200, Math.min(400, Math.round(googleBtn.offsetWidth)));
      if (!googleHolder) {
        googleBtn.style.position = 'relative';
        googleHolder = document.createElement('div');
        googleHolder.style.cssText = 'position:absolute;inset:0;overflow:hidden;opacity:0.01;display:flex;align-items:center;justify-content:center';
        googleBtn.appendChild(googleHolder);
      }
      googleHolder.innerHTML = '';
      window.google.accounts.id.renderButton(googleHolder, { type: 'standard', size: 'large', width: w, text: 'continue_with' });
      googleHolder.style.transform = 'scaleY(' + Math.max(1, googleBtn.offsetHeight / 40).toFixed(2) + ')';
    };
    var setUpProviders = function () {
      if (!cfg.google || !googleBtn) return;
      var s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = function () {
        window.google.accounts.id.initialize({ client_id: cfg.google, callback: onGoogle, ux_mode: 'popup' });
        googleReady = true; placeGoogle();
      };
      document.head.appendChild(s);
    };
    if (appleBtn) appleBtn.addEventListener('click', function () { methodErr('Apple sign-up is not open yet. Use Google for now.'); });
    if (googleBtn) googleBtn.addEventListener('click', function () { if (!googleReady) methodErr(cfg.google ? 'Google is still loading. Try again in a moment.' : 'Google sign-up is not open yet.'); });
    var sendCode = function (email) { return api('POST', '/api/auth/email/start', { email: email }); };
    var codeNote = function (res) {
      // Only a local development server ever returns the code.
      q('code', '[data-auth-resend-note]').textContent = res && res.devCode ? 'Development code: ' + res.devCode : '';
    };
    q('method', '[data-auth-email]').addEventListener('submit', function (e) {
      e.preventDefault();
      var form = this, v = form.email.value.trim(), err = form.querySelector('.t-err'), btn = form.querySelector('button[type="submit"]');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { err.textContent = 'Enter an email address like you@example.com.'; form.email.focus(); return; }
      if (!cfg.email) { err.textContent = 'Email sign-up is not open yet. Use Google for now.'; return; }
      err.textContent = ''; btn.disabled = true;
      sendCode(v).then(function (res) {
        btn.disabled = false;
        st.method = 'Email'; st.email = v.toLowerCase();
        q('code', '[data-auth-email-show]').textContent = v;
        q('code', '.t-err').textContent = '';
        q('code', 'button[type="submit"]').disabled = false;
        codeNote(res);
        show('code');
      }, function (e2) { btn.disabled = false; err.textContent = e2.message; });
    });
    q('code', '[data-auth-code]').addEventListener('submit', function (e) {
      e.preventDefault();
      var form = this, err = form.querySelector('.t-err'), btn = form.querySelector('button[type="submit"]'), code = form.code.value.trim();
      if (!/^\d{6}$/.test(code)) { err.textContent = 'The code is 6 digits. Check the email and try again.'; form.code.focus(); return; }
      err.textContent = ''; btn.disabled = true;
      api('POST', '/api/auth/email/verify', { email: st.email, code: code }).then(function (res) {
        btn.disabled = false; identified(res);
      }, function (e2) {
        err.textContent = e2.code === 'too_many_tries' ? 'Too many wrong codes. Send a new code to keep going.' : e2.message;
        btn.disabled = e2.code === 'too_many_tries';
        if (!btn.disabled) form.code.focus();
      });
    });
    q('code', '[data-auth-back]').addEventListener('click', function (e) { e.preventDefault(); show('method'); placeGoogle(); });
    // a new code at most every 30 seconds
    var resendBtn = q('code', '[data-auth-resend]'), resendNote = q('code', '[data-auth-resend-note]'), resendTimer = null;
    var countdown = function (left, lead) {
      resendBtn.disabled = true;
      clearInterval(resendTimer);
      var say = function () { resendNote.textContent = lead + ' Ask again in ' + left + 's.'; };
      say();
      resendTimer = setInterval(function () {
        left -= 1;
        if (left <= 0) { clearInterval(resendTimer); resendBtn.disabled = false; resendNote.textContent = ''; return; }
        say();
      }, 1000);
    };
    resendBtn.addEventListener('click', function () {
      q('code', '.t-err').textContent = '';
      sendCode(st.email).then(function (res) {
        q('code', 'button[type="submit"]').disabled = false;
        countdown(res.resendIn || 30, res.devCode ? 'Development code: ' + res.devCode + '.' : 'New code sent.');
      }, function (e2) {
        if (e2.code === 'wait' && e2.info.resendIn) countdown(e2.info.resendIn, 'A code was just sent.');
        else q('code', '.t-err').textContent = e2.message;
      });
    });
    // find your account: the same answer whether or not the email has an account
    q('method', '[data-auth-find]').addEventListener('click', function (e) { e.preventDefault(); show('find'); });
    q('find', '[data-auth-find-form]').addEventListener('submit', function (e) {
      e.preventDefault();
      var form = this, v = form.email.value.trim(), err = form.querySelector('.t-err');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { err.textContent = 'Enter an email address like you@example.com.'; form.email.focus(); return; }
      err.textContent = '';
      api('POST', '/api/auth/find', { email: v }).then(function () {
        q('sent', '[data-auth-find-show]').textContent = v;
        var sim = q('sent', '[data-auth-find-sim]');
        if (sim && sim.parentElement) sim.parentElement.hidden = true;
        show('sent');
      }, function (e2) { err.textContent = e2.message; });
    });
    q('sent', '[data-auth-find-again]').addEventListener('click', function () { show('find'); });
    auth.querySelectorAll('[data-auth-to-login]').forEach(function (el) {
      el.addEventListener('click', function (e) { e.preventDefault(); setMode('login'); show('method'); placeGoogle(); });
    });
    q('method', '[data-auth-switch]').addEventListener('click', function (e) {
      e.preventDefault();
      setMode(st.mode === 'login' ? 'signup' : 'login');
    });
    q('profile', '[data-auth-profile]').addEventListener('submit', function (e) {
      e.preventDefault();
      var form = this, ini = form.initials.value.trim().toUpperCase(), err = form.querySelector('.t-err'), btn = form.querySelector('button[type="submit"]');
      if (!/^[A-Z0-9]{3}$/.test(ini)) { err.textContent = 'Initials need exactly 3 letters or numbers.'; form.initials.focus(); return; }
      if (!form.terms.checked) { err.textContent = 'Agree to the terms to create your account.'; form.terms.focus(); return; }
      err.textContent = ''; if (btn) btn.disabled = true;
      api('POST', '/api/auth/signup', { signupTicket: st.ticket, initials: ini, alerts: form.alerts.checked }).then(function (res) {
        if (btn) btn.disabled = false;
        acct = fromMember(res.member, res.method);
        remember(acct.method, acct.email);
        st.back = false;
        done();
      }, function (e2) { if (btn) btn.disabled = false; err.textContent = e2.message; });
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
        var after = function () {
          acct = null;
          document.querySelectorAll('details.t-menu[open]').forEach(function (d) { d.open = false; });
          paint();
        };
        api('POST', '/api/auth/logout').then(after, after);
      });
    });
    // Registering a top 10 record needs an account
    if (regBtn) regBtn.addEventListener('click', function () {
      var a = load();
      if (a && a.signedIn) registered(); else open('signup', true);
    });
    document.addEventListener('tagthetop:signedin-for-record', registered);
    // Account page: every edit is a draft until Save
    var saveBtn = document.querySelector('[data-acct-save]');
    if (saveBtn) {
      var statusEl = document.querySelector('[data-acct-status]');
      var iniEl = document.querySelector('#acct-initials'), iniErr = document.querySelector('[data-acct-initials] .t-err');
      var dirty = function () { statusEl.style.color = 'var(--muted)'; statusEl.textContent = 'Unsaved changes'; };
      iniEl.addEventListener('input', dirty);
      document.querySelectorAll('[data-acct-pref]').forEach(function (box) { box.addEventListener('change', dirty); });
      saveBtn.addEventListener('click', function () {
        var a = load(), v = iniEl.value.trim().toUpperCase();
        if (!a) return;
        var notSaved = function (text) { statusEl.style.color = '#b3134f'; statusEl.textContent = text; };
        if (!/^[A-Z0-9]{3}$/.test(v)) { iniErr.textContent = 'Initials need exactly 3 letters or numbers.'; notSaved('Not saved. Fix the initials first.'); iniEl.focus(); return; }
        iniErr.textContent = '';
        var body = { initials: v };
        document.querySelectorAll('[data-acct-pref]').forEach(function (box) { body[box.getAttribute('data-acct-pref')] = box.checked; });
        saveBtn.disabled = true; statusEl.style.color = 'var(--muted)'; statusEl.textContent = 'Saving…';
        api('PATCH', '/api/me', body).then(function (res) {
          acct = fromMember(res.member); acct.method = a.method; acct.avatarsOwned = a.avatarsOwned;
          saveBtn.disabled = false;
          paint();
          statusEl.style.color = 'var(--ink)'; statusEl.textContent = 'Saved';
        }).catch(function (e2) { saveBtn.disabled = false; notSaved('Not saved. ' + e2.message); });
      });
    }
    // Account page: Change avatar opens a picker (a bottom sheet on a phone). The first tile is the initials,
    // then the free avatars, then the paid ones this member owns, each with its name under it; the chosen one has a
    // check mark and a pink backdrop. Nothing changes until Save; the X closes without saving.
    var avBox = document.querySelector('.t-auth[data-avatar-pick]'), avOpen = document.querySelector('[data-avatar-open]');
    if (avBox && avOpen) {
      var avGrid = avBox.querySelector('[data-avatar-grid]'), avErr = avBox.querySelector('.t-err'), avSave = avBox.querySelector('[data-avatar-save]');
      var avView = avBox.querySelector('[data-av-view]'), avUp = avBox.querySelector('[data-av-up]'), avDown = avBox.querySelector('[data-av-down]');
      var avChoice = '';
      // Two rows show at a time. The arrows move one row; a swipe or the keyboard also moves it, and the
      // arrows grey out at the top and the bottom.
      var avRow = function () {
        var t = avGrid.querySelectorAll('[data-av]'), top = t.length ? t[0].offsetTop : 0;
        for (var i = 1; i < t.length; i++) if (t[i].offsetTop > top) return t[i].offsetTop - top;
        return avView.clientHeight;
      };
      var avArrows = function () {
        var max = avView.scrollHeight - avView.clientHeight;
        avUp.hidden = avDown.hidden = max <= 1;
        avUp.disabled = avView.scrollTop <= 1; avDown.disabled = avView.scrollTop >= max - 1;
      };
      var avMove = function (dir) {
        var smooth = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        avView.scrollBy({ top: dir * avRow(), behavior: smooth ? 'smooth' : 'auto' });
      };
      avUp.addEventListener('click', function () { avMove(-1); });
      avDown.addEventListener('click', function () { avMove(1); });
      avView.addEventListener('scroll', avArrows);
      var avMark = function () {
        avGrid.querySelectorAll('[data-av]').forEach(function (b) { var on = b.getAttribute('data-av') === avChoice; b.setAttribute('aria-checked', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; });
      };
      var avDraw = function (a) {
        var list = [''].concat(AVATARS.map(function (v) { return v[0]; }), (a.avatarsOwned || []).filter(function (v) { return AVATAR_NAMES[v] && !AVATAR_FREE[v]; }));
        if (a.avatar && list.indexOf(a.avatar) === -1) list.push(a.avatar);
        avGrid.innerHTML = list.map(function (v) {
          return v ? '<button type="button" role="radio" class="t-av" data-av="' + v + '" aria-label="' + esc(AVATAR_NAMES[v] || v) + '"><img src="' + avatarSrc(v) + '" alt="" width="64" height="64"><span class="t-av-name" aria-hidden="true">' + esc(AVATAR_NAMES[v] || v) + '</span></button>'
            : '<button type="button" role="radio" class="t-av" data-av="" aria-label="No avatar, use your initials"><span class="t-av-ini">' + esc(a.initials) + '</span><span class="t-av-name" aria-hidden="true">Initials</span></button>';
        }).join('');
        avMark();
      };
      var avShut = function () { avBox.hidden = true; avOpen.focus(); };
      avOpen.addEventListener('click', function () {
        var a = load(); if (!a) return;
        avChoice = a.avatar || ''; avErr.textContent = ''; avSave.disabled = false;
        avDraw(a); avBox.hidden = false;
        var on = avGrid.querySelector('[aria-checked="true"]'), first = avGrid.querySelector('[data-av]');
        // open on the rows that hold the current choice
        avView.scrollTop = on && first ? Math.floor((on.offsetTop - first.offsetTop) / avRow()) * avRow() : 0;
        avArrows();
        if (on) on.focus({ preventScroll: true });
      });
      avGrid.addEventListener('click', function (e) { var b = e.target.closest('[data-av]'); if (!b) return; avChoice = b.getAttribute('data-av'); avMark(); });
      avGrid.addEventListener('keydown', function (e) {
        var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        var all = Array.prototype.slice.call(avGrid.querySelectorAll('[data-av]')), i = all.indexOf(document.activeElement);
        var next = all[(i + step + all.length) % all.length]; avChoice = next.getAttribute('data-av'); avMark(); next.focus({ preventScroll: true }); next.scrollIntoView({ block: 'nearest' });
      });
      avBox.querySelectorAll('[data-avatar-close]').forEach(function (b) { b.addEventListener('click', avShut); });
      avBox.addEventListener('mousedown', function (e) { if (e.target === avBox) avShut(); });
      document.addEventListener('keydown', function (e) { if (!avBox.hidden && e.key === 'Escape') avShut(); });
      avSave.addEventListener('click', function () {
        var a = load(); if (!a) return;
        avSave.disabled = true; avErr.textContent = '';
        api('PATCH', '/api/me', { avatar: avChoice || null }).then(function (res) {
          a.avatar = res.member.avatar || '';
          paint(); avShut();
        }, function (err) { avSave.disabled = false; avErr.textContent = err.message; });
      });
    }
    // Account page: Delete account opens its own dialog, and nothing is deleted until it is confirmed there.
    var leave = document.querySelector('.t-auth[data-leave]'), leaveOpen = document.querySelector('[data-acct-leave-open]');
    if (leave && leaveOpen) {
      var leaveForm = leave.querySelector('[data-leave-form]'), leaveErr = leaveForm.querySelector('.t-err');
      var leaveShut = function () { leave.hidden = true; leaveOpen.focus(); };
      leaveOpen.addEventListener('click', function () {
        var a = load(); if (!a) return;
        leaveForm.reset(); leaveErr.textContent = '';
        leave.querySelector('[data-leave-ini]').textContent = a.initials;
        leave.hidden = false;
        leaveForm.sure.focus();
      });
      leave.querySelectorAll('[data-leave-close]').forEach(function (b) { b.addEventListener('click', leaveShut); });
      leave.addEventListener('mousedown', function (e) { if (e.target === leave) leaveShut(); });
      document.addEventListener('keydown', function (e) {
        if (leave.hidden) return;
        if (e.key === 'Escape') { leaveShut(); return; }
        if (e.key !== 'Tab') return;
        var f = Array.prototype.filter.call(leave.querySelectorAll('button, input'), function (el) { return !el.disabled; });
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      });
      leaveForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var btn = leaveForm.querySelector('button[type="submit"]');
        if (!leaveForm.sure.checked) { leaveErr.textContent = 'Tick the box to confirm.'; leaveForm.sure.focus(); return; }
        leaveErr.textContent = ''; btn.disabled = true; btn.textContent = 'Deleting…';
        api('DELETE', '/api/me').then(function () {
          try { localStorage.removeItem('ttt-last-method'); } catch (e2) {}
          location.href = 'index.html';
        }, function (err) { btn.disabled = false; btn.textContent = 'Delete account'; leaveErr.textContent = err.message; });
      });
    }
    paint();
    api('GET', '/api/auth/config').then(function (c) { cfg = c; setUpProviders(); }, function () { setUpProviders(); });
    api('GET', '/api/me').then(function (res) {
      acct = fromMember(res.member);
      if (adminPage) {
        if (acct && acct.role === 'admin') document.documentElement.style.visibility = '';
        else { location.replace('index.html#login'); return; }
      }
      paint();
      // Sent here from an admin page: ask for the log-in straight away.
      if (!acct && location.hash === '#login') open('login', false);
    }, function () { if (adminPage) location.replace('index.html'); });
  }
  // Games: every link to a game opens that game's own page, and the game page shows that game.
  var gApi = window.tttApi;
  if (gApi) {
    var fmt = function (n) { return Number(n).toLocaleString('en-US'); };
    gApi('GET', '/api/games').then(function (res) {
      var byLen = res.games.slice().sort(function (a, b) { return b.title.length - a.title.length; });
      document.querySelectorAll('a[href="game.html"], a[href^="game.html#"]').forEach(function (a) {
        var hash = a.getAttribute('href').slice(9), node = a, found = null;
        for (var i = 0; i < 4 && node && !found; i++) {
          var text = node.textContent, hits = byLen.filter(function (g) { return text.indexOf(g.title) !== -1; });
          if (hits.length === 1 || (i === 0 && hits.length)) found = hits[0];
          else if (hits.length > 1) break;
          node = node.parentElement;
        }
        if (found) a.setAttribute('href', 'game.html?g=' + encodeURIComponent(found.slug) + hash);
      });
      // "N games have no champion yet", wherever a page shows it
      Array.prototype.forEach.call(document.querySelectorAll('span'), function (strip) {
        if (strip.children.length || !/no champion yet$/.test(strip.textContent)) return;
        var open = res.games.filter(function (g) { return !g.champion && !g.slot; });
        strip.textContent = open.length ? open.length + (open.length === 1 ? ' game has' : ' games have') + ' no champion yet' : 'Every game has a champion';
        var link = strip.closest('a'); if (link && open.length) link.setAttribute('href', 'game.html?g=' + encodeURIComponent(open[0].slug));
      });
    }, function () {});

    // Home page: the game list and Live records come from the server.
    var homeGrid = document.querySelector('[data-home-grid]');
    if (homeGrid && homeGrid.querySelector('a.t-game')) {
      var cardsAll = Array.prototype.slice.call(homeGrid.querySelectorAll('a.t-game'));
      var champTpl = cardsAll.filter(function (c) { return c.textContent.indexOf('Be the first') === -1; })[0];
      var emptyTpl = cardsAll.filter(function (c) { return c.textContent.indexOf('Be the first') !== -1; })[0] || champTpl;
      var homeCfg = null; try { homeCfg = JSON.parse(localStorage.getItem(HOME_KEY)); } catch (e) {}
      var perPage = (homeCfg && homeCfg.perPage) || 18, shownCount = perPage, cardsNow = [];
      var moreBtn = document.createElement('button');
      moreBtn.type = 'button'; moreBtn.className = 't-btn t-btn-paper'; moreBtn.style.cssText = 'align-self: center; height: 40px; padding: 0 18px; font-size: 14px';
      moreBtn.hidden = true;
      homeGrid.parentNode.insertBefore(moreBtn, homeGrid.nextSibling);
      var noneNote = document.createElement('p');
      noneNote.style.cssText = 'margin: 0; color: var(--muted)'; noneNote.hidden = true;
      homeGrid.parentNode.insertBefore(noneNote, homeGrid);
      // Search sits by the sort tabs (beside them on a PC, under them on a phone).
      var searchBoxes = Array.prototype.slice.call(document.querySelectorAll('input[placeholder="Search games"]'));
      var pageCards = function () {
        var q = searchBoxes.map(function (b) { return b.value.trim().toLowerCase(); }).filter(Boolean)[0] || '';
        var hits = cardsNow.filter(function (c) { return !q || (!c.hasAttribute('data-slot') && c.getAttribute('data-title').indexOf(q) !== -1); });
        cardsNow.forEach(function (c) { c.hidden = true; });
        hits.forEach(function (c, i) { c.hidden = !q && i >= shownCount; });
        var left = q ? 0 : hits.length - shownCount;
        moreBtn.hidden = left <= 0; moreBtn.textContent = 'Show ' + Math.min(perPage, left) + ' more games';
        noneNote.hidden = hits.length > 0;
        noneNote.textContent = q ? 'No game is called that.' : 'No games are open yet.';
      };
      moreBtn.addEventListener('click', function () { shownCount += perPage; pageCards(); });
      searchBoxes.forEach(function (b) { b.addEventListener('input', pageCards); });
      var newOnly = /[?&]new=1/.test(location.search);
      // Sort tabs: Popular (most played), New (newest first), A-Z. #new opens the New tab.
      var sortTabs = document.querySelector('[data-sorts]'), sortAsk = 0;
      var sortNow = null;
      var loadGames = function (sort) {
        var ask = ++sortAsk; sortNow = sort;
        gApi('GET', '/api/games?sort=' + sort + (newOnly ? '&new=1' : '')).then(function (res) { if (ask === sortAsk) drawGames(res); }, function () {});
      };
      if (sortTabs) {
        sortTabs.addEventListener('click', function (e) {
          var b = e.target.closest('[data-sort]'); if (!b || b.getAttribute('data-sort') === sortNow) return;
          sortTabs.querySelectorAll('[data-sort]').forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
          loadGames(b.getAttribute('data-sort'));
        });
        if (location.hash === '#new') sortTabs.querySelectorAll('[data-sort]').forEach(function (x) { x.setAttribute('aria-selected', x.getAttribute('data-sort') === 'newest' ? 'true' : 'false'); });
      }
      var drawGames = function (res) {
        cardsAll.forEach(function (c) { c.remove(); });
        cardsNow.forEach(function (c) { c.remove(); });
        // Slots (open games with no game link yet) are not shown on the home page.
        cardsNow = res.games.filter(function (g) { return !g.slot || pageOpts('list').slots; }).map(function (g) {
          if (g.slot) {
            var sc = emptyTpl.cloneNode(true);
            sc.hidden = false; sc.removeAttribute('href'); sc.classList.add('t-slot'); sc.setAttribute('data-slot', ''); sc.setAttribute('data-title', '');
            sc.setAttribute('aria-label', 'Coming soon, a new game is on its way');
            sc.querySelector('span[style*="font-size: 15px"]').textContent = 'Coming soon';
            var sg = sc.querySelector('span[style*="flex-shrink: 0; font-size: 12px"]'); if (sg) sg.remove();
            var st = sc.querySelector('.t-thumb'); st.textContent = '';
            var low = sc.lastElementChild;
            if (low) { low.textContent = ''; var note = document.createElement('span'); note.style.color = 'var(--muted)'; note.textContent = 'A new game is on its way'; low.append(note); }
            homeGrid.appendChild(sc);
            return sc;
          }
          var c = (g.champion ? champTpl : emptyTpl).cloneNode(true);
          c.hidden = false; c.setAttribute('href', 'game.html?g=' + encodeURIComponent(g.slug)); c.setAttribute('data-title', g.title.toLowerCase());
          c.querySelector('span[style*="font-size: 15px"]').textContent = g.title;
          var gs = c.querySelector('span[style*="flex-shrink: 0; font-size: 12px"]');
          if (gs && g.genre) { gs.lastChild.nodeValue = g.genre.name; gs.firstElementChild.style.background = g.genre.color; }
          var th = c.querySelector('.t-thumb');
          if (g.thumbUrl) { th.style.backgroundImage = 'url(' + g.thumbUrl + ')'; th.style.backgroundSize = 'cover'; th.style.backgroundPosition = 'center'; th.textContent = ''; }
          if (g.champion) {
            putName(c.querySelector('span[style*="letter-spacing: 0.04em"]'), g.champion.initials, g.champion.country);
            c.querySelector('span[style*="tabular-nums"]').textContent = fmt(g.champion.score);
          }
          homeGrid.appendChild(c);
          return c;
        });
        pageCards();
      };
      // The tab that opens first is set in the admin (Pages, Home, Game list); #new still opens New.
      if (sortTabs && location.hash !== '#new') {
        var firstSort = pageOpts('list').firstTab === 'newest' ? 'newest' : 'popular';
        sortTabs.querySelectorAll('[data-sort]').forEach(function (x) { x.setAttribute('aria-selected', x.getAttribute('data-sort') === firstSort ? 'true' : 'false'); });
      }
      var picked = sortTabs && sortTabs.querySelector('[aria-selected="true"]');
      loadGames(picked ? picked.getAttribute('data-sort') : 'popular');

    }

    // Live records: the latest records across every game (home page and Hall of Fame).
      var liveRows = Array.prototype.filter.call(document.querySelectorAll('.t-promo a.t-row, section[aria-label="Live records"] a.t-row'), function (r) { return r.children.length === 6; });
      if (liveRows.length) {
        var ago = function (at) {
          var s2 = Math.max(0, Math.floor(Date.now() / 1000) - at);
          return s2 < 3600 ? Math.max(1, Math.floor(s2 / 60)) + ' min' : s2 < 86400 ? Math.floor(s2 / 3600) + ' h' : Math.floor(s2 / 86400) + ' d';
        };
        var topRow = liveRows.filter(function (r) { return r.children[2].textContent.trim() === '#1'; })[0] || liveRows[0];
        var otherRow = liveRows.filter(function (r) { return r.children[2].textContent.trim() !== '#1'; })[0] || liveRows[0];
        // How many rows and which records: set in the admin (Pages, Home, Live records).
        var liveOpt = pageOpts('live');
        var rowsBox = liveRows[0].parentNode, rowsEnd = liveRows[liveRows.length - 1].nextSibling, slots = Number(liveOpt.rows) || liveRows.length;
        var liveMax = { first: 1, top10: 10 }[liveOpt.which] || 0;
        gApi('GET', '/api/records/recent?limit=20' + (liveMax ? '&max=' + liveMax : '')).then(function (res) {
          // Hall of Fame: the newest champion on the left
          var lead = document.querySelector('section[aria-label="Live records"] h2');
          if (lead && /^New #1/.test(lead.textContent)) {
            var box = lead.parentElement.parentElement, champ = res.records.filter(function (r) { return r.rank === 1; })[0];
            lead.textContent = champ ? 'New #1 in ' + champ.game.title : 'No champion yet';
            lead.nextElementSibling.lastChild.nodeValue = champ ? ago(champ.at) + ' ago' : '';
            if (champ) putName(box.children[1].children[0], champ.initials, champ.country, 't-nat-hero'); else box.children[1].children[0].textContent = '---';
            box.children[1].children[1].textContent = champ ? (champ.message || '') : 'The throne is empty';
            box.children[2].children[0].textContent = champ ? fmt(champ.score) : '0';
            box.children[3].textContent = champ ? 'Holds the ' + champ.game.title + ' throne.' : 'Set the first record in any game.';
            var go = box.children[4].querySelector('a'); if (go) go.setAttribute('href', champ ? 'game.html?g=' + encodeURIComponent(champ.game.slug) : 'index.html');
          }
          liveRows.forEach(function (r) { r.remove(); });
          for (var i = 0; i < slots; i++) {
            var rec = res.records[i], row = (rec && rec.rank === 1 ? topRow : otherRow).cloneNode(true);
            if (rec) {
              row.setAttribute('href', 'game.html?g=' + encodeURIComponent(rec.game.slug));
              row.children[0].textContent = ago(rec.at); row.children[1].textContent = rec.game.title;
              row.children[2].firstElementChild.textContent = '#' + rec.rank;
              putName(row.children[3], rec.initials, rec.country); row.children[4].textContent = fmt(rec.score); row.children[5].textContent = rec.message || '';
            } else {
              // keep the panel its designed height
              row.removeAttribute('href'); row.style.pointerEvents = 'none';
              for (var k = 0; k < 6; k++) row.children[k].textContent = '';
              if (i === 0) { row.children[1].style.overflow = 'visible'; row.children[1].style.fontWeight = '400'; row.children[1].style.color = 'var(--muted)'; row.children[1].textContent = 'No records yet.'; }
            }
            rowsBox.insertBefore(row, rowsEnd);
          }
        }, function () {});
      }

    // Hall of Fame: one board per open game, from the server.
    var boardTpl = document.querySelector('section[data-board]');
    if (boardTpl) {
      var boardsBox = boardTpl.parentNode, oldBoards = Array.prototype.slice.call(boardsBox.querySelectorAll('section[data-board]'));
      gApi('GET', '/api/hall-of-fame').then(function (res) {
        // Which games and in what order: set in the admin (Pages, Hall of Fame).
        var hOpt = pageOpts('hof'), since = function (g) { return g.top[0] ? g.top[0].at : 0; };
        var hGames = res.games.filter(function (g) { return hOpt.list !== 'champ' || g.top.length; });
        if (hOpt.order === 'az') hGames.sort(function (a, b) { return a.title.localeCompare(b.title); });
        else hGames.sort(function (a, b) {
          if (!a.top.length || !b.top.length) return (b.top.length ? 1 : 0) - (a.top.length ? 1 : 0);
          return hOpt.order === 'reign' ? since(a) - since(b) : since(b) - since(a);
        });
        hGames.forEach(function (g) {
          var b = boardTpl.cloneNode(true), head = b.querySelector('a'), genre = g.genre ? g.genre.name : '';
          b.setAttribute('data-genre', genre); b.setAttribute('data-title', g.title.toLowerCase());
          head.setAttribute('href', 'game.html?g=' + encodeURIComponent(g.slug));
          var th = head.children[0];
          if (g.thumbUrl) { th.style.backgroundImage = 'url(' + g.thumbUrl + ')'; th.style.backgroundSize = 'cover'; th.style.backgroundPosition = 'center'; th.textContent = ''; }
          head.children[1].textContent = g.title;
          if (g.genre) { head.children[2].lastChild.nodeValue = g.genre.name; head.children[2].firstElementChild.style.background = g.genre.color; }
          var rws = Array.prototype.filter.call(b.querySelectorAll('div'), function (d) { return d.children.length === 4 && d.querySelectorAll('div').length === 0; });
          rws.forEach(function (rw, i) {
            var r = g.top[i];
            putName(rw.children[1], r ? r.initials : '', r && r.country);
            rw.children[2].textContent = r ? fmt(r.score) : '';
            rw.children[3].textContent = r ? (r.message || '') : (i === 0 ? 'No records yet' : '');
            if (!r) { rw.children[0].style.opacity = '0.35'; rw.children[3].style.color = 'var(--muted)'; }
          });
          Array.prototype.forEach.call(b.querySelectorAll('span'), function (sp) {
            if (/players?$/.test(sp.textContent.trim()) && !sp.children.length) sp.textContent = fmt(g.players) + (g.players === 1 ? ' player' : ' players');
          });
          Array.prototype.forEach.call(b.querySelectorAll('a'), function (a) { a.setAttribute('href', 'game.html?g=' + encodeURIComponent(g.slug)); });
          boardsBox.appendChild(b);
        });
        oldBoards.forEach(function (b) { b.remove(); });
        findGames();
      }, function () {});
    }

    // Hall of Fame: By game / By country. One page; the tab only changes how the rankings are sorted.
    var viewTabs = document.querySelector('.t-tabs[data-views]');
    var findBox = document.querySelector('[data-game-find]'), findIn = findBox && findBox.querySelector('input'), findNone = document.querySelector('[data-game-none]');
    function findGames() {
      if (!findIn) return;
      var q = findIn.value.trim().toLowerCase(), shown = 0;
      document.querySelectorAll('section[data-board]').forEach(function (b) {
        var ok = !q || (b.getAttribute('data-title') || '').indexOf(q) !== -1;
        b.hidden = !ok; if (ok) shown += 1;
      });
      if (findNone) { findNone.hidden = !q || shown > 0; findNone.textContent = 'No game matches \u201c' + findIn.value.trim() + '\u201d.'; }
    }
    if (findIn) findIn.addEventListener('input', findGames);
    if (viewTabs) {
      var cRows = document.querySelector('[data-country-rows]');
      var cData = null, cLoading = null;
      var here = function () { var L = window.tttLocale; return L && L.country ? L.country : null; };
      var cell = function (text, style) { var sp = document.createElement('span'); if (style) sp.setAttribute('style', style); if (text != null) sp.textContent = text; return sp; };
      var chip = function (text, gold, size) {
        var c = cell(text, 'display: inline-flex; align-items: center; justify-content: center; min-width: ' + size + 'px; height: ' + Math.min(size, 24) + 'px; padding: 0 6px; box-sizing: border-box; border-radius: 999px; font-weight: 800; font-size: 12px; background: ' + (gold ? '#ffd23f' : 'var(--page)') + '; border: 1.5px solid ' + (gold ? 'var(--ink)' : 'var(--line)'));
        var w = cell(); w.appendChild(c); return w;
      };
      var thronesText = function (n) { return n + (n === 1 ? ' throne' : ' thrones'); };
      // ---- World map: flags stay on their country; zoom (wheel, pinch, buttons, keys) and drag to move.
      // A flag or a country row opens a popup with that country's best record in each game.
      var map = (function (box) {
        if (!box) return null;
        var wrap = box.querySelector('[data-map-wrap]'), view = box.querySelector('[data-map-view]'), layer = box.querySelector('[data-map-layer]');
        var pinsBox = box.querySelector('[data-map-pins]'), pop = box.querySelector('[data-map-pop]'), level = box.querySelector('[data-map-level]');
        var rowsBox = pop.querySelector('[data-pop-rows]');
        var geo = null, geoLoading = null, land = null, list = [], pins = {}, openCc = null, openAsk = 0;
        var k = 1, ox = 0, oy = 0, MAXK = 8;
        var clampN = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
        var size = function () { return { w: view.clientWidth || 1, h: view.clientHeight || 1 }; };
        var ease = function (on) { view.classList.toggle('is-ease', !!on); };
        var apply = function () {
          k = clampN(k, 1, MAXK); ox = clampN(ox, 1 - k, 0); oy = clampN(oy, 1 - k, 0);
          var s = size();
          layer.style.transform = 'translate(' + (ox * s.w) + 'px, ' + (oy * s.h) + 'px) scale(' + k + ')';
          if (land && geo) land.style.strokeWidth = (geo.w / (s.w * k)).toFixed(4);
          level.textContent = (Math.round(k * 10) / 10) + '×';
          box.querySelector('[data-map-zoom="in"]').disabled = k >= MAXK;
          box.querySelector('[data-map-zoom="out"]').disabled = k <= 1;
          box.querySelector('[data-map-zoom="fit"]').disabled = k <= 1;
          Object.keys(pins).forEach(function (cc) {
            var p = pins[cc], x = (p.at[0] / geo.w * k + ox), y = (p.at[1] / geo.h * k + oy);
            p.x = x * s.w; p.y = y * s.h; p.shown = x > 0 && x < 1 && y > 0.07 && y < 1;
            p.el.hidden = !p.shown;
            p.el.style.left = p.x + 'px'; p.el.style.top = p.y + 'px';
            p.el.style.zIndex = cc === openCc ? 999 : Math.round(y * 500);
          });
          place();
        };
        // Zooms to nk keeping the point (fx, fy), given as fractions of the view, where it is.
        var zoomAt = function (nk, fx, fy) {
          nk = clampN(nk, 1, MAXK);
          var ux = (fx - ox) / k, uy = (fy - oy) / k;
          ox = fx - ux * nk; oy = fy - uy * nk; k = nk; apply();
        };
        // Room for the popup beside a flag at the current view.
        var roomBeside = function (p) {
          var s = size(), pw = pop.offsetWidth;
          return p.shown && (p.x + 22 + pw <= s.w - 8 || p.x - 22 - pw >= 8) && p.y > 40 && p.y < s.h - 8;
        };
        // Moves the map (at least 2x) so the flag sits a quarter in from its side and the popup fits beside it.
        var focus = function (p) {
          var nk = Math.max(k, 2), u = p.at[0] / geo.w, v = p.at[1] / geo.h;
          k = nk; ox = (u < 0.5 ? 0.25 : 0.75) - u * nk; oy = 0.5 - v * nk; apply();
        };
        var place = function () {
          if (pop.hidden) return;
          var s = size(), narrow = wrap.clientWidth < 560;
          pop.classList.toggle('is-below', narrow);
          if (narrow) { pop.style.left = ''; pop.style.top = ''; pop.style.visibility = ''; return; }
          var pw = pop.offsetWidth, ph = pop.offsetHeight, p = openCc && pins[openCc], left, top;
          if (p && p.shown) {
            // always the same size, beside the flag; open() moves the map first when there is no room
            // with no room beside the flag (after zooming out or dragging) it waits, hidden, until there is
            pop.style.visibility = roomBeside(p) ? '' : 'hidden';
            left = p.x + 22 + pw <= s.w - 8 ? p.x + 22 : p.x - 22 - pw;
            top = p.y - 36;
          } else { pop.style.visibility = ''; left = (s.w - pw) / 2; top = 12; }
          pop.style.left = Math.round(clampN(left, 8, Math.max(8, s.w - pw - 8))) + 'px';
          pop.style.top = Math.round(clampN(top, 8, Math.max(8, s.h - ph - 8))) + 'px';
        };
        var mark = function () {
          Object.keys(pins).forEach(function (cc) { pins[cc].el.setAttribute('aria-expanded', cc === openCc ? 'true' : 'false'); });
          if (cRows) cRows.querySelectorAll('button.t-crow').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-cc') === openCc ? 'true' : 'false'); });
        };
        var drawRows = function (best) {
          rowsBox.textContent = '';
          if (!best || !best.records.length) { var none = document.createElement('p'); none.textContent = 'No records right now.'; rowsBox.appendChild(none); place(); return; }
          best.records.forEach(function (r) {
            var a = document.createElement('a');
            a.className = 't-row'; a.href = 'game.html?g=' + encodeURIComponent(r.game.slug);
            a.appendChild(cell(r.game.title, 'font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap'));
            a.appendChild(chip('#' + r.rank, r.rank === 1, 30));
            var nm = cell(null, 'font-weight: 800; letter-spacing: 0.04em; white-space: nowrap'); putName(nm, r.initials, r.country); a.appendChild(nm);
            a.appendChild(cell(fmt(r.score), 'text-align: right; font-weight: 600; font-variant-numeric: tabular-nums'));
            a.appendChild(cell(r.message || '', 'padding-left: 6px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap'));
            rowsBox.appendChild(a);
          });
          place();
        };
        var close = function (focusPin) {
          var was = openCc; openCc = null; openAsk += 1; pop.hidden = true; mark(); apply();
          if (focusPin && was && pins[was] && pins[was].shown) pins[was].el.focus();
        };
        var open = function (cc, fromList) {
          if (!geo) return;
          var c = list.filter(function (x) { return x.country === cc; })[0]; if (!c) return;
          openCc = cc; var ask = ++openAsk;
          var flagBox = pop.querySelector('[data-pop-flag]'); flagBox.textContent = ''; flagBox.appendChild(flagEl(cc));
          pop.querySelector('[data-pop-name]').textContent = countryName(cc);
          pop.querySelector('[data-pop-count]').textContent = thronesText(c.thrones);
          pop.setAttribute('aria-label', countryName(cc) + ', best in each game');
          rowsBox.textContent = ''; var wait = document.createElement('p'); wait.textContent = 'Loading…'; rowsBox.appendChild(wait);
          pop.hidden = false; mark();
          apply();
          if (pins[cc] && (fromList || !roomBeside(pins[cc]))) { ease(true); focus(pins[cc]); }
          if (fromList) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          gApi('GET', '/api/rankings/countries?cc=' + encodeURIComponent(cc)).then(function (res) { if (ask === openAsk) drawRows(res.best); }, function () { if (ask === openAsk) drawRows(null); });
        };
        var buildPins = function () {
          if (!geo) return;
          pinsBox.textContent = ''; pins = {};
          list.forEach(function (c) {
            var at = geo.pins[c.country]; if (!at) return;
            var b = document.createElement('button');
            b.type = 'button'; b.className = 't-map-pin'; b.setAttribute('data-cc', c.country);
            b.setAttribute('aria-label', countryName(c.country) + ', ' + thronesText(c.thrones));
            var f = document.createElement('span'); f.className = 't-map-flag';
            var im = flagEl(c.country); im.alt = ''; im.removeAttribute('title'); f.appendChild(im);
            if (c.thrones > 0) f.appendChild(cell(c.thrones, null)).className = 't-map-num';
            b.appendChild(f);
            var tip = document.createElement('span'); tip.className = 't-map-tip'; b.appendChild(tip);
            pinsBox.appendChild(b);
            pins[c.country] = { at: at, el: b };
          });
          if (openCc && !list.some(function (c) { return c.country === openCc; })) close(false);
          mark(); apply();
        };
        var load = function () {
          if (!geoLoading) geoLoading = fetch('/map/world.json?v=6f5b62e510').then(function (r) { if (!r.ok) throw new Error('map'); return r.json(); }).then(function (g) {
            geo = g;
            var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('viewBox', '0 0 ' + g.w + ' ' + g.h); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
            land = document.createElementNS('http://www.w3.org/2000/svg', 'path'); land.setAttribute('d', g.land); svg.appendChild(land);
            layer.appendChild(svg);
            buildPins();
          }, function () { geoLoading = null; });
          return geoLoading;
        };
        // Pointer: a drag moves the map, two fingers pinch, a short tap stays a click.
        var pts = {}, drag = null, moved = false;
        var frac = function (e) { var r = view.getBoundingClientRect(); return [(e.clientX - r.left) / (r.width || 1), (e.clientY - r.top) / (r.height || 1)]; };
        var two = function () { var ids = Object.keys(pts); if (ids.length < 2) return null; var a = pts[ids[0]], b = pts[ids[1]]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; };
        view.addEventListener('pointerdown', function (e) {
          if (e.button !== 0 || e.target.closest('.t-map-zoom')) return;
          pts[e.pointerId] = [e.clientX, e.clientY];
          var t = two(); drag = { x: e.clientX, y: e.clientY, ox: ox, oy: oy, pinch: t };
          moved = false;
        });
        view.addEventListener('pointermove', function (e) {
          if (!drag || !pts[e.pointerId]) return;
          pts[e.pointerId] = [e.clientX, e.clientY];
          var s = size(), t = two();
          if (t && drag.pinch) {
            var r = view.getBoundingClientRect();
            moved = true; ease(false);
            zoomAt(k * t.d / (drag.pinch.d || 1), (drag.pinch.m[0] - r.left) / s.w, (drag.pinch.m[1] - r.top) / s.h);
            ox += (t.m[0] - drag.pinch.m[0]) / s.w; oy += (t.m[1] - drag.pinch.m[1]) / s.h; apply();
            drag.pinch = t; return;
          }
          if (t) { drag.pinch = t; return; }
          var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
          if (!moved && Math.hypot(dx, dy) < 5) return;
          if (!moved) { moved = true; ease(false); view.classList.add('is-drag'); try { view.setPointerCapture(e.pointerId); } catch (er) {} }
          ox = drag.ox + dx / s.w; oy = drag.oy + dy / s.h; apply();
        });
        var lift = function (e) {
          delete pts[e.pointerId];
          if (!Object.keys(pts).length) { view.classList.remove('is-drag'); drag = null; }
          else if (drag) { var id = Object.keys(pts)[0]; drag = { x: pts[id][0], y: pts[id][1], ox: ox, oy: oy, pinch: null }; }
        };
        view.addEventListener('pointerup', lift); view.addEventListener('pointercancel', lift);
        view.addEventListener('click', function (e) {
          if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; return; }
          var pin = e.target.closest('.t-map-pin');
          if (pin) { var cc = pin.getAttribute('data-cc'); if (cc === openCc) close(false); else open(cc, false); return; }
          if (!e.target.closest('.t-map-zoom') && openCc) close(false);
        }, true);
        view.addEventListener('wheel', function (e) {
          if (!geo) return;
          e.preventDefault();
          var dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY, f = frac(e);
          ease(false); zoomAt(k * Math.exp(-dy * 0.002), f[0], f[1]);
        }, { passive: false });
        view.addEventListener('dblclick', function (e) { if (e.target.closest('.t-map-pin, .t-map-zoom')) return; var f = frac(e); ease(true); zoomAt(k * 2, f[0], f[1]); });
        box.querySelector('.t-map-zoom').addEventListener('click', function (e) {
          var b = e.target.closest('[data-map-zoom]'); if (!b || !geo) return;
          var how = b.getAttribute('data-map-zoom'); ease(true);
          if (how === 'fit') { k = 1; ox = 0; oy = 0; apply(); }
          else zoomAt(how === 'in' ? k * 2 : k / 2, 0.5, 0.5);
        });
        view.addEventListener('keydown', function (e) {
          if (e.target !== view || !geo) return;
          var step = 0.1, used = true; ease(true);
          if (e.key === '+' || e.key === '=') zoomAt(k * 1.5, 0.5, 0.5);
          else if (e.key === '-' || e.key === '_') zoomAt(k / 1.5, 0.5, 0.5);
          else if (e.key === 'ArrowLeft') { ox += step; apply(); }
          else if (e.key === 'ArrowRight') { ox -= step; apply(); }
          else if (e.key === 'ArrowUp') { oy += step; apply(); }
          else if (e.key === 'ArrowDown') { oy -= step; apply(); }
          else used = false;
          if (used) e.preventDefault();
        });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openCc) { e.preventDefault(); close(box.contains(document.activeElement)); } });
        pop.querySelector('[data-pop-close]').addEventListener('click', function () { close(true); });
        if (window.ResizeObserver) new ResizeObserver(function () { if (geo) apply(); }).observe(view);
        else window.addEventListener('resize', function () { if (geo) apply(); });
        return {
          show: function (countries) { list = countries || []; load().then(buildPins); if (geo) buildPins(); },
          open: open
        };
      })(document.querySelector('[data-map]'));
      var drawCountries = function (res) {
        cData = res;
        var cMax = Number(pageOpts('hof').countryRows) || 0;
        var list = cMax ? res.countries.slice(0, cMax) : res.countries, me = here();
        cRows.textContent = '';
        document.querySelector('[data-country-empty]').hidden = list.length > 0;
        document.querySelector('[data-country-few]').hidden = !(list.length > 0 && list.length < 3);
        list.forEach(function (c) {
          var btn = document.createElement('button');
          btn.type = 'button'; btn.className = 't-row t-crow'; btn.setAttribute('data-cc', c.country); btn.setAttribute('aria-pressed', 'false');
          btn.setAttribute('aria-label', countryName(c.country) + ' on the map');
          btn.setAttribute('style', 'display: grid; grid-template-columns: ' + cRows.getAttribute('data-grid') + '; column-gap: 12px; align-items: center; height: 38px; padding: 0 16px; font-size: 13px');
          btn.appendChild(chip(c.place, c.place === 1, 22));
          var nm = cell(null, 'display: flex; align-items: center; gap: 8px; min-width: 0; font-weight: 700');
          var fl = flagEl(c.country); fl.style.margin = '0'; nm.appendChild(fl);
          nm.appendChild(cell(countryName(c.country), 'overflow: hidden; text-overflow: ellipsis; white-space: nowrap'));
          if (me && c.country === me) nm.appendChild(cell('You’re here', 'flex-shrink: 0; height: 20px; padding: 0 8px; display: inline-flex; align-items: center; border-radius: 999px; background: var(--ink); color: var(--paper); font-size: 11px; font-weight: 700'));
          btn.appendChild(nm);
          btn.appendChild(cell(c.thrones, 'text-align: right; font-weight: 800; font-variant-numeric: tabular-nums'));
          btn.appendChild(cell(c.spots, 'text-align: right; font-weight: 600; font-variant-numeric: tabular-nums'));
          btn.appendChild(cell(fmt(c.players), 'text-align: right; color: var(--muted); font-variant-numeric: tabular-nums'));
          btn.addEventListener('click', function () { if (map) map.open(c.country, true); });
          cRows.appendChild(btn);
        });
        if (map) map.show(list);
      };
      var loadCountries = function () {
        if (!cLoading) cLoading = gApi('GET', '/api/rankings/countries').then(drawCountries, function () { cLoading = null; });
        return cLoading;
      };
      var showView = function (view) {
        viewTabs.querySelectorAll('button[role="tab"]').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-view') === view ? 'true' : 'false'); });
        document.querySelectorAll('[data-view-box]').forEach(function (box) { box.hidden = box.getAttribute('data-view-box') !== view; });
        var findRow = findBox && findBox.closest('[data-find-row]'), findBtn = findRow && findRow.querySelector('[data-find-open]');
        if (findBtn) { if (view !== 'game' && findRow.tttCloseFind) findRow.tttCloseFind(); findBtn.hidden = view !== 'game'; }
        if (findNone && view !== 'game') findNone.hidden = true; else findGames();
        if (view === 'country') loadCountries();
        try { if (history.replaceState) history.replaceState(null, '', view === 'country' ? '#by-country' : location.pathname + location.search); } catch (e) {}
      };
      viewTabs.addEventListener('click', function (e) { var t = e.target.closest('button[role="tab"]'); if (t) showView(t.getAttribute('data-view')); });
      // Which tabs show and which opens first: set in the admin (Pages, Hall of Fame).
      var vOpt = pageOpts('hof'), vGame = vOpt.games !== false, vCountry = vOpt.countries !== false || !vGame;
      viewTabs.querySelectorAll('button[role="tab"]').forEach(function (b) { b.hidden = (b.getAttribute('data-view') === 'game' && !vGame) || (b.getAttribute('data-view') === 'country' && !vCountry); });
      if (!vGame || !vCountry) viewTabs.hidden = true;
      var vFirst = !vGame ? 'country' : !vCountry ? 'game' : location.hash === '#by-country' ? 'country' : vOpt.firstTab === 'countries' ? 'country' : 'game';
      showView(vFirst);
    }

    // My records: the member's best record in each game, from the server.
    var recsBox = document.querySelector('[data-recs]');
    if (recsBox && recsBox.__set && recsBox.__tpl) {
      var recTpl = recsBox.__tpl;
      var statNums = Array.prototype.slice.call(document.querySelectorAll('section[data-acct-in] .t-display')).filter(function (e) { return /^\d+$/.test(e.textContent.trim()) && e.nextElementSibling; });
      var throneCard = Array.prototype.filter.call(document.querySelectorAll('section[data-acct-in] h2'), function (h) { return /throne/i.test(h.textContent); })[0];
      throneCard = throneCard ? throneCard.parentElement.parentElement : null;
      var sinceText = function (at) {
        var s2 = Math.max(0, Math.floor(Date.now() / 1000) - at);
        return s2 < 3600 ? Math.max(1, Math.floor(s2 / 60)) + ' min' : s2 < 86400 ? Math.floor(s2 / 3600) + ' h' : Math.floor(s2 / 86400) + ' d';
      };
      var dayText = function (at) {
        var d = new Date(at * 1000), today = new Date();
        return d.toDateString() === today.toDateString() ? 'Today' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      };
      var genreColor = {};
      var drawMine = function () {
        gApi('GET', '/api/games').then(function (gres) { gres.genres.forEach(function (ge) { genreColor[ge.id] = ge.color; }); return gApi('GET', '/api/me/records?best=1&limit=50'); }).then(function (res) {
          var mine = res.records.filter(function (r) { return r.status === 'public' && r.rank; });
          var made = mine.map(function (r, i) {
            var row = recTpl.cloneNode(true);
            row.setAttribute('data-game', r.game.title.toLowerCase()); row.setAttribute('data-rank', r.rank); row.setAttribute('data-order', i); row.removeAttribute('data-dropped');
            var cell = row.children[0], names = cell.children[1];
            cell.children[0].style.background = genreColor[r.game.genre] || 'var(--paper)';
            names.children[0].textContent = r.game.title; if (names.children[1]) { names.children[1].textContent = dayText(r.at); names.children[1].insertBefore(flagEl(r.country, 't-nat-sm'), names.children[1].firstChild); }
            var pill = row.children[1].firstElementChild;
            while (row.children[1].children.length > 1) row.children[1].removeChild(row.children[1].lastElementChild);
            pill.textContent = '#' + r.rank;
            if (r.rank !== 1) { pill.style.background = 'var(--page)'; pill.style.borderColor = 'var(--line)'; }
            row.children[2].textContent = fmt(r.score);
            row.children[3].textContent = r.messageHidden ? '' : (r.message || '');
            row.children[4].textContent = r.rank === 1 ? 'On the throne for ' + sinceText(r.at) : r.rank <= 10 ? 'In the top 10' : 'Outside the top 10';
            row.children[5].setAttribute('href', 'game.html?g=' + encodeURIComponent(r.game.slug));
            return row;
          });
          recsBox.__set(made);
          if (statNums.length >= 3) {
            statNums[0].textContent = mine.filter(function (r) { return r.rank === 1; }).length;
            statNums[1].textContent = mine.filter(function (r) { return r.rank <= 10; }).length;
            statNums[2].textContent = mine.length;
          }
          if (throneCard) {
            var best = mine.slice().sort(function (a, b) { return a.rank - b.rank || b.at - a.at; })[0];
            throneCard.hidden = !best;
            if (best) {
              var parts = throneCard.children, h2 = throneCard.querySelector('h2');
              h2.textContent = best.rank === 1 ? 'Your throne' : 'Your best rank';
              if (h2.nextElementSibling) h2.nextElementSibling.textContent = best.rank === 1 ? 'On it for ' + sinceText(best.at) : '#' + best.rank + ' in this game';
              parts[1].children[0].textContent = best.game.title;
              parts[1].children[1].children[0].textContent = fmt(best.score);
              parts[1].children[1].children[1].textContent = best.game.scoreUnit || 'points';
              parts[2].textContent = best.messageHidden ? '' : (best.message || '');
              Array.prototype.forEach.call(parts[3].querySelectorAll('a'), function (a) { a.setAttribute('href', /Share/.test(a.textContent) && best.code ? 'r/' + best.code : 'game.html?g=' + encodeURIComponent(best.game.slug)); });
            }
          }
        }).catch(function () {});
      };
      document.addEventListener('tagthetop:account', function (e) { if (e.detail) drawMine(); });
    }

    var gpop = document.querySelector('form[data-popup]');
    var hero = document.querySelector('section[aria-label$="Hall of Fame"]');
    if (gpop && hero) {
      var slug = new URLSearchParams(location.search).get('g') || 'block-stack';
      var gs = { game: null, playId: null, score: null, board: null, shown: 'Block Stack', me: null };
      var col = hero.querySelector('h1').parentElement.parentElement;
      var boardBox = Array.prototype.filter.call(hero.querySelectorAll('h2'), function (h) { return /ranking$/.test(h.textContent); })[0].parentElement.parentElement;
      var mineRow = boardBox.lastElementChild;
      var rowTpl = boardBox.children[2].cloneNode(true);
      // The board keeps the size it was designed with, however few records there are.
      boardBox.style.minHeight = boardBox.offsetHeight + 'px';
      mineRow.style.marginTop = 'auto';
      // Rows, the When column and flags in the ranking box are set in the admin (Pages, Game page).
      var gOpt = pageOpts('game');
      var boardRows = Number(gOpt.rows) || Math.max(1, boardBox.children.length - 3);
      boardBox.classList.toggle('t-nowhen', gOpt.when === false);
      boardBox.classList.toggle('t-noflags', gOpt.flags === false);
      var regBtn2 = gpop.querySelector('[data-register]');
      var msgInput = gpop.querySelector('input[maxlength="20"]');
      var msgMax = Number(gOpt.msgLen) || 20;
      if (msgInput) {
        msgInput.setAttribute('maxlength', msgMax);
        var msgHint = document.getElementById('hint-message'); if (msgHint) msgHint.textContent = 'Up to ' + msgMax + ' characters. You can leave it empty.';
      }
      var regErr = document.createElement('div');
      regErr.className = 't-err'; regErr.setAttribute('role', 'alert');
      regBtn2.parentElement.insertAdjacentElement('afterend', regErr);

      // The page was drawn for one sample game; put this game's name everywhere that name appeared.
      var retitle = function (title) {
        var from = gs.shown;
        if (from === title) return;
        var swap = function (v) { return v.split(from).join(title); };
        var walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (walk.nextNode()) if (walk.currentNode.nodeValue.indexOf(from) !== -1) walk.currentNode.nodeValue = swap(walk.currentNode.nodeValue);
        document.querySelectorAll('[aria-label]').forEach(function (e) { var v = e.getAttribute('aria-label'); if (v.indexOf(from) !== -1) e.setAttribute('aria-label', swap(v)); });
        marks.forEach(function (m) { m.v = swap(m.v); });
        labelled.forEach(function (m) { m.v = swap(m.v); });
        document.title = title + ' on TagTheTop';
        gs.shown = title;
      };
      var since = function (at) {
        var s = Math.max(0, Math.floor(Date.now() / 1000) - at);
        if (s < 3600) return Math.max(1, Math.floor(s / 60)) + 'm';
        if (s < 86400) return Math.floor(s / 3600) + 'h ' + Math.floor((s % 3600) / 60) + 'm';
        return Math.floor(s / 86400) + 'd';
      };
      var unit = function () { return (gs.game && gs.game.scoreUnit) || 'points'; };
      var boardWhen = function (at) {
        var s = Math.max(0, Math.floor(Date.now() / 1000) - at);
        return s < 3600 ? Math.max(1, Math.floor(s / 60)) + ' min' : s < 86400 ? Math.floor(s / 3600) + ' h' : Math.floor(s / 86400) + ' d';
      };
      var drawBoard = function (b) {
        gs.board = b;
        var top = b.records[0];
        if (top) putName(col.children[1].children[0], top.initials, top.country, 't-nat-hero'); else col.children[1].children[0].textContent = '---';
        col.children[1].children[1].textContent = top ? (top.message || '') : 'The throne is empty';
        col.children[2].children[0].textContent = top ? fmt(top.score) : '0';
        col.children[2].children[1].textContent = unit();
        col.children[3].textContent = fmt(gs.game.plays) + (gs.game.plays === 1 ? ' challenger' : ' challengers') + ' so far.' + (top ? ' On the throne for ' + since(top.at) + '.' : ' Set the first record.');
        while (boardBox.children.length > 3) boardBox.removeChild(boardBox.children[2]);
        // The board lists from #1, so the champion is on its top row as well as in the big card.
        var rest = b.records.slice(0, boardRows);
        rest.forEach(function (r) {
          var row = rowTpl.cloneNode(true);
          row.children[0].firstElementChild.textContent = '#' + r.rank;
          putName(row.children[1], r.initials, r.country);
          row.children[2].textContent = fmt(r.score);
          row.children[3].textContent = r.message || '';
          if (row.children[4]) row.children[4].textContent = boardWhen(r.at);
          boardBox.insertBefore(row, mineRow);
        });
        if (!rest.length) {
          var empty = rowTpl.cloneNode(true);
          empty.children[0].textContent = ''; empty.children[1].textContent = ''; empty.children[2].textContent = ''; if (empty.children[4]) empty.children[4].textContent = '';
          empty.style.gridTemplateColumns = '1fr';
          empty.children[3].style.paddingLeft = '0';
          empty.children[3].textContent = 'No records yet.';
          boardBox.insertBefore(empty, mineRow);
        }
        // Your own row is pinned at the bottom only when you are below the rows shown.
        var pinMine = !!b.mine && b.mine.rank > rest.length;
        mineRow.hidden = !pinMine;
        mineRow.style.display = pinMine ? 'grid' : 'none';
        if (pinMine) {
          mineRow.children[0].firstElementChild.textContent = '#' + b.mine.rank;
          putName(mineRow.children[1], b.mine.initials, b.mine.country);
          if (mineRow.children[4]) mineRow.children[4].textContent = boardWhen(b.mine.at);
          mineRow.children[2].textContent = fmt(b.mine.score);
          mineRow.children[3].textContent = b.mine.rank === 1 ? 'You hold the throne' : fmt(Math.abs(top.score - b.mine.score)) + ' ' + unit() + ' to the throne';
        }
      };
      var loadBoard = function () {
        return gApi('GET', '/api/games/' + encodeURIComponent(slug) + '/ranking?limit=' + boardRows).then(drawBoard);
      };
      var cameFrom = new URLSearchParams(location.search).get('from') || undefined;
      var newPlay = function (said) {
        gs.playId = null; gs.extra = null;
        said = said || {}; said.from = cameFrom;
        return gApi('POST', '/api/games/' + encodeURIComponent(slug) + '/plays', said).then(function (res) { gs.playId = res.playId; }, function () {});
      };
      // The game itself runs in a frame and only sends messages (see /sdk/v1/tagthetop.js). This page
      // starts the play on the server, shows the record popup over the game, and registers the score.
      // The frame is sandboxed: the game cannot read this page, its cookies, or call the server as the member.
      var playBox = document.getElementById('play'), gframe = null;
      var toGame = function (type) { if (gframe && gframe.contentWindow) gframe.contentWindow.postMessage({ source: 'tagthetop-site', type: type }, '*'); };
      var mountGame = function (url) {
        var okUrl = /^https:\/\//.test(url) || (/^\/[^/\\]/.test(url) && url.indexOf('//') === -1);
        if (!playBox || gframe || !okUrl) return;
        gframe = document.createElement('iframe');
        gframe.setAttribute('sandbox', 'allow-scripts allow-pointer-lock');
        gframe.setAttribute('title', gs.shown + ', the game');
        gframe.setAttribute('allow', 'autoplay; fullscreen');
        gframe.setAttribute('data-game-frame', '');
        gframe.style.cssText = 'position: absolute; inset: 0; width: 100%; height: 100%; border: 0; background: var(--paper)';
        playBox.style.overflow = 'hidden'; playBox.style.background = 'var(--paper)';
        playBox.insertBefore(gframe, playBox.firstChild);
        var over = gpop.closest('.t-pop'); if (over) over.style.zIndex = '2';
        gpop.style.boxShadow = '8px 8px 0 var(--ink), 0 0 0 2000px rgba(23, 20, 43, 0.55)';
        gframe.src = url;
      };
      // Phone: the game waits behind a cover with a Play button and opens over the whole screen,
      // under a bar with Close, the title and the #1 score. Back closes it. (docs/architecture.md, "Phone layout")
      var root = document.documentElement, phone = root.classList.contains('m'), playUrl = null, pbar = null, cover = null;
      var phoneBar = function () {
        if (!pbar) {
          pbar = document.createElement('div'); pbar.className = 'm-playbar';
          var x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', 'Leave the game');
          x.innerHTML = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
          x.addEventListener('click', function () { if (history.state && history.state.tttPlay) history.back(); else phoneClose(); });
          pbar.appendChild(x); pbar.appendChild(document.createElement('b')); pbar.appendChild(document.createElement('span'));
          playBox.parentNode.insertBefore(pbar, playBox);
        }
        pbar.children[1].textContent = gs.shown || '';
        var top = gs.board && gs.board.records[0];
        pbar.children[2].hidden = !top; pbar.children[2].textContent = top ? '#1 ' + fmt(top.score) : '';
      };
      var phoneOpen = function () {
        if (!phone || !playBox || root.classList.contains('m-playing')) return;
        phoneBar();
        root.classList.add('m-playing');
        if (playUrl && !gframe) mountGame(playUrl); else toGame('resume');
        try { history.pushState({ tttPlay: 1 }, ''); } catch (e) {}
      };
      var phoneClose = function () {
        if (!root.classList.contains('m-playing')) return;
        root.classList.remove('m-playing');
        toGame('pause');
        if (cover) cover.firstChild.lastChild.nodeValue = gframe ? ' Resume' : ' Play';
      };
      var phoneCover = function (g) {
        if (!phone || !playBox || cover) return;
        playUrl = g.buildUrl || null;
        cover = document.createElement('div'); cover.className = 'm-cover';
        if (g.thumbUrl && /^(https:\/\/|\/)[^"'()\\\s]*$/.test(g.thumbUrl)) cover.style.backgroundImage = 'linear-gradient(rgba(23,20,43,.35), rgba(23,20,43,.55)), url("' + g.thumbUrl + '")';
        var go = document.createElement('button'); go.type = 'button'; go.setAttribute('data-m-play', '');
        go.innerHTML = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="#17142b"><path d="M7 4l14 8-14 8z"/></svg> Play';
        go.addEventListener('click', phoneOpen);
        var note = document.createElement('span'); note.textContent = 'Opens full screen';
        cover.appendChild(go); cover.appendChild(note);
        playBox.appendChild(cover);
      };
      if (phone) window.addEventListener('popstate', phoneClose);
      window.addEventListener('message', function (e) {
        var m = e.data;
        if (!gframe || e.source !== gframe.contentWindow || !m || m.source !== 'tagthetop-game') return;
        var word = function (v) { return typeof v === 'string' ? v.slice(0, 20) : undefined; };
        if (m.type === 'ready') { gframe.setAttribute('data-ready', ''); gframe.focus(); }
        else if (m.type === 'start') {
          var over = gpop.closest('.t-pop'); if (over) over.hidden = true;
          newPlay({ version: word(m.version), mode: word(m.mode) });
        } else if (m.type === 'gameover') {
          window.tagTheTop.gameOver(m.score);
          gs.extra = m.extra && typeof m.extra === 'object' ? m.extra : null;
        }
      });
      document.addEventListener('visibilitychange', function () { toGame(document.hidden ? 'pause' : 'resume'); });
      // Share your rank: the card links to a registered record, so it opens after Register.
      var shareSwitch = document.getElementById('pop-share'), shareView = document.querySelector('.t-pop-share');
      if (shareSwitch && shareView) shareSwitch.addEventListener('change', function () {
        if (!shareSwitch.checked) return;
        if (!gs.rec || gs.rec.status !== 'public') {
          shareSwitch.checked = false;
          regErr.style.color = '';
          regErr.textContent = gs.rec ? 'This score is being checked. You can share it once it is on the board.' : 'Register first. The card links to your registered record.';
          return;
        }
        window.tttShare.tools(shareView, gs.rec);
      });
      gApi('GET', '/api/games/' + encodeURIComponent(slug)).then(function (res) {
        gs.game = res.game;
        retitle(res.game.title);
        showAbout(res.game);
        showSimilar(res.game);
        // A game in a frame says when each round starts. Without one (admin preview) the play starts with the page.
        if (phone) phoneCover(res.game); else if (res.game.buildUrl) mountGame(res.game.buildUrl);
        if (!res.game.buildUrl || location.hash.indexOf('#game-over') === 0) newPlay();
        return loadBoard();
      }).catch(function (err) {
        if (err.code === 'no_game') location.replace('index.html');
      });

      // About the game, scoring and controls, from the admin form. Parts with nothing to show are hidden.
      // Similar games under the game: picked by genre, plays or date, as set in the admin (Pages, Game page).
      var showSimilar = function (g) {
        var simHead = Array.prototype.filter.call(document.querySelectorAll('h2'), function (h) { return h.textContent.trim() === 'Similar games'; })[0];
        var simGrid = simHead && simHead.nextElementSibling;
        if (!simGrid || !simGrid.querySelector('a.t-game')) return;
        var simTpl = simGrid.querySelector('a.t-game').cloneNode(true), want = Number(gOpt.simCount) || 3;
        gApi('GET', '/api/games?sort=' + (gOpt.simBy === 'newest' ? 'newest' : 'popular')).then(function (res) {
          var pool = res.games.filter(function (x) { return x.slug !== g.slug && !x.slot && (!gOpt.simHideEmpty || x.champion); });
          var same = gOpt.simBy === 'genre' && g.genre ? pool.filter(function (x) { return x.genre && x.genre.id === g.genre.id; }) : [];
          var list = same.concat(pool.filter(function (x) { return same.indexOf(x) === -1; })).slice(0, want);
          simGrid.textContent = '';
          simHead.hidden = simGrid.hidden = !list.length;
          list.forEach(function (x) {
            var c = simTpl.cloneNode(true);
            c.setAttribute('href', 'game.html?g=' + encodeURIComponent(x.slug));
            c.querySelector('span[style*="font-size: 15px"]').textContent = x.title;
            var gsp = c.querySelector('span[style*="flex-shrink: 0; font-size: 12px"]');
            if (gsp) { if (x.genre) { gsp.lastChild.nodeValue = x.genre.name; gsp.firstElementChild.style.background = x.genre.color; } else gsp.hidden = true; }
            var th = c.querySelector('.t-thumb');
            if (x.thumbUrl) { th.style.backgroundImage = 'url(' + x.thumbUrl + ')'; th.style.backgroundSize = 'cover'; th.style.backgroundPosition = 'center'; th.textContent = ''; }
            var low = c.lastElementChild;
            if (x.champion && low) {
              putName(low.querySelector('span[style*="letter-spacing: 0.04em"]'), x.champion.initials, x.champion.country);
              low.querySelector('span[style*="tabular-nums"]').textContent = fmt(x.champion.score);
            } else if (low) { low.textContent = ''; var none = document.createElement('span'); none.style.color = 'var(--muted)'; none.textContent = 'No champion yet. Be the first.'; low.appendChild(none); }
            simGrid.appendChild(c);
          });
        }, function () {});
      };
      var showAbout = function (g) {
        var about = document.querySelector('[data-game-about]');
        if (about) {
          var text = g.description || g.blurb || '';
          about.textContent = text;
          about.parentElement.hidden = !text || gOpt.about === false;
        }
        var fill = function (grid, rows, keys) {
          grid.textContent = '';
          rows.forEach(function (r) {
            var a = document.createElement('span'), b = document.createElement('span');
            if (keys) {
              a.style.cssText = 'display: flex; flex-wrap: wrap; gap: 4px';
              String(r[0]).split(/\s+/).forEach(function (k) { var c = document.createElement('span'); c.className = 't-key'; c.textContent = k; a.append(c); });
              b.textContent = r[1];
            } else {
              a.textContent = r[0];
              b.style.cssText = 'text-align: right; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap';
              b.textContent = r[1];
            }
            grid.append(a, b);
          });
        };
        var sBox = document.querySelector('[data-game-scoring-box]'), sGrid = document.querySelector('[data-game-scoring]');
        if (sBox && sGrid) {
          var sr = g.scoringRows || [];
          sGrid.style.gridTemplateColumns = 'minmax(0, 1fr) auto'; sGrid.style.columnGap = '16px';
          fill(sGrid, sr, false); sBox.hidden = !sr.length || gOpt.scoring === false;
        }
        var cBox = document.querySelector('[data-game-controls-box]'), cGrid = document.querySelector('[data-game-controls]');
        if (cBox && cGrid) {
          var cr = g.controlRows || [];
          cGrid.style.gridTemplateColumns = 'auto minmax(0, 1fr)'; cGrid.style.columnGap = '16px';
          fill(cGrid, cr, true); cBox.hidden = !cr.length || gOpt.controls === false;
          var note = document.querySelector('[data-game-controls-note]'); if (note) note.hidden = true;
        }
      };

      // The record popup, with this game's champion instead of the sample one.
      var innerOver = window.tagTheTop.gameOver;
      window.tagTheTop.gameOver = function (score) {
        innerOver(score);
        phoneOpen();
        score = Math.max(0, Math.floor(Number(score) || 0));
        gs.score = score; gs.rec = null; gs.mine = null;
        regErr.textContent = '';
        var top = gs.board && gs.board.records[0];
        if (beatsEl) {
          beatsEl.textContent = '';
          if (!top) beatsEl.textContent = 'First record in this game';
          else {
            var b = document.createElement('b'); b.style.color = 'var(--ink)'; b.textContent = top.initials;
            var low = gs.game && gs.game.rankOrder === 'low', wins = low ? score < top.score : score > top.score, gap = fmt(Math.abs(score - top.score));
            if (wins) beatsEl.append('Beats ', b, "'s " + fmt(top.score) + ' by ' + gap);
            else beatsEl.append(gap + ' ' + unit() + ' short of ', b, "'s " + fmt(top.score));
          }
        }
        var s = fmt(score), title = gs.shown;
        document.querySelectorAll('.t-auth [data-step="method"] [data-auth-record]').forEach(function (el) { el.textContent = 'Your ' + s + ' in ' + title + ' needs an account to go on the board.'; });
        document.querySelectorAll('.t-auth [data-step="done"] [data-auth-record]').forEach(function (el) { el.textContent = 'Your ' + s + ' in ' + title + ' is being registered.'; });
      };
      document.addEventListener('tagthetop:tryagain', function () { if (gframe) { toGame('tryagain'); gframe.focus(); } else newPlay(); });
      // Register: the server records the score against this play, once. The button keeps its name;
      // the line under it says what happened. Until the popup closes, a changed message can be fixed
      // by pressing Register again, which only updates the message.
      var FIX_NOTE = 'You can fix your message until you close this window.';
      var say = function (text, quiet) { regErr.style.color = quiet ? 'var(--muted)' : ''; regErr.textContent = text; };
      var typed = function () { var v = msgInput ? msgInput.value.replace(/\s+/g, ' ').trim() : ''; return Array.from(v).slice(0, msgMax).join(''); };
      if (msgInput) msgInput.addEventListener('input', function () {
        if (gs.mine && gs.mine.canFix) regBtn2.disabled = typed() === gs.mine.message;
      });
      var fixMessage = function () {
        regBtn2.disabled = true; say('Saving your message…', true);
        gApi('PUT', '/api/records/' + encodeURIComponent(gs.mine.id) + '/message', { message: msgInput ? msgInput.value : '' }).then(function (res) {
          gs.mine.message = res.record.message || '';
          regBtn2.disabled = typed() === gs.mine.message;
          say('Message updated. ' + FIX_NOTE, true);
          gApi('GET', '/api/records/code/' + encodeURIComponent(gs.mine.code)).then(function (got) { gs.rec = got.record; window.tttShare.keep(gs.rec); }, function () {});
          return loadBoard();
        }, function (err) {
          if (err.code === 'edit_closed' || err.code === 'muted') { gs.mine.canFix = false; say(err.message); return; }
          regBtn2.disabled = false; say('Not saved. ' + err.message);
        });
      };
      document.addEventListener('tagthetop:register', function () {
        if (gs.score === null || regBtn2.disabled) return;
        if (gs.mine) { if (gs.mine.canFix) fixMessage(); return; }
        if (!gs.playId) { say('This game session was not started. Reload the page and play again.'); return; }
        regBtn2.disabled = true; say('Registering…', true);
        gApi('POST', '/api/records', { playId: gs.playId, score: gs.score, message: msgInput ? msgInput.value : '', extra: gs.extra || undefined }).then(function (res) {
          gs.mine = { id: res.record.id, code: res.record.code, message: res.record.message || '', canFix: !res.muted };
          var ini = gpop.querySelector('[data-record-initials]'); if (ini) ini.value = res.record.initials;
          gs.rec = null;
          gApi('GET', '/api/records/code/' + encodeURIComponent(res.record.code)).then(function (got) {
            gs.rec = got.record; window.tttShare.keep(gs.rec);
            // The admin can have the share window open right after Register (Pages, Game page).
            var sw2 = document.getElementById('pop-share');
            if (gOpt.shareAfter && sw2 && !sw2.checked && gs.rec.status === 'public') { sw2.checked = true; sw2.dispatchEvent(new Event('change')); }
          }, function () {});
          var text = 'Registered.';
          if (res.record.status === 'review') text = 'Registered. This score is being checked before it goes on the board.';
          else if (!res.personalBest) text = 'Registered. Your earlier best stays on the board.';
          if (res.muted) text = 'Registered without the message.';
          else text += ' ' + FIX_NOTE;
          say(text, true);
          return loadBoard();
        }, function (err) {
          say(err.code === 'too_fast' ? 'That was too quick to count. Wait a few seconds and press Register again.' : err.message);
          var retry = err.code === 'too_fast' || !err.code;
          regBtn2.disabled = !retry;
        });
      });
      // Admins can open the popup without a game: game.html?g=...#game-over=123456
      var fromHash = function () {
        if (!gs.me || gs.me.role !== 'admin' || location.hash.indexOf('#game-over') !== 0) return;
        var v = location.hash.split('=')[1];
        var show = function () { window.tagTheTop.gameOver(v ? v : 1000); };
        // A game in a frame starts the play itself; the preview has no game, so it starts one here.
        if (gs.playId) show(); else newPlay().then(show);
      };
      window.addEventListener('hashchange', fromHash);
      document.addEventListener('tagthetop:account', function (e) {
        var was = gs.me; gs.me = e.detail;
        if (gs.game && (!!was !== !!gs.me)) loadBoard().catch(function () {});
        if (!was && gs.me) fromHash();
      });
    }
  }

  // ---------- Gift Shop and My items. Items, prices and what a member owns come from the server.
  var gAttr = function (t) { return esc(t).replace(/"/g, '&quot;'); };
  var gMoney = function (cents) { return '$' + (Number(cents || 0) / 100).toFixed(2); };
  var gIni = 'YOU';
  var gSkinCard = function (slug, ini) {
    return '<span class="g-card" data-skin="' + gAttr(slug) + '"><span class="g-left"><span class="g-brand">tagthetop.com</span><span class="g-game">2048 champion</span><span><span class="g-ini">' + esc(ini) + '</span><br><span class="g-score">215,800</span></span></span><span class="g-msg">Beat this<br>if you can</span></span>';
  };
  var gPreview = function (item, ini) {
    if (item.kind === 'avatar') return '<span class="g-stage">' + (avatarOk(item.slug) ? '<img class="g-avatar" src="' + avatarSrc(item.slug) + '" alt="" width="84" height="84">' : '') + '</span>';
    return gSkinCard(item.slug, ini);
  };
  var gItemHtml = function (item, foot, used, newDays) {
    // A "New" tag on items added in the last few days (Gift Shop only; days set in the admin, Pages, Gift Shop).
    var isNew = newDays > 0 && item.createdAt && (Date.now() / 1000 - item.createdAt) < newDays * 86400;
    var skin = item.kind === 'skin', kindName = { skin: 'Card template', avatar: 'Avatar' }[item.kind] || '', kindColor = { skin: '#ffd23f', avatar: '#7b5cff' }[item.kind] || '#ffffff';
    return '<div class="g-item" data-item="' + gAttr(item.id) + '" style="display: flex; flex-direction: column; gap: 10px; min-width: 0">' +
      '<span class="g-prev" role="img" aria-label="' + gAttr(item.name) + ' preview"' + (used ? ' style="box-shadow: 4px 4px 0 var(--pink)"' : '') + '>' + gPreview(item, gIni) + '</span>' +
      '<span style="display: flex; align-items: center; justify-content: space-between; gap: 8px">' +
        '<span style="display: flex; align-items: center; gap: 6px; min-width: 0"><span style="font-size: 15px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">' + esc(item.name) + '</span>' + (isNew ? '<span class="g-newtag">New</span>' : '') + '</span>' +
        '<span style="display: flex; align-items: center; gap: 6px; flex-shrink: 0; font-size: 12px; color: var(--muted)"><span aria-hidden="true" style="width: 10px; height: 10px; border-radius: 3px; background: ' + kindColor + '; border: 1.5px solid var(--ink); box-sizing: border-box"></span>' + kindName + '</span>' +
      '</span>' +
      '<span style="display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 30px">' + foot + '</span>' +
    '</div>';
  };

  var shopMain = document.querySelector('[data-shop]');
  if (shopMain) {
    // Set in the admin (Pages, Gift Shop): the top card, the order of the sections, the tab that opens first, packs, New tags.
    var sOpt = pageOpts('shop');
    var shopItems = null, shopSigned = false, shopOrder = sOpt.firstTab === 'new' ? 'new' : 'popular';
    var shopSorts = shopMain.querySelectorAll('[data-shop-sort]'), shopHero = document.querySelector('[data-shop-hero]');
    var skinSec = shopMain.querySelector('[data-shop-kind="skin"]'), avSec = shopMain.querySelector('[data-shop-kind="avatar"]');
    if (skinSec && !skinSec.id) skinSec.id = 'templates';
    if (skinSec && avSec && sOpt.order === 'avatar,skin,pack') skinSec.parentNode.insertBefore(avSec, skinSec);
    var packSec = document.getElementById('packs'); if (packSec && sOpt.packsSoon === false) packSec.hidden = true;
    if (shopHero && sOpt.hero === false) shopHero.hidden = true;
    // Opened from a share window (?back=<record code>): a band leads back to that record's share tools,
    // and a purchase goes straight back there too.
    var shopBack = (new URLSearchParams(location.search).get('back') || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40), shopBackTo = '';
    if (shopBack) {
      fetch('/api/records/code/' + encodeURIComponent(shopBack), { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (res) {
        var rec = res && res.record, band = document.querySelector('[data-shop-back]');
        if (!rec || !rec.mine || !band) return;
        shopBackTo = '/r/' + encodeURIComponent(rec.code) + '#share';
        var rank = rec.rankNow || rec.rankAt, score = Number(rec.score).toLocaleString('en-US'), unit = rec.game.scoreUnit || 'points';
        var line = band.querySelector('[data-back-text]'), part = function (attr, text) { var s = document.createElement('span'); s.setAttribute(attr, ''); s.textContent = text; line.appendChild(s); };
        line.textContent = '';
        part('data-back-long', 'Your ' + rec.game.title + ' record: ' + (rank ? '#' + rank + ', ' : '') + score + ' ' + unit + '. It is saved; pick it up after you buy.');
        part('data-back-short', 'Sharing your ' + rec.game.title + ' ' + (rank ? '#' + rank + ', ' : '') + score + '. Saved.');
        band.querySelector('a').setAttribute('href', shopBackTo);
        band.hidden = false;
      }, function () {});
    }
    // A short answer shows in a bubble under the Buy button that was pressed, and goes away after a few
    // seconds, on the next click, or when the page scrolls.
    var shopTipEl = null, shopTipTimer = 0;
    var shopTipOff = function () { if (shopTipEl) { shopTipEl.remove(); shopTipEl = null; } clearTimeout(shopTipTimer); };
    var shopTip = function (btn, text) {
      shopTipOff();
      var r = btn.getBoundingClientRect(), el = document.createElement('span');
      el.className = 'g-tip'; el.setAttribute('role', 'status'); el.textContent = text;
      (btn.closest('.ttt') || document.body).appendChild(el);
      var w = el.offsetWidth, left = Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8));
      el.style.left = left + 'px'; el.style.top = (r.bottom + 10) + 'px';
      el.style.setProperty('--ax', Math.max(8, Math.round(left + w - (r.left + r.width / 2) - 7)) + 'px');
      shopTipEl = el; shopTipTimer = setTimeout(shopTipOff, 4000);
    };
    window.addEventListener('scroll', shopTipOff, { passive: true });
    window.addEventListener('resize', shopTipOff);
    var shopDraw = function () {
      if (!shopItems) return;
      ['skin', 'avatar'].forEach(function (kind) {
        var list = shopItems.filter(function (i) { return i.kind === kind; });
        // Popular: most bought first (ties keep the shop's own order). New: newest first.
        list = list.map(function (it, n) { return { it: it, n: n }; }).sort(function (a, b) {
          var d = shopOrder === 'new' ? (b.it.createdAt || 0) - (a.it.createdAt || 0) : (b.it.sold || 0) - (a.it.sold || 0);
          return d || a.n - b.n;
        }).map(function (x) { return x.it; });
        var sec = shopMain.querySelector('[data-shop-kind="' + kind + '"]');
        sec.hidden = !list.length;
        sec.querySelector('[data-shop-grid]').innerHTML = list.map(function (item) {
          var foot = item.price === 0 ? '<span class="g-free">Free for everyone</span>'
            : item.owned ? '<span class="g-price">' + gMoney(item.price) + '</span><a href="' + (kind === 'avatar' ? 'account.html' : 'my-items.html') + '" class="g-used">Owned</a>'
            : '<span class="g-price">' + gMoney(item.price) + '</span><button type="button" class="g-buy" data-buy="' + gAttr(item.id) + '">Buy</button>';
          return gItemHtml(item, foot, false, Number(sOpt.newDays) || 0);
        }).join('');
      });
      Array.prototype.forEach.call(shopSorts, function (b) { b.setAttribute('aria-selected', b.getAttribute('data-shop-sort') === shopOrder ? 'true' : 'false'); });
      // The top card: the items the admin picked (up to 3), its title, and the lowest price among them.
      if (shopHero && !shopHero.hidden) {
        var heroItems = (sOpt.heroItems || []).map(function (id) { return shopItems.filter(function (i) { return i.id === id; })[0]; }).filter(Boolean);
        var heroBox = shopHero.querySelector('.g-hero-avs');
        if (!heroItems.length) shopHero.hidden = true;
        else {
          shopHero.querySelector('h2').textContent = sOpt.heroTitle || 'New avatars';
          heroBox.innerHTML = heroItems.map(function (it) {
            var pic = it.kind === 'avatar' && avatarOk(it.slug) ? '<img src="' + avatarSrc(it.slug) + '" alt="" width="72" height="72">'
              : '<span aria-hidden="true" style="display: flex; align-items: center; justify-content: flex-end; width: 96px; height: 54px; box-sizing: border-box; padding-right: 8px; border: 2px solid var(--ink); border-radius: 8px; background: ' + (TPL_SWATCH[it.slug] || TPL_SWATCH.classic)[0] + '"><span style="width: 30px; height: 30px; border-radius: 5px; background: ' + (TPL_SWATCH[it.slug] || TPL_SWATCH.classic)[1] + '"></span></span>';
            return '<span class="g-hero-av">' + pic + '<b>' + esc(it.name) + '</b></span>';
          }).join('');
          var paidH = heroItems.filter(function (i) { return i.price > 0; });
          var priceEl = shopHero.querySelector('[data-hero-price]');
          if (paidH.length) priceEl.textContent = gMoney(Math.min.apply(null, paidH.map(function (i) { return i.price; }))); else priceEl.textContent = 'Free';
          priceEl.nextElementSibling.hidden = !paidH.length;
          var go = shopHero.querySelector('a.t-btn');
          if (go) { var av = heroItems[0].kind === 'avatar'; go.setAttribute('href', av ? '#avatars' : '#templates'); go.textContent = av ? 'See avatars' : 'See card templates'; }
          var tagline = shopHero.querySelector('h2').nextElementSibling;
          if (tagline) tagline.hidden = heroItems[0].kind !== 'avatar';
        }
      }
    };
    var shopLoad = function () {
      return fetch('/api/shop', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (res) {
        if (!res) return;
        shopItems = res.items; shopSigned = !!res.signedIn; shopDraw();
      }).catch(function () {});
    };
    Array.prototype.forEach.call(shopSorts, function (b) {
      b.addEventListener('click', function () { shopOrder = b.getAttribute('data-shop-sort'); shopDraw(); });
    });
    document.addEventListener('click', function (e) {
      var bt = e.target.closest('[data-buy]');
      if (!bt || bt.disabled) { shopTipOff(); return; }
      if (!shopSigned) {
        var opener = document.querySelector('[data-auth-open="login"]'); if (opener) opener.click();
        shopTip(bt, 'Log in to buy. Your items stay on your account.');
        return;
      }
      bt.disabled = true;
      window.tttApi('POST', '/api/shop/orders', { itemId: bt.getAttribute('data-buy') }).then(function () {
        shopTipOff();
        if (shopBackTo) { location.href = shopBackTo; return; }
        shopLoad();
      }, function (err) { bt.disabled = false; shopTip(bt, err.message); });
    });
    var shopWas = null;
    document.addEventListener('tagthetop:account', function (e) {
      var who = e.detail ? e.detail.initials : '';
      if (who === shopWas) return;
      shopWas = who; gIni = who || 'YOU';
      if (who) shopTipOff();
      shopLoad();
    });
    shopLoad();
  }

  var miBox = document.querySelector('[data-myitems]');
  if (miBox) {
    var miStatus = miBox.querySelector('[data-mi-status]');
    var miSay = function (text) { miStatus.textContent = text; miStatus.hidden = !text; };
    var miDraw = function (res) {
      var using = res.using || {};
      var byId = {}; res.items.forEach(function (i) { byId[i.id] = i; });
      ['skin'].forEach(function (kind) {
        var list = res.items.filter(function (i) { return i.kind === kind; });
        miBox.querySelector('[data-mi-grid="' + kind + '"]').innerHTML = list.map(function (item) {
          var used = using[kind] === item.id;
          var foot = used
            ? '<span class="g-used">In use</span>'
            : '<span style="font-size: 13px; color: var(--muted)">Owned</span><button type="button" class="g-buy" data-mi-use="' + gAttr(item.id) + '" data-mi-kind="' + kind + '" style="background: var(--paper)">Use</button>';
          return gItemHtml(item, foot, used);
        }).join('');
        var none = miBox.querySelector('[data-mi-none="' + kind + '"]'); none.hidden = list.length > 0 || !none.textContent;
        var n = document.querySelector('[data-mi-n' + kind + ']'); if (n) n.textContent = list.length;
      });
      var skin = byId[using.skin] || { slug: 'classic', name: 'Classic' };
      var now = document.querySelector('[data-mi-now]'); if (now) now.textContent = skin.name + ' template';
      var card = document.querySelector('[data-mi-card]');
      if (card) {
        card.innerHTML = '<span class="g-prev" role="img" aria-label="Your rank card with the ' + gAttr(skin.name) + ' template" style="overflow: visible">' +
          '<span class="g-card" data-skin="' + gAttr(skin.slug) + '" style="padding: 18px 0 18px 20px; border-radius: 10px"><span class="g-left"><span class="g-brand" style="font-size: 11px; line-height: 14px">tagthetop.com</span><span class="g-game" style="font-size: 14px; line-height: 17px">2048 champion</span><span><span class="g-ini" style="font-size: 44px; line-height: 44px">' + esc(gIni) + '</span><br><span class="g-score" style="font-size: 16px; line-height: 19px">215,800</span></span></span>' +
          '<span class="g-msg" style="position: relative; font-size: 20px; line-height: 23px">Beat this<br>if you can</span></span></span>';
      }
      var buys = res.purchases || [];
      miBox.querySelector('[data-mi-buys]').hidden = !buys.length; miBox.querySelector('[data-mi-nobuys]').hidden = buys.length > 0;
      miBox.querySelector('[data-mi-total]').textContent = buys.length ? buys.length + (buys.length === 1 ? ' purchase, ' : ' purchases, ') + gMoney(buys.reduce(function (t, b) { return t + b.price; }, 0)) + ' in total' : '';
      miBox.querySelector('[data-mi-buyrows]').innerHTML = buys.map(function (b, i) {
        var day = new Date(b.paidAt * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        return '<div style="display: grid; grid-template-columns: 120px minmax(0, 1fr) 70px; align-items: center; gap: 12px; min-height: 44px; padding: 0 18px;' + (i === buys.length - 1 ? '' : ' border-bottom: 1px solid var(--line);') + ' font-size: 13px"><span style="color: var(--muted)">' + esc(day) + '</span><span style="font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">' + esc(b.name) + '</span><span style="text-align: right; font-weight: 700; font-variant-numeric: tabular-nums">' + gMoney(b.price) + '</span></div>';
      }).join('');
    };
    var miLoad = function () {
      return window.tttApi('GET', '/api/me/items').then(function (res) { miSay(''); miDraw(res); }, function (err) { miSay(err.message); });
    };
    miBox.addEventListener('click', function (e) {
      var use = e.target.closest('[data-mi-use]');
      if (!use) return;
      var change = {};
      change[use.getAttribute('data-mi-kind')] = use.getAttribute('data-mi-use');
      use.disabled = true;
      window.tttApi('PUT', '/api/me/items', change).then(miLoad, function (err) { use.disabled = false; miSay(err.message); });
    });
    var miWas = null;
    document.addEventListener('tagthetop:account', function (e) {
      var who = e.detail ? e.detail.initials : '';
      if (who === miWas) return;
      miWas = who;
      if (who) { gIni = who; miLoad(); }
    });
  }

  // ---------- Where the visitor is and which language to use.
  // country: from the server (two letters, or null). lang: the saved choice, else the first language
  // the browser asks for that the site has. Only English exists so far; a new language is a new
  // entry in TTT_LANGS and TTT_TEXT, and every string that goes through tttText() follows it.
  var TTT_LANGS = ['en'];
  var TTT_TEXT = { en: {} };
  // Country flags. A record carries the country it was registered from; the server sends null when
  // the member hides it or it is unknown, and the question-mark flag is shown then.
  function flagCode(cc) { return /^[A-Z]{2}$/.test(cc || '') ? cc.toLowerCase() : 'zz'; }
  function countryName(cc) { try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(cc) || cc; } catch (e) { return cc; } }
  function flagEl(cc, cls) {
    var code = flagCode(cc), im = document.createElement('img');
    im.className = 't-nat' + (cls ? ' ' + cls : '');
    im.alt = code === 'zz' ? 'Country not shown' : countryName(cc); im.title = im.alt;
    im.setAttribute('data-cc', code);
    im.onerror = function () { if (im.getAttribute('data-cc') !== 'zz') { im.setAttribute('data-cc', 'zz'); im.src = '/flags/zz.svg'; } };
    im.src = '/flags/' + code + '.svg';
    return im;
  }
  // Fills a name cell: the flag, then the initials.
  function putName(el, initials, cc, cls) {
    if (!el) return;
    el.textContent = '';
    if (!initials) return;
    el.style.whiteSpace = 'nowrap';
    el.appendChild(flagEl(cc, cls)); el.appendChild(document.createTextNode(initials));
  }
  window.tttFlag = { el: flagEl, put: putName, name: countryName };

  var tttLocale = { country: null, lang: 'en', languages: [], ready: null };
  var localePick = function (wanted) {
    for (var i = 0; i < wanted.length; i++) {
      var w = String(wanted[i] || '').toLowerCase();
      if (TTT_LANGS.indexOf(w) !== -1) return w;
      if (TTT_LANGS.indexOf(w.split('-')[0]) !== -1) return w.split('-')[0];
    }
    return 'en';
  };
  var localeApply = function () {
    var saved = null; try { saved = localStorage.getItem('ttt-lang'); } catch (e) {}
    tttLocale.lang = localePick((saved ? [saved] : []).concat(tttLocale.languages, navigator.languages || [navigator.language]));
    document.documentElement.setAttribute('lang', tttLocale.lang);
    document.documentElement.setAttribute('data-country', tttLocale.country || '');
  };
  var tttText = function (key, fallback) { var t = TTT_TEXT[tttLocale.lang] || {}; return key in t ? t[key] : (key in TTT_TEXT.en ? TTT_TEXT.en[key] : fallback); };
  try { var seenPlace = JSON.parse(sessionStorage.getItem('ttt-visitor') || 'null'); if (seenPlace) { tttLocale.country = seenPlace.country; tttLocale.languages = seenPlace.languages || []; } } catch (e) {}
  localeApply();
  tttLocale.ready = fetch('/api/visitor', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (v) {
    if (!v) return;
    tttLocale.country = v.country; tttLocale.languages = v.languages || [];
    try { sessionStorage.setItem('ttt-visitor', JSON.stringify(v)); } catch (e) {}
    localeApply();
  }).catch(function () {});
  tttLocale.setLang = function (lang) { try { localStorage.setItem('ttt-lang', lang); } catch (e) {} localeApply(); };
  window.tttLocale = tttLocale; window.tttText = tttText;

  // ---------- Rank card picture and sharing. The card is drawn here, in the browser, from the record
  // and the member's skin and avatar; the record's owner sends the link-sized one to the server so
  // link previews can show it.
  var CARD_SIZE = { link: [1200, 630], square: [1080, 1080], story: [1080, 1920] };
  var CARD_SKIN = {
    classic: { bg: '#ffd23f', ink: '#17142b', brand: 'rgba(23,20,43,0.75)', ini: '#17142b', box: '#ff3d8b', boxInk: '#17142b' },
    neon: { bg: '#17142b', ink: '#ffffff', brand: '#2ee6d6', ini: '#ff3d8b', iniGlow: 'rgba(255,61,139,0.8)', boxLine: '#2ee6d6', boxInk: '#2ee6d6', boxGlow: 'rgba(46,230,214,0.6)' },
    gold: { grad: ['#fff6cf', '#ffd23f', '#d99a00'], ink: '#17142b', brand: 'rgba(23,20,43,0.75)', ini: '#17142b', box: '#17142b', boxInk: '#ffd23f', frame: true },
    sweet: { bg: '#ffe1ee', ink: '#17142b', brand: '#c2185b', ini: '#c2185b', box: '#ffffff', boxLine: '#ff3d8b', boxInk: '#c2185b' },
    pixel: { bg: '#b6f23a', ink: '#17142b', brand: 'rgba(23,20,43,0.75)', ini: '#17142b', box: '#17142b', boxInk: '#b6f23a', mono: true },
    comic: { bg: '#ffffff', dots: '#d9d5ea', ink: '#17142b', brand: 'rgba(23,20,43,0.75)', ini: '#7b5cff', box: '#ffd23f', boxLine: '#17142b', boxInk: '#17142b' }
  };
  // The small template swatches in the share window: the card's ground and its message box.
  var TPL_SWATCH = {
    classic: ['#ffd23f', '#ff3d8b'], neon: ['#17142b', '#2ee6d6'], gold: ['linear-gradient(135deg,#fff6cf,#ffd23f 42%,#d99a00)', '#17142b'],
    sweet: ['#ffe1ee', '#ffffff;box-shadow:inset 0 0 0 2px #ff3d8b'], pixel: ['#b6f23a', '#17142b'],
    comic: ['#ffffff radial-gradient(#d9d5ea 22%,transparent 24%) 0 0/8px 8px', '#ffd23f']
  };
  var TPL_CHECK = '<span class="t-sh-check" aria-hidden="true"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#17142b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg></span>';
  var CARD_UI = "'Pretendard Variable', Pretendard, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
  var CARD_FAT = "'Bagel Fat One', " + CARD_UI, CARD_MONO = "ui-monospace, 'Courier New', monospace";
  var cardRankLine = function (rec) {
    var rank = rec.rankNow || rec.rankAt;
    return rank === 1 ? rec.game.title + ' champion' : rank ? '#' + rank + ' in ' + rec.game.title : rec.game.title;
  };
  var cardFonts0 = function (rec) {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var words = rec.initials + ' ' + (rec.message || '') + ' ' + rec.game.title + ' Beat this if you can 0123456789';
    return Promise.all([document.fonts.load("100px 'Bagel Fat One'", words), document.fonts.load("800 40px 'Pretendard Variable'", words)]).then(function () {}, function () {});
  };
  // Breaks text into lines no wider than max. Words too long for a line (and text without spaces) break by letter.
  var cardWrap = function (ctx, text, max) {
    var lines = [], line = '';
    String(text).split(/\s+/).forEach(function (word) {
      var tryLine = line ? line + ' ' + word : word;
      if (ctx.measureText(tryLine).width <= max) { line = tryLine; return; }
      if (line) { lines.push(line); line = ''; }
      Array.from(word).forEach(function (ch) {
        if (ctx.measureText(line + ch).width > max && line) { lines.push(line); line = ch; } else line += ch;
      });
    });
    if (line) lines.push(line);
    return lines;
  };
  var cardRound = function (ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  };
  // The member's avatar for the card. The SVG is given a size and loaded as a data address, so every browser
  // can draw it on a canvas; one that would stop the canvas being saved is left off.
  var avatarPics = {};
  var loadAvatar = function (slug) {
    if (!avatarOk(slug)) return Promise.resolve(null);
    if (avatarPics[slug] !== undefined) return Promise.resolve(avatarPics[slug]);
    return fetch(avatarSrc(slug)).then(function (r) { return r.ok ? r.text() : Promise.reject(); }).then(function (text) {
      return new Promise(function (res) {
        var im = new Image();
        im.onload = function () {
          try { var t = document.createElement('canvas'); t.width = t.height = 4; t.getContext('2d').drawImage(im, 0, 0, 4, 4); t.toDataURL(); avatarPics[slug] = im; } catch (e) { avatarPics[slug] = null; }
          res(avatarPics[slug]);
        };
        im.onerror = function () { avatarPics[slug] = null; res(null); };
        im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text.replace('<svg ', '<svg width="480" height="480" '));
      });
    }).catch(function () { avatarPics[slug] = null; return null; });
  };
  var cardAvatar = function (rec) { return rec.look && avatarOk(rec.look.avatar) ? rec.look.avatar : ''; };
  var cardFonts = function (rec) { return Promise.all([cardFonts0(rec), loadAvatar(cardAvatar(rec))]).then(function () {}); };
  var cardFit = function (ctx, text, font, size, max) {
    do { ctx.font = font.replace('SIZE', size + 'px'); if (ctx.measureText(text).width <= max) break; size -= 2; } while (size > 12);
    return size;
  };
  var drawCard = function (rec, format) {
    var size = CARD_SIZE[format] || CARD_SIZE.link, W = size[0], H = size[1], wide = W / H > 1.3, sq = !wide && H / W < 1.4;
    var skin = CARD_SKIN[rec.look && rec.look.skin] || CARD_SKIN.classic;
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var ctx = c.getContext('2d');
    // background
    if (skin.grad) { var g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, skin.grad[0]); g.addColorStop(0.42, skin.grad[1]); g.addColorStop(1, skin.grad[2]); ctx.fillStyle = g; } else ctx.fillStyle = skin.bg;
    ctx.fillRect(0, 0, W, H);
    if (skin.dots) { ctx.fillStyle = skin.dots; for (var dy = 14; dy < H; dy += 28) for (var dx = 14; dx < W; dx += 28) { ctx.beginPath(); ctx.arc(dx, dy, 4.5, 0, 6.3); ctx.fill(); } }
    if (skin.frame) { ctx.strokeStyle = '#17142b'; ctx.lineWidth = 5; ctx.strokeRect(22, 22, W - 44, H - 44); }
    var pad = wide ? 70 : 84;
    // message box: on the right for the wide card, across the bottom for the tall ones
    var box = wide ? { x: Math.round(W * 0.56), y: pad, w: W - Math.round(W * 0.56), h: H - pad * 2 } : { x: pad, y: Math.round(H * 0.62), w: W - pad, h: Math.round(H * 0.38) - pad };
    var textW = (wide ? box.x - pad : W - pad * 2) - 30;
    // words on the left
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.fillStyle = skin.brand; ctx.font = '700 ' + (wide ? 28 : 34) + 'px ' + CARD_UI;
    ctx.fillText('tagthetop.com', pad, pad + (wide ? 22 : 28));
    var top = wide ? H * 0.40 : sq ? H * 0.17 : H * 0.20, line = cardRankLine(rec);
    ctx.fillStyle = skin.ink;
    cardFit(ctx, line, '800 SIZE ' + CARD_UI, wide ? 44 : 60, textW);
    ctx.fillText(line, pad, top);
    var iniSize = wide ? 170 : Math.round(W * (sq ? 0.22 : 0.26));
    var iniFont = (skin.mono ? '800 SIZE ' + CARD_MONO : 'SIZE ' + CARD_FAT);
    iniSize = cardFit(ctx, rec.initials, iniFont, iniSize, textW);
    // The rank card shows no flag (2026-12-14). With an avatar it goes before the initials; both must fit the same width.
    var avPic = avatarPics[cardAvatar(rec)] || null, avS = 0, avGap = 0;
    if (avPic) {
      var avFit = function () { avS = Math.round(iniSize * 0.9); avGap = Math.round(iniSize * 0.16); return ctx.measureText(rec.initials).width + avS + avGap; };
      while (iniSize > 40 && avFit() > textW) { iniSize -= 4; ctx.font = iniFont.replace('SIZE', iniSize + 'px'); }
      avFit();
    }
    var iniY = wide ? H * (avPic ? 0.715 : 0.745) : top + iniSize * 1.12;
    if (skin.iniGlow) { ctx.shadowColor = skin.iniGlow; ctx.shadowBlur = 44; }
    ctx.fillStyle = skin.ini; ctx.fillText(rec.initials, pad - 4 + (avPic ? avS + avGap + 4 : 0), iniY);
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    if (avPic) {
      var ay = Math.round(iniY - iniSize * 0.36 - avS / 2);
      ctx.drawImage(avPic, pad, ay, avS, avS);
    }
    ctx.fillStyle = skin.ink;
    var scoreText = Number(rec.score).toLocaleString('en-US') + (rec.game.scoreUnit ? ' ' + rec.game.scoreUnit : '');
    cardFit(ctx, scoreText, '800 SIZE ' + CARD_UI, wide ? 58 : sq ? 70 : 84, textW);
    ctx.fillText(scoreText, pad, wide ? H - pad : iniY + (sq ? 92 : 110) + (avPic ? Math.round(avS * 0.2) : 0));
    // the box
    var radius = skin.mono ? 0 : 46;
    if (skin.boxGlow) { ctx.shadowColor = skin.boxGlow; ctx.shadowBlur = 60; }
    cardRound(ctx, box.x, box.y, box.w + 10, box.h, radius);
    if (skin.box) { ctx.fillStyle = skin.box; ctx.fill(); }
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    if (skin.boxLine) { ctx.strokeStyle = skin.boxLine; ctx.lineWidth = skin.box === '#ffd23f' ? 10 : 8; ctx.stroke(); }
    // the message
    var msg = rec.message || 'Beat this if you can', msgFont = skin.mono ? '800 SIZE ' + CARD_MONO : 'SIZE ' + CARD_FAT;
    var msgSize = wide ? 76 : 96, lines;
    for (;;) {
      ctx.font = msgFont.replace('SIZE', msgSize + 'px');
      lines = cardWrap(ctx, msg, box.w - 90);
      if ((lines.length <= 4 && lines.length * msgSize * 1.16 <= box.h - 70) || msgSize <= 26) break;
      msgSize -= 4;
    }
    ctx.textAlign = 'center'; ctx.fillStyle = skin.boxInk;
    if (skin.boxGlow) { ctx.shadowColor = skin.boxGlow; ctx.shadowBlur = 30; }
    var lh = msgSize * 1.16, y0 = box.y + box.h / 2 - (lines.length * lh) / 2 + msgSize * 0.88;
    lines.forEach(function (ln, i) { ctx.fillText(ln, box.x + box.w / 2, y0 + i * lh); });
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    return c;
  };
  window.tttCard = { draw: drawCard, fonts: cardFonts };

  var recLink = function (rec) { return location.origin + '/r/' + rec.code; };
  var recText = function (rec) {
    var rank = rec.rankNow || rec.rankAt, score = Number(rec.score).toLocaleString('en-US') + (rec.game.scoreUnit ? ' ' + rec.game.scoreUnit : '');
    return (rank === 1 ? '👑 #1 in ' + rec.game.title : rank ? '#' + rank + ' in ' + rec.game.title : rec.game.title) + ', ' + score + '. Beat this if you can.';
  };
  // The record's owner keeps the link picture on the server up to date (skin, avatar, initials or rank changed).
  var cardKeep = function (rec) {
    if (!rec || !rec.mine || rec.status !== 'public' || rec.cardLook === rec.lookKey || !window.tttApi) return Promise.resolve(false);
    return cardFonts(rec).then(function () {
      var data = drawCard(rec, 'link').toDataURL('image/jpeg', 0.86);
      return window.tttApi('PUT', '/api/records/' + encodeURIComponent(rec.id) + '/card', { dataUrl: data, look: rec.lookKey });
    }).then(function () { rec.cardLook = rec.lookKey; rec.hasCard = true; return true; }, function () { return false; });
  };
  var SHARE_FORMAT = { x: 'link', facebook: 'link', line: 'link', instagram: 'square', tiktok: 'story' };
  var SHARE_NAME = { x: 'X', facebook: 'Facebook', line: 'LINE', instagram: 'Instagram', tiktok: 'TikTok' };
  // Which place comes first depends on where the visitor is. Everything is always offered.
  var SHARE_ORDER = {
    base: ['x', 'facebook', 'line', 'instagram', 'tiktok'],
    line: ['line', 'x', 'facebook', 'instagram', 'tiktok']
  };
  var SHARE_BY_COUNTRY = { JP: 'line', TW: 'line', TH: 'line' };
  var shareOrder = function (country) { return SHARE_ORDER[SHARE_BY_COUNTRY[country] || 'base']; };
  // Wires one set of share controls (the game popup and the record page use the same ones).
  var shareTools = function (box, rec) {
    var pick = box.querySelector('[data-sh-pick]'), img = box.querySelector('[data-sh-img]'), note = box.querySelector('[data-sh-note]');
    var say = function (t) { if (note) note.textContent = t; };
    box.__rec = rec;
    // Fill the list of places once, in the order that suits the visitor's country.
    if (!box.__listed) {
      box.__listed = true;
      var fill = function (country) {
        var had = pick.value, order = shareOrder(country);
        pick.textContent = '';
        order.forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = SHARE_NAME[k]; pick.appendChild(o); });
        pick.value = box.__picked && order.indexOf(had) !== -1 ? had : order[0];
        pick.dispatchEvent(new Event('change'));
      };
      fill(tttLocale.country);
      tttLocale.ready.then(function () { fill(tttLocale.country); });
    }
    var canvasNow = function () { return drawCard(box.__rec, SHARE_FORMAT[pick.value] || 'link'); };
    var paint = function () {
      var r = box.__rec;
      cardFonts(r).then(function () { if (img) img.src = canvasNow().toDataURL('image/jpeg', 0.9); });
      var set = function (k, v) { var el = box.querySelector('[data-sh-row="' + k + '"]'); if (el) el.textContent = v; return el; };
      set('game', cardRankLine(r)); set('who', r.initials + ', ' + Number(r.score).toLocaleString('en-US')); set('msg', r.message || 'Beat this if you can');
      var a = set('link', recLink(r).replace(/^https?:\/\//, '')); if (a) a.setAttribute('href', recLink(r));
      say('');
      tplShow();
    };
    // The record's owner picks the card template here, from the templates they own. More are bought in the Gift Shop.
    var tplBox = box.querySelector('[data-sh-tpls]'), tplList = box.querySelector('[data-sh-tpl-list]'), shopLink = box.querySelector('[data-sh-shop]');
    var tplShow = function () {
      var r = box.__rec, mine = !!(r.mine && window.tttApi), pickTpl = mine && pageOpts('record').tpls !== false;
      if (shopLink) { shopLink.hidden = !mine; shopLink.setAttribute('href', 'gift-shop.html?back=' + encodeURIComponent(r.code)); }
      if (!tplBox) return;
      if (!pickTpl) { tplBox.hidden = true; return; }
      if (box.__tpls) { tplDraw(); return; }
      if (box.__tplAsk) return;
      box.__tplAsk = window.tttApi('GET', '/api/me/items').then(function (res) {
        box.__tpls = res.items.filter(function (i) { return i.kind === 'skin'; });
        box.__tplUse = res.using && res.using.skin;
        var at = box.__tpls.map(function (i) { return i.id; }).indexOf(box.__tplUse);
        box.__tplFirst = at < 3 ? 0 : Math.min(at - 2, Math.max(0, box.__tpls.length - 3));
        tplDraw();
      }, function () { box.__tplAsk = null; tplBox.hidden = true; });
    };
    var tplDraw = function () {
      var list = box.__tpls || [], first = box.__tplFirst || 0;
      tplBox.hidden = !list.length;
      tplList.innerHTML = list.slice(first, first + 3).map(function (i) {
        var sw = TPL_SWATCH[i.slug] || [(CARD_SKIN[i.slug] || CARD_SKIN.classic).bg || '#ffffff', (CARD_SKIN[i.slug] || CARD_SKIN.classic).box || '#17142b'], on = i.id === box.__tplUse;
        return '<button type="button" role="radio" class="t-sh-tpl" data-sh-tpl="' + gAttr(i.id) + '" aria-checked="' + on + '">' +
          '<span class="t-sh-sw" style="background: ' + sw[0] + '"><span class="t-sh-sq" style="background: ' + sw[1] + '"></span>' + (on ? TPL_CHECK : '') + '</span>' + esc(i.name) + '</button>';
      }).join('');
      tplBox.querySelector('[data-sh-step="-1"]').disabled = first <= 0;
      tplBox.querySelector('[data-sh-step="1"]').disabled = first + 3 >= list.length;
    };
    paint();
    if (box.__wired) return;
    box.__wired = true;
    tplBox && tplBox.addEventListener('click', function (e) {
      var step = e.target.closest('[data-sh-step]');
      if (step && !step.disabled) { box.__tplFirst = Math.max(0, Math.min((box.__tplFirst || 0) + Number(step.getAttribute('data-sh-step')), (box.__tpls || []).length - 3)); tplDraw(); return; }
      var b = e.target.closest('[data-sh-tpl]');
      if (!b || b.getAttribute('aria-checked') === 'true') return;
      var id = b.getAttribute('data-sh-tpl'), r = box.__rec;
      tplList.querySelectorAll('[data-sh-tpl]').forEach(function (x) { x.disabled = true; });
      // Put it on the card, then fetch the record again: its look and the link picture follow the new template.
      window.tttApi('PUT', '/api/me/items', { skin: id }).then(function () {
        box.__tplUse = id;
        return window.tttApi('GET', '/api/records/code/' + encodeURIComponent(r.code));
      }).then(function (res) {
        Object.assign(r, res.record);
        paint(); cardKeep(r);
      }, function (err) { tplDraw(); say(err.message); });
    });
    var copy = function (text, done) {
      var ok = function () { say(done); }, no = function () { say('Could not copy. Select the link below and copy it.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, no); else no();
    };
    var save = function () {
      var r = box.__rec, fmtName = SHARE_FORMAT[pick.value] || 'link';
      canvasNow().toBlob(function (blob) {
        if (!blob) return;
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'tagthetop-' + r.code + '-' + fmtName + '.png';
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      }, 'image/png');
    };
    pick.addEventListener('change', paint);
    pick.addEventListener('input', function () { box.__picked = true; });
    box.querySelector('[data-sh-save]').addEventListener('click', function () { save(); say('Saved the picture.'); });
    box.querySelector('[data-sh-link]').addEventListener('click', function () { copy(recLink(box.__rec), 'Link copied.'); });
    box.querySelector('[data-sh-go]').addEventListener('click', function () {
      var r = box.__rec, link = recLink(r), to = pick.value;
      if (to === 'x') window.open('https://twitter.com/intent/tweet?text=' + encodeURIComponent(recText(r)) + '&url=' + encodeURIComponent(link), '_blank', 'noopener');
      else if (to === 'facebook') window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(link), '_blank', 'noopener');
      else if (to === 'line') window.open('https://social-plugins.line.me/lineit/share?url=' + encodeURIComponent(link) + '&text=' + encodeURIComponent(recText(r)), '_blank', 'noopener');
      else {
        // No way to post to these from a web page: hand over the picture and the link.
        save();
        copy(recText(r) + ' ' + link, 'Saved the picture and copied the text. Open ' + (to === 'tiktok' ? 'TikTok' : 'Instagram') + ' and post them.');
      }
    });
  };
  window.tttShare = { tools: shareTools, keep: cardKeep, link: recLink, text: recText };

  // The record page: /r/<code>
  var recPage = document.querySelector('[data-record-page]');
  if (recPage) {
    var recData = null; try { recData = JSON.parse(document.getElementById('record-data').textContent); } catch (e) {}
    var recShow = function (rec) {
      recPage.querySelector('[data-rec-missing]').hidden = !!rec;
      recPage.querySelector('[data-rec-main]').hidden = !rec;
      if (!rec) return;
      var rank = rec.rankNow || rec.rankAt, put = function (k, v) { recPage.querySelectorAll('[data-rec="' + k + '"]').forEach(function (el) { el.textContent = v; }); };
      put('head', rec.status !== 'public' ? rec.initials + ' in ' + rec.game.title : rec.rankNow === 1 ? rec.initials + ' holds #1 in ' + rec.game.title : rank ? rec.initials + ' is #' + rank + ' in ' + rec.game.title : rec.initials + ' in ' + rec.game.title);
      var av = rec.look && avatarOk(rec.look.avatar) ? rec.look.avatar : '';
      recPage.querySelectorAll('[data-rec="head"]').forEach(function (el) {
        if (!av) { el.insertBefore(flagEl(rec.country, 't-nat-head'), el.firstChild); return; }
        // with an avatar, the flag becomes a badge on its corner, as on the rank card
        var box = document.createElement('span'), im = document.createElement('img');
        box.className = 't-avhead'; im.src = avatarSrc(av); im.alt = (AVATAR_NAMES[av] || 'Avatar') + ' avatar';
        box.appendChild(im); box.appendChild(flagEl(rec.country)); el.insertBefore(box, el.firstChild);
      });
      put('score', Number(rec.score).toLocaleString('en-US')); put('unit', rec.game.scoreUnit || 'points');
      var msg = recPage.querySelector('[data-rec="msg"]'); msg.textContent = rec.message || ''; msg.hidden = !rec.message;
      var day = new Date(rec.at * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      var facts = 'Registered on ' + day + '.';
      if (rec.status !== 'public') facts += ' This score is being checked before it goes on the board.';
      else if (rec.rankAt && rec.rankNow && rec.rankAt !== rec.rankNow) facts += ' It was #' + rec.rankAt + ' when it was set and is #' + rec.rankNow + ' now.';
      else if (rec.rankAt && !rec.rankNow) facts += ' It was #' + rec.rankAt + ' when it was set. ' + rec.initials + ' has a better score on the board now.';
      put('facts', facts);
      var play = 'game.html?g=' + encodeURIComponent(rec.game.slug) + '&from=' + encodeURIComponent(rec.code);
      // What visitors and the owner see: set in the admin (Pages, Record page).
      var rOpt = pageOpts('record');
      recPage.querySelectorAll('[data-rec-play]').forEach(function (a) { a.setAttribute('href', play); a.hidden = !rec.game.open; a.textContent = rec.mine ? 'Play again' : rOpt.main === 'play' ? 'Play this game' : 'Beat this'; });
      recPage.querySelectorAll('[data-rec-board]').forEach(function (a) { a.setAttribute('href', 'game.html?g=' + encodeURIComponent(rec.game.slug)); a.hidden = rOpt.ranking === false; });
      recPage.querySelectorAll('[data-rec="facts"]').forEach(function (el) { el.hidden = rOpt.history === false; });
      var views = recPage.querySelector('[data-rec-views]');
      if (views) { views.hidden = !(rec.mine && rec.views !== undefined) || rOpt.views === false; views.textContent = rec.mine ? 'Your link was opened ' + rec.views + (rec.views === 1 ? ' time.' : ' times.') : ''; }
      var tools = recPage.querySelector('[data-rec-tools]');
      tools.hidden = rec.status !== 'public';
      if (rec.status === 'public') shareTools(tools, rec);
      // back from the Gift Shop: straight to the share tools
      if (rec.status === 'public' && location.hash === '#share' && !recPage.__toShare) { recPage.__toShare = true; tools.scrollIntoView({ block: 'center' }); }
      cardKeep(rec);
    };
    recShow(recData);
    // Once the account is known, ask again: the owner gets the skin note and keeps the picture fresh.
    var recWho = null;
    document.addEventListener('tagthetop:account', function (e) {
      var who = e.detail ? e.detail.initials : '';
      if (!recData || who === recWho) return;
      recWho = who;
      if (!who) return;
      window.tttApi('GET', '/api/records/code/' + encodeURIComponent(recData.code)).then(function (res) { recData = res.record; recShow(recData); }, function () {});
    });
  }
})();

// ---- Contact page: the form sends to /api/contact; admins read it under Messages ----
(function () {
  var form = document.querySelector('form[data-contact]');
  if (!form) return;
  var done = document.querySelector('[data-contact-done]'), err = form.querySelector('.t-err'), send = form.querySelector('[data-contact-send]');
  var count = form.querySelector('[data-contact-count]'), text = form.elements.message;
  var sync = function () { count.textContent = Array.from(text.value).length + '/2000'; };
  text.addEventListener('input', sync); sync();
  // ?topic=game picks the topic; a member's email is filled in for them.
  var want = new URLSearchParams(location.search).get('topic');
  if (want && form.elements.topic.querySelector('option[value="' + want.replace(/[^a-z]/g, '') + '"]')) form.elements.topic.value = want;
  if (window.tttApi) window.tttApi('GET', '/api/me').then(function (res) { if (res.member && res.member.email && !form.elements.email.value) form.elements.email.value = res.member.email; }, function () {});
  var from = '';
  try { var r = new URL(document.referrer); if (r.origin === location.origin && r.pathname !== location.pathname) from = (r.pathname + r.search).slice(0, 200); } catch (e) {}
  var mark = function (name) { Array.prototype.forEach.call(form.elements, function (el) { if (el.name) el.setAttribute('aria-invalid', el.name === name ? 'true' : 'false'); }); };
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements, email = f.email.value.trim(), msg = f.message.value.trim();
    err.textContent = ''; mark('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { err.textContent = 'Enter an email we can reply to.'; mark('email'); f.email.focus(); return; }
    if (!f.topic.value) { err.textContent = 'Choose a topic.'; mark('topic'); f.topic.focus(); return; }
    if (!f.subject.value.trim()) { err.textContent = 'Enter a subject.'; mark('subject'); f.subject.focus(); return; }
    if (Array.from(msg).length < 10) { err.textContent = 'Write a little more so we can help.'; mark('message'); f.message.focus(); return; }
    send.disabled = true; send.textContent = 'Sending…';
    fetch('/api/contact', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ topic: f.topic.value, subject: f.subject.value.trim(), email: email, message: msg, page: from || undefined, website: f.website.value }) })
      .then(function (res) { return res.json().then(function (b) { if (!res.ok) throw (b && b.error) || {}; return b; }); })
      .then(function () {
        done.querySelector('[data-contact-to]').textContent = email;
        form.hidden = true; done.hidden = false;
        var h = done.querySelector('h2'); h.setAttribute('tabindex', '-1'); h.focus();
      }, function (e2) {
        err.textContent = (e2 && !(e2 instanceof Error) && e2.message) || 'The message could not be sent. Check your connection and try again.';
        if (e2 && e2.field) mark(e2.field);
      })
      .then(function () { send.disabled = false; send.textContent = 'Send message'; });
  });
  done.querySelector('[data-contact-again]').addEventListener('click', function () {
    form.elements.subject.value = ''; form.elements.message.value = ''; sync(); form.hidden = false; done.hidden = true; form.elements.topic.focus();
  });
})();

// ---- Phone layout (only when <html class="m">): header buttons, the menu, the ad slot ----
(function () {
  if (!document.documentElement.classList.contains('m')) return;
  var head = document.querySelector('.ttt > header'), bar = head && head.firstElementChild;
  if (bar) {
    var icon = function (d) { return '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#17142b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
    var MENU = icon('<path d="M4 7h16M4 12h16M4 17h16"/>'), CLOSE = icon('<path d="M6 6l12 12M18 6L6 18"/>');
    var menuBtn = document.createElement('button'); menuBtn.type = 'button'; menuBtn.className = 'm-ico'; menuBtn.setAttribute('data-m-menu', ''); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.setAttribute('aria-label', 'Menu'); menuBtn.innerHTML = MENU;
    bar.appendChild(menuBtn);
    // One dropdown under the menu button: the site links, then Log in and Sign up, or the member's name and account links.
    var drop = document.createElement('div'); drop.className = 'm-drop';
    ['.t-nav', '.t-guest', '.t-user'].forEach(function (q) { var el = bar.querySelector(q); if (el) drop.appendChild(el); });
    bar.appendChild(drop);
    var acct = drop.querySelector('.t-menu');
    drop.addEventListener('click', function (e) { if (!e.target.closest('a, button')) e.stopPropagation(); });
    var setMenu = function (open) {
      head.classList.toggle('m-open', open);
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false'); menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Menu'); menuBtn.innerHTML = open ? CLOSE : MENU;
      if (acct) acct.open = open;
    };
    menuBtn.addEventListener('click', function (e) { e.stopPropagation(); setMenu(!head.classList.contains('m-open')); });
    document.addEventListener('click', function (e) { if (head.classList.contains('m-open') && (!e.target.closest('.m-drop') || e.target.closest('a, button'))) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && head.classList.contains('m-open')) setMenu(false); });
  }
  // Home: the Live records card moves under the games, and a one-line strip under the promo shows the latest record.
  var promo = document.querySelector('.t-promo');
  var liveCard = promo && promo.querySelector('div[style*="pointer-events: auto"]');
  var homeMain = document.querySelector('main#games');
  var liveOpt2 = window.tttPageOpts ? window.tttPageOpts('live') : { on: true, phone: true }, liveOnPhone = liveOpt2.on && liveOpt2.phone;
  if (liveCard && homeMain) {
    liveCard.setAttribute('data-m-live-card', ''); liveCard.id = 'live';
    if (!liveOnPhone) liveCard.hidden = true;
    homeMain.parentNode.appendChild(liveCard);
    var strip = document.createElement('a'); strip.className = 'm-live'; strip.href = '#live'; strip.hidden = true; strip.setAttribute('aria-label', 'Live records');
    promo.parentNode.insertBefore(strip, promo.nextSibling);
    var fillStrip = function () {
      var row = liveCard.querySelector('a.t-row'), c = row && row.children;
      var has = !!(c && c.length >= 6 && c[1].textContent.trim() && !row.hidden) && liveOnPhone;
      strip.hidden = !has;
      if (!has) return;
      strip.textContent = '';
      var tag = document.createElement('span'); tag.className = 'm-live-tag'; tag.textContent = 'LIVE';
      var mid = document.createElement('span');
      mid.appendChild(c[2].cloneNode(true)); var who = c[3].cloneNode(true); who.style.cssText = 'display: inline-flex; align-items: center; gap: 6px; font-weight: 800; letter-spacing: 0.04em'; mid.appendChild(who);
      var what = document.createElement('span'); what.style.cssText = 'overflow: hidden; text-overflow: ellipsis'; what.textContent = c[1].textContent.trim() + ' · ' + c[0].textContent.trim();
      mid.appendChild(what);
      var all = document.createElement('span'); all.style.fontWeight = '700'; all.textContent = 'All ›';
      strip.appendChild(tag); strip.appendChild(mid); strip.appendChild(all);
    };
    fillStrip();
    new MutationObserver(fillStrip).observe(liveCard, { childList: true, subtree: true, characterData: true });
  }
  // Promo headlines run on one line here, so their line breaks become spaces.
  if (promo) {
    var oneLine = function () { Array.prototype.forEach.call(promo.querySelectorAll('h1 br'), function (br) { br.parentNode.replaceChild(document.createTextNode(' '), br); }); };
    oneLine(); new MutationObserver(oneLine).observe(promo, { childList: true, subtree: true });
  }
  // Hall of Fame opens with its title; the Live records band is on the home page only.
  var hofViews = document.querySelector('[data-views]');
  if (hofViews) { var hofTitle = document.createElement('h1'); hofTitle.className = 'm-title'; hofTitle.textContent = 'Hall of Fame'; var hofMain = hofViews.closest('main'); hofMain.insertBefore(hofTitle, hofMain.firstChild); }
  // Game page: the #1 goes in a band and a strip like the home page; the ranking moves under the game.
  var gBand = document.querySelector('section[aria-label$="Hall of Fame"]'), gPlay = document.getElementById('play');
  if (gBand && gPlay) {
    var gCol = gBand.firstElementChild.children[0], gRank = gBand.firstElementChild.children[1];
    var band = document.createElement('section'); band.className = 'm-gband';
    var gStrip = document.createElement('div'); gStrip.className = 'm-live';
    gBand.parentNode.insertBefore(band, gBand); gBand.parentNode.insertBefore(gStrip, gBand);
    gBand.setAttribute('data-m-hide', '');
    if (gRank) { gRank.setAttribute('data-m-rank-card', ''); gPlay.parentNode.insertBefore(gRank, gPlay.nextSibling); }
    var fillBand = function () {
      var h1 = gCol.querySelector('h1'), big = gCol.querySelectorAll('span.t-display'), line = gCol.querySelector('p');
      var ini = big[0] ? big[0].textContent.trim() : '', msg = big[1] ? big[1].textContent.trim() : '', score = big[2] ? big[2].textContent.trim() : '';
      var since = /On the throne for ([^.]+)/.exec(line ? line.textContent : '');
      band.textContent = ''; gStrip.textContent = '';
      var tag = document.createElement('span'); tag.textContent = h1 ? h1.textContent.trim() : ''; band.appendChild(tag);
      var say = document.createElement('b'); say.textContent = msg || (line ? line.textContent.trim() : ''); band.appendChild(say);
      gStrip.hidden = !ini || !score;
      if (gStrip.hidden) return;
      var chip = document.createElement('span'); chip.style.cssText = 'display: inline-flex; align-items: center; justify-content: center; min-width: 30px; height: 22px; padding: 0 6px; box-sizing: border-box; border-radius: 999px; font-weight: 800; font-size: 12px; background: #ffd23f; border: 1.5px solid var(--ink)'; chip.textContent = '#1';
      gStrip.appendChild(chip);
      var flag = big[0] && big[0].parentNode.querySelector('.t-nat'); if (flag) { var f2 = flag.cloneNode(true); f2.style.width = '20px'; f2.style.height = '15px'; f2.style.margin = '0'; gStrip.appendChild(f2); }
      var who = document.createElement('b'); who.textContent = ini; gStrip.appendChild(who);
      var pts = document.createElement('span'); pts.style.cssText = 'font-weight: 700; font-variant-numeric: tabular-nums'; pts.textContent = score; gStrip.appendChild(pts);
      if (since) { var end = document.createElement('span'); end.className = 'm-live-end'; end.textContent = 'On the throne for ' + since[1].trim(); gStrip.appendChild(end); }
    };
    fillBand(); new MutationObserver(fillBand).observe(gCol, { childList: true, subtree: true, characterData: true });
  }
  // Shorter page descriptions on a phone (data-m-text on the element).
  Array.prototype.forEach.call(document.querySelectorAll('[data-m-text]'), function (el) { el.textContent = el.getAttribute('data-m-text'); });
  // Gift Shop: the New tag sits beside the title.
  var shopHead = document.querySelector('section[aria-label="Gift Shop"] h1'), shopNew = shopHead && shopHead.previousElementSibling;
  if (shopNew && shopNew.tagName === 'SPAN') { shopNew.className = 'm-new'; shopHead.appendChild(shopNew); }
  // One ad per page, 320x100.
  var ad = document.querySelector('.ttt [data-ad-slot]');
  if (ad) {
    if (/^Ad slot/.test(ad.getAttribute('aria-label') || '')) ad.setAttribute('aria-label', 'Ad slot 320×100');
    var size = ad.querySelectorAll('span')[1]; if (size && /300/.test(size.textContent)) size.textContent = '320×100';
    // Where the content breaks, not at the very end of the page.
    var homeGrid = document.querySelector('[data-home-grid]'), shopAvatars = document.querySelector('[data-shop-kind="avatar"]');
    var recList = document.querySelector('[data-rec-list]'), boards = document.querySelector('[data-view-box="game"]'), byCountry = document.querySelector('[data-view-box="country"]');
    var miBuys = document.querySelector('[data-mi-buys]');
    if (gPlay && gPlay.parentNode) gPlay.parentNode.insertBefore(ad, gPlay.nextSibling);
    else if (homeGrid) { ad.classList.add('m-ad-in-grid'); ad.style.gridRow = '3'; homeGrid.appendChild(ad); }
    else if (shopAvatars) shopAvatars.parentNode.insertBefore(ad, shopAvatars);
    else if (miBuys && miBuys.closest('section')) miBuys.closest('section').parentNode.insertBefore(ad, miBuys.closest('section'));
    else if (recList) {
      // after the third record on the page (or after the last one when there are fewer)
      var recWatch = new MutationObserver(function () { placeRecAd(); });
      var placeRecAd = function () {
        var shown = Array.prototype.filter.call(recList.children, function (r) { return r !== ad && !r.hidden; });
        var before = shown[2] ? shown[2].nextSibling : null, want = shown[2] || shown[shown.length - 1] || null;
        if (ad.parentNode === recList && ad.previousElementSibling === want && (shown.length > 3 || !ad.nextElementSibling || ad.nextElementSibling.hidden)) return;
        recWatch.disconnect(); recList.insertBefore(ad, before === ad ? ad.nextSibling : before); recWatch.observe(recList, { childList: true, attributes: true, subtree: true, attributeFilter: ['hidden'] });
      };
      placeRecAd(); recWatch.observe(recList, { childList: true, attributes: true, subtree: true, attributeFilter: ['hidden'] });
    }
    else if (boards) {
      var placeAd = function () {
        if (byCountry && !byCountry.hidden) { ad.style.gridRow = '2'; byCountry.appendChild(ad); } else { ad.style.gridRow = '2'; boards.appendChild(ad); }
      };
      placeAd();
      var views = document.querySelector('[data-views]'); if (views) views.addEventListener('click', function () { setTimeout(placeAd, 0); });
    }
  }
})();
