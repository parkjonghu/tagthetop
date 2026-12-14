"""Design template for the home page's top slides (the promotion band above the games).

    python3 design/tools/slide_template.py <ref-slide-pc.jpg>

Writes design/templates/slide-template.svg. The numbers copy the site as it is:
- Admin > Home page crops an uploaded slide picture to 1920x600 (centre) and saves it as JPEG.
- A slide is 400px tall on a PC and 136px on a phone; the picture fills it (cover, centred).
- PC: the 1080px column is centred, the words sit 24px in (470 wide), Live records 556px in (500 wide).
- Phone: words 16px in, the button 106x34 at the bottom right.
Change both together. The ref picture is the PC slide at 1200px (any size with that shape).
"""
import base64, os, sys

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'templates')
W, H = 1920, 600
PC, PHONE = '#00a3ff', '#ff6a00'
LAYER = 'xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape"'

def layer(name, body, hidden=False):
    st = ' style="display:none"' if hidden else ''
    return f'<g id="{name}" inkscape:groupmode="layer" inkscape:label="{name}"{st}>{body}</g>\n'

def box(x, y, w, h, color, fill=0.06):
    return (f'<rect x="{x:.0f}" y="{y:.0f}" width="{w:.0f}" height="{h:.0f}" fill="{color}" fill-opacity="{fill}" '
            f'stroke="{color}" stroke-width="3" stroke-dasharray="14 8"/>')

def num(n, x, y, color):
    return (f'<circle cx="{x:.0f}" cy="{y:.0f}" r="17" fill="{color}"/>'
            f'<text x="{x:.0f}" y="{y + 8:.0f}" text-anchor="middle" font-family="Pretendard, sans-serif" font-size="22" font-weight="800" fill="#fff">{n}</text>')

def screen(sw, sh):
    """where a screen of sw x sh (the slide box) shows the picture: scale, left, top"""
    k = max(sw / W, sh / H)
    return k, (W - sw / k) / 2, (H - sh / k) / 2

ZONES = []   # (number, colour, label, x, y, w, h, fill)
k, x0, y0 = screen(1920, 400)
ZONES.append((1, PC, '1920px 화면에서 보이는 곳 (위아래가 잘린다)', x0, y0, 1920 / k, 400 / k, 0))
k, x0, y0 = screen(1200, 400)
ZONES.append((2, PC, '1200px 화면에서 보이는 곳 (양옆이 잘린다)', x0, y0, 1200 / k, 400 / k, 0))
col = (1200 - 1080) / 2
ZONES.append((3, PC, 'PC 글자 자리: 태그, 제목 두 줄, 문구, 버튼 (1200px 화면 기준)', x0 + (col + 24) / k, y0 + 36 / k, 470 / k, 320 / k, 0.06))
ZONES.append((4, PC, 'PC: Live records 상자가 덮는 곳 (1200px 화면 기준)', x0 + (col + 556) / k, y0 + 36 / k, 500 / k, 320 / k, 0.18))
ZONES.append((5, PC, '점: 몇 번째 슬라이드인지', W / 2 - 45, y0 + 368 / k, 90, 24 / k, 0.18))
k, x0, y0 = screen(390, 136)
ZONES.append((6, PHONE, '휴대폰(390px)에서 보이는 곳, 높이 136px로 줄어든다', x0, y0, 390 / k, 136 / k, 0))
ZONES.append((7, PHONE, '휴대폰 글자 자리: 태그, 제목 한 줄, 문구 두 줄', x0 + 16 / k, y0 + 16 / k, 358 / k, 76 / k, 0.06))
ZONES.append((8, PHONE, '휴대폰 버튼', x0 + 268.7 / k, y0 + 72 / k, 105.3 / k, 34 / k, 0.18))

def guide_body():
    g = ''
    for n, c, _, x, y, w, h, f in ZONES:
        g += box(x, y, w, h, c, f)
    spots = {1: (40, 125), 2: (110, 40), 3: None, 4: None, 5: None, 6: (172, 300), 7: None, 8: None}
    for n, c, _, x, y, w, h, f in ZONES:
        sx, sy = spots[n] if spots[n] else (x + 30, y + 30)
        if n == 5: sx, sy = x + w + 30, y + h / 2
        if n == 7: sx, sy = x + w - 30, y + 30
        g += num(n, sx, sy, c)
    # the list, under the picture (outside the 1920x600 artboard, so it is not exported)
    g += f'<rect x="0" y="{H + 20}" width="{W}" height="{40 + 38 * len(ZONES)}" rx="16" fill="#fff"/>'
    for i, (n, c, label, *_) in enumerate(ZONES):
        g += f'<text x="30" y="{H + 64 + i * 38}" font-family="Pretendard, sans-serif" font-size="24" font-weight="700" fill="{c}">{n}  {label}</text>'
    return g

if __name__ == '__main__':
    ref = 'data:image/jpeg;base64,' + base64.b64encode(open(sys.argv[1], 'rb').read()).decode()
    k, x0, y0 = screen(1200, 400)
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" {LAYER} viewBox="0 0 {W} {H}" width="{W}" height="{H}">\n'
           '<!-- TagTheTop top slide picture, 1920x600. Draw in the layer "그림"; the site writes the words on top. '
           'The numbered list of the guides sits under the artboard. Delete the guide and reference layers before exporting. -->\n'
           + layer('참고 - 지금 화면 (PC 1200px, 켜서 보기)', f'<image x="{x0:.0f}" y="{y0:.0f}" width="{1200 / k:.0f}" height="{400 / k:.0f}" xlink:href="{ref}" href="{ref}"/>', hidden=True)
           + layer('그림', f'<rect width="{W}" height="{H}" fill="#ffd23f"/>')
           + layer('가이드', guide_body())
           + '</svg>\n')
    open(os.path.join(OUT, 'slide-template.svg'), 'w', encoding='utf-8').write(svg)
    print('ok', len(svg))
