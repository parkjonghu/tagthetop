// Small shared helpers: time, ids, hashing, JSON responses, input checks.

export const now = () => Math.floor(Date.now() / 1000);
export const uid = () => crypto.randomUUID();

export class HttpError extends Error {
  constructor(status, code, message, extra) {
    super(message || code);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}
export const fail = (status, code, message, extra) => { throw new HttpError(status, code, message, extra); };

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers },
  });
}

// A record's country as pages may show it: two capital letters, or null (unknown, or hidden by the member).
export const shownCountry = (code, hidden) => (!hidden && /^[A-Z]{2}$/.test(code || '') && code !== 'XX' ? code : null);

export async function readJson(request, maxChars = 400_000) {
  const type = request.headers.get('content-type') || '';
  if (!type.includes('application/json')) fail(415, 'json_required', 'Send JSON.');
  const text = await request.text();
  if (text.length > maxChars) fail(413, 'too_large', 'That is too large.');
  try {
    const body = JSON.parse(text);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw 0;
    return body;
  } catch {
    fail(400, 'bad_json', 'That request could not be read.');
  }
}

const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
export const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function b64urlDecode(text) {
  const s = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

export async function sha256(text) {
  return hex(await crypto.subtle.digest('SHA-256', enc.encode(text)));
}

function secretOf(env) {
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) fail(500, 'not_configured', 'The server is missing SESSION_SECRET.');
  return env.SESSION_SECRET;
}

async function hmacKey(env) {
  return crypto.subtle.importKey('raw', enc.encode(secretOf(env)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

// Keyed hash, for values that must not be guessable from the database alone (codes, IPs).
export async function keyedHash(env, text) {
  return hex(await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(text)));
}

// Short-lived signed ticket (used between "identity proven" and "profile filled in").
export async function signTicket(env, payload, ttlSeconds) {
  const body = b64url(enc.encode(JSON.stringify({ ...payload, exp: now() + ttlSeconds })));
  const sig = b64url(await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(body)));
  return `${body}.${sig}`;
}

export async function readTicket(env, ticket) {
  if (typeof ticket !== 'string' || !ticket.includes('.')) return null;
  const [body, sig] = ticket.split('.');
  let ok = false;
  try {
    ok = await crypto.subtle.verify('HMAC', await hmacKey(env), b64urlDecode(sig), enc.encode(body));
  } catch { return null; }
  if (!ok) return null;
  try {
    const payload = JSON.parse(new TextDecoder().decode(b64urlDecode(body)));
    return payload.exp > now() ? payload : null;
  } catch { return null; }
}

export function randomToken(bytes = 32) {
  return b64url(crypto.getRandomValues(new Uint8Array(bytes)));
}

export function randomCode() {
  // Six digits, uniform.
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  return String(n).padStart(6, '0');
}

// ---- input checks -------------------------------------------------------

export function cleanEmail(value) {
  const email = String(value || '').trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fail(400, 'bad_email', 'Enter a valid email address.');
  return email;
}

export function cleanInitials(value) {
  const initials = String(value || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{3}$/.test(initials)) fail(400, 'bad_initials', 'Initials need exactly 3 letters or numbers.');
  return initials;
}

export function cleanMessage(value, max = 20) {
  // Strip control characters, collapse spaces, cap at the length set in the admin (Pages, Game page; 20 by default, same as the form).
  const message = String(value || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return [...message].slice(0, max).join('') || null;
}

export function cleanText(value, max, { required = false, name = 'value' } = {}) {
  const text = String(value ?? '').trim();
  if (!text) { if (required) fail(400, 'missing', `Enter the ${name}.`, { field: name }); return null; }
  if (text.length > max) fail(400, 'too_long', `The ${name} is too long.`, { field: name });
  return text;
}

export function cleanUrl(value, name = 'link') {
  const text = cleanText(value, 500, { name });
  if (!text) return null;
  let url;
  try { url = new URL(text, 'https://tagthetop.com'); } catch { fail(400, 'bad_url', `The ${name} is not a valid address.`, { field: name }); }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') fail(400, 'bad_url', `The ${name} must start with https://.`, { field: name });
  return text;
}

export function intIn(value, min, max, fallback) {
  if (value === null || value === undefined || value === '') return fallback;
  const n = Number(value);
  if (!Number.isInteger(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function clientIp(request) {
  return request.headers.get('cf-connecting-ip') || '0.0.0.0';
}

export async function logAdmin(env, admin, action, targetType, targetId, detail) {
  await env.DB.prepare(
    'INSERT INTO admin_log (id, admin_id, action, target_type, target_id, detail, created_at) VALUES (?,?,?,?,?,?,?)'
  ).bind(uid(), admin.id, action, targetType || null, targetId || null, detail ? JSON.stringify(detail) : null, now()).run();
}
