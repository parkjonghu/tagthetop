// Public game list, one game, starting a play, home page data.
import { now, uid, json, fail, keyedHash, clientIp, shownCountry } from '../lib/core.js';
import { currentMember } from '../lib/session.js';
import { count } from './traffic.js';

export function gameView(g) {
  return {
    id: g.id,
    slug: g.slug,
    title: g.title,
    genre: g.genre_id ? { id: g.genre_id, name: g.genre_name, color: g.genre_color } : null,
    description: g.description,
    controls: g.controls,
    thumbUrl: g.thumb_url,
    buildUrl: g.build_url,
    // an open game with no game link yet: shown as an empty "Coming soon" card, never played
    slot: !g.build_url,
    status: g.status === 'new' && g.new_until && g.new_until < Math.floor(Date.now() / 1000) ? 'live' : g.status,
    blurb: g.blurb,
    champion: g.champ ? { initials: g.champ, score: g.champ_score, message: g.champ_message || null, country: shownCountry(g.champ_country, false), at: g.champ_at || null } : null,
    rankOrder: g.rank_order,
    scoreUnit: g.score_unit,
    plays: g.plays,
    publishedAt: g.published_at,
  };
}

const TOP = `FROM records r WHERE r.game_id = g.id AND r.is_best = 1 AND r.status = 'public'
    ORDER BY CASE WHEN g.rank_order = 'low' THEN r.score ELSE -r.score END, r.created_at LIMIT 1`;
const SELECT = `SELECT g.*, ge.name AS genre_name, ge.color AS genre_color,
  (SELECT r.initials ${TOP}) AS champ, (SELECT r.score ${TOP}) AS champ_score,
  (SELECT CASE WHEN r.message_hidden = 1 THEN NULL ELSE r.message END ${TOP}) AS champ_message,
  (SELECT r.created_at ${TOP}) AS champ_at,
  (SELECT CASE WHEN (SELECT hide_country FROM members WHERE id = r.member_id) = 1 THEN NULL ELSE r.country END ${TOP}) AS champ_country
  FROM games g LEFT JOIN genres ge ON ge.id = g.genre_id`;
const SORTS = {
  manual: "g.sort_order, g.published_at DESC",
  newest: "g.published_at DESC",
  popular: "g.plays DESC, g.published_at DESC",
  az: "g.title COLLATE NOCASE",
};

// Home page settings as saved in the admin (slides, list layout, banners), or null when never saved.
export async function readHome(env) {
  const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'home'").first();
  if (!row) return null;
  try { return JSON.parse(row.value); } catch { return null; }
}

export async function listGames({ env, url }) {
  const where = ["g.status IN ('live','new')"], binds = [];
  const genre = url.searchParams.get('genre');
  if (genre) { where.push('g.genre_id = ?'); binds.push(genre); }
  if (url.searchParams.get('new') === '1') { where.push("g.status = 'new' AND (g.new_until IS NULL OR g.new_until > ?)"); binds.push(now()); }
  const q = (url.searchParams.get('q') || '').trim().slice(0, 60);
  if (q) { where.push("g.title LIKE ? ESCAPE '\\'"); binds.push(`%${q.replace(/[%_\\]/g, '\\$&')}%`); }
  let sort = url.searchParams.get('sort');
  if (!SORTS[sort]) sort = { listed: 'manual', newest: 'newest', played: 'popular' }[(await readHome(env))?.sort] || 'manual';
  const rows = await env.DB.prepare(`${SELECT} WHERE ${where.join(' AND ')} ORDER BY (g.build_url IS NULL), ${SORTS[sort] || SORTS.manual}`).bind(...binds).all();
  const genres = await env.DB.prepare('SELECT id, name, color FROM genres ORDER BY sort_order').all();
  return json({ games: rows.results.map(gameView), genres: genres.results, sort });
}

export async function getGame({ env, params }) {
  const g = await env.DB.prepare(`${SELECT} WHERE g.slug = ? AND g.status IN ('live','new') AND g.build_url IS NOT NULL`).bind(params.slug).first();
  if (!g) fail(404, 'no_game', 'That game was not found.');
  // The control and scoring rows from the admin form, for the game page.
  let d = {};
  try { d = JSON.parse(g.details || '{}') || {}; } catch { d = {}; }
  const rows = (v) => (Array.isArray(v) ? v : []).filter((r) => Array.isArray(r) && r[0] && r[1]).slice(0, 12).map((r) => [String(r[0]).slice(0, 40), String(r[1]).slice(0, 120)]);
  return json({ game: { ...gameView(g), controlRows: rows(d.controls), scoringRows: rows(d.scoring) } });
}

// Called when the game page opens. The returned id is needed to register a score.
export async function startPlay({ env, request, params }) {
  const g = await env.DB.prepare("SELECT id FROM games WHERE slug = ? AND status IN ('live','new') AND build_url IS NOT NULL").bind(params.slug).first();
  if (!g) fail(404, 'no_game', 'That game was not found.');
  const t = now();
  const ipHash = await keyedHash(env, 'ip:' + clientIp(request));
  const burst = await env.DB.prepare('SELECT COUNT(*) AS n FROM plays WHERE ip_hash = ? AND started_at > ?').bind(ipHash, t - 60).first();
  if (burst.n >= 30) fail(429, 'slow_down', 'Too many game starts. Wait a minute.');
  const member = await currentMember(env, request);
  // What the game said about itself when the round began. Optional, and never trusted for ranking.
  let said = {};
  try { said = JSON.parse(await request.text()) || {}; } catch { said = {}; }
  const label = (v) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 20) : null);
  const id = uid();
  const ref = /^[a-z0-9]{6,16}$/.test(String(said.from || '')) ? said.from : null;
  // Daily totals for the admin Traffic page; admins' own test plays are left out.
  const counted = member && member.role === 'admin' ? [] : [count(env, 'plays', params.slug, 1, t), ...(ref ? [count(env, 'share_plays', params.slug, 1, t)] : [])];
  await env.DB.batch([
    ...counted,
    env.DB.prepare('INSERT INTO plays (id, game_id, member_id, ip_hash, started_at, game_version, mode, ref_code) VALUES (?,?,?,?,?,?,?,?)')
      .bind(id, g.id, member?.id || null, ipHash, t, label(said.version), label(said.mode), ref),
    env.DB.prepare('UPDATE games SET plays = plays + 1 WHERE id = ?').bind(g.id),
    // Plays that never produced a score are only needed for a short while.
    env.DB.prepare('DELETE FROM plays WHERE record_id IS NULL AND started_at < ?').bind(t - 60 * 60 * 24 * 2),
  ]);
  return json({ playId: id }, 201);
}

export async function home({ env }) {
  return json({ home: await readHome(env) });
}

// Where the visitor is and which languages their browser asks for. Pages use it to order the
// share buttons and, later, to pick a language. Nothing is stored.
export async function visitor({ request }) {
  const langs = (request.headers.get('accept-language') || '').split(',').map((x) => x.split(';')[0].trim().toLowerCase()).filter((x) => /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/.test(x)).slice(0, 5);
  const country = request.cf && /^[A-Z]{2}$/.test(request.cf.country || '') ? request.cf.country : null;
  return json({ country, languages: langs }, 200, { 'cache-control': 'private, max-age=600' });
}

export async function getImage({ env, params }) {
  const row = await env.DB.prepare('SELECT mime, data FROM images WHERE id = ?').bind(params.id).first();
  if (!row) fail(404, 'not_found', 'No such picture.');
  return new Response(new Uint8Array(row.data), {
    headers: { 'content-type': row.mime, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' },
  });
}
