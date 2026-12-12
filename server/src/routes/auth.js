// Sign-up, log-in, log-out, and the member's own account.
import {
  now, uid, json, readJson, fail, keyedHash, signTicket, readTicket, randomCode,
  cleanEmail, cleanInitials, clientIp, b64urlDecode,
} from '../lib/core.js';
import { startSession, endSession, endAllSessions, currentMember, requireMember, memberView } from '../lib/session.js';
import { PROVIDERS, verifyIdToken } from '../lib/oidc.js';
import { sendEmail, codeEmail } from '../lib/email.js';
import { recomputeBest } from './records.js';

const CODE_TTL = 600;        // a code works for 10 minutes
const RESEND_AFTER = 30;     // seconds before another code may be requested
const CODES_PER_HOUR = 5;    // per address
const CODES_PER_HOUR_IP = 20;
const MAX_TRIES = 5;
const TICKET_TTL = 1800;

function isAdminEmail(env, email) {
  if (!email) return false;
  return String(env.ADMIN_EMAILS || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean).includes(email.toLowerCase());
}

function isLocal(request) {
  const host = new URL(request.url).hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

// Identity proven. Log the member in, or hand back a ticket to finish sign-up with.
async function finish(env, request, provider, providerUid, email, emailVerified) {
  const t = now();
  let identity = await env.DB.prepare('SELECT * FROM member_identities WHERE provider = ? AND provider_uid = ?')
    .bind(provider, providerUid).first();

  // Same verified address used with another sign-in method: it is the same account.
  if (!identity && email && emailVerified) {
    const other = await env.DB.prepare(
      `SELECT i.member_id FROM member_identities i JOIN members m ON m.id = i.member_id
       WHERE i.email = ? AND m.status != 'deleted' ORDER BY i.created_at LIMIT 1`
    ).bind(email).first();
    if (other) {
      identity = { id: uid(), member_id: other.member_id };
      await env.DB.prepare('INSERT INTO member_identities (id, member_id, provider, provider_uid, email, created_at, last_used_at) VALUES (?,?,?,?,?,?,?)')
        .bind(identity.id, other.member_id, provider, providerUid, email, t, t).run();
    }
  }

  if (!identity) {
    const ticket = await signTicket(env, { p: provider, u: providerUid, e: email || null, v: !!emailVerified }, TICKET_TTL);
    return json({ needsProfile: true, signupTicket: ticket, email: email || null, method: provider });
  }

  await env.DB.prepare('UPDATE member_identities SET last_used_at = ? WHERE id = ?').bind(t, identity.id).run();
  if (emailVerified && isAdminEmail(env, email)) {
    await env.DB.prepare("UPDATE members SET role = 'admin' WHERE id = ? AND role != 'admin'").bind(identity.member_id).run();
  }
  const cookie = await startSession(env, request, identity.member_id);
  const member = await env.DB.prepare('SELECT * FROM members WHERE id = ?').bind(identity.member_id).first();
  return json({ member: memberView(member), method: provider }, 200, { 'set-cookie': cookie });
}

export async function authConfig({ env, request }) {
  // Email codes are offered only when they can reach the member: a mail service is set,
  // or this is a local development server that shows the code on screen.
  const email = (env.EMAIL_MODE && env.EMAIL_MODE !== 'log') || (env.DEV_SHOW_CODES === '1' && isLocal(request));
  return json({ google: env.GOOGLE_CLIENT_ID || null, apple: env.APPLE_CLIENT_ID || null, email: !!email });
}

export async function emailStart({ env, request }) {
  const body = await readJson(request);
  const email = cleanEmail(body.email);
  const t = now();
  const ipHash = await keyedHash(env, 'ip:' + clientIp(request));

  // The wait applies while the last code is still unused; after a successful log-in a new one may be sent at once.
  const last = await env.DB.prepare('SELECT created_at, consumed_at FROM email_codes WHERE email = ? ORDER BY created_at DESC LIMIT 1').bind(email).first();
  if (last && !last.consumed_at && t - last.created_at < RESEND_AFTER) {
    fail(429, 'wait', 'Wait a moment before asking for another code.', { resendIn: RESEND_AFTER - (t - last.created_at) });
  }
  const counts = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM email_codes WHERE email = ?1 AND created_at > ?3) AS by_email,
            (SELECT COUNT(*) FROM email_codes WHERE ip_hash = ?2 AND created_at > ?3) AS by_ip`
  ).bind(email, ipHash, t - 3600).first();
  if (counts.by_email >= CODES_PER_HOUR || counts.by_ip >= CODES_PER_HOUR_IP) {
    fail(429, 'too_many_codes', 'Too many codes were requested. Try again in an hour.');
  }

  const code = randomCode();
  await env.DB.batch([
    env.DB.prepare('UPDATE email_codes SET consumed_at = ? WHERE email = ? AND consumed_at IS NULL').bind(t, email),
    env.DB.prepare('INSERT INTO email_codes (id, email, code_hash, ip_hash, created_at, expires_at) VALUES (?,?,?,?,?,?)')
      .bind(uid(), email, await keyedHash(env, `code:${email}:${code}`), ipHash, t, t + CODE_TTL),
    env.DB.prepare('DELETE FROM email_codes WHERE created_at < ?').bind(t - 86400),
  ]);
  await sendEmail(env, { to: email, ...codeEmail(code) });

  const out = { ok: true, resendIn: RESEND_AFTER, expiresIn: CODE_TTL };
  // Local development only: show the code so the flow can be tried without a mail service.
  if (env.DEV_SHOW_CODES === '1' && isLocal(request)) out.devCode = code;
  return json(out);
}

export async function emailVerify({ env, request }) {
  const body = await readJson(request);
  const email = cleanEmail(body.email);
  const code = String(body.code || '').trim();
  const t = now();
  const row = await env.DB.prepare(
    'SELECT * FROM email_codes WHERE email = ? AND consumed_at IS NULL AND expires_at > ? ORDER BY created_at DESC LIMIT 1'
  ).bind(email, t).first();
  if (!row) fail(400, 'code_expired', 'That code has expired. Ask for a new one.');
  if (row.attempts >= MAX_TRIES) fail(429, 'too_many_tries', 'Too many wrong tries. Ask for a new code.');

  if (!/^\d{6}$/.test(code) || (await keyedHash(env, `code:${email}:${code}`)) !== row.code_hash) {
    await env.DB.prepare('UPDATE email_codes SET attempts = attempts + 1 WHERE id = ?').bind(row.id).run();
    const left = MAX_TRIES - row.attempts - 1;
    if (left <= 0) fail(429, 'too_many_tries', 'Too many wrong tries. Ask for a new code.');
    fail(400, 'wrong_code', `That code is not right. ${left} ${left === 1 ? 'try' : 'tries'} left.`, { triesLeft: left });
  }
  await env.DB.prepare('UPDATE email_codes SET consumed_at = ? WHERE id = ?').bind(t, row.id).run();
  return finish(env, request, 'email', email, email, true);
}

export async function oidcSignIn({ env, request, params }) {
  const provider = PROVIDERS[params.provider];
  if (!provider) fail(404, 'unknown_provider', 'That sign-in method is not available.');
  const body = await readJson(request);
  let claims;
  try {
    claims = await verifyIdToken(body.idToken, { issuers: provider.issuers, jwksUrl: provider.jwksUrl, audience: provider.audience(env) });
  } catch (err) {
    if (err.message === 'provider_not_configured') fail(503, 'provider_not_configured', 'That sign-in method is not set up yet.');
    fail(401, 'sign_in_failed', 'That sign-in could not be confirmed. Try again.');
  }
  const email = claims.email ? String(claims.email).toLowerCase() : null;
  const verified = claims.email_verified === true || claims.email_verified === 'true';
  return finish(env, request, params.provider, String(claims.sub), email, verified);
}

export async function signup({ env, request }) {
  const body = await readJson(request);
  const ticket = await readTicket(env, body.signupTicket);
  if (!ticket) fail(400, 'ticket_expired', 'That took too long. Start again.');
  const initials = cleanInitials(body.initials);
  const t = now();

  const taken = await env.DB.prepare('SELECT member_id FROM member_identities WHERE provider = ? AND provider_uid = ?').bind(ticket.p, ticket.u).first();
  if (taken) fail(409, 'already_member', 'You already have an account. Log in instead.');

  const id = uid();
  const role = ticket.v && isAdminEmail(env, ticket.e) ? 'admin' : 'member';
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO members (id, initials, email, alerts_rank, alerts_new_games, country, role, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?)`
    ).bind(id, initials, ticket.e, body.alerts === false ? 0 : 1, body.newGames ? 1 : 0, request.cf?.country || null, role, t, t),
    env.DB.prepare('INSERT INTO member_identities (id, member_id, provider, provider_uid, email, created_at, last_used_at) VALUES (?,?,?,?,?,?,?)')
      .bind(uid(), id, ticket.p, ticket.u, ticket.e, t, t),
  ]);
  const cookie = await startSession(env, request, id);
  const member = await env.DB.prepare('SELECT * FROM members WHERE id = ?').bind(id).first();
  return json({ member: memberView(member), method: ticket.p, created: true }, 201, { 'set-cookie': cookie });
}

// "Find your account": mails the address how its account signs in. Same answer either way,
// so nobody can use this to learn whether an address has an account.
export async function findAccount({ env, request }) {
  const body = await readJson(request);
  const email = cleanEmail(body.email);
  const t = now();
  const ipHash = await keyedHash(env, 'ip:' + clientIp(request));
  const counts = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM email_codes WHERE email = ?1 AND created_at > ?3) AS by_email,
            (SELECT COUNT(*) FROM email_codes WHERE ip_hash = ?2 AND created_at > ?3) AS by_ip`
  ).bind(email, ipHash, t - 3600).first();
  if (counts.by_email >= CODES_PER_HOUR || counts.by_ip >= CODES_PER_HOUR_IP) fail(429, 'too_many_codes', 'Too many requests. Try again in an hour.');
  // Counted against the same hourly limits as codes (stored already used, so it can never log anyone in).
  await env.DB.prepare('INSERT INTO email_codes (id, email, code_hash, ip_hash, created_at, expires_at, consumed_at) VALUES (?,?,?,?,?,?,?)')
    .bind(uid(), email, 'find', ipHash, t, t, t).run();
  const rows = await env.DB.prepare(
    `SELECT DISTINCT i.provider FROM member_identities i JOIN members m ON m.id = i.member_id WHERE i.email = ? AND m.status != 'deleted'`
  ).bind(email).all();
  if (rows.results.length) {
    const names = { google: 'Google', apple: 'Apple', email: 'an email code' };
    const ways = rows.results.map((r) => names[r.provider] || r.provider).join(' or ');
    await sendEmail(env, { to: email, subject: 'How to log in to TagTheTop', text: `Your TagTheTop account logs in with ${ways}.\n\nGo to the site, press Log in, and use that method with this address.` });
  }
  return json({ ok: true });
}

export async function logout({ env, request }) {
  return json({ ok: true }, 200, { 'set-cookie': await endSession(env, request) });
}

export async function me({ env, request }) {
  const member = await currentMember(env, request);
  if (!member) return json({ member: null });
  const methods = await env.DB.prepare('SELECT provider FROM member_identities WHERE member_id = ? ORDER BY created_at').bind(member.id).all();
  return json({ member: { ...memberView(member), methods: methods.results.map((r) => r.provider) } });
}

export async function updateMe({ env, request }) {
  const member = await requireMember(env, request);
  const body = await readJson(request);
  const sets = [], binds = [];
  let renamed = null;
  if (body.initials !== undefined) {
    const initials = cleanInitials(body.initials);
    sets.push('initials = ?'); binds.push(initials);
    if (initials !== member.initials) renamed = initials;
  }
  if (body.alerts !== undefined) { sets.push('alerts_rank = ?'); binds.push(body.alerts ? 1 : 0); }
  if (body.newGames !== undefined) { sets.push('alerts_new_games = ?'); binds.push(body.newGames ? 1 : 0); }
  if (body.hideCountry !== undefined) { sets.push('hide_country = ?'); binds.push(body.hideCountry ? 1 : 0); }
  if (sets.length) {
    sets.push('updated_at = ?'); binds.push(now(), member.id);
    await env.DB.prepare(`UPDATE members SET ${sets.join(', ')} WHERE id = ?`).bind(...binds).run();
  }
  // The member chooses whether earlier records show the new initials too (default: yes).
  let recordsUpdated = 0;
  if (renamed && body.updatePastRecords !== false) {
    const done = await env.DB.prepare('UPDATE records SET initials = ?, updated_at = ? WHERE member_id = ? AND initials != ?')
      .bind(renamed, now(), member.id, renamed).run();
    recordsUpdated = done.meta.changes;
  }
  const fresh = await env.DB.prepare('SELECT * FROM members WHERE id = ?').bind(member.id).first();
  return json({ member: memberView(fresh), recordsUpdated });
}

export async function setPhoto({ env, request }) {
  const member = await requireMember(env, request);
  const body = await readJson(request);
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(body.dataUrl || ''));
  if (!match) fail(400, 'bad_photo', 'Use a PNG, JPG or WebP image.');
  const bytes = b64urlDecode(match[2].replace(/=+$/, ''));
  if (bytes.length > 150_000) fail(413, 'photo_too_large', 'That photo is too large.');
  const t = now();
  const url = `/api/photos/${member.id}?v=${t}`;
  await env.DB.batch([
    env.DB.prepare('INSERT INTO member_photos (member_id, mime, data, updated_at) VALUES (?,?,?,?) ON CONFLICT(member_id) DO UPDATE SET mime = excluded.mime, data = excluded.data, updated_at = excluded.updated_at')
      .bind(member.id, match[1], bytes, t),
    env.DB.prepare('UPDATE members SET photo_url = ?, updated_at = ? WHERE id = ?').bind(url, t, member.id),
  ]);
  return json({ photoUrl: url });
}

export async function removePhoto({ env, request }) {
  const member = await requireMember(env, request);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM member_photos WHERE member_id = ?').bind(member.id),
    env.DB.prepare('UPDATE members SET photo_url = NULL, updated_at = ? WHERE id = ?').bind(now(), member.id),
  ]);
  return json({ photoUrl: null });
}

export async function getPhoto({ env, params }) {
  const row = await env.DB.prepare('SELECT mime, data FROM member_photos WHERE member_id = ?').bind(params.id).first();
  if (!row) fail(404, 'not_found', 'No photo.');
  return new Response(new Uint8Array(row.data), {
    headers: { 'content-type': row.mime, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' },
  });
}

// Removes the member's personal data and takes their records off the boards.
export async function eraseMember(env, memberId) {
  const t = now();
  const games = await env.DB.prepare("SELECT DISTINCT game_id FROM records WHERE member_id = ?").bind(memberId).all();
  await env.DB.batch([
    env.DB.prepare("UPDATE records SET status = 'removed', is_best = 0, message = NULL, updated_at = ? WHERE member_id = ?").bind(t, memberId),
    env.DB.prepare('DELETE FROM member_identities WHERE member_id = ?').bind(memberId),
    env.DB.prepare('DELETE FROM member_photos WHERE member_id = ?').bind(memberId),
    env.DB.prepare('DELETE FROM sessions WHERE member_id = ?').bind(memberId),
    env.DB.prepare('DELETE FROM member_items WHERE member_id = ?').bind(memberId),
    env.DB.prepare('UPDATE orders SET member_id = NULL WHERE member_id = ?').bind(memberId),
    env.DB.prepare('UPDATE contact_messages SET member_id = NULL WHERE member_id = ?').bind(memberId),
    env.DB.prepare('UPDATE contact_replies SET admin_id = NULL WHERE admin_id = ?').bind(memberId),
    env.DB.prepare(
      `UPDATE members SET status = 'deleted', email = NULL, photo_url = NULL, role = 'member', card_skin = NULL, card_stamp = NULL,
       status_reason = NULL, status_until = NULL, deleted_at = ?, updated_at = ? WHERE id = ?`
    ).bind(t, t, memberId),
  ]);
  for (const g of games.results) await recomputeBest(env, g.game_id, memberId);
}

export async function deleteMe({ env, request }) {
  const member = await requireMember(env, request);
  await eraseMember(env, member.id);
  await endAllSessions(env, member.id);
  return json({ ok: true }, 200, { 'set-cookie': await endSession(env, request) });
}
