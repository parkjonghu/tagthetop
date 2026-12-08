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
  check('Apple button hidden while not set up', !(await page.locator('.t-auth [data-auth-provider="Apple"]').isVisible()));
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
  check('no script errors', errors.length === 0, errors);
  await browser.close();
} catch (err) { failed++; console.error(err); } finally { try { process.kill(-server.pid); } catch {} }
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
