# Builds web/admin-traffic.html from the Members page shell, and the canvas board's main area.
# python3 design/tools/traffic_page.py
import re, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def tile(key, label, value, sub=''):
    return ('          <div class="t-ttile" data-tt="%s"><span class="t-ttile-l">%s</span><span class="t-display t-ttile-v" data-tv>%s</span><span class="t-ttile-s" data-ts>%s</span></div>\n'
            % (key, label, value, sub))

def box(title, attr, head, rows, note=''):
    return ('          <section class="t-tbox" %s>\n            <h2>%s</h2>\n            <div class="t-trow t-trow-h">%s</div>\n            <div data-trows>%s</div>\n%s          </section>\n'
            % (attr, title, head, rows, ('            <p class="t-tnote">%s</p>\n' % note) if note else ''))

def row(*cells):
    return '<div class="t-trow">' + ''.join('<span>%s</span>' % c for c in cells) + '</div>'

SAMPLE_BARS = [(5, 'Dec 5'), (8, 'Dec 6'), (6, 'Dec 7'), (11, 'Dec 8'), (9, 'Dec 9'), (14, 'Dec 10'), (12, 'Dec 11')]

def bars(sample):
    top = max(v for v, _ in sample) or 1
    return ''.join('<div class="t-tbar"%s><span class="t-tbar-n">%d</span><span class="t-tbar-b" style="height: %d%%"></span><span class="t-tbar-d">%s</span></div>'
                   % (' data-today' if i == len(sample) - 1 else '', v, max(2, round(v * 100 / top)), d) for i, (v, d) in enumerate(sample))

def main(sample=True):
    S = sample
    return '''    <main style="flex-grow: 1; min-width: 0; box-sizing: border-box; padding: 36px 40px 56px">
      <div data-traffic style="max-width: 1080px; display: flex; flex-direction: column; gap: 20px">
        <div>
          <h1 class="t-display" style="margin: 0; font-size: 30px; line-height: 1.05">Traffic</h1>
          <p data-tsummary style="margin: 6px 0 0; font-size: 14px; color: var(--muted)">''' + ('Last 7 days, Dec 5 to Dec 11. Days run on Korea time.' if S else 'Loading…') + '''</p>
        </div>
        <div role="group" aria-label="Time range" style="display: flex; flex-wrap: wrap; gap: 8px">
          <button type="button" class="t-chipbtn" data-trange="1" aria-pressed="false">Today</button>
          <button type="button" class="t-chipbtn" data-trange="7" aria-pressed="true">7 days</button>
          <button type="button" class="t-chipbtn" data-trange="30" aria-pressed="false">30 days</button>
          <button type="button" class="t-chipbtn" data-trange="90" aria-pressed="false">90 days</button>
        </div>
        <p data-tempty hidden class="t-tempty">No visits counted in this range yet. Counting started on Dec 11, 2026.</p>
        <div class="t-ttiles">
''' + tile('visitors', 'Visitors', '65' if S else '–', 'Once a day per browser') \
    + tile('pageviews', 'Page views', '212' if S else '–', '3.3 per visitor' if S else '') \
    + tile('plays', 'Game starts', '148' if S else '–', '2.3 per visitor' if S else '') \
    + tile('records', 'Records registered', '31' if S else '–', '21% of game starts' if S else '') \
    + tile('members', 'New members', '9' if S else '–', '14% of visitors' if S else '') \
    + tile('shared', 'Plays from shared links', '22' if S else '–', '1.4 per record-page view (16 views)' if S else '') + '''        </div>
        <section class="t-tbox">
          <h2>Visitors per day</h2>
          <div class="t-tbars" data-tbars>''' + (bars(SAMPLE_BARS) if S else '') + '''</div>
        </section>
        <div class="t-tgrid2">
''' + box('Pages', 'data-tbox="pages"', '<span>Page</span><span>Views</span>',
          (row('Home', '74') + row('Block Stack', '41') + row('2048', '33') + row('Record pages (shared links)', '16') + row('Hall of Fame', '12')) if S else '') \
    + box('Games', 'data-tbox="games"', '<span>Game</span><span>Starts</span><span>From links</span><span>Records</span>',
          (row('Tower Building', '52', '9', '11') + row('Radius Raid', '41', '7', '8') + row('2048', '33', '4', '9') + row('Block Stack', '22', '2', '3')) if S else '') + '''        </div>
        <div class="t-tgrid3">
''' + box('Where visitors came from', 'data-tbox="sources"', '<span>Source</span><span>Visitors</span>',
          (row('Direct or unknown', '31') + row('Shared record links', '16') + row('t.co (X)', '9') + row('facebook.com', '6') + row('google.com', '3')) if S else '') \
    + box('Countries', 'data-tbox="countries"', '<span>Country</span><span>Visitors</span>',
          (row('<span class="t-nat" style="background-image: url(flags/kr.svg)"></span>South Korea', '48') + row('<span class="t-nat" style="background-image: url(flags/us.svg)"></span>United States', '9') + row('<span class="t-nat" style="background-image: url(flags/jp.svg)"></span>Japan', '5') + row('<span class="t-nat" style="background-image: url(flags/zz.svg)"></span>Unknown', '3')) if S else '') \
    + box('Devices', 'data-tbox="devices"', '<span>Device</span><span>Visitors</span>',
          (row('Desktop', '41') + row('Mobile', '22') + row('Tablet', '2')) if S else '') + '''        </div>
        <p class="t-tnote" style="max-width: 760px">Counted without cookies. Each page sends one hit when it opens; a browser counts as one visitor a day, by a code made from its address and browser that changes every day and is deleted after two days. Signed-in admins and bots are not counted. Records and new members come from their own lists, without admins.</p>
      </div>
    </main>
'''

CSS = '''.ttt .t-ttiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}
.ttt .t-ttile{display:flex;flex-direction:column;gap:4px;padding:16px 18px;background:var(--paper);border:2px solid var(--ink);border-radius:16px}
.ttt .t-ttile-l{font-size:13px;font-weight:700}
.ttt .t-ttile-v{font-size:34px;line-height:1.05;font-variant-numeric:tabular-nums}
.ttt .t-ttile-s{min-height:18px;font-size:12px;color:var(--muted)}
.ttt .t-ttile[data-tt="shared"]{background:var(--mint)}
.ttt .t-ttile[data-tt="shared"] .t-ttile-s{color:var(--ink)}
.ttt .t-tbox{display:flex;flex-direction:column;gap:10px;padding:20px 22px;background:var(--paper);border:2px solid var(--ink);border-radius:16px;min-width:0}
.ttt .t-tbox h2{margin:0;font-size:16px;font-weight:800}
.ttt .t-tgrid2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:20px;align-items:start}
.ttt .t-tgrid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;align-items:start}
.ttt .t-trow{display:grid;grid-template-columns:minmax(0,1fr) 64px;align-items:center;gap:8px;min-height:30px;border-top:1px solid var(--line);font-size:13px}
.ttt .t-trow>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:flex;align-items:center;gap:8px}
.ttt .t-trow>span:not(:first-child){justify-content:flex-end;font-weight:700;font-variant-numeric:tabular-nums}
.ttt .t-trow-h{min-height:24px;border-top:0;font-size:12px;font-weight:600;color:var(--muted)}
.ttt .t-trow-h>span:not(:first-child){font-weight:600}
.ttt [data-tbox="games"] .t-trow{grid-template-columns:minmax(0,1fr) 56px 76px 64px}
.ttt .t-tnote{margin:0;font-size:12px;line-height:1.55;color:var(--muted)}
.ttt .t-tempty{margin:0;padding:12px 16px;border:2px dashed var(--line);border-radius:12px;background:var(--paper);font-size:13px}
.ttt .t-tbars{display:flex;align-items:stretch;gap:6px;height:180px}
.ttt .t-tbar{flex:1 1 0;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px}
.ttt .t-tbar-n{font-size:12px;font-weight:700;font-variant-numeric:tabular-nums}
.ttt .t-tbar-b{width:100%;max-width:48px;min-height:2px;background:var(--violet);border:2px solid var(--ink);border-radius:6px 6px 0 0;box-sizing:border-box}
.ttt .t-tbar[data-today] .t-tbar-b{background:var(--pink)}
.ttt .t-tbar-d{font-size:11px;color:var(--muted);white-space:nowrap}
.ttt .t-tbars[data-dense] .t-tbar-n{display:none}
.ttt .t-tbars[data-dense] .t-tbar-d{overflow:visible}
'''

if __name__ == '__main__':
    src = open(os.path.join(ROOT, 'web/admin-members.html'), encoding='utf-8').read()
    i = src.index('    <main '); j = src.index('    </main>\n') + len('    </main>\n')
    page = src[:i] + main(False) + src[j:]
    page = page.replace('<title>Members: TagTheTop admin</title>', '<title>Traffic: TagTheTop admin</title>')
    page = page.replace('<a href="admin-members.html" aria-current="page">Members</a>', '<a href="admin-members.html">Members</a>\n      <a href="admin-traffic.html" aria-current="page">Traffic</a>')
    page = page.replace('min-height: 1100px', 'min-height: 900px')
    open(os.path.join(ROOT, 'web/admin-traffic.html'), 'w', encoding='utf-8').write(page)
    # the menu item on every other admin page
    for f in os.listdir(os.path.join(ROOT, 'web')):
        if f.startswith('admin') and f.endswith('.html') and f != 'admin-traffic.html':
            p = os.path.join(ROOT, 'web', f); s = open(p, encoding='utf-8').read()
            if 'admin-traffic.html' in s: continue
            s2 = re.sub(r'(\n(\s*)<a href="admin-members\.html"( aria-current="page")?>Members</a>)', r'\1\n\2<a href="admin-traffic.html">Traffic</a>', s, count=1)
            assert s2 != s, f
            open(p, 'w', encoding='utf-8').write(s2)
    css = os.path.join(ROOT, 'web/styles.css'); s = open(css, encoding='utf-8').read()
    if '.t-ttiles' not in s: open(css, 'w', encoding='utf-8').write(s.rstrip('\n') + '\n' + CSS)
    print('ok')
