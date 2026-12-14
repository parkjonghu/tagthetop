# Page 12 (financial forecast) over five years instead of three.
#   python3 plan_5y.py <project dir>        (after plan_challenge.py)
# Users, ads and shop for years 1-3 are the same assumptions as plan_challenge.py. Years 4-5 are new
# assumptions with no source: users grow more slowly than in year 3 (base x2 then x1.75).
# Brand challenges (changed 2026-12-14, user's call): they start in year 3, the number grows slowly
# (base 12, 24, 36 a year) and the price follows the audience like a YouTuber's sponsorship:
# price = year-end monthly users x 1.5 won (1M users -> 1.5M won). 1 dollar = 1,315 won.
import sys, os, json
P = sys.argv[1]
def rd(n): return open(os.path.join(P, n), encoding='utf-8').read()
def wr(n, s): open(os.path.join(P, n), 'w', encoding='utf-8').write(s)

AD, SHARE, PRICE, PER, KRW = 0.28, 0.52, 0.99, 2, 1315
END = {'보수': [3, 10, 25, 45, 70], '기준': [10, 40, 100, 200, 350], '낙관': [30, 150, 500, 1000, 1600]}   # 만 명, year end
RATE = {'보수': 0.005, '기준': 0.01, '낙관': 0.03}
COUNT = {'보수': [0, 0, 4, 8, 12], '기준': [0, 0, 12, 24, 36], '낙관': [0, 0, 24, 36, 48]}
WON_PER_USER = 1.5
DEALS = {k: [(n, END[k][y] * WON_PER_USER) for y, n in enumerate(c)] for k, c in COUNT.items()}   # (deals, 만 원 each)
YEARS = 5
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
eok = lambda usd_man: usd_man * 1e4 * KRW / 1e8          # 만 달러 -> 억 원
f1 = lambda v: '%.1f' % v
wn = lambda v: ('%g만' % v) if v < 10000 else ('%g억' % (v / 10000))
man = lambda n: ('%d만' % n) if n < 10000 else ('%g억' % (n / 10000))

# ---- chart (base scenario)
TOP, HGT = 80, 230
px = lambda v: max(2, round(v / TOP * HGT)) if v else 0
grid = ''.join('<div style="position: absolute; left: 0; right: 0; bottom: %dpx; border-top: 1px solid var(--border-subtle)"><span style="position: absolute; left: 0; top: -8px; font-size: 11px; color: var(--text-secondary); background: var(--bg-panel); padding-right: 6px">%d</span></div>' % (round(t / TOP * HGT), t) for t in (0, 20, 40, 60, 80))
bars = ''
for y, (ad, shop, ch, tot) in enumerate(B, 1):
    segs = [g for g in [('브랜드 챌린지', ch, '#00b894'), ('상점', shop, '#f47230'), ('광고', ad, '#257de0')] if g[1]]
    inner = ''.join('<span title="%d년차 %s: %s만 달러" style="width: 48px; height: %dpx; background: %s; border-radius: %s"></span>'
                    % (y, n, ('%.2f' % v).rstrip('0').rstrip('.'), px(v), c, '4px 4px 0 0' if i == 0 else '0') for i, (n, v, c) in enumerate(segs))
    bars += ('<div style="flex: 1 1 0; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%%">'
             '<span style="font-size: 14px; font-weight: 700; margin-bottom: 5px">$%s만</span><div style="display: flex; flex-direction: column; gap: 2px">%s</div></div>') % (f1(tot), inner)
axis = ''.join('<span style="flex: 1 1 0; text-align: center; font-size: 13px; line-height: 1.4"><b style="font-weight: 600">%d년차</b><br><span style="color: var(--text-secondary)">%s 명</span></span>' % (y, man(END['기준'][y - 1])) for y in range(1, YEARS + 1))
y4, y5 = B[3], B[4]
n5, p5 = DEALS['기준'][4]
left = f'''    <section style="display: flex; flex-direction: column">
      <h2 style="margin: 0 0 4px; font-size: 19px; font-weight: 600">기준 시나리오: 5년차 우리 몫 연 {f1(y5[3])}만 달러</h2>
      <div style="display: flex; flex-wrap: wrap; gap: 6px 16px; align-items: center; font-size: 13px; margin-bottom: 30px"><span><span style="display: inline-block; width: 10px; height: 10px; border-radius: 2px; background: #257de0; margin-right: 6px"></span>광고</span><span><span style="display: inline-block; width: 10px; height: 10px; border-radius: 2px; background: #f47230; margin-right: 6px"></span>상점</span><span><span style="display: inline-block; width: 10px; height: 10px; border-radius: 2px; background: #00b894; margin-right: 6px"></span>브랜드 챌린지</span><span style="color: var(--text-secondary)">연 매출 우리 몫, 만 달러</span></div>
      <div role="img" aria-label="기준 시나리오의 연 매출 우리 몫 막대그래프. {', '.join('%d년차 %s만' % (i, f1(r[3])) for i, r in enumerate(B, 1))} 달러. 광고가 가장 크고, 브랜드 챌린지는 3년차부터 붙는다." style="position: relative; height: 230px; padding-left: 30px">
        <div style="position: absolute; inset: 0">{grid}</div>
        <div style="position: relative; display: flex; align-items: flex-end; height: 100%">{bars}</div>
      </div>
      <div style="display: flex; padding-left: 30px; margin-top: 6px">{axis}</div>
      <p style="margin: 16px 0 0; font-size: 13px; line-height: 1.65">5년차 {f1(y5[3])}만 달러는 광고 {f1(y5[0])}만, 상점 {f1(y5[1])}만, 브랜드 챌린지 {f1(y5[2])}만 달러다(월 {n5 // 12}건, 건당 {wn(p5)} 원). 4년차에 연 약 {eok(y4[3]):.0f}억 원({f1(y4[3])}만 달러), 5년차에 약 {eok(y5[3]):.0f}억 원이다. 브랜드 챌린지는 3년차에 시작하고, 건수는 천천히 늘리되 단가가 이용자 수를 따라 오른다.</p>
      <p style="margin: 8px 0 0; font-size: 12px; line-height: 1.6; color: var(--text-secondary)">비슷한 길을 간 CrazyGames는 첫 3년 순이익이 연 5만~13만 유로였고, 4년차부터 급하게 늘었다(11-1쪽).</p>
    </section>
'''

# ---- scenario table
head = '<span style="padding: 4px 0; font-size: 12px; color: var(--text-secondary)">시나리오</span>' + ''.join('<span style="padding: 4px 0; font-size: 12px; color: var(--text-secondary); text-align: right">%d년차</span>' % y for y in range(1, YEARS + 1))
body = ''
for i, k in enumerate(('보수', '기준', '낙관')):
    line = 'var(--border)' if i == 0 else 'var(--border-subtle)'
    w = 700 if k == '기준' else 400
    body += '<span style="padding: 4px 0; border-top: 1px solid %s; font-weight: %d">%s</span>' % (line, 700 if k == '기준' else 600, k)
    for y in range(YEARS):
        body += ('<span style="padding: 4px 0; border-top: 1px solid %s; text-align: right; font-variant-numeric: tabular-nums; line-height: 1.3"><span style="font-weight: %d">$%s만</span><br><span style="font-size: 12px; color: var(--text-secondary)">%s 명</span></span>'
                 % (line, w, f1(rows[k][y][3]), man(END[k][y])))
deal_txt = lambda k: ' · '.join('%d' % n for n in COUNT[k][2:]) + '건'
right = f'''    <section>
      <h2 style="margin: 0 0 6px; font-size: 19px; font-weight: 600">시나리오별 연 매출(우리 몫)과 연말 월 이용자</h2>
      <div style="display: grid; grid-template-columns: 56px repeat({YEARS}, minmax(0, 1fr)); column-gap: 10px; font-size: 14px">
        {head}
        {body}
      </div>
      <h2 style="margin: 12px 0 4px; font-size: 19px; font-weight: 600">가정</h2>
      <div style="display: grid; grid-template-columns: 92px minmax(0, 1fr); column-gap: 14px; font-size: 13px; line-height: 1.5">
        <span style="padding: 3px 0; border-top: 1px solid var(--border); font-weight: 600">광고</span><span style="padding: 3px 0; border-top: 1px solid var(--border)">월 이용자 1명당 연 0.28달러, 그중 우리 몫 약 52%(개발사 분배 뒤)</span><span style="padding: 3px 0; border-top: 1px solid var(--border-subtle); font-weight: 600">상점</span><span style="padding: 3px 0; border-top: 1px solid var(--border-subtle)">월 이용자의 0.5%(보수) · 1%(기준) · 3%(낙관)가 0.99달러짜리를 한 해 2개 산다</span><span style="padding: 3px 0; border-top: 1px solid var(--border-subtle); font-weight: 600">브랜드 챌린지</span><span style="padding: 3px 0; border-top: 1px solid var(--border-subtle)">3년차부터 건수 × 단가. 단가는 연말 월 이용자 × 1.5원(100만 명이면 150만 원). 3~5년차 건수 기준 {deal_txt('기준')}, 보수 {deal_txt('보수')}, 낙관 {deal_txt('낙관')}</span><span style="padding: 3px 0; border-top: 1px solid var(--border-subtle); font-weight: 600">4~5년차</span><span style="padding: 3px 0; border-top: 1px solid var(--border-subtle)">이용자 증가는 3년차보다 느리게 잡았다(기준 2배, 1.75배). 1명당 광고 수익은 그대로 둔다</span>
      </div>
      <h2 style="margin: 12px 0 4px; font-size: 19px; font-weight: 600">전망을 좌우하는 것</h2>
      <div style="display: grid; grid-template-columns: 92px minmax(0, 1fr); column-gap: 14px; font-size: 13px; line-height: 1.5">
        <span style="padding: 3px 0; border-top: 1px solid var(--border); font-weight: 600">공유 유입</span><span style="padding: 3px 0; border-top: 1px solid var(--border)">기록 링크 1건이 데려오는 새 플레이 수. 1을 넘으면 광고비 없이 커진다</span><span style="padding: 3px 0; border-top: 1px solid var(--border-subtle); font-weight: 600">1명당 수익</span><span style="padding: 3px 0; border-top: 1px solid var(--border-subtle)">우리 몫은 광고 0.15달러, 상점 0.02달러(기준). 광고만으로 연 100만 달러는 월 이용자 약 690만 명</span><span style="padding: 3px 0; border-top: 1px solid var(--border-subtle); font-weight: 600">챌린지 건수</span><span style="padding: 3px 0; border-top: 1px solid var(--border-subtle)">첫 유료 계약과 재계약률이 관건이다. 단가는 이용자 수를 따라 오른다(11-2쪽)</span><span style="padding: 3px 0; border-top: 1px solid var(--border-subtle); font-weight: 600">게임 수와 품질</span><span style="padding: 3px 0; border-top: 1px solid var(--border-subtle)">공급은 충분하다(4쪽). 골라 받는 속도가 한계다</span>
      </div>
      <p style="margin: 8px 0 0; font-size: 12px; line-height: 1.5; color: var(--text-secondary)">모든 기능이 출시 때부터 동작한다고 전제한다. 이용자 수는 목표 시나리오이고 구매율, 챌린지 건수와 단가는 근거 없는 가정이다. 1달러 1,315원. 결제 수수료와 비용은 빼지 않았다. 출시 후 3개월의 실제 수치로 다시 계산한다.</p>
    </section>
'''

s = rd('PlanForecast.dc.html')
a = s.index('    <section style="display: flex; flex-direction: column">')
b = s.rindex('    </section>\n') + len('    </section>\n')
s = s[:a] + left + right + s[b:]
wr('PlanForecast.dc.html', s)

c = json.load(open(os.path.join(P, 'canvas.json'), encoding='utf-8'))
c['boards']['PlanForecast.dc.html']['title'] = '12 재무 전망 (5년. 기준 시나리오 그래프, 시나리오 표, 가정: 광고 + 상점 + 브랜드 챌린지)'
json.dump(c, open(os.path.join(P, 'canvas.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print('done')
