# Business plan, opening pages rebuilt so the reader knows what the service is before the problem:
# Note: after this ran, page 3 lost its lower blocks (answer table, Wordle) and Wordle became a row on page 4, edited by hand on the canvas. Do not rerun over the current canvas.
#   01 cover: one sentence that defines the business
#   02 problem: the player's problem only (the pain, how portals handle it today, where that falls short)
#   03 solution: the definition of the service first, then the loop, then problem-to-answer
#   04 why it is a business, and why now: free acquisition through sharing + game supply
#   python3 design/tools/plan_opening.py <plan canvas project dir>
import json, os, re, sys
P = sys.argv[1]
rd = lambda n: open(os.path.join(P, n), encoding='utf-8').read()
wr = lambda n, s: open(os.path.join(P, n), 'w', encoding='utf-8').write(s)
ONE = '게임 순위에 이름과 메시지를 남기고, 그 기록을 공유하는 웹게임 포털'

# 01
s = rd('Plan01.dc.html')
if ONE not in s:
    a = '    <div style="font-size: 36px; font-weight: 600; line-height: 1.3">순위를 쟁취하고, 당신의 메시지를 남기세요.</div>'
    assert a in s
    s = s.replace(a, '    <div style="font-size: 34px; font-weight: 600; line-height: 1.35; word-break: keep-all">%s</div>\n    <div style="font-size: 20px; line-height: 1.4; color: var(--text-secondary)">“순위를 쟁취하고, 당신의 메시지를 남기세요.”</div>' % ONE)
    wr('Plan01.dc.html', s)

# 02
s = rd('Plan02.dc.html')
i = s.index('  </div>\n', s.index('<h1')) + len('  </div>\n'); j = s.index('</x-dc>')
col = lambda tag, head, ps, src: '''    <section style="display: flex; flex-direction: column; gap: 12px; padding-top: 14px; border-top: 1px solid var(--border)">
      <div style="font-size: 14px; color: var(--text-secondary)">%s</div>
      <div style="font-size: 25px; font-weight: 700; line-height: 1.3">%s</div>
%s      <p style="margin: auto 0 0; padding-top: 12px; border-top: 1px solid var(--border-subtle); font-size: 14px; line-height: 1.6; color: var(--text-secondary)">%s</p>
    </section>
''' % (tag, head, ''.join('      <p style="margin: 0; font-size: 16px; line-height: 1.65">%s</p>\n' % p for p in ps), src)
B = lambda t: '<span style="font-weight: 700">%s</span>' % t
body = '''  <div style="font-size: 17px; line-height: 1.5; color: var(--text-secondary); margin-top: -6px">웹게임을 하는 사람이 지금 겪는 일이다.</div>
  <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 40px; flex-grow: 1">
''' + col('플레이어의 문제', '잘해도 알아주는 사람이 없다',
          ['1등을 해도 알아주는 곳이 없고, 남에게 보여 줄 방법도 없다. 판이 끝나면 기록도 함께 사라진다.',
           '그래서 오래 머물 이유가 없다. 이용자는 %s, 잘된 게임도 %s다.' % (B('게임 2~3개를 옮겨 다니고'), B('다음 날 돌아오는 사람이 10~15%'))],
          '근거: <a href="https://poki.com/blog/state-of-web-gaming-report-2026" target="_blank" rel="noopener" style="color: inherit; text-decoration: underline; text-underline-offset: 2px">Poki 웹게임 현황 보고서 2026</a>(미국·영국 이용자 조사), <a href="https://docs.crazygames.com/resources/basic-launch-metrics/" target="_blank" rel="noopener" style="color: inherit; text-decoration: underline; text-underline-offset: 2px">CrazyGames 개발자 지침</a>의 목표치.') \
    + col('지금의 방법', '포털은 게임 수와 추천으로 경쟁한다',
          ['웹게임 포털은 더 많은 게임을 모으고, 다음에 할 게임을 권하는 데 집중한다.',
           '순위는 게임마다 따로 있는 부가 기능이다. 사이트가 기록을 모아 보여 주거나 밖으로 내보내지 않는다.'],
          '근거: 경쟁 서비스 비교(8쪽). 자체 관찰이다.') \
    + col('모자란 점', '겨루고 자랑할 장치가 없다',
          ['웹게임 이용자의 %s. 그런데 포털에는 친구에게 기록을 보여 주거나 도전을 보낼 방법이 없다.' % B('절반 이상은 친구·가족과 함께 한다'),
           '우리가 살펴본 주요 포털 가운데 순위와 공유를 중심에 둔 곳은 없다.'],
          '근거: Poki 웹게임 현황 보고서 2026, 경쟁 서비스 비교(8쪽). 우리 이용자 조사는 아직 하지 않았다.') + '''  </div>
</div>
'''
wr('Plan02.dc.html', s[:i] + body + s[j:])

# 03
s = rd('PlanSolution.dc.html')
i = s.index('  <div style="display: flex; flex-direction: column; gap: 6px">'); j = s.index('  <section>', i)
s = s[:i] + '''  <div style="display: flex; flex-direction: column; gap: 6px">
    <div style="font-size: 26px; font-weight: 700; line-height: 1.4">TagTheTop은 순위가 주인공인 웹게임 포털이다.</div>
    <div style="font-size: 17px; line-height: 1.5; color: var(--text-secondary)">1등 자리에 이니셜 3자와 메시지를 남기고, 그 기록이 링크가 되어 퍼진다. 플레이어가 자기 기록을 스스로 퍼뜨릴 이유를 만든다.</div>
  </div>
''' + s[j:]
i = s.index('<h2 style="margin: 0px 0 6px; font-size: 19px; font-weight: 600">'); j = s.index('      </div>\n    </section>', i)
row = lambda a, b, first=False: '<span style="padding: 7px 0; border-top: 1px solid var(--border%s); font-weight: 600">%s</span><span style="padding: 7px 0; border-top: 1px solid var(--border%s); ">%s</span>\n' % ('' if first else '-subtle', a, '' if first else '-subtle', b)
s = s[:i] + '''<h2 style="margin: 0px 0 6px; font-size: 19px; font-weight: 600">2쪽의 문제에 대한 답</h2>
      <div style="display: grid; grid-template-columns: 168px minmax(0, 1fr); column-gap: 14px; font-size: 16px; line-height: 1.55">
''' + row('남는 것이 없다', '차지한 순위가 사이트 맨 위에 걸리고, 메시지와 함께 남는다.', True) \
    + row('순위가 부가 기능이다', '홈, 게임 페이지, 명예의 전당이 모두 순위를 중심으로 짜여 있다.') \
    + row('자랑할 장치가 없다', '기록마다 링크와 카드가 생기고, 받은 사람은 바로 도전한다.') + s[j:]
wr('PlanSolution.dc.html', s)

# 04
s = rd('PlanSupply.dc.html')
s = s.replace('<h1 style="margin: 0; font-size: 32px; font-weight: 700">왜 지금인가</h1>', '<h1 style="margin: 0; font-size: 32px; font-weight: 700">왜 사업이 되고, 왜 지금인가</h1>')
i = s.index('    <section>'); j = s.index('    <section>', i + 20)
def g(n, a, b, first=False):
    k = '' if first else '-subtle'
    return ('        <span style="padding: 5px 0; border-top: 1px solid var(--border%s); font-family: var(--font-mono); color: var(--text-secondary)">%s</span>'
            '<span style="padding: 5px 0; border-top: 1px solid var(--border%s); font-weight: 600">%s</span><span style="padding: 5px 0; border-top: 1px solid var(--border%s)">%s</span>\n' % (k, n, k, a, k, b))
left = '''    <section>
      <h2 style="margin: 0 0 6px; font-size: 20px; font-weight: 600">왜 사업이 되는가: 유입에 돈이 들지 않는다</h2>
      <div style="font-size: 14px; line-height: 1.7">웹게임 포털의 광고 매출은 월 이용자 1명당 연 0.3달러 안팎이다(5쪽). 광고비를 써서 이용자를 데려오면 남지 않는다. <span style="font-weight: 700">우리는 이용자가 올린 기록 링크가 다음 이용자를 데려온다.</span> 유입 비용이 0에 가까워야 성립하는 사업에서, 공유가 곧 유입인 구조다.</div>
      <h2 style="margin: 14px 0 6px; font-size: 20px; font-weight: 600">왜 지금인가: 게임을 구하기 쉽다</h2>
      <div style="display: grid; grid-template-columns: 20px 92px minmax(0, 1fr); column-gap: 12px; font-size: 14px; line-height: 1.5">
''' + g(1, '만드는 사람', 'AI 코딩 도구로 1인 개발자와 비전공자가 며칠 만에 게임을 완성한다.', True) \
    + g(2, '같은 형식', '그 상당수가 브라우저에서 바로 도는 웹게임이다. 우리 포털과 형식이 같다.') \
    + g(3, '갈 곳 부족', '출시는 급증했지만 수익을 내는 게임은 거의 늘지 않았다. 개발자는 이용자가 모이는 곳을 찾는다.') \
    + g(4, '쉬운 연동', '연동 파일 하나만 붙이면 등록된다.') + '''      </div>
      <h2 style="margin: 14px 0 6px; font-size: 20px; font-weight: 600">우리에게 뜻하는 것</h2>
      <div style="font-size: 14px; line-height: 1.7"><span style="font-weight: 700">개발자의 어려움이 곧 우리의 공급원이다.</span> 게임 확보에 큰 비용이 들지 않는다. 개발자에게는 광고 수익 배분(60:40, 독점 70:30)과 공유로 생기는 유입을 준다. 다만 품질 차이가 커서, 등록 체크리스트와 점수 검토 한도로 골라 받는 것이 전제다.</div>
    </section>
'''
s = s[:i] + left + s[j:]
wr('PlanSupply.dc.html', s)

cp = os.path.join(P, 'canvas.json'); c = json.load(open(cp, encoding='utf-8')); b = c['boards']
b['Plan01.dc.html']['title'] = '01 표지 (사업을 정의하는 한 문장)'
b['Plan02.dc.html']['title'] = '02 문제 (플레이어: 문제, 지금의 방법, 모자란 점)'
b['PlanSolution.dc.html']['title'] = '03 해결 (서비스 정의, 공유 고리)'
b['PlanSupply.dc.html']['title'] = '04 왜 사업이 되고, 왜 지금인가 (공유 유입, 게임 공급 급증과 근거 자료)'
open(cp, 'w', encoding='utf-8').write(json.dumps(c, ensure_ascii=False, indent=2))
print('ok')
