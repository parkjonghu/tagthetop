# Brand challenge pricing follows the audience (2026-12-14, user's call): challenges start in year 3,
# the number grows slowly, and the price is year-end monthly users x 1.5 won, like a YouTuber's
# sponsorship priced per expected views. Pages 11, 11-2 and 13. Page 12 is plan_5y.py.
#   python3 plan_challenge_price.py <project dir>      (run once, after plan_5y.py)
import sys, os
P = sys.argv[1]
def rd(n): return open(os.path.join(P, n), encoding='utf-8').read()
def wr(n, s): open(os.path.join(P, n), 'w', encoding='utf-8').write(s)
def sub(s, a, b):
    assert s.count(a) == 1, (a[:50], s.count(a)); return s.replace(a, b)

# ---- 11 수익 모델
s = rd('Plan05.dc.html')
s = sub(s, '공유되는 카드마다 브랜드가 실린다. 2년차부터 연다(11-2쪽).', '공유되는 카드마다 브랜드가 실린다. 3년차부터 열고, 단가는 월 이용자 수에 맞춰 올린다(11-2쪽).')
wr('Plan05.dc.html', s)

# ---- 13 위험과 대응
s = rd('Plan06.dc.html')
s = sub(s, '상점으로 1명당 수익을 올리고, 이용자 수에 묶이지 않는 브랜드 챌린지를 건당으로 판다(11-2쪽).',
        '상점으로 1명당 수익을 올리고, 브랜드 챌린지를 건당으로 판다. 챌린지 단가는 이용자가 늘수록 오른다(11-2쪽).')
wr('Plan06.dc.html', s)

# ---- 11-2 브랜드 챌린지
s = rd('PlanChallenge.dc.html')
s = sub(s, '>이용자 수가 아니라 건수로 버는 매출</h2>', '>이용자가 늘수록 단가가 오르는 매출</h2>')
s = sub(s, '브랜드는 노출이 아니라 이용자가 대신 퍼뜨리는 광고를 산다.</div>',
        '브랜드는 노출이 아니라 이용자가 대신 퍼뜨리는 광고를 산다. 3년차부터 연다.</div>')
s = sub(s, '>가격(안)</h2>', '>가격(안): 월 이용자 100만 명일 때</h2>')
s = sub(s, '가격은 제안값이다. 처음 몇 건은 무료 시범으로 리포트 사례를 만든다.',
        '유튜버 협찬이 예상 조회수로 값을 매기듯, 단가는 월 이용자 수를 따라간다. 표준 = 월 이용자 × 1.5원(200만 명이면 300만 원), 기본과 프리미엄도 같은 비율로 오른다. 건수는 한 해 한 달 1건씩만 늘려 잡는다. 가격은 제안값이다. 처음 몇 건은 무료 시범으로 리포트 사례를 만든다.')
s = sub(s, '<span style="padding: 6px 0; border-top: 1px solid var(--border-subtle); border-bottom: 1px solid var(--border); font-weight: 600">TagTheTop</span><span style="padding: 6px 0; border-top: 1px solid var(--border-subtle); border-bottom: 1px solid var(--border)">50만~500만 원. 게임, 순위, 참가자, 공유 카드가 이미 있다</span>',
        '<span style="padding: 6px 0; border-top: 1px solid var(--border-subtle); font-weight: 600">게임 유튜버 협찬</span><span style="padding: 6px 0; border-top: 1px solid var(--border-subtle)">60초 소개, 조회수 1,000회당 6~20달러</span>'
        '<span style="padding: 6px 0; border-top: 1px solid var(--border-subtle); border-bottom: 1px solid var(--border); font-weight: 600">TagTheTop</span><span style="padding: 6px 0; border-top: 1px solid var(--border-subtle); border-bottom: 1px solid var(--border)">월 이용자 100만 명일 때 50만~500만 원. 게임, 순위, 참가자, 공유 카드가 이미 있다</span>')
s = sub(s, '출처: Digiday, Peek &amp; Poke FAQ, Software Advice의 Drimify 요금(2026-12 확인).' if '&amp;' in s else '출처: Digiday, Peek & Poke FAQ, Software Advice의 Drimify 요금(2026-12 확인).',
        '출처: Digiday, Peek & Poke FAQ, Software Advice의 Drimify 요금, 1of10·TrySpansa의 2026년 유튜브 협찬 단가 집계(2026-12 확인).')
s = sub(s, '색만 바꾼 게임 4,995파운드부터. 유입은 브랜드 몫 (Peek & Poke)', '색만 바꾼 게임 4,995파운드부터 (Peek & Poke)')
s = sub(s, '월 179~761달러, 참여 1,000~10,000회 한도. 도구만 준다 (Drimify)', '월 179~761달러, 참여 1만 회 한도까지 (Drimify)')
wr('PlanChallenge.dc.html', s)
s = rd('PlanCrazy.dc.html')
s = sub(s, '3년차 우리 몫 17.1만 달러(12쪽)', '3년차 우리 몫 12.9만 달러(12쪽)')
wr('PlanCrazy.dc.html', s)
print('done')
