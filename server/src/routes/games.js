// Public game list, one game, starting a play, home page data.
import { now, uid, json, fail, keyedHash, clientIp } from '../lib/core.js';
import { currentMember } from '../lib/session.js';

export const HOME_DEFAULTS = {
  slides: [],                // [{ on, title, text, button, link, imageUrl, from, to }]
  slideSeconds: 6,
  perPage: 9,
  sort: 'manual',            // manual | newest | popular | az
  banners: { home: null, game: null, hof: null }, // { imageUrl, link } or { code }
};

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
    status: g.status,
    rankOrder: g.rank_order,
    scoreUnit: g.score_unit,
    plays: g.plays,
    publishedAt: g.published_at,
  };
}

const SELECT = `SELECT g.*, ge.name AS genre_name, ge.color AS genre_color
  FROM games g LEFT JOIN genres ge ON ge.id = g.genre_id`;
const SORTS = {
  manual: "g.sort_order, g.published_at DESC",
  newest: "g.published_at DESC",
  popular: "g.plays DESC, g.published_at DESC",
  az: "g.title COLLATE NOCASE",
};

export async function readHome(env) {
  const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'home'").first();
  let saved = {};
  try { saved = row ? JSON.parse(row.value) : {}; } catch { /* keep defaults */ }
  return { ...HOME_DEFAULTS, ...saved, banners: { ...HOME_DEFAULTS.banners, ...(saved.banners || {}) } };
}

export async function listGames({ env, url }) {
  const where = ["g.status IN ('live','new')"], binds = [];
  const genre = url.searchParams.get('genre');
  if (genre) { where.push('g.genre_id = ?'); binds.push(genre); }
  if (url.searchParams.get('new') === '1') where.push("g.status = 'new'");
  const q = (url.searchParams.get('q') || '').trim().slice(0, 60);
  if (q) { where.push("g.title LIKE ? ESCAPE '\\'"); binds.push(`%${q.replace(/[%_\\]/g, '\\$&')}%`); }
  let sort = url.searchParams.get('sort');
  if (!SORTS[sort]) sort = (await readHome(env)).sort;
  const rows = await env.DB.prepare(`${SELECT} WHERE ${where.join(' AND ')} ORDER BY ${SORTS[sort] || SORTS.manual}`).bind(...binds).all();
  const genres = await env.DB.prepare('SELECT id, name, color FROM genres ORDER BY sort_order').all();
  return json({ games: rows.results.map(gameView), genres: genres.results, sort });
}

export async function getGame({ env, params }) {
  const g = await env.DB.prepare(`${SELECT} WHERE g.slug = ? AND g.status IN ('live','new')`).bind(params.slug).first();
  if (!g) fail(404, 'no_game', 'That game was not found.');
  return json({ game: gameView(g) });
}

// Called when the game page opens. The returned id is needed to register a score.
export async function startPlay({ env, request, params }) {
  const g = await env.DB.prepare("SELECT id FROM games WHERE slug = ? AND status IN ('live','new')").bind(params.slug).first();
  if (!g) fail(404, 'no_game', 'That game was not found.');
  const t = now();
  const ipHash = await keyedHash(env, 'ip:' + clientIp(request));
  const burst = await env.DB.prepare('SELECT COUNT(*) AS n FROM plays WHERE ip_hash = ? AND started_at > ?').bind(ipHash, t - 60).first();
  if (burst.n >= 30) fail(429, 'slow_down', 'Too many game starts. Wait a minute.');
  const member = await currentMember(env, request);
  const id = uid();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO plays (id, game_id, member_id, ip_hash, started_at) VALUES (?,?,?,?,?)').bind(id, g.id, member?.id || null, ipHash, t),
    env.DB.prepare('UPDATE games SET plays = plays + 1 WHERE id = ?').bind(g.id),
    // Plays that never produced a score are only needed for a short while.
    env.DB.prepare('DELETE FROM plays WHERE record_id IS NULL AND started_at < ?').bind(t - 60 * 60 * 24 * 2),
  ]);
  return json({ playId: id }, 201);
}

export async function home({ env }) {
  const settings = await readHome(env);
  const t = now();
  const slides = settings.slides.filter((s) => s && s.on !== false && (!s.from || s.from <= t) && (!s.to || s.to >= t));
  return json({ ...settings, slides });
}
