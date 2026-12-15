// Registering a score, rankings, a member's own records, reports.
import { newCode } from './share.js';
import { pagesOf } from '../lib/pages.js';
import { readHome } from './games.js';
import { now, uid, json, readJson, fail, cleanMessage, cleanText, intIn, shownCountry } from '../lib/core.js';
import { currentMember, requireMember } from '../lib/session.js';

const RECORDS_PER_HOUR = 30;
const PLAY_MAX_AGE = 60 * 60 * 24;   // a play can be scored for a day
const MAX_SCORE = 9_007_199_254_740_991;

const better = (order) => (order === 'low' ? 'ASC' : 'DESC');

// Marks the member's best public record for a game. Call after anything that could change it.

// The longest message allowed, set in the admin (Pages, Game page).
const messageMax = async (env) => pagesOf(await readHome(env)).game.msgLen;

export async function recomputeBest(env, gameId, memberId) {
  const game = await env.DB.prepare('SELECT rank_order FROM games WHERE id = ?').bind(gameId).first();
  if (!game) return;
  await env.DB.batch([
    env.DB.prepare('UPDATE records SET is_best = 0 WHERE game_id = ? AND member_id = ? AND is_best = 1').bind(gameId, memberId),
    env.DB.prepare(
      `UPDATE records SET is_best = 1 WHERE id = (
         SELECT id FROM records WHERE game_id = ? AND member_id = ? AND status = 'public'
         ORDER BY score ${better(game.rank_order)}, created_at ASC LIMIT 1)`
    ).bind(gameId, memberId),
  ]);
}

// Position on the board of a given score (1 = top). Ties share the earlier record's place.
export async function rankOf(env, game, score, createdAt) {
  const cmp = game.rank_order === 'low' ? '<' : '>';
  const row = await env.DB.prepare(
    `SELECT COUNT(*) AS ahead FROM records
     WHERE game_id = ?1 AND is_best = 1 AND status = 'public'
       AND (score ${cmp} ?2 OR (score = ?2 AND created_at < ?3))`
  ).bind(game.id, score, createdAt).first();
  return row.ahead + 1;
}

// r.hide_country comes from the record owner's member row: every query that feeds this joins it in.
export function recordView(r) {
  return {
    id: r.id,
    code: r.code || null,   // its page: /r/<code>
    initials: r.initials,
    score: r.score,
    message: r.message_hidden ? null : r.message,
    avatar: r.avatar || null,
    country: shownCountry(r.country, r.hide_country),
    at: r.created_at,
  };
}

// Extra facts a game sends with a score (stage, biggest tile ...): a small flat object, kept as JSON.
function roundFacts(extra) {
  if (!extra || typeof extra !== 'object' || Array.isArray(extra)) return null;
  const out = {};
  for (const [k, v] of Object.entries(extra).slice(0, 12)) {
    if (!/^[A-Za-z][A-Za-z0-9_]{0,23}$/.test(k)) continue;
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
    else if (typeof v === 'boolean') out[k] = v;
    else if (typeof v === 'string') out[k] = v.slice(0, 40);
  }
  return Object.keys(out).length ? JSON.stringify(out) : null;
}

export async function createRecord({ env, request }) {
  const member = await requireMember(env, request);
  if (member.status === 'suspended') {
    fail(403, 'suspended', 'Your account is suspended, so scores cannot be registered.', { until: member.status_until, reason: member.status_reason });
  }
  const body = await readJson(request);
  const score = Number(body.score);
  if (!Number.isInteger(score) || score < 0 || score > MAX_SCORE) fail(400, 'bad_score', 'That score cannot be registered.');
  const t = now();

  const play = await env.DB.prepare('SELECT * FROM plays WHERE id = ?').bind(String(body.playId || '')).first();
  if (!play) fail(400, 'no_play', 'That game session was not found. Play again to register a score.');
  if (play.record_id) fail(409, 'play_used', 'A score was already registered for that game session.');
  if (play.member_id && play.member_id !== member.id) fail(403, 'not_your_play', 'That game session belongs to someone else.');
  if (t - play.started_at > PLAY_MAX_AGE) fail(400, 'play_expired', 'That game session is too old. Play again to register a score.');

  const game = await env.DB.prepare('SELECT * FROM games WHERE id = ?').bind(play.game_id).first();
  if (!game || (game.status !== 'live' && game.status !== 'new')) fail(404, 'no_game', 'That game is not open.');
  if (t - play.started_at < game.min_play_seconds) fail(400, 'too_fast', 'That score came in too fast to count.');

  const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM records WHERE member_id = ? AND created_at > ?').bind(member.id, t - 3600).first();
  if (recent.n >= RECORDS_PER_HOUR) fail(429, 'too_many_records', 'Too many scores in an hour. Try again later.');

  const beyond = game.review_above != null && (game.rank_order === 'low' ? score < game.review_above : score > game.review_above);
  const status = beyond ? 'review' : 'public';
  const message = member.status === 'muted' ? null : cleanMessage(body.message, await messageMax(env));
  const id = uid(), code = newCode();

  // The UPDATE only succeeds once per play, so two requests cannot both claim it.
  const claim = await env.DB.prepare('UPDATE plays SET record_id = ?, member_id = ? WHERE id = ? AND record_id IS NULL').bind(id, member.id, play.id).run();
  if (!claim.meta.changes) fail(409, 'play_used', 'A score was already registered for that game session.');
  await env.DB.prepare(
    `INSERT INTO records (id, game_id, member_id, play_id, score, initials, message, status, country, created_at, updated_at, game_version, mode, extra, code)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).bind(id, game.id, member.id, play.id, score, member.initials, message, status, request.cf?.country || null, t, t, play.game_version || null, play.mode || null, roundFacts(body.extra), code).run();

  let rank = null, best = false;
  if (status === 'public') {
    await recomputeBest(env, game.id, member.id);
    const row = await env.DB.prepare('SELECT is_best FROM records WHERE id = ?').bind(id).first();
    best = !!row.is_best;
    rank = await rankOf(env, game, score, t);
    await env.DB.prepare('UPDATE records SET rank_at = ? WHERE id = ?').bind(rank, id).run();
  }
  return json({
    record: { id, code, score, initials: member.initials, message, status, at: t, country: shownCountry(request.cf?.country, member.hide_country) },
    rank,               // where this score stands on the board (null while under review)
    personalBest: best, // false when the member already had a better score
    muted: member.status === 'muted',
  }, 201);
}

// Fixing a typo: while the record popup is still open, the owner can change the message.
// The page allows it until the popup closes; the server allows it for MESSAGE_EDIT_WINDOW.
const MESSAGE_EDIT_WINDOW = 30 * 60;
export async function updateMessage({ env, request, params }) {
  const member = await requireMember(env, request);
  if (member.status === 'suspended') fail(403, 'suspended', 'Your account is suspended, so the message cannot be changed.');
  if (member.status === 'muted') fail(403, 'muted', 'Your account cannot post messages right now.');
  const r = await env.DB.prepare('SELECT * FROM records WHERE id = ?').bind(params.id).first();
  if (!r || r.member_id !== member.id || r.status === 'removed') fail(404, 'no_record', 'That record was not found.');
  const t = now();
  if (t - r.created_at > MESSAGE_EDIT_WINDOW) fail(403, 'edit_closed', 'The message can only be fixed right after registering.');
  const body = await readJson(request);
  const message = cleanMessage(body.message, await messageMax(env));
  await env.DB.prepare('UPDATE records SET message = ?, updated_at = ? WHERE id = ?').bind(message, t, r.id).run();
  return json({ record: { id: r.id, code: r.code, message: r.message_hidden ? null : message } });
}

export async function ranking({ env, request, url, params }) {
  const game = await env.DB.prepare("SELECT * FROM games WHERE slug = ? AND status IN ('live','new') AND build_url IS NOT NULL").bind(params.slug).first();
  if (!game) fail(404, 'no_game', 'That game was not found.');
  const limit = intIn(url.searchParams.get('limit'), 1, 100, 20);
  const offset = intIn(url.searchParams.get('offset'), 0, 1_000_000, 0);
  const rows = await env.DB.prepare(
    `SELECT r.*, m.avatar, m.hide_country FROM records r JOIN members m ON m.id = r.member_id
     WHERE r.game_id = ? AND r.is_best = 1 AND r.status = 'public'
     ORDER BY r.score ${better(game.rank_order)}, r.created_at ASC LIMIT ? OFFSET ?`
  ).bind(game.id, limit, offset).all();
  const total = await env.DB.prepare("SELECT COUNT(*) AS n FROM records WHERE game_id = ? AND is_best = 1 AND status = 'public'").bind(game.id).first();

  let mine = null;
  const member = await currentMember(env, request);
  if (member) {
    const best = await env.DB.prepare("SELECT * FROM records WHERE game_id = ? AND member_id = ? AND is_best = 1 AND status = 'public'").bind(game.id, member.id).first();
    if (best) mine = { ...recordView({ ...best, hide_country: member.hide_country, avatar: member.avatar }), rank: await rankOf(env, game, best.score, best.created_at) };
  }
  return json({
    game: { slug: game.slug, title: game.title, rankOrder: game.rank_order, scoreUnit: game.score_unit },
    total: total.n,
    records: rows.results.map((r, i) => ({ rank: offset + i + 1, ...recordView(r) })),
    mine,
  });
}

// Every open game with its top five.
export async function hallOfFame({ env }) {
  const games = await env.DB.prepare(
    `SELECT g.id, g.slug, g.title, g.thumb_url, g.score_unit, ge.id AS genre_id, ge.name AS genre_name, ge.color AS genre_color,
       (SELECT COUNT(*) FROM records r WHERE r.game_id = g.id AND r.is_best = 1 AND r.status = 'public') AS players
     FROM games g LEFT JOIN genres ge ON ge.id = g.genre_id WHERE g.status IN ('live','new') AND g.build_url IS NOT NULL ORDER BY g.sort_order, g.title`
  ).all();
  const rows = await env.DB.prepare(
    `SELECT * FROM (
       SELECT r.*, m.avatar, m.hide_country,
              ROW_NUMBER() OVER (PARTITION BY r.game_id
                ORDER BY CASE WHEN g.rank_order = 'low' THEN r.score ELSE -r.score END, r.created_at) AS place
       FROM records r JOIN games g ON g.id = r.game_id JOIN members m ON m.id = r.member_id
       WHERE r.is_best = 1 AND r.status = 'public' AND g.status IN ('live','new'))
     WHERE place <= 5 ORDER BY place`
  ).all();
  const tops = new Map();
  for (const r of rows.results) {
    if (!tops.has(r.game_id)) tops.set(r.game_id, []);
    tops.get(r.game_id).push({ rank: r.place, ...recordView(r) });
  }
  return json({
    games: games.results.map((g) => ({
      slug: g.slug, title: g.title, thumbUrl: g.thumb_url, scoreUnit: g.score_unit, players: g.players,
      genre: g.genre_id ? { id: g.genre_id, name: g.genre_name, color: g.genre_color } : null,
      top: tops.get(g.id) || [],
    })),
  });
}

// Countries ranked by thrones (games where one of their players holds #1), then by top 5 spots.
// ?cc=KR also returns that country's best record in each game with its world rank.
// Members who hide their country, and records with no known country, are left out of the counts;
// world ranks still count everyone.
export async function countryRankings({ env, url }) {
  const placed = `SELECT r.*, g.slug, g.title, m.hide_country,
      ROW_NUMBER() OVER (PARTITION BY r.game_id
        ORDER BY CASE WHEN g.rank_order = 'low' THEN r.score ELSE -r.score END, r.created_at) AS place
    FROM records r JOIN games g ON g.id = r.game_id JOIN members m ON m.id = r.member_id
    WHERE r.is_best = 1 AND r.status = 'public' AND g.status IN ('live','new')`;
  const shown = "hide_country = 0 AND country GLOB '[A-Z][A-Z]' AND country != 'XX'";
  const rows = await env.DB.prepare(
    `SELECT country, SUM(place = 1) AS thrones, SUM(place <= 5) AS spots, COUNT(DISTINCT member_id) AS players
     FROM (${placed}) WHERE ${shown}
     GROUP BY country ORDER BY thrones DESC, spots DESC, players DESC, country LIMIT 250`
  ).all();
  const countries = rows.results.map((c, i) => ({ place: i + 1, country: c.country, thrones: c.thrones, spots: c.spots, players: c.players }));
  let best = null;
  const want = String(url.searchParams.get('cc') || '').toUpperCase();
  if (/^[A-Z]{2}$/.test(want)) {
    const b = await env.DB.prepare(
      `SELECT * FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY game_id ORDER BY place) AS n FROM (${placed}) WHERE ${shown} AND country = ?)
       WHERE n = 1 ORDER BY place, title LIMIT 200`
    ).bind(want).all();
    best = { country: want, records: b.results.map((r) => ({ ...recordView(r), rank: r.place, game: { slug: r.slug, title: r.title } })) };
  }
  return json({ countries, best });
}

// The latest records across every open game, for the home page.
export async function recentRecords({ env, url }) {
  const limit = intIn(url.searchParams.get('limit'), 1, 20, 5);
  // ?max=1 keeps only records that hold #1 now, ?max=10 the top 10 (Live records options in the admin).
  const max = intIn(url.searchParams.get('max'), 0, 1000, 0);
  const rows = await env.DB.prepare(
    `SELECT * FROM (SELECT r.*, g.slug, g.title, m.hide_country,
       1 + (SELECT COUNT(*) FROM records o WHERE o.game_id = r.game_id AND o.is_best = 1 AND o.status = 'public'
            AND (CASE WHEN g.rank_order = 'low' THEN o.score < r.score ELSE o.score > r.score END
                 OR (o.score = r.score AND o.created_at < r.created_at))) AS rank
     FROM records r JOIN games g ON g.id = r.game_id JOIN members m ON m.id = r.member_id
     WHERE r.is_best = 1 AND r.status = 'public' AND g.status IN ('live','new')
     ORDER BY r.created_at DESC, r.rowid DESC LIMIT 200) WHERE ? = 0 OR rank <= ? ORDER BY created_at DESC LIMIT ?`
  ).bind(max, max, limit).all();
  return json({ records: rows.results.map((r) => ({ ...recordView(r), rank: r.rank, game: { slug: r.slug, title: r.title } })) });
}

export async function myRecords({ env, request, url }) {
  const member = await requireMember(env, request);
  const limit = intIn(url.searchParams.get('limit'), 1, 50, 6);
  const offset = intIn(url.searchParams.get('offset'), 0, 1_000_000, 0);
  const where = ["r.member_id = ?1", "r.status != 'removed'"];
  const binds = [member.id];
  const q = (url.searchParams.get('q') || '').trim().slice(0, 60);
  if (q) { binds.push(`%${q.replace(/[%_\\]/g, '\\$&')}%`); where.push(`g.title LIKE ?${binds.length} ESCAPE '\\'`); }
  const genre = url.searchParams.get('genre');
  if (genre) { binds.push(genre); where.push(`g.genre_id = ?${binds.length}`); }
  if (url.searchParams.get('best') === '1') where.push('r.is_best = 1');
  const sort = { newest: 'r.created_at DESC', oldest: 'r.created_at ASC', rank: 'rank IS NULL, rank ASC', score: 'r.score DESC' }[url.searchParams.get('sort')] || 'r.created_at DESC';

  const sql = `
    SELECT r.*, g.slug, g.title, g.thumb_url, g.genre_id, g.score_unit,
      CASE WHEN r.is_best = 1 AND r.status = 'public' THEN 1 + (
        SELECT COUNT(*) FROM records o WHERE o.game_id = r.game_id AND o.is_best = 1 AND o.status = 'public'
          AND (CASE WHEN g.rank_order = 'low' THEN o.score < r.score ELSE o.score > r.score END
               OR (o.score = r.score AND o.created_at < r.created_at))) END AS rank
    FROM records r JOIN games g ON g.id = r.game_id
    WHERE ${where.join(' AND ')}`;
  const rows = await env.DB.prepare(`${sql} ORDER BY ${sort} LIMIT ${limit} OFFSET ${offset}`).bind(...binds).all();
  const total = await env.DB.prepare(`SELECT COUNT(*) AS n FROM records r JOIN games g ON g.id = r.game_id WHERE ${where.join(' AND ')}`).bind(...binds).first();
  return json({
    total: total.n,
    records: rows.results.map((r) => ({
      id: r.id, score: r.score, message: r.message, messageHidden: !!r.message_hidden, status: r.status,
      best: !!r.is_best, rank: r.rank, at: r.created_at, code: r.code, linkViews: r.link_views,
      country: shownCountry(r.country, member.hide_country),
      game: { slug: r.slug, title: r.title, thumbUrl: r.thumb_url, genre: r.genre_id, scoreUnit: r.score_unit },
    })),
  });
}

export async function reportRecord({ env, request, params }) {
  const member = await requireMember(env, request);
  const body = await readJson(request);
  const reason = ['message', 'score', 'other'].includes(body.reason) ? body.reason : fail(400, 'bad_reason', 'Choose a reason.');
  const record = await env.DB.prepare("SELECT id, member_id FROM records WHERE id = ? AND status = 'public'").bind(params.id).first();
  if (!record) fail(404, 'not_found', 'That record was not found.');
  if (record.member_id === member.id) fail(400, 'own_record', 'You cannot report your own record.');
  const t = now();
  const dup = await env.DB.prepare("SELECT id FROM reports WHERE record_id = ? AND reporter_id = ? AND status = 'open'").bind(record.id, member.id).first();
  if (dup) return json({ ok: true, already: true });
  const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM reports WHERE reporter_id = ? AND created_at > ?').bind(member.id, t - 3600).first();
  if (recent.n >= 10) fail(429, 'too_many_reports', 'Too many reports in an hour. Try again later.');
  await env.DB.prepare('INSERT INTO reports (id, record_id, reporter_id, reason, note, created_at) VALUES (?,?,?,?,?,?)')
    .bind(uid(), record.id, member.id, reason, cleanText(body.note, 300), t).run();
  return json({ ok: true }, 201);
}
