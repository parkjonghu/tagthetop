"""TagTheTop avatars, drawn for the site (all original).

16 free ones (FREE) and the paid ones sold in the Gift Shop (PAID). Each is one SVG with a
transparent background, viewBox 120. Writes web/avatars/<slug>.svg; run again after a change:
    python3 design/tools/avatars.py
The free list must match FREE_AVATARS in server/src/lib/avatars.js and AVATARS in web/site.js.
Bravo and Brava, the first free avatars, are drawn by hand (web/avatars/bravo.svg, brava.svg, cleaned with
design/tools/clean_avatar_svg.py); this script does not write them.
"""
import json, os, sys

INK, PAPER = '#17142b', '#ffffff'
SUN, PINK, MINT, VIOLET, LIME = '#ffd23f', '#ff3d8b', '#2ee6d6', '#7b5cff', '#b6f23a'
PINK_L, MINT_L, SUN_L, VIOLET_L, LIME_L = '#ffe1ee', '#d4faf6', '#fff1b8', '#e6dfff', '#ecfccb'
ORANGE, STONE, CRATER = '#ff8a3d', '#c9c4dc', '#e3e0ee'
S = f'stroke="{INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"'


def dot_eyes(lx, rx, y, r=5.5):
    return (f'<circle cx="{lx}" cy="{y}" r="{r}" fill="{INK}"/><circle cx="{rx}" cy="{y}" r="{r}" fill="{INK}"/>'
            f'<circle cx="{lx+1.8}" cy="{y-1.8}" r="1.8" fill="{PAPER}"/><circle cx="{rx+1.8}" cy="{y-1.8}" r="1.8" fill="{PAPER}"/>')


def big_eyes(lx, rx, y, r=10, p=5):
    out = ''
    for x in (lx, rx):
        out += f'<circle cx="{x}" cy="{y}" r="{r}" fill="{PAPER}" stroke="{INK}" stroke-width="4"/><circle cx="{x+1.5}" cy="{y+1}" r="{p}" fill="{INK}"/>'
    return out


def smile(x1, x2, y, depth=8):
    return f'<path d="M{x1} {y} Q{(x1+x2)/2} {y+depth} {x2} {y}" fill="none" {S}/>'


def blush(lx, rx, y):
    return f'<circle cx="{lx}" cy="{y}" r="5" fill="{PINK}" opacity=".55"/><circle cx="{rx}" cy="{y}" r="5" fill="{PINK}" opacity=".55"/>'


def star_path(cx, cy, n, ro, ri, rot=-90):
    import math
    pts = []
    for i in range(n * 2):
        r = ro if i % 2 == 0 else ri
        a = math.radians(rot + i * 180 / n)
        pts.append(f'{cx + r*math.cos(a):.1f} {cy + r*math.sin(a):.1f}')
    return 'M' + ' L'.join(pts) + ' Z'


A = []   # the free ones

def add(id, name, bg, body):
    A.append({'id': id, 'name': name, 'bg': bg, 'body': body})

add('blob', 'Blob', MINT_L,
    f'<path d="M30 94 C17 94 16 72 25 62 C21 41 40 27 58 31 C77 22 100 35 95 57 C105 69 101 94 87 94 Z" fill="{PINK}" {S}/>'
    + dot_eyes(49, 72, 62) + smile(52, 69, 76))
add('bot', 'Bot', VIOLET_L,
    f'<path d="M60 22 V34" {S}/><circle cx="60" cy="19" r="6" fill="{PINK}" {S}/>'
    f'<rect x="25" y="34" width="70" height="58" rx="15" fill="{SUN}" {S}/>'
    f'<rect x="36" y="46" width="48" height="26" rx="9" fill="{INK}"/>'
    f'<rect x="44" y="53" width="10" height="11" rx="3" fill="{MINT}"/><rect x="66" y="53" width="10" height="11" rx="3" fill="{MINT}"/>'
    f'<path d="M48 82 H72" {S}/>')
add('kit', 'Kit', SUN_L,
    f'<path d="M31 56 L35 23 L58 40 Z" fill="{VIOLET}" {S}/><path d="M89 56 L85 23 L62 40 Z" fill="{VIOLET}" {S}/>'
    f'<circle cx="60" cy="67" r="31" fill="{VIOLET}" {S}/>'
    + big_eyes(48, 72, 63, 8, 4) +
    f'<path d="M56 75 L64 75 L60 80 Z" fill="{PINK}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
    f'<path d="M22 72 L38 74 M22 81 L38 79 M98 72 L82 74 M98 81 L82 79" {S}/>')
add('boo', 'Boo', VIOLET,
    f'<path d="M31 97 V56 A29 29 0 0 1 89 56 V97 L79 89 L69.5 97 L60 89 L50.5 97 L41 89 Z" fill="{PAPER}" {S}/>'
    f'<ellipse cx="50" cy="58" rx="5" ry="7" fill="{INK}"/><ellipse cx="70" cy="58" rx="5" ry="7" fill="{INK}"/>'
    + blush(43, 77, 70) + f'<ellipse cx="60" cy="74" rx="5" ry="6" fill="{INK}"/>')
add('zip', 'Zip', PINK_L,
    f'<path d="M47 42 L38 22 M73 42 L82 22" {S}/><circle cx="37" cy="20" r="6" fill="{LIME}" {S}/><circle cx="83" cy="20" r="6" fill="{LIME}" {S}/>'
    f'<ellipse cx="60" cy="66" rx="33" ry="29" fill="{LIME}" {S}/>'
    f'<circle cx="60" cy="61" r="14" fill="{PAPER}" stroke="{INK}" stroke-width="4.5"/><circle cx="62" cy="62" r="6.5" fill="{INK}"/><circle cx="64.5" cy="59.5" r="2" fill="{PAPER}"/>'
    + smile(53, 67, 82, 6))
add('bun', 'Bun', MINT,
    f'<ellipse cx="46" cy="36" rx="9" ry="22" fill="{PAPER}" {S}/><ellipse cx="74" cy="36" rx="9" ry="22" fill="{PAPER}" {S}/>'
    f'<ellipse cx="46" cy="38" rx="3.5" ry="13" fill="{PINK}"/><ellipse cx="74" cy="38" rx="3.5" ry="13" fill="{PINK}"/>'
    f'<circle cx="60" cy="74" r="27" fill="{PAPER}" {S}/>'
    + dot_eyes(50, 70, 71, 5) + blush(44, 76, 81) +
    f'<path d="M57 80 L63 80 L60 84 Z" fill="{PINK}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>')
add('chick', 'Chick', PINK_L,
    f'<path d="M54 37 Q56 23 62 32 Q66 22 68 36" fill="none" {S}/>'
    f'<circle cx="60" cy="68" r="31" fill="{SUN}" {S}/>'
    + dot_eyes(49, 71, 63) +
    f'<path d="M52 72 L68 72 L60 82 Z" fill="{ORANGE}" {S}/>' + blush(42, 78, 76))
add('cube', 'Cube', SUN,
    f'<rect x="28" y="30" width="64" height="64" rx="14" fill="{MINT}" {S}/>'
    f'<path d="M40 50 L54 55 M80 50 L66 55" {S}/>' + dot_eyes(47, 73, 62, 5) +
    f'<path d="M50 80 H70" {S}/>')
add('star', 'Star', VIOLET_L,
    f'<path d="{star_path(60, 64, 5, 44, 21)}" fill="{SUN}" {S}/>'
    + dot_eyes(52, 68, 62, 4.5) + smile(53, 67, 72, 6))
add('drop', 'Drop', MINT_L,
    f'<path d="M60 20 C77 43 91 58 91 75 A31 31 0 0 1 29 75 C29 58 43 43 60 20 Z" fill="{VIOLET}" {S}/>'
    + big_eyes(50, 70, 70, 8, 4) + smile(53, 67, 85, 6))
add('moon', 'Moon', VIOLET,
    f'<circle cx="60" cy="62" r="34" fill="{PAPER}" {S}/>'
    f'<circle cx="44" cy="46" r="6" fill="{CRATER}"/><circle cx="78" cy="80" r="8" fill="{CRATER}"/><circle cx="80" cy="47" r="4" fill="{CRATER}"/>'
    f'<path d="M44 62 Q50 67 56 62 M64 62 Q70 67 76 62" fill="none" {S}/>' + smile(54, 66, 76, 5)
    + f'<circle cx="96" cy="22" r="3" fill="{SUN}"/><circle cx="22" cy="96" r="2.5" fill="{SUN}"/>')
add('spike', 'Spike', LIME_L,
    f'<path d="{star_path(60, 62, 12, 42, 30)}" fill="{PINK}" {S}/>'
    + dot_eyes(51, 69, 58, 5) + f'<ellipse cx="60" cy="72" rx="5" ry="6" fill="{INK}"/>')
add('frog', 'Frog', MINT_L,
    f'<circle cx="41" cy="44" r="13" fill="{LIME}" {S}/><circle cx="79" cy="44" r="13" fill="{LIME}" {S}/>'
    f'<ellipse cx="60" cy="72" rx="38" ry="26" fill="{LIME}" {S}/>'
    f'<circle cx="41" cy="44" r="7.5" fill="{PAPER}"/><circle cx="79" cy="44" r="7.5" fill="{PAPER}"/>'
    f'<circle cx="42" cy="45" r="4" fill="{INK}"/><circle cx="80" cy="45" r="4" fill="{INK}"/>'
    + smile(40, 80, 74, 14) + blush(30, 90, 72))
add('owl', 'Owl', SUN_L,
    f'<path d="M30 40 L36 22 L50 34 Z M90 40 L84 22 L70 34 Z" fill="{VIOLET}" {S}/>'
    f'<ellipse cx="60" cy="66" rx="34" ry="32" fill="{VIOLET}" {S}/>'
    + big_eyes(47, 73, 60, 12, 6) +
    f'<path d="M55 70 L65 70 L60 79 Z" fill="{SUN}" {S}/>')
add('rock', 'Rock', LIME,
    f'<path d="M26 88 L33 52 L53 34 L83 39 L96 68 L86 92 Z" fill="{STONE}" {S}/>'
    f'<path d="M42 56 L55 60 M80 56 L67 60" {S}/>' + dot_eyes(49, 73, 67, 5) + f'<path d="M53 82 Q61 78 69 82" fill="none" {S}/>')
add('mush', 'Mush', MINT_L,
    f'<rect x="41" y="58" width="38" height="36" rx="12" fill="{PAPER}" {S}/>'
    f'<path d="M22 62 A38 32 0 0 1 98 62 Z" fill="{PINK}" {S}/>'
    f'<circle cx="44" cy="44" r="6" fill="{PAPER}"/><circle cx="68" cy="38" r="5" fill="{PAPER}"/><circle cx="84" cy="53" r="4" fill="{PAPER}"/>'
    + dot_eyes(52, 68, 74, 4.5) + smile(55, 65, 83, 5))


def svg(a, size=None):
    # No tile behind the character (2026-12-14): the background is transparent, so the avatar sits on
    # whatever it is placed on (card templates, menus). 'bg' is kept only as the colour the tile had.
    sz = f' width="{size}" height="{size}"' if size else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"{sz}>'
            f'{a["body"]}</svg>')



# Paid avatars: Gift Shop items of kind 'avatar' (migration 0018).
PAID = [
    {'id': 'champ', 'name': 'Champ', 'bg': VIOLET, 'body':
        f'<circle cx="60" cy="72" r="28" fill="{MINT}" {S}/>'
        f'<path d="M36 46 L40 22 L52 36 L60 18 L68 36 L80 22 L84 46 Z" fill="{SUN}" {S}/>'
        f'<circle cx="60" cy="33" r="3.5" fill="{PINK}"/><circle cx="46" cy="38" r="3" fill="{PINK}"/><circle cx="74" cy="38" r="3" fill="{PINK}"/>'
        + dot_eyes(50, 70, 70, 5) + smile(52, 68, 81, 7)
        + f'<path d="M20 26 L23 32 L29 33 L24 37 L26 43 L20 40 L14 43 L16 37 L11 33 L17 32 Z" fill="{SUN}"/>'},
    {'id': 'astro', 'name': 'Astro', 'bg': VIOLET_L, 'body':
        f'<circle cx="60" cy="63" r="35" fill="{PAPER}" {S}/>'
        f'<rect x="33" y="44" width="54" height="36" rx="17" fill="{INK}"/>'
        f'<circle cx="50" cy="62" r="5" fill="{MINT}"/><circle cx="70" cy="62" r="5" fill="{MINT}"/>'
        f'<path d="M42 50 Q48 46 54 47" fill="none" stroke="{PAPER}" stroke-width="3" stroke-linecap="round" opacity=".7"/>'
        f'<path d="M60 28 V18" {S}/><circle cx="60" cy="15" r="5" fill="{PINK}" {S}/>'
        f'<circle cx="22" cy="94" r="3" fill="{SUN}"/><circle cx="98" cy="30" r="2.5" fill="{SUN}"/>'},
    {'id': 'ninja', 'name': 'Ninja', 'bg': PINK_L, 'body':
        f'<path d="M88 52 L104 44 M88 58 L104 62" stroke="{PINK}" stroke-width="7" stroke-linecap="round"/>'
        f'<circle cx="60" cy="63" r="32" fill="{INK}" {S}/>'
        f'<rect x="31" y="53" width="58" height="20" rx="10" fill="{PAPER}"/>'
        f'<path d="M42 60 L54 63 M78 60 L66 63" stroke="{INK}" stroke-width="4" stroke-linecap="round"/>'
        f'<circle cx="49" cy="66" r="4" fill="{INK}"/><circle cx="71" cy="66" r="4" fill="{INK}"/>'
        f'<rect x="28" y="40" width="64" height="9" rx="4.5" fill="{PINK}"/>'},
]

FREE, ALL = A, A + PAID

if __name__ == '__main__':
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'web', 'avatars')
    os.makedirs(root, exist_ok=True)
    for a in ALL:
        with open(os.path.join(root, a['id'] + '.svg'), 'w') as f:
            f.write(svg(a) + '\n')
    print(len(FREE), 'free,', len(PAID), 'paid')
