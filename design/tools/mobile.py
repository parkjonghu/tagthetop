# Builds the phone layout boards (390 wide) for the layout canvas.
# Usage: python3 design/tools/mobile.py <canvas project folder>
# Reuses the site style from the canvas's Main.dc.html, so colours, fonts and flags match the PC boards.
import os, re, sys, json

P = sys.argv[1] if len(sys.argv) > 1 else '.'
main = open(os.path.join(P, 'Main.dc.html'), encoding='utf-8').read()
STYLE = re.search(r'<helmet>\s*(<style>.*?</style>)\s*</helmet>', main, re.S).group(1)

MCSS = '''
.m{width:390px;min-height:100%;background:var(--page);color:var(--ink);font-family:var(--font-ui);font-size:14px;line-height:1.45;display:flex;flex-direction:column}
.m *{box-sizing:border-box}
.m .m-head{position:sticky;top:0;z-index:5;height:56px;padding:0 8px 0 16px;display:flex;align-items:center;gap:4px;background:var(--paper);border-bottom:2px solid var(--ink)}
.m .m-logo{flex-grow:1;font-family:var(--display);font-size:22px;line-height:1}
.m .m-ico{width:44px;height:44px;display:flex;align-items:center;justify-content:center;border:0;background:none;color:var(--ink)}
.m .m-wrap{padding:16px}
.m .m-card{background:var(--paper);border:2px solid var(--ink);border-radius:16px;overflow:hidden}
.m .m-cap{display:flex;align-items:center;justify-content:space-between;gap:8px;height:28px;padding:0 14px;font-size:12px;font-weight:600;color:var(--muted);background:var(--page);border-bottom:1px solid var(--line)}
.m .m-h1{margin:0;font-family:var(--display);font-weight:400;font-size:26px;line-height:1.1}
.m .m-h2{margin:0;font-family:var(--display);font-weight:400;font-size:20px;line-height:1.15}
.m .m-sub{margin:4px 0 0;font-size:13px;color:var(--muted)}
.m .m-chip{display:inline-flex;align-items:center;justify-content:center;min-width:30px;height:22px;padding:0 6px;border-radius:999px;font-weight:800;font-size:12px;background:var(--page);border:1.5px solid var(--line)}
.m .m-chip.gold{background:#ffd23f;border-color:var(--ink)}
.m .m-row{display:grid;align-items:center;column-gap:10px;padding:8px 14px;border-bottom:1px solid var(--line)}
.m .m-row:last-child{border-bottom:0}
.m .m-name{display:flex;align-items:center;gap:6px;font-weight:800;letter-spacing:.04em;white-space:nowrap}
.m .m-name .t-nat{margin:0}
.m .m-msg{grid-column:1/-1;margin-top:2px;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.m .m-num{text-align:right;font-weight:700;font-variant-numeric:tabular-nums}
.m .m-thumb{aspect-ratio:16/9;border:2px solid var(--ink);border-radius:12px;background:repeating-linear-gradient(45deg,#efecf9 0 10px,#e4e0f3 10px 20px);display:flex;align-items:flex-end;padding:6px 8px;font-size:11px;font-weight:600;color:var(--muted)}
.m .m-btn{display:flex;align-items:center;justify-content:center;gap:8px;height:48px;padding:0 18px;border:2px solid var(--ink);border-radius:12px;font:inherit;font-weight:800;font-size:16px;color:var(--ink);background:var(--paper)}
.m .m-btn.ink{background:var(--ink);color:var(--paper);box-shadow:4px 4px 0 var(--pink)}
.m .m-btn.sm{height:36px;font-size:14px;border-radius:999px;padding:0 14px;white-space:nowrap;flex-shrink:0}
.m .neon .t-card-in{background:#17142b;color:#fff}.m .neon .c-brand{color:#2ee6d6}.m .neon .c-ini{color:#ff3d8b}.m .neon .c-msg{background:transparent;color:#2ee6d6;box-shadow:inset 0 0 0 .8cqw #2ee6d6}
.m .m-input{width:100%;height:48px;padding:0 14px;border:2px solid var(--ink);border-radius:10px;background:var(--paper);font:inherit;font-size:16px;color:var(--ink)}
.m .m-label{display:block;margin-bottom:6px;font-size:13px;font-weight:700}
.m .m-ad{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;height:100px;border:2px dashed var(--line);border-radius:12px;background:var(--paper);font-size:12px;color:var(--muted)}
.m .m-foot{margin-top:auto;min-height:48px;padding:0 16px;display:flex;align-items:center;justify-content:center;gap:12px;background:var(--paper);border-top:2px solid var(--ink);font-size:12px;line-height:1.4;color:var(--muted);white-space:nowrap}
.m .m-foot nav{display:flex;gap:20px}
.m .m-tabs{display:flex;border-bottom:2px solid var(--ink)}
.m .m-tabs>span{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;height:44px;font-weight:500;color:var(--ink);border-bottom:4px solid transparent;margin-bottom:-2px}
.m .m-tabs>span.on{font-weight:800;border-bottom-color:var(--ink)}
.m .m-count{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:20px;padding:0 6px;border:1.5px solid var(--line);border-radius:999px;font-size:11px;font-weight:700;color:var(--ink)}
.m .m-pills{display:flex;gap:8px;overflow:hidden;white-space:nowrap}
.m .m-pills span{flex-shrink:0;height:34px;padding:0 14px;display:inline-flex;align-items:center;gap:6px;border:2px solid var(--ink);border-radius:999px;background:var(--paper);font-size:13px;font-weight:700}
.m .m-pills span.on{background:var(--ink);color:var(--paper)}
.m .m-sheet{position:absolute;left:0;right:0;bottom:0;z-index:20;background:var(--paper);border-top:2px solid var(--ink);border-radius:20px 20px 0 0;box-shadow:0 -6px 0 rgba(23,20,43,.08);padding:10px 16px 24px}
.m .m-grab{width:40px;height:5px;margin:0 auto 12px;border-radius:999px;background:var(--line)}
.m .m-dim{position:absolute;inset:0;z-index:10;background:rgba(23,20,43,.55)}
.m .m-hatch{background:repeating-linear-gradient(45deg,#2a2545 0 12px,#221e3a 12px 24px);color:#b9b4cc}
.m .m-note{font-size:12px;line-height:1.5;color:var(--muted)}
.m .m-tile{flex:1;padding:10px 12px;border:2px solid var(--ink);border-radius:12px;background:var(--paper)}
.m .m-tile b{display:block;font-family:var(--display);font-weight:400;font-size:24px;line-height:1.1}
.m .m-switch{width:44px;height:26px;border-radius:999px;border:2px solid var(--ink);background:var(--mint);position:relative;flex-shrink:0}
.m .m-switch::after{content:"";position:absolute;top:2px;right:2px;width:18px;height:18px;border-radius:50%;background:var(--ink)}
.m .m-switch.off{background:var(--page)}
.m .m-switch.off::after{right:auto;left:2px}
'''
STYLE = STYLE.replace('</style>', MCSS + '</style>')

HEAD = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>@@TITLE@@</title>
<script src="./support.js"></script>
<link rel="stylesheet" href="ds/alfredimageworksdesignsystem_a98d82/tokens.css">
<link rel="stylesheet" href="ds/alfredimageworksdesignsystem_a98d82/components/bundle.css">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bagel+Fat+One&display=swap">
</head>
<body>
<x-dc>
<helmet>
''' + STYLE + '''
</helmet>
'''
TAIL = '''
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":390,"height":@@H@@}}'>
class Component extends DCLogic {
  renderVals() {
    return {};
  }
}
</script>
</body>
</html>
'''

def ico(name, size=22, color='#17142b'):
    d = {
        'search': '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>',
        'menu': '<path d="M4 7h16M4 12h16M4 17h16"/>',
        'close': '<path d="M6 6l12 12M18 6L6 18"/>',
        'back': '<path d="M15 5l-7 7 7 7"/>',
        'play': '',
        'crown': '',
        'down': '<path d="M6 9l6 6 6-6"/>',
    }[name]
    return '<svg aria-hidden="true" width="%d" height="%d" viewBox="0 0 24 24" fill="none" stroke="%s" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">%s</svg>' % (size, size, color, d)

def flag(ini, w=20, h=15):
    return '<span class="t-nat" aria-hidden="true" style="background-image: var(--flag-%s); width: %dpx; height: %dpx"></span>' % (ini, w, h)

def name(ini):
    return '<span class="m-name">%s%s</span>' % (flag(ini), ini)

def chip(rank):
    return '<span class="m-chip%s">#%s</span>' % (' gold' if str(rank) == '1' else '', rank)

POP = 'position: absolute; z-index: 6; top: 62px; width: 190px; box-sizing: border-box; padding: 6px; background: var(--paper); border: 2px solid var(--ink); border-radius: 14px; box-shadow: 5px 5px 0 var(--ink); display: flex; flex-direction: column'
POPA = 'display: flex; align-items: center; height: 44px; padding: 0 12px; border-radius: 8px; font-size: 15px; font-weight: 600'

def header(user=False, drop=False, back=None):
    """Top bar: the logo and one menu button. drop=True shows its dropdown: the site links, then
    Log in and Sign up for a guest, or the member's name and account links."""
    left = ''
    if back:
        left = '<span class="m-ico" style="margin-left: -12px" aria-label="Back">%s</span>' % ico('back')
    btn = '<span class="m-ico" aria-label="%s">%s</span>' % (('Close menu', ico('close')) if drop else ('Menu', ico('menu')))
    pop = ''
    if drop:
        rows = ''.join('<a style="%s">%s</a>' % (POPA, l) for l in ['Hall of Fame', 'Gift Shop'])
        line = '<span style="height: 1px; margin: 6px 0; background: var(--line)"></span>'
        if user:
            rows += line + '<span style="%s; font-weight: 800; letter-spacing: .08em">HJK</span>' % POPA + ''.join('<a style="%s">%s</a>' % (POPA, l) for l in ['My records', 'My items', 'Account']) + '<a style="%s; color: var(--muted)">Log out</a>' % POPA
        else:
            rows += line + '<a style="%s">Log in</a><a style="%s; font-weight: 800">Sign up</a>' % (POPA, POPA)
        pop = '<nav aria-label="Menu" style="%s; right: 8px">%s</nav>' % (POP.replace('width: 190px', 'width: 200px'), rows)
    return '<header class="m-head">%s<span class="m-logo">TagTheTop</span>%s</header>\n%s' % (left, btn, pop)

FOOT = '''<footer class="m-foot">
  <nav><a href="#terms">Terms of Service</a><a href="#privacy">Privacy Policy</a><a href="MobileContact.dc.html">Contact</a></nav></footer>
'''
AD = '<div class="m-ad" role="img" aria-label="Ad slot 320×100"><b style="font-size: 13px">Advertisement</b>320×100</div>'

def page(title, body, h, rel=False):
    return HEAD.replace('@@TITLE@@', title) + '<div class="ttt m" data-theme="light" style="%s%s">\n' % ('height: %dpx;' % h if h else '', ' position: relative; overflow: hidden;' if rel else '') + body + '\n</div>' + TAIL.replace('@@H@@', str(h))

LIVE = [('3 min', 'Block Stack', 2, 'KJW', '209,750', '한 줄 차이로 졌다 곧 다시 온다'),
        ('6 min', 'Minesweeper', 1, 'SSH', '9,870', '한 번도 안 찍고 깼음 진짜임'),
        ('9 min', 'Jump Runner', 4, 'DKN', '14,880', '점프 타이밍 연구 중'),
        ('14 min', 'Brick Breaker', 1, 'KJW', '248,600', '이 점수 넘으면 커피 삼')]
GAMES = [('Brick Breaker', 'Arcade', 'KJW', '248,600'), ('Block Stack', 'Puzzle', 'PHT', '212,300'),
         ('Number Merge', 'Puzzle', 'YUN', '65,536'), ('Bubble Shooter', 'Arcade', 'AAA', '54,100'),
         ('Jump Runner', 'Action', 'JJH', '18,250'), ('Minesweeper', 'Puzzle', 'SSH', '9,870'),
         ('Sudoku', 'Puzzle', None, None), ('Memory Match', 'Card & Board', None, None)]
DOTS = {'Arcade': '#ffd23f', 'Puzzle': '#2ee6d6', 'Action': '#ff3d8b', 'Card & Board': '#7b5cff'}
RANK = [(1, 'PHT', '212,300', '선영아 사랑해', '2 h'), (2, 'KJW', '209,750', '한 줄 차이로 졌다 곧 다시 온다', '3 min'),
        (3, 'YUN', '198,400', '', '1 d'), (4, 'LEE', '187,950', '출근 전 한 판', '2 d'), (5, 'SSH', '176,200', '', '3 d'),
        (6, 'AAA', '171,000', 'ㅋㅋㅋ', '3 d'), (7, 'MIN', '165,300', '', '4 d'), (8, 'DKN', '158,800', '다음엔 1등', '5 d'),
        (9, 'OHS', '152,100', '', '6 d'), (10, 'JJH', '149,600', '턱걸이', '1 w')]

def live_rows(rows):
    out = ''
    for ago, game, rk, ini, score, msg in rows:
        out += '''<div class="m-row" style="grid-template-columns: minmax(0,1fr) auto auto auto">
      <span style="font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">%s</span>%s%s<span class="m-num">%s</span>
      <span class="m-msg">%s · %s</span></div>''' % (game, chip(rk), name(ini), score, msg, ago)
    return out

def rank_rows(rows, me=None):
    out = ''
    for rk, ini, score, msg, ago in rows:
        out += '''<div class="m-row" style="grid-template-columns: 38px minmax(0,1fr) auto">%s%s<span class="m-num">%s</span>%s</div>''' % (
            chip(rk), name(ini), score, ('<span class="m-msg" style="grid-column: 2 / -1">%s</span>' % msg) if msg else '')
    if me:
        out += '''<div class="m-row" style="grid-template-columns: 38px minmax(0,1fr) auto; background: #fff8dc">%s%s<span class="m-num">%s</span><span class="m-msg" style="grid-column: 2 / -1">%s</span></div>''' % (chip(me[0]), name('HJK').replace('HJK</span>', 'HJK <span style="font-size: 11px; font-weight: 700; letter-spacing: 0; color: var(--muted)">YOU</span></span>'), me[1], me[2])
    return out

def mini_card(ini='HJK', game='Block Stack champion', score='215,800', msg='이 점수 넘으면 커피 삼', sns='x', cta=False, extra='', cls=''):
    return '''<div class="ttt t-share%s" data-sns="%s" style="width: 100%%;%s"><div class="t-frame" role="img" aria-label="Rank card"><div class="t-card-in"><div class="c-left"><span class="c-brand">tagthetop.com, rank verified</span><span class="c-game">%s</span><span class="c-id"><span class="c-ini" style="white-space: nowrap"><span class="t-nat" style="background-image: var(--flag-%s); width: .8em; height: .6em; margin-right: .14em; border-radius: .05em; vertical-align: .08em"></span>%s</span><span class="c-score">%s</span></span>%s</div><span class="c-msg">%s</span></div></div></div>''' % (
        cls, sns, extra, game, ini, ini, score, '<span class="c-cta">Beat this</span>' if cta else '', msg)

boards = {}

# 1. Home -------------------------------------------------------------------------------
games = ''
for gi, (g, genre, champ, score) in enumerate(GAMES):
    if gi == 4:
        games += '<div style="grid-column: 1 / -1">' + AD + '</div>'
    tail = ('<span style="display: flex; align-items: center; gap: 6px; font-size: 12px">%s<span class="m-num" style="margin-left: auto; font-weight: 600">%s</span></span>' % (name(champ), score)) if champ else \
        '<span style="font-size: 12px; font-weight: 700; color: var(--pink)">No champion yet</span>'
    games += '''<a class="t-game" style="display: flex; flex-direction: column; gap: 6px; min-width: 0"><span class="m-thumb">16:9</span>
      <span style="display: flex; align-items: center; gap: 6px"><span style="flex-grow: 1; font-size: 14px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">%s</span><span aria-hidden="true" style="width: 9px; height: 9px; border-radius: 3px; background: %s; border: 1.5px solid var(--ink)"></span></span>%s</a>''' % (g, DOTS[genre], tail)
HOME_BODY = '''
<section aria-label="Promotions" style="position: relative; height: 136px; padding: 16px 16px 0; background: var(--sun)">
  <span style="display: inline-flex; height: 22px; padding: 0 10px; align-items: center; border-radius: 999px; background: var(--ink); color: var(--paper); font-size: 11px; font-weight: 700">Launch week</span>
  <b class="t-display" style="display: block; margin-top: 8px; font-size: 24px; font-weight: 400; line-height: 1.1">Every throne is empty</b>
  <span style="display: block; margin-top: 4px; padding-right: 128px; font-size: 13px; line-height: 1.35">Set the first record and your name goes on top.</span>
  <span class="m-btn ink sm" style="position: absolute; right: 16px; bottom: 30px; height: 34px; font-size: 13px; box-shadow: 3px 3px 0 var(--pink)">Pick a game</span>
  <span class="t-dots" style="bottom: 10px; gap: 6px"><label style="width: 8px; height: 8px; background: rgba(23,20,43,.75)"></label><label style="width: 8px; height: 8px"></label><label style="width: 8px; height: 8px"></label></span>
</section>
<a aria-label="Live records" style="height: 44px; padding: 0 16px; display: flex; align-items: center; gap: 8px; background: var(--paper); border-bottom: 1px solid var(--line); font-size: 13px; white-space: nowrap">
  <span style="display: inline-flex; align-items: center; gap: 5px; font-size: 11px; font-weight: 800; color: #c2185b"><span aria-hidden="true" style="width: 8px; height: 8px; border-radius: 50%; background: var(--pink)"></span>LIVE</span>
  <span style="flex-grow: 1; min-width: 0; display: flex; align-items: center; gap: 6px; overflow: hidden">''' + chip(1) + name('KJW') + '''<span style="overflow: hidden; text-overflow: ellipsis">Brick Breaker · 14 min</span></span>
  <span style="font-weight: 700">All ›</span>
</a>
<div class="m-tabs" role="tablist" aria-label="Sort games" style="margin: 12px 16px 0"><span role="tab" aria-selected="true" class="on">Popular</span><span role="tab" aria-selected="false">New</span><span role="tab" aria-selected="false">A–Z</span></div>
<section style="padding: 16px 16px 20px">
  <label style="display: flex; align-items: center; gap: 10px; height: 44px; padding: 0 14px; border: 2px solid var(--ink); border-radius: 999px; background: var(--paper); margin-bottom: 16px">''' + ico('search', 18) + '''<span style="color: #9b97ad; font-size: 16px">Search games</span></label>
  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px 12px">''' + games + '''</div>
</section>
<section style="padding: 0 16px 16px">
  <div class="m-card" style="box-shadow: 4px 4px 0 var(--ink)">
    <div style="display: flex; align-items: center; gap: 8px; padding: 12px 14px 10px"><span aria-hidden="true" style="width: 10px; height: 10px; border-radius: 50%; background: var(--pink)"></span><h2 class="m-h2" style="flex-grow: 1">Live records</h2><span style="font-size: 12px; color: var(--muted)">as they come in</span></div>
    <div style="border-top: 1px solid var(--line)">''' + live_rows(LIVE) + '''</div>
    <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 12px 14px; background: var(--mint); border-top: 2px solid var(--ink); font-size: 12px; font-weight: 700; white-space: nowrap"><span>3 new games have no champion yet</span><span class="t-link">Set the first record</span></div>
  </div>
</section>
''' + FOOT
home = header() + HOME_BODY
boards['MobileHome'] = ('Phone home', home, 1760)

# 2. Menus: small dropdowns under the header, like the PC account menu -------------------------
boards['MobileMenu'] = ('Phone menu dropdown, guest', None, 844)
boards['MobileMenuUser'] = ('Phone menu dropdown, signed in', None, 844)

# 3. Game page ----------------------------------------------------------------------------
game = header() + '''<section aria-label="Block Stack throne" style="height: 136px; padding: 16px 16px 14px; display: flex; flex-direction: column; gap: 8px; background: var(--sun)">
  <span style="align-self: flex-start; display: inline-flex; height: 22px; padding: 0 10px; align-items: center; border-radius: 999px; background: var(--ink); color: var(--paper); font-size: 11px; font-weight: 700">#1 in Block Stack</span>
  <h1 class="t-display" style="margin: 0; flex-grow: 1; display: flex; align-items: center; justify-content: center; padding: 0 14px; background: var(--pink); border: 2px solid var(--ink); border-radius: 12px; box-shadow: 3px 3px 0 var(--ink); font-size: 26px; font-weight: 400; line-height: 1.1; text-align: center">선영아 사랑해</h1>
</section>
<div aria-label="The record on the throne" style="height: 44px; padding: 0 16px; display: flex; align-items: center; gap: 8px; background: var(--paper); border-bottom: 1px solid var(--line); font-size: 13px; white-space: nowrap">
  ''' + chip(1) + name('PHT') + '''<span class="m-num">212,300</span><span style="margin-left: auto; font-size: 12px; color: var(--muted)">On the throne for 2 h 6 m</span>
</div>
<div class="m-wrap" style="padding-bottom: 12px">
  <div class="m-card m-hatch" style="position: relative; aspect-ratio: 3 / 4; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; border-radius: 16px">
    <span style="position: absolute; top: 12px; left: 12px; display: inline-flex; align-items: center; gap: 6px; height: 24px; padding: 0 10px; border-radius: 999px; background: var(--paper); color: var(--ink); font-size: 12px; font-weight: 700"><span style="width: 9px; height: 9px; border-radius: 3px; background: #2ee6d6; border: 1.5px solid var(--ink)"></span>Puzzle</span>
    <span style="font-size: 12px; font-weight: 600">Game cover</span>
    <span class="m-btn ink" style="height: 56px; padding: 0 34px; font-size: 18px; background: var(--pink); color: var(--ink); box-shadow: 4px 4px 0 var(--paper)">▶ Play</span>
    <span style="font-size: 12px">Opens full screen · Portrait game</span>
  </div>
</div>
<section style="padding: 0 16px 16px">
  ''' + AD + '''
  <div class="m-card" style="margin-top: 12px"><div class="m-cap"><span>Block Stack ranking</span><span>1,284 challengers</span></div>''' + rank_rows(RANK, me=(12, '168,900', '43,400 points to the throne')) + '''
  <div style="padding: 12px 14px; text-align: center"><span class="t-link">Full ranking</span></div></div>
  <h2 class="m-h2" style="margin-top: 24px">How to play</h2>
  <p style="margin: 6px 0 0; font-size: 14px">Tap to drop the block. Stack them straight to build higher. A clean drop gives a combo.</p>
</section>
''' + FOOT
boards['MobileGame'] = ('Phone game page', game, 2000)

# 4. Play screen ----------------------------------------------------------------------------
def play_bar(score=True):
    return '''<div style="height: 48px; display: flex; align-items: center; gap: 8px; padding: 0 6px 0 4px; background: var(--ink); color: var(--paper)"><span class="m-ico" aria-label="Leave the game">%s</span><b style="flex-grow: 1; font-size: 15px">Block Stack</b>%s</div>''' % (
        ico('close', 22, '#ffffff'), '<span style="height: 28px; padding: 0 10px; display: inline-flex; align-items: center; gap: 6px; border-radius: 999px; background: var(--sun); color: var(--ink); font-size: 12px; font-weight: 800">#1 212,300</span>' if score else '')
play = play_bar() + '''<div class="m-hatch" style="flex-grow: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; font-size: 14px; font-weight: 600"><span>The game fills the screen</span><span style="font-size: 12px; font-weight: 400">390 × 796 · no site menu, no ads while playing</span></div>'''
boards['MobilePlay'] = ('Phone play screen', play, 844)

rotate = play_bar(False) + '''<div class="m-hatch" style="flex-grow: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; padding: 24px; text-align: center; color: var(--paper)">
  <svg aria-hidden="true" width="84" height="84" viewBox="0 0 84 84" fill="none" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"><rect x="28" y="10" width="28" height="48" rx="5"/><rect x="18" y="44" width="48" height="28" rx="5" stroke="#ffd23f" transform="rotate(0)"/><path d="M62 22a16 16 0 0 1 8 14" stroke-linecap="round"/><path d="M66 36h5v-5" stroke-linecap="round"/></svg>
  <b class="t-display" style="font-size: 24px; font-weight: 400">Turn your phone sideways</b>
  <span style="font-size: 14px; color: #d8d4ea">Missile Defense plays in landscape. The game starts when you turn it.</span>
</div>'''
boards['MobilePlayRotate'] = ('Phone play screen, landscape game held upright', rotate, 844)

# 5. Game over: record sheet (guest), sign-up sheet, registered + share sheet --------------
behind = play_bar() + '<div class="m-hatch" style="flex-grow: 1"></div><div class="m-dim"></div>'
over = behind + '''<div class="m-sheet">
  <div class="m-grab"></div>
  <div style="display: flex; align-items: center; gap: 10px"><span class="m-chip gold" style="height: 28px; font-size: 14px">#1</span><b class="t-display" style="font-size: 26px; font-weight: 400; line-height: 1">New record</b><span class="m-num" style="margin-left: auto; font-size: 22px">215,800</span></div>
  <p class="m-note" style="margin: 6px 0 14px">Beats PHT's 212,300 by 3,500.</p>
  <label class="m-label">Initials <span style="font-weight: 400; color: var(--muted)">3 letters or numbers</span></label>
  <div class="m-input" style="display: flex; align-items: center; gap: 8px; font-weight: 800; letter-spacing: .1em">''' + flag('HJK') + '''HJK</div>
  <label class="m-label" style="margin-top: 12px">Message <span style="font-weight: 400; color: var(--muted)">up to 20 characters, optional</span></label>
  <div class="m-input" style="display: flex; align-items: center; justify-content: space-between">이 점수 넘으면 커피 삼<span style="font-size: 12px; color: var(--muted)">12/20</span></div>
  <span class="m-btn ink" style="margin-top: 16px">Register</span>
  <p class="m-note" style="margin: 10px 0 0">Your 215,800 in Block Stack needs an account to go on the board.</p>
  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 14px"><span class="m-btn" style="height: 44px; font-size: 15px">Try again <span style="height: 18px; padding: 0 6px; border-radius: 4px; background: var(--page); font-size: 11px">Ad</span></span><span class="m-btn" style="height: 44px; font-size: 15px; color: var(--muted); border-color: var(--line)">Share my rank</span></div>
</div>'''
boards['MobileGameOver'] = ('Phone game over, record sheet', over, 844)

signup = behind + '''<div class="m-sheet">
  <div class="m-grab"></div>
  <b class="t-display" style="font-size: 24px; font-weight: 400">Sign up to register</b>
  <p class="m-note" style="margin: 6px 0 16px; font-size: 13px">Your 215,800 in Block Stack needs an account to go on the board. Your initials HJK and message carry over.</p>
  <span class="m-btn" style="margin-bottom: 10px"><span style="width: 20px; height: 20px; border-radius: 50%; background: conic-gradient(#ea4335 0 25%, #fbbc05 0 50%, #34a853 0 75%, #4285f4 0)"></span>Continue with Google</span>
  <span class="m-btn" style="margin-bottom: 10px; background: var(--ink); color: var(--paper)">Continue with Apple</span>
  <span class="m-btn">Continue with email</span>
  <p class="m-note" style="margin: 14px 0 0; text-align: center">Already have an account? <span class="t-link" style="color: var(--ink)">Log in</span></p>
  <p class="m-note" style="margin: 8px 0 0; text-align: center">By continuing you agree to the Terms of Service and Privacy Policy.</p>
</div>'''
boards['MobileSignUp'] = ('Phone sign-up sheet', signup, 844)

share = behind + '''<div class="m-sheet" style="padding-bottom: 20px">
  <div class="m-grab"></div>
  <div style="display: flex; align-items: center; gap: 8px"><b class="t-display" style="flex-grow: 1; font-size: 22px; font-weight: 400">Share your rank</b><span style="font-size: 13px; font-weight: 700; color: #1a8f5a">Registered</span></div>
  <div style="margin-top: 12px; border: 2px solid var(--ink); border-radius: 12px; overflow: hidden">''' + mini_card(cta=True) + '''</div>
  <div class="m-pills" style="margin-top: 12px"><span class="on">Classic</span><span>Neon · $0.99</span><span>Gold · $0.99</span><span>Sweet · $0.99</span></div>
  <div style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-top: 16px; text-align: center; font-size: 11px; font-weight: 700">''' + ''.join(
    '<span style="display: flex; flex-direction: column; align-items: center; gap: 6px"><span style="width: 52px; height: 52px; border: 2px solid var(--ink); border-radius: 14px; background: %s; display: flex; align-items: center; justify-content: center; color: %s; font-size: 18px; font-weight: 900">%s</span>%s</span>' % (bg, fg, t, n)
    for n, bg, fg, t in [('X', '#17142b', '#fff', 'X'), ('Facebook', '#1877f2', '#fff', 'f'), ('LINE', '#06c755', '#fff', 'L'), ('Instagram', 'linear-gradient(45deg,#feda75,#d62976,#4f5bd5)', '#fff', '◎'), ('TikTok', '#000', '#fff', '♪')]) + '''</div>
  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 16px"><span class="m-btn" style="height: 44px; font-size: 14px">Save image</span><span class="m-btn" style="height: 44px; font-size: 14px">Copy link</span></div>
  <p class="m-note" style="margin: 10px 0 0">On a phone, Instagram and TikTok open the app's share screen with the card.</p>
</div>'''
boards['MobileShare'] = ('Phone share sheet, after Register', share, 844)

# 6. Hall of Fame ---------------------------------------------------------------------------
def top5(game, rows):
    return '''<div class="m-card" style="margin-bottom: 12px"><div style="display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-bottom: 1px solid var(--line)"><span class="m-thumb" style="width: 64px; padding: 0; border-radius: 8px"></span><b style="flex-grow: 1; font-size: 15px">%s</b><span class="t-link" style="font-size: 13px">Play</span></div>%s</div>''' % (game, rank_rows(rows))
hof = header() + '''<div class="m-wrap" style="padding-bottom: 0"><h1 class="m-h1">Hall of Fame</h1></div>
<div class="m-tabs" style="margin: 12px 16px 0"><span class="on">By game <span class="m-count">17</span></span><span>By country <span class="m-count">6</span></span></div>
<div class="m-wrap">
  <label style="display: flex; align-items: center; gap: 10px; height: 44px; padding: 0 14px; border: 2px solid var(--ink); border-radius: 999px; background: var(--paper); margin-bottom: 16px">''' + ico('search', 18) + '''<span style="color: #9b97ad; font-size: 16px">Find a game</span></label>
''' + top5('Block Stack', RANK[:5]) + '<div style="margin-bottom: 12px">' + AD + '</div>' + top5('Brick Breaker', [(1, 'KJW', '248,600', '이 점수 넘으면 커피 삼', ''), (2, 'LEE', '231,050', '', ''), (3, 'AAA', '219,800', '벽돌 장인', ''), (4, 'MIN', '204,300', '', ''), (5, 'YUN', '199,950', '', '')]) + '''
  <div style="text-align: center"><span class="m-btn" style="display: inline-flex; height: 44px; font-size: 15px">Show more games</span></div>
</div>''' + FOOT
boards['MobileHallOfFame'] = ('Phone Hall of Fame, by game', hof, 1500)

# By country: map + list, and the popup as a sheet
WM = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'world-map.json'), encoding='utf-8'))
LAND = ''.join(WM['shapes'].values()) + WM['other']
CTRY = [('kr', 'South Korea', 6, 31, 196), ('jp', 'Japan', 2, 7, 48), ('us', 'United States', 2, 7, 48), ('br', 'Brazil', 1, 7, 48), ('de', 'Germany', 1, 7, 48), ('vn', 'Vietnam', 1, 6, 48)]
def map_card(open_cc=None, k=1, ox=0.0, oy=0.0, h=None):
    pins = ''
    for cc, n, th, sp, pl in CTRY:
        x, y = WM['pins'][cc.upper()]
        sx, sy = x / WM['W'] * k + ox, y / WM['H'] * k + oy
        if not (0 < sx < 1 and 0.06 < sy < 1):
            continue
        on = cc == open_cc
        line = '#b100ff' if on else 'var(--ink)'
        pins += '''<span style="position: absolute; left: %.2f%%; top: %.2f%%; z-index: %d; transform: translate(-50%%, -100%%); display: flex; flex-direction: column; align-items: center"><span style="position: relative; display: block"><span class="t-nat" style="display: block; margin: 0; width: 24px; height: 18px; background: #fff var(--f-%s) center / 100%% 100%% no-repeat; box-shadow: 0 0 0 %s %s"></span>%s</span><span style="display: block; width: 10px; height: 6px; margin-top: %s; background: %s; clip-path: polygon(0 0,100%% 0,50%% 100%%)"></span></span>''' % (
            sx * 100, sy * 100, 999 if on else int(sy * 500), cc, '3px' if on else '1.5px', line,
            ('<span style="position: absolute; top: -9px; right: -12px; min-width: 18px; height: 18px; padding: 0 4px; border: 1.5px solid var(--ink); border-radius: 999px; background: var(--pink); font-size: 11px; font-weight: 800; line-height: 15px; text-align: center">%d</span>' % th) if th else '',
            '3px' if on else '1px', line)
    btn = '<span style="width: 34px; height: 34px; border: 2px solid var(--ink); border-radius: 10px; background: var(--paper); display: flex; align-items: center; justify-content: center; box-shadow: 2px 2px 0 var(--ink); font-size: 18px; font-weight: 800%s">%s</span>'
    return '''<section class="m-card"><div class="m-cap"><span>World map</span><span>Pinch to zoom, drag to move</span></div>
  <div style="position: relative; aspect-ratio: 2 / 1; overflow: hidden; background: #dff4f7">
    <div style="position: absolute; inset: 0; transform-origin: 0 0; transform: translate(%.3f%%, %.3f%%) scale(%s)"><svg aria-hidden="true" viewBox="0 0 %d %d" preserveAspectRatio="none" style="display: block; width: 100%%; height: 100%%"><path d="%s" style="fill: var(--paper); stroke: #b9b4cc; stroke-width: %.2f; stroke-linejoin: round"/></svg></div>
    %s
    <div style="position: absolute; z-index: 1001; left: 8px; bottom: 8px; display: flex; gap: 6px">%s%s%s</div>
  </div></section>''' % (ox * 100, oy * 100, k, WM['W'], WM['H'], LAND, 2.6 / k, pins, btn % ('', '+'), btn % ('; opacity: .4' if k == 1 else '', '−'), btn % ('; opacity: .4' if k == 1 else '', '⤢'))

clist = ''.join('''<div class="m-row" style="grid-template-columns: 30px minmax(0,1fr) 54px 54px">%s<span class="m-name" style="letter-spacing: 0; font-weight: 700">%s<span style="overflow: hidden; text-overflow: ellipsis">%s</span></span><span class="m-num" style="font-weight: 800">%d</span><span class="m-num" style="font-weight: 600">%d</span></div>''' % (
    '<span class="m-chip gold" style="min-width: 22px">1</span>' if i == 0 else '<span style="text-align: center; font-weight: 700">%d</span>' % (i + 1),
    '<span class="t-nat" style="margin: 0; background: #fff var(--f-%s) center / 100%% 100%% no-repeat"></span>' % cc, n, th, sp) for i, (cc, n, th, sp, pl) in enumerate(CTRY))
country = header() + '''<div class="m-wrap" style="padding-bottom: 0"><h1 class="m-h1">Hall of Fame</h1></div>
<div class="m-tabs" style="margin: 12px 16px 0"><span>By game <span class="m-count">17</span></span><span class="on">By country <span class="m-count">6</span></span></div>
<div class="m-wrap">''' + map_card() + '''
  <p class="m-note" style="margin: 8px 2px 12px">The number on a flag is that country's thrones. Tap a flag or a country to see its best in each game.</p>
  ''' + AD + '''
  <div class="m-card" style="margin-top: 12px"><div class="m-cap" style="display: grid; grid-template-columns: 30px minmax(0,1fr) 54px 54px; column-gap: 10px"><span>#</span><span>Country</span><span style="text-align: right">Thrones</span><span style="text-align: right">Top 5</span></div>''' + clist + '''</div>
  <p class="m-note" style="margin: 10px 2px 0">A country holds a throne when a player from there is #1 in a game.</p>
</div>''' + FOOT
boards['MobileHallCountry'] = ('Phone Hall of Fame, by country', country, 1180)

# popup as a sheet: the map zooms (2x) so the flag stays above the sheet
kr = WM['pins']['KR']
k2 = 2; ox2 = 0.5 - kr[0] / WM['W'] * k2; oy2 = 0.36 - kr[1] / WM['H'] * k2
best = [('Maze Escape', 1, 'LEE', '8,240', '출구는 어디'), ('Brick Breaker', 1, 'KJW', '248,600', '이 점수 넘으면 커피 삼'), ('Minesweeper', 1, 'SSH', '9,870', '한 번도 안 찍고 깼음 진짜임'), ('Block Stack', 2, 'KJW', '209,750', '한 줄 차이로 졌다 곧 다시 온다'), ('Snake', 4, 'MIN', '4,310', '꼬리 조심')]
rows = ''.join('''<div class="m-row" style="grid-template-columns: minmax(0,1fr) auto auto auto"><span style="font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">%s</span>%s%s<span class="m-num">%s</span><span class="m-msg">%s</span></div>''' % (g, chip(r), name(i), s, m) for g, r, i, s, m in best)
pop = header() + '''<div class="m-wrap" style="padding-bottom: 0"><h1 class="m-h1">Hall of Fame</h1></div>
<div class="m-tabs" style="margin: 12px 16px 0"><span>By game <span class="m-count">17</span></span><span class="on">By country <span class="m-count">6</span></span></div>
<div class="m-wrap">''' + map_card('kr', k2, max(1 - k2, min(0, ox2)), max(1 - k2, min(0, oy2))) + '''</div>
<div class="m-dim" style="top: 400px; background: rgba(23,20,43,.25)"></div>
<div class="m-sheet" style="padding: 10px 0 16px">
  <div class="m-grab"></div>
  <div style="display: flex; align-items: center; gap: 8px; padding: 0 16px 10px; border-bottom: 1px solid var(--line)"><span class="t-nat" style="margin: 0; width: 24px; height: 18px; background: #fff var(--f-kr) center / 100% 100% no-repeat"></span><b style="font-size: 16px">South Korea</b><span style="flex-grow: 1; font-size: 13px; color: var(--muted)">6 thrones</span><span class="m-ico" style="width: 36px; height: 36px" aria-label="Close">''' + ico('close', 18) + '''</span></div>
  ''' + rows + '''
  <div style="padding: 10px 16px 0; text-align: center"><span class="t-link">Show all 14 games</span></div>
</div>'''
boards['MobileHallCountryPop'] = ('Phone Hall of Fame, a country picked', pop, 844)

# 7. My records ---------------------------------------------------------------------------
recs = [('Block Stack', 'Today', 1, '215,800', '이 점수 넘으면 커피 삼', 'On the throne for 12 min', True),
        ('Snake', 'Yesterday', 4, '4,310', '꼬리 조심', 'Dropped from #3. 180 points to win it back.', False),
        ('Word Hunt', 'Dec 6', 10, '8,450', '턱걸이', 'Hanging on at #10, 60 points ahead of #11', False),
        ('Bubble Shooter', 'Dec 5', 9, '39,800', '색깔은 못 속여', 'Dropped from #8. 1,150 points to win it back.', False),
        ('Brick Breaker', 'Dec 3', 7, '201,400', '', 'Holding #7 for 5 days', False)]
RC = ['''<div class="m-card" style="margin-bottom: 12px; padding: 12px 14px%s"><div style="display: flex; align-items: center; gap: 8px"><b style="flex-grow: 1; font-size: 15px">%s</b><span style="font-size: 12px; color: var(--muted)">%s</span></div>
  <div style="display: flex; align-items: center; gap: 10px; margin-top: 8px">%s<span class="m-num" style="font-size: 18px">%s</span><span style="flex-grow: 1; font-size: 13px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap">%s</span></div>
  <div style="display: flex; align-items: center; gap: 10px; margin-top: 8px"><span style="flex-grow: 1; font-size: 12px; font-weight: 600; color: %s">%s</span><span class="m-btn sm" style="height: 32px; font-size: 13px">Play again</span></div></div>''' % (
    '; background: #fff8dc' if top else '', g, d, chip(r), s, m or 'No message', '#c2185b' if 'Dropped' in st else 'var(--muted)', st) for g, d, r, s, m, st, top in recs]
rc = ''.join(RC[:3]) + '<div style="margin-bottom: 12px">' + AD + '</div>' + ''.join(RC[3:])
myrec = header(user=True) + '''<div class="m-wrap"><h1 class="m-h1">My records</h1><p class="m-sub">Playing as HJK since Dec 8, 2026</p>
  <div style="display: flex; gap: 8px; margin-top: 16px"><div class="m-tile"><b>1</b><span style="font-size: 12px">throne now</span></div><div class="m-tile"><b>6</b><span style="font-size: 12px">in a top 10</span></div><div class="m-tile"><b>14</b><span style="font-size: 12px">games played</span></div></div>
  <div class="m-tabs" role="tablist" aria-label="Sort records" style="margin: 12px 0 16px"><span role="tab" aria-selected="true" class="on">Recent</span><span role="tab" aria-selected="false">Best rank</span><span role="tab" aria-selected="false">A–Z</span></div>
''' + rc + '''<div style="text-align: center; margin-top: 4px"><span class="m-btn" style="display: inline-flex; height: 44px; font-size: 15px">Show 9 more</span></div></div>''' + FOOT
boards['MobileMyRecords'] = ('Phone my records', myrec, 1500)

# 8. Account --------------------------------------------------------------------------------
acct = header(user=True) + '''<div class="m-wrap"><h1 class="m-h1">Account</h1><p class="m-sub">Playing as HJK since Dec 8, 2026</p>
  <div class="m-card" style="margin-top: 16px; padding: 16px">
    <span class="m-label">Profile picture</span>
    <div style="display: flex; align-items: center; gap: 14px"><span class="t-display" style="width: 64px; height: 64px; display: flex; align-items: center; justify-content: center; border: 2px solid var(--ink); border-radius: 14px; background: var(--sun); font-size: 20px">HJK</span><div style="display: flex; flex-direction: column; gap: 8px"><span class="m-btn sm">Upload a picture</span><span class="m-note">JPG, PNG or WebP, up to 5 MB</span></div></div>
  </div>
  <div class="m-card" style="margin-top: 12px; padding: 16px">
    <label class="m-label">Initials <span style="font-weight: 400; color: var(--muted)">3 letters or numbers</span></label><div class="m-input" style="display: flex; align-items: center; font-weight: 800; letter-spacing: .1em">HJK</div>
    <span class="m-label" style="margin-top: 16px">Country</span>
    <div style="display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 700">''' + flag('HJK', 24, 18) + '''South Korea <span style="font-weight: 400; font-size: 12px; color: var(--muted)">set from where you play</span></div>
    <div style="display: flex; align-items: center; gap: 12px; margin-top: 12px"><span style="flex-grow: 1; font-size: 14px">Hide my country<span class="m-note" style="display: block">Shows the question-mark flag everywhere.</span></span><span class="m-switch off" role="switch" aria-checked="false"></span></div>
  </div>
  <div class="m-card" style="margin-top: 12px; padding: 16px">
    <span class="m-label">Sign-in</span><div style="font-size: 14px">Google · member since Dec 8, 2026</div>
    <span class="m-label" style="margin-top: 16px">Emails</span>
    <div style="display: flex; align-items: center; gap: 12px"><span style="flex-grow: 1">When someone beats my record</span><span class="m-switch" role="switch" aria-checked="true"></span></div>
    <div style="display: flex; align-items: center; gap: 12px; margin-top: 12px"><span style="flex-grow: 1">When a new game opens</span><span class="m-switch off" role="switch" aria-checked="false"></span></div>
  </div>
  <span class="m-btn ink" style="margin-top: 16px">Save</span></div>''' + FOOT
boards['MobileAccount'] = ('Phone account', acct, 1300)

# 9. Gift shop and my items -------------------------------------------------------------------
TPL = [('Classic', 'Free for everyone', '#ffd23f', '#17142b', '#ff3d8b'), ('Neon', '$0.99', '#17142b', '#ff3d8b', '#2ee6d6'),
       ('Gold', '$0.99', 'linear-gradient(135deg,#fff6cf,#ffd23f 42%,#d99a00)', '#17142b', '#17142b'), ('Sweet', '$0.99', '#ffd6e7', '#17142b', '#ff3d8b'),
       ('Pixel', '$0.99', '#2ee6d6', '#17142b', '#7b5cff'), ('Comic', '$0.99', '#ffffff', '#17142b', '#ffd23f')]
def tpl_tile(n, sub, bg, fg, acc, action):
    return '''<div style="display: flex; flex-direction: column; gap: 6px"><div style="aspect-ratio: 1.91; border: 2px solid var(--ink); border-radius: 10px; background: %s; color: %s; padding: 8px; display: grid; grid-template-columns: 1fr 1fr; gap: 6px; align-items: center"><span style="font-family: var(--display); font-size: 18px; line-height: 1">HJK</span><span style="height: 70%%; border-radius: 4px; background: %s"></span></div><div style="display: flex; align-items: center; gap: 6px; min-height: 28px"><b style="flex-grow: 1; font-size: 14px">%s</b>%s</div><span style="font-size: 12px; color: var(--muted)">%s</span></div>''' % (bg, fg, acc, n, action, sub)
shop_tiles = ''.join(tpl_tile(n, p, bg, fg, a, '' if p.startswith('Free') else '<span class="m-btn sm" style="height: 28px; font-size: 12px; padding: 0 10px">Buy</span>') for n, p, bg, fg, a in TPL)
shop = header() + '''<div class="m-wrap"><h1 class="m-h1" style="display: flex; align-items: center; gap: 8px">Gift Shop<span style="display: inline-flex; height: 22px; padding: 0 8px; align-items: center; border-radius: 999px; background: var(--pink); font-family: var(--font-ui); font-size: 11px; font-weight: 800">New</span></h1><p class="m-sub">Dress up your rank card. Buy once, keep forever.</p>
  <div class="m-card" style="margin-top: 16px; padding: 16px; background: var(--sun); box-shadow: 4px 4px 0 var(--ink)"><b style="font-size: 13px">Launch pack</b><div class="t-display" style="font-size: 22px; margin-top: 2px">3 card templates</div><p style="margin: 4px 0 12px; font-size: 13px">Neon, Gold and Sweet</p><div style="display: flex; align-items: center; gap: 10px"><span class="m-btn ink sm">Buy the pack · $1.99</span><s style="font-size: 13px; color: var(--muted)">$2.97</s></div></div>
  <div class="m-tabs" role="tablist" aria-label="Sort items" style="margin: 12px 0 16px"><span role="tab" aria-selected="true" class="on">Popular</span><span role="tab" aria-selected="false">New</span></div>
  <h2 class="m-h2">Card templates</h2>
  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px 12px; margin-top: 12px">''' + shop_tiles + '''</div>
  <div style="margin-top: 16px">''' + AD + '''</div>
  <h2 class="m-h2" style="margin-top: 24px">Message stamps</h2>
  <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 12px">''' + ''.join('<div class="m-card" style="padding: 10px; text-align: center"><span class="t-display" style="display: block; font-size: 18px">%s</span><span style="font-size: 12px; color: var(--muted)">$0.49</span></div>' % s for s in ['GG', 'Rematch', 'No. 1']) + '''</div>
  <h2 class="m-h2" style="margin-top: 24px">Packs</h2>
  <div style="margin-top: 12px; height: 88px; border: 2px dashed var(--line); border-radius: 16px; background: repeating-linear-gradient(45deg,#efecf9 0 10px,#e4e0f3 10px 20px); display: flex; align-items: center; justify-content: center"><span style="height: 30px; padding: 0 12px; display: inline-flex; align-items: center; border: 2px solid var(--ink); border-radius: 999px; background: var(--paper); font-size: 14px; font-weight: 800">Coming soon</span></div></div>''' + FOOT
boards['MobileGiftShop'] = ('Phone gift shop', shop, 1640)

own = [('Classic', 'Owned', '#ffd23f', '#17142b', '#ff3d8b', 'Use'), ('Neon', 'In use', '#17142b', '#ff3d8b', '#2ee6d6', None), ('Gold', 'Owned', 'linear-gradient(135deg,#fff6cf,#ffd23f 42%,#d99a00)', '#17142b', '#17142b', 'Use'), ('Sweet', 'Owned', '#ffd6e7', '#17142b', '#ff3d8b', 'Use')]
items_tiles = ''.join(tpl_tile(n, 'Owned', bg, fg, a, ('<span class="m-btn sm" style="height: 28px; font-size: 12px; padding: 0 10px">%s</span>' % act) if act else '<span style="font-size: 12px; font-weight: 800; color: #1a8f5a">In use</span>') for n, st, bg, fg, a, act in own)
items = header(user=True) + '''<div class="m-wrap"><h1 class="m-h1">My items</h1><p class="m-sub">Your templates and stamps.</p>
  <div class="m-card" style="margin-top: 16px"><div class="m-cap"><span>Your card now</span><span>Neon template, GG stamp</span></div><div style="padding: 12px">''' + mini_card(msg='Beat this if you can GG', cls=' neon') + '''</div><div style="padding: 0 12px 12px"><span class="m-btn sm" style="display: inline-flex">Share my rank</span></div></div>
  <h2 class="m-h2" style="margin-top: 24px">Card templates</h2><p class="m-sub">One template is in use at a time</p>
  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px 12px; margin-top: 12px">''' + items_tiles + '''</div>
  <div style="margin-top: 16px">''' + AD + '''</div>
  <h2 class="m-h2" style="margin-top: 24px">Purchases</h2>
  <div class="m-card" style="margin-top: 12px">''' + ''.join('<div class="m-row" style="grid-template-columns: minmax(0,1fr) auto"><span><b style="display: block; font-size: 14px">%s</b><span style="font-size: 12px; color: var(--muted)">%s</span></span><span class="m-num">%s</span></div>' % r for r in [('Rematch stamp', 'Dec 8, 2026', '$0.49'), ('GG stamp', 'Dec 5, 2026', '$0.49'), ('Launch pack', 'Dec 3, 2026', '$1.99')]) + '''</div></div>''' + FOOT
boards['MobileMyItems'] = ('Phone my items', items, 1500)

contact = header() + '''<div class="m-wrap"><h1 class="m-h1">Contact</h1><p class="m-sub">Questions, problems or ideas. We read every message and reply by email.</p>
  <div class="m-card" style="margin-top: 16px; padding: 16px">
    <label class="m-label">What is it about?</label>
    <div class="m-input" style="display: flex; align-items: center; justify-content: space-between">Something is not working''' + ico('down', 18) + '''</div>
    <label class="m-label" style="margin-top: 14px">Subject</label>
    <div class="m-input" style="display: flex; align-items: center; overflow: hidden; white-space: nowrap">Sound keeps playing after I leave</div>
    <label class="m-label" style="margin-top: 14px">Your email</label>
    <div class="m-input" style="display: flex; align-items: center">hjk@example.com</div>
    <p class="m-note" style="margin: 6px 0 0">We only use it to reply to you.</p>
    <label class="m-label" style="margin-top: 14px">Message</label>
    <div class="m-input" style="height: 160px; padding: 12px 14px; line-height: 1.5">The sound in Block Stack keeps playing after I leave the game page.</div>
    <p class="m-note" style="margin: 6px 0 0; text-align: right">66/2000</p>
    <span class="m-btn ink" style="margin-top: 12px">Send message</span>
    <p class="m-note" style="margin: 10px 0 0">Most replies go out within a few days.</p>
  </div>
  <div class="m-card" style="margin-top: 12px; padding: 16px; font-size: 14px; line-height: 1.5">
    <b class="t-display" style="display: block; margin-bottom: 8px; font-size: 20px; font-weight: 400">Quicker ways</b>
    <p style="margin: 0"><b>Lost your account?</b> Open <span class="t-link">Log in</span> and choose Find your account.</p>
    <p style="margin: 8px 0 0"><b>A rude message or a strange score?</b> Report it from the record on its game's ranking.</p>
  </div>
</div>''' + FOOT
boards['MobileContact'] = ('Phone contact', contact, 1200)

# 10. Shared record page (/r/code) ----------------------------------------------------------
record = header() + '''<div class="m-wrap">
  <div style="border: 2px solid var(--ink); border-radius: 16px; overflow: hidden; box-shadow: 4px 4px 0 var(--ink)">''' + mini_card(cta=True) + '''</div>
  <div style="display: flex; align-items: center; gap: 8px; margin-top: 16px"><span class="m-chip gold">#1</span><b style="font-size: 16px">Block Stack champion</b></div>
  <div style="display: flex; align-items: center; gap: 12px; margin-top: 8px">''' + flag('HJK', 30, 22) + '''<span class="t-display" style="font-size: 36px; line-height: 1">HJK</span><span class="m-num" style="margin-left: auto; font-size: 20px">215,800</span></div>
  <p class="m-note" style="margin: 6px 0 0">Rank verified by tagthetop.com · set today at 14:20</p>
  <span class="m-btn ink" style="margin-top: 16px; background: var(--pink); color: var(--ink); box-shadow: 4px 4px 0 var(--ink)">Beat this record</span>
  <span class="m-btn" style="margin-top: 10px">See the Block Stack ranking</span>
  <div class="m-card" style="margin-top: 24px"><div class="m-cap"><span>Block Stack now</span><span>Top 5</span></div>''' + rank_rows([(1, 'HJK', '215,800', '이 점수 넘으면 커피 삼', ''), (2, 'PHT', '212,300', '선영아 사랑해', ''), (3, 'KJW', '209,750', '', ''), (4, 'YUN', '198,400', '', ''), (5, 'LEE', '187,950', '', '')]) + '''</div>
  <div style="margin-top: 24px">''' + AD + '''</div></div>''' + FOOT
boards['MobileMenu'] = (boards['MobileMenu'][0], '<div style="flex: none">' + header(drop=True) + HOME_BODY + '</div>', 844)
boards['MobileMenuUser'] = (boards['MobileMenuUser'][0], '<div style="flex: none">' + header(user=True, drop=True) + HOME_BODY + '</div>', 844)
boards['MobileRecord'] = ('Phone shared record page', record, 1320)

# Board heights fit the content: MEASURE=1 writes the pages without a fixed height so a browser can
# measure them into mobile-heights.json; a normal run uses those heights.
HFILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mobile-heights.json')
FIT = json.load(open(HFILE)) if os.path.exists(HFILE) else {}
FIXED = ('MobileMenu', 'MobileMenuUser', 'MobilePlay', 'MobilePlayRotate', 'MobileGameOver', 'MobileSignUp', 'MobileShare', 'MobileHallCountryPop')
for k, (title, body, h) in boards.items():
    if k not in FIXED:
        h = 0 if os.environ.get('MEASURE') else FIT.get(k, h)
    rel = k in ('MobileGameOver', 'MobileSignUp', 'MobileShare', 'MobileHallCountryPop', 'MobileMenu', 'MobileMenuUser')
    open(os.path.join(P, k + '.dc.html'), 'w', encoding='utf-8').write(page(title, body, h, rel))
print('written', len(boards))
