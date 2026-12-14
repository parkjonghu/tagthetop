# Business-plan page 03-1: the core loop (play -> brag -> a friend comes in -> play again), one page of its own.
#   python3 design/tools/plan_loop.py <plan canvas project dir>
import json, math, os, sys
P = sys.argv[1]

W, H, CX, CY, R = 560, 470, 280, 232, 190
STEPS = [  # angle on the circle (deg, 0 = right, clockwise), number, title, line under it
    (-90, '1', '게임한다', '설치·가입 없이 바로 한 판'),
    (0, '2', '자랑한다', '순위에 이름과 메시지, 카드로 공유'),
    (90, '3', '친구가 들어온다', '링크를 열면 바로 도전'),
    (180, '4', '다시 게임한다', '친구는 도전, 나는 되찾으러'),
]
ACCENT = 'var(--accent)'
BG = 'var(--bg-panel, #ffffff)'   # the node boxes must hide the circle behind them

# the circle and four arrowheads half way between the steps, pointing clockwise
arrows = ''
for a in (-45, 45, 135, 225):
    t = math.radians(a)
    x, y = CX + R * math.cos(t), CY + R * math.sin(t)
    dx, dy = -math.sin(t), math.cos(t)            # clockwise tangent
    nx, ny = math.cos(t), math.sin(t)             # outward normal
    L, Wd = 16, 9
    p1 = (x + dx * L / 2, y + dy * L / 2)
    p2 = (x - dx * L / 2 + nx * Wd, y - dy * L / 2 + ny * Wd)
    p3 = (x - dx * L / 2 - nx * Wd, y - dy * L / 2 - ny * Wd)
    arrows += '<path d="M%.1f %.1f L%.1f %.1f L%.1f %.1f Z" fill="currentColor"/>' % (*p1, *p2, *p3)
svg = (f'<svg aria-hidden="true" width="{W}" height="{H}" viewBox="0 0 {W} {H}" style="position: absolute; inset: 0; color: {ACCENT}">'
       f'<circle cx="{CX}" cy="{CY}" r="{R}" fill="none" stroke="currentColor" stroke-width="3"/>{arrows}</svg>')

nodes = ''
for a, n, title, sub in STEPS:
    t = math.radians(a)
    x, y = CX + R * math.cos(t), CY + R * math.sin(t)
    nodes += (f'<div style="position: absolute; left: {x:.0f}px; top: {y:.0f}px; transform: translate(-50%, -50%); width: 176px; box-sizing: border-box; padding: 10px 12px; border: 1px solid var(--border); border-radius: 10px; background: {BG}; text-align: center">'
              f'<div style="display: flex; align-items: baseline; justify-content: center; gap: 8px"><span style="font-family: var(--font-mono); font-size: 18px; font-weight: 700; color: {ACCENT}">{n}</span><span style="font-size: 18px; font-weight: 700">{title}</span></div>'
              f'<div style="margin-top: 3px; font-size: 12.5px; line-height: 1.4; color: var(--text-secondary)">{sub}</div></div>')
center = (f'<div style="position: absolute; left: {CX}px; top: {CY}px; transform: translate(-50%, -50%); width: 180px; text-align: center">'
          '<div style="font-size: 24px; font-weight: 700; line-height: 1.3">끝나지 않는 고리</div>'
          '<div style="margin-top: 6px; font-size: 14px; line-height: 1.5; color: var(--text-secondary)">한 번 돌 때마다 새 플레이어가 생기고, 그 플레이어가 다시 고리를 돌린다</div></div>')

ROWS = [
    ('1', '게임한다', '짧은 웹게임을 설치·가입 없이 바로 시작한다. 판이 끝나면 내 순위와 바로 위까지 남은 점수가 보인다.', '판이 끝난 뒤 기록을 남기는 비율'),
    ('2', '자랑한다', '순위에 이니셜 3자, 메시지, 국기를 남긴다. 기록마다 고유 링크와 카드 그림이 생겨 SNS와 메신저로 보낸다.', '기록 중 공유로 이어진 비율'),
    ('3', '친구가 들어온다', '링크를 열면 내 기록과 「Beat this」 버튼이 보이고, 친구는 가입 없이 바로 도전한다.', '링크 1건이 데려온 새 플레이'),
    ('4', '다시 게임한다', '친구는 내 기록을 넘으려 하고, 나는 순위를 빼앗겼다는 알림을 받고 되찾으러 온다. 둘 다 다시 1로 간다.', '7일 안에 다시 온 비율'),
]
rows = ''
for i, (n, title, body, metric) in enumerate(ROWS):
    line = 'var(--border)' if i == 0 else 'var(--border-subtle)'
    rows += (f'<div style="display: grid; grid-template-columns: 28px minmax(0, 1fr); column-gap: 12px; padding: 11px 0; border-top: 1px solid {line}">'
             f'<span style="font-family: var(--font-mono); font-size: 20px; font-weight: 700; line-height: 1.2; color: {ACCENT}">{n}</span>'
             f'<div><div style="font-size: 16px; font-weight: 600">{title}</div>'
             f'<div style="margin-top: 3px; font-size: 13.5px; line-height: 1.55">{body}</div>'
             f'<div style="margin-top: 4px; font-size: 12px; color: var(--text-secondary)">재는 숫자: {metric}</div></div></div>')

html = '''<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<title>TagTheTop 사업계획서 — 핵심 루프</title>
<script src="./support.js"></script>
<link rel="stylesheet" href="ds/alfredimageworksdesignsystem_a98d82/tokens.css">
<link rel="stylesheet" href="ds/alfredimageworksdesignsystem_a98d82/components/bundle.css">
</head>
<body>
<x-dc>
<helmet>
<style>
body{margin:0}
</style>
</helmet>
<div style="width: 1280px; height: 720px; box-sizing: border-box; padding: 56px 72px; background: var(--bg-panel); color: var(--text-primary); font-family: var(--font-ui); word-break: keep-all; display: flex; flex-direction: column; gap: 18px">
  <div style="display: flex; justify-content: space-between; align-items: baseline; padding-bottom: 16px; border-bottom: 1px solid var(--border)">
    <h1 style="margin: 0; font-size: 32px; font-weight: 700">핵심 루프: 게임하고, 자랑하고, 친구가 오고, 다시 게임한다</h1>
    <span style="font-family: var(--font-mono); font-size: 14px; color: var(--text-secondary)">TagTheTop 사업계획서 · 03-1</span>
  </div>
  <div style="display: grid; grid-template-columns: ''' + str(W) + '''px minmax(0, 1fr); gap: 48px; flex-grow: 1; align-items: start">
    <div role="img" aria-label="핵심 루프 그림. 1 게임한다, 2 자랑한다, 3 친구가 들어온다, 4 다시 게임한다가 원을 따라 시계 방향으로 이어지고 4에서 다시 1로 돌아간다." style="position: relative; width: ''' + str(W) + '''px; height: ''' + str(H) + '''px">
      ''' + svg + nodes + center + '''
    </div>
    <section>
      ''' + rows + '''
      <div style="margin-top: 12px; padding: 12px 14px; border: 1px solid var(--border); font-size: 14px; line-height: 1.55"><b>광고비 없이 커지는 조건.</b> 링크 1건이 새 플레이를 1회 넘게 데려오면, 고리가 돌 때마다 플레이어가 늘어난다. 출시 후 3개월 동안 이 숫자를 잰다(7쪽).</div>
    </section>
  </div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1280,"height":720}}'>
class Component extends DCLogic {
  renderVals() { return {}; }
}
</script>
</body>
</html>
'''
open(os.path.join(P, 'PlanLoop.dc.html'), 'w', encoding='utf-8').write(html)

# canvas: right after 03 해결, later boards move down one slot
cp = os.path.join(P, 'canvas.json'); c = json.load(open(cp, encoding='utf-8')); b = c['boards']
if 'PlanLoop.dc.html' not in b:
    y = b['PlanSolution.dc.html']['y'] + 840
    for v in b.values():
        if v['y'] >= y: v['y'] += 840
    b['PlanLoop.dc.html'] = {'h': 720, 'title': '03-1 핵심 루프 (게임하고 → 자랑하고 → 친구가 오고 → 다시 게임한다)', 'w': 1280, 'x': 0, 'y': y}
    c['order'].insert(c['order'].index('PlanSolution.dc.html') + 1, 'PlanLoop.dc.html')
    open(cp, 'w', encoding='utf-8').write(json.dumps(c, ensure_ascii=False, indent=2))
print('ok')
