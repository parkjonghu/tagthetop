# Rebuilds the plan as an investor deck (사업계획서), 15 slides + 1 appendix.
#   python3 plan_ir.py <project dir> <shots dir>
# New or rewritten: Plan01 (cover), Plan02 (문제), PlanSolution (해결), Plan03 (제품),
#   PlanStatus (현재 상태), Plan06 (위험과 대응), PlanTeam (팀), PlanAsk (투자 요청).
# Edited in place: PlanSupply, PlanBench, Plan04, PlanMarketing, PlanRetention, Plan05,
#   PlanForecast, PlanAdmin. Run once on the pre-IR files (edits are not repeatable).
import sys, os, base64, re
P, SH = sys.argv[1], sys.argv[2]
rd = lambda n: open(os.path.join(P, n + '.dc.html'), encoding='utf-8').read()
def wr(n, s):
    open(os.path.join(P, n + '.dc.html'), 'w', encoding='utf-8').write(s)
src = rd('PlanAdmin')
HEAD = src[:src.index('</helmet>') + len('</helmet>\n')]
TAIL = src[src.index('</x-dc>'):]
B, B1 = 'border-top: 1px solid var(--border-subtle)', 'border-top: 1px solid var(--border)'
SEC = 'color: var(--text-secondary)'
def link(text, url): return '<a href="%s" target="_blank" rel="noopener" style="color: inherit; text-decoration: underline; text-underline-offset: 2px">%s</a>' % (url, text)
def page(title, no, body, gap=22):
    return HEAD.replace('TagTheTop 기획서 — 관리자와 게임 등록', 'TagTheTop 사업계획서 — ' + title) + '''<div style="width: 1280px; height: 720px; box-sizing: border-box; padding: 56px 72px; background: var(--bg-panel); color: var(--text-primary); font-family: var(--font-ui); word-break: keep-all; display: flex; flex-direction: column; gap: %dpx">
  <div style="display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 16px; border-bottom: 1px solid var(--border)">
    <h1 style="margin: 0; font-size: 32px; font-weight: 700">%s</h1>
    <span style="font-family: var(--font-mono); font-size: 14px; color: var(--text-secondary)">TagTheTop 사업계획서 · %s</span>
  </div>
%s</div>
''' % (gap, title, no, body) + TAIL
def H2(t, top=0, size=19): return '<h2 style="margin: %dpx 0 6px; font-size: %dpx; font-weight: 600">%s</h2>\n' % (top, size, t)
def cells(vals, first=False, pad=7, styles=None):
    b = B1 if first else B
    return ''.join('<span style="padding: %dpx 0; %s; %s">%s</span>' % (pad, b, (styles or {}).get(i, ''), v) for i, v in enumerate(vals)) + '\n'
W = {0: 'font-weight: 600'}
HC = {i: 'color: var(--text-secondary); font-size: 12px' for i in range(6)}
TODO = lambda t: '<span style="display: inline-block; padding: 1px 8px; border: 1px dashed var(--text-secondary); border-radius: 4px; color: var(--text-secondary)">%s</span>' % t
def renum(s, old, new, title=None, oldtitle=None):
    assert ('TagTheTop 기획서 · ' + old) in s, old
    s = s.replace('TagTheTop 기획서 · ' + old, 'TagTheTop 사업계획서 · ' + new).replace('<title>TagTheTop 기획서 — ', '<title>TagTheTop 사업계획서 — ')
    if title:
        assert s.count('>' + oldtitle + '</h1>') == 1, oldtitle
        s = s.replace('>' + oldtitle + '</h1>', '>' + title + '</h1>').replace('— ' + oldtitle + '</title>', '— ' + title + '</title>')
    return s
def sub(s, a, b, n=1):
    assert s.count(a) == n, (a[:50], s.count(a))
    return s.replace(a, b)

# ---------- 01 표지
s = rd('Plan01')
s = sub(s, '<title>TagTheTop 기획서 — 표지</title>', '<title>TagTheTop 사업계획서 — 표지</title>')
s = sub(s, '<span>서비스 기획서 · 초안 v0.1</span>', '<span>사업계획서 · 투자 검토용 초안</span>')
s = sub(s, '2026-11-17', '2026-12-09')
s = sub(s, '설치 없이 즐기는 캐주얼 게임 포털. 게임에서 높은 순위를 쟁취하면 이니셜과 메시지를 순위표에 남기고, 그 기록을 SNS에 공유해 널리 자랑할 수 있다.',
        '게임에서 차지한 순위에 이니셜과 메시지를 남기고, 그 기록을 SNS와 메신저로 퍼뜨리는 무설치 캐주얼 게임 포털.')
s = sub(s, '<span>대상 <span style="color: var(--text-primary)">글로벌 · PC 웹 우선</span></span>',
        '<span>단계 <span style="color: var(--text-primary)">제품 운영 중 · 정식 공개 전</span></span>\n    <span>대상 <span style="color: var(--text-primary)">글로벌 · PC 웹 우선</span></span>\n    <span>유치 금액 <span style="color: var(--text-primary)">[미정]</span></span>')
wr('Plan01', s)

# ---------- 02 문제
def prob(who, head, body, ev):
    return '''    <section style="display: flex; flex-direction: column; gap: 12px; padding-top: 14px; border-top: 1px solid var(--border)">
      <div style="font-size: 14px; color: var(--text-secondary)">%s</div>
      <div style="font-size: 27px; font-weight: 700; line-height: 1.35">%s</div>
      <p style="margin: 0; font-size: 18px; line-height: 1.7">%s</p>
      <p style="margin: auto 0 0; padding-top: 12px; border-top: 1px solid var(--border-subtle); font-size: 14px; line-height: 1.6; color: var(--text-secondary)">%s</p>
    </section>
''' % (who, head, body, ev)
MCV = 'https://mcvuk.com/business-news/why-browser-games-are-the-next-billion-dollar-bet/'
body = '''  <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 40px; flex-grow: 1">
''' + prob('플레이어', '잘해도 남는 것이 없다',
           '웹게임 포털은 게임 수와 추천으로 경쟁한다. 순위는 부가 기능이라 1등을 해도 알아주는 곳이 없고, 남에게 보여 줄 방법도 없다. 한 판 하고 떠나면 돌아올 이유가 없다.',
           '근거: Poki, CrazyGames의 화면 구성을 직접 본 결과다. 이용자 조사는 아직 하지 않았다.') \
  + prob('게임 개발자', '만들기는 쉬워졌는데 이용자를 만날 곳이 없다',
         'AI 코딩 도구로 게임 출시가 급증했다. 그러나 돈을 버는 게임은 거의 늘지 않았다. 개인 개발자는 이용자가 모이는 유통처가 필요하다.',
         '근거: 2025년 상반기 HTML5 웹게임 출시 15,000개, 전년의 약 3배. 같은 시기 2만 달러 이상 번 게임은 14% 증가에 그쳤다 (Playgama, Naavik · 4쪽).') \
  + prob('포털 사업자', '이용자 한 명이 내는 돈이 너무 적다',
         '광고 매출은 월 이용자 1명당 연 0.3달러 안팎이다. 광고비를 써서 이용자를 데려오면 남지 않는다. 유입 비용이 0에 가까워야 성립하는 사업이다.',
         '근거: CrazyGames의 외부 추정 매출을 월 이용자로 나눈 자체 계산 (5쪽).') + '''  </div>
  <div style="padding: 14px 20px; background: var(--bg-window); font-size: 17px; font-weight: 600; line-height: 1.5">세 문제의 답은 하나다. 플레이어가 자기 기록을 스스로 퍼뜨릴 이유를 만든다.</div>
'''
wr('Plan02', page('문제', '02', body))

# ---------- 03 해결
def step(n, t, d):
    return '''        <div style="padding: 16px 16px 20px; border: 1px solid var(--border); display: flex; flex-direction: column; gap: 8px">
          <span style="font-family: var(--font-mono); font-size: 22px; font-weight: 700; line-height: 1; color: var(--accent)">%s</span>
          <span style="font-size: 18px; font-weight: 600">%s</span>
          <span style="font-size: 15px; line-height: 1.55; color: var(--text-secondary)">%s</span>
        </div>
''' % (n, t, d)
body = '''  <div style="font-size: 24px; font-weight: 700; line-height: 1.4">순위가 주인공인 게임 포털. 1등 자리에 이니셜 3자와 메시지를 남기고, 그 기록이 링크가 되어 퍼진다.</div>
  <section>
      <div style="display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px">
''' + step('1', '바로 한 판', '설치도 가입도 없이 브라우저에서 시작한다.') \
    + step('2', '순위에 이름을 남긴다', '이니셜 3자와 메시지. 이 순간에만 가입을 권한다.') \
    + step('3', '기록을 공유한다', '기록마다 고유 링크와 카드 이미지가 생긴다. X, WhatsApp, LINE 등으로 보낸다.') \
    + step('4', '친구가 도전한다', '링크를 열면 기록과 「Beat this」 버튼이 보인다. 가입 없이 바로 플레이.') \
    + step('5', '밀리면 돌아온다', '순위를 빼앗기면 알리고, 되찾는 데 필요한 점수를 보여 준다.') + '''      </div>
      <div style="margin-top: 8px; padding: 8px 14px; border: 1px solid var(--border); border-top: none; font-size: 15px; text-align: center">5에서 다시 1로. 광고비 없이 도는 고리가 이 사업의 엔진이다. 1~4는 사이트에서 동작하고, 5의 알림은 출시 후 붙인다.</div>
  </section>
  <div style="display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: 44px; flex-grow: 1">
    <section>
''' + H2('문제와 해결') + '''      <div style="display: grid; grid-template-columns: 104px minmax(0, 1fr); column-gap: 14px; font-size: 16px; line-height: 1.55">
''' + cells(['플레이어', '차지한 순위가 사이트 맨 위에 걸리고, 메시지와 함께 자랑할 카드가 된다.'], True, 7, W) \
    + cells(['개발자', '연동 파일 하나로 올리고, 광고 수익의 60%(독점 70%)와 공유로 생기는 유입을 받는다.'], False, 7, W) \
    + cells(['포털', '이용자가 올린 기록 링크가 광고 대신 새 이용자를 데려온다.'], False, 7, W) + '''      </div>
    </section>
    <section>
''' + H2('공유가 통한다는 근거') + '''      <div style="font-size: 16px; line-height: 1.65">Wordle은 2021년 11월 1일 이용자 90명에서 약 두 달 뒤 30만 명, 몇 달 만에 하루 수백만 명이 됐다. 광고 없이 결과를 SNS에 올리는 문화로 퍼졌고, 뉴욕타임스가 100만 달러대에 인수했다.</div>
      <p style="margin: 8px 0 0; font-size: 12px; line-height: 1.6; color: var(--text-secondary)">출처: ''' + link('NPR 2022.1.31', 'https://www.npr.org/2022/01/31/1077089945/nyt-wordle') + '''. 다른 서비스의 사례이며 우리의 결과를 보장하지 않는다.</p>
    </section>
  </div>
'''
wr('PlanSolution', page('해결', '03', body, 20))

# ---------- 04 왜 지금 (PlanSupply)
s = renum(rd('PlanSupply'), '10', '04', '왜 지금인가', '게임 수급 환경')
wr('PlanSupply', s)

# ---------- 05 시장 (PlanBench)
s = renum(rd('PlanBench'), '11', '05', '시장 규모와 유사 서비스', '유사 서비스의 규모와 성장')
wr('PlanBench', s)

# ---------- 06 제품
def shot(n, cap, d):
    b64 = base64.b64encode(open(os.path.join(SH, n + '.jpg'), 'rb').read()).decode()
    return '''    <figure style="margin: 0; display: flex; flex-direction: column; gap: 8px">
      <img alt="%s" src="data:image/jpeg;base64,%s" style="display: block; width: 100%%; border: 1px solid var(--border)">
      <figcaption style="font-size: 13px; line-height: 1.55"><span style="font-weight: 600">%s</span><br><span style="color: var(--text-secondary)">%s</span></figcaption>
    </figure>
''' % (cap, b64, cap, d)
body = '''  <div style="font-size: 17px; line-height: 1.5"><span style="font-weight: 700">tagthetop.com에서 지금 동작한다.</span> 아래는 2026년 12월 9일의 실제 화면이다.</div>
  <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px">
''' + shot('home', '메인', '실시간 기록(Live records)이 맨 위에 온다. 그 아래가 게임 목록이다.') \
    + shot('game', '게임 페이지', '그 게임의 1위가 이니셜, 메시지와 함께 가장 크게 걸린다. 아래에서 바로 플레이한다.') \
    + shot('record', '기록 페이지', '기록마다 고유 주소. 카드 이미지와 공유 버튼, 도전 버튼 「Beat this」가 있다.') + '''  </div>
  <section>
      <div style="display: grid; grid-template-columns: 124px minmax(0, 1fr) 124px minmax(0, 1fr); column-gap: 14px; font-size: 13px; line-height: 1.55">
''' + cells(['랭킹과 명예의 전당', '게임별 순위. 합산 순위는 두지 않는다.', '기록 등록', '가입 없이 플레이, 등록할 때만 가입을 권한다.'], True, 6, {0: 'font-weight: 600', 2: 'font-weight: 600'}) \
    + cells(['공유', 'X, Facebook, WhatsApp, LINE, Telegram, 이미지 저장. 접속 국가에 따라 첫 공유처가 바뀐다.', '게임 연동', '연동 파일 하나와 호출 3개. 게임은 격리된 틀 안에서 돈다.'], False, 6, {0: 'font-weight: 600', 2: 'font-weight: 600'}) + '''      </div>
      <p style="margin: 8px 0 0; font-size: 12px; line-height: 1.6; color: var(--text-secondary)">연동된 게임은 2048 하나다. 목록의 나머지 16개는 자리만 잡아 둔 예시다. 화면에 보이는 기록은 내부 테스트다.</p>
  </section>
'''
wr('Plan03', page('제품', '06', body, 18))

# ---------- 07 현재 상태
def li(items, size=15):
    return '<div style="display: flex; flex-direction: column; font-size: %dpx; line-height: 1.5">' % size + ''.join(
        '<div style="padding: 6px 0; %s">%s</div>' % (B1 if i == 0 else B, t) for i, t in enumerate(items)) + '</div>\n'
body = '''  <div style="display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 3fr) minmax(0, 5fr); gap: 36px; flex-grow: 1">
    <section>
''' + H2('만들어 둔 것') + li([
    '사이트와 서버 운영 중 (tagthetop.com)',
    '가입과 로그인 (구글 계정)',
    '게임별 랭킹, 명예의 전당, 내 기록',
    '서버 점수 검증: 판 단위 기록, 최소 플레이 시간, 시간당 등록 한도, 검토 한도',
    '기록 링크, 카드 이미지, 공유처 6곳',
    '게임 연동 도구와 첫 게임 2048',
    '관리자: 게임, 기록 검토, 회원, 홈 화면',
    '자동 점검 248개 (서버 128, 화면 120)']) + '''      <p style="margin: 8px 0 0; font-size: 12px; line-height: 1.6; color: var(--text-secondary)">서버 비용은 현재 무료 요금제 안이고, 유료로 넘어가도 월 5달러부터다.</p>
    </section>
    <section>
''' + H2('아직 없는 것') + li([
    '<span style="font-weight: 600">이용자 지표. 정식 공개 전이다</span>',
    '게임 20개 이상',
    '광고 연결',
    '상점 결제 (화면만 있다)',
    '모바일 화면',
    '금칙어 필터, 순위 변동 알림',
    '약관과 개인정보 처리방침']) + '''      <p style="margin: 8px 0 0; font-size: 12px; line-height: 1.6; color: var(--text-secondary)">지금까지 기록 1건, 플레이 20회 미만. 모두 내부 테스트다.</p>
    </section>
    <section>
''' + H2('출시 후 3개월에 증명할 것') + '''      <div style="display: grid; grid-template-columns: 124px minmax(0, 1fr); column-gap: 14px; font-size: 15px; line-height: 1.55">
''' + cells(['<span style="color: var(--accent)">링크당 새 플레이</span>', '공유 링크 1건이 데려오는 새 플레이 수. <span style="font-weight: 600">1을 넘으면 광고비 없이 커진다.</span> 가장 중요한 숫자다.'], True, 7, W) \
    + cells(['공유율', '등록된 기록 중 공유로 이어진 비율'], False, 7, W) \
    + cells(['가입 전환율', '기록 등록 화면에서 가입한 비율'], False, 7, W) \
    + cells(['7일 재방문율', '첫 방문 뒤 7일 안에 다시 온 비율'], False, 7, W) \
    + cells(['1명당 광고 수익', '가정값 연 0.28달러를 실측으로 바꾼다'], False, 7, W) + '''      </div>
      <p style="margin: 12px 0 0; font-size: 14px; line-height: 1.65">링크 조회 수와 링크로 들어온 플레이는 사이트가 이미 세고 있다. 나머지 지표의 목표값은 첫 달 실측을 본 뒤 정한다. 근거 없는 목표를 미리 적지 않았다.</p>
    </section>
  </div>
'''
wr('PlanStatus', page('현재 상태와 검증 계획', '07', body))

# ---------- 08 경쟁과 차별점 (Plan04)
s = renum(rd('Plan04'), '04', '08', '경쟁과 차별점', '시장과 차별점')
s = sub(s, '<section style="display: flex; flex-direction: column; gap: 20px">\n      <h2 style="margin: 0; font-size: 20px; font-weight: 600">TagTheTop의 차별점</h2>',
        '<section style="display: flex; flex-direction: column; gap: 14px">\n      <h2 style="margin: 0; font-size: 20px; font-weight: 600">TagTheTop의 차별점</h2>')
s = sub(s, '      </div>\n    </section>\n  </div>\n</div>\n</x-dc>',
        '''      </div>
      <div style="margin-top: 2px; padding-top: 12px; border-top: 1px solid var(--border)"><div style="font-size: 17px; font-weight: 600">큰 포털이 따라 하면</div><div style="margin-top: 4px; font-size: 14px; line-height: 1.6; color: var(--text-secondary)">순위 기능은 누구나 붙일 수 있다. 방어는 쌓이는 것에서 나온다. 이용자가 남긴 기록과 메시지, 공유 링크로 들어오는 유입, 순위가 성립하는 게임만 고른 목록이다. 게임 수천 개를 가진 포털은 화면의 주인공을 순위로 바꾸기 어렵다. 다만 아직 증명된 방어력은 아니다.</div></div>
    </section>
  </div>
</div>
</x-dc>''')
s = sub(s, ' 국내 서비스는 아직 조사하지 않았다.', ' 규모와 매출은 5쪽.')
s = s.replace('margin-top: 4px; font-size: 15px; line-height: 1.6; color: var(--text-secondary)', 'margin-top: 4px; font-size: 14px; line-height: 1.55; color: var(--text-secondary)')
wr('Plan04', s)

# ---------- 09, 10 성장 전략
s = renum(rd('PlanMarketing'), '06', '09', '성장 전략 1 · 유입', '마케팅')
s = sub(s, ' 예산과 담당 [미정]', '')
wr('PlanMarketing', s)
s = renum(rd('PlanRetention'), '05', '10', '성장 전략 2 · 가입과 재방문', '가입과 리텐션')
assert s.count('[목표 미정]') == 2
s = s.replace(' [목표 미정]', '. 목표값은 출시 후 실측으로 정한다(7쪽)')
wr('PlanRetention', s)

# ---------- 11 수익 모델 (Plan05)
s = renum(rd('Plan05'), '07', '11')
s = sub(s, '>공유 카드 템플릿</span>', '>카드 스킨과 스탬프</span>')
s = sub(s, 'SNS 공유 카드의 기본 템플릿 1종은 무료, 추가 템플릿은 유료로 판다. 공유 창에서 미리 보고 그 자리에서 구매하며, 한 번 사면 모든 게임에서 쓴다.',
        '공유 카드의 기본 모양은 무료, 추가 스킨과 스탬프는 Gift Shop에서 판다. 한 번 사면 모든 게임에서 쓴다. 화면과 구매 기록은 만들었고 결제는 아직 연결하지 않았다.')
s = sub(s, '템플릿은 카드의 모양만 바꾼다.', '스킨은 카드의 모양만 바꾼다.')
s = sub(s, '>정해야 할 것</h2>', '>1명당 수익</h2>')
s = sub(s, '광고 빈도(매번 / 몇 판에 한 번) · 예상 매출 [트래픽 가정 필요] · 템플릿 가격과 묶음 판매 [가정: 개당 $0.99] · 결제 수단과 구매 보관용 계정',
        '광고는 월 이용자 1명당 연 약 0.28달러, 그중 우리 몫은 약 0.15달러로 가정한다(5쪽, 12쪽). 상점 가격은 개당 0.99달러를 가정하며 매출 전망에는 넣지 않았다.')
wr('Plan05', s)

# ---------- 12 재무 전망 (PlanForecast)
s = renum(rd('PlanForecast'), '12', '12', '재무 전망', '성장 전망')
s = sub(s, '공급은 충분하다(10쪽)', '공급은 충분하다(4쪽)')
s = sub(s, '거기서 1억 명까지 5년이 걸렸다.', '거기서 1억 명까지 5년이 걸렸다. 광고만으로 우리 몫이 연 100만 달러가 되려면 월 이용자 약 690만 명이 필요하다.')
wr('PlanForecast', s)

# ---------- 13 위험과 대응 (Plan06)
ST = {3: 'text-align: right; color: var(--text-secondary)'}
STW = {0: 'font-weight: 600', 3: 'text-align: right; color: var(--text-secondary)'}
body = '''  <section style="flex-grow: 1">
      <div style="display: grid; grid-template-columns: 136px minmax(0, 1fr) minmax(0, 1.25fr) 84px; column-gap: 20px; font-size: 14px; line-height: 1.5">
''' + cells(['위험', '왜 문제인가', '대응', '상태'], True, 5, {**HC, 3: 'text-align: right; color: var(--text-secondary); font-size: 12px'}) \
    + cells(['공유 고리가 돌지 않는다', '유일한 저비용 유입 통로다. 안 돌면 광고 모델이 성립하지 않는다.', '출시 후 3개월 동안 링크당 새 플레이를 잰다. 1에 못 미치면 카드, 문구, 공유처를 바꿔 다시 잰다.', '출시 후'], True, 7, STW) \
    + cells(['수익 규모', '광고는 1명당 연 0.3달러 안팎이다. 수백만 명이 되기 전에는 매출이 작다.', '운영비를 낮게 유지한다. 상점과 스폰서로 1명당 수익을 올린다.', '가정'], False, 7, STW) \
    + cells(['점수 조작', '1등이 조작되면 콘셉트가 무너진다.', '서버가 판마다 검증한다. 최소 플레이 시간, 등록 한도, 게임별 검토 한도, 관리자 검토.', '구현'], False, 7, STW) \
    + cells(['부적절한 메시지', '맨 위에 걸리고 SNS로 나간다.', '관리자의 메시지 숨김과 회원 차단은 있다. 금칙어 필터와 신고는 공개 전에 붙인다.', '일부'], False, 7, STW) \
    + cells(['게임 수와 품질', '순위가 성립하는 좋은 게임이 20개는 있어야 한다.', '공급은 넘친다(4쪽). 체크리스트로 골라 받고, 연동은 파일 하나로 끝낸다.', '1개 연동'], False, 7, STW) \
    + cells(['큰 포털의 모방', '기능은 쉽게 따라 한다.', '기록, 메시지, 공유 유입을 먼저 쌓는다(8쪽).', '미증명'], False, 7, STW) \
    + cells(['SNS 정책 변경', '공유 방식이나 링크 미리보기가 막힐 수 있다.', '공유처 6곳과 이미지 저장으로 나눠 둔다.', '구현'], False, 7, STW) \
    + cells(['법과 정책', '약관, 개인정보, 미성년 이용자, 국내 게임물 등급분류.', '공개 전에 약관을 갖춘다. 국내 서비스의 등급분류 의무는 전문가 확인이 필요하다.', '확인 필요'], False, 7, STW) + '''      </div>
  </section>
'''
wr('Plan06', page('위험과 대응', '13', body))

# ---------- 14 팀
body = '''  <div style="display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 56px; flex-grow: 1">
    <section>
''' + H2('창업자') + '''      <div style="padding: 16px 0; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); display: flex; flex-direction: column; gap: 10px; font-size: 15px; line-height: 1.6">
        <div style="font-size: 20px; font-weight: 700">''' + TODO('이름 · 직함 입력') + '''</div>
        <div>''' + TODO('경력 1: 이 사업과 닿는 경험 (게임, 웹 서비스, 콘텐츠 등)') + '''</div>
        <div>''' + TODO('경력 2: 만들거나 운영해 본 것, 숫자가 있으면 숫자로') + '''</div>
        <div>''' + TODO('왜 이 문제를 풀려 하는가') + '''</div>
      </div>
''' + H2('지금까지 한 일', 20) + '''      <div style="font-size: 15px; line-height: 1.7">창업자 한 명이 AI 코딩 도구로 기획부터 운영까지 만들었다. 사이트, 서버, 관리자, 게임 연동 도구, 자동 점검 248개다. 4쪽에서 말한 변화를 직접 겪은 사례다.</div>
    </section>
    <section>
''' + H2('채워야 할 역할') + '''      <div style="display: grid; grid-template-columns: 132px minmax(0, 1fr); column-gap: 14px; font-size: 14px; line-height: 1.55">
''' + cells(['게임 확보', '개발사를 찾고, 고르고, 연동을 돕는다. 출시 전 20개가 첫 과제다.'], True, 8, W) \
    + cells(['커뮤니티와 유입', '공유 카드, 짧은 영상, 출시 이벤트를 맡는다.'], False, 8, W) \
    + cells(['운영', '기록 검토, 신고 처리, 개발사 정산.'], False, 8, W) + '''      </div>
      <p style="margin: 10px 0 0; font-size: 13px; line-height: 1.6; color: var(--text-secondary)">역할 구성은 제안이다. 채용인지 협업인지, 언제인지는 정해지지 않았다.</p>
''' + H2('자문과 협력', 20) + '''      <div style="font-size: 15px; line-height: 1.7">''' + TODO('자문, 협력사, 확보한 개발사가 있으면 입력') + '''</div>
    </section>
  </div>
'''
wr('PlanTeam', page('팀', '14', body))

# ---------- 15 투자 요청
body = '''  <div style="display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 56px; flex-grow: 1">
    <section>
''' + H2('요청') + '''      <div style="display: grid; grid-template-columns: 104px minmax(0, 1fr); column-gap: 14px; font-size: 15px; line-height: 1.6">
''' + cells(['금액', TODO('미정')], True, 9, W) \
    + cells(['방식', TODO('미정: 지분, SAFE, 지원사업 등')], False, 9, W) \
    + cells(['기간', TODO('미정: 이 돈으로 버틸 개월 수')], False, 9, W) + '''      </div>
''' + H2('쓰는 곳', 22) + '''      <div style="display: grid; grid-template-columns: 104px minmax(0, 1fr); column-gap: 14px; font-size: 14px; line-height: 1.55">
''' + cells(['게임 확보', '개발사 연동 지원, 독점 게임 계약'], True, 7, W) \
    + cells(['인력', '게임 확보와 유입 담당 (14쪽)'], False, 7, W) \
    + cells(['유입 시험', '공유 카드와 짧은 영상 소재의 소액 광고'], False, 7, W) \
    + cells(['기반', '약관과 법률 검토, 결제 연결, 모바일 화면'], False, 7, W) + '''      </div>
      <p style="margin: 10px 0 0; font-size: 13px; line-height: 1.6; color: var(--text-secondary)">항목별 비율은 금액이 정해지면 채운다.</p>
    </section>
    <section>
''' + H2('이 돈으로 도달할 지점') + '''      <div style="display: grid; grid-template-columns: 96px minmax(0, 1fr) minmax(0, 1fr); column-gap: 16px; font-size: 14px; line-height: 1.55">
''' + cells(['시기', '할 일', '증명할 것'], True, 5, HC) \
    + cells(['출시 전', '게임 20~30개, 보상형 광고 연결, 약관, 금칙어 필터', '정식 공개'], True, 8, W) \
    + cells(['출시~3개월', '공유 카드와 문구를 바꿔 가며 측정', '링크당 새 플레이가 1을 넘는지. 이 사업의 성립 여부가 여기서 갈린다'], False, 8, W) \
    + cells(['4~12개월', '메신저 공유 확대, 순위 변동 알림, 모바일 화면, 상점 결제', '월 이용자 10만 명 (12쪽 기준 시나리오), 1명당 수익 실측'], False, 8, W) + '''      </div>
''' + H2('다음 단계의 조건', 22) + '''      <div style="font-size: 15px; line-height: 1.7">링크당 새 플레이가 1을 넘은 상태로 월 이용자 10만 명에 닿으면, 같은 고리를 모바일과 메신저권으로 넓히는 다음 투자를 요청한다. 닿지 못하면 규모를 키우지 않고 고리부터 고친다.</div>
    </section>
  </div>
'''
wr('PlanAsk', page('투자 요청', '15', body))

# ---------- 부록 A (PlanAdmin)
s = renum(src, '09', '부록 A')
s = sub(s, 'tagTheTop.gameOver(score)', 'TagTheTop.gameOver(score)')
s = sub(s, '상단 이미지 3장(이미지, 문구, 버튼, 노출 기간)', '상단 이미지 1~6장(이미지, 문구, 버튼)')
a = s.index('      <h2 style="margin: 16px 0 6px; font-size: 20px; font-weight: 600">정해야 할 것</h2>')
b = s.index('    </section>', a)
s = s[:a] + s[b:]
wr('PlanAdmin', s)
print('ok')
