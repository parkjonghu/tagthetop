# One spacing and detail standard for every PC page. Applies the same text changes to the
# generators and to boards or pages that were already generated.
#   python3 unify.py <file> [<file> ...]
#
# The standard
#   page width                    1080px with 24px gutters, the same for header, bands, content, footer
#   colour band under the header   padding 36px 24px 44px, columns 40px apart (rows 32px)
#   page content                   padding 36px 24px 56px, columns 40px apart (rows 32px)
#   section to section             32px      box to box, controls to content   20px
#   heading to its content         14px      card grids                        24px rows, 18px columns
#   corners                        20px feature card, 16px panel, 12px thumbnail, 10px small
#   shadows                        6px feature card, 4px small
#   titles                         44px in a colour band, 30px in the content, 24px section, 20px card
#   admin list rows                56px
import sys

BAND = 'padding: 36px 24px 44px; display: flex; flex-wrap: wrap; align-items: center; gap: 32px 40px'
RULES = [
    # one page width: header, colour bands, content and footer share the same left and right edge
    ('<div style="max-width: 1080px; margin: 0 auto; padding:', '<div style="max-width: 1080px; width: 100%; box-sizing: border-box; margin: 0 auto; padding:'),
    ('pointer-events: none; max-width: 1080px; margin: 0 auto; padding:', 'pointer-events: none; max-width: 1080px; width: 100%; box-sizing: border-box; margin: 0 auto; padding:'),
    # colour bands
    ('padding: 36px 24px 40px; display: flex; flex-wrap: wrap; align-items: center; gap: 28px 40px', BAND),
    ('padding: 28px 24px 32px; display: flex; flex-wrap: wrap; align-items: center; gap: 20px 24px', BAND),
    ('padding: 40px 24px 44px; display: flex; flex-wrap: wrap; align-items: center; gap: 28px 40px', BAND),
    ('<div style="flex: 999 1 420px; min-width: 0; display: flex; flex-direction: column; gap: 22px">',
     '<div style="flex: 999 1 420px; min-width: 0; display: flex; flex-direction: column; gap: 20px">'),
    # page content
    ('padding: 32px 24px 56px; display: flex; flex-wrap: wrap; gap: 32px 40px', 'padding: 36px 24px 56px; display: flex; flex-wrap: wrap; gap: 32px 40px'),
    ('padding: 36px 24px 56px; display: flex; flex-wrap: wrap; gap: 32px; align-items', 'padding: 36px 24px 56px; display: flex; flex-wrap: wrap; gap: 32px 40px; align-items'),
    ('padding: 32px 40px 56px', 'padding: 36px 40px 56px'),
    # box to box, controls to content
    ('<main style="flex: 1 1 100%; min-width: 0; display: flex; flex-direction: column; gap: 16px">',
     '<main style="flex: 1 1 100%; min-width: 0; display: flex; flex-direction: column; gap: 20px">'),
    ('<main data-recs style="flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; gap: 14px">\n      <div style="display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px 16px">',
     '<main data-recs style="flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; gap: 20px">\n      <div style="display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px 16px; margin-bottom: -6px">'),
    ('gap: 32px">\n      <div style="border-bottom: 2px solid var(--ink)">\n        <div class="t-tabs" role="tablist" aria-label="Sort items">',
     'gap: 32px">\n      <div style="border-bottom: 2px solid var(--ink); margin-bottom: -12px">\n        <div class="t-tabs" role="tablist" aria-label="Sort items">'),
    ('<aside aria-label="Sidebar" style="flex: 1 1 300px; max-width: 300px; min-width: 0; display: flex; flex-direction: column; gap: 24px">',
     '<aside aria-label="Sidebar" style="flex: 1 1 300px; max-width: 300px; min-width: 0; display: flex; flex-direction: column; gap: 20px">'),
    # card grids
    ('gap: 28px 18px', 'gap: 24px 18px'),
    # corners and shadows
    ('border-radius: 18px', 'border-radius: 20px'), ('border-radius:18px', 'border-radius:20px'),
    ('border-radius: 14px', 'border-radius: 16px'),
    ('box-shadow: 5px 5px 0 var(--ink)', 'box-shadow: 6px 6px 0 var(--ink)'),
    # titles
    ('font-size: 36px; line-height: 1.05">Account</h1>', 'font-size: 44px; line-height: 1.05">Account</h1>'),
    ('font-size: 52px; line-height: 1.02">Gift Shop</h1>', 'font-size: 44px; line-height: 1.05">Gift Shop</h1>'),
    ('font-size: 44px; line-height: 1.02">My items</h1>', 'font-size: 44px; line-height: 1.05">My items</h1>'),
    ('font-size: 22px; line-height: 1.1">Launch pack', 'font-size: 20px; line-height: 1.1">Launch pack'),
    # admin
    ('style="margin: 0; font-size: 34px; line-height: 1.05"', 'style="margin: 0; font-size: 30px; line-height: 1.05"'),
    ('<h2 class="t-display" style="margin: 0; font-size: 22px; line-height: 1.1">', '<h2 class="t-display" style="margin: 0; font-size: 24px; line-height: 1.1">'),
    ('<h3 class="t-display" style="margin: 0; font-size: 17px; line-height: 1.1">', '<h3 class="t-display" style="margin: 0; font-size: 20px; line-height: 1.1">'),
    ('.ttt .t-acard h2{margin:0;font-size:19px;line-height:1.1}', '.ttt .t-acard h2{margin:0;font-size:20px;line-height:1.1}'),
    ('data-rrow style="min-height: 50px;', 'data-rrow style="min-height: 56px;'),
    ('style="min-height: 54px; border-top: 1px solid var(--line); font-size: 13px"', 'style="min-height: 56px; border-top: 1px solid var(--line); font-size: 13px"'),
    ('.ttt .t-tbox{display:flex;flex-direction:column;gap:10px;padding:18px 20px;', '.ttt .t-tbox{display:flex;flex-direction:column;gap:10px;padding:20px 22px;'),
    # admin: sections 32px apart, boxes 20px apart, a heading 14px above its content
    ('<section style="display: flex; flex-direction: column; gap: 12px">\n          <h2 class="t-display" style="margin: 0; font-size: 24px; line-height: 1.1">Needs review',
     '<section style="display: flex; flex-direction: column; gap: 20px">\n          <h2 class="t-display" style="margin: 0 0 -6px; font-size: 24px; line-height: 1.1">Needs review'),
    ('<section style="display: flex; flex-direction: column; gap: 12px">\n          <div style="display: flex; align-items: center; justify-content: space-between; gap: 16px">\n            <h2 class="t-display" style="margin: 0; font-size: 24px; line-height: 1.1">Top 10',
     '<section style="display: flex; flex-direction: column; gap: 20px; margin-top: 12px">\n          <div style="display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: -6px">\n            <h2 class="t-display" style="margin: 0; font-size: 24px; line-height: 1.1">Top 10'),
    ('<section style="display: flex; flex-direction: column; gap: 14px">\n          <div style="display: flex; align-items: center; justify-content: space-between; gap: 16px">\n            <h2 class="t-display" style="margin: 0; font-size: 24px; line-height: 1.1">Top images',
     '<section style="display: flex; flex-direction: column; gap: 20px">\n          <div style="display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: -6px">\n            <h2 class="t-display" style="margin: 0; font-size: 24px; line-height: 1.1">Top images'),
    ('<section style="display: flex; flex-direction: column; gap: 14px">\n          <h2 class="t-display" style="margin: 0; font-size: 24px; line-height: 1.1">Game list',
     '<section style="display: flex; flex-direction: column; gap: 20px">\n          <h2 class="t-display" style="margin: 0 0 -6px; font-size: 24px; line-height: 1.1">Game list'),
    ('<section style="display: flex; flex-direction: column; gap: 14px">\n          <h2 class="t-display" style="margin: 0; font-size: 24px; line-height: 1.1">Banners',
     '<section style="display: flex; flex-direction: column; gap: 20px">\n          <h2 class="t-display" style="margin: 0 0 -6px; font-size: 24px; line-height: 1.1">Banners'),
    ('<div data-hform style="display: flex; flex-direction: column; gap: 20px">',
     '<div data-hform style="display: flex; flex-direction: column; gap: 32px">'),
    ('<section style="display: flex; flex-direction: column; gap: 14px">\n          <h2 class="t-display" style="margin: 0; font-size: 24px; line-height: 1.1">Records and fair play',
     '<section style="display: flex; flex-direction: column; gap: 20px">\n          <h2 class="t-display" style="margin: 0 0 -6px; font-size: 24px; line-height: 1.1">Records and fair play'),
    ('<section style="display: flex; flex-direction: column; gap: 14px">\n          <h2 class="t-display" style="margin: 0; font-size: 24px; line-height: 1.1">Sharing',
     '<section style="display: flex; flex-direction: column; gap: 20px; margin-top: 12px">\n          <h2 class="t-display" style="margin: 0 0 -6px; font-size: 24px; line-height: 1.1">Sharing'),
    ('H2=lambda t: \'          <h2 class="t-display" style="margin: 0; font-size: 24px; line-height: 1.1">',
     'H2=lambda t: \'          <h2 class="t-display" style="margin: 0 0 -6px; font-size: 24px; line-height: 1.1">'),
    ('<section style="display: flex; flex-direction: column; gap: 14px">\n\'\'\'+H2(\'Records and fair play\')',
     '<section style="display: flex; flex-direction: column; gap: 20px">\n\'\'\'+H2(\'Records and fair play\')'),
    ('<section style="display: flex; flex-direction: column; gap: 14px">\n\'\'\'+H2(\'Sharing\')',
     '<section style="display: flex; flex-direction: column; gap: 20px; margin-top: 12px">\n\'\'\'+H2(\'Sharing\')'),
    ('.ttt .t-ttiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}',
     '.ttt .t-ttiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}'),
    ('minmax(0,1.3fr);gap:14px;align-items:start}',
     'minmax(0,1.3fr);gap:20px;align-items:start}'),
    ('.ttt .t-tgrid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;align-items:start}',
     '.ttt .t-tgrid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;align-items:start}'),
]

for path in sys.argv[1:]:
    s = open(path, encoding='utf-8').read()
    hits = 0
    for old, new in RULES:
        n = s.count(old)
        if n: s = s.replace(old, new); hits += n
    open(path, 'w', encoding='utf-8').write(s)
    print('%3d  %s' % (hits, path.split('/')[-1]))
