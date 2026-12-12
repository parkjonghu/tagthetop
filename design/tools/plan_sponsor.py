# Adds sponsored tournaments to the plan as a revenue source and to the forecast.
#   python3 plan_sponsor.py <project dir>     (run once, after plan_full.py)
# Sponsor revenue: from year 2, a share of that year's ad revenue before the developer split
# (5% conservative, 10% base, 20% optimistic). All of it is ours. An assumption with no source.
import sys, os, json
P = sys.argv[1]
def rd(n): return open(os.path.join(P, n), encoding='utf-8').read()
def wr(n, s): open(os.path.join(P, n), 'w', encoding='utf-8').write(s)
def sub(s, a, b):
    assert s.count(a) == 1, (a[:40], s.count(a)); return s.replace(a, b)

# ---- numbers
AD, SHARE, PRICE, PER = 0.28, 0.52, 0.99, 2
END = {'보수': [3, 10, 25], '기준': [10, 40, 100], '낙관': [30, 150, 500]}   # 만 명, year end
RATE = {'보수': 0.005, '기준': 0.01, '낙관': 0.03}
SPON = {'보수': 0.05, '기준': 0.10, '낙관': 0.20}
rows = {}
for k, e in END.items():
    out, prev = [], 0
    for y, x in enumerate(e, 1):
        avg = (prev + x) / 2 * 10000; prev = x
        ad = avg * AD * SHARE; shop = avg * RATE[k] * PER * PRICE
        sp = avg * AD * SPON[k] if y >= 2 else 0
        out.append((ad / 1e4, shop / 1e4, sp / 1e4, (ad + shop + sp) / 1e4))
    rows[k] = out
    print(k, [tuple(round(v, 2) for v in r) for r in out])
per = AD * SHARE + RATE['기준'] * PER * PRICE + AD * SPON['기준']
need = round(1e6 / per / 1e4)
print('per user (base, year 2+)', round(per, 4), 'MAU for $1M', need, '만')

# ---- 11 수익 모델
s = rd('Plan05.dc.html')
s = sub(s, 'font-weight: 600">스폰서 왕좌</span>', 'font-weight: 600">스폰서 대회</span>')
s = sub(s, '브랜드가 후원하는 주간 대회나 상품이 걸린 왕좌. 사례 검증은 아직 없다.', '브랜드가 기간 한정 순위 대회를 후원하고, 대회와 공유 카드에 브랜드 이름이 붙는다. 2년차부터 연다.')
s = sub(s, 'color: var(--text-secondary); text-align: right">[검토]</span>', 'color: var(--text-secondary); text-align: right">보조</span>')
wr('Plan05.dc.html', s)

# ---- 12 재무 전망
s = rd('PlanForecast.dc.html')
s = sub(s, '<br>스폰서 매출은 넣지 않았다.', '<br>스폰서 대회: 2년차부터 그해 광고 매출(분배 전)의 5%(보수), 10%(기준), 20%(낙관). 전액 우리 몫이다.')
s = sub(s, '이용자 수는 목표로 세운 시나리오이고, 구매율은 근거 자료가 없는 가정이다.', '이용자 수는 목표로 세운 시나리오이고, 구매율과 스폰서 비율은 근거 자료가 없는 가정이다.')
a = s.index('      <h2 style="margin: 14px 0 6px; font-size: 19px; font-weight: 600">연 매출, 우리 몫 (광고 + 상점)</h2>')
b = s.index('      <h2 style="margin: 14px 0 6px; font-size: 19px; font-weight: 600">전망을 좌우하는 것</h2>')
def cell(v, first, bold):
    ad, shop, sp, tot = v
    bt = 'var(--border)' if first else 'var(--border-subtle)'
    parts = '%.2f + %.2f + %s' % (ad, shop, '%.2f' % sp if sp else '0')
    return ('<span style="padding: 5px 0; border-top: 1px solid %s; text-align: right; font-variant-numeric: tabular-nums; line-height: 1.4">'
            '<span style="font-weight: %d">$%.1f만</span><br><span style="font-size: 11px; color: var(--text-secondary); white-space: nowrap">%s</span></span>') % (bt, 700 if bold else 400, tot, parts)
t = '      <h2 style="margin: 14px 0 6px; font-size: 19px; font-weight: 600">연 매출, 우리 몫 (광고 + 상점 + 스폰서)</h2>\n      <div style="display: grid; grid-template-columns: 92px repeat(3, minmax(0, 1fr)); column-gap: 14px; font-size: 13px; line-height: 1.5">\n'
for i, k in enumerate(['보수', '기준', '낙관']):
    bt = 'var(--border)' if i == 0 else 'var(--border-subtle)'
    t += '        <span style="padding: 5px 0; border-top: 1px solid %s; font-weight: %d">%s</span>' % (bt, 700 if k == '기준' else 600, k) + ''.join(cell(v, i == 0, k == '기준') for v in rows[k]) + '\n'
t += ('      </div>\n      <p style="margin: 8px 0 0; font-size: 12px; line-height: 1.6; color: var(--text-secondary)">단위 만 달러. 그해 평균 월 이용자(연초와 연말의 중간값) × (광고 0.28달러 × 52%% + 구매율 × 1.98달러 + 2년차부터 광고 0.28달러 × 스폰서 비율). '
      '결제 수수료와 비용은 빼지 않았다. 기준 가정에서 우리 몫이 연 100만 달러가 되려면 월 이용자 약 %d만 명이 필요하다.</p>\n') % need
s = s[:a] + t + s[b:]
s = sub(s, '우리 몫은 광고 0.15달러에 상점 0.02달러(기준)다. 스폰서는 그 위에 더해진다', '우리 몫은 광고 0.15달러, 상점 0.02달러, 2년차부터 스폰서 대회 0.03달러다(기준)')
wr('PlanForecast.dc.html', s)

c = json.loads(rd('canvas.json'))
c['boards']['PlanForecast.dc.html']['title'] = '12 재무 전망 (모든 기능이 동작한다는 전제, 광고 + 상점 + 스폰서)'
wr('canvas.json', json.dumps(c, ensure_ascii=False, indent=2))
