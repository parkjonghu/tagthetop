# Builds the plan slide "게임 수급 환경" (TagTheTop 기획서 · 10) from the PlanAdmin slide's shell.
import sys, os
P = sys.argv[1]
src = open(os.path.join(P, 'PlanAdmin.dc.html'), encoding='utf-8').read()
head = src[:src.index('</helmet>') + len('</helmet>\n')].replace('TagTheTop 기획서 — 관리자와 게임 등록', 'TagTheTop 기획서 — 게임 수급 환경')
tail = src[src.index('</x-dc>'):]
B = 'padding: 6px 0; border-top: 1px solid var(--border-subtle)'
B1 = 'padding: 6px 0; border-top: 1px solid var(--border)'
def why(n, key, text, first=False):
    b = B1 if first else B
    return ('        <span style="%s; font-family: var(--font-mono); color: var(--text-secondary)">%s</span><span style="%s; font-weight: 600">%s</span><span style="%s">%s</span>\n' % (b, n, b, key, b, text))
def ev(num, text, source, url, first=False):
    b = B1 if first else B
    return ('        <span style="%s; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap">%s</span><span style="%s">%s</span><span style="%s; color: var(--text-secondary)"><a href="%s" target="_blank" rel="noopener" style="color: inherit; text-decoration: underline; text-underline-offset: 2px">%s</a></span>\n' % (b, num, b, text, b, url, source))
body = '''<div style="width: 1280px; height: 720px; box-sizing: border-box; padding: 56px 72px; background: var(--bg-panel); color: var(--text-primary); font-family: var(--font-ui); word-break: keep-all; display: flex; flex-direction: column; gap: 24px">
  <div style="display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 16px; border-bottom: 1px solid var(--border)">
    <h1 style="margin: 0; font-size: 32px; font-weight: 700">게임 수급 환경</h1>
    <span style="font-family: var(--font-mono); font-size: 14px; color: var(--text-secondary)">TagTheTop 기획서 · 10</span>
  </div>
  <div style="display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 48px; flex-grow: 1">
    <section>
      <h2 style="margin: 0 0 8px; font-size: 20px; font-weight: 600">지금 게임을 구하기 쉬운 이유</h2>
      <div style="display: grid; grid-template-columns: 20px 92px minmax(0, 1fr); column-gap: 12px; font-size: 14px; line-height: 1.55">
''' + why('1', '만드는 사람', 'AI 코딩 도구(바이브 코딩)로 1인 개발자와 비전공자가 며칠 만에 게임을 완성한다.', True) \
    + why('2', '같은 형식', '이렇게 만든 게임의 상당수가 브라우저에서 바로 도는 웹게임이다. 설치 없는 우리 포탈과 형식이 같다.') \
    + why('3', '갈 곳 부족', '출시는 급증했지만 수익을 내는 게임은 거의 늘지 않았다. 개발자는 이용자가 모이는 유통처를 찾는다.') \
    + why('4', '쉬운 연동', '연동 파일 하나와 호출 3개면 등록된다. 첫 게임 2048은 원본을 고치지 않고 붙였다.') + '''      </div>
      <h2 style="margin: 16px 0 6px; font-size: 20px; font-weight: 600">우리에게 뜻하는 것</h2>
      <div style="font-size: 14px; line-height: 1.7">게임 확보에 큰 비용이 들지 않는다. 개발자에게는 광고 수익 배분(60:40, 독점 70:30)과 랭킹·공유로 생기는 유입을 준다. 공급이 넘치는 시장에서는 만드는 쪽보다 모으고 고르는 쪽이 유리하다.</div>
      <h2 style="margin: 16px 0 6px; font-size: 20px; font-weight: 600">주의</h2>
      <div style="font-size: 14px; line-height: 1.7">수가 늘어난 만큼 품질 차이가 크다. 등록 체크리스트와 점수 검토 한도로 골라 받는 것이 전제다.</div>
    </section>
    <section>
      <h2 style="margin: 0 0 8px; font-size: 20px; font-weight: 600">근거 자료</h2>
      <div style="display: grid; grid-template-columns: 92px minmax(0, 1fr) 150px; column-gap: 12px; font-size: 12.5px; line-height: 1.5">
''' + ev('19,112개', '2025년 Steam 출시 게임, 역대 최다. 이 중 9,327개는 리뷰가 10개 미만', 'SteamDB, TechSpot', 'https://www.techspot.com/news/110592-nearly-half-19000-games-released-steam-year-went.html', True) \
    + ev('+118%, +73%', '2025년 11월~2026년 5월 iOS, Android 게임 출시 증가율(전년 대비). 약 18만 1천 개. 주원인으로 바이브 코딩을 지목', 'ATTN Economy, 게임메카 2026.7.3', 'https://www.gamemeca.com/en/view.php?gid=1777379') \
    + ev('약 3배', '2025년 상반기 HTML5 웹게임 출시 15,000개, 전년 대비', 'Playgama, MCV/Develop 2026.8.10', 'https://mcvuk.com/business-news/why-browser-games-are-the-next-billion-dollar-bet/') \
    + ev('1,000개 이상', '2025 바이브 코딩 게임잼 출품작. AI로 만든 웹게임 대회', 'levels.io 2025.4.23', 'https://levels.io/winners-of-the-2025-vibe-code-game-jam') \
    + ev('67%', '토스 미니앱 파트너 중 1인 개발자 비중. 미니앱은 약 100개에서 1년 만에 1만 개 이상으로', '토스, 서울경제TV 2026.12.8', 'https://www.sentv.co.kr/article/view/sentv202612080010') \
    + ev('월 71건', '2026년 11월 모바일 게임 간소화 심의. 연간 예상 수요가 약 100건이었다. 등급위는 AI를 쓰는 개인 개발자 증가의 영향으로 본다', '게임콘텐츠등급분류위원회, 서울경제TV 2026.12.8', 'https://www.sentv.co.kr/article/view/sentv202612080010') \
    + ev('40%', '생성형 AI를 쓰는 게임 업계 종사자. 전년보다 4%p 증가(응답 2,300명 이상)', 'GDC 업계 현황 조사 2026', 'https://bestgamesworld.com/news/game-developers-generative-ai-survey') \
    + ev('+14%', '2025년 12월~2026년 2월, 2만 달러 이상 번 게임 증가율. 출시 급증이 수익으로 이어지지 않는다', 'Naavik, 게임메카 2026.7.3', 'https://www.gamemeca.com/en/view.php?gid=1777379') \
    + ev('1억 명', 'Poki 월 이용자. 2020년 1천만 명에서 증가. 웹게임 수요도 함께 커졌다', 'MCV/Develop 2026.8.10', 'https://mcvuk.com/business-news/why-browser-games-are-the-next-billion-dollar-bet/') + '''      </div>
      <p style="margin: 10px 0 0; font-size: 12px; line-height: 1.6; color: var(--text-secondary)">2026년 12월 9일 조사. 수치는 각 보도와 발표 기준이며, 출처 이름을 누르면 원문이 열린다.</p>
    </section>
  </div>
</div>
'''
open(os.path.join(P, 'PlanSupply.dc.html'), 'w', encoding='utf-8').write(head + body + tail)
print('plan supply written')
