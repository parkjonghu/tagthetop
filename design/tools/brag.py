# Rank highlight ("brag line") boards for the share page: the player picks world rank or country rank for the card.
# Run after restyle.py: python3 tools/brag.py ttt/project
import os, re, sys
P = sys.argv[1]
rd = lambda n: open(os.path.join(P, n), encoding='utf-8').read()
def wr(n, s): open(os.path.join(P, n), 'w', encoding='utf-8').write(s)
def one(s, a, b):
    assert s.count(a) == 1, (a[:80], s.count(a)); return s.replace(a, b)

FLAG = lambda cc: '<span class="t-nat" role="img" aria-label="South Korea" style="background-image: var(--f-%s)"></span>' % cc
EM = ' width: .8em; height: .56em; margin-right: .14em; border-radius: .05em; vertical-align: .08em'

SNS = lambda k, rule: ','.join('.ttt.t-share[data-sns="%s"] %s,.ttt.t-share:not([data-sns]):has(#sns-pick option[value="%s"]:checked) %s' % (s, k, s, k) for s in ('instagram', 'tiktok')) + '{' + rule + '}'
CSS = ('.ttt .c-brag{margin-top:2.6cqw;align-self:flex-start;display:inline-flex;align-items:center;gap:1.4cqw;background:#fff;padding:1.3cqw 2.4cqw;font-size:4.4cqw;font-weight:800;line-height:1;white-space:nowrap;box-shadow:.8cqw .8cqw 0 #17142b}\n'
       '.ttt .c-brag .t-nat{width:1.25em;height:.875em;border-radius:.08em;vertical-align:0}\n'
       '.ttt .c-brag + .c-game{margin-top:2cqw;font-size:3cqw}\n'
       + SNS('.c-brag', 'order:2;margin-top:4cqw;font-size:6cqw;padding:1.8cqw 3.2cqw') + '\n'
       + SNS('.c-brag + .c-game', 'order:2;margin-top:2.4cqw;font-size:4.2cqw') + '\n'
       '.ttt .t-rksel{width:auto;height:40px;padding:0 10px 0 12px;font-size:16px;font-weight:800}\n'
       '.ttt .t-rk{position:relative;display:inline-flex;cursor:pointer}\n'
       '.ttt .t-rk input{position:absolute;opacity:0;width:1px;height:1px;margin:0}\n'
       '.ttt .t-rk > span{display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 12px;box-sizing:border-box;border:2px solid var(--ink);border-radius:999px;background:var(--paper);font-size:14px;font-weight:700;white-space:nowrap}\n'
       '.ttt .t-rk input:checked + span{background:var(--sun);box-shadow:3px 3px 0 var(--ink)}\n'
       '.ttt .t-rk input:focus-visible + span{outline:3px solid var(--violet);outline-offset:2px}\n')
def addcss(s): return s.replace('</style>', CSS + '</style>', 1)

def card(brag, flag, label):
    sticker = '<span class="c-brag">%s%s</span>\n                ' % (FLAG('kr') if flag else '', brag)
    return '''<div class="t-frame" role="img" aria-label="%s">
            <div class="t-card-in">
              <div class="c-left">
                <span class="c-brand">tagthetop.com, rank verified</span>
                %s<span class="c-game">Block Stack</span>
                <span class="c-id"><span class="c-ini" style="white-space: nowrap"><span class="t-nat" role="img" aria-label="South Korea" style="background-image: var(--f-kr);%s"></span>HJK</span><span class="c-score">168,900</span></span>
              </div>
              <span class="c-msg">이 점수 넘으면 커피 삼</span>
            </div>
          </div>''' % (label, sticker, EM)

# --- the card with each choice ---
for src, dst, title, brag, flag in [
        ('ShareFacebook.dc.html', 'BragFacebook.dc.html', 'Rank card, world rank', '#47 worldwide', False),
        ('ShareInstagram.dc.html', 'BragInstagram.dc.html', 'Rank card, country rank', '#2 in Korea', True)]:
    s = rd(src)
    i = s.index('<div class="t-frame"'); j = s.index('</div>\n</x-dc>')
    s = s[:i] + card(brag, flag, 'Rank card: %s, Block Stack, HJK 168,900, message 이 점수 넘으면 커피 삼' % brag) + '\n' + s[j:]
    s = re.sub(r'<title>[^<]*</title>', '<title>%s</title>' % title, s, 1)
    wr(dst, addcss(s))

# --- record popup: pick the rank the card shows ---
s = rd('GameOver.dc.html')
s = one(s, 'transform: rotate(-3deg)">New record</span>', 'transform: rotate(-3deg)">Personal best</span>')
s = one(s, 'font-variant-numeric: tabular-nums">215,800</span>', 'font-variant-numeric: tabular-nums">168,900</span>')
s = one(s, '<div style="display: flex; align-items: baseline; justify-content: space-between; gap: 16px">\n            <span class="t-display" style="font-size: 42px',
        '<div style="display: flex; align-items: center; gap: 16px">\n            <span class="t-display" style="font-size: 42px')
s = one(s, '''<span style="font-size: 14px; color: var(--muted); text-align: right">Beats <b style="color: var(--ink)">PHT</b>'s 212,300 by 3,500</span>''',
        '''<select class="t-input t-rksel" aria-label="Rank on your card">
              <option value="world" selected>#47 worldwide</option>
              <option value="country">#2 in Korea</option>
            </select>''')
s = re.sub(r'<title>[^<]*</title>', '<title>Record popup, rank on the card</title>', s, 1)
wr('BragPopup.dc.html', addcss(s))
print('ok')
