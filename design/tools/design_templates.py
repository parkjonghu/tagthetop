"""Design templates for drawing new avatars and card templates (skins) by hand.

    python3 design/tools/design_templates.py <dir with ref-link.jpg, ref-square.jpg, ref-story.jpg>

Writes design/templates/: avatar-template.svg, card-{link,square,story}-template.svg, README.md.
The ref-*.jpg pictures are rank cards drawn by the real card code (Classic template, Blob avatar);
they go into each card template as a hidden reference layer. The card geometry below copies
drawCard in web/site.js; change both together.
"""
import base64, os, sys

REF = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'templates')
os.makedirs(OUT, exist_ok=True)
INK = '#17142b'
GUIDE = '#00a3ff'
LAYER = 'xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape"'

def layer(name, body, hidden=False, opacity=None):
    st = ' style="display:none"' if hidden else ''
    op = f' opacity="{opacity}"' if opacity is not None else ''
    return f'<g id="{name}" inkscape:groupmode="layer" inkscape:label="{name}"{st}{op}>{body}</g>\n'

def zone(x, y, w, h, label, r=0, fs=16):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{GUIDE}" fill-opacity="0.06" stroke="{GUIDE}" stroke-width="2" stroke-dasharray="10 6"/>'
            f'<text x="{x + 4}" y="{y - 5}" font-family="Pretendard, sans-serif" font-size="{fs}" font-weight="700" fill="{GUIDE}">{label}</text>')   # label just above the zone, clear of the text

# ---------------- avatar ----------------
blob = open(os.path.join(OUT, '..', '..', 'web', 'avatars', 'blob.svg'), encoding='utf-8').read()
blob_body = blob[blob.index('>', blob.index('<svg')) + 1:blob.rindex('</svg>')]
g = ''
g += f'<rect x="0.25" y="0.25" width="119.5" height="119.5" fill="none" stroke="{GUIDE}" stroke-width="0.5"/>'
g += f'<rect x="10" y="10" width="100" height="100" fill="none" stroke="{GUIDE}" stroke-width="0.5" stroke-dasharray="2 1.5"/>'
g += f'<path d="M60 0 V120 M0 60 H120" stroke="{GUIDE}" stroke-width="0.3" stroke-dasharray="1 1"/>'
# where the flag badge covers the avatar on rank cards (badge 44% wide, 3:4, 78% of it inside the corner)
g += f'<rect x="78.8" y="89.1" width="41.2" height="30.9" fill="{GUIDE}" fill-opacity="0.12" stroke="{GUIDE}" stroke-width="0.5" stroke-dasharray="2 1.5"/>'
g += f'<text x="80.5" y="97" font-family="Pretendard, sans-serif" font-size="4.2" font-weight="700" fill="{GUIDE}">카드에서 국기</text><text x="80.5" y="102" font-family="Pretendard, sans-serif" font-size="4.2" font-weight="700" fill="{GUIDE}">배지가 덮는 곳</text>'
g += f'<text x="11.5" y="15.5" font-family="Pretendard, sans-serif" font-size="4.2" font-weight="700" fill="{GUIDE}">안전 영역 100×100</text>'
avatar = (f'<svg xmlns="http://www.w3.org/2000/svg" {LAYER} viewBox="0 0 120 120" width="480" height="480">\n'
          '<!-- TagTheTop avatar template. 120x120, transparent background. Draw in the layer "디자인", delete the guide and example layers before sending. -->\n'
          + layer('참고 - 예시 (Blob)', blob_body, opacity=0.25)
          + layer('디자인', '')
          + layer('가이드 (보낼 때 지우기)', g)
          + '</svg>\n')
open(os.path.join(OUT, 'avatar-template.svg'), 'w', encoding='utf-8').write(avatar)

# ---------------- cards ----------------
CLASSIC = dict(bg='#ffd23f', ink=INK, brand='rgba(23,20,43,0.75)', ini=INK, box='#ff3d8b', boxInk=INK)

def card(fmt, W, H):
    wide = W / H > 1.3; sq = not wide and H / W < 1.4
    pad = 70 if wide else 84
    bx, by, bw, bh = (round(W * 0.56), pad, W - round(W * 0.56), H - pad * 2) if wide else (pad, round(H * 0.62), W - pad, round(H * 0.38) - pad)
    textW = (bx - pad if wide else W - pad * 2) - 30
    brandSize = 28 if wide else 34
    top = H * 0.40 if wide else H * 0.17 if sq else H * 0.20
    rankSize = 44 if wide else 60
    ini = 170 if wide else round(W * (0.22 if sq else 0.26))
    avS, avGap = round(ini * 0.9), round(ini * 0.16)
    iniY = H * 0.715 if wide else top + ini * 1.12
    ay = round(iniY - ini * 0.36 - avS / 2)
    scoreSize = 58 if wide else 70 if sq else 84
    scoreY = H - pad if wide else iniY + (92 if sq else 110) + round(avS * 0.2)
    msgSize = 76 if wide else 96

    z = ''
    z += f'<rect x="{pad}" y="{pad}" width="{W - pad * 2}" height="{H - pad * 2}" fill="none" stroke="{GUIDE}" stroke-width="1.5" stroke-dasharray="4 6"/>'
    z += zone(pad, pad, textW, brandSize + 10, f'tagthetop.com · {brandSize}px · brand', fs=13)
    z += zone(pad, round(top - rankSize), textW, rankSize + 14, f'순위와 게임 이름 · 최대 {rankSize}px · ink', fs=13)
    z += zone(pad, ay, avS, avS, '아바타', fs=13)
    z += zone(pad + avS + avGap, round(iniY - ini * 0.74), textW - avS - avGap, round(ini * 0.8), f'이니셜 · Bagel Fat One 최대 {ini}px · ini', fs=13)
    z += zone(pad, round(scoreY - scoreSize * 0.8), textW, round(scoreSize * 0.95), f'점수 · 최대 {scoreSize}px · ink', fs=13)
    z += zone(bx, by, bw + 10, bh, f'메시지 상자 · 모서리 46 · box / boxLine', r=46, fs=15)
    z += f'<rect x="{bx + 45}" y="{by + 35}" width="{bw - 90}" height="{bh - 70}" fill="none" stroke="{GUIDE}" stroke-width="1.5" stroke-dasharray="4 6"/>'   # where the message is written
    z += f'<text x="{W - pad}" y="{H - 18}" text-anchor="end" font-family="Pretendard, sans-serif" font-size="14" fill="{GUIDE}">{fmt} {W}×{H} · 글자 여백 {pad} · 메시지 Bagel Fat One 최대 {msgSize}px, boxInk, 상자 안 좌우 45·위아래 35 여백 · 글자와 배치는 사이트 코드가 그린다</text>'

    c = CLASSIC
    bgl = f'<rect width="{W}" height="{H}" fill="{c["bg"]}"/>'
    boxl = f'<rect x="{bx}" y="{by}" width="{bw + 10}" height="{bh}" rx="46" fill="{c["box"]}"/>'
    ph = ''
    ph += f'<text x="{pad}" y="{pad + (22 if wide else 28)}" font-family="Pretendard, sans-serif" font-weight="700" font-size="{brandSize}" fill="{c["brand"]}">tagthetop.com</text>'
    ph += f'<text x="{pad}" y="{top:.0f}" font-family="Pretendard, sans-serif" font-weight="800" font-size="{rankSize}" fill="{c["ink"]}">Block Stack champion</text>'
    ph += f'<g transform="translate({pad} {ay}) scale({avS / 120:.4f})">{blob_body}</g>'
    ph += f'<text x="{pad + avS + avGap}" y="{iniY:.0f}" font-family="\'Bagel Fat One\', sans-serif" font-size="{ini}" fill="{c["ini"]}">HJK</text>'
    ph += f'<text x="{pad}" y="{scoreY:.0f}" font-family="Pretendard, sans-serif" font-weight="800" font-size="{scoreSize}" fill="{c["ink"]}">215,800</text>'
    ph += f'<text x="{bx + bw / 2:.0f}" y="{by + bh / 2 + msgSize * 0.3:.0f}" text-anchor="middle" font-family="\'Bagel Fat One\', sans-serif" font-size="{msgSize}" fill="{c["boxInk"]}">Beat this</text>'
    ref = 'data:image/jpeg;base64,' + base64.b64encode(open(os.path.join(REF, f'ref-{fmt}.jpg'), 'rb').read()).decode()
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" {LAYER} viewBox="0 0 {W} {H}" width="{W}" height="{H}">\n'
           f'<!-- TagTheTop rank card template ({fmt}, {W}x{H}). Change colours in the layers "배경" and "메시지 상자" and the colours of the placeholder text. -->\n'
           + layer('참고 - 실제 카드 (Classic, 켜서 비교)', f'<image width="{W}" height="{H}" href="{ref}" xlink:href="{ref}"/>', hidden=True)
           + layer('배경 (bg / grad / dots / frame)', bgl)
           + layer('메시지 상자 (box / boxLine)', boxl)
           + layer('글자 자리 (색만 바꾸기, 코드가 그림)', ph)
           + layer('가이드 (보낼 때 지우기)', z)
           + '</svg>\n')
    open(os.path.join(OUT, f'card-{fmt}-template.svg'), 'w', encoding='utf-8').write(svg)

card('link', 1200, 630); card('square', 1080, 1080); card('story', 1080, 1920)

README = '''# TagTheTop 아바타·카드·슬라이드 템플릿 디자인 가이드

이 폴더의 파일로 아바타, 카드 템플릿(스킨), 홈 상단 슬라이드 그림을 직접 디자인할 수 있다. 파일은 SVG라 Illustrator, Figma, Inkscape에서 열린다.
층(레이어)으로 나뉘어 있고, 파란 점선은 가이드다.

| 파일 | 용도 |
|---|---|
| avatar-template.svg | 아바타 1개 (120×120) |
| card-link-template.svg | 링크 미리보기 카드 1200×630 (X, Facebook, 메신저) |
| card-square-template.svg | 정사각 카드 1080×1080 (Instagram 피드) |
| card-story-template.svg | 세로 카드 1080×1920 (Instagram·TikTok 스토리) |
| slide-template.svg | 홈 맨 위 슬라이드 그림 1920×600 (`design/tools/slide_template.py`) |

## 아바타

- 크기: 120×120, **배경 투명**. 바탕 타일이나 바깥 테두리를 넣지 않는다(2026-12-14 결정).
- 선: 두께 5, 색 #17142b, 끝과 모서리는 둥글게(round). 눈 하이라이트 같은 작은 점은 선 없이 채우기만.
- 안전 영역: 가장자리에서 10씩 안쪽(100×100)에 캐릭터를 둔다. 반짝임 같은 장식만 밖으로 나가도 된다.
- 오른쪽 아래 모서리(가이드의 하늘색 칸)는 카드에서 **국기 배지가 덮는다**. 얼굴이나 중요한 부분을 두지 않는다.
- 아주 작게도 쓰인다: 메뉴 24px, 고르기 창 52~64px, 기프트 숍 84px, 카드 150~250px. 24px에서도 알아볼 수 있게 형태를 단순하게.
- 바탕이 노랑, 분홍, 흰색, 남색(Neon)처럼 여러 색이다. 남색 바탕에서는 #17142b 외곽선이 묻히므로, 몸 색이 바탕과 구분되게 고른다.
- 쓰는 색(사이트 팔레트):

| 이름 | 값 | 연한 색 |
|---|---|---|
| ink | #17142b | |
| paper | #ffffff | |
| sun | #ffd23f | #fff1b8 |
| pink | #ff3d8b | #ffe1ee |
| mint | #2ee6d6 | #d4faf6 |
| violet | #7b5cff | #e6dfff |
| lime | #b6f23a | #ecfccb |
| orange | #ff8a3d | |
| stone | #c9c4dc | crater #e3e0ee |

- 보낼 때: "디자인" 층에 그린 뒤 "가이드"와 "참고 - 예시" 층을 지우고 SVG로 저장한다. 글자는 윤곽선으로 바꾸고, 사진이나 비트맵은 넣지 않는다. 이름(영문 한 단어)과 무료/유료를 함께 알려 주면 사이트에 넣는다.

## 카드 템플릿 (스킨)

카드의 **글자와 배치는 사이트 코드가 그린다**(순위 줄, 이니셜, 점수, 메시지 길이에 따라 글자 크기가 줄어든다). 템플릿이 바꾸는 것은 아래 값들이다.
SVG에서는 "배경", "메시지 상자" 층의 색과 "글자 자리" 층의 글자 색만 바꿔서 보내면 된다.

| 값 | 뜻 | Classic 값 |
|---|---|---|
| bg | 바탕색 | #ffd23f |
| grad | 바탕 그라데이션(왼쪽 위 → 오른쪽 아래, 3색). bg 대신 | 없음 (Gold: #fff6cf, #ffd23f, #d99a00) |
| dots | 바탕 물방울 무늬 색(28px 간격, 지름 9) | 없음 (Comic: #d9d5ea) |
| frame | 가장자리에서 22px 안쪽에 #17142b 두께 5 테두리 | 없음 (Gold) |
| brand | tagthetop.com 글자 색 | rgba(23,20,43,0.75) |
| ink | 순위 줄과 점수 색 | #17142b |
| ini | 이니셜 색 | #17142b |
| iniGlow | 이니셜 빛번짐 색 | 없음 (Neon: rgba(255,61,139,0.8)) |
| box | 메시지 상자 채우기 | #ff3d8b |
| boxLine | 메시지 상자 선 색(두께 8) | 없음 (Sweet: #ff3d8b) |
| boxInk | 메시지 글자 색 | #17142b |
| boxGlow | 메시지 상자와 글자 빛번짐 | 없음 (Neon: rgba(46,230,214,0.6)) |
| mono | 이니셜과 메시지를 고정폭 글꼴로, 상자 모서리를 각지게 | 없음 (Pixel) |

- 지금 있는 템플릿: Classic, Neon, Gold, Sweet, Pixel, Comic. 값은 web/site.js의 CARD_SKIN.
- 글꼴: 이니셜과 메시지 Bagel Fat One, 나머지 Pretendard. 글꼴 변경은 코드 작업이 필요하다.
- 세 크기 모두 같은 값으로 그려진다. 링크 카드는 메시지 상자가 오른쪽, 정사각·세로 카드는 아래쪽이다.
- 글자 색은 바탕과 명도 차이가 충분해야 한다(작은 점수 글자가 특히).
- 바탕에 그림이나 무늬 이미지를 넣는 것은 지금 코드로는 안 된다. 필요하면 "배경 그림" 기능을 추가해야 한다.
- 보낼 때: 바꾼 색을 위 표 형식으로 적어 보내거나, 색만 바꾼 SVG를 보낸다. 이름(영문 한 단어)과 가격도 함께.

## 상단 슬라이드 (홈 맨 위 띠)

- 그림 하나가 **슬라이드 전체의 바탕**이 된다. 크기는 **1920×600**, JPG·PNG·WebP, 5MB 이하. 관리자 Home page에서 올리면 사이트가 가운데를 기준으로 1920×600으로 잘라 저장한다(비율이 다르면 잘린다).
- **글자는 사이트가 그 위에 쓴다**: 태그, 제목(두 줄까지), 문구, 버튼은 관리자 Home page에서 입력한다. 그림에 글자를 넣지 않는다.
- 그림을 올리면 기본 장식(원과 별)은 사라진다.
- PC 슬라이드는 높이 400px이고 그림이 꽉 차게 늘거나 줄어든다. 1200px 화면은 양옆이 조금(2), 1920px 화면은 위아래 100씩(1) 잘린다. 어디서나 보이는 곳은 1과 2가 겹친 가운데다.
- 왼쪽 글자 자리(3)는 글자가 잘 읽히게 단순하게 두고, 오른쪽(4)은 Live records 상자가 덮는다. 3과 4는 1200px 화면 기준이고, 화면이 넓어지면 가운데 쪽으로 조금 모인다.
- 휴대폰은 높이 136px로 줄어들고 가운데(6)만 보인다. 위쪽 왼쪽에 글자(7), 오른쪽 아래에 버튼(8)이 올라간다. 주인공 그림은 6 안에서 7과 8을 피해 둔다.
- 가이드 번호 설명은 SVG의 대지(1920×600) 아래에 있다. 내보낼 때는 대지 안만 나간다.
- 바탕을 단색으로 둔다면 사이트 팔레트의 sun, mint, pink 등을 쓴다(위 표).
- 보낼 때: "가이드"와 "참고" 층을 지우고 "그림" 층만 1920×600 이미지로 내보낸다. 관리자 Home page의 슬라이드에 올리면 바로 바뀐다.

## 다시 만들기

`python3 design/tools/design_templates.py <ref-link.jpg 등이 있는 폴더>` (카드 배치 숫자는 web/site.js의 drawCard와 맞춰야 한다)
'''
open(os.path.join(OUT, 'README.md'), 'w', encoding='utf-8').write(README)
print('ok', OUT)
