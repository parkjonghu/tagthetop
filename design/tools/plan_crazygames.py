# Business-plan board "12-1 참고 · CrazyGames의 초기 성장": a bar chart of CrazyGames' yearly gross margin
# and net profit from its Belgian filings (Maxflow BV), with a table and what it means for our forecast.
#   python3 design/tools/plan_crazygames.py <plan canvas project dir>
import json, os, sys
P = sys.argv[1]
# period, year label, gross margin, net profit (EUR 10k = 만 유로), note
D = [('1~2년차', "'14–15", 23.2, 13.1), ('3년차', "'16", 8.6, 5.0), ('4년차', "'17", 77.0, 45.5), ('5년차', "'18", 229.7, 181.7),
     ('6년차', "'19", 284.6, 229.9), ('7년차', "'20", 245.1, 184.5), ('8년차', "'21", 575.6, 456.9), ('9년차', "'22", 848.5, 701.5)]
# Shown in US dollars (2026-12-14): each year at that year's average dollars per euro (FRED AEXUSEU).
# The first period runs Apr 2014 to Dec 2015, so it takes 9 months of 2014 and 12 of 2015.
RATE = {"'14–15": (9 * 1.3297 + 12 * 1.1096) / 21, "'16": 1.1072, "'17": 1.1301, "'18": 1.1817, "'19": 1.1194,
        "'20": 1.1410, "'21": 1.1830, "'22": 1.0534}
D = [(yr, lab, gm * RATE[lab], np_ * RATE[lab]) for yr, lab, gm, np_ in D]
C1, C2 = '#257de0', '#f47230'   # checked with the dataviz palette validator (light surface)
H, TOP = 280, 900               # plot height in px, axis top in 만 달러
px = lambda v: max(2, round(v * H / TOP))
fmt = lambda v: str(int(v + 0.5)) if v >= 100 else ('%.1f' % v)
LABEL = {i: str(int(D[i][2] + 0.5)) for i in (2, 3, 7)}   # a few direct labels, not every bar

grid = ''.join('<div style="position: absolute; left: 0; right: 0; bottom: %dpx; border-top: 1px solid var(--border-subtle)"><span style="position: absolute; left: 0; top: -8px; font-size: 11px; color: var(--text-secondary); background: var(--bg-panel); padding-right: 6px; font-variant-numeric: tabular-nums">%s</span></div>'
               % (round(v * H / TOP), ('%d' % v) if v else '0') for v in (0, 300, 600, 900))
bars = ''
for i, (yr, lab, gm, np_) in enumerate(D):
    tip = '%s (%s): 매출총이익 %s만 달러, 순이익 %s만 달러' % (yr, lab, fmt(gm), fmt(np_))
    bars += ('<div title="%s" style="flex: 1 1 0; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%%; position: relative">'
             '%s<div style="display: flex; align-items: flex-end; gap: 2px"><span style="width: 20px; height: %dpx; background: %s; border-radius: 4px 4px 0 0"></span><span style="width: 20px; height: %dpx; background: %s; border-radius: 4px 4px 0 0"></span></div></div>'
             % (tip, ('<span style="font-size: 12px; font-weight: 600; margin-bottom: 4px; font-variant-numeric: tabular-nums">%s</span>' % LABEL[i]) if i in LABEL else '', px(gm), C1, px(np_), C2))
axis = ''.join('<span style="flex: 1 1 0; text-align: center; font-size: 12px; line-height: 1.35"><b style="font-weight: 600">%s</b><br><span style="color: var(--text-secondary)">%s</span></span>' % (yr, lab) for yr, lab, _, _ in D)
rows = ''.join('<span style="padding: 4px 0; border-top: 1px solid var(--border%s)">%s <span style="color: var(--text-secondary)">%s</span></span><span style="padding: 4px 0; border-top: 1px solid var(--border%s); text-align: right; font-variant-numeric: tabular-nums">%s</span><span style="padding: 4px 0; border-top: 1px solid var(--border%s); text-align: right; font-variant-numeric: tabular-nums">%s</span>'
               % (s, yr, lab, s, fmt(gm), s, fmt(np_)) for (yr, lab, gm, np_), s in zip(D, [''] + ['-subtle'] * 7))
Y4, Y9 = str(round(102 * RATE["'17"])), '{:,}'.format(round(1249 * RATE["'22"]))   # company figures, euros converted
NP_LO, NP_HI = fmt(D[1][3]), fmt(D[0][3])
dot = lambda c: '<span style="display: inline-block; width: 10px; height: 10px; border-radius: 2px; background: %s; margin-right: 6px"></span>' % c

html = '''<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<title>TagTheTop 사업계획서 — 참고: CrazyGames의 초기 성장</title>
<script src="./support.js"></script>
<link rel="stylesheet" href="ds/alfredimageworksdesignsystem_a98d82/tokens.css">
<link rel="stylesheet" href="ds/alfredimageworksdesignsystem_a98d82/components/bundle.css">
</head>
<body>
<x-dc>
<helmet>
<style>
body{margin:0}
</style>
</helmet>
<div style="width: 1280px; height: 720px; box-sizing: border-box; padding: 56px 72px; background: var(--bg-panel); color: var(--text-primary); font-family: var(--font-ui); word-break: keep-all; display: flex; flex-direction: column; gap: 22px">
  <div style="display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 16px; border-bottom: 1px solid var(--border)">
    <h1 style="margin: 0; font-size: 32px; font-weight: 700">참고: CrazyGames의 초기 성장</h1>
    <span style="font-family: var(--font-mono); font-size: 14px; color: var(--text-secondary)">TagTheTop 사업계획서 · 11-1</span>
  </div>
  <div style="display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: 44px; flex-grow: 1">
    <section style="display: flex; flex-direction: column">
      <h2 style="margin: 0 0 4px; font-size: 19px; font-weight: 600">4년차부터 이익이 급하게 늘었다</h2>
      <div style="display: flex; gap: 18px; align-items: center; font-size: 13px; margin-bottom: 14px"><span>''' + dot(C1) + '''매출총이익</span><span>''' + dot(C2) + '''순이익</span><span style="color: var(--text-secondary)">단위 만 달러</span></div>
      <div role="img" aria-label="CrazyGames 연도별 매출총이익과 순이익 막대그래프. 오른쪽 표에 같은 숫자가 있다." style="position: relative; height: ''' + str(H) + '''px; padding-left: 34px">
        <div style="position: absolute; inset: 0">''' + grid + '''</div>
        <div style="position: relative; display: flex; align-items: flex-end; height: 100%">''' + bars + '''</div>
      </div>
      <div style="display: flex; padding-left: 34px; margin-top: 6px">''' + axis + '''</div>
      <div style="display: grid; grid-template-columns: 64px minmax(0, 1fr); column-gap: 12px; margin-top: 16px; font-size: 13px; line-height: 1.55">
        <span style="padding: 5px 0; border-top: 1px solid var(--border); font-weight: 600">4년차</span><span style="padding: 5px 0; border-top: 1px solid var(--border)">매출 ''' + Y4 + '''만 달러, 전년 대비 100% 성장</span>
        <span style="padding: 5px 0; border-top: 1px solid var(--border-subtle); font-weight: 600">5년차</span><span style="padding: 5px 0; border-top: 1px solid var(--border-subtle)">월 이용자 1,000만 명 이상, 직원 4명</span>
        <span style="padding: 5px 0; border-top: 1px solid var(--border-subtle); font-weight: 600">9년차</span><span style="padding: 5px 0; border-top: 1px solid var(--border-subtle)">매출 ''' + Y9 + '''만 달러. 이듬해 월 이용자 약 3,000만 명, 직원 26명</span>
      </div>
    </section>
    <section>
      <h2 style="margin: 0 0 6px; font-size: 19px; font-weight: 600">연도별 숫자</h2>
      <div style="display: grid; grid-template-columns: minmax(0, 1fr) 88px 72px; column-gap: 12px; font-size: 13px; line-height: 1.5">
        <span style="padding: 4px 0; font-size: 12px; color: var(--text-secondary)">창업 후</span><span style="padding: 4px 0; font-size: 12px; color: var(--text-secondary); text-align: right">매출총이익</span><span style="padding: 4px 0; font-size: 12px; color: var(--text-secondary); text-align: right">순이익</span>
        ''' + rows + '''
      </div>
      <h2 style="margin: 16px 0 6px; font-size: 19px; font-weight: 600">우리 계획과 견주면</h2>
      <div style="font-size: 13px; line-height: 1.65">첫 3년의 순이익은 연 ''' + NP_LO + '''만~''' + NP_HI + '''만 달러였다. 우리 기준 시나리오의 3년차 우리 몫 12.9만 달러(12쪽)와 같은 자릿수다.<br>CrazyGames는 2014년에 0에서 시작했고, 5년차에도 직원은 4명이었다. 작은 팀으로 이 규모까지 갈 수 있다는 근거다. 우리는 여기에 공유 링크 유입을 더한다.</div>
      <p style="margin: 10px 0 0; font-size: 12px; line-height: 1.6; color: var(--text-secondary)">운영 법인 Maxflow BV의 벨기에 공시 기준. 2021년까지는 매출을 공시하지 않아 매출총이익(매출에서 외부 비용을 뺀 값)으로 본다. 1~2년차는 2014년 4월부터 2015년 말까지 한 회계 기간이다. 이용자와 직원 수, 4년차 매출은 회사 보도자료(2018년 10월)와 Google 사례 글(2023년) 기준. 유로는 해마다의 연평균 환율로 달러로 바꿨다(미국 연준 FRED, 1~2년차는 두 해의 가중 평균 약 1.20).</p>
    </section>
  </div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1280,"height":720}}'>
class Component extends DCLogic {
  renderVals() { return {}; }
}
</script>
</body>
</html>
'''
open(os.path.join(P, 'PlanCrazy.dc.html'), 'w', encoding='utf-8').write(html)

# canvas: put it right after 12 재무 전망 and move the later boards down
cp = os.path.join(P, 'canvas.json'); c = json.load(open(cp, encoding='utf-8')); b = c['boards']
if 'PlanCrazy.dc.html' not in b:
    y = b['PlanForecast.dc.html']['y'] + 840
    for k, v in b.items():
        if v['y'] >= y: v['y'] += 840
    b['PlanCrazy.dc.html'] = {'h': 720, 'title': '12-1 참고 · CrazyGames의 초기 성장 (법인 공시 기준 그래프)', 'w': 1280, 'x': 0, 'y': y}
    c['order'].insert(c['order'].index('PlanForecast.dc.html') + 1, 'PlanCrazy.dc.html')
    open(cp, 'w', encoding='utf-8').write(json.dumps(c, ensure_ascii=False, indent=2))
print('ok')
