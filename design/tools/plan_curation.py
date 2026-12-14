# Page 8: a fifth difference, curation keeps the weight of a rank (2026-12-14, user's call).
#   python3 plan_curation.py <project dir>      (run once)
import sys, os
P = sys.argv[1]
f = os.path.join(P, 'Plan04.dc.html'); s = open(f, encoding='utf-8').read()
a = '''내 기록이 우리나라의 순위가 된다.</div></div>
      </div>
'''
assert s.count(a) == 1
b = a + '''      <div style="display: flex; gap: 16px">
        <span style="font-family: var(--font-mono); font-size: 28px; font-weight: 700; line-height: 1; color: var(--accent)">5</span>
        <div><div style="font-size: 17px; font-weight: 600">골라 받아 1위의 무게를 지킨다</div><div style="margin-top: 4px; font-size: 14px; line-height: 1.55; color: var(--text-secondary)">게임을 마구 받으면 이용자가 흩어져 1위가 쉬워진다. 직접 고른 게임에 사람을 모아 1위를 자랑할 만한 자리로 만든다. 새 게임은 시험 구역에서 지표를 넘으면 올린다.</div></div>
      </div>
'''
s = s.replace(a, b)
open(f, 'w', encoding='utf-8').write(s)
print('done')
