# Business-plan board 12 재무 전망, tidied: a stacked bar chart of the baseline scenario (our share by source),
# one table for all three scenarios, then the assumptions and what moves the forecast.
# Also puts the CrazyGames reference board before it (as 11-1).
#   python3 design/tools/plan_forecast_chart.py <plan canvas project dir>
# Numbers are the ones from plan_sponsor.py (2026-12-12).
import json, os, sys
P = sys.argv[1]
C = ['#257de0', '#f47230', '#00b894']          # ad, shop, sponsor: checked with the dataviz palette validator
BASE = [('1년차', '10만 명', (0.73, 0.10, 0.0), 0.8), ('2년차', '40만 명', (3.64, 0.49, 0.70), 4.8), ('3년차', '100만 명', (10.19, 1.39, 1.96), 13.5)]
H, TOP = 230, 15
SCEN = [('보수', ['3만 명', '10만 명', '25만 명'], ['$0.2만', '$1.1만', '$3.0만'], 400),
        ('기준', ['10만 명', '40만 명', '100만 명'], ['$0.8만', '$4.8만', '$13.5만'], 700),
        ('낙관', ['30만 명', '150만 명', '500만 명'], ['$3.1만', '$23.5만', '$84.8만'], 400)]
NAMES = ['광고', '상점', '스폰서 대회']

grid = ''.join('<div style="position: absolute; left: 0; right: 0; bottom: %dpx; border-top: 1px solid var(--border-subtle)"><span style="position: absolute; left: 0; top: -8px; font-size: 11px; color: var(--text-secondary); background: var(--bg-panel); padding-right: 6px">%s</span></div>'
               % (round(v * H / TOP), v) for v in (0, 5, 10, 15))
bars = ''
for yr, mau, parts, total in BASE:
    segs = ''
    for k in (2, 1, 0):                      # sponsor on top, ads at the baseline
        v = parts[k]
        if v <= 0: continue
        segs += '<span title="%s %s: %s만 달러" style="width: 64px; height: %dpx; background: %s; border-radius: %s"></span>' % (
            yr, NAMES[k], v, max(2, round(v * H / TOP)), C[k], '4px 4px 0 0' if not segs else '0')
    bars += ('<div style="flex: 1 1 0; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%%">'
             '<span style="font-size: 15px; font-weight: 700; margin-bottom: 5px">$%s만</span><div style="display: flex; flex-direction: column; gap: 2px">%s</div></div>' % (total, segs))
axis = ''.join('<span style="flex: 1 1 0; text-align: center; font-size: 13px; line-height: 1.4"><b style="font-weight: 600">%s</b><br><span style="color: var(--text-secondary)">연말 월 이용자 %s</span></span>' % (yr, mau) for yr, mau, _, _ in BASE)
dot = lambda c: '<span style="display: inline-block; width: 10px; height: 10px; border-radius: 2px; background: %s; margin-right: 6px"></span>' % c
legend = ''.join('<span>%s%s</span>' % (dot(C[k]), NAMES[k]) for k in range(3))

cell = 'padding: 4px 0; border-top: 1px solid var(--border%s); text-align: right; font-variant-numeric: tabular-nums; line-height: 1.3'
table = ''
for i, (name, mau, rev, w) in enumerate(SCEN):
    s = '' if i == 0 else '-subtle'
    table += '<span style="padding: 4px 0; border-top: 1px solid var(--border%s); font-weight: %d">%s</span>' % (s, 700 if w == 700 else 600, name)
    for m, r in zip(mau, rev):
        table += '<span style="%s"><span style="font-weight: %d">%s</span><br><span style="font-size: 12px; color: var(--text-secondary)">%s</span></span>' % (cell % s, w, r, m)

row = lambda a, b, first=False: '<span style="padding: 4px 0; border-top: 1px solid var(--border%s); font-weight: 600">%s</span><span style="padding: 4px 0; border-top: 1px solid var(--border%s)">%s</span>' % ('' if first else '-subtle', a, '' if first else '-subtle', b)

html = '''<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<title>TagTheTop 사업계획서 — 재무 전망</title>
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
    <h1 style="margin: 0; font-size: 32px; font-weight: 700">재무 전망</h1>
    <span style="font-family: var(--font-mono); font-size: 14px; color: var(--text-secondary)">TagTheTop 사업계획서 · 12</span>
  </div>
  <div style="display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 48px; flex-grow: 1">
    <section style="display: flex; flex-direction: column">
      <h2 style="margin: 0 0 4px; font-size: 19px; font-weight: 600">기준 시나리오: 3년차 우리 몫 연 13.5만 달러</h2>
      <div style="display: flex; flex-wrap: wrap; gap: 6px 16px; align-items: center; font-size: 13px; margin-bottom: 30px">''' + legend + '''<span style="color: var(--text-secondary)">연 매출 우리 몫, 만 달러</span></div>
      <div role="img" aria-label="기준 시나리오의 연 매출 우리 몫 막대그래프. 1년차 0.8만, 2년차 4.8만, 3년차 13.5만 달러. 대부분 광고다." style="position: relative; height: ''' + str(H) + '''px; padding-left: 30px">
        <div style="position: absolute; inset: 0">''' + grid + '''</div>
        <div style="position: relative; display: flex; align-items: flex-end; height: 100%">''' + bars + '''</div>
      </div>
      <div style="display: flex; padding-left: 30px; margin-top: 6px">''' + axis + '''</div>
      <p style="margin: 16px 0 0; font-size: 13px; line-height: 1.65">3년차 13.5만 달러는 광고 10.2만, 상점 1.4만, 스폰서 대회 2.0만 달러다. 우리 몫이 연 100만 달러가 되려면 월 이용자 약 517만 명이 필요하다.</p>
      <p style="margin: 8px 0 0; font-size: 12px; line-height: 1.6; color: var(--text-secondary)">비슷한 길을 간 CrazyGames는 첫 3년 순이익이 연 5만~13만 유로였고, 4년차부터 급하게 늘었다(11-1쪽).</p>
    </section>
    <section>
      <h2 style="margin: 0 0 6px; font-size: 19px; font-weight: 600">시나리오별 연 매출(우리 몫)과 연말 월 이용자</h2>
      <div style="display: grid; grid-template-columns: 72px repeat(3, minmax(0, 1fr)); column-gap: 14px; font-size: 14px">
        <span style="padding: 4px 0; font-size: 12px; color: var(--text-secondary)">시나리오</span><span style="padding: 4px 0; font-size: 12px; color: var(--text-secondary); text-align: right">1년차</span><span style="padding: 4px 0; font-size: 12px; color: var(--text-secondary); text-align: right">2년차</span><span style="padding: 4px 0; font-size: 12px; color: var(--text-secondary); text-align: right">3년차</span>
        ''' + table + '''
      </div>
      <h2 style="margin: 12px 0 4px; font-size: 19px; font-weight: 600">가정</h2>
      <div style="display: grid; grid-template-columns: 92px minmax(0, 1fr); column-gap: 14px; font-size: 13px; line-height: 1.55">
        ''' + row('광고', '월 이용자 1명당 연 0.28달러, 그중 우리 몫 약 52%(개발사 분배 뒤)', True) + row('상점', '월 이용자의 0.5%(보수) · 1%(기준) · 3%(낙관)가 0.99달러짜리를 한 해 2개 산다') + row('스폰서 대회', '2년차부터 그해 광고 매출의 5% · 10% · 20%') + '''
      </div>
      <h2 style="margin: 12px 0 4px; font-size: 19px; font-weight: 600">전망을 좌우하는 것</h2>
      <div style="display: grid; grid-template-columns: 92px minmax(0, 1fr); column-gap: 14px; font-size: 13px; line-height: 1.55">
        ''' + row('공유 유입', '기록 링크 1건이 데려오는 새 플레이 수. 1을 넘으면 광고비 없이 커진다', True) + row('1명당 수익', '우리 몫은 광고 0.15달러, 상점 0.02달러, 2년차부터 스폰서 0.03달러(기준)') + row('게임 수와 품질', '공급은 충분하다(4쪽). 골라 받는 속도가 한계다') + '''
      </div>
      <p style="margin: 8px 0 0; font-size: 12px; line-height: 1.5; color: var(--text-secondary)">모든 기능이 출시 때부터 동작한다고 전제한다. 이용자 수는 목표 시나리오이고 구매율과 스폰서 비율은 근거 없는 가정이다. 결제 수수료와 비용은 빼지 않았다. 출시 후 3개월의 실제 수치로 다시 계산한다.</p>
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
open(os.path.join(P, 'PlanForecast.dc.html'), 'w', encoding='utf-8').write(html)

# CrazyGames goes before the forecast, as 11-1
f = os.path.join(P, 'PlanCrazy.dc.html'); s = open(f, encoding='utf-8').read()
s = s.replace('TagTheTop 사업계획서 · 12-1', 'TagTheTop 사업계획서 · 11-1')
open(f, 'w', encoding='utf-8').write(s)
cp = os.path.join(P, 'canvas.json'); c = json.load(open(cp, encoding='utf-8')); b = c['boards']
if b['PlanCrazy.dc.html']['y'] > b['PlanForecast.dc.html']['y']:
    b['PlanCrazy.dc.html']['y'], b['PlanForecast.dc.html']['y'] = b['PlanForecast.dc.html']['y'], b['PlanCrazy.dc.html']['y']
b['PlanCrazy.dc.html']['title'] = '11-1 참고 · CrazyGames의 초기 성장 (법인 공시 기준 그래프)'
b['PlanForecast.dc.html']['title'] = '12 재무 전망 (기준 시나리오 그래프, 시나리오 표, 가정)'
o = c['order']; o.remove('PlanCrazy.dc.html'); o.insert(o.index('PlanForecast.dc.html'), 'PlanCrazy.dc.html')
open(cp, 'w', encoding='utf-8').write(json.dumps(c, ensure_ascii=False, indent=2))
print('ok')
