# Replaces "sponsored tournaments" (a share of ad revenue) with brand challenges sold per deal,
# and adds page 11-2 about them.
#   python3 plan_challenge.py <project dir> <brand card jpg>     (run once, after plan_sponsor.py)
# Brand challenge revenue: from year 2, deals x average price, all ours. Deal counts and prices are
# assumptions with no source: conservative 4 then 12 deals (0.8M, 1.0M won), base 12 then 48
# (1.0M, 1.5M won), optimistic 48 then 200 (1.5M, 2.0M won). 1 dollar = 1,315 won.
import sys, os, json, base64
P, CARD = sys.argv[1], sys.argv[2]
def rd(n): return open(os.path.join(P, n), encoding='utf-8').read()
def wr(n, s): open(os.path.join(P, n), 'w', encoding='utf-8').write(s)
def sub(s, a, b):
    assert s.count(a) == 1, (a[:40], s.count(a)); return s.replace(a, b)

# ---- numbers
AD, SHARE, PRICE, PER, KRW = 0.28, 0.52, 0.99, 2, 1315
END = {'보수': [3, 10, 25], '기준': [10, 40, 100], '낙관': [30, 150, 500]}   # 만 명, year end
RATE = {'보수': 0.005, '기준': 0.01, '낙관': 0.03}
DEALS = {'보수': [(0, 0), (4, 80), (12, 100)], '기준': [(0, 0), (12, 100), (48, 150)], '낙관': [(0, 0), (48, 150), (200, 200)]}  # (deals, 만 원 each)
rows = {}
for k, e in END.items():
    out, prev = [], 0
    for y, x in enumerate(e):
        avg = (prev + x) / 2 * 10000; prev = x
        ad = avg * AD * SHARE / 1e4; shop = avg * RATE[k] * PER * PRICE / 1e4
        n, each = DEALS[k][y]; ch = n * each * 1e4 / KRW / 1e4
        out.append((ad, shop, ch, ad + shop + ch))
    rows[k] = out
    print(k, [tuple(round(v, 2) for v in r) for r in out])
B = rows['기준']
TOT3 = '%.1f' % B[2][3]

# ---- 11 수익 모델
s = rd('Plan05.dc.html')
s = sub(s, 'font-weight: 600">스폰서 대회</span>', 'font-weight: 600">브랜드 챌린지</span>')
s = sub(s, '브랜드가 기간 한정 순위 대회를 후원하고, 대회와 공유 카드에 브랜드 이름이 붙는다. 2년차부터 연다.',
        '브랜드가 건당 요금을 내고 기간 한정 순위 대회를 연다. 참가자에게 브랜드 전용 카드 템플릿을 주어, 공유되는 카드마다 브랜드가 실린다. 2년차부터 연다(11-2쪽).')
s = sub(s, 'border-bottom: 1px solid var(--border); color: var(--text-secondary); text-align: right">보조</span>', 'border-bottom: 1px solid var(--border); font-weight: 600; text-align: right">확장</span>')
wr('Plan05.dc.html', s)

# ---- 13 위험과 대응, 11-1
s = rd('Plan06.dc.html')
s = sub(s, '운영비를 낮게 유지한다. 상점과 스폰서로 1명당 수익을 올린다.', '운영비를 낮게 유지한다. 상점으로 1명당 수익을 올리고, 이용자 수에 묶이지 않는 브랜드 챌린지를 건당으로 판다(11-2쪽).')
wr('Plan06.dc.html', s)
s = rd('PlanCrazy.dc.html')
s = sub(s, '3년차 우리 몫 13.5만 달러(12쪽)', '3년차 우리 몫 %s만 달러(12쪽)' % TOT3)
wr('PlanCrazy.dc.html', s)

# ---- 12 재무 전망
s = rd('PlanForecast.dc.html')
s = sub(s, '기준 시나리오: 3년차 우리 몫 연 13.5만 달러', '기준 시나리오: 3년차 우리 몫 연 %s만 달러' % TOT3)
s = sub(s, 'margin-right: 6px"></span>스폰서 대회</span>', 'margin-right: 6px"></span>브랜드 챌린지</span>')
a = s.index('      <div role="img" aria-label="기준 시나리오의 연 매출'); b = s.index('      <div style="display: flex; padding-left: 30px; margin-top: 6px">')
TOP, HGT = 20, 230
px = lambda v: max(2, round(v / TOP * HGT)) if v else 0
grid = ''.join('<div style="position: absolute; left: 0; right: 0; bottom: %dpx; border-top: 1px solid var(--border-subtle)"><span style="position: absolute; left: 0; top: -8px; font-size: 11px; color: var(--text-secondary); background: var(--bg-panel); padding-right: 6px">%d</span></div>' % (round(t / TOP * HGT), t) for t in (0, 5, 10, 15, 20))
bars = ''
for y, (ad, shop, ch, tot) in enumerate(B, 1):
    segs = [('브랜드 챌린지', ch, '#00b894'), ('상점', shop, '#f47230'), ('광고', ad, '#257de0')]
    segs = [g for g in segs if g[1]]
    inner = ''.join('<span title="%d년차 %s: %s만 달러" style="width: 64px; height: %dpx; background: %s; border-radius: %s"></span>' % (y, n, ('%.2f' % v).rstrip('0').rstrip('.'), px(v), c, '4px 4px 0 0' if i == 0 else '0') for i, (n, v, c) in enumerate(segs))
    bars += '<div style="flex: 1 1 0; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%%"><span style="font-size: 15px; font-weight: 700; margin-bottom: 5px">$%.1f만</span><div style="display: flex; flex-direction: column; gap: 2px">%s</div></div>' % (tot, inner)
chart = ('      <div role="img" aria-label="기준 시나리오의 연 매출 우리 몫 막대그래프. 1년차 %.1f만, 2년차 %.1f만, 3년차 %.1f만 달러. 3년차는 광고가 가장 크고 브랜드 챌린지가 그다음이다." style="position: relative; height: 230px; padding-left: 30px">\n'
         '        <div style="position: absolute; inset: 0">%s</div>\n        <div style="position: relative; display: flex; align-items: flex-end; height: 100%%">%s</div>\n      </div>\n') % (B[0][3], B[1][3], B[2][3], grid, bars)
s = s[:a] + chart + s[b:]
s = sub(s, '3년차 13.5만 달러는 광고 10.2만, 상점 1.4만, 스폰서 대회 2.0만 달러다. 우리 몫이 연 100만 달러가 되려면 월 이용자 약 517만 명이 필요하다.',
        '3년차 %s만 달러는 광고 %.1f만, 상점 %.1f만, 브랜드 챌린지 %.1f만 달러다(주 1건, 평균 150만 원). 광고와 상점은 이용자 수에, 브랜드 챌린지는 건수와 단가에 비례한다. 평균 300만 원짜리를 주 3건 팔면 그것만으로 연 4.7억 원(약 %.0f만 달러)이다.'
        % (TOT3, B[2][0], B[2][1], B[2][2], 300 * 156 / KRW))
for k in ('보수', '기준', '낙관'):
    for y in range(3):
        pass
old = {'보수': ['0.2', '1.1', '3.0'], '기준': ['0.8', '4.8', '13.5'], '낙관': ['3.1', '23.5', '84.8']}
people = {'보수': ['3만', '10만', '25만'], '기준': ['10만', '40만', '100만'], '낙관': ['30만', '150만', '500만']}
for k in old:
    for y in range(1, 3):
        w = 700 if k == '기준' else 400
        s = sub(s, '<span style="font-weight: %d">$%s만</span><br><span style="font-size: 12px; color: var(--text-secondary)">%s 명</span>' % (w, old[k][y], people[k][y]),
                '<span style="font-weight: %d">$%.1f만</span><br><span style="font-size: 12px; color: var(--text-secondary)">%s 명</span>' % (w, rows[k][y][3], people[k][y]))
s = sub(s, 'font-weight: 600">스폰서 대회</span><span style="padding: 4px 0; border-top: 1px solid var(--border-subtle)">2년차부터 그해 광고 매출의 5% · 10% · 20%</span>',
        'font-weight: 600">브랜드 챌린지</span><span style="padding: 4px 0; border-top: 1px solid var(--border-subtle)">2년차부터 건수 × 평균 단가. 2년차 4 · 12 · 48건(80만 · 100만 · 150만 원), 3년차 12 · 48 · 200건(100만 · 150만 · 200만 원)</span>')
s = sub(s, '우리 몫은 광고 0.15달러, 상점 0.02달러, 2년차부터 스폰서 0.03달러(기준)', '우리 몫은 광고 0.15달러, 상점 0.02달러(기준). 광고만으로 연 100만 달러는 월 이용자 약 690만 명')
s = sub(s, '<span style="padding: 4px 0; border-top: 1px solid var(--border-subtle); font-weight: 600">게임 수와 품질</span>',
        '<span style="padding: 4px 0; border-top: 1px solid var(--border-subtle); font-weight: 600">챌린지 건수</span><span style="padding: 4px 0; border-top: 1px solid var(--border-subtle)">이용자 수와 따로 늘릴 수 있는 매출. 첫 유료 계약과 재계약률이 관건이다(11-2쪽)</span><span style="padding: 4px 0; border-top: 1px solid var(--border-subtle); font-weight: 600">게임 수와 품질</span>')
s = sub(s, '이용자 수는 목표 시나리오이고 구매율과 스폰서 비율은 근거 없는 가정이다.', '이용자 수는 목표 시나리오이고 구매율, 챌린지 건수와 단가는 근거 없는 가정이다. 1달러 1,315원.')
wr('PlanForecast.dc.html', s)

# ---- 11-2 브랜드 챌린지 (new page)
img = 'data:image/jpeg;base64,' + base64.b64encode(open(CARD, 'rb').read()).decode()
def row3(a, b, c, first=False, last=False):
    bt = 'var(--border)' if first else 'var(--border-subtle)'
    bb = '; border-bottom: 1px solid var(--border)' if last else ''
    return ('<span style="padding: 7px 0; border-top: 1px solid %s%s; font-weight: 600">%s</span><span style="padding: 7px 0; border-top: 1px solid %s%s">%s</span><span style="padding: 7px 0; border-top: 1px solid %s%s; font-family: var(--font-mono); text-align: right; white-space: nowrap">%s</span>'
            % (bt, bb, a, bt, bb, b, bt, bb, c))
def row2(a, b, first=False, last=False):
    bt = 'var(--border)' if first else 'var(--border-subtle)'
    bb = '; border-bottom: 1px solid var(--border)' if last else ''
    return '<span style="padding: 6px 0; border-top: 1px solid %s%s; font-weight: 600">%s</span><span style="padding: 6px 0; border-top: 1px solid %s%s">%s</span>' % (bt, bb, a, bt, bb, b)
page = '''<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<title>TagTheTop 사업계획서 — 브랜드 챌린지</title>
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
    <h1 style="margin: 0; font-size: 32px; font-weight: 700">브랜드 챌린지</h1>
    <span style="font-family: var(--font-mono); font-size: 14px; color: var(--text-secondary)">TagTheTop 사업계획서 · 11-2</span>
  </div>
  <div style="display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: 48px; flex-grow: 1">
    <section>
      <h2 style="margin: 0 0 6px; font-size: 19px; font-weight: 600">이용자 수가 아니라 건수로 버는 매출</h2>
      <div style="font-size: 14px; line-height: 1.65">브랜드가 건당 요금을 내고 게임 하나로 기간 한정 순위 대회를 연다. 참가자가 순위를 자랑할 때마다 브랜드 색의 카드가 SNS로 나간다. 브랜드는 노출이 아니라 이용자가 대신 퍼뜨리는 광고를 산다.</div>
      <h2 style="margin: 16px 0 6px; font-size: 19px; font-weight: 600">한 건에 들어가는 것</h2>
      <div style="display: grid; grid-template-columns: 148px minmax(0, 1fr); column-gap: 14px; font-size: 14px; line-height: 1.5">
        ''' + row2('대회 페이지와 순위', '대회 기간의 기록만 겨루는 전용 순위표. 기존 순위는 그대로 둔다', True) + row2('브랜드 전용 템플릿', '브랜드 색과 로고의 공유 카드. 대회에서 기록을 등록한 사람에게 지급한다') + row2('경품', '브랜드가 내고 보낸다. 참가비와 현금 상금은 받지 않는다') + row2('결과 리포트', '참가자, 플레이, 카드 공유, 링크 열람, 신규 가입. 지금도 집계하는 수치다', last=True) + '''
      </div>
      <h2 style="margin: 16px 0 6px; font-size: 19px; font-weight: 600">가격(안)</h2>
      <div style="display: grid; grid-template-columns: 84px minmax(0, 1fr) 108px; column-gap: 14px; font-size: 14px; line-height: 1.5">
        ''' + row3('기본', '대회 페이지, 전용 순위, 브랜드 템플릿', '50만 원', True) + row3('표준', '기본 + 스탬프·아바타, 홈 슬라이드, 리포트', '150만 원') + row3('프리미엄', '표준 + 게임 화면 꾸미기, 나라 대항전', '500만 원~', last=True) + '''
      </div>
      <p style="margin: 8px 0 0; font-size: 12px; line-height: 1.55; color: var(--text-secondary)">가격은 제안값이다. 처음 몇 건은 무료 시범으로 리포트 사례를 만든다. 경품이 걸리므로 봇 대응과 상위 기록 검토가 선행 조건이고, 경품과 광고 표시 규정은 나라별로 확인한다.</p>
    </section>
    <section>
      <img src="''' + img + '''" alt="브랜드 전용 공유 카드 예시. 초록 바탕에 브랜드 표시와 Sponsored, 대회 순위, 이니셜, 점수, 메시지가 있다." style="display: block; width: 100%; border: 1px solid var(--border); border-radius: 8px">
      <p style="margin: 6px 0 0; font-size: 12px; line-height: 1.5; color: var(--text-secondary)">브랜드 전용 템플릿 예시(가상의 브랜드). 실제 카드 그리기 코드로 만든 그림이다.</p>
      <h2 style="margin: 14px 0 6px; font-size: 19px; font-weight: 600">비슷한 상품의 가격</h2>
      <div style="display: grid; grid-template-columns: 150px minmax(0, 1fr); column-gap: 14px; font-size: 13px; line-height: 1.5">
        ''' + row2('TikTok 해시태그 챌린지', '6일에 13만 달러 (2020년 영국 요금표)', True) + row2('브랜드 게임 제작 대행', '색만 바꾼 게임 4,995파운드부터. 유입은 브랜드 몫 (Peek & Poke)') + row2('게임형 캠페인 도구', '월 179~761달러, 참여 1,000~10,000회 한도. 도구만 준다 (Drimify)') + row2('TagTheTop', '50만~500만 원. 게임, 순위, 참가자, 공유 카드가 이미 있다', last=True) + '''
      </div>
      <p style="margin: 8px 0 0; font-size: 12px; line-height: 1.55; color: var(--text-secondary)">출처: Digiday, Peek & Poke FAQ, Software Advice의 Drimify 요금(2026-12 확인). 상품 구성이 달라 가격대만 참고한다.</p>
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
wr('PlanChallenge.dc.html', page)

c = json.loads(rd('canvas.json'))
if 'PlanChallenge.dc.html' not in c['boards']:
    for k in ('PlanForecast.dc.html', 'Plan06.dc.html', 'PlanTeam.dc.html', 'PlanAsk.dc.html'):
        c['boards'][k]['y'] += 840
    c['boards']['PlanChallenge.dc.html'] = {'h': 720, 'title': '11-2 브랜드 챌린지 (건당 상품 구성, 가격안, 브랜드 전용 템플릿, 비슷한 상품의 가격)', 'w': 1280, 'x': 0, 'y': 10080}
    c['order'].insert(c['order'].index('PlanForecast.dc.html'), 'PlanChallenge.dc.html')
c['boards']['PlanForecast.dc.html']['title'] = '12 재무 전망 (기준 시나리오 그래프, 시나리오 표, 가정: 광고 + 상점 + 브랜드 챌린지)'
wr('canvas.json', json.dumps(c, ensure_ascii=False, indent=2))
print('base year 3', TOT3)
