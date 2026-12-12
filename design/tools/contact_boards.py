# Contact page boards for the layout canvas, built from boards that are already there.
#   python3 design/tools/contact_boards.py <canvas project dir>
# Contact.dc.html        from Account.dc.html (same header, band and footer), with the form filled in as an example
# AdminMessages.dc.html  from AdminTraffic.dc.html (same admin frame), with three sample messages
# Also points every footer Contact link at the Contact board and adds Messages to the admin menus.
# The phone board (MobileContact) comes from mobile.py.
import glob, os, re, sys
P = sys.argv[1]
rd = lambda n: open(os.path.join(P, n), encoding='utf-8').read()
wr = lambda n, s: open(os.path.join(P, n), 'w', encoding='utf-8').write(s)

FORM = '''
  <section aria-label="Contact" style="background: var(--sun)">
    <div style="max-width: 1080px; width: 100%; box-sizing: border-box; margin: 0 auto; padding: 36px 24px 44px; display: flex; flex-wrap: wrap; align-items: center; gap: 32px 40px">
      <div style="flex: 1 1 240px; min-width: 0">
        <h1 class="t-display" style="margin: 0; font-size: 44px; line-height: 1.05">Contact</h1>
        <p style="margin: 6px 0 0; font-size: 15px; font-weight: 600">Questions, problems or ideas. We read every message and reply by email.</p>
      </div>
    </div>
  </section>

  <div style="max-width: 1080px; width: 100%; box-sizing: border-box; margin: 0 auto; padding: 36px 24px 56px; display: flex; flex-wrap: wrap; gap: 32px 40px; align-items: flex-start">
    <main style="flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; gap: 20px">
      <form class="t-card" style="gap: 16px">
        <label class="t-field" style="width: 340px; max-width: 100%">Your email
          <input class="t-input" type="email" value="hjk@example.com">
          <span style="font-size: 12px; font-weight: 400; color: var(--muted)">We only use it to reply to you. Filled in for members.</span>
        </label>
        <div style="display: flex; gap: 16px">
          <label class="t-field" style="flex: 0 0 180px">Topic
            <select class="t-input"><option value="" disabled hidden>Choose a topic</option><option>Question</option><option selected>Bug report</option><option>Record or player</option><option>Add my game</option><option>Business</option></select>
          </label>
          <label class="t-field" style="flex: 1 1 0; min-width: 0">Subject
            <input class="t-input" type="text" value="Sound keeps playing after I leave a game">
          </label>
        </div>
        <label class="t-field">Message
          <textarea class="t-input" rows="8" style="height: auto; min-height: 180px; padding: 12px 14px; line-height: 1.5; resize: vertical; font-weight: 400">The sound in Block Stack keeps playing after I leave the game page. Chrome on Windows.</textarea>
          <span style="align-self: flex-end; font-size: 12px; font-weight: 400; color: var(--muted)">86/2000</span>
        </label>
        <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px">
          <span class="t-btn t-btn-ink">Send message</span>
          <span style="font-size: 13px; color: var(--muted)">Most replies go out within a few days.</span>
        </div>
      </form>
      <div class="t-card">
        <h2 class="t-display">Message sent</h2>
        <p>Thanks. We will reply to <b>hjk@example.com</b>. Look in spam if nothing arrives.</p>
        <div><span class="t-btn t-btn-paper" style="height: 40px; padding: 0 16px; font-size: 14px">Send another message</span></div>
        <p style="font-size: 12px; color: var(--muted)">Shown in place of the form after Send.</p>
      </div>
    </main>

    <aside style="flex: 1 1 300px; max-width: 300px; min-width: 0">
      <div class="t-card">
        <h2 class="t-display">Quicker ways</h2>
        <p style="font-size: 14px"><b>Lost your account?</b> Open <a href="#login" style="text-decoration: underline; text-underline-offset: 3px">Log in</a> and choose Find your account.</p>
        <p style="font-size: 14px"><b>A rude message or a strange score?</b> Report it from the record on its game's ranking. It reaches us with the record attached.</p>
      </div>
    </aside>
  </div>

'''

a = rd('Account.dc.html')
i = a.index('</header>') + len('</header>')
j = a.index('  <footer style="margin-top: auto')
c = a[:i] + FORM + a[j:]
c = c.replace(' aria-current="page" style="background: var(--page)">Account</a>', '>Account</a>')
c = c.replace('<title>Account', '<title>Contact')
wr('Contact.dc.html', c)

MSGS = [
    ('Bug report', 'hjk@example.com', 'Member HJK', 'Dec 12, 5:44 PM', 'Sound keeps playing after I leave a game', 'The sound in Block Stack keeps playing after I leave the game page. Chrome on Windows.', '/game?g=block-stack'),
    ('Add my game', 'hello@pixelworks.dev', '', 'Dec 12, 2:10 PM', 'Adding a puzzle game', 'We made a small puzzle game in HTML5. Can it go on TagTheTop, and how do the rankings connect?', '/'),
    ('Record or player', 'mina.k@example.com', '', 'Dec 11, 9:03 PM', 'Brick Breaker score looks wrong', 'Someone in Brick Breaker has 9,999,999. That does not look possible.', '/hall-of-fame'),
    ('Question', 'tom.r@example.com', 'Member TOM', 'Dec 11, 4:27 PM', 'Can I change my initials?', 'I typed TMO by mistake when I signed up. Can I change it without losing my records?', '/account'),
    ('Business', 'ads@brightplay.co', '', 'Dec 11, 11:02 AM', 'Sponsored tournament next month', 'We would like to sponsor a weekend tournament on one of your games. Who should we talk to?', '/'),
    ('Bug report', 'yuki@example.jp', '', 'Dec 10, 10:48 PM', 'Share button does nothing on iPhone', 'When I press Share my rank on my iPhone nothing opens. Safari, iOS 18.', '/game?g=2048'),
    ('Question', 'sam.p@example.com', '', 'Dec 10, 7:15 PM', 'Are the games free?', 'Do I have to pay to play or to keep my rank on the board?', '/'),
    ('Record or player', 'lee.j@example.com', 'Member LJH', 'Dec 10, 1:30 PM', 'Rude message on the 2048 board', 'The #2 player in 2048 left a message that is an insult. Please remove it.', '/game?g=2048'),
]
REPLIED = '<span style="display: inline-flex; align-items: center; height: 20px; margin-right: 6px; padding: 0 7px; border-radius: 6px; background: var(--lime); font-size: 11px; font-weight: 800; vertical-align: 1px">Replied</span>'
CHIP = 'display: inline-flex; align-items: center; height: 24px; padding: 0 9px; border-radius: 999px; background: var(--sun); font-size: 12px; font-weight: 800; white-space: nowrap'
CHEV = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#17142b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"%s><path d="M6 9l6 6 6-6"/></svg>'
GRID = 'display: grid; grid-template-columns: 18px 150px 112px minmax(0, 1fr) 124px 20px; align-items: center; gap: 16px; padding: 0 20px'
BTN = '<span class="t-btn t-btn-paper" style="height: 36px; padding: 0 14px; font-size: 13px">%s</span>'
SENT = '''<div style="padding: 12px 14px; border-radius: 12px; background: var(--paper); border-left: 4px solid var(--lime)"><div style="font-size: 12px; color: var(--muted); margin-bottom: 4px">Replied by ADM, Dec 11, 5:02 PM. Answers go to you@gmail.com</div><p style="margin: 0; font-size: 14px; line-height: 1.55">Not yet, but it is coming. For now we can change it for you: tell us the new initials.</p></div>
            '''
BOX = '<input type="checkbox" aria-label="Select"%s style="width: 18px; height: 18px; margin: 0; accent-color: #17142b">'
PICKED = (1, 2)
ELL = 'overflow: hidden; text-overflow: ellipsis; white-space: nowrap'
REPLY = '''
            <div style="display: flex; flex-direction: column; gap: 12px; margin-top: 4px; padding: 16px 18px; border-radius: 12px; background: var(--paper)">
              <label class="t-field" style="width: 340px">Answers go to<input class="t-input" type="email" value="you@gmail.com" style="font-weight: 400"></label>
              <label class="t-field">Your reply to hjk@example.com<textarea class="t-input" rows="4" style="height: auto; min-height: 110px; padding: 12px 14px; line-height: 1.5; font-weight: 400">Thanks for telling us. The sound now stops when you leave the page. Try it again and let us know.</textarea><span style="font-size: 12px; font-weight: 400; color: var(--muted)">Their message is quoted under your reply.</span></label>
              <div style="display: flex; align-items: center; gap: 16px"><span class="t-btn t-btn-ink" style="height: 40px; padding: 0 16px; font-size: 14px">Send reply</span><span style="font-size: 13px; font-weight: 600">Cancel</span></div>
            </div>'''

def row(k, t, e, m, w, sub, msg, pg):
    open_ = k in (0, 3)
    replied = k == 3
    head = ('''          <div role="button" aria-expanded="%s" style="%s; height: 56px; %s">
            %s
            <span style="%s; font-size: 13px">%s</span>
            <span style="white-space: nowrap">%s<span style="%s">%s</span></span>
            <span style="%s"><b style="font-size: 14px">%s</b><span style="color: var(--muted)">&nbsp;&nbsp;%s</span></span>
            <span style="font-size: 13px; color: var(--muted); text-align: right">%s</span>
            %s
          </div>''' % ('true' if open_ else 'false', GRID, 'border-top: 1px solid var(--line)' + ('; background: var(--page)' if open_ else ('; background: #fff8dc' if k in PICKED else '')),
                     BOX % (' checked' if k in PICKED else ''), ELL, e, '', CHIP, t, ELL, sub, msg, w, CHEV % (' style="transform: rotate(180deg)"' if open_ else '')))
    if not open_:
        return head + '\n'
    body = '''
          <div style="padding: 4px 20px 20px 54px; background: var(--page); display: flex; flex-direction: column; gap: 12px">
            <div style="font-size: 13px; color: var(--muted)"><b style="color: var(--ink)">%s</b>&nbsp;&nbsp;%s&nbsp;&nbsp;Sent after visiting %s</div>
            <p style="margin: 0; white-space: pre-wrap; font-size: 14px; line-height: 1.55">%s</p>
            %s<div style="display: flex; align-items: center; gap: 14px"><span style="font-size: 13px; font-weight: 600; text-decoration: underline; text-underline-offset: 3px">Open in mail app</span>%s</div>%s
          </div>''' % (e, m, pg, msg, SENT if replied else '', ''.join(BTN % x for x in (['Mark done', 'On hold', 'Delete', 'Reply again'] if replied else ['Mark done', 'On hold', 'Delete'])), '' if replied else REPLY)
    return head + body + '\n'

rows = ''.join(row(k, *x) for k, x in enumerate(MSGS))
MAIN = '''    <main style="flex-grow: 1; min-width: 0; box-sizing: border-box; padding: 36px 40px 56px">
      <div style="max-width: 1080px; display: flex; flex-direction: column; gap: 20px">
        <div>
          <h1 class="t-display" style="margin: 0; font-size: 30px; line-height: 1.05">Messages</h1>
          <p style="margin: 6px 0 0; font-size: 14px; color: var(--muted)">Sent from the Contact page. Open a row to read and reply; a reply moves the message to Done. Tick rows to act on several at once. Deleted messages wait in Trash for 30 days.</p>
        </div>
        <div style="border-bottom: 2px solid var(--ink)">
          <div class="t-tabs" role="tablist" aria-label="Show messages"><button type="button" role="tab" class="t-tab" aria-selected="true">New<span class="t-tabn">8</span></button><button type="button" role="tab" class="t-tab" aria-selected="false">Done<span class="t-tabn">12</span></button><button type="button" role="tab" class="t-tab" aria-selected="false">On hold<span class="t-tabn">2</span></button><button type="button" role="tab" class="t-tab" aria-selected="false">Trash<span class="t-tabn">1</span></button></div>
        </div>
        <div style="display: flex; align-items: center; gap: 10px; height: 48px; padding: 0 8px 0 20px; border-radius: 12px; background: var(--ink); color: var(--paper)">
          <b style="font-size: 14px; flex-grow: 1">2 selected</b>
          <span class="t-btn t-btn-paper" style="height: 34px; padding: 0 14px; font-size: 13px; box-shadow: none">Mark done</span>
          <span class="t-btn t-btn-paper" style="height: 34px; padding: 0 14px; font-size: 13px; box-shadow: none">On hold</span>
          <span class="t-btn" style="height: 34px; padding: 0 14px; font-size: 13px; box-shadow: none; background: #e5484d; border-color: #e5484d; color: #fff">Delete</span>
          <span style="padding: 0 10px; font-size: 13px; font-weight: 600; color: #d8d4ea">Clear</span>
        </div>
        <div style="border: 2px solid var(--ink); border-radius: 16px; background: var(--paper); overflow: hidden">
          <div style="''' + GRID + '''; height: 40px; font-size: 12px; font-weight: 700; color: var(--muted)">''' + BOX % '' + '''<span>From</span><span>Topic</span><span>Subject</span><span style="text-align: right">Received</span><span></span></div>
''' + rows + '''        </div>
      </div>
    </main>
'''
t = rd('AdminTraffic.dc.html')
t = re.sub(r'\n\s*<a href="AdminMessages\.dc\.html"[^>]*>Messages</a>', '', t)  # added by an earlier run
i = t.index('    <main style="flex-grow: 1;'); j = t.index('    </main>') + len('    </main>\n')
m = t[:i] + MAIN + t[j:]
m = m.replace('<a href="AdminTraffic.dc.html" aria-current="page">Traffic</a>', '<a href="AdminTraffic.dc.html">Traffic</a>\n      <a href="AdminMessages.dc.html" aria-current="page">Messages</a>')
m = re.sub(r'"height":\d+\}', '"height":1560}', m, count=1)
m = m.replace('<title>Traffic', '<title>Messages')
# the tab styles live with the boards that have tabs; the Traffic board has none
TABCSS = ''.join(re.findall(r'\.t-tabs\{[^}]*\}|\.t-tab(?::hover|\[aria-selected="true"\])?\{[^}]*\}|\.t-tabn\{[^}]*\}', rd('AdminMembers.dc.html'))[:5])
if '.t-tab{' not in m:
    k = m.index('</style>')
    m = m[:k] + TABCSS + '\n' + m[k:]
wr('AdminMessages.dc.html', m)

for f in glob.glob(os.path.join(P, '*.dc.html')):
    n = os.path.basename(f); s = rd(n); s0 = s
    s = s.replace('<a href="#contact">Contact</a>', '<a href="Contact.dc.html"%s>Contact</a>' % (' aria-current="page"' if n == 'Contact.dc.html' else ''))
    if n.startswith('Admin') and n != 'AdminMessages.dc.html' and 'AdminMessages.dc.html' not in s:
        s = re.sub(r'(<a href="AdminTraffic\.dc\.html"( aria-current="page")?>Traffic</a>)', r'\1\n      <a href="AdminMessages.dc.html">Messages</a>', s, count=1)
    if s != s0: wr(n, s)
print('ok')
