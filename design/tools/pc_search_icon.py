"""Search field -> search icon at the end of the tab row (PC boards), and no counts on the Hall of Fame tabs.

Run on the layout canvas project folder (and it also patches restyle.py, which builds those boards):
    python3 design/tools/pc_search_icon.py <project dir>
Safe to run twice.
"""
import re, sys, os

ICON = ('<button type="button" aria-label="%s" style="flex: none; width: 44px; height: 44px; margin-bottom: 2px; padding: 0; '
        'display: flex; align-items: center; justify-content: center; border: 0; background: transparent; color: var(--ink); cursor: pointer">'
        '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">'
        '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg></button>')
LABEL = re.compile(r'<label style="display: flex; align-items: center; gap: 8px; width: 260px;[^"]*">\s*<svg[^>]*><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>\s*'
                   r'<input type="search" aria-label="(Search games|Find a game)"[^>]*>\s*</label>')
COUNT = re.compile(r'<sc-if value="\{\{t\.hasCount\}\}" hint-placeholder-val="\{\{(?:true|false)\}\}"><span class="t-tabn">\{\{t\.count\}\}</span></sc-if>')

def fix(s):
    s, a = LABEL.subn(lambda m: ICON % m.group(1), s)
    s, b = COUNT.subn('', s)
    return s, a, b

if __name__ == '__main__':
    d = sys.argv[1]
    for f in ('Main', 'HallOfFame', 'HallOfFameCountry'):
        p = os.path.join(d, f + '.dc.html')
        s, a, b = fix(open(p).read())
        open(p, 'w').write(s)
        print(f, 'icons', a, 'counts', b)
    p = os.path.join(os.path.dirname(__file__), 'restyle.py')
    s, a, b = fix(open(p).read())
    open(p, 'w').write(s)
    print('restyle.py', 'icons', a, 'counts', b)
