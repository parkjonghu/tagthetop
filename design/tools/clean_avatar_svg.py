"""Clean a hand-drawn avatar SVG from Illustrator: drop the template's reference layer, editor
metadata, ids and classes (inlined as attributes), and scale to viewBox 0 0 120 120.
    python3 design/tools/clean_avatar_svg.py <designer file.svg> web/avatars/<slug>.svg
"""
import re, sys
src, out = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()
props = {}
m = re.search(r'<style>(.*?)</style>', s, re.S)
for sel, body in re.findall(r'([^{}]+)\{([^}]*)\}', m.group(1) if m else ''):
    for c in sel.split(','):
        c = c.strip().lstrip('.')
        for d in body.split(';'):
            if ':' in d:
                k, v = [x.strip() for x in d.split(':', 1)]
                props.setdefault(c, {})[k] = v.replace('px', '')
s = re.sub(r'<g id="_참고.*?</g>', '', s, flags=re.S)
vb = re.search(r'viewBox="0 0 (\d+) (\d+)"', s); assert vb.group(1) == vb.group(2)
body = re.search(r'</defs>(.*)</svg>', s, re.S).group(1)
assert '<g' not in body and 'script' not in body.lower() and 'href' not in body and '<image' not in body and '<text' not in body
body = re.sub(r'class="([^"]+)"', lambda m: ' '.join('%s="%s"' % kv for c in m.group(1).split() for kv in props[c].items()), body)
els = re.findall(r'<(?:path|ellipse|circle|rect|polygon|polyline|line)\b[^>]*/>', body)
assert len(els) == body.count('<'), (len(els), body.count('<'))
k = 120 / int(vb.group(1))
svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g transform="scale(%g)">%s</g></svg>\n' % (k, ''.join(els))
open(out, 'w').write(svg); print(out, len(els), len(svg))
