# Page 5: euro amounts in US dollars at the 2025 average rate (1.1306 dollars per euro, FRED AEXUSEU).
#   python3 plan_bench_usd.py <project dir>      (run once)
import sys, os
P = sys.argv[1]
R = 1.1306
f = os.path.join(P, 'PlanBench.dc.html'); s = open(f, encoding='utf-8').read()
def sub(a, b):
    global s
    assert s.count(a) == 1, (a, s.count(a)); s = s.replace(a, b)
sub('상위 개발사는 연 최대 100만 유로', '상위 개발사는 연 최대 약 %d만 달러' % round(100 * R))
sub('2025년 1,000만 유로 이상 투자 유치', '2025년 약 1,100만 달러 이상 투자 유치')    # 1,000만 x 1.1306 = 1,131만
sub('2025년 그룹 5억 7,000만 유로.', '2025년 그룹 약 6억 4,000만 달러.')            # 5.7억 x 1.1306 = 6.44억
sub('이용자 수는 회사 발표, 매출은 외부 추정이다.', '이용자 수는 회사 발표, 매출은 외부 추정이다. 유로 금액은 2025년 연평균 환율(1유로 1.13달러)로 바꿨다.')
open(f, 'w', encoding='utf-8').write(s)
print('done')
