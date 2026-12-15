// Browser check of sign-up, account and log-in against a local server.  node tests/browser.mjs
import { spawn, execSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const PORT = 8798, BASE = `http://localhost:${PORT}`;
let passed = 0, failed = 0;
const check = (name, ok, detail) => { ok ? passed++ : failed++; console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}${ok || detail === undefined ? '' : ' -> ' + JSON.stringify(detail)}`); };

rmSync('.wrangler/state', { recursive: true, force: true });
execSync('npx wrangler d1 migrations apply tagthetop --local', { stdio: 'ignore' });
const server = spawn('npx', ['wrangler', 'dev', '--port', String(PORT), '--local', '--infer-origin-from-routes=false'], { stdio: 'ignore', detached: true });
try {
  for (let i = 0; i < 120; i++) { await new Promise((r) => setTimeout(r, 500)); if (await fetch(BASE + '/api/health').then((r) => r.ok, () => false)) break; }
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route('https://accounts.google.com/**', (r) => r.abort());
  // fonts come from our own server: no request to Google Fonts or jsDelivr on any page or game
  const fontHosts = [];
  page.on('request', (r) => { if (/fonts\.googleapis|fonts\.gstatic|jsdelivr/.test(r.url())) fontHosts.push(r.url()); });
  await page.goto(BASE + '/');
  await page.waitForTimeout(500);
  const ownFonts = await page.evaluate(async () => {
    const got = await Promise.all([document.fonts.load("100px 'Bagel Fat One'", 'ABC 1위'), document.fonts.load("800 40px 'Pretendard Variable'", 'Hello 안녕')]);
    const css = await fetch('/fonts/fonts.css').then((r) => r.ok && r.headers.get('access-control-allow-origin'));
    return { bagel: got[0].length, pretendard: got[1].length, cors: css };
  });
  check('the site fonts load from tagthetop.com itself, Korean pieces too, open to the sandboxed games', ownFonts.bagel >= 2 && ownFonts.pretendard >= 2 && ownFonts.cors === '*', ownFonts);
  check('guest sees Log in and Sign up', await page.locator('.t-guest').first().isVisible() && !(await page.locator('.t-user').first().isVisible()));

  await page.locator('[data-auth-open="signup"]').first().click();
  await page.locator('.t-auth [data-auth-provider="Apple"]').click();
  check('Apple button is shown and says it is not open yet', /Apple sign-up is not open yet/.test(await page.locator('.t-auth [data-auth-email] .t-err').textContent()));
  await page.fill('.t-auth [data-step="method"] input[name="email"]', 'kim@example.test');
  await page.locator('.t-auth [data-auth-provider-email]').click();
  await page.locator('.t-auth [data-step="code"]').waitFor({ state: 'visible' });
  const note = await page.locator('.t-auth [data-auth-resend-note]').textContent();
  const code = (note.match(/\d{6}/) || [])[0];
  check('code step shows the development code', !!code, note);
  await page.fill('.t-auth [data-step="code"] input[name="code"]', code === '000000' ? '111111' : '000000');
  await page.locator('.t-auth [data-step="code"] button[type="submit"]').click();
  await page.waitForTimeout(400);
  check('wrong code message from the server', /4 tries left/.test(await page.locator('.t-auth [data-step="code"] .t-err').textContent()));
  await page.fill('.t-auth [data-step="code"] input[name="code"]', code);
  await page.locator('.t-auth [data-step="code"] button[type="submit"]').click();
  await page.locator('.t-auth [data-step="profile"]').waitFor({ state: 'visible' });
  await page.fill('.t-auth [data-step="profile"] input[name="initials"]', 'kim');
  await page.locator('.t-auth [data-step="profile"] input[name="terms"]').check();
  await page.locator('.t-auth [data-step="profile"] button[type="submit"]').click();
  await page.locator('.t-auth [data-step="done"]').waitFor({ state: 'visible' });
  check('welcome step shows the initials', (await page.locator('.t-auth [data-auth-ini]').textContent()) === 'KIM');
  await page.locator('.t-auth [data-auth-finish]').click();
  check('header shows the member', (await page.locator('[data-user-ini]').first().textContent()) === 'KIM' && await page.locator('.t-user').first().isVisible());

  await page.goto(BASE + '/account.html');
  await page.waitForTimeout(600);
  check('account page loads the member from the server', (await page.inputValue('#acct-initials')) === 'KIM' && /kim@example\.test/.test(await page.locator('[data-acct-method]').first().textContent()));
  await page.fill('#acct-initials', 'k2m');
  await page.locator('[data-acct-pref="newGames"]').check();
  await page.locator('[data-acct-save]').click();
  await page.waitForFunction(() => document.querySelector('[data-acct-status]').textContent === 'Saved', null, { timeout: 5000 }).catch(() => {});
  check('account saved', (await page.locator('[data-acct-status]').textContent()) === 'Saved');
  await page.reload();
  await page.waitForTimeout(600);
  const me = await page.evaluate(() => fetch('/api/me').then((r) => r.json()));
  check('saved values come back after reload', (await page.inputValue('#acct-initials')) === 'K2M' && me.member.newGames === true, me);
  // Avatar: the tile shows the initials until one is picked; Change avatar opens the picker, Save keeps it.
  check('no avatar yet: the tile shows the initials', (await page.locator('[data-acct-avatar] [data-acct-photo]').textContent()) === 'K2M' && !(await page.locator('[data-acct-avatar] [data-acct-photo]').evaluate((el) => el.style.backgroundImage)));
  check('no photo upload any more', (await page.locator('input[type="file"]').count()) === 0);
  await page.locator('[data-avatar-open]').click();
  const pick = page.locator('.t-auth[data-avatar-pick]');
  check('picker opens with the initials tile chosen and 19 tiles', await pick.isVisible() && (await pick.locator('[data-av]').count()) === 19 && (await pick.locator('[aria-checked="true"]').getAttribute('data-av')) === '');
  const pickRow = await pick.locator('[data-av]').evaluateAll((els) => els.slice(0, 8).map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width)]; }));
  check('PC picker: 7 tiles of 64px a row, 8px apart', pickRow[6][1] === pickRow[0][1] && pickRow[7][1] > pickRow[0][1] && pickRow[0][2] === 64 && pickRow[1][0] - pickRow[0][0] === 72, pickRow);
  const avNames = await pick.locator('[data-av]').evaluateAll((els) => els.slice(0, 4).map((b) => { const n = b.querySelector('.t-av-name'); return n && n.getBoundingClientRect().top > b.querySelector('img,.t-av-ini').getBoundingClientRect().bottom ? n.textContent : '?'; }));
  check('each tile has its name under it, Bravo and Brava right after the initials', avNames.join() === 'Initials,Bravo,Brava,Blob', avNames);
  check('Shop avatars goes to the Gift Shop', (await pick.locator('.t-av-shop').getAttribute('href')) === 'gift-shop.html#avatars');
  const rows = async () => pick.evaluate((box) => {
    const v = box.querySelector('[data-av-view]').getBoundingClientRect(), seen = [...box.querySelectorAll('[data-av]')].filter((b) => { const r = b.getBoundingClientRect(); return r.top >= v.top - 1 && r.bottom <= v.bottom + 1; });
    const up = box.querySelector('[data-av-up]'), down = box.querySelector('[data-av-down]');
    return { seen: seen.length, first: seen[0] && seen[0].getAttribute('data-av'), up: up.disabled, down: down.disabled, above: up.getBoundingClientRect().bottom <= v.top + 9, below: down.getBoundingClientRect().top >= v.bottom - 1 };
  });
  const r0 = await rows();
  check('PC picker shows two rows, an arrow above (greyed at the top) and one below', r0.seen === 14 && r0.first === '' && r0.up && !r0.down && r0.above && r0.below, r0);
  await pick.locator('[data-av-down]').click(); await page.waitForTimeout(700);
  const r1 = await rows();
  check('the down arrow moves one row and greys out at the bottom', r1.seen === 12 && r1.first === 'zip' && !r1.up && r1.down, r1);
  const foot = await pick.evaluate((box) => { const s = box.querySelector('.t-av-shop').getBoundingClientRect(), v = box.querySelector('[data-avatar-save]').getBoundingClientRect(); return { side: Math.round(s.top) === Math.round(v.top) && Math.round(s.width) === Math.round(v.width), cancel: box.querySelectorAll('.t-av-foot [data-avatar-close]').length }; });
  check('PC footer like the phone: Shop avatars and Save side by side, no Cancel', foot.side && foot.cancel === 0, foot);
  await pick.locator('[data-av="owl"]').click();
  check('only the check marks the choice', (await pick.locator('[aria-checked="true"]').getAttribute('data-av')) === 'owl');
  check('the chosen avatar gets a pink backdrop', (await pick.locator('[data-av="owl"] img').evaluate((el) => getComputedStyle(el).backgroundColor)) === 'rgb(255, 194, 220)');
  await pick.locator('.t-x[data-avatar-close]').click();
  check('closing keeps the old choice', (await page.evaluate(() => fetch('/api/me').then((r) => r.json()))).member.avatar === null);
  await page.locator('[data-avatar-open]').click();
  await pick.locator('[data-av="owl"]').click();
  await pick.locator('[data-avatar-save]').click();
  await page.waitForFunction(() => document.querySelector('.t-auth[data-avatar-pick]').hidden, null, { timeout: 5000 }).catch(() => {});
  check('Save keeps the avatar and closes the picker', (await page.evaluate(() => fetch('/api/me').then((r) => r.json()))).member.avatar === 'owl' && await pick.isHidden());
  const menuFace = await page.evaluate(() => { const s = document.querySelector('summary.t-avatar'), f = s.querySelector('.t-face-sm'); const a = s.getBoundingClientRect(), b = f.getBoundingClientRect(); return { size: Math.round(b.width), out: b.top < a.top && b.bottom > a.bottom && b.left < a.left, line: getComputedStyle(s).borderTopWidth }; });
  check('menu button: a 70px avatar covers its border at the top, bottom and left; the line is 3px', menuFace.size === 70 && menuFace.out && menuFace.line === '3px', menuFace);
  const headH = await page.evaluate(() => Math.round(document.querySelector('header').getBoundingClientRect().height));
  check('the big menu avatar does not make the top bar taller (57px, as without it)', headH === 57, headH);
  check('the avatar fills the account tile and the header', /avatars\/owl\.svg/.test(await page.locator('[data-acct-avatar] [data-acct-photo]').evaluate((el) => el.style.backgroundImage)) && await page.locator('summary .t-face-sm').first().isVisible());
  check('the avatar picture is served', (await page.evaluate(() => fetch('/avatars/owl.svg').then((r) => r.status))) === 200);
  // On a phone the picker is a bottom sheet: 6 tiles of 52px a row, Shop avatars and Save side by side, no Cancel.
  const pcSize = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + '/account.html?m=1');
  await page.waitForTimeout(600);
  await page.locator('[data-avatar-open]').click();
  const mPick = await page.evaluate(() => {
    const box = document.querySelector('[data-avatar-pick] .t-auth-box').getBoundingClientRect(), grid = document.querySelector('[data-avatar-pick] .t-av-grid');
    const tiles = [...grid.querySelectorAll('[data-av]')].slice(0, 7).map((b) => Math.round(b.getBoundingClientRect().top));
    const shop = document.querySelector('[data-avatar-pick] .t-av-shop').getBoundingClientRect(), save = document.querySelector('[data-avatar-pick] [data-avatar-save]').getBoundingClientRect();
    return { w: Math.round(box.width), bottom: Math.round(box.bottom), perRow: tiles.filter((t) => t === tiles[0]).length, tile: Math.round(grid.querySelector('[data-av]').getBoundingClientRect().width),
      side: Math.round(shop.top) === Math.round(save.top) && Math.round(shop.width) === Math.round(save.width), cancel: document.querySelectorAll('[data-avatar-pick] .t-av-foot [data-avatar-close]').length, rows: [...grid.querySelectorAll('[data-av]')].filter((b) => { const r = b.getBoundingClientRect(), v = document.querySelector('[data-avatar-pick] [data-av-view]').getBoundingClientRect(); return r.top >= v.top - 1 && r.bottom <= v.bottom + 1; }).length, chosen: document.querySelector('[data-avatar-pick] [aria-checked="true"]').getAttribute('data-av') };
  });
  check('phone picker is a bottom sheet: 6 tiles of 52px a row, two rows at a time (opened on the chosen owl), shop and save side by side, no Cancel', mPick.w === 390 && mPick.bottom === 844 && mPick.perRow === 6 && mPick.tile === 52 && mPick.rows === 7 && mPick.side && mPick.cancel === 0 && mPick.chosen === 'owl', mPick);
  await page.keyboard.press('Escape');
  await page.goto(BASE + '/account.html?m=0');
  await page.setViewportSize(pcSize);
  await page.waitForTimeout(400);

  await page.locator('details.t-menu summary').first().click();
  await page.locator('[data-auth-logout]').first().click();
  await page.waitForTimeout(400);
  check('logged out', (await page.evaluate(() => fetch('/api/me').then((r) => r.json()))).member === null && await page.locator('.t-guest').first().isVisible());

  await page.goto(BASE + '/');
  await page.locator('[data-auth-open="login"]').first().click();
  check('log in has no Sign up link under it', !(await page.locator('.t-auth [data-auth-switch]').isVisible()));
  check('log in points at the method used last', await page.locator('.t-auth [data-auth-provider-email] [data-auth-last]').isVisible() && (await page.inputValue('.t-auth [data-step="method"] input[name="email"]')) === 'kim@example.test');
  await page.locator('.t-auth [data-auth-provider-email]').click();
  await page.locator('.t-auth [data-step="code"]').waitFor({ state: 'visible' });
  const code2 = ((await page.locator('.t-auth [data-auth-resend-note]').textContent()).match(/\d{6}/) || [])[0];
  await page.fill('.t-auth [data-step="code"] input[name="code"]', code2);
  await page.locator('.t-auth [data-step="code"] button[type="submit"]').click();
  await page.locator('.t-auth [data-step="done"]').waitFor({ state: 'visible' });
  check('logging in finds the same account', (await page.locator('.t-auth [data-auth-hello]').textContent()) === 'Welcome back' && (await page.locator('.t-auth [data-auth-ini]').textContent()) === 'K2M');
  await page.locator('.t-auth [data-auth-finish]').click();

  await page.locator('details.t-menu summary').first().click();
  await page.locator('[data-auth-logout]').first().click();
  await page.locator('[data-auth-open="login"]').first().click();
  await page.locator('.t-auth [data-auth-find]').click();
  await page.fill('.t-auth [data-step="find"] input[name="email"]', 'kim@example.test');
  await page.locator('.t-auth [data-step="find"] button[type="submit"]').click();
  await page.locator('.t-auth [data-step="sent"]').waitFor({ state: 'visible' });
  check('find account answers without the prototype note', !(await page.locator('.t-auth [data-auth-find-sim]').isVisible()));

  // ---- games ----
  await page.goto(BASE + '/');
  await page.waitForTimeout(800);
  const link = page.locator('a[href^="game.html?g=skyhop"]').first();
  check('home links point at each game', (await page.locator('a[href^="game.html?g="]').count()) >= 6 && (await link.count()) === 1);
  await link.click();
  await page.waitForFunction(() => document.title.startsWith('Skyhop'), null, { timeout: 5000 }).catch(() => {});
  check('game page shows the chosen game', (await page.title()) === 'Skyhop on TagTheTop' && (await page.locator('h1').first().textContent()) === '#1 in Skyhop' && /Skyhop ranking/.test(await page.locator('section h2').first().textContent()));
  await page.waitForTimeout(500);
  check('empty board says so', /The throne is empty/.test(await page.locator('section[aria-label$="Hall of Fame"]').textContent()) && !/KJW|PHT/.test(await page.locator('section[aria-label$="Hall of Fame"]').textContent()));
  // a signed-in player finishes a run and registers it
  const signIn = async (email, ini) => {
    await page.locator('[data-auth-open="login"]').first().click();
    await page.fill('.t-auth [data-step="method"] input[name="email"]', email);
    await page.locator('.t-auth [data-auth-provider-email]').click();
    await page.locator('.t-auth [data-step="code"]').waitFor({ state: 'visible' });
    const c = ((await page.locator('.t-auth [data-auth-resend-note]').textContent()).match(/\d{6}/) || [])[0];
    await page.fill('.t-auth [data-step="code"] input[name="code"]', c);
    await page.locator('.t-auth [data-step="code"] button[type="submit"]').click();
    await page.waitForTimeout(500);
    if (await page.locator('.t-auth [data-step="profile"]').isVisible()) {
      await page.fill('.t-auth [data-step="profile"] input[name="initials"]', ini);
      await page.locator('.t-auth [data-step="profile"] input[name="terms"]').check();
      await page.locator('.t-auth [data-step="profile"] button[type="submit"]').click();
    }
    await page.locator('.t-auth [data-step="done"]').waitFor({ state: 'visible' });
    await page.locator('.t-auth [data-auth-finish]').click();
  };
  await signIn('kim@example.test', 'KIM');
  // the game in the frame says a round started (any game can, through the SDK)
  await page.waitForSelector('iframe[data-game-frame][data-ready]', { timeout: 15000 }).catch(() => {});
  await page.frames().find((f) => /\/games\/arcade\/games\/skyhop/.test(f.url())).evaluate(() => window.TagTheTop.start());
  await page.waitForTimeout(3200); // the server wants a few seconds of play
  await page.evaluate(() => window.tagTheTop.gameOver(4200));
  check('popup compares with this game, not the sample', /First record in this game/.test(await page.locator('form[data-popup]').textContent()));
  await page.fill('form[data-popup] input[maxlength="20"]', 'catch me');
  await page.locator('form[data-popup] [data-register]').click();
  await page.waitForFunction(() => /^Registered/.test(document.querySelector('form[data-popup] .t-err').textContent), null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(700);
  const heroText = await page.locator('section[aria-label$="Hall of Fame"]').textContent();
  check('registered score takes the throne on the page', /K2M/.test(heroText) && /4,200/.test(heroText) && /catch me/.test(heroText) && /#1\s*K2M\s*4,200\s*catch me/.test(heroText), heroText.replace(/\s+/g, ' ').slice(0, 300));
  const regState = () => page.evaluate(() => { const f = document.querySelector('form[data-popup]'), b = f.querySelector('[data-register]'); return { label: b.textContent, off: b.disabled, note: f.querySelector('.t-err').textContent }; });
  const afterReg = await regState();
  check('after Register the button keeps its name, turns off and the line under it says the message can be fixed', afterReg.label === 'Register' && afterReg.off && /^Registered\. .*fix your message until you close this window/.test(afterReg.note), afterReg);
  await page.fill('form[data-popup] input[maxlength="20"]', 'catch me if u can');
  const edited = await regState();
  await page.fill('form[data-popup] input[maxlength="20"]', 'catch me');
  const reverted = await regState();
  check('changing the message turns Register back on; changing it back turns it off', !edited.off && edited.label === 'Register' && reverted.off, { edited, reverted });
  await page.fill('form[data-popup] input[maxlength="20"]', 'catch me if u can');
  await page.locator('form[data-popup] [data-register]').click();
  await page.waitForFunction(() => /^Message updated/.test(document.querySelector('form[data-popup] .t-err').textContent), null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(700);
  const fixed = await regState();
  const heroFixed = (await page.locator('section[aria-label$="Hall of Fame"]').textContent()).replace(/\s+/g, ' ');
  const myRecs = await page.evaluate(() => fetch('/api/me/records').then((r) => r.json()).catch(() => null));
  check('pressing Register again only fixes the message: same record, new words on the board', fixed.label === 'Register' && fixed.off && /^Message updated/.test(fixed.note) && /#1 ?K2M ?4,200 ?catch me if u can/.test(heroFixed), { fixed, hero: heroFixed.slice(0, 200), myRecs: myRecs && (myRecs.records || []).length });
  await page.locator('form[data-popup] button[aria-label="Close"]').click();
  await page.goto(BASE + '/game.html?g=moon-lander');
  await page.waitForFunction(() => document.title.startsWith('Moon Lander'), null, { timeout: 5000 }).catch(() => {});
  check('another game has its own board', (await page.locator('h1').first().textContent()) === '#1 in Moon Lander' && /The throne is empty/.test(await page.locator('section[aria-label$="Hall of Fame"]').textContent()));
  await page.goto(BASE + '/game.html?g=moon-lander#game-over=99');
  await page.waitForTimeout(800);
  check('score preview by address is for admins only', !(await page.locator('form[data-popup]').isVisible()));
  check('draft game has no page', await page.goto(BASE + '/game.html?g=no-such-game').then(() => page.waitForURL(/index\.html|\/$/, { timeout: 4000 }).then(() => true, () => false)));
  // ---- board size and account deletion ----
  await page.goto(BASE + '/game.html?g=moon-lander');
  await page.waitForFunction(() => document.title.startsWith('Moon Lander'), null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(500);
  const boardH = await page.evaluate(() => [...document.querySelectorAll('section h2')].find((h) => /ranking$/.test(h.textContent)).parentElement.parentElement.offsetHeight);
  check('empty board keeps its full height', boardH >= 300, boardH);
  await page.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/game-empty.png', clip: { x: 0, y: 0, width: 1280, height: 460 } });
  await page.goto(BASE + '/account.html');
  await page.waitForTimeout(600);
  check('delete dialog is closed until asked for', !(await page.locator('[data-leave]').isVisible()));
  await page.locator('[data-acct-leave-open]').click();
  await page.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/leave.png' });
  check('delete dialog opens with the initials', await page.locator('[data-leave]').isVisible() && (await page.locator('[data-leave-ini]').textContent()) === 'K2M');
  await page.locator('[data-leave-form] button[type="submit"]').click();
  check('nothing is deleted without the tick', /Tick the box/.test(await page.locator('[data-leave-form] .t-err').textContent()) && (await page.evaluate(() => fetch('/api/me').then((r) => r.json()))).member !== null);
  await page.locator('[data-leave] [data-leave-close]').last().click();
  check('Keep your account closes the dialog', !(await page.locator('[data-leave]').isVisible()));
  await page.locator('[data-acct-leave-open]').click();
  await page.locator('[data-leave-form] input[name="sure"]').check();
  await page.locator('[data-leave-form] button[type="submit"]').click();
  await page.waitForURL(/index\.html|\/$/, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(500);
  check('account deleted and signed out', (await page.evaluate(() => fetch('/api/me').then((r) => r.json()))).member === null && await page.locator('.t-guest').first().isVisible());
  const after = await page.evaluate(() => fetch('/api/games/skyhop/ranking').then((r) => r.json()));
  check('deleted member left the board', after.total === 0, after);
  // ---- admin address ----
  await page.goto(BASE + '/admin');
  await page.waitForURL(/#login$/, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(500);
  check('a guest opening /admin is sent to log in', /#login$/.test(page.url()) && !/admin/.test(page.url()) && await page.locator('.t-auth [data-step="method"]').isVisible(), page.url());
  await page.locator('.t-auth [data-step="method"] [data-auth-close]').click();
  await signIn('nobody@example.test', 'NOB');
  check('members get no Admin link', (await page.locator('[data-menu-admin]').count()) === 0);
  await page.goto(BASE + '/admin');
  await page.waitForURL(/#login$/, { timeout: 5000 }).catch(() => {});
  check('a member opening /admin is sent away', !/\/admin/.test(page.url()), page.url());
  await page.locator('details.t-menu summary').first().click();
  await page.locator('[data-auth-logout]').first().click();
  await page.waitForTimeout(300);
  await signIn('admin@example.test', 'ADM');
  await page.locator('details.t-menu summary').first().click();
  check('admins get an Admin link in the menu', await page.locator('[data-menu-admin]').first().isVisible());
  await page.locator('[data-menu-admin]').first().click();
  await page.waitForTimeout(800);
  check('the Admin link opens /admin for an admin', /\/admin$/.test(page.url()) && await page.locator('h1').first().isVisible(), page.url());
  // ---- home page settings: saved by an admin, seen by everyone ----
  await page.goto(BASE + '/admin-home');
  await page.waitForTimeout(800);
  const slide1 = page.locator('[data-slide]').first();
  await slide1.locator('[data-f="head"]').fill('Winter cup\nis open');
  const big = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 1920; c.height = 600; const x = c.getContext('2d'); x.fillStyle = '#123456'; x.fillRect(0, 0, 1920, 600); return c.toDataURL('image/png').split(',')[1]; });
  await slide1.locator('[data-sfile]').setInputFiles({ name: 'top.png', mimeType: 'image/png', buffer: Buffer.from(big, 'base64') });
  await page.waitForTimeout(600);
  await page.locator('[data-hsave]').click();
  await page.waitForFunction(() => /^Saved|^Not saved/.test(document.querySelector('[data-hstatus]').textContent), null, { timeout: 8000 }).catch(() => {});
  check('admin saves the home page settings', /^Saved/.test(await page.locator('[data-hstatus]').textContent()), await page.locator('[data-hstatus]').textContent());
  const served = await page.evaluate(() => fetch('/api/home').then((r) => r.json()));
  check('the top picture is stored on the server', /^\/api\/images\//.test(served.home.slides[0].img) && served.home.slides[0].head === 'Winter cup\nis open', served.home.slides[0]);
  const visitor = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const vpage = await visitor.newPage();
  await vpage.goto(BASE + '/');
  await vpage.waitForFunction(() => /Winter cup/.test(document.querySelector('.t-promo .t-slide h1').textContent), null, { timeout: 6000 }).catch(() => {});
  const vSlide = await vpage.evaluate(() => { const el = document.querySelector('.t-promo .t-slide'); return { head: el.querySelector('h1').textContent, bg: el.style.backgroundImage }; });
  check('a different visitor sees the new heading and picture', /Winter cup/.test(vSlide.head) && /api\/images/.test(vSlide.bg), vSlide);
  await vpage.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/home-top.png', clip: { x: 0, y: 0, width: 1280, height: 480 } });
  await page.reload();
  await page.waitForTimeout(900);
  check('the admin page shows the saved settings after a reload', (await page.locator('[data-slide]').first().locator('[data-f="head"]').inputValue()) === 'Winter cup\nis open');
  await page.locator('[data-hreset]').click();
  await page.waitForFunction(() => /defaults|Not changed/.test(document.querySelector('[data-hstatus]').textContent), null, { timeout: 6000 }).catch(() => {});
  await vpage.goto(BASE + '/');
  await vpage.waitForFunction(() => !/Winter cup/.test(document.querySelector('.t-promo .t-slide h1').textContent), null, { timeout: 6000 }).catch(() => {});
  check('back to defaults reaches visitors too', !/Winter cup/.test(await vpage.locator('.t-promo .t-slide h1').first().textContent()));
  // ---- number of slides: 3 at first, 1 to 6, each with its own Delete ----
  await page.goto(BASE + '/admin-home');
  await page.waitForTimeout(800);
  const sCount = () => page.locator('[data-slist] [data-slide]').count();
  check('the admin page starts with 3 slides in one card', (await sCount()) === 3 && (await page.locator('[data-scount]').textContent()) === '3' && (await page.locator('[data-slist] [data-f="from"], [data-slist] [data-f="on"]').count()) === 0 && (await page.locator('[data-slist] [data-sdel]').count()) === 3);
  await page.locator('[data-splus]').click();
  const saveBox = await page.locator('[data-hsave]').boundingBox();
  check('a new slide comes filled in, and Save stays on screen with a not-saved note', (await page.locator('[data-slist] [data-slide]').nth(3).locator('[data-f="head"]').inputValue()) !== '' && saveBox && saveBox.y < 900 && /Not saved yet/.test(await page.locator('[data-hstatus]').textContent()), saveBox);
  await page.locator('[data-hsave]').click();
  await page.waitForFunction(() => /^Saved|^Not saved\./.test(document.querySelector('[data-hstatus]').textContent), null, { timeout: 8000 }).catch(() => {});
  check('plus then Save works without typing anything', /^Saved/.test(await page.locator('[data-hstatus]').textContent()) && (await page.evaluate(() => fetch('/api/home').then((r) => r.json()))).home.slides.length === 4, await page.locator('[data-hstatus]').textContent());
  await page.reload();
  await page.waitForTimeout(900);
  check('the added slide is still there after coming back', (await sCount()) === 4);
  // A slide folds as a whole; only the first one is open when the page opens.
  const openSlide = async (n) => { const s = page.locator('[data-slist] [data-slide]').nth(n); if ((await s.getAttribute('data-open')) !== 'true') await s.locator('[data-stoggle]').click(); };
  check('only the first slide is open; the others show one line with the heading and where the words go', (await page.locator('[data-slist] [data-slide][data-open="true"]').count()) === 1
    && /PC: Middle · Phone: Left · Dark text/.test(await page.locator('[data-slist] [data-slide]').nth(1).locator('[data-sinfo]').textContent())
    && await page.locator('[data-slist] [data-slide]').nth(1).locator('[data-shead]').isVisible() && !(await page.locator('[data-slist] [data-slide]').nth(1).locator('[data-f="head"]').isVisible()));
  await openSlide(3);
  await page.locator('[data-slist] [data-slide]').nth(3).locator('[data-f="head"]').fill('Fourth one');
  await page.locator('[data-slist] [data-slide]').nth(1).locator('[data-sdel]').click();
  await page.locator('[data-splus]').click();
  await page.locator('[data-slist] [data-slide]').nth(3).locator('[data-f="head"]').fill('Fifth one');
  const names = await page.locator('[data-slist] [data-sname]').allTextContents();
  check('plus adds at the bottom, Delete removes that slide, and they are renumbered', (await sCount()) === 4 && names.join() === 'Slide 1,Slide 2,Slide 3,Slide 4' && (await page.locator('[data-scount]').textContent()) === '4' && (await page.locator('[data-slist] [data-slide]').nth(2).locator('[data-f="head"]').inputValue()) === 'Fourth one', names);
  await page.locator('[data-hsave]').click();
  await page.waitForFunction(() => /^Saved|^Not saved/.test(document.querySelector('[data-hstatus]').textContent), null, { timeout: 8000 }).catch(() => {});
  check('4 slides are saved', /^Saved/.test(await page.locator('[data-hstatus]').textContent()) && (await page.evaluate(() => fetch('/api/home').then((r) => r.json()))).home.slides.length === 4, await page.locator('[data-hstatus]').textContent());
  await vpage.goto(BASE + '/');
  await vpage.waitForFunction(() => document.querySelectorAll('.t-promo .t-slide').length === 4, null, { timeout: 6000 }).catch(() => {});
  let top4 = await vpage.evaluate(() => ({ slides: document.querySelectorAll('.t-promo .t-slide').length, dots: document.querySelectorAll('.t-promo .t-dots button').length, arrows: [...document.querySelectorAll('.t-promo .t-arrow')].filter((a) => a.offsetParent).length, heads: [...document.querySelectorAll('.t-promo .t-slide h1')].map((h) => h.textContent) }));
  check('the home page shows 4 slides with 4 dots and both arrows', top4.slides === 4 && top4.dots === 4 && top4.arrows === 2 && top4.heads[2] === 'Fourth one' && top4.heads[3] === 'Fifth one', top4);
  await vpage.locator('.t-promo .t-next').click();
  await vpage.locator('.t-promo .t-dots button').nth(3).click();
  const moved = await vpage.evaluate(() => ({ t: document.querySelector('.t-promo .t-track').style.transform, cur: [...document.querySelectorAll('.t-promo .t-dots button')].findIndex((d) => d.getAttribute('aria-current') === 'true') }));
  check('arrows and dots move between the slides', moved.t === 'translateX(-300%)' && moved.cur === 3, moved);
  await vpage.locator('.t-promo .t-next').click();
  check('next on the last slide goes back to the first', (await vpage.evaluate(() => document.querySelector('.t-promo .t-track').style.transform)) === 'translateX(0%)');
  await vpage.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/home-4.png', clip: { x: 0, y: 0, width: 1280, height: 480 } });
  for (let i = 0; i < 3; i++) await page.locator('[data-sminus]').click();
  check('minus stops at 1 slide and the last Delete is off', (await sCount()) === 1 && await page.locator('[data-sminus]').isDisabled() && await page.locator('[data-slist] [data-sdel]').first().isDisabled());
  await page.locator('[data-hsave]').click();
  await page.waitForFunction(() => /^Saved|^Not saved/.test(document.querySelector('[data-hstatus]').textContent), null, { timeout: 8000 }).catch(() => {});
  await vpage.goto(BASE + '/');
  await vpage.waitForFunction(() => document.querySelectorAll('.t-promo .t-slide').length === 1, null, { timeout: 6000 }).catch(() => {});
  const top1 = await vpage.evaluate(() => ({ slides: document.querySelectorAll('.t-promo .t-slide').length, dots: [...document.querySelectorAll('.t-promo .t-dots')].filter((a) => a.offsetParent).length, arrows: [...document.querySelectorAll('.t-promo .t-arrow')].filter((a) => a.offsetParent).length }));
  check('with 1 slide the home page has no dots and no arrows', top1.slides === 1 && top1.dots === 0 && top1.arrows === 0, top1);
  await vpage.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/home-1.png', clip: { x: 0, y: 0, width: 1280, height: 480 } });
  for (let i = 0; i < 6; i++) await page.locator('[data-splus]').click({ force: true }).catch(() => {});
  check('plus stops at 6 slides', (await sCount()) === 6 && await page.locator('[data-splus]').isDisabled());
  await page.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/admin-home.png', fullPage: false });
  await page.locator('[data-hreset]').click();
  await page.waitForFunction(() => /defaults|Not changed/.test(document.querySelector('[data-hstatus]').textContent), null, { timeout: 6000 }).catch(() => {});
  check('back to the defaults is 3 slides again', (await sCount()) === 3 && (await page.evaluate(() => fetch('/api/home').then((r) => r.json()))).home === null);
  await vpage.goto(BASE + '/');
  await vpage.waitForFunction(() => document.querySelectorAll('.t-promo .t-slide').length === 3, null, { timeout: 6000 }).catch(() => {});
  check('visitors are back to 3 slides and 3 dots', (await vpage.locator('.t-promo .t-slide').count()) === 3 && (await vpage.locator('.t-promo .t-dots button').count()) === 3);
  // ---- Pages: tabs per page, slide options with a preview, and what each page shows (2026-12-15) ----
  await page.goto(BASE + '/admin-home');
  await page.waitForTimeout(900);
  check('Pages has a tab for each page and the admin menu has Pages and Ads', (await page.locator('[data-ptab]').allTextContents()).join() === 'Home,Game page,Hall of Fame,Gift Shop,Record page'
    && await page.locator('.t-anav a[href="admin-home.html"]', { hasText: 'Pages' }).isVisible() && await page.locator('.t-anav a[href="admin-ads.html"]', { hasText: 'Ads' }).isVisible());
  const s1 = page.locator('[data-slist] [data-slide]').first();
  await s1.locator('[data-f="tagOn"]').uncheck();
  await s1.locator('label.t-pos', { hasText: 'Top' }).click();
  await s1.locator('label.t-pos', { hasText: 'Center' }).click();
  await s1.locator('.t-seg label', { hasText: 'Light' }).click();
  await s1.locator('[data-sprev]').click();
  const pv = await page.evaluate(() => { const d = document.querySelector('[data-spv]'); return { shown: !d.hidden, info: d.querySelector('[data-spv-info]').textContent, pcWords: d.querySelector('[data-spv-pc]').textContent, phone: !!d.querySelector('[data-spv-ph] .t-display') }; });
  check('Preview opens a popup with the slide on a PC and a phone, as set and before saving', pv.shown && /PC: Top · Phone: Center · Light text\. Not saved yet\./.test(pv.info) && !/Launch week/.test(pv.pcWords) && /Every throne/.test(pv.pcWords) && pv.phone, pv);
  await page.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/admin-preview.png' });
  await page.keyboard.press('Escape');
  check('Escape closes the preview', await page.locator('[data-spv]').isHidden());
  await page.locator('[data-p="live.on"]').uncheck();
  await page.locator('[data-p="strip.on"]').uncheck();
  await page.locator('[data-p="list.firstTab"]').selectOption('newest');
  await page.locator('[data-ptab="game"]').click();
  check('a tab shows only its own options', await page.locator('[data-p="game.rows"]').isVisible() && !(await page.locator('[data-p="live.rows"]').isVisible()) && /#game$/.test(page.url()));
  await page.locator('[data-p="game.rows"]').selectOption('20');
  await page.locator('[data-p="game.when"]').uncheck();
  await page.locator('[data-p="game.msgLen"]').fill('30');
  await page.locator('[data-p="game.controls"]').uncheck();
  await page.locator('[data-ptab="hof"]').click();
  await page.locator('.t-seg label', { hasText: 'Live records' }).click();
  await page.locator('[data-p="hof.countries"]').uncheck();
  await page.locator('[data-p="hof.games"]').uncheck();
  check('the Hall of Fame keeps at least one tab', await page.locator('[data-p="hof.countries"]').isChecked());
  await page.locator('[data-ptab="shop"]').click();
  await page.locator('[data-p="shop.packsSoon"]').uncheck();
  await page.locator('[data-p="shop.firstTab"]').selectOption('new');
  await page.locator('[data-p="shop.order"]').selectOption('avatar,skin,pack');
  await page.locator('[data-ptab="record"]').click();
  await page.locator('.t-seg label', { hasText: 'Play this game' }).click();
  await page.locator('[data-p="record.ranking"]').uncheck();
  await page.locator('[data-hsave]').click();
  await page.waitForFunction(() => /^Saved|^Not saved/.test(document.querySelector('[data-hstatus]').textContent), null, { timeout: 8000 }).catch(() => {});
  const pSaved = (await page.evaluate(() => fetch('/api/home').then((r) => r.json()))).home;
  check('Pages saves every tab at once', /^Saved/.test(await page.locator('[data-hstatus]').textContent()) && pSaved.slides[0].tagOn === false && pSaved.slides[0].pc === 'top' && pSaved.slides[0].phone === 'center' && pSaved.slides[0].ink === 'light'
    && pSaved.live.on === false && pSaved.strip.on === false && pSaved.list.firstTab === 'newest' && pSaved.game.rows === 20 && pSaved.game.when === false && pSaved.game.msgLen === 30 && pSaved.game.controls === false
    && pSaved.hof.top === 'live' && pSaved.hof.games === false && pSaved.hof.countries === true && pSaved.shop.packsSoon === false && pSaved.shop.firstTab === 'new' && pSaved.record.main === 'play' && pSaved.record.ranking === false, pSaved);
  await vpage.goto(BASE + '/');
  await vpage.waitForFunction(() => document.querySelector('.t-promo .t-slide').getAttribute('data-pc') === 'top', null, { timeout: 6000 }).catch(() => {});
  await vpage.waitForTimeout(800);
  const vHome = await vpage.evaluate(() => { const s = document.querySelector('.t-promo .t-slide'), tag = s.querySelector('span[style*="border-radius: 999px"]'), live = document.querySelector('.t-promo div[style*="pointer-events: auto"]');
    return { pc: s.getAttribute('data-pc'), ink: s.getAttribute('data-ink'), tag: tag && getComputedStyle(tag).display, h1: getComputedStyle(s.querySelector('h1')).color, live: live && getComputedStyle(live).display, tab: (document.querySelector('[data-sorts] [aria-selected="true"]') || {}).textContent }; });
  check('visitors see the slide words at the top in light text without the label, no Live records box, and the New tab first', vHome.pc === 'top' && vHome.ink === 'light' && vHome.tag === 'none' && vHome.h1 === 'rgb(255, 255, 255)' && vHome.live === 'none' && vHome.tab === 'New', vHome);
  await vpage.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/home-options.png', clip: { x: 0, y: 0, width: 1280, height: 480 } });
  await vpage.goto(BASE + '/game.html?g=skyhop');
  await vpage.waitForTimeout(1500);
  const vGame = await vpage.evaluate(() => { const box = [...document.querySelectorAll('h2')].find((h) => /ranking$/.test(h.textContent)).parentElement.parentElement; const inp = document.querySelector('form[data-popup] input[placeholder^="Say something"]');
    return { noWhen: box.classList.contains('t-nowhen'), max: inp && inp.getAttribute('maxlength'), hint: document.getElementById('hint-message').textContent, controls: document.querySelector('[data-game-controls-box]').hidden,
      similar: [...document.querySelectorAll('h2')].find((h) => h.textContent.trim() === 'Similar games').nextElementSibling.querySelectorAll('a.t-game').length, simHref: [...document.querySelectorAll('h2')].find((h) => h.textContent.trim() === 'Similar games').nextElementSibling.querySelector('a.t-game').getAttribute('href') }; });
  check('the game page follows its options: no When column, 30-character messages, no Controls, real similar games', vGame.noWhen && vGame.max === '30' && /Up to 30 characters/.test(vGame.hint) && vGame.controls && vGame.similar >= 1 && /^game\.html\?g=/.test(vGame.simHref) && !/g=skyhop$/.test(vGame.simHref), vGame);
  await vpage.goto(BASE + '/hall-of-fame');
  await vpage.waitForTimeout(1000);
  const vHof = await vpage.evaluate(() => { const top = document.querySelector('section[aria-label="Live records"] > div'); return { lead: top.children[0].hidden, live: top.children[1].hidden, tabs: document.querySelector('[data-views]').hidden, country: !document.querySelector('[data-view-box="country"]').hidden }; });
  check('the Hall of Fame shows only Live records on top and only the By country list', vHof.lead && !vHof.live && vHof.tabs && vHof.country, vHof);
  await vpage.goto(BASE + '/gift-shop');
  await vpage.waitForTimeout(1000);
  const vShop = await vpage.evaluate(() => ({ packs: document.getElementById('packs').hidden, tab: document.querySelector('[data-shop-sorts] [aria-selected="true"]').textContent, first: document.querySelector('[data-shop] [data-shop-kind]').getAttribute('data-shop-kind') }));
  check('the Gift Shop opens on New, lists avatars first and has no Packs section', vShop.packs && vShop.tab === 'New' && vShop.first === 'avatar', vShop);
  // ---- Ads: one network code, each place on a PC and a phone ----
  await page.goto(BASE + '/admin-ads');
  await page.waitForTimeout(900);
  check('Ads lists five places', (await page.locator('[data-banner]').count()) === 5);
  await page.locator('[data-p="ads.code"]').fill('<b id="adx">ad here</b>');
  await page.locator('[data-banner="hof"] [data-f="phone"]').uncheck();
  await page.locator('[data-banner="shop"] [data-f="type"]').selectOption('off');
  await page.locator('[data-hsave]').click();
  await page.waitForFunction(() => /^Saved|^Not saved/.test(document.querySelector('[data-hstatus]').textContent), null, { timeout: 8000 }).catch(() => {});
  const aSaved = (await page.evaluate(() => fetch('/api/home').then((r) => r.json()))).home;
  check('Ads saves its part and keeps the Pages settings', /^Saved/.test(await page.locator('[data-hstatus]').textContent()) && aSaved.ads.code === '<b id="adx">ad here</b>' && aSaved.banners.hof.phone === false && aSaved.banners.shop.type === 'off' && aSaved.game.rows === 20 && aSaved.slides[0].pc === 'top', aSaved);
  await vpage.goto(BASE + '/hall-of-fame');
  await vpage.waitForTimeout(900);
  const vAd = await vpage.evaluate(() => { const f = document.querySelector('[data-ad-slot] iframe.t-adframe'); return f ? { sandbox: f.getAttribute('sandbox'), doc: f.getAttribute('srcdoc') } : null; });
  check('a place set to Ad network shows the code in a sandboxed frame', !!vAd && vAd.sandbox === 'allow-scripts allow-popups allow-popups-to-escape-sandbox' && /ad here/.test(vAd.doc), vAd);
  await vpage.goto(BASE + '/gift-shop');
  check('a place set to Nothing shows no ad', await vpage.locator('[data-ad-slot]').isHidden());
  const phoneV = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pvp = await phoneV.newPage();
  await pvp.goto(BASE + '/hall-of-fame?m=1');
  await pvp.waitForTimeout(1200);
  check('a place switched off for phones shows no ad on a phone', await pvp.locator('[data-ad-slot]').isHidden());
  await phoneV.close();
  await page.locator('[data-hreset]').click();
  await page.waitForFunction(() => /defaults|Not changed/.test(document.querySelector('[data-hstatus]').textContent), null, { timeout: 6000 }).catch(() => {});
  await page.goto(BASE + '/admin-home');
  await page.waitForTimeout(900);
  await page.locator('[data-hreset]').click();
  await page.waitForFunction(() => /defaults|Not changed/.test(document.querySelector('[data-hstatus]').textContent), null, { timeout: 6000 }).catch(() => {});
  check('back to the defaults on both admin pages removes the saved settings', (await page.evaluate(() => fetch('/api/home').then((r) => r.json()))).home === null);
  // a visitor's page draws again once when the settings change; let that happen before going on
  await vpage.goto(BASE + '/'); await vpage.waitForTimeout(1500);
  // ---- gift shop as a guest ----
  await vpage.goto(BASE + '/gift-shop');
  await vpage.waitForFunction(() => document.querySelectorAll('[data-shop-kind="skin"] .g-item[data-item]').length === 6, null, { timeout: 6000 }).catch(() => {});
  const shopV = await vpage.evaluate(() => ({ skins: document.querySelectorAll('[data-shop-kind="skin"] .g-item[data-item]').length, stamps: document.querySelectorAll('[data-shop-kind="stamp"]').length + (/stamp/i.test(document.body.textContent) ? 1 : 0), avatars: [...document.querySelectorAll('[data-shop-kind="avatar"] .g-item[data-item] img.g-avatar')].map((i) => i.getAttribute('src')).join(), tabs: [...document.querySelectorAll('[data-shop-sort]')].map((c) => c.textContent).join(), packs: !!document.querySelector('#packs') && /Coming soon/.test(document.querySelector('#packs').textContent), text: document.querySelector('[data-shop]').textContent, nav: !!document.querySelector('.t-nav a[href="gift-shop.html"][aria-current="page"]'), buys: document.querySelectorAll('[data-shop] [data-buy]').length }));
  check('the Gift Shop lists 6 skins and 3 avatars from the server, without stamps, name plates or a Your items section', shopV.skins === 6 && shopV.stamps === 0 && shopV.avatars === '/avatars/champ.svg,/avatars/astro.svg,/avatars/ninja.svg' && shopV.tabs === 'Popular,New' && shopV.packs && !/Name plate|Your items/.test(shopV.text) && shopV.nav && shopV.buys === 8, { ...shopV, text: undefined });
  await vpage.locator('[data-shop-sort="new"]').click();
  check('the New tab is picked and both kinds stay on the page', (await vpage.locator('[data-shop-sort="new"]').getAttribute('aria-selected')) === 'true' && await vpage.locator('[data-shop-kind="skin"]').isVisible() && await vpage.locator('[data-shop-kind="avatar"]').isVisible());
  await vpage.locator('[data-shop-sort="popular"]').click();
  await vpage.locator('[data-buy="skin_neon"]').click();
  await vpage.waitForTimeout(400);
  check('a guest who presses Buy is asked to log in', await vpage.locator('.t-auth [data-step="login"], .t-auth [data-step="method"]').first().isVisible() && /Log in to buy/.test(await vpage.locator('.g-tip').textContent()));
  await vpage.goto(BASE + '/my-items');
  await vpage.waitForTimeout(700);
  check('Your items asks a guest to log in', await vpage.locator('[data-acct-out]').isVisible() && !(await vpage.locator('[data-myitems]').isVisible()));
  // ---- gift shop and My items as a member ----
  await page.goto(BASE + '/gift-shop');
  await page.waitForFunction(() => document.querySelectorAll('[data-shop-kind="skin"] .g-item[data-item]').length === 6, null, { timeout: 6000 }).catch(() => {});
  await page.locator('details.t-menu summary').first().click();
  check('the account menu has Your items', await page.locator('.t-menu-pop a[href="my-items.html"]').first().isVisible());
  const menuWords = await page.evaluate(() => [...document.querySelectorAll('.t-menu-pop a')].map((a) => a.textContent.trim()).join('|'));
  check('the menu says Your records and Your items, never My', /Your records/.test(menuWords) && /Your items/.test(menuWords) && !/\bMy\b/.test(menuWords), menuWords);
  await page.locator('details.t-menu summary').first().click();
  await page.locator('[data-buy="avatar_champ"]').click();
  await page.waitForSelector('.g-tip', { timeout: 5000 }).catch(() => {});
  const tip = await page.evaluate(() => { const t = document.querySelector('.g-tip'), b = document.querySelector('[data-buy="avatar_champ"]'); if (!t) return null; const a = t.getBoundingClientRect(), r = b.getBoundingClientRect(); return { text: t.textContent, under: a.top >= r.bottom && a.top - r.bottom < 16 && Math.abs(a.right - r.right) < 2, bars: document.querySelectorAll('[data-shop-status]').length }; });
  check('Buy answers in a bubble right under the pressed button that buying is not open yet', !!tip && /not open yet/.test(tip.text) && tip.under && tip.bars === 0, tip);
  await page.waitForTimeout(4300);
  check('the bubble goes away by itself', (await page.locator('.g-tip').count()) === 0);
  const hero = await page.evaluate(() => { const h = document.querySelector('[data-shop-hero]'); return { pack: !!document.querySelector('[data-shop-pack], [data-buy^="pack_"]'), avs: [...h.querySelectorAll('.g-hero-av img')].map((i) => i.getAttribute('src')).join(), price: h.querySelector('[data-hero-price]').textContent, link: h.querySelector('a.t-btn').getAttribute('href') }; });
  check('the top card shows the new avatars (no launch pack) and links down to them', !hero.pack && hero.avs === '/avatars/champ.svg,/avatars/astro.svg,/avatars/ninja.svg' && hero.price === '$0.99' && hero.link === '#avatars', hero);
  await page.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/shop.png', fullPage: true });
  await page.goto(BASE + '/my-items');
  await page.waitForFunction(() => document.querySelectorAll('[data-mi-grid="skin"] .g-item').length === 1, null, { timeout: 6000 }).catch(() => {});
  check('Your items has no avatar tile at the top', (await page.locator('section[data-acct-in] .t-face').count()) === 0);
  let mi = await page.evaluate(() => ({ skins: document.querySelectorAll('[data-mi-grid="skin"] .g-item').length, used: document.querySelector('[data-mi-grid="skin"] .g-used')?.textContent, now: document.querySelector('[data-mi-now]').textContent, noStamp: !document.querySelector('[data-mi-none="stamp"], [data-mi-grid="stamp"], [data-mi-nstamp]') && !/stamp/i.test(document.body.textContent), noBuys: !document.querySelector('[data-mi-nobuys]').hidden, card: document.querySelector('[data-mi-card] .g-card')?.getAttribute('data-skin'), n: document.querySelector('[data-mi-nskin]').textContent, cur: !!document.querySelector('.t-menu-pop a[href="my-items.html"][aria-current="page"]') }));
  check('Your items starts with the Classic skin in use and nothing bought', mi.skins === 1 && mi.used === 'In use' && mi.now === 'Classic template' && mi.noStamp && mi.noBuys && mi.card === 'classic' && mi.n === '1' && mi.cur, mi);
  const meId = (await page.evaluate(() => fetch('/api/me').then((r) => r.json()))).member.id;
  await page.evaluate(() => 0);
  execSync(`npx wrangler d1 execute tagthetop --local --command "INSERT INTO orders (id, member_id, item_id, price_cents, currency, status, created_at, paid_at) VALUES ('o1', '${meId}', 'skin_neon', 99, 'USD', 'paid', 1796774400, 1796774400); INSERT INTO member_items (member_id, item_id, source, order_id, acquired_at) VALUES ('${meId}', 'skin_neon', 'purchase', 'o1', 1796774400), ('${meId}', 'stamp_gg', 'grant', NULL, 1796774400);"`, { stdio: 'ignore' });
  await page.reload();
  await page.waitForFunction(() => document.querySelectorAll('[data-mi-grid="skin"] .g-item').length === 2, null, { timeout: 6000 }).catch(() => {});
  await page.locator('[data-mi-use="skin_neon"]').click();
  await page.waitForFunction(() => document.querySelector('[data-mi-card] .g-card')?.getAttribute('data-skin') === 'neon', null, { timeout: 6000 }).catch(() => {});
  mi = await page.evaluate(() => ({ now: document.querySelector('[data-mi-now]').textContent, card: document.querySelector('[data-mi-card] .g-card')?.getAttribute('data-skin'), stamp: document.querySelectorAll('[data-mi-use="stamp_gg"], .g-stamp').length, total: document.querySelector('[data-mi-total]').textContent, rows: document.querySelectorAll('[data-mi-buyrows] > div').length, n: document.querySelector('[data-mi-nskin]').textContent }));
  const meItems = await page.evaluate(() => fetch('/api/me/items').then((r) => r.json()));
  check('Use puts an owned skin on the card and it is saved; a granted old stamp is not shown', mi.card === 'neon' && mi.stamp === 0 && mi.now === 'Neon template' && mi.n === '2' && meItems.using.skin === 'skin_neon' && !meItems.items.some((i) => i.kind === 'stamp'), mi);
  check('a paid order shows under Purchases', mi.rows === 1 && mi.total === '1 purchase, $0.99 in total', mi);
  await page.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/my-items.png', fullPage: true });
  await page.goto(BASE + '/gift-shop');
  await page.waitForFunction(() => !!document.querySelector('[data-item="skin_neon"] .g-used'), null, { timeout: 6000 }).catch(() => {});
  check('the shop marks an owned item as Owned', (await page.locator('[data-item="skin_neon"] .g-used').count()) === 1 && (await page.locator('[data-buy="skin_neon"]').count()) === 0);
  await visitor.close();
  // ---- admin registers a game; visitors see it ----
  await page.route('https://games.example.test/**', (r) => r.fulfill({ status: 200, body: 'ok' }));
  await page.goto(BASE + '/admin');
  await page.waitForFunction(() => /^\d+ games/.test(document.querySelector('[data-gsummary]').textContent), null, { timeout: 6000 }).catch(() => {});
  check('admin list shows the games in the database', /^25 games/.test(await page.locator('[data-gsummary]').textContent()), await page.locator('[data-gsummary]').textContent());
  await page.locator('[data-gadd]').click();
  await page.waitForTimeout(600);
  const gf = page.locator('[data-gform]');
  await gf.locator('[name="title"]').fill('Sky Hopper');
  await gf.locator('[name="blurb"]').fill('Hop between clouds');
  await gf.locator('[name="build"]').fill('https://games.example.test/sky/');
  await gf.locator('[name="max"]').fill('50000');
  await gf.locator('[name="dev"]').fill('Cloud Nine');
  await gf.locator('[name="email"]').fill('hi@cloudnine.test');
  await gf.locator('[data-rows="controls"] [data-a]').first().fill('Space');
  await gf.locator('[data-rows="controls"] [data-b]').first().fill('Jump');
  await gf.locator('[data-thumbfile]').setInputFiles({ name: 't.png', mimeType: 'image/png', buffer: Buffer.from(big, 'base64') });
  await gf.locator('[data-testplay]').click();
  await page.waitForTimeout(800);
  check('Check the link really tries the address', /answers/.test(await gf.locator('[data-testplay-out]').textContent()), await gf.locator('[data-testplay-out]').textContent());
  await gf.locator('[data-publish]').click();
  await page.waitForURL(/\/admin(\.html)?$/, { timeout: 8000 }).catch(() => {});
  await page.waitForFunction(() => /^\d+ games/.test(document.querySelector('[data-gsummary]')?.textContent || ''), null, { timeout: 6000 }).catch(() => {});
  const adminText = await page.locator('body').textContent();
  check('published game is saved and listed', /^26 games/.test(await page.locator('[data-gsummary]').textContent()) && /Sky Hopper/.test(adminText) && /Published "Sky Hopper"/.test(adminText), (await page.locator('[data-gmsg]').count()) ? await page.locator('[data-gmsg]').textContent() : page.url());
  const saved = await page.evaluate(() => fetch('/api/games/sky-hopper').then((r) => r.json()));
  check('the server has the new game with its picture', saved.game && saved.game.status === 'new' && /^\/api\/images\//.test(saved.game.thumbUrl || '') && saved.game.blurb === 'Hop between clouds', saved);
  await page.locator('a[href^="admin-game.html?id="]').last().click().catch(() => {});
  await page.waitForTimeout(700);
  // an admin scores in it through the preview address
  await page.goto(BASE + '/game.html?g=sky-hopper');
  await page.waitForFunction(() => document.title.startsWith('Sky Hopper'), null, { timeout: 5000 }).catch(() => {});
  await page.evaluate(() => { location.hash = '#game-over=777'; });
  await page.waitForTimeout(3600);
  await page.fill('form[data-popup] input[maxlength="20"]', 'first!');
  await page.locator('form[data-popup] [data-register]').click();
  await page.waitForFunction(() => /^Registered/.test(document.querySelector('form[data-popup] .t-err').textContent), null, { timeout: 5000 }).catch(() => {});
  const v2 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const hp = await v2.newPage();
  await hp.goto(BASE + '/');
  await hp.waitForFunction(() => !!document.querySelector('a.t-game[href="game.html?g=sky-hopper"]'), null, { timeout: 6000 }).catch(() => {});
  const card = await hp.evaluate(() => { const c = document.querySelector('a.t-game[href="game.html?g=sky-hopper"]'); return c ? { text: c.textContent.replace(/\s+/g, ' '), bg: c.querySelector('.t-thumb').style.backgroundImage, cards: document.querySelectorAll('a.t-game').length } : null; });
  check('visitors see the new game on the home page with its champion', card && /Sky Hopper/.test(card.text) && /ADM/.test(card.text) && /777/.test(card.text) && /api\/images/.test(card.bg), card);
  check('home lists only open games from the database, without empty slots', card && card.cards === 12, card && card.cards);
  const slotLook = await hp.evaluate(() => { const sl = Array.from(document.querySelectorAll('#games .t-game.t-slot')); return { n: sl.length, linked: sl.filter((c) => c.hasAttribute('href')).length, names: Array.from(new Set(sl.map((c) => c.querySelector('span[style*="font-size: 15px"]').textContent))), last: !!document.querySelector('#games .t-game:last-of-type.t-slot') || sl.length === 0 }; });
  check('no Coming soon cards for games without a link yet, and no Show more button with 12 games', slotLook.n === 0 && !(await hp.evaluate(() => [...document.querySelectorAll('button')].some((b) => !b.hidden && /more games/.test(b.textContent)))), slotLook);
  const strip = await hp.evaluate(() => [...document.querySelectorAll('a')].filter((a) => /no champion yet|has a champion/.test(a.textContent)).map((a) => a.textContent.trim().replace(/\s+/g, ' ')));
  check('the mint strip says how many games have no champion yet, without a Set the first record link', strip.length >= 1 && strip.every((t) => /^(\d+ games? (have|has) no champion yet|Every game has a champion)$/.test(t)), strip);
  const realTitles = () => hp.evaluate(() => [...document.querySelectorAll('[data-home-grid] a.t-game:not(.t-slot)')].map((c) => c.getAttribute('data-title')));
  const sortLook = await hp.evaluate(() => ({ tabs: [...document.querySelectorAll('[data-sorts] [role=tab]')].map((t) => t.textContent + (t.getAttribute('aria-selected') === 'true' ? '*' : '')).join(','), menu: [...document.querySelectorAll('.t-nav a')].map((a) => a.textContent.trim()).join(',') }));
  await hp.locator('[data-sort="az"]').click();
  await hp.waitForFunction(() => { const t = [...document.querySelectorAll('[data-home-grid] a.t-game:not(.t-slot)')].map((c) => c.getAttribute('data-title')); return t.length > 1 && t.join('|') === t.slice().sort((a, b) => a.localeCompare(b)).join('|'); }, null, { timeout: 6000 }).catch(() => {});
  const az = await realTitles();
  const azOk = az.length === 12 && az.join('|') === az.slice().sort((x, y) => x.localeCompare(y)).join('|');
  const azSel = await hp.evaluate(() => document.querySelector('[data-sort="az"]').getAttribute('aria-selected') === 'true' && getComputedStyle(document.querySelector('[data-sort="az"]')).fontWeight === '800');
  await hp.locator('[data-sort="newest"]').click();
  await hp.waitForFunction(() => document.querySelector('[data-home-grid] a.t-game:not(.t-slot)').getAttribute('data-title') === 'sky hopper', null, { timeout: 6000 }).catch(() => {});
  const newest = await realTitles();
  check('home sorts games with Popular, New and A-Z tabs; the menu has only Hall of Fame and Gift Shop', sortLook.tabs === 'Popular*,New,A–Z' && sortLook.menu === 'Hall of Fame,Gift Shop' && azOk && azSel && newest[0] === 'sky hopper' && newest.length === 12, { sortLook, az, newest: newest.slice(0, 3) });
  // Phone layout: on by itself on a phone-sized screen, fits 390px, opens the menu; ?m=0 gives the desktop page.
  const ph = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const php = await ph.newPage();
  await php.goto(BASE + '/'); await php.waitForTimeout(900);
  const phone = await php.evaluate(() => ({ w: document.documentElement.scrollWidth, cls: document.documentElement.classList.contains('m'), vp: document.querySelector('meta[name=viewport]').content,
    promo: Math.round(document.querySelector('.t-promo').getBoundingClientRect().height), cols: getComputedStyle(document.querySelector('[data-home-grid]')).gridTemplateColumns.split(' ').length, nav: getComputedStyle(document.querySelector('.m-drop')).display }));
  check('a phone gets the phone layout by itself, fitting 390px: 136px promo band, games two across, menu tucked away', phone.cls && phone.w === 390 && /device-width/.test(phone.vp) && phone.promo === 136 && phone.cols === 2 && phone.nav === 'none', phone);
  await php.locator('[data-m-menu]').click();
  const drop = await php.evaluate(() => { const r = document.querySelector('.m-drop').getBoundingClientRect(), bar = document.querySelector('header > div'); return { w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), inBar: [...bar.children].map((c) => c.tagName + (c.className ? '.' + c.className : '')).join(' '), rows: [...document.querySelectorAll('.m-drop a, .m-drop button')].filter((e) => e.offsetParent).map((e) => e.textContent.trim()).join('|'), find: (() => { const t = document.querySelector('[data-sorts]').getBoundingClientRect(), i = document.querySelector('[data-find-open]').getBoundingClientRect(), b = document.querySelector('[data-sorts] button').getBoundingClientRect(); return Math.round(b.width) + '|' + (Math.abs(i.bottom - t.bottom) < 4) + '|' + Math.round(i.right) + '|' + document.querySelector('[data-home-find]').hidden; })() }; });
  check('the phone header has only the menu button; its dropdown lists Hall of Fame, Gift Shop, Log in and Sign up; search is an icon at the end of the 92px tabs', drop.w === 200 && drop.h < 240 && drop.right <= 390 && drop.inBar === 'A BUTTON.m-ico DIV.m-drop' && drop.rows === 'Hall of Fame|Gift Shop|Log in|Sign up' && drop.find === '92|true|374|true', drop);
  await php.goto(BASE + '/hall-of-fame'); await php.waitForTimeout(600);
  check('the preview stays on for the next page, and ?m=0 turns it off', await php.evaluate(() => document.documentElement.classList.contains('m')) && await (async () => { await php.goto(BASE + '/?m=0'); return php.evaluate(() => !document.documentElement.classList.contains('m') && /1128/.test(document.querySelector('meta[name=viewport]').content)); })());
  // Phone play screen: a cover with Play, then the game over the whole screen under a 48px bar; Back leaves it.
  await php.goto(BASE + '/game.html?g=moon-lander&m=1'); await php.waitForSelector('[data-m-play]', { timeout: 6000 }).catch(() => {});
  const mCover = await php.evaluate(() => ({ cover: !!document.querySelector('.m-cover [data-m-play]'), frame: !!document.querySelector('[data-game-frame]') }));
  await php.locator('[data-m-play]').click(); await php.waitForTimeout(600);
  const mPlay = await php.evaluate(() => { const r = document.getElementById('play').getBoundingClientRect(), b = document.querySelector('.m-playbar');
    return { cls: document.documentElement.classList.contains('m-playing'), box: [r.left, r.top, r.width, r.height].map(Math.round).join(','), bar: Math.round(b.getBoundingClientRect().height), title: b.children[1].textContent, frame: !!document.querySelector('[data-game-frame]') }; });
  check('phone Play opens the game over the whole screen under a bar with the title', mCover.cover && !mCover.frame && mPlay.cls && mPlay.box === '0,48,390,796' && mPlay.bar === 48 && /moon lander/i.test(mPlay.title) && mPlay.frame, { mCover, mPlay });
  await php.evaluate(() => window.tagTheTop.gameOver(1234)); await php.waitForTimeout(300);
  const mSheet = await php.evaluate(() => { const f = document.querySelector('form[data-popup]').getBoundingClientRect(); return { w: Math.round(f.width), bottom: Math.round(f.bottom), shown: !document.querySelector('.t-pop').hidden }; });
  check('on a phone the record popup is a sheet across the bottom of the screen', mSheet.shown && mSheet.w === 390 && mSheet.bottom === 844, mSheet);
  await php.goBack(); await php.waitForTimeout(300);
  check('Back leaves the play screen and stays on the game page', await php.evaluate(() => !document.documentElement.classList.contains('m-playing') && /Resume/.test(document.querySelector('[data-m-play]').textContent)) && /game/.test(php.url()));
  await php.goto(BASE + '/?m=0');
  await ph.close();
  const live = await hp.evaluate(() => [...document.querySelectorAll('.t-promo a.t-row')].filter((r) => r.children.length === 6).map((r) => r.textContent.replace(/\s+/g, ' ').trim()));
  check('Live records shows the real record', live.length === 5 && /Sky Hopper #1 ADM 777 first!/.test(live[0]) && !/KJW|SSH/.test(live.join(' ')), live);
  const liveLook = await hp.evaluate(() => {
    const row = [...document.querySelectorAll('.t-promo a.t-row')].filter((r) => r.children.length === 6)[0], c = row.children, x = (el) => Math.round(el.getBoundingClientRect().left);
    const flag = c[3].querySelector('img.t-nat');
    return { order: [x(c[1]), x(c[2]), x(c[3]), x(c[5]), x(c[4]), x(c[0])], flag: flag && flag.getAttribute('data-cc'), flagFirst: !!flag && c[3].firstChild === flag, loaded: !!flag && flag.complete && flag.naturalWidth > 0, here: window.tttLocale.country };
  });
  check('Live records reads Game, Rank, flag and Name, Message, Score, When', liveLook.order.every((v, i, a) => i === 0 || v > a[i - 1]), liveLook.order);
  check('the flag of the record\'s country comes before the name', liveLook.flagFirst && liveLook.loaded && liveLook.flag === String(liveLook.here || 'zz').toLowerCase(), liveLook);
  await hp.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/home.png', clip: { x: 0, y: 0, width: 1280, height: 900 } });
  const findAt = async () => hp.evaluate(() => { const r = document.querySelector('[data-find-open] svg').getBoundingClientRect(); return Math.round(r.left + r.width / 2) + ',' + Math.round(r.top + r.height / 2); });
  const iconShut = await findAt();
  check('the home search starts as an icon at the end of the sort tabs', await hp.isVisible('[data-find-open]') && !(await hp.isVisible('[data-home-find]')) && await hp.isVisible('[data-sorts]'));
  await hp.click('[data-find-open]');
  const iconOpen = await findAt();
  check('on a PC the icon opens a 240px field beside the tabs, which stay; the icon stays put as the field\'s right end', await hp.isVisible('[data-home-find] input') && await hp.isVisible('[data-sorts]') && await hp.evaluate(() => { const f = document.querySelector('[data-home-find]').getBoundingClientRect(), t = document.querySelector('[data-sorts]').getBoundingClientRect(); return Math.round(f.width) === 240 && f.left >= t.right; }) && Math.abs(iconShut.split(',')[0] - iconOpen.split(',')[0]) <= 1 && iconShut.split(',')[1] === iconOpen.split(',')[1] && await hp.evaluate(() => { const f = document.querySelector('[data-home-find]').getBoundingClientRect(), b = document.querySelector('[data-find-open]').getBoundingClientRect(); return Math.abs(f.right - b.left) < 1 && Math.abs(f.top - b.top) < 1 && Math.abs(f.bottom - b.bottom) < 1; }) && await hp.evaluate(() => document.activeElement === document.querySelector('[data-home-find] input')), [iconShut, iconOpen]);
  await hp.fill('[data-home-find] input', 'hopper');
  check('search beside the sort tabs narrows the list; the header has no search on a PC', (await hp.locator('a.t-game:visible').count()) === 1 && (await hp.locator('header input[type=search]').count()) === 0);
  check('there is no close button in the field', (await hp.locator('[data-home-find] button').count()) === 0);
  await hp.click('[data-find-open]');
  check('the icon again clears the search and closes the field', !(await hp.isVisible('[data-home-find]')) && (await hp.locator('a.t-game:visible').count()) > 1 && (await hp.getAttribute('[data-find-open]', 'aria-label')) === 'Search games');
  await hp.click('[data-find-open]'); await hp.mouse.click(5, 400); await hp.waitForTimeout(100);
  check('an empty field closes when you click elsewhere', !(await hp.isVisible('[data-home-find]')));
  // Contact: the footer link opens the form; a sent message shows the thank-you card.
  await hp.goto(BASE + '/gift-shop.html'); await hp.click('footer a[href="contact.html"]'); await hp.waitForSelector('form[data-contact]');
  await hp.click('[data-contact-send]');
  const cErr = await hp.textContent('form[data-contact] .t-err');
  await hp.selectOption('[data-contact-topic]', 'problem'); await hp.fill('form[data-contact] input[name=subject]', 'Sound keeps playing'); await hp.fill('form[data-contact] input[name=email]', 'reader@example.test'); await hp.fill('form[data-contact] textarea', 'The sound does not stop after I leave a game.');
  await hp.click('[data-contact-send]'); await hp.waitForSelector('[data-contact-done]:not([hidden])', { timeout: 6000 }).catch(() => {});
  check('Contact in the footer opens a form that asks for an email first and then sends', /Enter an email/.test(cErr) && await hp.isVisible('[data-contact-done]') && (await hp.textContent('[data-contact-to]')) === 'reader@example.test', cErr);
  await hp.goto(BASE + '/hall-of-fame.html');
  await hp.waitForFunction(() => document.querySelectorAll('section[data-board] a[href^="game.html?g="]').length > 0, null, { timeout: 6000 }).catch(() => {});
  const hof = await hp.evaluate(() => { const bs = [...document.querySelectorAll('section[data-board]')]; const sky = bs.find((b) => /Sky Hopper/.test(b.textContent)); return { boards: bs.length, sky: sky ? sky.textContent.replace(/\s+/g, ' ') : '', all: document.body.textContent }; });
  check('Hall of Fame has a board for every open game', hof.boards === 12, hof.boards);
  await hp.waitForTimeout(500);
  await hp.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/hof.png', clip: { x: 0, y: 0, width: 1280, height: 900 } });
  const hofAll = await hp.evaluate(() => document.querySelector('main') ? document.body.textContent.replace(/\s+/g, ' ') : '');
  check('Hall of Fame shows real records only', /ADM 777 first!/.test(hof.sky) && /1 player/.test(hof.sky) && /New #1 in Sky Hopper/.test(hofAll) && !/KJW|HJS|DKN|2,311/.test(hofAll), hof.sky.slice(0, 160));
  check('Hall of Fame has no genre tabs and opens on By game', await hp.evaluate(() => !document.querySelector('[data-genre="Arcade"][role="tab"]') && document.querySelector('[data-view="game"]').getAttribute('aria-selected') === 'true' && !document.querySelector('[data-view-box="game"]').hidden && document.querySelector('[data-view-box="country"]').hidden));
  check('Hall of Fame tabs show no counts', await hp.evaluate(() => [...document.querySelectorAll('[data-views] button')].every((b) => /^By (game|country)$/.test(b.textContent.trim()))));
  await hp.click('[data-find-open]');
  await hp.fill('[data-game-find] input', 'hopper');
  check('Find a game narrows the boards', (await hp.locator('section[data-board]:visible').count()) === 1);
  await hp.fill('[data-game-find] input', 'zzzz');
  check('a search with no match says so', await hp.locator('[data-game-none]').isVisible() && (await hp.locator('section[data-board]:visible').count()) === 0);
  await hp.click('[data-find-open]');
  await hp.locator('[data-view="country"]').click();
  await hp.waitForFunction(() => document.querySelectorAll('[data-country-rows] button').length > 0 && document.querySelectorAll('[data-map-pins] .t-map-pin').length > 0, null, { timeout: 8000 }).catch(() => {});
  const byC = await hp.evaluate(() => {
    const rows = [...document.querySelectorAll('[data-country-rows] button')];
    const pin = document.querySelector('[data-map-pins] .t-map-pin');
    return { rows: rows.map((r) => r.textContent.replace(/\s+/g, ' ').trim()), picked: rows.filter((r) => r.getAttribute('aria-pressed') === 'true').length, flag: !!(rows[0] && rows[0].querySelector('img.t-nat')), rowH: rows[0] && Math.round(rows[0].getBoundingClientRect().height),
      land: !!document.querySelector('[data-map-layer] svg path'), pins: document.querySelectorAll('[data-map-pins] .t-map-pin').length, num: pin && (pin.querySelector('.t-map-num') || {}).textContent, pinLabel: pin && pin.getAttribute('aria-label'),
      popHidden: document.querySelector('[data-map-pop]').hidden, best: !!document.querySelector('[data-country-best]'), level: document.querySelector('[data-map-level]').textContent,
      gameHidden: document.querySelector('[data-view-box="game"]').hidden, findHidden: document.querySelector('[data-find-open]').hidden && document.querySelector('[data-game-find]').hidden, hash: location.hash };
  });
  check('By country shows a world map with a flag pin per country, its throne count, and rows sized like Live records', byC.rows.length >= 1 && byC.flag && byC.picked === 0 && byC.rowH === 38 && byC.land && byC.pins === byC.rows.length && byC.num === '1' && /, 1 throne$/.test(byC.pinLabel) && byC.popHidden && !byC.best && byC.level === '1×' && byC.gameHidden && byC.findHidden && byC.hash === '#by-country', byC);
  await hp.locator('[data-map-pins] .t-map-pin').first().click();
  await hp.waitForFunction(() => /Sky Hopper/.test(document.querySelector('[data-pop-rows]').textContent), null, { timeout: 6000 }).catch(() => {});
  const popLook = await hp.evaluate(() => { const p = document.querySelector('[data-map-pop]'), v = document.querySelector('[data-map-view]').getBoundingClientRect(), r = p.getBoundingClientRect();
    const mid = [r.left + r.width / 2, r.top + r.height / 2], top = document.elementFromPoint(mid[0], mid[1]);
    const pin = document.querySelector('[data-map-pins] .t-map-pin[aria-expanded="true"] img').getBoundingClientRect(), atPin = document.elementFromPoint(pin.left + pin.width / 2, pin.top + pin.height / 2);
    const img = document.querySelector('[data-map-pins] .t-map-pin[aria-expanded="true"] img'), tip = img.closest('.t-map-pin').querySelector('.t-map-tip');
    return { ring: getComputedStyle(img).boxShadow, tipColor: getComputedStyle(tip).backgroundColor, size: Math.round(img.getBoundingClientRect().width) + 'x' + Math.round(img.getBoundingClientRect().height), pinSeen: !!(atPin && atPin.closest('.t-map-pin')), onTop: !!(top && top.closest('[data-map-pop]')), shown: !p.hidden, name: p.querySelector('[data-pop-name]').textContent, count: p.querySelector('[data-pop-count]').textContent, rows: p.querySelector('[data-pop-rows]').textContent.replace(/\s+/g, ' '), inside: r.left >= v.left && r.right <= v.right && r.top >= v.top && r.bottom <= v.bottom,
      expanded: document.querySelector('[data-map-pins] .t-map-pin').getAttribute('aria-expanded'), pressed: document.querySelectorAll('[data-country-rows] button[aria-pressed="true"]').length }; });
  check('a flag opens a popup on the map with that country\'s best in each game; the open flag (24x18) and its pointer turn #b100ff', popLook.shown && popLook.onTop && popLook.pinSeen && /rgb\(177, 0, 255\) 0px 0px 0px 3px/.test(popLook.ring) && popLook.tipColor === 'rgb(177, 0, 255)' && popLook.size === '24x18' && popLook.name.length > 1 && popLook.count === '1 throne' && /Sky Hopper ?#1 ?ADM ?777/.test(popLook.rows) && popLook.inside && popLook.expanded === 'true' && popLook.pressed === 1, popLook);
  await hp.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/hof-map-pop.png' });
  await hp.keyboard.press('Escape');
  check('Escape closes the popup', await hp.evaluate(() => document.querySelector('[data-map-pop]').hidden && document.querySelector('[data-map-pins] .t-map-pin').getAttribute('aria-expanded') === 'false'));
  const lvl = () => hp.evaluate(() => document.querySelector('[data-map-level]').textContent);
  const layerT = () => hp.evaluate(() => document.querySelector('[data-map-layer]').style.transform);
  await hp.locator('[data-map-zoom="in"]').click(); await hp.waitForTimeout(350);
  const afterIn = await lvl();
  const vb = await hp.locator('[data-map-view]').boundingBox();
  await hp.mouse.move(vb.x + vb.width * 0.3, vb.y + vb.height * 0.5); await hp.mouse.wheel(0, -300); await hp.waitForTimeout(100);
  const afterWheel = await lvl();
  const before = await layerT();
  await hp.mouse.move(vb.x + vb.width * 0.5, vb.y + vb.height * 0.6); await hp.mouse.down(); await hp.mouse.move(vb.x + vb.width * 0.5 + 80, vb.y + vb.height * 0.6 + 30, { steps: 5 }); await hp.mouse.up();
  const afterDrag = await layerT();
  await hp.locator('[data-map-zoom="fit"]').click(); await hp.waitForTimeout(350);
  check('the map zooms with the buttons and the wheel, drags to move, and the fit button shows the whole world', afterIn === '2×' && parseFloat(afterWheel) > 2 && before !== afterDrag && (await lvl()) === '1×' && await hp.evaluate(() => document.querySelector('[data-map-pop]').hidden), { afterIn, afterWheel, before, afterDrag });
  await hp.locator('[data-country-rows] button').first().click(); await hp.waitForTimeout(500);
  const fromRow = await hp.evaluate(() => ({ shown: !document.querySelector('[data-map-pop]').hidden, level: document.querySelector('[data-map-level]').textContent, pressed: document.querySelector('[data-country-rows] button').getAttribute('aria-pressed') }));
  check('a country row zooms the map to that country and opens the same popup', fromRow.shown && fromRow.level === '2×' && fromRow.pressed === 'true', fromRow);
  await hp.locator('[data-map-view]').click({ position: { x: 20, y: 40 } }); await hp.waitForTimeout(100);
  check('a click on the empty map closes the popup', await hp.evaluate(() => document.querySelector('[data-map-pop]').hidden));
  await hp.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/hof-country.png', fullPage: true });
  await hp.goto(BASE + '/hall-of-fame.html#by-country'); await hp.waitForTimeout(1200);
  check('a link to #by-country opens the country view', await hp.evaluate(() => document.querySelector('[data-view="country"]').getAttribute('aria-selected') === 'true'));
  await v2.close();
  await page.goto(BASE + '/my-records.html');
  await page.waitForFunction(() => document.querySelectorAll('[data-rec]').length === 1 && /Sky Hopper/.test(document.querySelector('[data-rec]').textContent), null, { timeout: 6000 }).catch(() => {});
  const mineText = await page.evaluate(() => ({ rows: [...document.querySelectorAll('[data-rec]')].map((r) => r.textContent.replace(/\s+/g, ' ').trim()), hero: document.querySelector('section[data-acct-in]').textContent.replace(/\s+/g, ' '), tabs: [...document.querySelectorAll('[data-rec-sort]')].map((b) => b.textContent).join() }));
  await page.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/mine.png', fullPage: false });
  check('Your records sorts with Recent, Best rank and A-Z tabs', mineText.tabs === 'Recent,Best rank,A–Z', mineText.tabs);
  check('Your records lists the member\'s real records', mineText.rows.length === 1 && /Sky Hopper/.test(mineText.rows[0]) && /#1/.test(mineText.rows[0]) && /777/.test(mineText.rows[0]) && /On the throne/.test(mineText.rows[0]), mineText.rows);
  check('Your records summary is real', /1 ?throne now/.test(mineText.hero) && /1 ?in a top 10/.test(mineText.hero) && /1 ?games played/.test(mineText.hero) && /Your throne/.test(mineText.hero) && /Sky Hopper/.test(mineText.hero) && !/Block Stack|215,800/.test(mineText.hero), mineText.hero.slice(0, 300));
  // ---- admin Records and Members ----
  const c3 = await browser.newContext(); const p3 = await c3.newPage();
  await p3.goto(BASE + '/');
  const made = await p3.evaluate(async () => {
    const post = (path, body) => fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) }).then((r) => r.json());
    const st = await post('/api/auth/email/start', { email: 'nobody@example.test' });
    await post('/api/auth/email/verify', { email: 'nobody@example.test', code: st.devCode });
    const play = await post('/api/games/sky-hopper/plays');
    await new Promise((r) => setTimeout(r, 3300));
    const big = await post('/api/records', { playId: play.playId, score: 60000, message: 'too good' });
    const board = await fetch('/api/games/sky-hopper/ranking').then((r) => r.json());
    const rep = await post('/api/records/' + board.records[0].id + '/report', { reason: 'message' });
    return { status: big.record && big.record.status, rep };
  });
  await c3.close();
  check('a score beyond the limit is held and a report is filed', made.status === 'review' && made.rep.ok, made);
  await page.goto(BASE + '/admin-records');
  await page.waitForFunction(() => document.querySelectorAll('[data-queue] [data-rrow]').length === 2, null, { timeout: 6000 }).catch(() => {});
  const queue = await page.evaluate(() => [...document.querySelectorAll('[data-queue] [data-rrow]')].map((r) => r.textContent.replace(/\s+/g, ' ').trim()));
  check('review queue lists the held score and the reported record', queue.length === 2 && /Sky Hopper.*NOB.*60,000.*Beyond the review limit \(50,000\)/.test(queue[0]) && /ADM.*777.*Reported by 1 player/.test(queue[1]) && (await page.locator('[data-qcount]').textContent()) === '2', queue);
  await page.locator('[data-queue] [data-rrow]').first().locator('[data-ok-row]').click();
  await page.waitForFunction(() => /Approved/.test(document.querySelector('[data-queue] [data-rrow]').textContent), null, { timeout: 5000 }).catch(() => {});
  let top = await page.evaluate(() => fetch('/api/games/sky-hopper/ranking').then((r) => r.json()));
  check('Approve puts the score on the board', top.records[0].score === 60000 && (await page.locator('[data-qcount]').textContent()).trim() === '1', await page.locator('[data-qcount]').textContent());
  await page.locator('[data-queue] [data-undo]').click();
  await page.waitForFunction(() => document.querySelectorAll('[data-queue] [data-rrow]:not([data-done])').length === 2, null, { timeout: 5000 }).catch(() => {});
  top = await page.evaluate(() => fetch('/api/games/sky-hopper/ranking').then((r) => r.json()));
  check('Undo takes it back off the board', top.records[0].score === 777, top.records.map((r) => r.score));
  await page.locator('[data-queue] [data-rrow]', { hasText: 'Reported by' }).locator('[data-hide-msg]').click();
  await page.waitForFunction(() => /Message hidden/.test(document.querySelector('[data-queue]').textContent), null, { timeout: 5000 }).catch(() => {});
  top = await page.evaluate(() => fetch('/api/games/sky-hopper/ranking').then((r) => r.json()));
  check('Hide message hides it from visitors', top.records[0].message === null);
  await page.waitForFunction(() => document.querySelectorAll('[data-board] [data-rrow]').length >= 1, null, { timeout: 5000 }).catch(() => {});
  const boardRows = await page.evaluate(() => ({ game: document.querySelector('[data-bgame]').value, options: document.querySelector('[data-bgame]').options.length, rows: [...document.querySelectorAll('[data-board] [data-rrow]')].map((r) => r.textContent.replace(/\s+/g, ' ').trim()) }));
  check('board shows the chosen game from the database', boardRows.game === 'sky-hopper' && boardRows.options === 26 && boardRows.rows.length === 1 && /#1\s*ADM\s*777\s*Hidden by admin/.test(boardRows.rows[0]), boardRows);
  await page.locator('[data-board] [data-rm-row]').first().click();
  await page.waitForFunction(() => /Restore/.test(document.querySelector('[data-board]').textContent), null, { timeout: 5000 }).catch(() => {});
  top = await page.evaluate(() => fetch('/api/games/sky-hopper/ranking').then((r) => r.json()));
  check('Remove takes a record off the board, Restore is offered', top.total === 0 && /Restore/.test(await page.locator('[data-board]').textContent()));
  await page.locator('[data-board] [data-rm-row]').first().click();
  await page.waitForFunction(() => /Remove/.test(document.querySelector('[data-board] [data-rm-row]').textContent), null, { timeout: 5000 }).catch(() => {});
  top = await page.evaluate(() => fetch('/api/games/sky-hopper/ranking').then((r) => r.json()));
  check('Restore brings it back', top.total === 1 && top.records[0].score === 777);

  await page.goto(BASE + '/admin-members');
  await page.waitForFunction(() => /^\d+ members/.test(document.querySelector('[data-msummary]').textContent), null, { timeout: 6000 }).catch(() => {});
  check('members list comes from the database', /^2 members: 2 active/.test(await page.locator('[data-msummary]').textContent()) && !/sample|HJK/.test(await page.locator('[data-mlist]').textContent()), await page.locator('[data-msummary]').textContent());
  await page.locator('[data-msearch]').fill('nob');
  await page.locator('[data-mrow]').first().click();
  await page.waitForTimeout(500);
  check('member detail shows the real account', (await page.locator('[data-md-ini]').textContent()) === 'NOB' && /nobody@example\.test/.test(await page.locator('[data-md-email]').textContent()) && /Email code/.test(await page.locator('[data-md-how]').textContent()));
  await page.locator('[data-md-kind]').selectOption('suspended');
  await page.locator('[data-md-apply]').click();
  await page.waitForFunction(() => /^Suspended NOB/.test(document.querySelector('[data-md-msg]').textContent), null, { timeout: 5000 }).catch(() => {});
  let mm = await page.evaluate(() => fetch('/api/admin/members?q=nob').then((r) => r.json()));
  check('Suspend is saved on the server', mm.members[0].status === 'suspended' && mm.members[0].statusReason === 'Offensive message' && mm.members[0].statusUntil > 0, mm.members[0]);
  await page.locator('[data-md-lift]').click();
  await page.waitForFunction(() => /active again/.test(document.querySelector('[data-md-msg]').textContent), null, { timeout: 5000 }).catch(() => {});
  mm = await page.evaluate(() => fetch('/api/admin/members?q=nob').then((r) => r.json()));
  check('Lift is saved on the server', mm.members[0].status === 'active');
  await page.locator('[data-md-del]').click();
  await page.locator('[data-md-delyes]').click();
  await page.waitForFunction(() => /^Deleted NOB/.test(document.querySelector('[data-md-msg]').textContent), null, { timeout: 5000 }).catch(() => {});
  mm = await page.evaluate(() => fetch('/api/admin/members').then((r) => r.json()));
  check('Delete account removes the member', mm.total === 1 && /^1 members/.test(await page.locator('[data-msummary]').textContent()), mm.total);
  // ---- Tower Building and Radius Raid: open source games in frames ----
  for (const tg of [
    { slug: 'tower-building', title: 'Tower Building', path: /\/games\/tower-building\//, about: /crane swings a block/, keys: ['Click', 'Tap'], credit: /BMQB, MIT license/ },
    { slug: 'radius-raid', title: 'Radius Raid', path: /\/games\/radius-raid\//, about: /shoot the enemies/, keys: ['W', 'A', 'S', 'D'], credit: /Jack Rugile, MIT license/ },
  ]) {
    await page.goto(BASE + '/game?g=' + tg.slug);
    await page.waitForSelector('iframe[data-game-frame][data-ready]', { timeout: 15000 }).catch(() => {});
    const tf = page.frames().find((f) => tg.path.test(f.url()));
    const info = await page.evaluate(() => ({
      title: document.querySelector('h1').textContent,
      about: document.querySelector('[data-game-about]').textContent,
      scoring: document.querySelectorAll('[data-game-scoring] > span').length / 2,
      scoringShown: !document.querySelector('[data-game-scoring-box]').hidden,
      keys: Array.from(document.querySelectorAll('[data-game-controls] .t-key')).map((k) => k.textContent),
      sample: /Rotate and move the falling blocks|Hard drop/.test(document.querySelector('main').textContent),
    }));
    const inside = tf && await tf.evaluate(() => {
      let storage = 'blocked'; try { window.localStorage.getItem('x'); storage = 'works'; } catch (e) { storage = 'error'; }
      return { credit: document.body.textContent, scrollW: document.documentElement.scrollWidth <= window.innerWidth + 1, analytics: !!document.querySelector('script[src*="googletagmanager"]'), storage };
    });
    check(tg.title + ' runs in the game frame with its own about, scoring, controls and credit', !!tf && info.title.includes(tg.title) && tg.about.test(info.about) && info.scoring === 3 && info.scoringShown && tg.keys.every((k) => info.keys.includes(k)) && !info.sample && inside && tg.credit.test(inside.credit) && !inside.analytics, { info, inside: inside && { ...inside, credit: inside.credit.slice(-80) } });
    // play one round to the end: the record popup opens with the round's score
    if (tg.slug === 'radius-raid') {
      await tf.evaluate(() => { $.reset(); $.setState('play'); });
      await page.waitForTimeout(600);
      await tf.evaluate(() => { $.score = 135; $.hero.life = 0; });
    } else {
      await tf.locator('#start').click();
      await page.waitForTimeout(1500);
      await tf.evaluate(() => { const o = game.getVariable('GAME_USER_OPTION'); o.setGameScore(75); o.setGameSuccess(3); o.setGameFailed(3); });
    }
    await page.waitForSelector('form[data-popup]', { state: 'visible', timeout: 15000 }).catch(() => {});
    const pop = (await page.locator('form[data-popup]').textContent()).replace(/\s+/g, ' ');
    const want = tg.slug === 'radius-raid' ? '135' : '75';
    check(tg.title + ' ends a round with its score in the record popup', pop.includes(want), pop.slice(0, 100));
    await page.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/game-' + tg.slug + '.png' });
  }
  // ---- hide a game and show it again, with a gap in its checklist (no developer email) ----
  await page.goto(BASE + '/admin-game.html?id=g_tower-building');
  await page.waitForFunction(() => document.querySelector('[data-gform] [name="title"]')?.value === 'Tower Building', null, { timeout: 8000 }).catch(() => {});
  await page.locator('[data-hidegame]').click();
  await page.waitForURL(/\/admin(\.html)?$/, { timeout: 8000 }).catch(() => {});
  const hiddenNow = await page.evaluate(() => fetch('/api/games/tower-building').then((r) => r.status));
  await page.goto(BASE + '/admin-game.html?id=g_tower-building');
  await page.waitForFunction(() => document.querySelector('[data-gform] [name="title"]')?.value === 'Tower Building', null, { timeout: 8000 }).catch(() => {});
  const showVisible = await page.locator('[data-showgame]').isVisible();
  await page.locator('[data-showgame]').click();
  await page.waitForURL(/\/admin(\.html)?$/, { timeout: 8000 }).catch(() => {});
  const backNow = await page.evaluate(() => fetch('/api/games/tower-building').then((r) => r.json()));
  const backNote = await page.locator('body').textContent();
  check('a hidden game with a checklist gap comes back with Show on the site again, still new', hiddenNow === 404 && showVisible && backNow.game && backNow.game.status === 'new' && /is back on the site\. Still to fill in: Developer and contact/.test(backNote), { hiddenNow, showVisible, status: backNow.game && backNow.game.status, note: (backNote.match(/[^.]*is back on the site[^]*?\.[^.]*\./) || [''])[0] });
  // ---- Traffic: a guest's visit is counted and shown to the admin ----
  const tv = await browser.newContext({ viewport: { width: 1280, height: 900 }, userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' });
  const tvp = await tv.newPage();
  await tvp.goto(BASE + '/hall-of-fame'); await tvp.waitForTimeout(800);
  await tvp.goto(BASE + '/game?g=radius-raid'); await tvp.waitForTimeout(1200);
  await tv.close();
  await page.goto(BASE + '/admin-traffic');
  await page.waitForFunction(() => /days run on Korea time/i.test(document.querySelector('[data-tsummary]')?.textContent || ''), null, { timeout: 8000 }).catch(() => {});
  const traffic = await page.evaluate(() => ({
    menu: !!document.querySelector('.t-anav a[href="admin-traffic.html"][aria-current="page"]'),
    visitors: +document.querySelector('[data-tt="visitors"] [data-tv]').textContent.replace(/,/g, ''),
    bars: document.querySelectorAll('[data-tbars] .t-tbar').length,
    pages: Array.from(document.querySelectorAll('[data-tbox="pages"] [data-trows] .t-trow')).map((r) => r.textContent),
    summary: document.querySelector('[data-tsummary]').textContent,
  }));
  await page.locator('[data-trange="30"]').click();
  await page.waitForFunction(() => document.querySelectorAll('[data-tbars] .t-tbar').length === 30, null, { timeout: 6000 }).catch(() => {});
  const bars30 = await page.evaluate(() => ({ n: document.querySelectorAll('[data-tbars] .t-tbar').length, dense: document.querySelector('[data-tbars]').hasAttribute('data-dense') }));
  await page.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/admin-traffic.png', fullPage: true });
  check('the Traffic page shows a guest\'s visit, its pages, and 7 or 30 days of bars', traffic.menu && traffic.visitors >= 1 && traffic.bars === 7 && traffic.pages.some((t) => /Hall of Fame/.test(t)) && traffic.pages.some((t) => /Radius Raid/.test(t)) && bars30.n === 30 && bars30.dense, { traffic, bars30 });
  // ---- LittleJS Arcade games: TagTheTop menus, no game-over dialog of their own, Try again ----
  for (const ag of [{ slug: 'bobble-pop', file: 'bobblePop', end: 'showGameOverDialog({score: 640})', want: '640' }, { slug: 'free-throw', file: 'freeThrow', end: 'score = 21; endGame()', want: '21' }]) {
    await page.goto(BASE + '/game?g=' + ag.slug);
    await page.waitForSelector('iframe[data-game-frame][data-ready]', { timeout: 20000 }).catch(() => {});
    const af = page.frames().find((f) => f.url().includes('/games/arcade/games/' + ag.file));
    const look = af && await af.evaluate(() => {
      const panel = document.querySelector('#littlejs-menus .ljs-menu-panel.visible[data-menu-id="title"]');
      const title = panel && panel.querySelector('.ljs-menu-title');
      return {
        bg: panel && getComputedStyle(panel).backgroundColor, border: panel && getComputedStyle(panel).borderTopColor,
        font: title && getComputedStyle(title).fontFamily, text: panel && panel.textContent,
        credit: !!document.querySelector('link[href="../tagthetop.css"]'),
      };
    });
    check(ag.slug + ': the game menu is in TagTheTop colors and type, without a best score', !!look && look.bg === 'rgb(255, 255, 255)' && look.border === 'rgb(23, 20, 43)' && /Bagel Fat One/.test(look.font) && !/best/i.test(look.text) && !/MEDALS/.test(look.text), look);
    await af.evaluate(() => document.querySelector('#littlejs-menus [data-menu-id="title"] button').click());
    await page.waitForTimeout(1200);
    await af.evaluate(ag.end);
    await page.waitForSelector('form[data-popup]', { state: 'visible', timeout: 10000 }).catch(() => {});
    const apop = (await page.locator('form[data-popup]').textContent()).replace(/\s+/g, ' ');
    const own = await af.evaluate(() => Array.from(document.querySelectorAll('#littlejs-menus .ljs-menu-panel.visible')).map((p) => p.getAttribute('data-menu-id')));
    check(ag.slug + ': a finished round opens the record popup, not the game\'s own game-over screen', apop.includes(ag.want) && !own.some((id) => /game ?over|alert|dialog/i.test(id || '')), { pop: apop.slice(0, 80), own });
  }
  await page.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/game-free-throw.png' });
  // ---- a real game in a frame: 2048 through the SDK ----
  await page.goto(BASE + '/game?g=number-merge');
  await page.waitForSelector('iframe[data-game-frame][data-ready]', { timeout: 10000 }).catch(() => {});
  const fr = page.frames().find((f) => /\/games\/2048\//.test(f.url()));
  const frameInfo = await page.evaluate(() => { const f = document.querySelector('iframe[data-game-frame]'); const b = f && f.getBoundingClientRect(), p = document.getElementById('play').getBoundingClientRect(); return f && { ready: f.hasAttribute('data-ready'), sandbox: f.getAttribute('sandbox'), fills: Math.abs(b.width - p.width) < 8 && Math.abs(b.height - p.height) < 8, ratio: +(b.width / b.height).toFixed(2), title: document.querySelector('h1').textContent }; });
  check('the game page shows 2048 in a sandboxed frame that fills the 16:9 game area', !!fr && frameInfo && frameInfo.ready && frameInfo.sandbox === 'allow-scripts allow-pointer-lock' && frameInfo.fills && /2048/.test(frameInfo.title), frameInfo);
  const inGame = await fr.evaluate(() => { const c = document.querySelector('.container').getBoundingClientRect(); let cookie = 'blocked'; try { cookie = document.cookie; } catch (e) {} let parent = 'blocked'; try { parent = window.parent.document.title; } catch (e) {} return { fits: c.bottom <= window.innerHeight + 1 && c.top >= 0, scroll: document.documentElement.scrollHeight <= window.innerHeight + 1, box: [Math.round(c.top), Math.round(c.bottom), window.innerHeight], tiles: document.querySelectorAll('.tile').length, official: /official version/.test(document.body.textContent), credit: /Gabriele Cirulli/.test(document.body.textContent), cookie, parent, font: document.fonts.check('bold 20px "Clear Sans"') }; });
  check('the game fits its frame without scrolling, keeps its credit, and cannot reach the page or cookies', inGame.fits && inGame.scroll && inGame.tiles >= 2 && !inGame.official && inGame.credit && inGame.cookie === 'blocked' && inGame.parent === 'blocked' && inGame.font, inGame);
  await page.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/game-2048.png' });
  const recsBefore = await page.evaluate(() => fetch('/api/admin/records?game=number-merge').then((r) => r.json()));
  // 2048 waits behind its start screen: keys do nothing and no round starts until PLAY
  const startScreen = await fr.evaluate(() => { const sc = document.querySelector('[data-ttt-start]'); return { shown: !!sc && !sc.hidden, title: sc && sc.querySelector('h2').textContent, font: sc && getComputedStyle(sc.querySelector('h2')).fontFamily }; });
  await page.locator('iframe[data-game-frame]').click({ position: { x: 40, y: 300 } });
  await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowLeft');
  const before2048 = Number(await fr.evaluate(() => document.querySelector('.score-container').firstChild.textContent));
  check('2048 opens on a start screen in the site look and waits for PLAY', startScreen.shown && startScreen.title === '2048' && /Bagel Fat One/.test(startScreen.font) && before2048 === 0, { startScreen, before2048 });
  const gameFont = await fr.evaluate(() => document.fonts.load('44px "Bagel Fat One"', '2048').then((f) => f.length, () => -1));
  check('the sandboxed game gets the display font from our server', gameFont >= 1, gameFont);
  await fr.locator('[data-ttt-play]').click();
  await page.waitForTimeout(300);
  const keys = ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'];
  let overShown = false;
  for (let i = 0; i < 4000 && !overShown; i++) {
    await page.keyboard.press(keys[i % 4]);
    if (i % 25 === 24) overShown = await page.locator('form[data-popup]').isVisible();
  }
  await page.waitForTimeout(400);
  const gameScore = Number(await fr.evaluate(() => document.querySelector('.score-container').firstChild.textContent));
  const popText = (await page.locator('form[data-popup]').textContent()).replace(/\s+/g, ' ');
  check('when the game ends, the record popup opens over it with the game\'s score', overShown && gameScore > 0 && popText.includes(gameScore.toLocaleString('en-US')), { overShown, gameScore, popText: popText.slice(0, 120) });
  await page.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/game-2048-over.png' });
  const iniMember = await page.evaluate(() => { const m = document.querySelector('[data-ini-member]'), g = document.querySelector('[data-ini-guest]'); return { member: !!m.offsetParent, guest: !!g.offsetParent, text: m.querySelector('[data-acct-ini]').textContent, focus: document.activeElement.getAttribute('maxlength') }; });
  check('a member sees their initials as fixed text and types only the message', iniMember.member && !iniMember.guest && iniMember.text === 'ADM' && iniMember.focus === '20', iniMember);
  const gv = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const gpage = await gv.newPage();
  await gpage.goto(BASE + '/game?g=number-merge');
  await gpage.waitForSelector('iframe[data-game-frame][data-ready]', { timeout: 10000 }).catch(() => {});
  await gpage.frames().find((f) => /\/games\/2048\//.test(f.url())).evaluate(() => window.TagTheTop.gameOver(40));
  await gpage.waitForTimeout(400);
  const iniGuest = await gpage.evaluate(() => ({ member: !!document.querySelector('[data-ini-member]').offsetParent, guest: !!document.querySelector('[data-ini-guest]').offsetParent, focus: document.activeElement.getAttribute('maxlength') }));
  check('a guest still gets the initials box', !iniGuest.member && iniGuest.guest && iniGuest.focus === '3', iniGuest);
  await gv.close();
  await page.locator('label[for="pop-share"]').first().click();
  check('Share your rank asks to register first', /Register first/.test(await page.locator('form[data-popup]').textContent()) && !(await page.locator('.t-pop-share').isVisible()));
  await page.waitForTimeout(3500); // the test plays faster than the shortest round the server accepts
  await page.locator('form[data-popup] [data-register]').click();
  await page.waitForFunction(() => /^Registered/.test(document.querySelector('form[data-popup] .t-err').textContent), null, { timeout: 8000 }).catch(() => {});
  const recsAfter = await page.evaluate(() => fetch('/api/admin/records?game=number-merge').then((r) => r.json()));
  const newRec = recsAfter.records.find((r) => !recsBefore.records.some((b) => b.id === r.id));
  check('Register saves the score with the game version and biggest tile', !!newRec && newRec.score === gameScore && newRec.gameVersion === '1.0.0' && newRec.extra && newRec.extra.maxTile >= 8, newRec || await page.locator('form[data-popup]').textContent());
  const boardText = await page.evaluate(() => fetch('/api/games/number-merge/ranking').then((r) => r.json()));
  check('the score is on the 2048 board', boardText.records.some((r) => r.score === gameScore), boardText.records);
  const boardDom = await page.evaluate(() => { const h = [...document.querySelectorAll('h2')].find((x) => /ranking$/.test(x.textContent)); return h.parentElement.parentElement.textContent.replace(/\s+/g, ' '); });
  check('the ranking box shows the new record on its top row as #1', new RegExp('#1 ?ADM ?' + gameScore.toLocaleString('en-US')).test(boardDom), boardDom);
  const boxLook = await page.evaluate(() => {
    const h = [...document.querySelectorAll('h2')].find((x) => /ranking$/.test(x.textContent)), box = h.parentElement.parentElement;
    const row = [...box.children].find((d) => d.children.length === 5 && /^#1/.test(d.textContent.trim())), c = row.children, x = (el) => Math.round(el.getBoundingClientRect().left);
    const big = document.querySelector('h1').parentElement.parentElement.querySelector('img.t-nat-hero');
    return { head: box.children[1].textContent.replace(/\s+/g, ' ').trim(), order: [x(c[0]), x(c[1]), x(c[3]), x(c[2]), x(c[4])], when: c[4].textContent.trim(), flag: !!c[1].querySelector('img.t-nat'), big: !!big };
  });
  check('the ranking box has a When column and reads Rank, Name, Message, Score, When', /Rank ?Name ?Score ?Message ?When/.test(boxLook.head) && boxLook.order.every((v, i, a) => i === 0 || v > a[i - 1]) && /^\d+ (min|h|d)$/.test(boxLook.when), boxLook);
  check('flags stand before the name in the ranking box and the big #1', boxLook.flag && boxLook.big, boxLook);
  await page.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/flag-game.png', clip: { x: 0, y: 0, width: 1280, height: 520 } });
  // ---- share view and the record page ----
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  await page.waitForTimeout(1200);
  await page.locator('label[for="pop-share"]').first().click();
  await page.waitForFunction(() => { const i = document.querySelector('.t-pop-share [data-sh-img]'); return i && i.naturalWidth > 0; }, null, { timeout: 8000 }).catch(() => {});
  const shareInfo = await page.evaluate(() => { const b = document.querySelector('.t-pop-share'), i = b.querySelector('[data-sh-img]'); return { shown: getComputedStyle(b).display !== 'none', w: i.naturalWidth, h: i.naturalHeight, game: b.querySelector('[data-sh-row="game"]').textContent, who: b.querySelector('[data-sh-row="who"]').textContent, link: b.querySelector('[data-sh-row="link"]').getAttribute('href') }; });
  check('after Register the share view shows the real card, record and link', shareInfo.shown && shareInfo.w === 1200 && shareInfo.h === 630 && /2048/.test(shareInfo.game) && shareInfo.who === 'ADM, ' + gameScore.toLocaleString('en-US') && /\/r\/[a-z0-9]{10}$/.test(shareInfo.link), shareInfo);
  await page.locator('.t-pop-share').screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/share-view.png' });
  await page.locator('.t-pop-share [data-sh-pick]').selectOption('tiktok');
  await page.waitForTimeout(500);
  check('choosing TikTok switches the card to the tall format', (await page.evaluate(() => { const i = document.querySelector('.t-pop-share [data-sh-img]'); return i.naturalWidth + 'x' + i.naturalHeight; })) === '1080x1920');
  const dl = page.waitForEvent('download', { timeout: 6000 }).catch(() => null);
  await page.locator('.t-pop-share [data-sh-save]').click();
  const file = await dl;
  check('Save image downloads the card', !!file && /^tagthetop-[a-z0-9]{10}-story\.png$/.test(file.suggestedFilename()), file && file.suggestedFilename());
  await page.locator('.t-pop-share [data-sh-pick]').selectOption('x');
  await page.locator('.t-pop-share [data-sh-link]').click();
  await page.waitForTimeout(300);
  const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
  check('Copy link puts the record link on the clipboard', clip === shareInfo.link && /Link copied/.test(await page.locator('.t-pop-share [data-sh-note]').textContent()), clip);
  check('no Copy text and link button (removed 2026-12-15)', (await page.locator('[data-sh-text]').count()) === 0);
  // templates: only the ones the member owns, one row with arrows, a click puts it on the card; more in the Gift Shop
  await page.waitForFunction(() => { const b = document.querySelector('.t-pop-share [data-sh-tpls]'); return b && !b.hidden && b.querySelector('[data-sh-tpl]'); }, null, { timeout: 8000 }).catch(() => {});
  const tplLook = await page.evaluate(async () => {
    const b = document.querySelector('.t-pop-share'), own = await fetch('/api/me/items').then((r) => r.json());
    return { names: [...b.querySelectorAll('[data-sh-tpl]')].map((x) => x.textContent), on: [...b.querySelectorAll('[data-sh-tpl][aria-checked="true"]')].map((x) => x.textContent),
      owned: own.items.filter((i) => i.kind === 'skin').map((i) => i.name), arrows: [...b.querySelectorAll('[data-sh-step]')].map((x) => x.disabled),
      shop: b.querySelector('[data-sh-shop]').getAttribute('href'), shopShown: !b.querySelector('[data-sh-shop]').hidden,
      label: [...b.querySelectorAll('div')].some((d) => d.children.length === 0 && d.textContent.trim() === 'Preview'), note: !!b.querySelector('[data-sh-skin]'),
      ground: getComputedStyle(b.querySelector('.t-sh-prev')).backgroundImage, border: getComputedStyle(b.querySelector('.t-sh-prev')).borderTopWidth };
  });
  check('the share view lists only owned templates with the one in use checked, arrows off for three or fewer, and a Gift Shop link that comes back', tplLook.names.join() === tplLook.owned.slice(0, 3).join() && tplLook.owned.length <= 3 && tplLook.on.length === 1 && tplLook.arrows.every(Boolean) && tplLook.shopShown && tplLook.shop === 'gift-shop.html?back=' + shareInfo.link.split('/r/')[1], tplLook);
  check('the preview has no Preview label, no border and a hatched ground', !tplLook.label && !tplLook.note && /repeating-linear-gradient/.test(tplLook.ground) && tplLook.border === '0px', tplLook);
  const tplOther = tplLook.names.find((n) => n !== tplLook.on[0]);
  const imgBefore = await page.evaluate(() => document.querySelector('.t-pop-share [data-sh-img]').src);
  await page.locator('.t-pop-share [data-sh-tpl]', { hasText: tplOther }).click();
  await page.waitForFunction((n) => { const x = document.querySelector('.t-pop-share [data-sh-tpl][aria-checked="true"]'); return x && x.textContent === n; }, tplOther, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(600);
  const tplAfter = await page.evaluate(async () => ({ img: document.querySelector('.t-pop-share [data-sh-img]').src, use: (await fetch('/api/me/items').then((r) => r.json())).using.skin }));
  check('picking another owned template puts it on the card and saves it', tplAfter.img !== imgBefore && tplAfter.use === 'skin_' + tplOther.toLowerCase(), { tplOther, use: tplAfter.use });
  await page.locator('.t-pop-share [data-sh-tpl]', { hasText: tplLook.on[0] }).click();
  await page.waitForFunction((n) => { const x = document.querySelector('.t-pop-share [data-sh-tpl][aria-checked="true"]'); return x && x.textContent === n; }, tplLook.on[0], { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(600);
  const cardShot = await page.evaluate(() => document.querySelector('.t-pop-share img') && document.querySelector('.t-pop-share img').src);
  if (cardShot && cardShot.startsWith('data:image')) (await import('node:fs')).writeFileSync('/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/flag-card.jpg', Buffer.from(cardShot.split(',')[1], 'base64'));
  const places = await page.locator('.t-pop-share [data-sh-pick] option').allTextContents();
  const hereIs = await page.evaluate(() => window.tttLocale.country);
  const wantFirst = { JP: 'LINE', TW: 'LINE', TH: 'LINE' }[hereIs] || 'X';
  check('the share list offers X, Facebook, LINE, Instagram and TikTok (no WhatsApp or Telegram), ordered for the visitor\'s country', places.slice().sort().join() === 'Facebook,Instagram,LINE,TikTok,X' && places[0] === wantFirst, { hereIs, places });
  for (const [to, host, must] of [['line', 'social-plugins.line.me', 'lineit/share?url=']]) {
    await page.context().route('https://' + host + '/**', (r) => r.fulfill({ status: 200, body: 'ok' }));
    await page.locator('.t-pop-share [data-sh-pick]').selectOption(to);
    const w = page.waitForEvent('popup', { timeout: 6000 }).catch(() => null);
    await page.locator('.t-pop-share [data-sh-go]').click();
    const win = await w, u = win ? win.url() : '';
    check('Share to ' + to + ' opens its send window with the link', u.includes(host) && u.includes(must) && decodeURIComponent(u).includes(shareInfo.link), u);
    if (win) await win.close();
  }
  await page.locator('.t-pop-share [data-sh-pick]').selectOption('x');
  const popupWait = page.waitForEvent('popup', { timeout: 6000 }).catch(() => null);
  await page.route('https://twitter.com/**', (r) => r.fulfill({ status: 200, body: 'ok' }));
  await page.context().route('https://twitter.com/**', (r) => r.fulfill({ status: 200, body: 'ok' }));
  await page.locator('.t-pop-share [data-sh-go]').click();
  const xWin = await popupWait;
  const xUrl = xWin ? xWin.url() : '';
  check('Share to X opens the post window with the text and the link', /twitter\.com\/intent\/tweet\?text=/.test(xUrl) && decodeURIComponent(xUrl).includes(shareInfo.link), xUrl);
  if (xWin) await xWin.close();
  const recCode = shareInfo.link.split('/r/')[1];
  const cardRes = await page.evaluate((c) => fetch('/r/' + c + '/card.jpg').then(async (r) => ({ type: r.headers.get('content-type'), bytes: (await r.arrayBuffer()).byteLength, url: r.url })), recCode);
  check('the card picture was sent to the server for link previews', cardRes.type === 'image/jpeg' && cardRes.bytes > 15000 && /card\.jpg$/.test(cardRes.url), cardRes);
  const rv = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const rpage = await rv.newPage();
  await rpage.route('**/api/visitor', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ country: 'JP', languages: ['ja', 'en'] }) }));
  const rErrors = []; rpage.on('pageerror', (e) => rErrors.push(String(e)));
  await rpage.goto(BASE + '/r/' + recCode);
  await rpage.waitForFunction(() => { const i = document.querySelector('[data-rec-tools] [data-sh-img]'); return i && i.naturalWidth > 0; }, null, { timeout: 8000 }).catch(() => {});
  const recInfo = await rpage.evaluate(() => ({ head: document.querySelector('[data-rec="head"]').textContent, score: document.querySelector('[data-rec="score"]').textContent, play: document.querySelector('[data-rec-play]').getAttribute('href'), playText: document.querySelector('[data-rec-play]').textContent, og: document.querySelector('meta[property="og:image"]').content, title: document.title, facts: document.querySelector('[data-rec="facts"]').textContent, views: document.querySelector('[data-rec-views]').hidden, skin: document.querySelector('[data-rec-tools] [data-sh-tpls]').hidden && document.querySelector('[data-rec-tools] [data-sh-shop]').hidden, css: getComputedStyle(document.querySelector('.t-display')).fontFamily }));
  check('a visitor who opens the link sees the record and a Beat this button', recInfo.head === 'ADM holds #1 in 2048' && recInfo.score === gameScore.toLocaleString('en-US') && recInfo.play === 'game.html?g=number-merge&from=' + recCode && recInfo.playText === 'Beat this' && /\/r\/[a-z0-9]+\/card\.jpg\?v=/.test(recInfo.og) && /holds #1 in 2048/.test(recInfo.title) && /^Registered on /.test(recInfo.facts) && recInfo.views && recInfo.skin && /Bagel/.test(recInfo.css) && rErrors.length === 0, { ...recInfo, rErrors });
  await rpage.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/record-page.png', fullPage: true });
  const jp = await rpage.evaluate(() => ({ first: document.querySelector('[data-rec-tools] [data-sh-pick]').value, lang: document.documentElement.lang, country: document.documentElement.getAttribute('data-country'), loc: window.tttLocale.country + '/' + window.tttLocale.lang }));
  check('a visitor from Japan gets LINE first; the page language stays English until Japanese exists', jp.first === 'line' && jp.lang === 'en' && jp.country === 'JP' && jp.loc === 'JP/en', jp);
  const visTpl = await rpage.evaluate(() => ({ tpls: document.querySelector('[data-rec-tools] [data-sh-tpls]').hidden, shop: document.querySelector('[data-rec-tools] [data-sh-shop]').hidden }));
  check('a visitor on the record page gets no template row and no Gift Shop link', visTpl.tpls && visTpl.shop, visTpl);
  {
    const bc = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await bc.addCookies(await page.context().cookies());
    const bp = await bc.newPage();
    await bp.goto(BASE + '/gift-shop.html?back=' + recCode);
    await bp.waitForFunction(() => !document.querySelector('[data-shop-back]').hidden, null, { timeout: 8000 }).catch(() => {});
    const band = await bp.evaluate(() => { const b = document.querySelector('[data-shop-back]'); return { shown: !b.hidden, href: b.querySelector('a').getAttribute('href'), text: b.textContent }; });
    check('the Gift Shop opened from sharing shows a Back to sharing band that leads to the record\'s share tools', band.shown && band.href === '/r/' + recCode + '#share' && /Back to sharing/.test(band.text) && /2048 record: #\d+, [\d,]+ points\. It is saved/.test(band.text), band);
    await bp.goto(BASE + band.href);
    await bp.waitForFunction(() => { const t = document.querySelector('[data-rec-tools]'); return t && !t.hidden; }, null, { timeout: 8000 }).catch(() => {});
    await bp.waitForTimeout(400);
    const at = await bp.evaluate(() => { const r = document.querySelector('[data-rec-tools]').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
    check('Back to sharing lands on the record page with the share tools in view', at);
    await bp.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/share-back-record.png' });
    await bp.setViewportSize({ width: 390, height: 844 });
    await bp.goto(BASE + '/gift-shop.html?m=1&back=' + recCode);
    await bp.waitForFunction(() => !document.querySelector('[data-shop-back]').hidden, null, { timeout: 8000 }).catch(() => {});
    await bp.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/share-back-shop-phone.png' });
    await bp.goto(BASE + '/r/' + recCode + '?m=1#share');
    await bp.waitForFunction(() => { const t = document.querySelector('[data-rec-tools] [data-sh-tpls]'); return t && !t.hidden; }, null, { timeout: 8000 }).catch(() => {});
    await bp.waitForTimeout(500);
    await bp.screenshot({ path: '/tmp/claude-0/-home-claude/199caad4-aefc-5cb5-a411-08d6018b07aa/scratchpad/share-record-phone.png', fullPage: true });
    await bc.close();
    await rpage.goto(BASE + '/gift-shop.html?back=' + recCode);
    await rpage.waitForTimeout(800);
    check('a visitor gets no Back to sharing band for someone else\'s record', await rpage.evaluate(() => document.querySelector('[data-shop-back]').hidden));
    await rpage.goto(BASE + '/r/' + recCode);
    await rpage.waitForSelector('[data-rec-play]:not([hidden])', { timeout: 8000 }).catch(() => {});
  }
  await rpage.locator('[data-rec-play]').click();
  await rpage.waitForSelector('iframe[data-game-frame][data-ready]', { timeout: 10000 }).catch(() => {});
  check('Beat this opens the game', /game\.html\?g=number-merge&from=/.test(rpage.url()) || /game\?g=number-merge&from=/.test(rpage.url()), rpage.url());
  await rv.close();
  await page.goto(BASE + '/r/' + recCode);
  await page.waitForFunction(() => !document.querySelector('[data-rec-views]').hidden, null, { timeout: 8000 }).catch(() => {});
  check('the owner sees how often the link was opened', /Your link was opened \d+ times?\./.test(await page.locator('[data-rec-views]').textContent()) && (await page.locator('[data-rec-play]').textContent()) === 'Play again', await page.locator('[data-rec-views]').textContent());
  await page.goto(BASE + '/my-records');
  await page.waitForFunction((c) => !!document.querySelector('a[href="r/' + c + '"]'), recCode, { timeout: 8000 }).catch(() => {});
  check('Your records has no avatar tile at the top', (await page.locator('section[data-acct-in] .t-face').count()) === 0);
  check('Your records links Share your rank to the record page', (await page.locator('a[href="r/' + recCode + '"]').count()) >= 1);
  await page.goto(BASE + '/game?g=number-merge');
  await page.waitForSelector('iframe[data-game-frame][data-ready]', { timeout: 10000 }).catch(() => {});
  await page.evaluate(() => { const f = document.querySelector('iframe[data-game-frame]'); f.contentWindow.postMessage({ source: 'tagthetop-site', type: 'noop' }, '*'); });
  const fr2 = page.frames().find((f) => /\/games\/2048\//.test(f.url()));
  await fr2.evaluate(() => window.TagTheTop.gameOver(12, { maxTile: 4 }));
  await page.waitForTimeout(400);
  await page.locator('form[data-popup] button', { hasText: 'Try again' }).first().click();
  await page.waitForTimeout(900);
  const round2 = await fr2.evaluate(() => ({ score: document.querySelector('.score-container').firstChild.textContent, msg: getComputedStyle(document.querySelector('.game-message')).display }));
  check('Try again starts a new round in the game and closes the popup', round2.score === '0' && round2.msg === 'none' && !(await page.locator('form[data-popup]').isVisible()), round2);
  await fr2.evaluate(() => window.TagTheTop.gameOver(64, { maxTile: 8 }));
  await page.waitForTimeout(300);
  check('any game can open the popup with one SDK call', await page.locator('form[data-popup]').isVisible() && /\b64\b/.test(await page.locator('form[data-popup]').textContent()));
  // ---- an open game with gaps in its checklist can still be saved ----
  await page.goto(BASE + '/admin-game.html?id=g_number-merge');
  await page.waitForFunction(() => document.querySelector('form[data-gform] [name="title"], [data-gform] [name="title"]')?.value === '2048', null, { timeout: 6000 }).catch(() => {});
  await page.locator('[name="blurb"]').fill('Join the tiles, reach 2048');
  await page.locator('[data-savelive]').click();
  await page.waitForURL(/admin(\.html)?$/, { timeout: 8000 }).catch(() => {});
  const g2048 = await page.evaluate(() => fetch('/api/games/number-merge').then((r) => r.json()));
  check('Save changes works on an open game that has not finished its checklist', g2048.game.blurb === 'Join the tiles, reach 2048' && g2048.game.status === 'live' && g2048.game.buildUrl === '/games/2048/', { url: page.url(), game: g2048.game });
  check('no script errors', errors.length === 0, errors);
  // ---- country: Account shows it and can hide it ----
  await page.goto(BASE + '/account.html'); await page.waitForTimeout(1200);
  const nowText = (await page.locator('[data-acct-country]').textContent()).trim();
  await page.locator('[data-acct-pref="hideCountry"]').check(); await page.locator('[data-acct-save]').click(); await page.waitForTimeout(900);
  await page.goto(BASE + '/game.html?g=number-merge'); await page.waitForTimeout(1500);
  const hiddenLook = await page.evaluate(() => { const h = [...document.querySelectorAll('h2')].find((x) => /ranking$/.test(x.textContent)); const row = [...h.parentElement.parentElement.children].find((d) => d.children.length === 5 && /^#1/.test(d.textContent.trim())); const f = row.children[1].querySelector('img.t-nat'); return { cc: f && f.getAttribute('data-cc'), alt: f && f.alt, me: null }; });
  hiddenLook.me = (await page.evaluate(() => fetch('/api/me').then((r) => r.json()))).member.hideCountry;
  check('Account shows the country and Hide your country turns the flag into the question mark', nowText.length > 1 && nowText !== 'Not known yet' && hiddenLook.me === true && hiddenLook.cc === 'zz' && hiddenLook.alt === 'Country not shown', { nowText, hiddenLook });
  await page.evaluate(() => fetch('/api/me', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ hideCountry: false }) }));
  // ---- signed-in pages draw at once, without flashing the signed-out view ----
  await page.goto(BASE + '/index.html'); await page.waitForTimeout(800);
  await page.route('**/api/me', async (r) => { await new Promise((ok) => setTimeout(ok, 1500)); r.continue(); });
  await page.goto(BASE + '/my-records'); await page.waitForTimeout(400);
  const early = await page.evaluate(() => ({ out: document.querySelector('[data-acct-out]').hidden, inn: !document.querySelector('[data-acct-in]').hidden, user: [...document.querySelectorAll('.t-user')].some((e) => !e.hidden), guest: [...document.querySelectorAll('.t-guest')].some((e) => !e.hidden) }));
  check('Your records shows the signed-in view before the server answers', early.out && early.inn && early.user && !early.guest, early);
  await page.unroute('**/api/me');
  await page.evaluate(() => fetch('/api/auth/logout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }));
  await page.goto(BASE + '/my-records'); await page.waitForTimeout(1200);
  const stale = await page.evaluate(() => ({ out: !document.querySelector('[data-acct-out]').hidden, note: localStorage.getItem('ttt-signed-in') }));
  check('a stale note is corrected by the server and removed', stale.out && stale.note === null, stale);
  await page.goto(BASE + '/my-records'); await page.waitForTimeout(300);
  check('after that the signed-out view comes first', await page.evaluate(() => !document.querySelector('[data-acct-out]').hidden));
  check('no page or game asked Google Fonts or jsDelivr for a font', fontHosts.length === 0, fontHosts.slice(0, 3));
  await browser.close();
} catch (err) { failed++; console.error(err); } finally { try { process.kill(-server.pid); } catch {} }
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
