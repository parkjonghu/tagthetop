# Builds two plan slides from the PlanAdmin slide's shell:
#   PlanBench.dc.html    "유사 서비스의 규모와 성장" (TagTheTop 기획서 · 11)
#   PlanForecast.dc.html "성장 전망"               (TagTheTop 기획서 · 12)
import sys, os
P = sys.argv[1]
src = open(os.path.join(P, 'PlanAdmin.dc.html'), encoding='utf-8').read()
HEAD = src[:src.index('</helmet>') + len('</helmet>\n')]
TAIL = src[src.index('</x-dc>'):]
B, B1 = 'border-top: 1px solid var(--border-subtle)', 'border-top: 1px solid var(--border)'
def link(text, url): return '<a href="%s" target="_blank" rel="noopener" style="color: inherit; text-decoration: underline; text-underline-offset: 2px">%s</a>' % (url, text)
def cells(vals, first=False, pad=7, styles=None):
    b = B1 if first else B
    out = ''
    for i, v in enumerate(vals):
        st = (styles or {}).get(i, '')
        out += '<span style="padding: %dpx 0; %s; %s">%s</span>' % (pad, b, st, v)
    return '        ' + out + '\n'
def page(title, no, body):
    return HEAD.replace('TagTheTop 기획서 — 관리자와 게임 등록', 'TagTheTop 기획서 — ' + title) + '''<div style="width: 1280px; height: 720px; box-sizing: border-box; padding: 56px 72px; background: var(--bg-panel); color: var(--text-primary); font-family: var(--font-ui); word-break: keep-all; display: flex; flex-direction: column; gap: 22px">
  <div style="display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 16px; border-bottom: 1px solid var(--border)">
    <h1 style="margin: 0; font-size: 32px; font-weight: 700">%s</h1>
    <span style="font-family: var(--font-mono); font-size: 14px; color: var(--text-secondary)">TagTheTop 기획서 · %s</span>
  </div>
%s</div>
''' % (title, no, body) + TAIL
H2 = lambda t, top=0: '      <h2 style="margin: %dpx 0 6px; font-size: 19px; font-weight: 600">%s</h2>\n' % (top, t)
HEADCELL = 'color: var(--text-secondary); font-size: 12px'
W = {0: 'font-weight: 600'}

# ---------- 11
bench = '''  <div style="display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: 44px; flex-grow: 1">
    <section>
''' + H2('주요 서비스') + '''      <div style="display: grid; grid-template-columns: 96px minmax(0, 1.15fr) minmax(0, 1fr) minmax(0, 1fr); column-gap: 14px; font-size: 13px; line-height: 1.5">
''' + cells(['서비스', '규모', '매출', '성장'], True, 5, {0: HEADCELL, 1: HEADCELL, 2: HEADCELL, 3: HEADCELL}) \
    + cells(['Poki', '월 이용자 1억 명, 월 10억 플레이. 직원 65명, 개발사 600곳 이상', '비공개. 외부 투자 없이 운영. 상위 개발사는 연 최대 100만 유로', '매출이 2020년부터 매년 50% 증가. 월 이용자는 5년에 10배'], True, 7, W) \
    + cells(['CrazyGames', '월 이용자 3,500만~5,000만 명, 게임 4,000개 이상', '2025년 약 1,390만 달러(외부 추정, 회사 발표 아님)', '월 방문 5년간 +673%. 2025년 1,000만 유로 이상 투자 유치'], False, 7, W) \
    + cells(['Azerion', '캐주얼 게임 유통망 운영, 상장사', '2025년 그룹 5억 7,000만 유로. 대부분 광고 플랫폼', '그룹 +3%. 자체 게임 부문은 매각'], False, 7, W) \
    + cells(['NYT Games', 'Wordle 등 소수의 게임, 구독형', '2025년 모바일 앱 결제 약 6,900만 달러(추정)', '2026년은 연 1억 달러 속도'], False, 7, W) + '''      </div>
      <p style="margin: 10px 0 0; font-size: 12px; line-height: 1.6; color: var(--text-secondary)">상위 포탈은 비상장이라 매출을 공개하지 않는다. 이용자 수는 회사 발표, 매출은 외부 추정이다. 출처: ''' \
    + link('Poki 발표', 'https://finance.yahoo.com/sectors/technology/articles/poki-announces-milestone-625-million-050000965.html') + ', ' \
    + link('Bloomberg', 'https://www.bloomberg.com/news/articles/2025-11-07/video-games-hottest-new-platform-is-an-old-one-websites') + ', ' \
    + link('GetLatka', 'https://getlatka.com/companies/about.crazygames.com') + ', ' \
    + link('Azerion 실적', 'https://finance.yahoo.com/news/azerion-publishes-interim-unaudited-financial-063000751.html') + ', ' \
    + link('PocketGamer.biz', 'https://www.pocketgamer.biz/the-nyt-games-blueprint/') + ', ' \
    + link('MCV/Develop', 'https://mcvuk.com/business-news/why-browser-games-are-the-next-billion-dollar-bet/') + '''. 2026년 12월 9일 조사.</p>
    </section>
    <section>
''' + H2('시장 규모') + '''      <div style="display: grid; grid-template-columns: 118px minmax(0, 1fr); column-gap: 12px; font-size: 13px; line-height: 1.5">
''' + cells(['Google · Kantar', '웹게임 매출 2021년 10억 3,000만 달러, 2028년 30억 9,000만 달러 전망(3배)'], True, 6, W) \
    + cells(['TBRC', '브라우저 게임 2025년 78억 달러, 2026년 80억 달러(+2.6%)'], False, 6, W) \
    + cells(['Statista · Inkwood', '192억 8,000만 달러, 2032년 284억 4,000만 달러 전망'], False, 6, W) + '''      </div>
      <p style="margin: 8px 0 0; font-size: 12px; line-height: 1.6; color: var(--text-secondary)">조사마다 범위가 달라 숫자가 크게 다르다. 상위 두 포탈의 이용자 급증은 어느 자료에서나 같다.</p>
''' + H2('개발사 배분율', 14) + '''      <div style="display: grid; grid-template-columns: 118px minmax(0, 1fr); column-gap: 12px; font-size: 13px; line-height: 1.5">
''' + cells(['TagTheTop', '60%, 독점 게임 70%'], True, 5, {0: 'font-weight: 700', 1: 'font-weight: 700'}) \
    + cells(['CrazyGames', '광고 60%, 게임 내 결제 70%'], False, 5, W) \
    + cells(['Poki · Y8', '50%'], False, 5, W) \
    + cells(['GameDistribution', '33%'], False, 5, W) + '''      </div>
''' + H2('읽는 법', 14) + '''      <div style="font-size: 13px; line-height: 1.65">광고만으로는 이용자 1명당 연 0.3달러 안팎(CrazyGames 추정 매출 ÷ 월 이용자, 자체 계산)이다. 규모가 전부인 사업이라, 공유로 유입 비용을 낮추고 상점으로 1명당 수익을 높이는 것이 우리의 길이다.</div>
    </section>
  </div>
'''
open(os.path.join(P, 'PlanBench.dc.html'), 'w', encoding='utf-8').write(page('유사 서비스의 규모와 성장', '11', bench))

# ---------- 12
R = 'text-align: right; font-variant-numeric: tabular-nums'
def scen(name, y1, y2, y3, first=False, bold=False):
    st = {0: 'font-weight: 600', 1: R, 2: R, 3: R}
    if bold: st = {0: 'font-weight: 700', 1: R + '; font-weight: 700', 2: R + '; font-weight: 700', 3: R + '; font-weight: 700'}
    return cells([name, y1, y2, y3], first, 6, st)
forecast = '''  <div style="display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 44px; flex-grow: 1">
    <section>
''' + H2('출시 후 단계') + '''      <div style="display: grid; grid-template-columns: 84px minmax(0, 1fr); column-gap: 12px; font-size: 13px; line-height: 1.55">
''' + cells(['지금', '사이트, 가입, 랭킹, 기록 페이지와 공유, 첫 게임(2048)까지 운영 중'], True, 6, W) \
    + cells(['출시~3개월', '게임 20~30개 확보, 보상형 광고 연결, 약관 정비. 목표는 "공유 링크 1건이 새 플레이 몇 건을 데려오는가"를 재는 것'], False, 6, W) \
    + cells(['4~12개월', '카카오톡 등 메신저 공유, 순위를 빼앗겼을 때 알림, 모바일 화면, 상점 결제'], False, 6, W) \
    + cells(['2년차', '게임 100개 이상, 다국어, 주간 대회와 스폰서'], False, 6, W) \
    + cells(['3년차', '개발사 직접 등록, 해외 메신저권 확장'], False, 6, W) + '''      </div>
''' + H2('가정', 14) + '''      <div style="font-size: 13px; line-height: 1.65">광고 매출은 월 이용자 1명당 연 0.28달러(CrazyGames 추정치 기준). 그중 80%가 보상형 영상이고 개발사에 60%를 나누면 우리 몫은 약 52%다. 상점 매출은 넣지 않았다. 서버 비용은 월 5달러 수준에서 시작한다.</div>
      <p style="margin: 10px 0 0; font-size: 12px; line-height: 1.6; color: var(--text-secondary)">이용자 수는 근거가 있는 예측이 아니라 목표로 세운 시나리오다. 출시 후 3개월의 실제 수치로 다시 계산한다.</p>
    </section>
    <section>
''' + H2('연말 월 이용자') + '''      <div style="display: grid; grid-template-columns: 92px repeat(3, minmax(0, 1fr)); column-gap: 14px; font-size: 13px; line-height: 1.5">
''' + cells(['시나리오', '1년차', '2년차', '3년차'], True, 5, {0: HEADCELL, 1: HEADCELL + '; text-align: right', 2: HEADCELL + '; text-align: right', 3: HEADCELL + '; text-align: right'}) \
    + scen('보수', '3만 명', '10만 명', '25만 명', True) + scen('기준', '10만 명', '40만 명', '100만 명', bold=True) + scen('낙관', '30만 명', '150만 명', '500만 명') + '''      </div>
''' + H2('연 광고 매출 (분배 전 / 우리 몫)', 14) + '''      <div style="display: grid; grid-template-columns: 92px repeat(3, minmax(0, 1fr)); column-gap: 14px; font-size: 13px; line-height: 1.5">
''' + scen('보수', '$4천 / $2천', '$1.8만 / $0.9만', '$4.9만 / $2.5만', True) + scen('기준', '$1.4만 / $0.7만', '$7만 / $3.6만', '$19.6만 / $10.2만', bold=True) + scen('낙관', '$4.2만 / $2.2만', '$25만 / $13만', '$91만 / $47만') + '''      </div>
      <p style="margin: 8px 0 0; font-size: 12px; line-height: 1.6; color: var(--text-secondary)">그해 평균 월 이용자(연초와 연말의 중간값) × 0.28달러. 참고: Poki는 월 1,000만 명에 6년, 거기서 1억 명까지 5년이 걸렸다.</p>
''' + H2('전망을 좌우하는 것', 14) + '''      <div style="display: grid; grid-template-columns: 92px minmax(0, 1fr); column-gap: 14px; font-size: 13px; line-height: 1.55">
''' + cells(['공유 유입', '기록 링크 1건이 데려오는 새 플레이 수. 1을 넘으면 광고비 없이 커진다. 사이트가 이미 재고 있다'], True, 5, W) \
    + cells(['1명당 수익', '상점과 스폰서가 붙으면 0.28달러를 넘는다. 광고만이면 기준 시나리오도 3년차에 연 10만 달러 수준'], False, 5, W) \
    + cells(['게임 수와 품질', '공급은 충분하다(10쪽). 골라 받는 속도가 한계다'], False, 5, W) + '''      </div>
    </section>
  </div>
'''
open(os.path.join(P, 'PlanForecast.dc.html'), 'w', encoding='utf-8').write(page('성장 전망', '12', forecast))
print('plan market written')
