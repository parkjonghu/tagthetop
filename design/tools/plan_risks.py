# Page 12 no longer has "what drives the forecast"; its points go into page 13 (risks).
#   python3 plan_risks.py <project dir>      (run once, after plan_5y.py has dropped the section)
import sys, os
P = sys.argv[1]
def rd(n): return open(os.path.join(P, n), encoding='utf-8').read()
def wr(n, s): open(os.path.join(P, n), 'w', encoding='utf-8').write(s)
def sub(s, a, b):
    assert s.count(a) == 1, (a[:50], s.count(a)); return s.replace(a, b)
T = 'border-top: 1px solid var(--border-subtle)'
s = rd('Plan06.dc.html')
s = sub(s, '>유일한 저비용 유입 통로다. 안 돌면 광고 모델이 성립하지 않는다.<',
        '>유일한 저비용 유입 통로다. 기록 링크 1건이 새 플레이를 1회 넘게 데려와야 광고비 없이 커진다. 안 돌면 광고 모델이 성립하지 않는다.<')
s = sub(s, '>광고는 1명당 연 0.3달러 안팎이다. 수백만 명이 되기 전에는 매출이 작다.<',
        '>1명당 우리 몫은 광고 0.15달러, 상점 0.02달러다(기준, 12쪽). 광고만으로 연 100만 달러를 벌려면 월 이용자 약 690만 명이 필요하다.<')
row = (f'<span style="padding: 7px 0; {T}; font-weight: 600">브랜드 챌린지 계약</span>'
       f'<span style="padding: 7px 0; {T}; ">첫 유료 계약과 재계약률이 아직 없다. 3년차부터 매출의 한 축이다.</span>'
       f'<span style="padding: 7px 0; {T}; ">처음 몇 건은 무료 시범으로 리포트 사례를 만든다. 건수는 천천히 늘리고 단가는 이용자 수를 따라 올린다(11-2쪽).</span>'
       f'<span style="padding: 7px 0; {T}; text-align: right; color: var(--text-secondary)">3년차</span>\n')
s = sub(s, f'<span style="padding: 7px 0; {T}; font-weight: 600">점수 조작</span>', row + f'<span style="padding: 7px 0; {T}; font-weight: 600">점수 조작</span>')
s = sub(s, '>공급은 넘친다(4쪽). 체크리스트로 골라 받고, 연동은 파일 하나로 끝낸다.<',
        '>공급은 넘친다(4쪽). 한계는 골라 받는 속도라, 체크리스트로 골라 받고 연동은 파일 하나로 끝낸다.<')
# 2026-12-14: "the share loop does not turn" is dropped from the investor deck (user's call)
import re
row = re.search(r'<span style="padding: 7px 0; border-top: 1px solid var\(--border\); font-weight: 600">공유 고리가 돌지 않는다</span>.*?\n', s).group(0)
s = sub(s, row, '')
s = sub(s, '<span style="padding: 7px 0; border-top: 1px solid var(--border-subtle); font-weight: 600">수익 규모</span><span style="padding: 7px 0; border-top: 1px solid var(--border-subtle); ">',
        '<span style="padding: 7px 0; border-top: 1px solid var(--border); font-weight: 600">수익 규모</span><span style="padding: 7px 0; border-top: 1px solid var(--border); ">')
i = s.index('>수익 규모</span>'); j = s.index('\n', i)
s = s[:i] + s[i:j].replace('border-top: 1px solid var(--border-subtle)', 'border-top: 1px solid var(--border)') + s[j:]
# 2026-12-14: "revenue size" moves to page 12 (plan_5y.py); the next row takes the strong top line
row = re.search(r'<span style="padding: 7px 0; border-top: 1px solid var\(--border\); font-weight: 600">수익 규모</span>.*?\n', s).group(0)
s = sub(s, row, '')
i = s.index('>브랜드 챌린지 계약</span>'); i = s.rfind('<span', 0, i); j = s.index('\n', i)
s = s[:i] + s[i:j].replace('border-top: 1px solid var(--border-subtle)', 'border-top: 1px solid var(--border)') + s[j:]
wr('Plan06.dc.html', s)
print('done')
