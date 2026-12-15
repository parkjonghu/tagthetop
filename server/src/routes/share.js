// A record's own page (/r/<code>), its share picture, and the numbers behind sharing.
import { now, uid, json, fail, readJson, b64urlDecode, shownCountry } from '../lib/core.js';
import { pagesOf } from '../lib/pages.js';
import { readHome } from './games.js';
import { currentMember, requireMember } from '../lib/session.js';
import { rankOf } from './records.js';

const CODE = /^[a-z0-9]{6,16}$/;
const BOTS = /bot|crawl|spider|preview|facebookexternalhit|slackbot|kakaotalk-scrap|whatsapp|telegram|discord/i;

export function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function findRecord(env, code) {
  if (!CODE.test(String(code || ''))) return null;
  return env.DB.prepare(
    `SELECT r.*, g.slug, g.title, g.rank_order, g.score_unit, g.status AS game_status,
       m.card_skin, m.avatar, m.status AS member_status, m.hide_country
     FROM records r JOIN games g ON g.id = r.game_id JOIN members m ON m.id = r.member_id
     WHERE r.code = ?`
  ).bind(code).first();
}

// What anyone may see of a record. Removed records are gone; a record under review shows no message.
async function publicRecord(env, r, viewer) {
  const open = r.status === 'public';
  const rankNow = open && r.is_best ? await rankOf(env, { id: r.game_id, rank_order: r.rank_order }, r.score, r.created_at) : null;
  const look = { skin: 'classic', avatar: r.avatar || null };
  if (r.card_skin) {
    const it = await env.DB.prepare("SELECT slug FROM items WHERE id = ? AND kind = 'skin'").bind(r.card_skin).first();
    if (it) look.skin = it.slug;
  }
  const country = shownCountry(r.country, r.hide_country);
  return {
    id: r.id, code: r.code, status: r.status, country,
    game: { slug: r.slug, title: r.title, rankOrder: r.rank_order, scoreUnit: r.score_unit, open: r.game_status === 'live' || r.game_status === 'new' },
    initials: r.initials, score: r.score,
    message: open && !r.message_hidden ? r.message : null,
    at: r.created_at, rankAt: r.rank_at, rankNow, best: !!r.is_best,
    look, lookKey: `nf|${look.skin}|${r.initials}|${rankNow ?? ''}|${r.message_hidden ? '' : (r.message || '')}|${look.avatar ? look.avatar + '.t' : ''}`,   // the card has no flag (2026-12-14, 'nf' redraws older pictures); '.t': avatars lost their tile
    hasCard: !!r.card_image, cardLook: r.card_look,
    mine: !!viewer && viewer.id === r.member_id,
    views: viewer && viewer.id === r.member_id ? r.link_views : undefined,
  };
}

export async function recordByCode({ env, request, params }) {
  const r = await findRecord(env, params.code);
  if (!r || r.status === 'removed') fail(404, 'no_record', 'That record was not found.');
  return json({ record: await publicRecord(env, r, await currentMember(env, request)) });
}

// body: { dataUrl, look }. The member's browser draws the card and sends it here; only the record's
// owner may, and only a small JPEG. The address of the picture never changes (/r/<code>/card.jpg).
export async function putCard({ env, request, params }) {
  const member = await requireMember(env, request);
  const r = await env.DB.prepare('SELECT id, member_id, status, card_image FROM records WHERE id = ?').bind(params.id).first();
  if (!r || r.status === 'removed') fail(404, 'no_record', 'That record was not found.');
  if (r.member_id !== member.id) fail(403, 'not_yours', 'That record belongs to someone else.');
  if (r.status !== 'public') fail(409, 'not_public', 'This record is being checked, so it has no card yet.');
  // The card changes a few times at most (new skin, new rank); this cap stops it being used to fill the database.
  const lately = await env.DB.prepare("SELECT COUNT(*) AS n FROM images WHERE created_by = ? AND purpose = 'card' AND created_at > ?").bind(member.id, now() - 3600).first();
  if (lately.n >= 20) fail(429, 'slow_down', 'Too many card updates. Try again later.');
  const body = await readJson(request, 700_000);
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(body.dataUrl || ''));
  if (!match) fail(400, 'bad_picture', 'The card has to be a JPG picture.');
  const bytes = b64urlDecode(match[1].replace(/=+$/, ''));
  if (bytes.length > 400_000) fail(413, 'picture_too_large', 'That card picture is too large.');
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) fail(400, 'bad_picture', 'The card has to be a JPG picture.');
  const id = uid();
  const batch = [
    env.DB.prepare('INSERT INTO images (id, mime, data, bytes, purpose, created_by, created_at) VALUES (?,?,?,?,?,?,?)').bind(id, 'image/jpeg', bytes, bytes.length, 'card', member.id, now()),
    env.DB.prepare('UPDATE records SET card_image = ?, card_look = ?, updated_at = ? WHERE id = ?').bind(id, String(body.look || '').slice(0, 200), now(), r.id),
  ];
  if (r.card_image) batch.push(env.DB.prepare("DELETE FROM images WHERE id = ? AND purpose = 'card'").bind(r.card_image));
  await env.DB.batch(batch);
  return json({ ok: true });
}

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// GET /r/<code>: the record page, with the tags that make a link preview show the card.
// GET /r/<code>/card.jpg: the share picture.
export async function recordPage(request, env, url) {
  const parts = url.pathname.split('/').filter(Boolean); // ['r', code, 'card.jpg'?]
  const r = await findRecord(env, parts[1]);
  const gone = !r || r.status === 'removed';
  if (parts[2] === 'card.jpg') {
    const row = !gone && r.status === 'public' && r.card_image ? await env.DB.prepare('SELECT mime, data FROM images WHERE id = ?').bind(r.card_image).first() : null;
    if (!row) return Response.redirect(new URL('/share-default.jpg', url).toString(), 302);
    return new Response(new Uint8Array(row.data), { headers: { 'content-type': row.mime, 'cache-control': 'public, max-age=300', 'x-content-type-options': 'nosniff' } });
  }
  if (parts.length !== 2) return new Response('Not found', { status: 404 });

  const shell = await env.ASSETS.fetch(new Request(new URL('/record', url), { headers: { accept: 'text/html' } }));
  let html = await shell.text();
  let meta = '<title>Record not found on TagTheTop</title>\n<meta name="robots" content="noindex">', data = null, status = 404;
  if (!gone) {
    status = 200;
    data = await publicRecord(env, r, await currentMember(env, request));
    const rank = data.rankNow || data.rankAt;
    const score = Number(data.score).toLocaleString('en-US');
    const title = data.status !== 'public' ? `${data.initials} in ${data.game.title} on TagTheTop`
      : rank === 1 ? `${data.initials} holds #1 in ${data.game.title} with ${score}`
      : rank ? `${data.initials} is #${rank} in ${data.game.title} with ${score}` : `${data.initials} scored ${score} in ${data.game.title}`;
    const about = `${data.message ? `"${data.message}" ` : ''}Beat this record on TagTheTop. No install needed.`;
    const page = new URL(`/r/${data.code}`, url).toString();
    // Link previews show the rank card, or the site picture when the admin chose that (Pages, Record page).
    const useCard = pagesOf(await readHome(env)).record.preview === 'card';
    const image = new URL(useCard ? `/r/${data.code}/card.jpg${r.card_image ? `?v=${r.card_image.slice(0, 8)}` : ''}` : '/share-default.jpg', url).toString();
    meta = [
      `<title>${esc(title)}</title>`,
      `<meta name="description" content="${esc(about)}">`,
      `<link rel="canonical" href="${esc(page)}">`,
      `<meta property="og:type" content="website">`, `<meta property="og:site_name" content="TagTheTop">`,
      `<meta property="og:title" content="${esc(title)}">`, `<meta property="og:description" content="${esc(about)}">`,
      `<meta property="og:url" content="${esc(page)}">`, `<meta property="og:image" content="${esc(image)}">`,
      `<meta property="og:image:width" content="1200">`, `<meta property="og:image:height" content="630">`,
      `<meta name="twitter:card" content="summary_large_image">`, `<meta name="twitter:title" content="${esc(title)}">`,
      `<meta name="twitter:description" content="${esc(about)}">`, `<meta name="twitter:image" content="${esc(image)}">`,
    ].join('\n');
    // Count people, not link-preview robots.
    if (!BOTS.test(request.headers.get('user-agent') || '')) {
      await env.DB.prepare('UPDATE records SET link_views = link_views + 1 WHERE id = ?').bind(r.id).run();
    }
  }
  html = html.replace('<!--ttt:meta-->', () => meta).replace('"__RECORD__"', () => JSON.stringify(data).replace(/</g, '\\u003c'));
  return new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}
