// Visit counting without cookies, and the admin Traffic page.
// Each page sends one small hit when it opens (site.js). A browser is counted once a day: its id is a
// keyed hash of IP + browser + day, made with a key that changes every day, so ids cannot be joined
// across days or turned back into an IP, and the id rows are deleted after two days. Only daily
// totals are kept. Bots (by browser name) and signed-in admins are not counted.
import { now, json, keyedHash, clientIp, intIn } from '../lib/core.js';
import { currentMember, requireAdmin } from '../lib/session.js';

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python|httpclient|okhttp|java\//i;
const KST = 9 * 3600;

export function dayKey(t = now()) {
  return new Date((t + KST) * 1000).toISOString().slice(0, 10);
}

// A statement that adds n to one counter. Run it in a batch with the rest.
export function count(env, metric, key = '', n = 1, t = now()) {
  return env.DB.prepare('INSERT INTO traffic_daily (day, metric, key, n) VALUES (?,?,?,?) ON CONFLICT(day, metric, key) DO UPDATE SET n = n + excluded.n')
    .bind(dayKey(t), metric, String(key).slice(0, 80), n);
}

// "/game?g=snake" -> "game:snake", "/r/abc" -> "record", "/hall-of-fame.html" -> "hall-of-fame", "/" -> "home"
export function pageKey(path) {
  let u;
  try { u = new URL(String(path || '/'), 'https://x.test'); } catch { return null; }
  const p = u.pathname.replace(/\.html$/, '').replace(/^\/+|\/+$/g, '');
  if (p.startsWith('admin')) return null;
  if (p.startsWith('r/')) return 'record';
  if (p === '' || p === 'index') return 'home';
  if (p === 'game') {
    const g = (u.searchParams.get('g') || '').toLowerCase();
    return /^[a-z0-9-]{1,60}$/.test(g) ? 'game:' + g : 'game';
  }
  return /^[a-z0-9-]{1,40}$/.test(p) ? p : 'other';
}

function sourceOf(ref, host, key, path) {
  if (key === 'record' || /[?&]from=/.test(String(path || ''))) return 'shared record';
  let h = '';
  try { h = new URL(ref).hostname.toLowerCase().replace(/^www\./, ''); } catch { h = ''; }
  if (!h || h === host.replace(/^www\./, '') || h.endsWith('.workers.dev') || h === 'localhost') return 'direct';
  return h.slice(0, 60);
}

function deviceOf(ua) {
  if (/iPad|Tablet/i.test(ua)) return 'tablet';
  if (/Mobi|Android|iPhone/i.test(ua)) return 'mobile';
  return 'desktop';
}

export async function hit({ env, request, url }) {
  const ua = request.headers.get('user-agent') || '';
  if (!ua || BOT.test(ua)) return new Response(null, { status: 204 });
  let body = {};
  try { body = JSON.parse(await request.text()) || {}; } catch { body = {}; }
  const key = pageKey(body.path);
  if (!key) return new Response(null, { status: 204 });
  const member = await currentMember(env, request);
  if (member && member.role === 'admin') return new Response(null, { status: 204 });

  const t = now(), day = dayKey(t);
  const vid = (await keyedHash(env, 'visit|' + day + '|' + clientIp(request) + '|' + ua)).slice(0, 32);
  const row = await env.DB.prepare(
    'INSERT INTO visit_days (day, vid, first_at, hits) VALUES (?,?,?,1) ON CONFLICT(day, vid) DO UPDATE SET hits = hits + 1 RETURNING hits'
  ).bind(day, vid, t).first();
  const hits = row ? row.hits : 1;
  if (hits > 300) return new Response(null, { status: 204 });   // one browser cannot fill the numbers
  const steps = [count(env, 'pageviews', key, 1, t)];
  if (hits === 1) {
    const cc = String(request.cf?.country || '').toUpperCase();
    steps.push(
      count(env, 'visitors', '', 1, t),
      count(env, 'sources', sourceOf(body.ref, url.hostname, key, body.path), 1, t),
      count(env, 'countries', /^[A-Z]{2}$/.test(cc) && cc !== 'XX' && cc !== 'T1' ? cc : 'ZZ', 1, t),
      count(env, 'devices', deviceOf(ua), 1, t),
      count(env, 'landings', key, 1, t),
    );
    if (Math.random() < 0.05) steps.push(env.DB.prepare('DELETE FROM visit_days WHERE day < ?').bind(dayKey(t - 2 * 86400)));
  }
  await env.DB.batch(steps);
  return new Response(null, { status: 204 });
}

// GET /api/admin/traffic?days=7
export async function adminTraffic({ env, request, url }) {
  await requireAdmin(env, request);
  const days = intIn(url.searchParams.get('days'), 1, 365, 7);
  const t = now(), to = dayKey(t), from = dayKey(t - (days - 1) * 86400);
  const list = [];
  for (let i = days - 1; i >= 0; i--) list.push(dayKey(t - i * 86400));
  const rows = (await env.DB.prepare('SELECT day, metric, key, n FROM traffic_daily WHERE day >= ? AND day <= ?').bind(from, to).all()).results;
  const sum = (metric) => rows.filter((r) => r.metric === metric).reduce((a, r) => a + r.n, 0);
  const by = (metric) => {
    const m = new Map();
    rows.filter((r) => r.metric === metric).forEach((r) => m.set(r.key, (m.get(r.key) || 0) + r.n));
    return [...m.entries()].map(([key, n]) => ({ key, n })).sort((a, b) => b.n - a.n || String(a.key).localeCompare(String(b.key)));
  };
  const perDay = list.map((d) => {
    const of = (metric) => rows.filter((r) => r.day === d && r.metric === metric).reduce((a, r) => a + r.n, 0);
    return { day: d, visitors: of('visitors'), pageviews: of('pageviews'), plays: of('plays') };
  });
  // Records and sign-ups come from their own tables; admins' own are left out here too.
  const start = Math.floor(Date.parse(from + 'T00:00:00+09:00') / 1000);
  const recs = (await env.DB.prepare(
    `SELECT g.slug, COUNT(*) AS n FROM records r JOIN games g ON g.id = r.game_id LEFT JOIN members m ON m.id = r.member_id
      WHERE r.created_at >= ? AND (m.role IS NULL OR m.role != 'admin') GROUP BY g.slug`
  ).bind(start).all()).results;
  const joined = await env.DB.prepare("SELECT COUNT(*) AS n FROM members WHERE created_at >= ? AND role != 'admin'").bind(start).first();
  const titles = new Map((await env.DB.prepare('SELECT slug, title FROM games').all()).results.map((g) => [g.slug, g.title]));
  const plays = by('plays'), sharePlays = by('share_plays'), recMap = new Map(recs.map((r) => [r.slug, r.n]));
  const slugs = new Set([...plays.map((p) => p.key), ...recs.map((r) => r.slug)]);
  const gamesOut = [...slugs].map((slug) => ({
    slug, title: titles.get(slug) || slug,
    plays: (plays.find((p) => p.key === slug) || {}).n || 0,
    sharePlays: (sharePlays.find((p) => p.key === slug) || {}).n || 0,
    records: recMap.get(slug) || 0,
  })).sort((a, b) => b.plays - a.plays || b.records - a.records || a.title.localeCompare(b.title));
  const pages = by('pageviews').map((p) => ({ ...p, title: p.key.startsWith('game:') ? titles.get(p.key.slice(5)) || p.key.slice(5) : null }));
  return json({
    days, from, to, timeZone: 'UTC+9',
    totals: {
      visitors: sum('visitors'), pageviews: sum('pageviews'), plays: sum('plays'), sharePlays: sum('share_plays'),
      recordViews: rows.filter((r) => r.metric === 'pageviews' && r.key === 'record').reduce((a, r) => a + r.n, 0),
      records: recs.reduce((a, r) => a + r.n, 0), members: joined.n,
    },
    perDay, pages, games: gamesOut, sources: by('sources'), countries: by('countries'), devices: by('devices'), landings: by('landings'),
  });
}
