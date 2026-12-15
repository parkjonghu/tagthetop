// End-to-end check against a local server with a fresh local database.
//   npm test
import { spawn, execSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';
import { verifyIdToken } from '../server/src/lib/oidc.js';

const PORT = 8799;
const BASE = `http://localhost:${PORT}`;
let passed = 0, failed = 0;
const check = (name, ok, detail) => {
  if (ok) { passed++; console.log(`  ok   ${name}`); }
  else { failed++; console.log(`  FAIL ${name}${detail !== undefined ? ' -> ' + JSON.stringify(detail) : ''}`); }
};

// A browser: keeps its own cookie.
function browser() {
  let cookie = '';
  return async function call(method, path, body, headers = {}) {
    const res = await fetch(BASE + path, {
      method,
      headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), origin: BASE, ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0].endsWith('=') ? '' : set.split(';')[0];
    const type = res.headers.get('content-type') || '';
    return { status: res.status, body: type.includes('json') ? await res.json() : await res.arrayBuffer() };
  };
}

async function join(call, email, initials) {
  const start = await call('POST', '/api/auth/email/start', { email });
  const verify = await call('POST', '/api/auth/email/verify', { email, code: start.body.devCode });
  if (verify.body.needsProfile) return call('POST', '/api/auth/signup', { signupTicket: verify.body.signupTicket, initials });
  return verify;
}

async function main() {
  // ---------- sign-up ----------
  console.log('sign-up and log-in');
  check('health', (await browser()('GET', '/api/health')).body.ok === true);
  const page = await fetch(BASE + '/');
  check('pages are served', page.status === 200 && (await page.text()).includes('TagTheTop'));

  const ann = browser();
  check('guest has no member', (await ann('GET', '/api/me')).body.member === null);
  check('bad email refused', (await ann('POST', '/api/auth/email/start', { email: 'nope' })).status === 400);
  const start = await ann('POST', '/api/auth/email/start', { email: 'Ann@Example.test' });
  check('code requested', start.status === 200 && /^\d{6}$/.test(start.body.devCode), start.body);
  check('second code too soon', (await ann('POST', '/api/auth/email/start', { email: 'ann@example.test' })).status === 429);
  const wrong = await ann('POST', '/api/auth/email/verify', { email: 'ann@example.test', code: start.body.devCode === '000000' ? '000001' : '000000' });
  check('wrong code counts down', wrong.status === 400 && wrong.body.error.triesLeft === 4, wrong.body);
  const verify = await ann('POST', '/api/auth/email/verify', { email: 'ann@example.test', code: start.body.devCode });
  check('new address needs a profile', verify.body.needsProfile === true && !!verify.body.signupTicket, verify.body);
  check('code cannot be reused', (await ann('POST', '/api/auth/email/verify', { email: 'ann@example.test', code: start.body.devCode })).status === 400);
  check('bad initials refused', (await ann('POST', '/api/auth/signup', { signupTicket: verify.body.signupTicket, initials: 'a!' })).status === 400);
  check('forged ticket refused', (await ann('POST', '/api/auth/signup', { signupTicket: verify.body.signupTicket + 'x', initials: 'ANN' })).status === 400);
  const signed = await ann('POST', '/api/auth/signup', { signupTicket: verify.body.signupTicket, initials: 'an1', newGames: true });
  check('account created', signed.status === 201 && signed.body.member.initials === 'AN1' && signed.body.member.role === 'member', signed.body);
  const meAnn = await ann('GET', '/api/me');
  check('stays signed in', meAnn.body.member?.initials === 'AN1' && meAnn.body.member.methods[0] === 'email' && meAnn.body.member.newGames === true, meAnn.body);
  check('ticket cannot make a second account', (await browser()('POST', '/api/auth/signup', { signupTicket: verify.body.signupTicket, initials: 'ZZZ' })).status === 409);

  const bob = browser();
  await join(bob, 'bob@example.test', 'BOB');
  const boss = browser();
  const bossJoin = await join(boss, 'admin@example.test', 'ADM');
  check('listed address becomes admin', bossJoin.body.member.role === 'admin', bossJoin.body);

  const other = browser();
  const s2 = await other('POST', '/api/auth/email/start', { email: 'tries@example.test' });
  let last;
  for (let i = 0; i < 5; i++) last = await other('POST', '/api/auth/email/verify', { email: 'tries@example.test', code: s2.body.devCode === '111111' ? '222222' : '111111' });
  check('five wrong tries lock the code', last.status === 429, last.body);
  check('right code after lock refused', (await other('POST', '/api/auth/email/verify', { email: 'tries@example.test', code: s2.body.devCode })).status === 429);

  check('request from another site refused', (await ann('PATCH', '/api/me', { initials: 'XXX' }, { origin: 'https://evil.example' })).status === 403);
  check('unknown path is 404', (await ann('GET', '/api/nothing')).status === 404);

  // ---------- admin: games ----------
  console.log('admin');
  check('guest cannot open admin', (await browser()('GET', '/api/admin/games')).status === 401);
  check('member cannot open admin', (await ann('GET', '/api/admin/games')).status === 403);
  const dev = await boss('POST', '/api/admin/developers', { name: 'Pixel Works', contactEmail: 'hi@pixel.test' });
  check('developer added', dev.status === 201 && dev.body.developer.revenueSharePct === 60, dev.body);
  const draft = await boss('POST', '/api/admin/games', { title: 'Block Stack' });
  check('draft game added', draft.status === 201 && draft.body.game.slug === 'block-stack' && draft.body.game.status === 'draft', draft.body);
  const gid = draft.body.game.id;
  check('draft is not public', (await ann('GET', '/api/games/block-stack')).status === 404);
  const early = await boss('PATCH', `/api/admin/games/${gid}`, { status: 'live' });
  check('cannot open an unfinished game', early.status === 400 && early.body.error.missing.length === 6, early.body);
  const open = await boss('PATCH', `/api/admin/games/${gid}`, {
    genreId: 'arcade', developerId: dev.body.developer.id, thumbUrl: 'https://cdn.test/t.png', buildUrl: 'https://games.test/block/',
    controls: 'Arrow keys', reviewAbove: 1000, minPlaySeconds: 0, status: 'live',
  });
  check('finished game opens', open.status === 200 && open.body.game.status === 'live' && open.body.game.publishedAt > 0, open.body);
  const gap = await boss('PATCH', `/api/admin/games/${gid}`, { controls: '', status: 'live' });
  check('an open game can be saved with a gap in the checklist', gap.status === 200 && gap.body.game.status === 'live' && !gap.body.game.controls, gap.body);
  const hideIt = await boss('PATCH', `/api/admin/games/${gid}`, { status: 'hidden' });
  check('a hidden game is off the site', hideIt.body.game.status === 'hidden' && (await ann('GET', '/api/games/block-stack')).status === 404, hideIt.body);
  const showIt = await boss('PATCH', `/api/admin/games/${gid}`, { status: 'live' });
  check('a game that was open before can be shown again with a gap in the checklist', showIt.status === 200 && showIt.body.game.status === 'live' && (await ann('GET', '/api/games/block-stack')).status === 200, showIt.body);
  const fresh = await boss('POST', '/api/admin/games', { title: 'Never Open', status: 'hidden' });
  const freshOpen = await boss('PATCH', `/api/admin/games/${fresh.body.game.id}`, { status: 'live' });
  check('a game that was never open still needs the whole checklist', freshOpen.status === 400 && freshOpen.body.error.code === 'not_ready', freshOpen.body);
  await boss('PATCH', `/api/admin/games/${gid}`, { controls: 'Arrow keys' });
  const slow = await boss('POST', '/api/admin/games', {
    title: 'Block Stack', genreId: 'puzzle', developerId: dev.body.developer.id, thumbUrl: '/t.png', buildUrl: 'https://games.test/b2/',
    controls: 'Mouse', reviewAbove: 100, rankOrder: 'low', scoreUnit: 'sec', status: 'new',
  });
  check('same title gets its own address', slow.body.game.slug === 'block-stack-2', slow.body);
  const list = await ann('GET', '/api/games');
  check('public list shows open games', list.body.games.length === 2 && list.body.genres.length === 4, list.body);
  check('filter by genre', (await ann('GET', '/api/games?genre=puzzle')).body.games.length === 1);
  check('search by name', (await ann('GET', '/api/games?q=stack')).body.games.length === 2 && (await ann('GET', '/api/games?q=zzz')).body.games.length === 0);

  const png1 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
  check('home has no settings at first', (await ann('GET', '/api/home')).body.home === null);
  check('members cannot upload pictures', (await ann('POST', '/api/admin/images', { dataUrl: png1 })).status === 403);
  const pic = await boss('POST', '/api/admin/images', { dataUrl: png1, purpose: 'slide' });
  const picGet = await ann('GET', pic.body.url);
  check('admin uploads a picture and anyone can load it', pic.status === 201 && /^\/api\/images\//.test(pic.body.url) && picGet.status === 200 && picGet.body.byteLength > 50, pic.body);
  const homeCfg = { slides: [{ on: true, head: 'Hello', img: pic.body.url }, { on: false, head: 'Off' }], auto: 8, perPage: 12, sort: 'played', banners: { home: { type: 'image', img: pic.body.url, href: 'https://x.test' } } };
  check('embedded pictures are refused in settings', (await boss('PUT', '/api/admin/home', { home: { ...homeCfg, slides: [{ on: true, head: 'x', img: png1 }] } })).status === 400);
  const badLink = await boss('PUT', '/api/admin/home', { home: { ...homeCfg, slides: [{ head: 'a', href: 'javascript:alert(1)' }, { head: 'b', href: 'hall-of-fame.html' }, { head: 'c', href: 'https://example.test/x' }, { head: 'd', href: 'vbscript:x' }] } });
  check('a slide button cannot carry a script link', badLink.status === 200 && badLink.body.home.slides.map((sl) => sl.href).join() === '#games,hall-of-fame.html,https://example.test/x,#games', badLink.body.home && badLink.body.home.slides);
  const vis = await browser()('GET', '/api/visitor', undefined, { 'accept-language': 'ko-KR,ko;q=0.9,en;q=0.8' });
  check('the visitor endpoint gives the country and browser languages', vis.status === 200 && 'country' in vis.body && vis.body.languages.join() === 'ko-kr,ko,en', vis.body);
  const crossSite = await fetch(BASE + '/api/auth/logout', { method: 'POST', headers: { 'sec-fetch-site': 'cross-site', 'content-type': 'application/json' }, body: '{}' });
  check('a request marked as coming from another site is refused', crossSite.status === 403);
  const pageHead = await fetch(BASE + '/');
  const gameHead = await fetch(BASE + '/games/2048/');
  check('pages forbid framing by other sites and MIME guessing', /frame-ancestors 'self'/.test(pageHead.headers.get('content-security-policy') || '') && pageHead.headers.get('x-content-type-options') === 'nosniff', [...pageHead.headers]);
  check('game files are always sandboxed', /sandbox allow-scripts allow-pointer-lock/.test(gameHead.headers.get('content-security-policy') || ''), gameHead.headers.get('content-security-policy'));
  check('settings need at least one slide', (await boss('PUT', '/api/admin/home', { home: { ...homeCfg, slides: [] } })).status === 400);
  check('settings take 6 slides at most', (await boss('PUT', '/api/admin/home', { home: { ...homeCfg, slides: Array.from({ length: 7 }, () => ({ head: 'x' })) } })).status === 400);
  check('members cannot save settings', (await ann('PUT', '/api/admin/home', { home: homeCfg })).status === 403);
  const homePut = await boss('PUT', '/api/admin/home', { home: homeCfg });
  const homeGet = await ann('GET', '/api/home');
  check('home settings saved and served to everyone', homePut.status === 200 && homeGet.body.home.perPage === 12 && homeGet.body.home.slides[0].img === pic.body.url && homeGet.body.home.banners.home.href === 'https://x.test', homeGet.body);
  check('every saved slide is shown and old date fields are dropped', homeGet.body.home.slides.length === 2 && homeGet.body.home.slides.every((sl) => sl.on === true && !('from' in sl)), homeGet.body.home.slides);
  // Pages and Ads (2026-12-15): every option is checked; unknown values fall back to the default and unknown keys are dropped.
  const opts = await boss('PUT', '/api/admin/home', { home: { ...homeCfg,
    slides: [{ head: 'A', tagOn: false, btnOn: 'yes', pc: 'top', phone: 'center', ink: 'light' }, { head: 'B', pc: 'sideways', ink: 'red' }],
    live: { on: false, rows: '8', which: 'first', phone: false, extra: 1 }, game: { rows: 999, msgLen: 99, simBy: 'genre', simCount: '6' },
    hof: { top: 'live', order: 'reign', countryRows: '0' }, shop: { heroItems: ['avatar_ninja', 'bad id', 'skin_neon', 'avatar_champ', 'avatar_astro'], heroTitle: 'Buy now!!' },
    ads: { code: '<script>ad()</script>', every: 0, noBuyers: true }, banners: { home: { type: 'image', img: pic.body.url, href: 'http://plain.test' }, shop: { type: 'off', phone: false }, nowhere: { type: 'image' } },
    secret: 'dropped' } });
  const ob = opts.body.home || {};
  check('slide options keep valid choices and fall back to the defaults', opts.status === 200 && ob.slides[0].tagOn === false && ob.slides[0].btnOn === true && ob.slides[0].pc === 'top' && ob.slides[0].phone === 'center' && ob.slides[0].ink === 'light' && ob.slides[1].pc === 'middle' && ob.slides[1].ink === 'dark', ob.slides);
  check('page options are checked against their lists and ranges', ob.live.on === false && ob.live.rows === 8 && ob.live.which === 'first' && ob.live.phone === false && !('extra' in ob.live) && ob.game.rows === 10 && ob.game.msgLen === 40 && ob.game.simCount === 6 && ob.hof.top === 'live' && ob.hof.countryRows === 0 && ob.shop.heroTitle === 'New avatars' && ob.shop.heroItems.join() === 'avatar_ninja,skin_neon,avatar_champ' && ob.strip.on === true, ob);
  check('ads: one network code, rounds at least 1, banner links only over https, unknown places and keys dropped', ob.ads.code === '<script>ad()</script>' && ob.ads.every === 1 && ob.ads.noBuyers === true && ob.banners.home.href === '' && ob.banners.shop.type === 'off' && ob.banners.shop.phone === false && !('nowhere' in ob.banners) && ob.banners.member.type === 'network' && !('secret' in ob), ob.banners);
  const recentMax = await ann('GET', '/api/records/recent?limit=20&max=1');
  check('recent records can be limited to the ones holding #1', recentMax.status === 200 && recentMax.body.records.every((r) => r.rank === 1));
  const one = await boss('PUT', '/api/admin/home', { home: { ...homeCfg, slides: [{ head: 'Only one', from: '2026-01-01' }] } });
  check('a single slide can be saved', one.status === 200 && one.body.home.slides.length === 1 && one.body.home.slides[0].head === 'Only one', one.body);

  // gift shop
  const shopGuest = await browser()('GET', '/api/shop');
  check('shop lists skins and avatars; no pack (not sold yet), stamps or name plates', shopGuest.status === 200 && shopGuest.body.items.filter((i) => i.kind === 'skin').length === 6 && shopGuest.body.items.filter((i) => i.kind === 'stamp').length === 0 && shopGuest.body.items.filter((i) => i.kind === 'avatar').length === 3 && shopGuest.body.items.filter((i) => i.kind === 'pack').length === 0 && shopGuest.body.signedIn === false, shopGuest.body);
  check('only the free skin is owned at first', shopGuest.body.items.filter((i) => i.owned).map((i) => i.id).join() === 'skin_classic');
  check('guests cannot buy or see items', (await browser()('POST', '/api/shop/orders', { itemId: 'skin_neon' })).status === 401 && (await browser()('GET', '/api/me/items')).status === 401);
  const buyTry = await ann('POST', '/api/shop/orders', { itemId: 'skin_neon' });
  check('buying says it is not open yet', buyTry.status === 503 && buyTry.body.error.code === 'shop_closed', buyTry.body);
  check('unknown item cannot be bought', (await ann('POST', '/api/shop/orders', { itemId: 'nope' })).status === 404);
  const mine0 = await ann('GET', '/api/me/items');
  check('a member starts with the Classic skin in use', mine0.status === 200 && mine0.body.items.length === 1 && mine0.body.using.skin === 'skin_classic' && !('stamp' in mine0.body.using) && mine0.body.purchases.length === 0, mine0.body);
  check('an item that is not owned cannot be used', (await ann('PUT', '/api/me/items', { skin: 'skin_neon' })).status === 403);
  check('a stamp cannot be used as a skin', (await ann('PUT', '/api/me/items', { skin: 'stamp_gg' })).status === 400);
  check('a stamp cannot be bought any more', (await ann('POST', '/api/shop/orders', { itemId: 'stamp_gg' })).status === 404);
  check('the free skin can be chosen', (await ann('PUT', '/api/me/items', { skin: 'skin_classic' })).status === 200);
  check('stamps can no longer be put on the card', (await ann('PUT', '/api/me/items', { stamp: 'stamp_gg' })).status === 400);
  check('list follows the saved order', (await ann('GET', '/api/games')).body.sort === 'popular');
  await boss('PUT', '/api/admin/home', { home: null });
  check('back to defaults clears the settings', (await ann('GET', '/api/home')).body.home === null);

  // ---------- scores ----------
  console.log('scores and rankings');
  const guest = browser();
  const play1 = await guest('POST', '/api/games/block-stack/plays', { version: '1.0.0', mode: 'classic', other: 'ignored' });
  check('guest can start a play', play1.status === 201 && !!play1.body.playId);
  check('guest cannot register a score', (await guest('POST', '/api/records', { playId: play1.body.playId, score: 500 })).status === 401);
  const r1 = await ann('POST', '/api/records', { playId: play1.body.playId, score: 500, message: '  beat   this\n if you can, it is long ', extra: { maxTile: 64, won: false, 'bad key': 1, nested: { a: 1 }, note: 'x'.repeat(80) } });
  check('member registers after logging in', r1.status === 201 && r1.body.rank === 1 && r1.body.personalBest === true && r1.body.record.message === 'beat this if you can', r1.body);
  const kept = (await boss('GET', '/api/admin/records?game=block-stack')).body.records.find((r) => r.id === r1.body.record.id);
  check('the game version, mode and round facts are kept with the record', !!kept && kept.gameVersion === '1.0.0' && kept.mode === 'classic' && kept.extra.maxTile === 64 && kept.extra.won === false && !('bad key' in kept.extra) && !('nested' in kept.extra) && kept.extra.note.length === 40, kept);
  check('a play can still start without any game details', (await guest('POST', '/api/games/block-stack/plays')).status === 201);
  // record page and share picture
  const code1 = r1.body.record.code;
  const byCode = await browser()('GET', `/api/records/code/${code1}`);
  check('a record has a short code and can be read by it', /^[a-z0-9]{10}$/.test(code1) && byCode.status === 200 && byCode.body.record.score === 500 && byCode.body.record.rankAt === 1 && byCode.body.record.rankNow === 1 && byCode.body.record.look.skin === 'classic' && byCode.body.record.mine === false && byCode.body.record.views === undefined, byCode.body);
  check('the owner is told the record is theirs', (await ann('GET', `/api/records/code/${code1}`)).body.record.mine === true);
  const pageRes = await fetch(BASE + `/r/${code1}`, { headers: { 'user-agent': 'Mozilla/5.0 test' } });
  const pageHtml = await pageRes.text();
  check('the record page carries the link-preview tags', pageRes.status === 200 && pageHtml.includes('<meta property="og:title" content="AN1 holds #1 in Block Stack with 500">') && pageHtml.includes(`/r/${code1}/card.jpg`) && pageHtml.includes('summary_large_image') && pageHtml.includes('"score":500') && !pageHtml.includes('__RECORD__'), pageHtml.slice(0, 600));
  const noPage = await fetch(BASE + '/r/zzzzzzzzzz');
  check('an unknown record link is a 404 page', noPage.status === 404 && (await noPage.text()).includes('Record not found'));
  const jpg = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/yQALCAABAAEBAREA/8wABgAQEAX/2gAIAQEAAD8A0s8g/9k=';
  const noCard = await fetch(BASE + `/r/${code1}/card.jpg`, { redirect: 'manual' });
  check('without a card the default picture is used', noCard.status === 302 && /share-default\.jpg$/.test(noCard.headers.get('location')));
  check('only the owner can set the card picture', (await browser()('PUT', `/api/records/${r1.body.record.id}/card`, { dataUrl: jpg })).status === 401 && (await boss('PUT', `/api/records/${r1.body.record.id}/card`, { dataUrl: jpg })).status === 403);
  check('the card must be a JPG', (await ann('PUT', `/api/records/${r1.body.record.id}/card`, { dataUrl: png1 })).status === 400);
  const putCard = await ann('PUT', `/api/records/${r1.body.record.id}/card`, { dataUrl: jpg, look: 'classic||AN1|1' });
  const gotCard = await fetch(BASE + `/r/${code1}/card.jpg`);
  check('the owner sets the card and the link serves it', putCard.status === 200 && gotCard.status === 200 && gotCard.headers.get('content-type') === 'image/jpeg' && (await gotCard.arrayBuffer()).byteLength > 100);
  const seen = (await ann('GET', `/api/records/code/${code1}`)).body.record;
  check('page opens are counted for the owner, and the card look is remembered', seen.views === 1 && seen.cardLook === 'classic||AN1|1' && seen.hasCard === true, seen);
  await fetch(BASE + `/r/${code1}`, { headers: { 'user-agent': 'facebookexternalhit/1.1' } });
  check('link-preview robots are not counted', (await ann('GET', `/api/records/code/${code1}`)).body.record.views === 1);
  // country flags: kept on the record, hidden everywhere when the member asks, still visible to the admin
  const here = vis.body.country;
  const flagsOf = async () => ({
    board: (await guest('GET', '/api/games/block-stack/ranking')).body.records[0].country,
    recent: (await guest('GET', '/api/records/recent')).body.records.find((x) => x.id === r1.body.record.id).country,
    hall: (await guest('GET', '/api/hall-of-fame')).body.games.find((x) => x.slug === 'block-stack').top[0].country,
    champ: (await guest('GET', '/api/games/block-stack')).body.game.champion.country,
    page: (await guest('GET', `/api/records/code/${code1}`)).body.record.country,
    mine: (await ann('GET', '/api/me/records')).body.records.find((x) => x.id === r1.body.record.id).country,
  });
  const shown = await flagsOf();
  check('a record carries the country it was registered from', here && Object.values(shown).every((x) => x === here) && r1.body.record.country === here, shown);
  const hid = await ann('PATCH', '/api/me', { hideCountry: true });
  const hidden = await flagsOf();
  check('a member can hide the country on every board and page', hid.body.member.hideCountry === true && Object.values(hidden).every((x) => x === null), hidden);
  const adminSees = (await boss('GET', '/api/admin/records?game=block-stack')).body.records.find((x) => x.id === r1.body.record.id);
  check('the admin still sees the real country, marked hidden', adminSees.country === here && adminSees.countryHidden === true, adminSees);
  await ann('PATCH', '/api/me', { hideCountry: false });
  const cr = (await guest('GET', `/api/rankings/countries?cc=${here}`)).body;
  const mineC = cr.countries.find((c) => c.country === here);
  check('country rankings count thrones, top 5 spots and players', !!mineC && mineC.place >= 1 && mineC.thrones >= 1 && mineC.spots >= 1 && mineC.players >= 1, cr);
  check('a country lists its best record in each game with the world rank', cr.best && cr.best.country === here && cr.best.records.length >= 1 && cr.best.records.every((r) => r.rank >= 1 && r.country === here && r.game.slug), cr.best);
  await ann('PATCH', '/api/me', { hideCountry: true });
  const crHidden = (await guest('GET', `/api/rankings/countries?cc=${here}`)).body;
  const annGone = !crHidden.best.records.some((r) => r.id === r1.body.record.id);
  await ann('PATCH', '/api/me', { hideCountry: false });
  check('a member who hides the country is left out of the country rankings', annGone, crHidden);
  check('showing it again brings the flags back', Object.values(await flagsOf()).every((x) => x === here));
  check('a play can say which record link it came from', (await guest('POST', '/api/games/block-stack/plays', { from: code1 })).status === 201);
  const fixUrl = `/api/records/${r1.body.record.id}/message`;
  const keyBefore = (await ann('GET', `/api/records/code/${code1}`)).body.record.lookKey;
  check('only the owner can fix a message', (await guest('PUT', fixUrl, { message: 'x' })).status === 401 && (await bob('PUT', fixUrl, { message: 'x' })).status === 404);
  const fixedMsg = await ann('PUT', fixUrl, { message: '  beat   this,\n fixed  ' });
  const afterFix = (await ann('GET', `/api/records/code/${code1}`)).body.record;
  check('right after registering, the owner can fix the message; score and rank stay', fixedMsg.status === 200 && fixedMsg.body.record.message === 'beat this, fixed' && afterFix.message === 'beat this, fixed' && afterFix.score === 500 && afterFix.rankNow === 1 && afterFix.lookKey !== keyBefore, { fixedMsg: fixedMsg.body, afterFix });
  // The longest message and the link preview picture follow the admin (Pages): 30 characters, then the site picture.
  await boss('PUT', '/api/admin/home', { home: { slides: [{ head: 'x' }], game: { msgLen: 30 }, record: { preview: 'site' } } });
  const longFix = await ann('PUT', fixUrl, { message: 'a'.repeat(28) + ' b c' });
  const sitePic = await (await fetch(BASE + '/r/' + code1)).text();
  check('a message can be as long as the admin allows', longFix.status === 200 && longFix.body.record.message === 'a'.repeat(28) + ' b', longFix.body);
  check('link previews can use the site picture instead of the rank card', /og:image" content="[^"]*\/share-default\.jpg"/.test(sitePic) && !/card\.jpg/.test(sitePic.split('og:image')[1] || ''));
  await boss('PUT', '/api/admin/home', { home: null });
  const cardPic = await (await fetch(BASE + '/r/' + code1)).text();
  check('by default link previews show the rank card', /og:image" content="[^"]*\/r\/[a-z0-9]+\/card\.jpg/.test(cardPic));
  await ann('PUT', fixUrl, { message: 'beat this if you can' });
  check('one score per play', (await ann('POST', '/api/records', { playId: play1.body.playId, score: 900 })).status === 409);
  check('made-up play refused', (await ann('POST', '/api/records', { playId: 'nope', score: 900 })).status === 400);
  check('negative and fractional scores refused', (await ann('POST', '/api/records', { playId: 'x', score: -1 })).status === 400 && (await ann('POST', '/api/records', { playId: 'x', score: 1.5 })).status === 400);

  const play2 = await bob('POST', '/api/games/block-stack/plays');
  check("someone else's play refused", (await ann('POST', '/api/records', { playId: play2.body.playId, score: 999 })).status === 403);
  const r2 = await bob('POST', '/api/records', { playId: play2.body.playId, score: 700, message: 'gg' });
  check('higher score takes first place', r2.body.rank === 1, r2.body);
  const play3 = await ann('POST', '/api/games/block-stack/plays');
  const r3 = await ann('POST', '/api/records', { playId: play3.body.playId, score: 100 });
  check('lower score is kept but is not the best', r3.status === 201 && r3.body.personalBest === false, r3.body);
  let board = await ann('GET', '/api/games/block-stack/ranking');
  check('board lists one best score per member', board.body.total === 2 && board.body.records.map((r) => r.score).join() === '700,500' && board.body.mine.rank === 2, board.body);

  const play4 = await ann('POST', '/api/games/block-stack/plays');
  const r4 = await ann('POST', '/api/records', { playId: play4.body.playId, score: 5000 });
  check('score beyond the limit waits for review', r4.body.record.status === 'review' && r4.body.rank === null, r4.body);
  check('held score is not on the board', (await ann('GET', '/api/games/block-stack/ranking')).body.records[0].score === 700);
  const queue = await boss('GET', '/api/admin/records?status=review');
  check('admin sees the review queue', queue.body.total === 1 && queue.body.records[0].score === 5000, queue.body);
  await boss('PATCH', `/api/admin/records/${r4.body.record.id}`, { status: 'public' });
  board = await ann('GET', '/api/games/block-stack/ranking');
  check('approved score goes to the top', board.body.records[0].score === 5000 && board.body.total === 2 && board.body.mine.rank === 1, board.body);
  await boss('PATCH', `/api/admin/records/${r4.body.record.id}`, { status: 'removed' });
  board = await ann('GET', '/api/games/block-stack/ranking');
  check('removed score falls back to the previous best', board.body.records.map((r) => r.score).join() === '700,500', board.body);

  const playS = await ann('POST', '/api/games/block-stack-2/plays');
  check('score sent too fast refused', (await ann('POST', '/api/records', { playId: playS.body.playId, score: 50 })).body.error?.code === 'too_fast');
  await boss('PATCH', `/api/admin/games/${slow.body.game.id}`, { minPlaySeconds: 0 });
  const l1 = await ann('POST', '/api/records', { playId: playS.body.playId, score: 150 });
  const playT = await bob('POST', '/api/games/block-stack-2/plays');
  const l2 = await bob('POST', '/api/records', { playId: playT.body.playId, score: 120 });
  check('lower-is-better game ranks the other way', l1.body.rank === 1 && l2.body.rank === 1 && (await ann('GET', '/api/games/block-stack-2/ranking')).body.records[0].score === 120, [l1.body, l2.body]);
  const playU = await bob('POST', '/api/games/block-stack-2/plays');
  check('too-good time waits for review', (await bob('POST', '/api/records', { playId: playU.body.playId, score: 20 })).body.record.status === 'review');

  const hof = await ann('GET', '/api/hall-of-fame');
  check('hall of fame lists the top of each game', hof.body.games.length === 2 && hof.body.games.find((g) => g.slug === 'block-stack').top[0].score === 700 && hof.body.games[0].genre.name, hof.body);
  const mine = await ann('GET', '/api/me/records?sort=newest&limit=10');
  check('my records', mine.body.total === 3 && mine.body.records.find((r) => r.score === 500).rank === 2 && mine.body.records.find((r) => r.score === 100).rank === null, mine.body);
  check('my records search', (await ann('GET', '/api/me/records?q=zzz')).body.total === 0 && (await ann('GET', '/api/me/records?best=1')).body.total === 2);

  // ---------- reports and member actions ----------
  console.log('reports and member actions');
  check('cannot report own record', (await bob('POST', `/api/records/${r2.body.record.id}/report`, { reason: 'message' })).status === 400);
  check('report filed', (await ann('POST', `/api/records/${r2.body.record.id}/report`, { reason: 'message', note: 'rude' })).status === 201);
  check('same report is not doubled', (await ann('POST', `/api/records/${r2.body.record.id}/report`, { reason: 'message' })).body.already === true);
  const reports = await boss('GET', '/api/admin/reports');
  check('admin sees the report', reports.body.reports.length === 1 && reports.body.reports[0].record.message === 'gg', reports.body);
  await boss('PATCH', `/api/admin/records/${r2.body.record.id}`, { messageHidden: true });
  board = await ann('GET', '/api/games/block-stack/ranking');
  check('hidden message is not served', board.body.records[0].score === 700 && board.body.records[0].message === null, board.body);
  check('report settled', (await boss('GET', '/api/admin/reports')).body.reports.length === 0 && (await boss('GET', '/api/admin/reports?status=actioned')).body.reports.length === 1);

  const members = await boss('GET', '/api/admin/members?q=bob');
  const bobId = members.body.members[0]?.id;
  check('admin finds a member', members.body.total === 1 && members.body.members[0].records === 3 && members.body.members[0].methods[0] === 'email', members.body);
  check('reason is required', (await boss('PATCH', `/api/admin/members/${bobId}`, { status: 'muted' })).status === 400);
  await boss('PATCH', `/api/admin/members/${bobId}`, { status: 'muted', reason: 'Rude messages', days: 7 });
  const playM = await bob('POST', '/api/games/block-stack/plays');
  const rM = await bob('POST', '/api/records', { playId: playM.body.playId, score: 800, message: 'hello' });
  check('muted member scores without a message', rM.status === 201 && rM.body.record.message === null && rM.body.muted === true, rM.body);
  await boss('PATCH', `/api/admin/members/${bobId}`, { status: 'suspended', reason: 'Cheating' });
  check('suspension signs the member out', (await bob('GET', '/api/me')).body.member === null);
  const bobBack = await join(bob, 'bob@example.test', 'BOB');
  check('suspended member can log in and sees why', bobBack.body.member?.status === 'suspended' && bobBack.body.member.statusReason === 'Cheating', bobBack.body);
  const playX = await bob('POST', '/api/games/block-stack/plays');
  check('suspended member cannot register a score', (await bob('POST', '/api/records', { playId: playX.body.playId, score: 10 })).status === 403);
  await boss('PATCH', `/api/admin/members/${bobId}`, { status: 'active' });
  check('lifted', (await bob('GET', '/api/me')).body.member.status === 'active');
  const detail = await boss('GET', `/api/admin/members/${bobId}`);
  check('member history is kept', detail.body.history.map((h) => h.action).join() === 'member.lift,member.suspend,member.mute', detail.body.history);
  check('admin cannot restrict own account', (await boss('PATCH', `/api/admin/members/${bossJoin.body.member.id}`, { status: 'suspended', reason: 'x' })).status === 400);

  // ---------- account ----------
  console.log('account');
  const upd = await ann('PATCH', '/api/me', { initials: 'ann', alerts: false, updatePastRecords: false });
  check('account saved, earlier records kept when asked', upd.body.member.initials === 'ANN' && upd.body.member.alerts === false && upd.body.recordsUpdated === 0, upd.body);
  check('bad initials not saved', (await ann('PATCH', '/api/me', { initials: 'toolong' })).status === 400);
  // avatars: 18 free ones (Bravo and Brava first), paid ones only when owned; photos can no longer be uploaded
  const pick = await ann('PATCH', '/api/me', { avatar: 'owl' });
  check('free avatar saved', pick.status === 200 && pick.body.member.avatar === 'owl', pick.body);
  check('Bravo and Brava, the hand-drawn ones, are free', (await ann('PATCH', '/api/me', { avatar: 'bravo' })).body.member.avatar === 'bravo' && (await ann('PATCH', '/api/me', { avatar: 'brava' })).body.member.avatar === 'brava');
  await ann('PATCH', '/api/me', { avatar: 'owl' });
  check('unknown avatar refused', (await ann('PATCH', '/api/me', { avatar: 'nope' })).status === 400);
  check('paid avatar refused until owned', (await ann('PATCH', '/api/me', { avatar: 'champ' })).status === 403);
  const meAv = (await ann('GET', '/api/me')).body.member;
  check('account says which paid avatars are owned', meAv.avatar === 'owl' && Array.isArray(meAv.avatarsOwned) && meAv.avatarsOwned.length === 0, meAv);
  const avRow = (await ann('GET', '/api/games/block-stack/ranking')).body.records.find((r) => r.score === 500);
  check('the board row carries the avatar', avRow && avRow.avatar === 'owl', avRow);
  const avRec = (await ann('GET', '/api/records/code/' + avRow.code)).body.record;
  check('the record page card uses the avatar', avRec.look.avatar === 'owl' && /\|owl\.t$/.test(avRec.lookKey), avRec);
  check('the card has no flag: its look key leaves the country out', /^nf\|/.test(avRec.lookKey) && avRec.lookKey.split('|').length === 6, avRec.lookKey);
  check('photo upload is gone', (await ann('PUT', '/api/me/photo', { dataUrl: 'data:image/png;base64,iVBO' })).status === 404);
  const shopAv = (await ann('GET', '/api/shop')).body.items.filter((i) => i.kind === 'avatar');
  check('Gift Shop sells the paid avatars', shopAv.map((i) => i.slug).join() === 'champ,astro,ninja' && shopAv.every((i) => i.price === 99 && !i.owned), shopAv);
  check('avatar back to the initials tile', (await ann('PATCH', '/api/me', { avatar: null })).body.member.avatar === null);
  await ann('PATCH', '/api/me', { avatar: 'owl' });
  await ann('POST', '/api/auth/logout');
  check('logged out', (await ann('GET', '/api/me')).body.member === null);
  const back = await join(ann, 'ann@example.test', 'ZZZ');
  check('logging in again finds the same account', back.status === 200 && back.body.member.initials === 'ANN' && !back.body.created, back.body);
  check('old record keeps its initials', (await ann('GET', '/api/games/block-stack/ranking')).body.records.find((r) => r.score === 500).initials === 'AN1');
  const ren = await bob('PATCH', '/api/me', { initials: 'B0B' });
  const renBoard = await bob('GET', '/api/games/block-stack/ranking');
  check('new initials reach earlier records by default', ren.body.recordsUpdated === 4 && renBoard.body.records.find((r) => r.score === 800).initials === 'B0B', [ren.body, renBoard.body.records]);
  check('account deleted', (await ann('DELETE', '/api/me')).status === 200 && (await ann('GET', '/api/me')).body.member === null);
  board = await bob('GET', '/api/games/block-stack/ranking');
  check('deleted account leaves the board', board.body.total === 1 && board.body.records[0].score === 800, board.body);
  const again = await join(ann, 'ann@example.test', 'NEW');
  check('deleted address can sign up fresh', again.status === 201 && again.body.created === true && again.body.member.initials === 'NEW', again.body);
  const log = await boss('GET', '/api/admin/log?limit=200');
  check('admin log has every change', log.body.log.length === 23 && log.body.log.every((l) => l.admin === 'admin@example.test'), log.body.log.length);
  const ov = await boss('GET', '/api/admin/overview');
  check('overview counts', ov.body.openGames === 2 && ov.body.inReview === 1 && ov.body.openReports === 0, ov.body);

  // ---------- visit counts without cookies ----------
  console.log('traffic');
  const UA1 = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
  const UA2 = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
  const before = (await boss('GET', '/api/admin/traffic?days=1')).body;
  const visitor = browser();
  const h1 = await visitor('POST', '/api/hit', { path: '/', ref: 'https://t.co/abc' }, { 'user-agent': UA1 });
  await visitor('POST', '/api/hit', { path: '/game?g=block-stack', ref: 'http://localhost:8799/' }, { 'user-agent': UA1 });
  await visitor('POST', '/api/hit', { path: '/r/abcdefghij', ref: '' }, { 'user-agent': UA2 });
  await visitor('POST', '/api/hit', { path: '/', ref: '' }, { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' });
  await visitor('POST', '/api/hit', { path: '/admin', ref: '' }, { 'user-agent': UA1 });
  await boss('POST', '/api/hit', { path: '/', ref: '' }, { 'user-agent': UA1 });
  const tr = await boss('GET', '/api/admin/traffic?days=1');
  const T2 = tr.body.totals, T1 = before.totals;
  const pv = (k) => (tr.body.pages.find((p) => p.key === k) || {}).n || 0;
  check('a page view is counted, a visitor once a day per browser, bots, admin pages and admins are not', h1.status === 204 && T2.visitors - T1.visitors === 2 && T2.pageviews - T1.pageviews === 3 && pv('game:block-stack') >= 1 && pv('record') >= 1 && !tr.body.pages.some((p) => /admin/.test(p.key)), { T1, T2, pages: tr.body.pages });
  check('visitors are counted by source, country and device', tr.body.sources.some((s) => s.key === 't.co') && tr.body.sources.some((s) => s.key === 'shared record') && tr.body.devices.some((d) => d.key === 'mobile') && tr.body.devices.some((d) => d.key === 'desktop') && tr.body.countries.length >= 1, tr.body);
  check('traffic has one bar per day and the game starts counted', tr.body.perDay.length === 1 && T2.plays > 0 && (await boss('GET', '/api/admin/traffic?days=30')).body.perDay.length === 30, { perDay: tr.body.perDay, plays: T2.plays });
  check('only admins can read traffic', (await visitor('GET', '/api/admin/traffic')).status === 401 && (await ann('GET', '/api/admin/traffic')).status === 403);

  // ---------- Google / Apple token check (no network: keys are made here) ----------
  console.log('Google / Apple token check');
  const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const jwk = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'k1' };
  const b64 = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');
  const token = async (claims, kid = 'k1') => {
    const head = `${b64({ alg: 'RS256', kid })}.${b64(claims)}`;
    const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, new TextEncoder().encode(head));
    return `${head}.${Buffer.from(sig).toString('base64url')}`;
  };
  const cfg = { issuers: ['https://accounts.google.com'], jwksUrl: 'x', audience: 'client-1' };
  const jwks = async () => [jwk];
  const t = Math.floor(Date.now() / 1000);
  const good = { iss: 'https://accounts.google.com', aud: 'client-1', sub: 'u1', email: 'a@b.test', email_verified: true, exp: t + 600, iat: t };
  const rejects = async (p) => { try { await p; return false; } catch { return true; } };
  check('valid token accepted', (await verifyIdToken(await token(good), cfg, jwks)).sub === 'u1');
  check('token for another app refused', await rejects(verifyIdToken(await token({ ...good, aud: 'other' }), cfg, jwks)));
  check('token from another issuer refused', await rejects(verifyIdToken(await token({ ...good, iss: 'https://evil.test' }), cfg, jwks)));
  check('expired token refused', await rejects(verifyIdToken(await token({ ...good, exp: t - 600 }), cfg, jwks)));
  const [h, , s] = (await token(good)).split('.');
  check('altered token refused', await rejects(verifyIdToken(`${h}.${b64({ ...good, sub: 'u2' })}.${s}`, cfg, jwks)));
  check('unsigned token refused', await rejects(verifyIdToken(`${b64({ alg: 'none', kid: 'k1' })}.${b64(good)}.`, cfg, jwks)));
  check('unknown key refused', await rejects(verifyIdToken(await token(good, 'k2'), cfg, jwks)));
  check('not set up means refused', await rejects(verifyIdToken(await token(good), { ...cfg, audience: '' }, jwks)));
  const unset = await browser()('POST', '/api/auth/oidc/google', { idToken: await token(good) });
  check('unconfirmed Google token is refused by the server', unset.status === 401 || unset.status === 503, unset.body);

  // ---------- contact page ----------
  console.log('contact');
  const cGuest = browser();
  const cIp = { 'cf-connecting-ip': '203.0.113.7' };
  const cSent = await cGuest('POST', '/api/contact', { topic: 'question', subject: '  Changing   initials ', email: 'Reader@Example.test', message: 'How do I change my initials?', page: '/gift-shop.html' }, cIp);
  check('a guest can send a message', cSent.status === 201, cSent.body);
  check('a message needs an email, a topic, a subject and a few words', (await cGuest('POST', '/api/contact', { topic: 'nope', subject: 'Hi', email: 'a@b.test', message: 'long enough text' }, cIp)).body.error.code === 'bad_topic'
    && (await cGuest('POST', '/api/contact', { topic: 'question', subject: 'Hi', email: 'nope', message: 'long enough text' }, cIp)).body.error.code === 'bad_email'
    && (await cGuest('POST', '/api/contact', { topic: 'question', subject: 'Hi', email: 'a@b.test', message: 'short' }, cIp)).body.error.code === 'too_short'
    && (await cGuest('POST', '/api/contact', { topic: 'question', subject: 'Hi', email: 'a@b.test', message: 'x'.repeat(2001) }, cIp)).body.error.code === 'too_long'
    && (await cGuest('POST', '/api/contact', { topic: 'question', subject: '   ', email: 'a@b.test', message: 'long enough text' }, cIp)).body.error.field === 'subject'
    && (await cGuest('POST', '/api/contact', { topic: 'question', subject: 'y'.repeat(121), email: 'a@b.test', message: 'long enough text' }, cIp)).body.error.code === 'too_long');
  const cBot = await cGuest('POST', '/api/contact', { topic: 'question', email: 'bot@spam.test', message: 'buy cheap things now', website: 'http://spam.test' }, cIp);
  check('a form filled in by a bot looks sent but is not kept', cBot.status === 201);
  await boss('POST', '/api/contact', { topic: 'game', subject: 'My puzzle game', email: 'dev@studio.test', message: 'I would like to add my puzzle game.' }, { 'cf-connecting-ip': '203.0.113.8' });
  for (let i = 0; i < 4; i++) await cGuest('POST', '/api/contact', { topic: 'problem', subject: 'Bug ' + i, email: 'reader@example.test', message: 'Message number ' + i + ' about a bug.' }, cIp);
  const cFlood = await cGuest('POST', '/api/contact', { topic: 'problem', subject: 'Again', email: 'reader@example.test', message: 'One message too many.' }, cIp);
  check('one connection can send 5 messages an hour', cFlood.status === 429, cFlood.body);
  check('messages are for admins only', (await cGuest('GET', '/api/admin/messages')).status === 401 && (await ann('GET', '/api/admin/messages')).status === 403);
  const cInbox = await boss('GET', '/api/admin/messages');
  const cFirst = cInbox.body.messages.find((m) => m.message === 'How do I change my initials?');
  const cBoss = cInbox.body.messages.find((m) => m.topic === 'game');
  check('admins see new messages, newest first, with the sender', cInbox.body.counts.new === 6 && cInbox.body.messages.length === 6 && cFirst && cFirst.email === 'reader@example.test' && cFirst.page === '/gift-shop.html' && cFirst.topicName === 'Question' && cFirst.subject === 'Changing initials'
    && cBoss && cBoss.member && cBoss.member.initials === 'ADM' && !cInbox.body.messages.some((m) => m.email === 'bot@spam.test') && !('ip_hash' in cFirst) && !('ipHash' in cFirst), cInbox.body.counts);
  check('an admin marks a message done and it leaves the new list', (await boss('PATCH', '/api/admin/messages/' + cFirst.id, { status: 'done' })).status === 200
    && (await boss('GET', '/api/admin/messages')).body.counts.new === 5 && (await boss('GET', '/api/admin/messages?status=done')).body.messages[0].id === cFirst.id);
  const cTarget = (await boss('GET', '/api/admin/messages')).body.messages.find((m) => m.topic === 'game');
  check('the admin list says whether replies can be sent and where answers go', (await boss('GET', '/api/admin/messages')).body.mail.on === true && (await boss('GET', '/api/admin/messages')).body.mail.replyTo === 'admin@example.test');
  check('only admins reply, to a real address', (await ann('POST', '/api/admin/messages/' + cTarget.id + '/reply', { body: 'Hi', replyTo: 'me@x.test' })).status === 403
    && (await boss('POST', '/api/admin/messages/' + cTarget.id + '/reply', { body: 'Hi', replyTo: 'nope' })).body.error.field === 'replyTo'
    && (await boss('POST', '/api/admin/messages/' + cTarget.id + '/reply', { body: '  ', replyTo: 'me@x.test' })).body.error.field === 'reply');
  const cReply = await boss('POST', '/api/admin/messages/' + cTarget.id + '/reply', { body: 'Thanks! Send us the game link.', replyTo: 'Owner@Example.test' });
  const cAfter = (await boss('GET', '/api/admin/messages?status=done')).body;
  const cDone = cAfter.messages.find((m) => m.id === cTarget.id);
  check('a reply is sent, kept under the message, and the message moves to Done', cReply.status === 201 && cDone && cDone.replies.length === 1 && cDone.replies[0].body === 'Thanks! Send us the game link.' && cDone.replies[0].replyTo === 'owner@example.test' && cDone.replies[0].admin === 'ADM', cReply.body);
  check('the reply address is remembered for the next reply', cAfter.mail.replyTo === 'owner@example.test');
  const cNew = (await boss('GET', '/api/admin/messages')).body.messages.map((m) => m.id);
  const cBulk = await boss('POST', '/api/admin/messages/bulk', { ids: cNew.slice(0, 2), status: 'hold' });
  const cHeld = (await boss('GET', '/api/admin/messages?status=hold')).body;
  check('several messages go on hold at once', cBulk.status === 200 && cBulk.body.changed === 2 && cHeld.messages.length === 2 && cHeld.counts.hold === 2, cBulk.body);
  await boss('PATCH', '/api/admin/messages/' + cNew[0], { status: 'trash' });
  const cTrash = (await boss('GET', '/api/admin/messages?status=trash')).body;
  check('Delete moves a message to Trash, out of the other lists', cTrash.messages.length === 1 && cTrash.messages[0].id === cNew[0] && cTrash.counts.hold === 1 && cTrash.trashDays === 30
    && !(await boss('GET', '/api/admin/messages?status=all')).body.messages.some((m) => m.id === cNew[0]));
  await boss('POST', '/api/admin/messages/bulk', { ids: [cNew[0]], status: 'restore' });
  check('Restore puts it back where it was', (await boss('GET', '/api/admin/messages?status=hold')).body.messages.some((m) => m.id === cNew[0]) && (await boss('GET', '/api/admin/messages?status=trash')).body.counts.trash === 0);
  check('bulk needs real choices', (await boss('POST', '/api/admin/messages/bulk', { ids: [], status: 'done' })).status === 400 && (await boss('POST', '/api/admin/messages/bulk', { ids: cNew, status: 'gone' })).status === 400
    && (await ann('POST', '/api/admin/messages/bulk', { ids: cNew, status: 'done' })).status === 403);

}

// ---------- start a clean local server, run, stop ----------
rmSync('.wrangler/state', { recursive: true, force: true });
execSync('npx wrangler d1 migrations apply tagthetop --local', { stdio: 'ignore' });
// The API checks build their own games, so start from an empty catalogue.
execSync('npx wrangler d1 execute tagthetop --local --command "DELETE FROM games; DELETE FROM developers;"', { stdio: 'ignore' });
const server = spawn('npx', ['wrangler', 'dev', '--port', String(PORT), '--local', '--infer-origin-from-routes=false'], { stdio: ['ignore', 'pipe', 'pipe'], detached: true });
let serverLog = '';
server.stdout.on('data', (d) => { serverLog += d; });
server.stderr.on('data', (d) => { serverLog += d; });
const stop = () => { try { process.kill(-server.pid); } catch { /* already gone */ } };
try {
  let up = false;
  for (let i = 0; i < 120 && !up; i++) {
    await new Promise((r) => setTimeout(r, 500));
    up = await fetch(BASE + '/api/health').then((r) => r.ok, () => false);
  }
  if (!up) throw new Error('server did not start\n' + serverLog.slice(-2000));
  await main();
} catch (err) {
  failed++;
  console.error(err);
  console.error(serverLog.slice(-3000));
} finally {
  stop();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
