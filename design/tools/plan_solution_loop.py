# Page 03 (해결): the five steps drawn as an endless loop, and the separate page 03-1 taken out again
# (2026-12-14, user's call: the five steps read better than the four of 03-1).
#   python3 design/tools/plan_solution_loop.py <plan canvas project dir>
import json, math, os, sys
P = sys.argv[1]

W, H, CX, CY, RX, RY = 1136, 456, 568, 208, 120, 120   # a round circle (2026-12-14); was an ellipse 430 x 158
BW, BH = 260, 90   # step boxes sit just outside the circle, so the whole circle shows
BG, ACCENT = 'var(--bg-panel, #ffffff)', 'var(--accent)'
STEPS = [  # angle on the ellipse (deg, clockwise from the right), number, title, text
    (-90, '1', '바로 한 판', '설치도 가입도 없이 브라우저에서 시작한다.'),
    (-18, '2', '순위에 이름과 메시지를 남긴다', '이니셜 3자와 메시지, 이름 앞에는 국기. 기록을 남길 때만 가입한다.'),
    (54, '3', '기록을 SNS에 공유한다', '기록마다 고유 링크와 카드 이미지가 생긴다. X, Facebook, LINE 등으로 보낸다.'),
    (126, '4', '친구가 도전한다', '링크를 열면 기록과 「Beat this」 버튼이 보인다. 가입 없이 바로 플레이.'),
    (198, '5', '밀리면 돌아온다', '순위를 빼앗기면 알리고, 되찾는 데 필요한 점수를 보여 준다.'),
]

pt = lambda a: (CX + RX * math.cos(math.radians(a)), CY + RY * math.sin(math.radians(a)))
arrows = ''
for a in (-54, 18, 90, 162, 234):   # half way between the steps, pointing clockwise
    t = math.radians(a); x, y = pt(a)
    dx, dy = -RX * math.sin(t), RY * math.cos(t); n = math.hypot(dx, dy); dx, dy = dx / n, dy / n
    nx, ny = -dy, dx
    L, Wd = 18, 9
    p = [(x + dx * L / 2, y + dy * L / 2), (x - dx * L / 2 + nx * Wd, y - dy * L / 2 + ny * Wd), (x - dx * L / 2 - nx * Wd, y - dy * L / 2 - ny * Wd)]
    arrows += '<path d="M%.1f %.1f L%.1f %.1f L%.1f %.1f Z" fill="currentColor"/>' % (*p[0], *p[1], *p[2])
svg = (f'<svg aria-hidden="true" width="{W}" height="{H}" viewBox="0 0 {W} {H}" style="position: absolute; inset: 0; color: {ACCENT}">'
       f'<ellipse cx="{CX}" cy="{CY}" rx="{RX}" ry="{RY}" fill="none" stroke="currentColor" stroke-width="3"/>{arrows}</svg>')

nodes = ''
for a, n, title, text in STEPS:
    t = math.radians(a); nx, ny = math.cos(t), math.sin(t)
    d = RX + 14 + abs(nx) * BW / 2 + abs(ny) * BH / 2      # from the centre to the box centre, along the outward line
    x, y = CX + d * nx, CY + d * ny
    y += {'2': 64, '5': 64}.get(n, 0)   # 2 and 5 sit a little lower than the circle's own angle (2026-12-14)
    nodes += (f'<div style="position: absolute; left: {x:.0f}px; top: {y:.0f}px; transform: translate(-50%, -50%); width: {BW}px; box-sizing: border-box; padding: 10px 12px 12px; border: 1px solid var(--border); background: {BG}; display: flex; flex-direction: column; gap: 5px">'
              f'<div style="display: flex; align-items: baseline; gap: 10px"><span style="font-family: var(--font-mono); font-size: 20px; font-weight: 700; line-height: 1; color: {ACCENT}">{n}</span><span style="font-size: 16px; font-weight: 600">{title}</span></div>'
              f'<span style="font-size: 13px; line-height: 1.45; color: var(--text-secondary)">{text}</span></div>')
center = (f'<div style="position: absolute; left: {CX}px; top: {CY}px; transform: translate(-50%, -50%); width: 190px; text-align: center">'
          '<div style="font-size: 21px; font-weight: 700; line-height: 1.35">5에서 다시 1로</div>'
          '<div style="margin-top: 4px; font-size: 13px; line-height: 1.45; color: var(--text-secondary)">광고비 없이 도는 이 고리가 사업의 엔진이다</div></div>')
loop = (f'  <section role="img" aria-label="1 바로 한 판, 2 순위에 이름과 메시지를 남긴다, 3 기록을 SNS에 공유한다, 4 친구가 도전한다, 5 밀리면 돌아온다가 고리를 따라 시계 방향으로 이어지고, 5에서 다시 1로 돌아간다." style="position: relative; width: {W}px; height: {H}px">\n'
        f'    {svg}{nodes}{center}\n  </section>\n')

f = os.path.join(P, 'PlanSolution.dc.html'); s = open(f, encoding='utf-8').read()
a = s.find('  <section>\n      <div style="display: grid; grid-template-columns: repeat(5')
if a < 0: a = s.index('  <section role="img" aria-label="1 바로 한 판')   # the loop drawn before, redrawn
b = s.index('  </section>\n', a) + len('  </section>\n')
s = s[:a] + loop + s[b:]
s = s.replace('display: flex; flex-direction: column; gap: 20px">', 'display: flex; flex-direction: column; gap: 14px">', 1)
# 2026-12-14: the line under the headline, in the user's words
s = s.replace('1등 자리에 이니셜 3자와 메시지를 남기고, 그 기록이 링크가 되어 퍼진다. 플레이어가 자기 기록을 스스로 퍼뜨릴 이유를 만든다.',
              '자신의 순위에 이니셜과 메시지를 보드에 남긴다. 메시지는 도발이 될 수도, 고백이 될 수도 있다.')
open(f, 'w', encoding='utf-8').write(s)

# page 03-1 goes away again; later boards move back up one slot
cp = os.path.join(P, 'canvas.json'); c = json.load(open(cp, encoding='utf-8')); bd = c['boards']
if 'PlanLoop.dc.html' in bd:
    y = bd.pop('PlanLoop.dc.html')['y']
    for v in bd.values():
        if v['y'] > y: v['y'] -= 840
    c['order'].remove('PlanLoop.dc.html')
bd['PlanSolution.dc.html']['title'] = '03 해결 (서비스 정의, 5단계 공유 고리를 끝없이 도는 그림으로)'
open(cp, 'w', encoding='utf-8').write(json.dumps(c, ensure_ascii=False, indent=2))
print('ok')
