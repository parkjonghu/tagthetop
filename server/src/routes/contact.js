// The Contact page: anyone can send a message; admins read them under Messages.
import { json, fail, now, uid, readJson, cleanEmail, cleanText, clientIp, keyedHash, intIn, logAdmin } from '../lib/core.js';
import { currentMember, requireAdmin } from '../lib/session.js';
import { sendEmail, mailIsOn } from '../lib/email.js';

export const TOPICS = {
  question: 'Question',
  problem: 'Bug report',
  record: 'Record or player',
  game: 'Add my game',
  business: 'Business',
};

// POST /api/contact  { email, topic, subject, message, page?, website? }
export async function sendContact({ env, request }) {
  const body = await readJson(request, 20_000);
  // "website" is a field people never see; only bots fill it in. They get a normal answer and nothing is kept.
  if (body.website) return json({ ok: true }, 201);
  let email;
  try { email = cleanEmail(body.email); } catch { fail(400, 'bad_email', 'Enter an email we can reply to.', { field: 'email' }); }
  const topic = Object.hasOwn(TOPICS, body.topic) ? body.topic : fail(400, 'bad_topic', 'Choose a topic.', { field: 'topic' });
  const subject = cleanText(String(body.subject ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' '), 120, { required: true, name: 'subject' });
  const message = cleanText(String(body.message ?? '').replace(/\u0000/g, ''), 2000, { required: true, name: 'message' });
  if ([...message].length < 10) fail(400, 'too_short', 'Write a little more so we can help.', { field: 'message' });
  const page = typeof body.page === 'string' && /^\/[\w\-./?=&%]{0,200}$/.test(body.page) ? body.page : null;

  const t = now();
  const ipHash = await keyedHash(env, 'contact:' + clientIp(request));
  const mine = await env.DB.prepare('SELECT COUNT(*) AS n FROM contact_messages WHERE ip_hash = ? AND created_at > ?').bind(ipHash, t - 3600).first();
  if (mine.n >= 5) fail(429, 'too_many', 'You have sent several messages in the last hour. Try again later.');
  const all = await env.DB.prepare('SELECT COUNT(*) AS n FROM contact_messages WHERE created_at > ?').bind(t - 86400).first();
  if (all.n >= 500) fail(429, 'too_many', 'We are getting a lot of messages right now. Try again tomorrow.');

  const member = await currentMember(env, request);
  const id = uid();
  await env.DB.prepare('INSERT INTO contact_messages (id, topic, subject, email, message, member_id, page, ip_hash, created_at) VALUES (?,?,?,?,?,?,?,?,?)')
    .bind(id, topic, subject, email, message, member ? member.id : null, page, ipHash, t).run();

  // A copy by email, only when a mail service and an inbox are set up (CONTACT_TO). It never blocks the answer.
  if (env.CONTACT_TO && mailIsOn(env)) {
    try {
      await sendEmail(env, {
        to: env.CONTACT_TO,
        subject: `[TagTheTop] ${TOPICS[topic]}: ${subject}`,
        text: `From: ${email}${member ? ` (member ${member.initials})` : ''}\nTopic: ${TOPICS[topic]}\n\n${message}\n\nReply to the sender at ${email}. All messages: /admin-messages.html`,
      });
    } catch (err) { console.error('contact forward', err && err.message); }
  }
  return json({ ok: true }, 201);
}

const view = (r, replies) => ({
  id: r.id, topic: r.topic, topicName: TOPICS[r.topic] || r.topic, subject: r.subject || null, email: r.email, message: r.message,
  member: r.member_id && r.initials ? { id: r.member_id, initials: r.initials } : null,
  page: r.page, status: r.status, createdAt: r.created_at, doneAt: r.done_at,
  replies: (replies || []).filter((x) => x.message_id === r.id).map((x) => ({ id: x.id, body: x.body, replyTo: x.reply_to, admin: x.initials || null, createdAt: x.created_at })),
});

// Replies can be sent from the admin when mail really goes out, or on a local server (written to the log there).
const canSend = (env, request) => mailIsOn(env) || (env.DEV_SHOW_CODES === '1' && ['localhost', '127.0.0.1'].includes(new URL(request.url).hostname));

// GET /api/admin/messages?status=new|done|all
export async function listMessages({ env, request, url }) {
  const admin = await requireAdmin(env, request);
  const status = ['new', 'done', 'all'].includes(url.searchParams.get('status')) ? url.searchParams.get('status') : 'new';
  const limit = intIn(url.searchParams.get('limit'), 1, 200, 100);
  const rows = (await env.DB.prepare(
    `SELECT c.*, m.initials FROM contact_messages c LEFT JOIN members m ON m.id = c.member_id
      ${status === 'all' ? '' : 'WHERE c.status = ?'} ORDER BY c.created_at DESC LIMIT ${limit}`
  ).bind(...(status === 'all' ? [] : [status])).all()).results;
  const ids = rows.map((r) => r.id);
  const replies = ids.length ? (await env.DB.prepare(
    `SELECT x.*, m.initials FROM contact_replies x LEFT JOIN members m ON m.id = x.admin_id WHERE x.message_id IN (${ids.map(() => '?').join(',')}) ORDER BY x.created_at`
  ).bind(...ids).all()).results : [];
  const counts = (await env.DB.prepare('SELECT status, COUNT(*) AS n FROM contact_messages GROUP BY status').all()).results;
  const n = (s) => (counts.find((c) => c.status === s) || { n: 0 }).n;
  const saved = await env.DB.prepare("SELECT value FROM settings WHERE key = 'contact_reply_to'").first();
  return json({
    messages: rows.map((r) => view(r, replies)), counts: { new: n('new'), done: n('done') },
    mail: { on: canSend(env, request), replyTo: saved ? saved.value : (admin.email || '') },
  });
}

// PATCH /api/admin/messages/:id  { status: 'new' | 'done' }
export async function updateMessage({ env, request, params }) {
  const admin = await requireAdmin(env, request);
  const body = await readJson(request);
  const status = ['new', 'done'].includes(body.status) ? body.status : fail(400, 'bad_status', 'Choose new or done.');
  const row = await env.DB.prepare('SELECT id, status FROM contact_messages WHERE id = ?').bind(params.id).first();
  if (!row) fail(404, 'not_found', 'That message was not found.');
  await env.DB.prepare('UPDATE contact_messages SET status = ?, done_at = ? WHERE id = ?').bind(status, status === 'done' ? now() : null, row.id).run();
  await logAdmin(env, admin, status === 'done' ? 'message.done' : 'message.reopen', 'message', row.id, null);
  return json({ ok: true });
}

// POST /api/admin/messages/:id/reply  { body, replyTo }
// Emails the sender from the site's address. Their answer goes to replyTo, which is remembered for next time.
export async function replyToMessage({ env, request, params }) {
  const admin = await requireAdmin(env, request);
  if (!canSend(env, request)) fail(503, 'mail_off', 'Sending mail is not set up yet. Use Open in mail app for now.');
  const body = await readJson(request, 40_000);
  const text = cleanText(String(body.body ?? '').replace(/\u0000/g, ''), 5000, { required: true, name: 'reply' });
  let replyTo;
  try { replyTo = cleanEmail(body.replyTo); } catch { fail(400, 'bad_reply_to', 'Enter the address replies should go to.', { field: 'replyTo' }); }
  const msg = await env.DB.prepare('SELECT * FROM contact_messages WHERE id = ?').bind(params.id).first();
  if (!msg) fail(404, 'not_found', 'That message was not found.');
  const t = now();
  const sent = await env.DB.prepare('SELECT COUNT(*) AS n FROM contact_replies WHERE created_at > ?').bind(t - 86400).first();
  if (sent.n >= 90) fail(429, 'too_many', 'The daily sending limit is close. Try again tomorrow.');
  const when = new Date(msg.created_at * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'Asia/Seoul' });
  const quoted = msg.message.split('\n').map((l) => '> ' + l).join('\n');
  try {
    await sendEmail(env, {
      to: msg.email,
      replyTo,
      subject: 'Re: ' + (msg.subject || 'your message to TagTheTop'),
      text: `${text}\n\n--\nTagTheTop\nhttps://tagthetop.com\n\nOn ${when} you wrote:\n${quoted}`,
    });
  } catch (err) {
    console.error('contact reply', err && err.message);
    fail(502, 'mail_failed', 'The mail service did not take the reply. Try again in a minute.');
  }
  const id = uid();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO contact_replies (id, message_id, admin_id, reply_to, body, created_at) VALUES (?,?,?,?,?,?)').bind(id, msg.id, admin.id, replyTo, text, t),
    env.DB.prepare("UPDATE contact_messages SET status = 'done', done_at = COALESCE(done_at, ?) WHERE id = ?").bind(t, msg.id),
    env.DB.prepare(`INSERT INTO settings (key, value, updated_at, updated_by) VALUES ('contact_reply_to', ?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by`).bind(replyTo, t, admin.id),
  ]);
  await logAdmin(env, admin, 'message.reply', 'message', msg.id, { replyTo });
  return json({ ok: true, reply: { id, body: text, replyTo, admin: admin.initials, createdAt: t } }, 201);
}
