"""Put the site's web fonts on our own server, so a visit never asks Google or jsDelivr for a file.

    python3 design/tools/self_host_fonts.py <pretendard npm package dir> <BagelFatOne-Regular.ttf> \
        <Pretendard OFL.txt> <Bagel Fat One OFL.txt>

- Pretendard Variable: the npm package pretendard@1.3.9 has the same dynamic-subset files
  jsDelivr served (92 woff2 pieces, one per range of characters). They are copied as they are.
- Bagel Fat One: the TTF from github.com/google/fonts (ofl/bagelfatone) is cut into woff2
  pieces along the same character ranges, so a page downloads only the pieces it shows,
  as with Google Fonts.
Both are SIL OFL 1.1; the license texts sit next to the files.
Writes web/fonts/fonts.css and web/fonts/{pretendard,bagel-fat-one}/.
Needs: pip install fonttools brotli
"""
import os, re, shutil, sys
from fontTools import subset
from fontTools.ttLib import TTFont

PKG, BAGEL = sys.argv[1], sys.argv[2]
ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'web', 'fonts')
SRC_CSS = os.path.join(PKG, 'dist/web/variable/pretendardvariable-dynamic-subset.css')
SRC_WOFF = os.path.join(PKG, 'dist/web/variable/woff2-dynamic-subset')

shutil.rmtree(ROOT, ignore_errors=True)
os.makedirs(os.path.join(ROOT, 'pretendard'))
os.makedirs(os.path.join(ROOT, 'bagel-fat-one'))

def codepoints(rng):
    out = set()
    for part in rng.split(','):
        part = part.strip()[2:]
        if '?' in part:
            lo, hi = int(part.replace('?', '0'), 16), int(part.replace('?', 'f'), 16)
        elif '-' in part:
            lo, hi = (int(x, 16) for x in part.split('-'))
        else:
            lo = hi = int(part, 16)
        out.update(range(lo, hi + 1))
    return out

def ranges(cps):
    cps, out, i = sorted(cps), [], 0
    while i < len(cps):
        j = i
        while j + 1 < len(cps) and cps[j + 1] == cps[j] + 1:
            j += 1
        out.append('U+%x' % cps[i] if i == j else 'U+%x-%x' % (cps[i], cps[j]))
        i = j + 1
    return ', '.join(out)

# Pretendard: copy every piece and keep its character range
css = open(SRC_CSS, encoding='utf-8').read()
pieces = re.findall(r"url\(\./woff2-dynamic-subset/([^)]+)\).*?unicode-range:\s*([^;]+);", css, re.S)
assert len(pieces) == 92, len(pieces)
out = ['/* The site\'s web fonts, served from tagthetop.com itself (design/tools/self_host_fonts.py).',
       '   Pretendard Variable: Copyright (c) 2021 Kil Hyung-jin, with Reserved Font Name Pretendard. SIL OFL 1.1, see pretendard/OFL.txt.',
       '   Bagel Fat One: Copyright 2022 The Bagel Fat Project Authors. SIL OFL 1.1, see bagel-fat-one/OFL.txt. */']
for name, rng in pieces:
    shutil.copy(os.path.join(SRC_WOFF, name), os.path.join(ROOT, 'pretendard', name))
    out.append("@font-face{font-family:'Pretendard Variable';font-style:normal;font-display:swap;font-weight:45 920;"
               "src:url(pretendard/%s) format('woff2-variations');unicode-range:%s}" % (name, ' '.join(rng.split())))
shutil.copy(sys.argv[3], os.path.join(ROOT, 'pretendard', 'OFL.txt'))
shutil.copy(sys.argv[4], os.path.join(ROOT, 'bagel-fat-one', 'OFL.txt'))

# Bagel Fat One: cut along the same ranges; characters outside them go into one last piece
cmap = set(TTFont(BAGEL).getBestCmap())
left, n = set(cmap), 0
groups = []
for _, rng in pieces:
    cps = codepoints(rng) & left
    if cps:
        groups.append(cps)
        left -= cps
if left:
    groups.append(left)
for cps in groups:
    name = 'BagelFatOne.%d.woff2' % n
    opts = subset.Options()
    opts.flavor = 'woff2'
    opts.layout_features = ['*']
    font = TTFont(BAGEL)
    s = subset.Subsetter(opts)
    s.populate(unicodes=cps)
    s.subset(font)
    font.flavor = 'woff2'
    font.save(os.path.join(ROOT, 'bagel-fat-one', name))
    out.append("@font-face{font-family:'Bagel Fat One';font-style:normal;font-display:swap;font-weight:400;"
               "src:url(bagel-fat-one/%s) format('woff2');unicode-range:%s}" % (name, ranges(cps)))
    n += 1
assert not (set().union(*groups) ^ cmap)
open(os.path.join(ROOT, 'fonts.css'), 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print('pretendard', len(pieces), 'pieces; bagel fat one', n, 'pieces')
