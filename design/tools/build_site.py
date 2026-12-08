import re,sys,os,json,subprocess,html
SRC,OUT=sys.argv[1],sys.argv[2]
os.makedirs(OUT,exist_ok=True)
PAGES=[('Main','index.html','TagTheTop: casual games, no install needed'),('Game','game.html','Block Stack on TagTheTop'),('HallOfFame','hall-of-fame.html','Hall of Fame on TagTheTop'),('MyRecords','my-records.html','My records on TagTheTop'),('Account','account.html','Account on TagTheTop'),('AdminGames','admin.html','Games: TagTheTop admin'),('AdminGameEdit','admin-game.html','Edit game: TagTheTop admin'),('AdminRecords','admin-records.html','Records: TagTheTop admin'),('AdminMembers','admin-members.html','Members: TagTheTop admin'),('AdminHome','admin-home.html','Home page: TagTheTop admin')]
LINKS={'Main.dc.html':'index.html','Game.dc.html':'game.html','HallOfFame.dc.html':'hall-of-fame.html','Account.dc.html':'account.html','MyRecords.dc.html':'my-records.html','AdminGames.dc.html':'admin.html','AdminGameEdit.dc.html':'admin-game.html','AdminRecords.dc.html':'admin-records.html','AdminMembers.dc.html':'admin-members.html','AdminHome.dc.html':'admin-home.html','ShareFlow.dc.html':'share.html'}
def vals(js):
    open('/tmp/_rv.js','w').write('class DCLogic{constructor(p){this.props=p||{};this.state={}}setState(){}}\n'+js+'\nconst c=new Component({});console.log(JSON.stringify(c.renderVals()));')
    return json.loads(subprocess.run(['node','/tmp/_rv.js'],capture_output=True,text=True,check=True).stdout)
def look(path,scope):
    if path=='true': return True
    if path=='false': return False
    cur=scope
    for i,k in enumerate(path.split('.')):
        cur=cur[k] if i else scope[k]
    return cur
def expand(t,scope):
    out=''
    while True:
        m=re.search(r'<(sc-for|sc-if)\b([^>]*)>',t)
        if not m: break
        out+=fill(t[:m.start()],scope)
        tag=m.group(1); attrs=m.group(2); rest=t[m.end():]
        depth=1; pos=0
        for mm in re.finditer(r'<(/?)%s\b[^>]*>'%tag,rest):
            depth+=-1 if mm.group(1) else 1
            if depth==0: inner=rest[:mm.start()]; t=rest[mm.end():]; break
        else: raise SystemExit('unclosed '+tag)
        if tag=='sc-for':
            lst=look(re.search(r'list="\{\{([^}]+)\}\}"',attrs).group(1),scope); var=re.search(r'as="(\w+)"',attrs).group(1)
            for item in lst: out+=expand(inner,dict(scope,**{var:item}))
        else:
            if look(re.search(r'value="\{\{([^}]+)\}\}"',attrs).group(1),scope): out+=expand(inner,scope)
    return out+fill(t,scope)
def fill(t,scope):
    return re.sub(r'\{\{([\w.]+)\}\}',lambda m: html.escape(str(look(m.group(1),scope)),quote=True),t)
CSS=None
AUTH=''
for n in ('SignUp1','SignUp2','SignUp3','SignUp4','SignUp7','SignUp8'):
    t=open(os.path.join(SRC,n+'.dc.html'),encoding='utf-8').read()
    sec=re.search(r'<section class="t-auth-box".*?</section>',t,re.S).group(0)
    AUTH+=sec.replace('<section class="t-auth-box"','<section class="t-auth-box" hidden',1)+'\n'
AUTH='<div class="t-auth" hidden>\n'+AUTH+'</div>\n'
for name,outname,title in PAGES:
    s=open(os.path.join(SRC,name+'.dc.html'),encoding='utf-8').read()
    style=re.search(r'<helmet>\s*<style>(.*?)</style>\s*</helmet>',s,re.S).group(1)
    body=s[s.index('</helmet>')+len('</helmet>'):s.index('</x-dc>')]
    js=re.search(r'data-dc-script[^>]*>(.*?)</script>',s,re.S).group(1)
    v=vals(js)
    if CSS is None:
        CSS=re.sub(r"@import url\([^)]*\);\n",'',style).strip()
    # tabs component -> plain buttons
    def tabs(m):
        items=look(re.search(r'items="\{\{(\w+)\}\}"',m.group(0)).group(1),v)
        b=''
        for i,it in enumerate(items):
            label=it['label'] if isinstance(it,dict) else it
            count=('<span class="t-count">%s</span>'%it['count']) if isinstance(it,dict) else ''
            b+='<button type="button" role="tab" aria-selected="%s" data-genre="%s">%s%s</button>'%('true' if i==0 else 'false',html.escape(label,quote=True),html.escape(label),count)
        return '<div class="t-tabs" role="tablist"%s>%s</div>'%(' data-filter' if name=='HallOfFame' else '',b)
    body=re.sub(r'<x-import component-from-global-scope="[^"]*\.Tabs"[^>]*></x-import>',tabs,body)
    assert '<x-import' not in body,name
    if name=='HallOfFame':
        body=body.replace('<section style="border: 2px solid var(--ink); border-radius: 16px; overflow: hidden;','<section data-board data-genre="{{b.genre}}" style="border: 2px solid var(--ink); border-radius: 16px; overflow: hidden;')
        assert 'data-board' in body
    if name=='Game':
        assert body.count('<form class="t-pop-record" aria-label="Register your record"')==1
        body=body.replace('<form class="t-pop-record" aria-label="Register your record"','<form data-popup class="t-pop-record" aria-label="Register your record"')
    body=expand(body,v)
    for a,b in LINKS.items(): body=body.replace('href="%s'%a,'href="%s'%b)
    body=body.replace('min-height: 1700px','min-height: 100vh')
    # Game page: the box is left empty for the game; the record popup opens at game over
    if 'class="t-pop"' in body:
        assert body.count('<div class="t-pop" hidden style=')==1
    body=body.rstrip(); assert body.endswith('</div>'); body=body[:-6]+AUTH+'</div>\n'
    assert '{{' not in body and '.dc.html' not in body and 'sc-for' not in body,name
    if name=='ShareFlow':
        body='<div class="t-stage">\n'+body.strip()+'\n</div>'
    page='''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=1128">
<title>'''+title+'''</title>
<meta name="description" content="Play casual games in your browser, take a top rank, and leave your initials and a message.">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='5' fill='%23ff3d8b'/%3E%3Cpath fill='%2317142b' d='M4.5 8.5l3.8 3.4L12 6.2l3.7 5.7 3.8-3.4-1.5 8.7H6z'/%3E%3C/svg%3E">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bagel+Fat+One&display=swap">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="styles.css">
</head>
<body>
'''+body.strip()+'''
<script src="site.js"></script>
</body>
</html>
'''
    open(os.path.join(OUT,outname),'w',encoding='utf-8').write(page)
CSS=''':root{
  --font-ui:'Pretendard Variable',Pretendard,-apple-system,BlinkMacSystemFont,'Segoe UI','Apple SD Gothic Neo','Malgun Gothic',sans-serif;
  --font-mono:ui-monospace,'SF Mono',Consolas,'Liberation Mono',monospace;
}
html{-webkit-text-size-adjust:100%}
'''+CSS+'''
.ttt .t-tabs{display:flex;gap:4px}
.ttt .t-tabs button{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 14px;border:0;border-bottom:3px solid transparent;background:transparent;font:inherit;font-weight:600;color:var(--muted);cursor:pointer;white-space:nowrap}
.ttt .t-tabs button:hover{color:var(--ink)}
.ttt .t-tabs button[aria-selected="true"]{color:var(--ink);border-bottom-color:var(--pink)}
.ttt .t-count{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:20px;padding:0 6px;box-sizing:border-box;border-radius:999px;background:var(--page);border:1.5px solid var(--line);font-size:12px;font-weight:700}
.ttt [hidden]{display:none !important}
.t-stage{min-height:100vh;box-sizing:border-box;padding:32px 16px;background:#f5f3fb;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;overflow-x:auto;font-family:var(--font-ui)}
.t-back{align-self:center;color:#17142b;font-size:14px;font-weight:700;text-decoration:underline;text-underline-offset:3px}
'''
open(os.path.join(OUT,'styles.css'),'w',encoding='utf-8').write(CSS)
open(os.path.join(OUT,'site.js'),'w',encoding='utf-8').write('''// TagTheTop prototype: sample data only. No scores are saved.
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
    var hcfg = null; try { hcfg = JSON.parse(localStorage.getItem('ttt-admin-home')); } catch (e) {}
    var today = new Date().toISOString().slice(0, 10);
    var every = 6;
    if (hcfg && hcfg.slides) {
      every = hcfg.auto;
      var slideEls = promo.querySelectorAll('.t-slide'), liveIdx = [];
      hcfg.slides.forEach(function (sl, i) {
        var el = slideEls[i]; if (!el) return;
        if (!sl.on || (sl.from && today < sl.from) || (sl.until && today > sl.until)) return;
        liveIdx.push(i);
        var tag = el.querySelector('span[style*="border-radius: 999px"]'), h = el.querySelector('h1'), t = el.querySelector('p'), a = el.querySelector('a.t-btn');
        if (tag) { tag.textContent = sl.tag; tag.hidden = !sl.tag; }
        if (h) { h.textContent = ''; String(sl.head).split('\\n').slice(0, 2).forEach(function (line, n) { if (n) h.appendChild(document.createElement('br')); h.appendChild(document.createTextNode(line)); }); }
        if (t) t.textContent = sl.text;
        if (a) { a.textContent = sl.btn; a.hidden = !sl.btn; a.setAttribute('href', sl.href || '#games'); }
        if (sl.img) { el.style.backgroundImage = 'url(' + sl.img + ')'; el.style.backgroundSize = 'cover'; el.style.backgroundPosition = 'center'; el.firstElementChild.hidden = true; }
      });
      if (!liveIdx.length) liveIdx = [0];
      radios.forEach(function (r, i) {
        var live = liveIdx.indexOf(i) !== -1;
        r.disabled = !live;
        var dot = promo.querySelector('.t-dots label[for="' + r.id + '"]'); if (dot) dot.hidden = !live;
      });
      promo.querySelectorAll('.t-arrow').forEach(function (ar) {
        var at = liveIdx.indexOf(Number(ar.getAttribute('data-on')) - 1);
        if (at === -1 || liveIdx.length < 2) { ar.hidden = true; return; }
        var to = liveIdx[(at + (ar.classList.contains('t-next') ? 1 : liveIdx.length - 1)) % liveIdx.length];
        ar.setAttribute('for', radios[to].id);
      });
      var dots = promo.querySelector('.t-dots'); if (dots) dots.hidden = liveIdx.length < 2;
      if (!radios.some(function (r) { return r.checked && !r.disabled; })) radios[liveIdx[0]].checked = true;
      radios = radios.filter(function (r) { return !r.disabled; });
    }
    var go = function (step) {
      var i = radios.findIndex(function (r) { return r.checked; });
      radios[(i + step + radios.length) % radios.length].checked = true;
    };
    var paused = false;
    ['mouseenter', 'focusin'].forEach(function (ev) { promo.addEventListener(ev, function () { paused = true; }); });
    ['mouseleave', 'focusout'].forEach(function (ev) { promo.addEventListener(ev, function () { paused = false; }); });
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!calm && every > 0 && radios.length > 1) setInterval(function () { if (!paused && !document.hidden) go(1); }, every * 1000);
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
  // Admin: the game list lives in this browser (prototype)
  var AKEY = 'ttt-admin-games', aSeed = __ADMIN_SEED__;
  var GD = { 'Arcade': '#ffd23f', 'Puzzle': '#2ee6d6', 'Action': '#ff3d8b', 'Card & Board': '#7b5cff' };
  var SL = { live: 'Live', 'new': 'New', draft: 'Draft', hidden: 'Hidden' };
  var STRIPES = 'repeating-linear-gradient(45deg, #efecf9 0 10px, #e4e0f3 10px 20px)';
  var aStored = function () { try { var v = JSON.parse(localStorage.getItem(AKEY)); return v && v.length ? v : null; } catch (e) { return null; } };
  var aLoad = function () {
    return aStored() || aSeed.map(function (g) { return Object.assign({ seeded: true, orig: g.title }, g); });
  };
  var aSave = function (list) { try { localStorage.setItem(AKEY, JSON.stringify(list)); } catch (e) {} };
  var esc = function (t) { var d = document.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; };
  var stat = function (g) { return g.status === 'new' && g.newUntil && Date.now() > g.newUntil ? 'live' : g.status; };
  var slugify = function (t) { return String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); };
  var flash = function (m) { try { sessionStorage.setItem('ttt-admin-flash', m); } catch (e) {} };

  // Admin: game list
  var glist = document.querySelector('[data-glist]');
  if (glist) {
    var gst = { f: 'all', q: '' };
    var drawGames = function () {
      var list = aLoad(), counts = { live: 0, 'new': 0, draft: 0, hidden: 0 };
      list.forEach(function (g) { counts[stat(g)] += 1; });
      document.querySelector('[data-gsummary]').textContent = list.length + ' games: ' + counts.live + ' live, ' + counts['new'] + ' new, ' + counts.draft + ' draft, ' + counts.hidden + ' hidden';
      document.querySelectorAll('[data-gfilter]').forEach(function (b) {
        var k = b.getAttribute('data-gfilter');
        b.querySelector('span').textContent = k === 'all' ? list.length : counts[k];
        b.setAttribute('aria-pressed', k === gst.f ? 'true' : 'false');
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
    drawGames();
  }

  // Admin: add or edit a game
  var gform = document.querySelector('[data-gform]');
  if (gform) {
    var qs = new URLSearchParams(location.search), gid = qs.get('id');
    var all = aLoad(), g = gid ? all.filter(function (x) { return x.id === gid; })[0] : null;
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
      playOut.textContent = g.tested.build ? 'Opens. Loaded in 1.4 s.' : 'Not checked yet';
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
      var list = aLoad();
      var clash = list.some(function (x) { return x.id !== g.id && (x.id === o.slug || x.slug === o.slug); });
      if (clash) { say('That page address is already used by another game.', true); F('slug').focus(); return; }
      if (!o.id) o.id = o.slug;
      o.status = status;
      if (status === 'new') o.newUntil = Date.now() + o.newDays * 86400000;
      var at = -1; list.forEach(function (x, i) { if (x.id === g.id && g.id) at = i; });
      if (at >= 0) list[at] = o; else list.push(o);
      aSave(list); flash(note); location.href = 'admin.html';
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
      setTimeout(function () { g.tested.build = true; paintTests(); refresh(); }, 900);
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
      var o = read(); if (!refresh()) return need();
      store(o, stat(g), 'Saved changes to "' + o.title + '".');
    });
    gform.querySelector('[data-hidegame]').addEventListener('click', function () {
      var o = read(); store(o, 'hidden', 'Hid "' + (o.title || g.title) + '" from the site. Its records are kept.');
    });
    gform.querySelector('[data-showgame]').addEventListener('click', function () {
      var o = read(); if (!refresh()) return need();
      store(o, 'live', '"' + o.title + '" is back on the site.');
    });
    gform.querySelector('[data-savehidden]').addEventListener('click', function () {
      var o = read(); if (!o.title) { say('Give the game a title first.', true); return; }
      store(o, 'hidden', 'Saved changes to "' + o.title + '". It is still hidden.');
    });
    fill(); refresh();
  }

  // Admin: home page settings
  var hform = document.querySelector('[data-hform]');
  var HKEY = 'ttt-admin-home';
  var hLoad = function () { try { return JSON.parse(localStorage.getItem(HKEY)); } catch (e) { return null; } };
  if (hform) {
    var hst = document.querySelector('[data-hstatus]');
    var hDirty = function () { hst.style.color = 'var(--muted)'; hst.textContent = 'Unsaved changes'; };
    var imgs = { slides: {}, banners: {} };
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
    var slideCards = hform.querySelectorAll('[data-slide]'), bannerCards = hform.querySelectorAll('[data-banner]');
    var defaults = { slideBg: [], fields: [] };
    slideCards.forEach(function (card, i) {
      var view = card.querySelector('[data-simg]'), clear = card.querySelector('[data-sclear]'), err = card.querySelector('[data-serr]');
      defaults.slideBg[i] = view.style.background;
      var show = function (data) { imgs.slides[i] = data || ''; view.style.backgroundImage = data ? 'url(' + data + ')' : ''; clear.hidden = !data; };
      card.__show = show;
      card.querySelector('[data-sfile]').addEventListener('change', function (e) {
        var f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
        shrink(f, 1920, 600, function (d) { err.textContent = ''; show(d); hDirty(); }, function (m) { err.textContent = m; });
      });
      clear.addEventListener('click', function () { show(''); hDirty(); });
    });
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
    });
    var fieldsOf = function (card) { var o = {}; card.querySelectorAll('[data-f]').forEach(function (el) { o[el.getAttribute('data-f')] = el.type === 'checkbox' ? el.checked : el.value; }); return o; };
    var setFields = function (card, o) { card.querySelectorAll('[data-f]').forEach(function (el) { var k = el.getAttribute('data-f'); if (!(k in o)) return; if (el.type === 'checkbox') el.checked = !!o[k]; else el.value = o[k] == null ? '' : o[k]; }); };
    var readHome = function () {
      var cfg = { slides: [], banners: {} };
      slideCards.forEach(function (card, i) { var o = fieldsOf(card); o.img = imgs.slides[i] || ''; cfg.slides.push(o); });
      bannerCards.forEach(function (card) { var k = card.getAttribute('data-banner'), o = fieldsOf(card); o.img = imgs.banners[k] || ''; cfg.banners[k] = o; });
      cfg.auto = Math.max(0, Math.min(60, parseInt(hform.querySelector('[data-h="auto"]').value, 10) || 0));
      cfg.perPage = parseInt(hform.querySelector('[data-h="perPage"]').value, 10) || 18;
      cfg.sort = hform.querySelector('[data-h="sort"]').value;
      return cfg;
    };
    var first = readHome();
    var fillHome = function (cfg) {
      slideCards.forEach(function (card, i) { if (cfg.slides[i]) { setFields(card, cfg.slides[i]); card.__show(cfg.slides[i].img); } });
      bannerCards.forEach(function (card) { var o = cfg.banners[card.getAttribute('data-banner')]; if (o) { setFields(card, o); card.__show(o.img); } card.__mode(); });
      hform.querySelector('[data-h="auto"]').value = cfg.auto; hform.querySelector('[data-h="perPage"]').value = cfg.perPage; hform.querySelector('[data-h="sort"]').value = cfg.sort;
    };
    var saved = hLoad(); if (saved && saved.slides) fillHome(saved); else bannerCards.forEach(function (c) { c.__mode(); });
    hform.addEventListener('input', hDirty); hform.addEventListener('change', hDirty);
    hform.querySelector('[data-hsave]').addEventListener('click', function () {
      var cfg = readHome(), bad = '';
      cfg.slides.forEach(function (sl, i) { if (sl.on && !String(sl.head).trim()) bad = 'Slide ' + (i + 1) + ' needs a heading, or turn it off.'; if (sl.from && sl.until && sl.from > sl.until) bad = 'Slide ' + (i + 1) + ' ends before it starts.'; });
      if (!cfg.slides.some(function (sl) { return sl.on; })) bad = 'Keep at least one slide showing.';
      Object.keys(cfg.banners).forEach(function (k) { var bn = cfg.banners[k]; if (bn.type === 'image' && !bn.img) bad = 'Upload a picture for the banner you set to "My own banner".'; if (bn.type === 'image' && bn.href && bn.href.indexOf('https://') !== 0) bad = 'A banner address has to start with https://'; });
      if (bad) { hst.style.color = '#b3134f'; hst.textContent = 'Not saved. ' + bad; return; }
      try { localStorage.setItem(HKEY, JSON.stringify(cfg)); hst.style.color = 'var(--ink)'; hst.textContent = 'Saved. The home page shows it now.'; }
      catch (e) { hst.style.color = '#b3134f'; hst.textContent = 'Not saved. The pictures are too large for this prototype.'; }
    });
    hform.querySelector('[data-hreset]').addEventListener('click', function () {
      try { localStorage.removeItem(HKEY); } catch (e) {}
      fillHome(first); hst.style.color = 'var(--ink)'; hst.textContent = 'Back to the defaults.';
    });
  }
  // Admin: records to review
  var rec = document.querySelector('[data-queue]');
  if (rec) {
    var qcount = document.querySelector('[data-qcount]');
    var pending = function () { var n = rec.querySelectorAll('[data-rrow]:not([data-done])').length; qcount.textContent = n; rec.querySelector('[data-qempty]').hidden = n > 0; };
    document.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var row = b.closest('[data-rrow]'); if (!row) return;
      var inQueue = rec.contains(row), acts = b.parentNode;
      if (inQueue && !b.hasAttribute('data-undo')) {
        var what = b.hasAttribute('data-ok-row') ? (b.textContent === 'Keep' ? 'Kept' : 'Approved') : b.hasAttribute('data-hide-msg') ? 'Message hidden' : 'Record removed';
        row.setAttribute('data-done', ''); row.__acts = acts.innerHTML;
        acts.innerHTML = '<span style="font-weight: 700">' + what + '</span><button type="button" class="t-chipbtn" data-undo>Undo</button>';
        if (what === 'Message hidden') { var m = row.querySelector('[data-msg]'); m.__t = m.innerHTML; m.innerHTML = '<span style="color: var(--muted)">Hidden by admin</span>'; }
        pending(); return;
      }
      if (b.hasAttribute('data-undo')) {
        var mm = row.querySelector('[data-msg]'); if (mm.__t != null) { mm.innerHTML = mm.__t; mm.__t = null; }
        acts.innerHTML = row.__acts; row.removeAttribute('data-done'); pending(); return;
      }
      if (b.hasAttribute('data-rm-row')) {
        if (row.hasAttribute('data-removed')) { row.removeAttribute('data-removed'); b.textContent = 'Remove'; }
        else { row.setAttribute('data-removed', ''); b.textContent = 'Restore'; }
        return;
      }
      if (b.hasAttribute('data-hide-msg')) {
        var msg = row.querySelector('[data-msg]');
        if (msg.__t != null) { msg.innerHTML = msg.__t; msg.__t = null; b.textContent = 'Hide message'; }
        else { msg.__t = msg.innerHTML; msg.innerHTML = '<span style="color: var(--muted)">Hidden by admin</span>'; b.textContent = 'Show message'; }
      }
    });
    var bgame = document.querySelector('[data-bgame]');
    bgame.addEventListener('change', function () { document.querySelector('[data-bnote]').hidden = bgame.value === 'Block Stack'; });
    pending();
  }

  // Admin: members (sample data, kept in this browser)
  var mlist = document.querySelector('[data-mlist]');
  if (mlist) {
    var MKEY = 'ttt-admin-members', ML = { active: 'Active', muted: 'Muted', suspended: 'Suspended' };
    var roster; try { roster = JSON.parse(localStorage.getItem(MKEY)); } catch (e) {}
    if (!roster || !roster.length) roster = JSON.parse(document.querySelector('[data-mseed]').textContent);
    var mst = { f: 'all', q: '', sel: null };
    var D = function (k) { return document.querySelector('[data-md-' + k + ']'); };
    var keepM = function () { try { localStorage.setItem(MKEY, JSON.stringify(roster)); } catch (e) {} };
    var drawDetail = function () {
      var m = roster.filter(function (x) { return x.ini + x.email === mst.sel; })[0], box = document.querySelector('[data-mdetail]');
      box.hidden = !m; if (!m) return;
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
        b.setAttribute('aria-pressed', k === mst.f ? 'true' : 'false');
      });
      var hit = roster.filter(function (m) {
        if (mst.f === 'reported' && !m.reports) return false;
        if ((mst.f === 'muted' || mst.f === 'suspended') && m.status !== mst.f) return false;
        return (m.ini + ' ' + m.email).toLowerCase().indexOf(mst.q) !== -1;
      });
      mlist.innerHTML = hit.map(function (m) {
        var id = m.ini + m.email;
        return '<div class="t-mgrid t-row t-mrow" data-mrow="' + esc(id) + '" role="button" tabindex="0" aria-selected="' + (id === mst.sel) + '" style="min-height: 54px; border-top: 1px solid var(--line); font-size: 13px">' +
          '<span style="display: flex; align-items: center; gap: 10px; min-width: 0"><span class="t-display" aria-hidden="true" style="flex-shrink: 0; width: 44px; height: 30px; box-sizing: border-box; border: 1.5px solid var(--ink); border-radius: 8px; background: var(--sun); display: flex; align-items: center; justify-content: center; font-size: 13px; letter-spacing: 0.03em">' + esc(m.ini) + '</span><span style="min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">' + esc(m.email) + '</span></span>' +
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
    var cur = function () { return roster.filter(function (x) { return x.ini + x.email === mst.sel; })[0]; };
    D('kind').addEventListener('change', function () {
      D('explain').textContent = D('kind').value === 'muted' ? 'Records still count, but this member\\'s messages are not shown.' : 'The member can\\'t log in or register records. Existing records are hidden until it ends.';
    });
    D('apply').addEventListener('click', function () {
      var m = cur(); if (!m) return;
      m.status = D('kind').value; m.held = D('reason').value + '|' + D('len').value; m.reports = 0;
      keepM(); drawMembers(); D('msg').textContent = (m.status === 'muted' ? 'Muted ' : 'Suspended ') + m.ini + '. An email tells them why and for how long.';
    });
    D('lift').addEventListener('click', function () { var m = cur(); if (!m) return; m.status = 'active'; m.held = ''; keepM(); drawMembers(); D('msg').textContent = m.ini + ' is active again.'; });
    D('del').addEventListener('click', function () { D('confirm').hidden = false; D('delno').focus(); });
    D('delno').addEventListener('click', function () { D('confirm').hidden = true; });
    D('delyes').addEventListener('click', function () {
      var m = cur(); if (!m) return;
      roster = roster.filter(function (x) { return x !== m; }); mst.sel = roster.length ? roster[0].ini + roster[0].email : null;
      keepM(); drawMembers(); D('msg').textContent = 'Deleted ' + m.ini + ' and their records.';
    });
    mst.sel = (roster.filter(function (x) { return x.reports; })[0] || roster[0]).ini + (roster.filter(function (x) { return x.reports; })[0] || roster[0]).email;
    drawMembers();
  }
  // Admin menu: Add a game is highlighted while a new game is being entered
  var navAdd = document.querySelector('[data-nav-add]');
  if (navAdd && document.querySelector('[data-gform]') && !new URLSearchParams(location.search).get('id')) {
    document.querySelectorAll('.t-anav a[aria-current]').forEach(function (a) { a.removeAttribute('aria-current'); });
    navAdd.setAttribute('aria-current', 'page');
  }
  // Home page: games published or hidden in the admin
  var gcards = document.querySelectorAll('a.t-game');
  if (gcards.length && aStored()) {
    var alist = aStored(), byTitle = {};
    alist.forEach(function (g) { byTitle[(g.orig || g.title).toLowerCase()] = g; });
    var titleOf = function (c) { return c.querySelector('span[style*="font-size: 15px"]'); };
    var shown = {};
    Array.prototype.forEach.call(gcards, function (c) {
      var t = titleOf(c), g = t && byTitle[t.textContent.trim().toLowerCase()];
      if (!g) return;
      shown[g.id] = true;
      var st = stat(g);
      c.hidden = st === 'draft' || st === 'hidden';
      if (g.title && g.title !== t.textContent) t.textContent = g.title;
      if (g.thumb && g.thumb !== 'placeholder') { var th = c.querySelector('.t-thumb'); th.style.backgroundImage = 'url(' + g.thumb + ')'; th.style.backgroundSize = 'cover'; th.style.backgroundPosition = 'center'; th.textContent = ''; }
    });
    var model = Array.prototype.filter.call(gcards, function (c) { return c.textContent.indexOf('Be the first') !== -1; })[0] || gcards[gcards.length - 1];
    alist.forEach(function (g) {
      var st = stat(g);
      if (shown[g.id] || (st !== 'live' && st !== 'new')) return;
      var c = model.cloneNode(true);
      c.hidden = false; c.setAttribute('href', 'game.html');
      titleOf(c).textContent = g.title;
      var gs = c.querySelector('span[style*="flex-shrink: 0; font-size: 12px"]');
      if (gs) { gs.lastChild.nodeValue = g.genre; gs.firstElementChild.style.background = GD[g.genre]; }
      var th = c.querySelector('.t-thumb');
      if (g.thumb && g.thumb !== 'placeholder') { th.style.backgroundImage = 'url(' + g.thumb + ')'; th.style.backgroundSize = 'cover'; th.style.backgroundPosition = 'center'; th.textContent = ''; }
      model.parentNode.appendChild(c);
    });
  }
  // Site pages: game list layout and banners set in the admin
  var hset = hLoad();
  if (hset) {
    var grid = document.querySelector('#games > div');
    if (grid) {
      var cardsNow = Array.prototype.filter.call(grid.querySelectorAll('a.t-game'), function (c) { return !c.hidden; });
      var titleIn = function (c) { var t = c.querySelector('span[style*="font-size: 15px"]'); return t ? t.textContent.trim().toLowerCase() : ''; };
      if (hset.sort === 'newest') cardsNow.reverse();
      if (hset.sort === 'played') {
        var plays = {}; aLoad().forEach(function (g) { plays[g.title.toLowerCase()] = Number(String(g.plays || '0').split(',').join('')) || 0; });
        cardsNow.sort(function (a, b) { return (plays[titleIn(b)] || 0) - (plays[titleIn(a)] || 0); });
      }
      cardsNow.forEach(function (c) { grid.appendChild(c); });
      var per = hset.perPage || 18, shownN = per;
      var more = document.createElement('button');
      more.type = 'button'; more.className = 't-btn t-btn-paper'; more.style.cssText = 'align-self: center; height: 40px; padding: 0 18px; font-size: 14px';
      var page = function () {
        cardsNow.forEach(function (c, i) { c.hidden = i >= shownN; });
        var left = cardsNow.length - shownN; more.hidden = left <= 0; more.textContent = 'Show ' + Math.min(per, left) + ' more games';
      };
      more.addEventListener('click', function () { shownN += per; page(); });
      grid.parentNode.insertBefore(more, grid.nextSibling);
      page();
    }
    var slot = document.querySelector('[role="img"][aria-label^="Ad slot"]');
    var where = location.pathname.split('/').pop();
    var bkey = where === 'game.html' ? 'game' : where === 'hall-of-fame.html' ? 'hof' : (where === '' || where === 'index.html') ? 'home' : '';
    var bn = bkey && hset.banners ? hset.banners[bkey] : null, day = new Date().toISOString().slice(0, 10);
    if (slot && bn) {
      if (bn.type === 'off') slot.hidden = true;
      if (bn.type === 'image' && bn.img && !(bn.from && day < bn.from) && !(bn.until && day > bn.until)) {
        slot.textContent = ''; slot.setAttribute('aria-label', 'Banner');
        slot.style.backgroundImage = 'url(' + bn.img + ')'; slot.style.backgroundSize = 'cover'; slot.style.backgroundPosition = 'center'; slot.style.borderStyle = 'solid'; slot.style.borderColor = 'var(--ink)'; slot.style.position = 'relative'; slot.style.overflow = 'hidden';
        if (bn.href && bn.href.indexOf('https://') === 0) { var ba = document.createElement('a'); ba.href = bn.href; ba.target = '_blank'; ba.rel = 'noopener sponsored'; ba.setAttribute('aria-label', 'Open the banner link'); ba.style.cssText = 'position: absolute; inset: 0'; slot.appendChild(ba); }
      }
    }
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
      if (!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(v)) { err.textContent = 'Enter an email address like you@example.com.'; this.email.focus(); return; }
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
      if (!/^\\d{6}$/.test(this.code.value.trim())) {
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
      if (!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(v)) { err.textContent = 'Enter an email address like you@example.com.'; this.email.focus(); return; }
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
        if (!/^image\\/(png|jpeg|webp)$/.test(f.type)) { picErr.textContent = 'That file is not a JPG, PNG or WebP picture.'; return; }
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
''')
_seed=re.search(r'<script type="application/json" data-gseed>(.*?)</script>',open(os.path.join(SRC,'AdminGames.dc.html'),encoding='utf-8').read(),re.S).group(1)
_js=open(os.path.join(OUT,'site.js'),encoding='utf-8').read(); assert _js.count('__ADMIN_SEED__')==1
open(os.path.join(OUT,'site.js'),'w',encoding='utf-8').write(_js.replace('__ADMIN_SEED__',_seed))
open(os.path.join(OUT,'.nojekyll'),'w').write('')
# stamp the style and script addresses with their content, so a browser never pairs a new page with an old cached file
import hashlib
def stamp(name): return hashlib.sha1(open(os.path.join(OUT,name),'rb').read()).hexdigest()[:10]
for _,outname,_t in PAGES:
    q=os.path.join(OUT,outname); h=open(q,encoding='utf-8').read()
    h=h.replace('href="styles.css"','href="styles.css?v=%s"'%stamp('styles.css')).replace('src="site.js"','src="site.js?v=%s"'%stamp('site.js'))
    assert '?v=' in h
    open(q,'w',encoding='utf-8').write(h)

print('built',os.listdir(OUT))
