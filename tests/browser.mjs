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
const server = spawn('npx', ['wrangler', 'dev', '--port', String(PORT), '--local'], { stdio: 'ignore', detached: true });
try {
  for (let i = 0; i < 120; i++) { await new Promise((r) => setTimeout(r, 500)); if (await fetch(BASE + '/api/health').then((r) => r.ok, () => false)) break; }
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route('https://accounts.google.com/**', (r) => r.abort());
  await page.goto(BASE + '/');
  await page.waitForTimeout(500);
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
  await page.setInputFiles('[data-acct-file]', { name: 'p.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64') });
  await page.waitForTimeout(400);
  await page.locator('[data-acct-save]').click();
  await page.waitForFunction(() => document.querySelector('[data-acct-status]').textContent === 'Saved', null, { timeout: 5000 }).catch(() => {});
  check('account saved', (await page.locator('[data-acct-status]').textContent()) === 'Saved');
  await page.reload();
  await page.waitForTimeout(600);
  const me = await page.evaluate(() => fetch('/api/me').then((r) => r.json()));
  check('saved values come back after reload', (await page.inputValue('#acct-initials')) === 'K2M' && me.member.newGames === true && /^\/api\/photos\//.test(me.member.photoUrl || ''), me);
  check('photo shown from the server', /api\/photos/.test(await page.locator('[data-acct-picture] [data-acct-photo]').evaluate((el) => el.style.backgroundImage)));

  await page.locator('details.t-menu summary').first().click();
  await page.locator('[data-auth-logout]').first().click();
  await page.waitForTimeout(400);
  check('logged out', (await page.evaluate(() => fetch('/api/me').then((r) => r.json()))).member === null && await page.locator('.t-guest').first().isVisible());

  await page.goto(BASE + '/');
  await page.locator('[data-auth-open="login"]').first().click();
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
  const link = page.locator('a[href^="game.html?g=jump-runner"]').first();
  check('home links point at each game', (await page.locator('a[href^="game.html?g="]').count()) >= 6 && (await link.count()) === 1);
  await link.click();
  await page.waitForFunction(() => document.title.startsWith('Jump Runner'), null, { timeout: 5000 }).catch(() => {});
  check('game page shows the chosen game', (await page.title()) === 'Jump Runner on TagTheTop' && (await page.locator('h1').first().textContent()) === '#1 in Jump Runner' && /Jump Runner ranking/.test(await page.locator('section h2').first().textContent()));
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
  await page.waitForTimeout(3200); // the server wants a few seconds of play
  await page.evaluate(() => window.tagTheTop.gameOver(4200));
  check('popup compares with this game, not the sample', /First record in this game/.test(await page.locator('form[data-popup]').textContent()));
  await page.fill('form[data-popup] input[maxlength="20"]', 'catch me');
  await page.locator('form[data-popup] [data-register]').click();
  await page.waitForFunction(() => document.querySelector('form[data-popup] [data-register]').textContent === 'Registered', null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(700);
  const heroText = await page.locator('section[aria-label$="Hall of Fame"]').textContent();
  check('registered score takes the throne on the page', /K2M/.test(heroText) && /4,200/.test(heroText) && /catch me/.test(heroText) && /You hold the throne/.test(heroText), heroText.replace(/\s+/g, ' ').slice(0, 300));
  await page.locator('form[data-popup] button[aria-label="Close"]').click();
  await page.goto(BASE + '/game.html?g=brick-breaker');
  await page.waitForFunction(() => document.title.startsWith('Brick Breaker'), null, { timeout: 5000 }).catch(() => {});
  check('another game has its own board', (await page.locator('h1').first().textContent()) === '#1 in Brick Breaker' && /The throne is empty/.test(await page.locator('section[aria-label$="Hall of Fame"]').textContent()));
  await page.goto(BASE + '/game.html?g=jump-runner#game-over=99');
  await page.waitForTimeout(800);
  check('score preview by address is for admins only', !(await page.locator('form[data-popup]').isVisible()));
  check('draft game has no page', await page.goto(BASE + '/game.html?g=no-such-game').then(() => page.waitForURL(/index\.html|\/$/, { timeout: 4000 }).then(() => true, () => false)));
  // ---- board size and account deletion ----
  await page.goto(BASE + '/game.html?g=brick-breaker');
  await page.waitForFunction(() => document.title.startsWith('Brick Breaker'), null, { timeout: 5000 }).catch(() => {});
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
  check('Keep my account closes the dialog', !(await page.locator('[data-leave]').isVisible()));
  await page.locator('[data-acct-leave-open]').click();
  await page.locator('[data-leave-form] input[name="sure"]').check();
  await page.locator('[data-leave-form] button[type="submit"]').click();
  await page.waitForURL(/index\.html|\/$/, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(500);
  check('account deleted and signed out', (await page.evaluate(() => fetch('/api/me').then((r) => r.json()))).member === null && await page.locator('.t-guest').first().isVisible());
  const after = await page.evaluate(() => fetch('/api/games/jump-runner/ranking').then((r) => r.json()));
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
  check('no script errors', errors.length === 0, errors);
  await browser.close();
} catch (err) { failed++; console.error(err); } finally { try { process.kill(-server.pid); } catch {} }
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
