# Re-simulates the plan on the premise that every feature works from launch
# (ads, shop payments, alerts, mobile). Adds shop sales to the forecast.
#   python3 plan_full.py <project dir>     (run once on the plan_ir.py output)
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
rows = {}
for k, e in END.items():
    out, prev = [], 0
    for x in e:
        avg = (prev + x) / 2 * 10000; prev = x
        ad = avg * AD * SHARE; shop = avg * RATE[k] * PER * PRICE
        out.append((ad / 1e4, shop / 1e4, (ad + shop) / 1e4))
    rows[k] = out
    print(k, [(round(a, 2), round(b, 2), round(c, 2)) for a, b, c in out])
need = 1e6 / (AD * SHARE + RATE['기준'] * PER * PRICE)
print('MAU for $1M', round(need))

# ---- 12 재무 전망
s = rd('PlanForecast.dc.html')
s = sub(s, '>출시 후 단계</h2>', '>단계</h2>')
s = sub(s, 'font-weight: 600">지금</span>', 'font-weight: 600">출시 전</span>')
s = sub(s, '사이트, 가입, 랭킹, 기록 페이지와 공유, 첫 게임(2048)까지 운영 중', '게임 20~30개, 보상형 광고, 상점 결제, 순위 알림, 모바일 화면, 약관을 갖추고 공개한다')
s = sub(s, '게임 20~30개 확보, 보상형 광고 연결, 약관 정비. 목표는 "공유 링크 1건이 새 플레이 몇 건을 데려오는가"를 재는 것', '공유 링크 1건이 새 플레이 몇 건을 데려오는지 재고, 카드와 문구를 고친다')
s = sub(s, '카카오톡 등 메신저 공유, 순위를 빼앗겼을 때 알림, 모바일 화면, 상점 결제', '카카오톡 등 메신저 공유 확대, 주간 순위, 스킨과 스탬프 추가')
s = sub(s, '광고 매출은 월 이용자 1명당 연 0.28달러(CrazyGames 추정치 기준). 그중 80%가 보상형 영상이고 개발사에 60%를 나누면 우리 몫은 약 52%다. 상점 매출은 넣지 않았다. 서버 비용은 월 5달러 수준에서 시작한다.',
        '<span style="font-weight: 600">광고, 상점 결제, 공유, 순위 알림, 모바일 화면이 출시 때부터 모두 동작한다고 전제한다.</span><br>광고: 월 이용자 1명당 연 0.28달러(CrazyGames 추정치 기준). 80%가 보상형 영상이고 개발사에 60%를 나누면 우리 몫은 약 52%다.<br>상점: 한 해 동안 월 이용자의 0.5%(보수), 1%(기준), 3%(낙관)가 0.99달러짜리 스킨이나 스탬프를 2개 산다. 전액 우리 몫이다.<br>스폰서 매출은 넣지 않았다.')
s = sub(s, '이용자 수는 근거가 있는 예측이 아니라 목표로 세운 시나리오다. 출시 후 3개월의 실제 수치로 다시 계산한다.', '이용자 수는 목표로 세운 시나리오이고, 구매율은 근거 자료가 없는 가정이다. 출시 후 3개월의 실제 수치로 다시 계산한다.')
a = s.index('      <h2 style="margin: 14px 0 6px; font-size: 19px; font-weight: 600">연 광고 매출 (분배 전 / 우리 몫)</h2>')
b = s.index('      <h2 style="margin: 14px 0 6px; font-size: 19px; font-weight: 600">전망을 좌우하는 것</h2>')
def cell(v, first, bold):
    ad, shop, tot = v
    bt = 'var(--border)' if first else 'var(--border-subtle)'
    return '<span style="padding: 5px 0; border-top: 1px solid %s; text-align: right; font-variant-numeric: tabular-nums; line-height: 1.4"><span style="font-weight: %d">$%.1f만</span><br><span style="font-size: 11px; color: var(--text-secondary)">광고 %.2f + 상점 %.2f</span></span>' % (bt, 700 if bold else 400, tot, ad, shop)
t = '      <h2 style="margin: 14px 0 6px; font-size: 19px; font-weight: 600">연 매출, 우리 몫 (광고 + 상점)</h2>\n      <div style="display: grid; grid-template-columns: 92px repeat(3, minmax(0, 1fr)); column-gap: 14px; font-size: 13px; line-height: 1.5">\n'
for i, k in enumerate(['보수', '기준', '낙관']):
    bt = 'var(--border)' if i == 0 else 'var(--border-subtle)'
    t += '        <span style="padding: 5px 0; border-top: 1px solid %s; font-weight: %d">%s</span>' % (bt, 700 if k == '기준' else 600, k) + ''.join(cell(v, i == 0, k == '기준') for v in rows[k]) + '\n'
t += '      </div>\n      <p style="margin: 8px 0 0; font-size: 12px; line-height: 1.6; color: var(--text-secondary)">단위 만 달러. 그해 평균 월 이용자(연초와 연말의 중간값) × (광고 0.28달러 × 52%% + 구매율 × 1.98달러). 결제 수수료와 비용은 빼지 않았다. 기준 가정에서 우리 몫이 연 100만 달러가 되려면 월 이용자 약 %d만 명이 필요하다.</p>\n' % round(need / 1e4, -1)
s = s[:a] + t + s[b:]
s = sub(s, '상점과 스폰서가 붙으면 0.28달러를 넘는다. 광고만이면 기준 시나리오도 3년차에 연 10만 달러 수준', '우리 몫은 광고 0.15달러에 상점 0.02달러(기준)다. 스폰서는 그 위에 더해진다')
wr('PlanForecast.dc.html', s)

# ---- 11 수익 모델
s = rd('Plan05.dc.html')
s = sub(s, ' 화면과 구매 기록은 만들었고 결제는 아직 연결하지 않았다.', '')
s = sub(s, '상점 가격은 개당 0.99달러를 가정하며 매출 전망에는 넣지 않았다.', '상점은 개당 0.99달러, 기준 구매율 1%에서 1명당 연 약 0.02달러를 더한다. 전액 우리 몫이다.')
wr('Plan05.dc.html', s)

# ---- 15 투자 요청
s = rd('PlanAsk.dc.html')
s = sub(s, '게임 20~30개, 보상형 광고 연결, 약관, 금칙어 필터', '게임 20~30개, 보상형 광고, 상점 결제, 순위 알림, 모바일 화면, 약관, 금칙어 필터')
s = sub(s, '메신저 공유 확대, 순위 변동 알림, 모바일 화면, 상점 결제', '메신저 공유 확대, 주간 순위, 스킨과 스탬프 추가')
s = sub(s, '월 이용자 10만 명 (12쪽 기준 시나리오), 1명당 수익 실측', '월 이용자 10만 명 (12쪽 기준 시나리오), 1명당 광고 수익과 구매율 실측')
wr('PlanAsk.dc.html', s)

# ---- 03 해결
s = rd('PlanSolution.dc.html')
s = sub(s, ' 1~4는 사이트에서 동작하고, 5의 알림은 출시 후 붙인다.', '')
wr('PlanSolution.dc.html', s)

c = json.loads(rd('canvas.json'))
c['boards']['PlanForecast.dc.html']['title'] = '12 재무 전망 (모든 기능이 동작한다는 전제, 광고 + 상점)'
wr('canvas.json', json.dumps(c, ensure_ascii=False, indent=2))
