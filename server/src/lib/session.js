// Signed-in state: a random token in an HttpOnly cookie, its hash in the sessions table.
import { now, sha256, randomToken, fail } from './core.js';

const COOKIE = 'ttt_session';
const LIFETIME = 60 * 60 * 24 * 30; // 30 days, renewed while in use

function cookieHeader(request, value, maxAge) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

function readCookie(request) {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === COOKIE) return rest.join('=');
  }
  return null;
}

export async function startSession(env, request, memberId) {
  const token = randomToken();
  const t = now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO sessions (token_hash, member_id, created_at, expires_at, user_agent) VALUES (?,?,?,?,?)')
      .bind(await sha256(token), memberId, t, t + LIFETIME, (request.headers.get('user-agent') || '').slice(0, 200)),
    env.DB.prepare('UPDATE members SET last_login_at = ? WHERE id = ?').bind(t, memberId),
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(t),
  ]);
  return cookieHeader(request, token, LIFETIME);
}

export async function endSession(env, request) {
  const token = readCookie(request);
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run();
  return cookieHeader(request, '', 0);
}

export async function endAllSessions(env, memberId) {
  await env.DB.prepare('DELETE FROM sessions WHERE member_id = ?').bind(memberId).run();
}

// The signed-in member, or null. A mute or suspension that has run out is lifted here.
export async function currentMember(env, request) {
  const token = readCookie(request);
  if (!token) return null;
  const hash = await sha256(token);
  const t = now();
  const row = await env.DB.prepare(
    `SELECT m.*, s.expires_at AS session_expires FROM sessions s JOIN members m ON m.id = s.member_id
     WHERE s.token_hash = ? AND s.expires_at > ?`
  ).bind(hash, t).first();
  if (!row || row.status === 'deleted') return null;
  if ((row.status === 'muted' || row.status === 'suspended') && row.status_until && row.status_until <= t) {
    await env.DB.prepare("UPDATE members SET status = 'active', status_reason = NULL, status_until = NULL, updated_at = ? WHERE id = ?")
      .bind(t, row.id).run();
    row.status = 'active'; row.status_reason = null; row.status_until = null;
  }
  // Renew when less than half the lifetime is left.
  if (row.session_expires - t < LIFETIME / 2) {
    await env.DB.prepare('UPDATE sessions SET expires_at = ? WHERE token_hash = ?').bind(t + LIFETIME, hash).run();
  }
  return row;
}

export async function requireMember(env, request) {
  const member = await currentMember(env, request);
  if (!member) fail(401, 'sign_in', 'Log in first.');
  return member;
}

export async function requireAdmin(env, request) {
  const member = await requireMember(env, request);
  if (member.role !== 'admin' || member.status !== 'active') fail(403, 'admins_only', 'This area is for admins.');
  return member;
}

// What the member's own browser may see.
export function memberView(m) {
  return {
    id: m.id,
    initials: m.initials,
    email: m.email,
    avatar: m.avatar || null,
    alerts: !!m.alerts_rank,
    newGames: !!m.alerts_new_games,
    hideCountry: !!m.hide_country,
    role: m.role,
    status: m.status,
    statusReason: m.status_reason,
    statusUntil: m.status_until,
    since: m.created_at,
  };
}
