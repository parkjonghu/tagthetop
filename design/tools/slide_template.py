"""Design template for the home page's top slides (the promotion band above the games).

    python3 design/tools/slide_template.py <ref-slide-pc.jpg>

Writes design/templates/slide-template.svg. The numbers copy the site as it is:
- Admin > Home page crops an uploaded slide picture to 1920x600 (centre) and saves it as JPEG.
- A slide is 400px tall on a PC and 136px on a phone; the picture fills it (cover, centred).
- PC: the 1080px column is centred, the words sit 24px in (470 wide; top, middle or bottom of a 320px band), Live records 556px in (500 wide).
- Phone: words 16px in with the button 106x34 on the right, or centred with the button under them.
- Guides: the safe area (seen on every screen) and Live records; each place for the words is a layer of its own, off at first.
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

# 2026-12-15: two guides only. Where the words go is chosen per slide in the admin (Pages, Home), so each
# choice is its own layer, off at first; switch on the one you will pick and keep that part of the picture simple.
k1, x1, y1 = screen(1920, 400)
k2, x2, y2 = screen(1200, 400)
k3, x3, y3 = screen(390, 136)
SAFE = (max(x1, x2, x3), max(y1, y2, y3), min(x1 + 1920 / k1, x2 + 1200 / k2, x3 + 390 / k3), min(y1 + 400 / k1, y2 + 400 / k2, y3 + 136 / k3))
col = (1200 - 1080) / 2
LIVE = (x2 + (col + 556) / k2, y2 + 36 / k2, 500 / k2, 320 / k2)
WORDS_H = 230     # tag, two-line heading, text and button on a PC, in screen px
PC_WORDS = {name: (x2 + (col + 24) / k2, y2 + (36 + top) / k2, 470 / k2, WORDS_H / k2) for name, top in (('위', 0), ('가운데', (320 - WORDS_H) / 2), ('아래', 320 - WORDS_H))}
PHONE_WORDS = {
    '왼쪽': [(x3 + 16 / k3, y3 + 16 / k3, 238 / k3, 104 / k3), (x3 + 268.7 / k3, y3 + 51 / k3, 105.3 / k3, 34 / k3)],
    '가운데': [(x3 + 16 / k3, y3 + 10 / k3, 358 / k3, 76 / k3), (x3 + 135 / k3, y3 + 90 / k3, 120 / k3, 28 / k3)],
}
WORDS = '#ff3d8b'

def guide_body():
    sx0, sy0, sx1, sy1 = SAFE
    g = (f'<rect x="{LIVE[0]:.0f}" y="{LIVE[1]:.0f}" width="{LIVE[2]:.0f}" height="{LIVE[3]:.0f}" rx="12" fill="{PC}" fill-opacity="0.22"/>'
         f'<text x="{LIVE[0] + LIVE[2] / 2:.0f}" y="{LIVE[1] + LIVE[3] / 2 + 12:.0f}" text-anchor="middle" font-family="Pretendard, sans-serif" font-size="34" font-weight="800" fill="#17142b" fill-opacity="0.55">Live records</text>'
         f'<rect x="{sx0:.0f}" y="{sy0:.0f}" width="{sx1 - sx0:.0f}" height="{sy1 - sy0:.0f}" fill="none" stroke="#17142b" stroke-width="4" stroke-dasharray="18 10"/>')
    # the list, under the picture (outside the 1920x600 artboard, so it is not exported)
    lines = [('#17142b', '점선: 안전 영역. 1920px, 1200px, 휴대폰 어느 화면에서도 잘리지 않는 곳. 중요한 그림은 이 안에'),
             (PC, '파란 면: PC에서 Live records 상자가 늘 덮는 곳 (휴대폰에는 없다)'),
             (WORDS, '글자 자리는 슬라이드마다 관리자에서 고른다. "글자 자리" 층을 하나 켜서 그 부분을 단순하게 비워 둔다')]
    g += f'<rect x="0" y="{H + 20}" width="{W}" height="{40 + 38 * len(lines)}" rx="16" fill="#fff"/>'
    for i, (c, label) in enumerate(lines):
        g += f'<text x="30" y="{H + 64 + i * 38}" font-family="Pretendard, sans-serif" font-size="24" font-weight="700" fill="{c}">{label}</text>'
    return g

def words_layer(boxes):
    return ''.join(f'<rect x="{x:.0f}" y="{y:.0f}" width="{w:.0f}" height="{h:.0f}" rx="12" fill="{WORDS}" fill-opacity="0.18" stroke="{WORDS}" stroke-width="4" stroke-dasharray="14 8"/>' for x, y, w, h in boxes)

if __name__ == '__main__':
    ref = 'data:image/jpeg;base64,' + base64.b64encode(open(sys.argv[1], 'rb').read()).decode()
    k, x0, y0 = screen(1200, 400)
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" {LAYER} viewBox="0 0 {W} {H}" width="{W}" height="{H}">\n'
           '<!-- TagTheTop top slide picture, 1920x600. Draw in the layer "그림"; the site writes the words on top. '
           'Switch on the "글자 자리" layer for where the words will go. The notes sit under the artboard. Delete every layer but "그림" before exporting. -->\n'
           + layer('참고 - 지금 화면 (PC 1200px, 켜서 보기)', f'<image x="{x0:.0f}" y="{y0:.0f}" width="{1200 / k:.0f}" height="{400 / k:.0f}" xlink:href="{ref}" href="{ref}"/>', hidden=True)
           + layer('그림', f'<rect width="{W}" height="{H}" fill="#ffd23f"/>')
           + ''.join(layer(f'글자 자리 - PC {n} (1200px 화면 기준)', words_layer([b]), hidden=True) for n, b in PC_WORDS.items())
           + ''.join(layer(f'글자 자리 - 휴대폰 {n}', words_layer(b), hidden=True) for n, b in PHONE_WORDS.items())
           + layer('가이드', guide_body())
           + '</svg>\n')
    open(os.path.join(OUT, 'slide-template.svg'), 'w', encoding='utf-8').write(svg)
    print('ok', len(svg))
