# Business plan: page 02 문제 now states the player's and the portal's problem (the two that page 03 answers)
# and the gap between them. The developer supply story lives on page 04 only.
#   python3 design/tools/plan_problem.py <plan canvas project dir>
import json, os, re, sys
P = sys.argv[1]
rd = lambda n: open(os.path.join(P, n), encoding='utf-8').read()
wr = lambda n, s: open(os.path.join(P, n), 'w', encoding='utf-8').write(s)

# --- 02: reorder to player, portal, gap ---
s = rd('Plan02.dc.html')
secs = re.findall(r'    <section style="display: flex; flex-direction: column; gap: 12px; padding-top: 14px; border-top: 1px solid var\(--border\)">.*?    </section>\n', s, flags=re.S)
if len(secs) == 3 and '게임 개발자' in secs[0]:
    dev, portal, player = secs
    gap = '''    <section style="display: flex; flex-direction: column; gap: 12px; padding-top: 14px; border-top: 1px solid var(--border)">
      <div style="font-size: 14px; color: var(--text-secondary)">빈자리</div>
      <div style="font-size: 25px; font-weight: 700; line-height: 1.3">두 문제는 같은 곳에서 만난다</div>
      <p style="margin: 0; font-size: 16px; line-height: 1.65">플레이어는 보여 줄 기록을 원하고, 포털은 돈이 들지 않는 유입을 원한다. <span style="font-weight: 700">기록을 자랑하는 행동이 곧 유입이 되면</span> 둘이 함께 풀린다.</p>
      <p style="margin: 0; font-size: 16px; line-height: 1.65">지금의 포털은 검색과 추천으로 이용자를 모으고, 순위는 게임마다 따로 있는 부가 기능이다. 우리가 살펴본 주요 포털 가운데 순위와 공유를 중심에 둔 곳은 없다.</p>
      <p style="margin: auto 0 0; padding-top: 12px; border-top: 1px solid var(--border-subtle); font-size: 14px; line-height: 1.6; color: var(--text-secondary)">근거: 경쟁 서비스 비교(8쪽). 자체 관찰이다.</p>
    </section>
'''
    s = s.replace(dev + portal + player, player + portal + gap)
    wr('Plan02.dc.html', s)

# --- 03: two problems, developer row becomes a side note ---
s = rd('PlanSolution.dc.html')
s = s.replace('앞의 세 문제에 대한 답은 하나다.', '앞의 두 문제에 대한 답은 하나다.')
i = s.index('<span style="padding: 7px 0; border-top: 1px solid var(--border); font-weight: 600">'); j = s.index('      </div>\n    </section>', i)
row = lambda a, b, first=False: '<span style="padding: 7px 0; border-top: 1px solid var(--border%s); font-weight: 600">%s</span><span style="padding: 7px 0; border-top: 1px solid var(--border%s); ">%s</span>\n' % ('' if first else '-subtle', a, '' if first else '-subtle', b)
s = s[:i] + row('플레이어', '차지한 순위가 사이트 맨 위에 걸리고, 메시지와 함께 자랑할 카드가 된다.', True) \
    + row('포털', '이용자가 올린 기록 게시물이 간접 광고가 되어, 광고비 없이 새 이용자를 데려온다.') \
    + row('개발자에게는', '연동 파일 하나로 올리고 광고 수익의 60%(독점 70%)와 공유 유입을 받는다(4쪽).') + s[j:]
wr('PlanSolution.dc.html', s)

# --- 04: no pointer back to page 2; the Steam revenue figure moves here ---
s = rd('PlanSupply.dc.html')
s = s.replace('개발자의 어려움(2쪽)이 곧 우리의 공급원이다.', '개발자의 어려움이 곧 우리의 공급원이다.')
if '>66%<' not in s:
    a = '        <span style="padding: 6px 0; border-top: 1px solid var(--border-subtle); font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap">+14%</span>'
    assert a in s
    s = s.replace(a, '        <span style="padding: 6px 0; border-top: 1px solid var(--border-subtle); font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap">66%</span><span style="padding: 6px 0; border-top: 1px solid var(--border-subtle)">2025년 Steam 출시작 중 매출 1,000달러 미만(추정). 40%는 등록비 100달러도 회수하지 못했고, 10만 달러를 넘긴 게임은 8%</span><span style="padding: 6px 0; border-top: 1px solid var(--border-subtle); color: var(--text-secondary)"><a href="https://gamesradar.com/games/over-5-000-games-released-on-steam-this-year-didnt-make-enough-money-to-recover-the-usd100-fee-to-put-a-game-on-valves-store-research-estimates" target="_blank" rel="noopener" style="color: inherit; text-decoration: underline; text-underline-offset: 2px">Gamalytic, GamesRadar</a></span>\n' + a)
    s = s.replace('font-size: 12.5px; line-height: 1.5">', 'font-size: 12.5px; line-height: 1.45">').replace('<span style="padding: 6px 0; border-top: 1px solid var(--border', '<span style="padding: 5px 0; border-top: 1px solid var(--border')
wr('PlanSupply.dc.html', s)

cp = os.path.join(P, 'canvas.json'); c = json.load(open(cp, encoding='utf-8'))
c['boards']['Plan02.dc.html']['title'] = '02 문제 (플레이어·포털, 그리고 빈자리)'
open(cp, 'w', encoding='utf-8').write(json.dumps(c, ensure_ascii=False, indent=2))
print('ok')
