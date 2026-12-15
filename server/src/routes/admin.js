// Admin: games, developers, home page settings, records, reports, members. Every change is logged.
import { cleanPages, cleanSlide, cleanBanners, PAGE_DEFAULTS } from '../lib/pages.js';
import { now, uid, json, readJson, fail, cleanText, cleanUrl, cleanEmail, intIn, logAdmin, b64urlDecode } from '../lib/core.js';
import { requireAdmin, endAllSessions } from '../lib/session.js';
import { readHome } from './games.js';
import { recomputeBest } from './records.js';
import { eraseMember } from './auth.js';

const like = (q) => `%${q.replace(/[%_\\]/g, '\\$&')}%`;

// ---- games ----------------------------------------------------------------

const TOP = `FROM records r WHERE r.game_id = g.id AND r.is_best = 1 AND r.status = 'public'
    ORDER BY CASE WHEN g.rank_order = 'low' THEN r.score ELSE -r.score END, r.created_at LIMIT 1`;
const GAME_SELECT = `SELECT g.*, ge.name AS genre_name, d.name AS developer_name, d.contact_email AS developer_email,
  (SELECT r.initials ${TOP}) AS champ, (SELECT r.score ${TOP}) AS champ_score,
  (SELECT COUNT(*) FROM records r WHERE r.game_id = g.id AND r.status = 'public') AS record_count
  FROM games g LEFT JOIN genres ge ON ge.id = g.genre_id LEFT JOIN developers d ON d.id = g.developer_id`;

function adminGame(g) {
  return {
    id: g.id, slug: g.slug, title: g.title, genreId: g.genre_id, genreName: g.genre_name,
    developerId: g.developer_id, developerName: g.developer_name, description: g.description,
    controls: g.controls, thumbUrl: g.thumb_url, buildUrl: g.build_url, exclusive: !!g.exclusive,
    rankOrder: g.rank_order, scoreUnit: g.score_unit, reviewAbove: g.review_above,
    minPlaySeconds: g.min_play_seconds, status: g.status, sortOrder: g.sort_order, plays: g.plays,
    recordCount: g.record_count ?? 0, createdAt: g.created_at, updatedAt: g.updated_at, publishedAt: g.published_at,
    blurb: g.blurb, details: parseDetails(g.details), newUntil: g.new_until, developerEmail: g.developer_email,
    champ: g.champ || null, champScore: g.champ_score ?? null,
    missing: missingForPublish(g),
  };
}

function parseDetails(text) {
  try { return text ? JSON.parse(text) : {}; } catch { return {}; }
}

// The developer named in the game form: the one with that name, or a new one.
async function developerByName(env, admin, name, email) {
  const clean = cleanText(name, 80, { name: 'developer' });
  if (!clean) return null;
  const mail = email ? cleanEmail(email) : null;
  const t = now();
  const found = await env.DB.prepare('SELECT id, contact_email FROM developers WHERE name = ? COLLATE NOCASE').bind(clean).first();
  if (found) {
    if (mail && mail !== found.contact_email) await env.DB.prepare('UPDATE developers SET contact_email = ?, updated_at = ? WHERE id = ?').bind(mail, t, found.id).run();
    return found.id;
  }
  const id = uid();
  await env.DB.prepare('INSERT INTO developers (id, name, contact_email, created_at, updated_at) VALUES (?,?,?,?,?)').bind(id, clean, mail, t, t).run();
  await logAdmin(env, admin, 'developer.create', 'developer', id, { name: clean });
  return id;
}

// What still has to be filled in before a game can open.
function missingForPublish(g) {
  const missing = [];
  if (!g.title) missing.push('title');
  if (!g.genre_id) missing.push('genre');
  if (!g.thumb_url) missing.push('thumbnail');
  if (!g.build_url) missing.push('game link');
  if (!g.controls) missing.push('controls');
  if (g.review_above == null) missing.push('review limit');
  if (!g.developer_id) missing.push('developer');
  return missing;
}

function slugify(title) {
  return String(title).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'game';
}

async function freeSlug(env, wanted, exceptId) {
  let slug = wanted, n = 1;
  while (await env.DB.prepare('SELECT 1 FROM games WHERE slug = ? AND id != ?').bind(slug, exceptId || '').first()) slug = `${wanted}-${++n}`;
  return slug;
}

async function gameFields(env, admin, body, current) {
  const g = { ...current };
  if (body.genreName !== undefined && body.genreId === undefined) {
    const genre = await env.DB.prepare('SELECT id FROM genres WHERE name = ? COLLATE NOCASE').bind(String(body.genreName)).first();
    g.genre_id = genre ? genre.id : null;
  }
  if (body.developerName !== undefined) g.developer_id = await developerByName(env, admin, body.developerName, body.developerEmail);
  if (body.blurb !== undefined) g.blurb = cleanText(body.blurb, 120, { name: 'short description' });
  if (body.details !== undefined) {
    const text = JSON.stringify(body.details && typeof body.details === 'object' ? body.details : {});
    if (text.length > 8000 || text.includes('"data:')) fail(400, 'bad_details', 'The game details are too large.');
    g.details = text;
  }
  if (body.title !== undefined) g.title = cleanText(body.title, 80, { required: true, name: 'title' });
  if (body.genreId !== undefined) {
    g.genre_id = body.genreId || null;
    if (g.genre_id && !(await env.DB.prepare('SELECT 1 FROM genres WHERE id = ?').bind(g.genre_id).first())) fail(400, 'bad_genre', 'Choose a genre from the list.', { field: 'genre' });
  }
  if (body.developerId !== undefined) {
    g.developer_id = body.developerId || null;
    if (g.developer_id && !(await env.DB.prepare('SELECT 1 FROM developers WHERE id = ?').bind(g.developer_id).first())) fail(400, 'bad_developer', 'Choose a developer from the list.', { field: 'developer' });
  }
  if (body.description !== undefined) g.description = cleanText(body.description, 600, { name: 'description' });
  if (body.controls !== undefined) g.controls = cleanText(body.controls, 300, { name: 'controls' });
  if (body.thumbUrl !== undefined) g.thumb_url = cleanUrl(body.thumbUrl, 'thumbnail');
  if (body.buildUrl !== undefined) g.build_url = cleanUrl(body.buildUrl, 'game link');
  if (body.exclusive !== undefined) g.exclusive = body.exclusive ? 1 : 0;
  if (body.rankOrder !== undefined) g.rank_order = body.rankOrder === 'low' ? 'low' : 'high';
  if (body.scoreUnit !== undefined) g.score_unit = cleanText(body.scoreUnit, 12, { name: 'score unit' });
  if (body.reviewAbove !== undefined) {
    g.review_above = body.reviewAbove === null || body.reviewAbove === '' ? null : Number(body.reviewAbove);
    if (g.review_above !== null && (!Number.isInteger(g.review_above) || g.review_above < 0)) fail(400, 'bad_limit', 'The review limit must be a whole number.', { field: 'review limit' });
  }
  if (body.minPlaySeconds !== undefined) g.min_play_seconds = intIn(body.minPlaySeconds, 0, 3600, 3);
  if (body.sortOrder !== undefined) g.sort_order = intIn(body.sortOrder, -100000, 100000, 0);
  if (body.slug !== undefined && body.slug) g.slug = slugify(body.slug);
  if (body.status !== undefined) {
    if (!['draft', 'new', 'live', 'hidden'].includes(body.status)) fail(400, 'bad_status', 'Unknown status.');
    g.status = body.status;
  }
  return g;
}

export async function listGames({ env, request, url }) {
  await requireAdmin(env, request);
  const where = ['1=1'], binds = [];
  const status = url.searchParams.get('status');
  if (status) { where.push('g.status = ?'); binds.push(status); }
  const q = (url.searchParams.get('q') || '').trim();
  if (q) { where.push("g.title LIKE ? ESCAPE '\\'"); binds.push(like(q)); }
  const rows = await env.DB.prepare(`${GAME_SELECT} WHERE ${where.join(' AND ')} ORDER BY g.sort_order, g.created_at DESC`).bind(...binds).all();
  const genres = await env.DB.prepare('SELECT id, name, color FROM genres ORDER BY sort_order').all();
  return json({ games: rows.results.map(adminGame), genres: genres.results });
}

export async function getGame({ env, request, params }) {
  await requireAdmin(env, request);
  const g = await env.DB.prepare(`${GAME_SELECT} WHERE g.id = ?`).bind(params.id).first();
  if (!g) fail(404, 'not_found', 'That game was not found.');
  return json({ game: adminGame(g) });
}

async function saveGame(env, admin, body, current) {
  const t = now();
  const creating = !current;
  const g = await gameFields(env, admin, body, current || {
    id: uid(), status: 'draft', rank_order: 'high', min_play_seconds: 3, sort_order: 0, exclusive: 0, plays: 0, created_at: t,
  });
  if (!g.title) fail(400, 'missing', 'Enter the title.', { field: 'title' });
  g.slug = await freeSlug(env, g.slug || slugify(g.title), g.id);
  const opening = g.status === 'new' || g.status === 'live';
  // The checklist gates opening a game for the first time. A game that is already open, or was open
  // before and is only being shown again after hiding, can be saved with gaps, filled in a step at a time.
  const wasOpen = !!current && (current.status === 'new' || current.status === 'live');
  const wasPublished = !!current && !!current.published_at;
  if (opening) {
    const missing = missingForPublish(g);
    if (missing.length && !wasOpen && !wasPublished) fail(400, 'not_ready', `Fill these in before opening the game: ${missing.join(', ')}.`, { missing });
    if (!g.published_at) g.published_at = t;
  }
  // "New" lasts for the number of days set in the form.
  const days = Number(parseDetails(g.details).newDays) || 0;
  if (g.status === 'new' && (body.status === 'new' || !g.new_until)) g.new_until = days > 0 ? t + days * 86400 : null;
  // Shown again after hiding: "new" still counts from the first opening, not from today.
  if (g.status === 'new' && !wasOpen && wasPublished) g.new_until = days > 0 ? current.published_at + days * 86400 : null;
  if (g.status !== 'new') g.new_until = null;
  g.updated_at = t;
  await env.DB.prepare(
    `INSERT INTO games (id, slug, title, genre_id, developer_id, description, controls, thumb_url, build_url, exclusive,
       rank_order, score_unit, review_above, min_play_seconds, status, sort_order, plays, created_at, updated_at, published_at, blurb, details, new_until)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(id) DO UPDATE SET slug=excluded.slug, title=excluded.title, genre_id=excluded.genre_id,
       developer_id=excluded.developer_id, description=excluded.description, controls=excluded.controls,
       thumb_url=excluded.thumb_url, build_url=excluded.build_url, exclusive=excluded.exclusive,
       rank_order=excluded.rank_order, score_unit=excluded.score_unit, review_above=excluded.review_above,
       min_play_seconds=excluded.min_play_seconds, status=excluded.status, sort_order=excluded.sort_order,
       updated_at=excluded.updated_at, published_at=excluded.published_at,
       blurb=excluded.blurb, details=excluded.details, new_until=excluded.new_until`
  ).bind(g.id, g.slug, g.title, g.genre_id ?? null, g.developer_id ?? null, g.description ?? null, g.controls ?? null,
    g.thumb_url ?? null, g.build_url ?? null, g.exclusive, g.rank_order, g.score_unit ?? null, g.review_above ?? null,
    g.min_play_seconds, g.status, g.sort_order, g.plays, g.created_at, g.updated_at, g.published_at ?? null,
    g.blurb ?? null, g.details ?? null, g.new_until ?? null).run();
  await logAdmin(env, admin, creating ? 'game.create' : 'game.update', 'game', g.id, { title: g.title, status: g.status, changed: Object.keys(body) });
  const row = await env.DB.prepare(`${GAME_SELECT} WHERE g.id = ?`).bind(g.id).first();
  return json({ game: adminGame(row) }, creating ? 201 : 200);
}

export async function createGame({ env, request }) {
  const admin = await requireAdmin(env, request);
  return saveGame(env, admin, await readJson(request), null);
}

export async function updateGame({ env, request, params }) {
  const admin = await requireAdmin(env, request);
  const current = await env.DB.prepare('SELECT * FROM games WHERE id = ?').bind(params.id).first();
  if (!current) fail(404, 'not_found', 'That game was not found.');
  return saveGame(env, admin, await readJson(request), current);
}

// ---- developers -----------------------------------------------------------

const devView = (d) => ({ id: d.id, name: d.name, contactEmail: d.contact_email, revenueSharePct: d.revenue_share_pct, note: d.note, status: d.status, games: d.games ?? 0 });

export async function listDevelopers({ env, request }) {
  await requireAdmin(env, request);
  const rows = await env.DB.prepare('SELECT d.*, (SELECT COUNT(*) FROM games g WHERE g.developer_id = d.id) AS games FROM developers d ORDER BY d.name COLLATE NOCASE').all();
  return json({ developers: rows.results.map(devView) });
}

export async function saveDeveloper({ env, request, params }) {
  const admin = await requireAdmin(env, request);
  const body = await readJson(request);
  const t = now();
  const current = params.id ? await env.DB.prepare('SELECT * FROM developers WHERE id = ?').bind(params.id).first() : null;
  if (params.id && !current) fail(404, 'not_found', 'That developer was not found.');
  const d = current || { id: uid(), revenue_share_pct: 60, status: 'active', created_at: t };
  if (body.name !== undefined || !current) d.name = cleanText(body.name, 80, { required: true, name: 'name' });
  if (body.contactEmail !== undefined) d.contact_email = body.contactEmail ? cleanEmail(body.contactEmail) : null;
  if (body.revenueSharePct !== undefined) d.revenue_share_pct = intIn(body.revenueSharePct, 0, 100, 60);
  if (body.note !== undefined) d.note = cleanText(body.note, 500, { name: 'note' });
  if (body.status !== undefined) d.status = body.status === 'ended' ? 'ended' : 'active';
  await env.DB.prepare(
    `INSERT INTO developers (id, name, contact_email, revenue_share_pct, note, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)
     ON CONFLICT(id) DO UPDATE SET name=excluded.name, contact_email=excluded.contact_email,
       revenue_share_pct=excluded.revenue_share_pct, note=excluded.note, status=excluded.status, updated_at=excluded.updated_at`
  ).bind(d.id, d.name, d.contact_email ?? null, d.revenue_share_pct, d.note ?? null, d.status, d.created_at, t).run();
  await logAdmin(env, admin, current ? 'developer.update' : 'developer.create', 'developer', d.id, { name: d.name });
  return json({ developer: devView(d) }, current ? 200 : 201);
}

// ---- home page settings and pictures --------------------------------------

// Keeps plain values only: text, numbers, yes/no, lists and groups of those. Pictures are
// uploaded separately and referenced by address, so embedded "data:" pictures are refused.
function plain(value, depth = 0) {
  if (value === null || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string') {
    if (value.startsWith('data:')) fail(400, 'embedded_picture', 'Upload the picture first.');
    if (value.length > 4000) fail(400, 'too_long', 'One of the values is too long.');
    return value;
  }
  if (depth > 4) fail(400, 'too_deep', 'Those settings could not be read.');
  if (Array.isArray(value)) return value.slice(0, 20).map((v) => plain(v, depth + 1));
  if (typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value).slice(0, 40)) out[key.slice(0, 40)] = plain(value[key], depth + 1);
    return out;
  }
  return null;
}

export async function getHome({ env, request }) {
  await requireAdmin(env, request);
  return json({ home: await readHome(env) });
}

// body: { home: {...} } to save, or { home: null } to go back to the defaults.
export async function putHome({ env, request }) {
  const admin = await requireAdmin(env, request);
  const body = await readJson(request);
  if (body.home === null) {
    await env.DB.prepare("DELETE FROM settings WHERE key = 'home'").run();
    await logAdmin(env, admin, 'home.reset', 'settings', 'home', null);
    return json({ home: null });
  }
  if (!body.home || typeof body.home !== 'object' || Array.isArray(body.home)) fail(400, 'bad_settings', 'Those settings could not be read.');
  const value = plain(body.home);
  // 1 to 6 slides. Each one in the list is shown; a slide is taken off by deleting it.
  if (!Array.isArray(value.slides) || value.slides.length < 1) fail(400, 'no_slide', 'Keep at least one slide.');
  if (value.slides.length > 6) fail(400, 'too_many_slides', 'Use 6 slides at most.');
  value.slides = value.slides.map((s) => {
    const o = s && typeof s === 'object' ? s : {};
    // A slide button may go to a page of this site, a place on the page, or an https address. Nothing else (no script links).
    const href = String(o.href || '').trim();
    const okHref = /^(#[\w-]*|https:\/\/[^\s"'<>]+|\/?[\w][\w./?=&%-]*)$/.test(href) && !/^[a-z][a-z0-9+.-]*:/i.test(href.replace(/^https:/i, ''));
    return { on: true, tag: String(o.tag || ''), head: String(o.head || ''), text: String(o.text || ''), btn: String(o.btn || ''), href: okHref ? href : '#games', img: String(o.img || ''), ...cleanSlide(o) };
  });
  value.perPage = intIn(value.perPage, 3, 60, 18);
  value.auto = intIn(value.auto, 0, 60, 6);
  value.sort = ['listed', 'newest', 'played'].includes(value.sort) ? value.sort : 'listed';
  // Pages and Ads (lib/pages.js): every option checked against its list or range.
  Object.assign(value, cleanPages(value));
  value.banners = cleanBanners(value.banners);
  for (const k of Object.keys(value)) if (!['slides', 'perPage', 'auto', 'sort', 'banners'].includes(k) && !(k in PAGE_DEFAULTS)) delete value[k];
  const text = JSON.stringify(value);
  if (text.length > 60_000) fail(413, 'too_large', 'Those settings are too large.');
  const t = now();
  await env.DB.prepare(
    `INSERT INTO settings (key, value, updated_at, updated_by) VALUES ('home', ?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by`
  ).bind(text, t, admin.id).run();
  await logAdmin(env, admin, 'home.update', 'settings', 'home', null);
  return json({ home: value });
}

// body: { dataUrl, purpose }. Returns the address to use for the picture.
export async function uploadImage({ env, request }) {
  const admin = await requireAdmin(env, request);
  const body = await readJson(request, 1_700_000);
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(body.dataUrl || ''));
  if (!match) fail(400, 'bad_picture', 'Use a PNG, JPG or WebP picture.');
  const bytes = b64urlDecode(match[2].replace(/=+$/, ''));
  if (bytes.length > 1_200_000) fail(413, 'picture_too_large', 'That picture is too large. Use one under 1 MB.');
  const id = uid();
  await env.DB.prepare('INSERT INTO images (id, mime, data, bytes, purpose, created_by, created_at) VALUES (?,?,?,?,?,?,?)')
    .bind(id, match[1], bytes, bytes.length, cleanText(body.purpose, 20), admin.id, now()).run();
  return json({ url: `/api/images/${id}` }, 201);
}

// ---- records and reports --------------------------------------------------

export async function listRecords({ env, request, url }) {
  await requireAdmin(env, request);
  const where = ['1=1'], binds = [];
  const status = url.searchParams.get('status');
  if (status) { where.push('r.status = ?'); binds.push(status); }
  const game = url.searchParams.get('game');
  if (game) { where.push('g.slug = ?'); binds.push(game); }
  const member = url.searchParams.get('member');
  if (member) { where.push('r.member_id = ?'); binds.push(member); }
  const board = url.searchParams.get('board') === '1';
  if (board) where.push("((r.is_best = 1 AND r.status = 'public') OR r.status = 'removed')");
  if (url.searchParams.get('reported') === '1') where.push("EXISTS (SELECT 1 FROM reports p WHERE p.record_id = r.id AND p.status = 'open')");
  const limit = intIn(url.searchParams.get('limit'), 1, 100, 30);
  const offset = intIn(url.searchParams.get('offset'), 0, 1_000_000, 0);
  const rows = await env.DB.prepare(
    `SELECT r.*, g.slug, g.title, g.review_above, m.email, m.status AS member_status, m.hide_country,
       (SELECT COUNT(*) FROM reports p WHERE p.record_id = r.id AND p.status = 'open') AS open_reports
     FROM records r JOIN games g ON g.id = r.game_id JOIN members m ON m.id = r.member_id
     WHERE ${where.join(' AND ')} ORDER BY ${board ? "CASE WHEN g.rank_order = 'low' THEN r.score ELSE -r.score END, r.created_at" : 'r.created_at DESC'} LIMIT ? OFFSET ?`
  ).bind(...binds, limit, offset).all();
  const total = await env.DB.prepare(`SELECT COUNT(*) AS n FROM records r JOIN games g ON g.id = r.game_id WHERE ${where.join(' AND ')}`).bind(...binds).first();
  return json({
    total: total.n,
    records: rows.results.map((r) => ({
      id: r.id, score: r.score, initials: r.initials, message: r.message, messageHidden: !!r.message_hidden,
      status: r.status, best: !!r.is_best, at: r.created_at, openReports: r.open_reports,
      country: r.country || null, countryHidden: !!r.hide_country,   // the admin sees the real country
      gameVersion: r.game_version || null, mode: r.mode || null, extra: r.extra ? JSON.parse(r.extra) : null,
      game: { slug: r.slug, title: r.title, reviewAbove: r.review_above },
      member: { id: r.member_id, email: r.email, status: r.member_status },
    })),
  });
}

// body: { status?: 'public' | 'removed', messageHidden?: boolean }
export async function updateRecord({ env, request, params }) {
  const admin = await requireAdmin(env, request);
  const body = await readJson(request);
  const r = await env.DB.prepare('SELECT * FROM records WHERE id = ?').bind(params.id).first();
  if (!r) fail(404, 'not_found', 'That record was not found.');
  const status = body.status === undefined ? r.status : (['public', 'removed', 'review'].includes(body.status) ? body.status : fail(400, 'bad_status', 'Unknown status.'));
  const hidden = body.messageHidden === undefined ? r.message_hidden : (body.messageHidden ? 1 : 0);
  const t = now();
  await env.DB.batch([
    env.DB.prepare('UPDATE records SET status = ?, message_hidden = ?, updated_at = ? WHERE id = ?').bind(status, hidden, t, r.id),
    // Acting on a record settles the reports about it.
    env.DB.prepare("UPDATE reports SET status = ?, resolved_by = ?, resolved_at = ? WHERE record_id = ? AND status = 'open'")
      .bind(status === 'removed' || hidden ? 'actioned' : 'kept', admin.id, t, r.id),
  ]);
  await recomputeBest(env, r.game_id, r.member_id);
  await logAdmin(env, admin, 'record.update', 'record', r.id, { from: { status: r.status, hidden: !!r.message_hidden }, to: { status, hidden: !!hidden } });
  return json({ ok: true, status, messageHidden: !!hidden });
}

export async function listReports({ env, request, url }) {
  await requireAdmin(env, request);
  const status = url.searchParams.get('status') || 'open';
  const rows = await env.DB.prepare(
    `SELECT p.*, r.score, r.initials, r.message, r.message_hidden, r.status AS record_status, g.title, g.slug
     FROM reports p JOIN records r ON r.id = p.record_id JOIN games g ON g.id = r.game_id
     WHERE p.status = ? ORDER BY p.created_at DESC LIMIT 100`
  ).bind(status).all();
  return json({
    reports: rows.results.map((p) => ({
      id: p.id, reason: p.reason, note: p.note, status: p.status, at: p.created_at,
      record: { id: p.record_id, score: p.score, initials: p.initials, message: p.message, messageHidden: !!p.message_hidden, status: p.record_status, game: { slug: p.slug, title: p.title } },
    })),
  });
}

// ---- members --------------------------------------------------------------

const adminMember = (m) => ({
  id: m.id, initials: m.initials, email: m.email, photoUrl: m.photo_url, role: m.role, status: m.status,
  statusReason: m.status_reason, statusUntil: m.status_until, since: m.created_at, lastLoginAt: m.last_login_at,
  country: m.country, hideCountry: !!m.hide_country, records: m.records ?? undefined, methods: m.methods ? m.methods.split(',') : undefined,
  reports: m.reports ?? 0, thrones: m.thrones ?? 0,
});

const MEMBER_SELECT = `SELECT m.*,
  (SELECT COUNT(*) FROM records r WHERE r.member_id = m.id AND r.status != 'removed') AS records,
  (SELECT GROUP_CONCAT(provider) FROM member_identities i WHERE i.member_id = m.id) AS methods,
  (SELECT COUNT(*) FROM reports p JOIN records r ON r.id = p.record_id WHERE r.member_id = m.id AND p.status = 'open') AS reports,
  (SELECT COUNT(*) FROM records r JOIN games g ON g.id = r.game_id WHERE r.member_id = m.id AND r.is_best = 1 AND r.status = 'public'
     AND NOT EXISTS (SELECT 1 FROM records o WHERE o.game_id = r.game_id AND o.is_best = 1 AND o.status = 'public'
       AND (CASE WHEN g.rank_order = 'low' THEN o.score < r.score ELSE o.score > r.score END OR (o.score = r.score AND o.created_at < r.created_at)))) AS thrones
  FROM members m`;

export async function listMembers({ env, request, url }) {
  await requireAdmin(env, request);
  const where = ['1=1'], binds = [];
  const status = url.searchParams.get('status');
  if (status) { where.push('m.status = ?'); binds.push(status); } else where.push("m.status != 'deleted'");
  const q = (url.searchParams.get('q') || '').trim();
  if (q) { where.push("(m.initials LIKE ?1 ESCAPE '\\' OR m.email LIKE ?1 ESCAPE '\\')".replaceAll('?1', `?${binds.length + 1}`)); binds.push(like(q)); }
  const limit = intIn(url.searchParams.get('limit'), 1, 100, 30);
  const offset = intIn(url.searchParams.get('offset'), 0, 1_000_000, 0);
  const rows = await env.DB.prepare(`${MEMBER_SELECT} WHERE ${where.join(' AND ')} ORDER BY m.created_at DESC LIMIT ${limit} OFFSET ${offset}`).bind(...binds).all();
  const total = await env.DB.prepare(`SELECT COUNT(*) AS n FROM members m WHERE ${where.join(' AND ')}`).bind(...binds).first();
  return json({ total: total.n, members: rows.results.map(adminMember) });
}

export async function getMember({ env, request, params }) {
  await requireAdmin(env, request);
  const m = await env.DB.prepare(`${MEMBER_SELECT} WHERE m.id = ?`).bind(params.id).first();
  if (!m) fail(404, 'not_found', 'That member was not found.');
  const log = await env.DB.prepare("SELECT action, detail, created_at FROM admin_log WHERE target_type = 'member' AND target_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 20").bind(m.id).all();
  const recs = await env.DB.prepare(
    `SELECT r.score, r.message, r.message_hidden, g.title,
       1 + (SELECT COUNT(*) FROM records o WHERE o.game_id = r.game_id AND o.is_best = 1 AND o.status = 'public'
            AND (CASE WHEN g.rank_order = 'low' THEN o.score < r.score ELSE o.score > r.score END OR (o.score = r.score AND o.created_at < r.created_at))) AS rank
     FROM records r JOIN games g ON g.id = r.game_id
     WHERE r.member_id = ? AND r.is_best = 1 AND r.status = 'public' ORDER BY r.created_at DESC LIMIT 8`
  ).bind(m.id).all();
  return json({ member: adminMember(m), records: recs.results.map((r) => ({ game: r.title, rank: r.rank, score: r.score, message: r.message_hidden ? null : r.message })), history: log.results.map((l) => ({ action: l.action, detail: l.detail ? JSON.parse(l.detail) : null, at: l.created_at })) });
}

// body: { status: 'active' | 'muted' | 'suspended', reason?, days? }   days empty = until lifted
export async function updateMember({ env, request, params }) {
  const admin = await requireAdmin(env, request);
  const body = await readJson(request);
  const m = await env.DB.prepare('SELECT * FROM members WHERE id = ?').bind(params.id).first();
  if (!m || m.status === 'deleted') fail(404, 'not_found', 'That member was not found.');
  if (!['active', 'muted', 'suspended'].includes(body.status)) fail(400, 'bad_status', 'Unknown status.');
  if (m.id === admin.id && body.status !== 'active') fail(400, 'self', 'You cannot restrict your own account.');
  const t = now();
  const restricted = body.status !== 'active';
  const reason = restricted ? cleanText(body.reason, 200, { required: true, name: 'reason' }) : null;
  const days = restricted && body.days ? intIn(body.days, 1, 3650, null) : null;
  const until = days ? t + days * 86400 : null;
  await env.DB.prepare('UPDATE members SET status = ?, status_reason = ?, status_until = ?, updated_at = ? WHERE id = ?')
    .bind(body.status, reason, until, t, m.id).run();
  if (body.status === 'suspended') await endAllSessions(env, m.id);
  await logAdmin(env, admin, `member.${body.status === 'active' ? 'lift' : body.status === 'muted' ? 'mute' : 'suspend'}`, 'member', m.id, { reason, days, from: m.status });
  return json({ ok: true, status: body.status, statusReason: reason, statusUntil: until });
}

export async function deleteMember({ env, request, params }) {
  const admin = await requireAdmin(env, request);
  const m = await env.DB.prepare('SELECT * FROM members WHERE id = ?').bind(params.id).first();
  if (!m || m.status === 'deleted') fail(404, 'not_found', 'That member was not found.');
  if (m.id === admin.id) fail(400, 'self', 'You cannot delete your own account here.');
  await eraseMember(env, m.id);
  await logAdmin(env, admin, 'member.delete', 'member', m.id, { initials: m.initials });
  return json({ ok: true });
}

// ---- overview and log -----------------------------------------------------

export async function overview({ env, request }) {
  await requireAdmin(env, request);
  const row = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM games WHERE status IN ('live','new')) AS open_games,
            (SELECT COUNT(*) FROM games WHERE status = 'draft') AS draft_games,
            (SELECT COUNT(*) FROM members WHERE status != 'deleted') AS members,
            (SELECT COUNT(*) FROM records WHERE status = 'review') AS in_review,
            (SELECT COUNT(*) FROM reports WHERE status = 'open') AS open_reports,
            (SELECT COUNT(*) FROM records WHERE created_at > ?) AS records_today`
  ).bind(now() - 86400).first();
  return json({ openGames: row.open_games, draftGames: row.draft_games, members: row.members, inReview: row.in_review, openReports: row.open_reports, recordsToday: row.records_today });
}

export async function listLog({ env, request, url }) {
  await requireAdmin(env, request);
  const limit = intIn(url.searchParams.get('limit'), 1, 200, 50);
  const rows = await env.DB.prepare(
    'SELECT l.*, m.initials, m.email FROM admin_log l LEFT JOIN members m ON m.id = l.admin_id ORDER BY l.created_at DESC, l.rowid DESC LIMIT ?'
  ).bind(limit).all();
  return json({ log: rows.results.map((l) => ({ action: l.action, targetType: l.target_type, targetId: l.target_id, detail: l.detail ? JSON.parse(l.detail) : null, at: l.created_at, admin: l.email || l.initials })) });
}
