// Gift Shop: what is on sale, what a member owns, and what their rank card uses.
import { now, json, fail, readJson } from '../lib/core.js';
import { currentMember, requireMember } from '../lib/session.js';

function itemView(row) {
  let details = null;
  try { details = row.details ? JSON.parse(row.details) : null; } catch { details = null; }
  return {
    id: row.id, kind: row.kind, slug: row.slug, name: row.name,
    price: row.price_cents, listPrice: row.list_cents, currency: row.currency, details,
    createdAt: row.created_at, sold: row.sold || 0,   // for the shop's New and Popular order
  };
}

async function ownedIds(env, memberId) {
  const rows = await env.DB.prepare('SELECT item_id FROM member_items WHERE member_id = ?').bind(memberId).all();
  return new Set(rows.results.map((r) => r.item_id));
}

// Everything on sale. For a signed-in member each item also says whether they own it.
export async function listShop({ env, request }) {
  const member = await currentMember(env, request);
  const rows = await env.DB.prepare(
    "SELECT i.*, (SELECT COUNT(*) FROM member_items mi WHERE mi.item_id = i.id) AS sold FROM items i WHERE i.status = 'on' ORDER BY i.sort, i.id"
  ).all();
  const owned = member ? await ownedIds(env, member.id) : new Set();
  const items = rows.results.map((row) => {
    const item = itemView(row);
    item.owned = item.price === 0 || owned.has(item.id);
    if (item.kind === 'pack') {
      const inside = (item.details && item.details.items) || [];
      item.owned = inside.length > 0 && inside.every((id) => owned.has(id));
    }
    return item;
  });
  return json({ items, open: false, signedIn: !!member });
}

// Payments are not connected yet. The orders table is ready for when they are.
export async function buy({ env, request }) {
  await requireMember(env, request);
  const body = await readJson(request);
  const item = await env.DB.prepare("SELECT id FROM items WHERE id = ? AND status = 'on'").bind(String(body.itemId || '')).first();
  if (!item) fail(404, 'no_item', 'That item is not on sale.');
  fail(503, 'shop_closed', 'Buying is not open yet. It opens soon.');
}

// The member's own items, what the card uses now, and their purchases.
export async function myItems({ env, request }) {
  const member = await requireMember(env, request);
  const rows = await env.DB.prepare(
    `SELECT i.*, mi.acquired_at FROM items i LEFT JOIN member_items mi ON mi.item_id = i.id AND mi.member_id = ?
     WHERE i.kind != 'pack' AND (mi.member_id IS NOT NULL OR (i.price_cents = 0 AND i.status = 'on'))
     ORDER BY i.sort, i.id`
  ).bind(member.id).all();
  const items = rows.results.map((row) => ({ ...itemView(row), acquiredAt: row.acquired_at || null }));
  const has = (id) => items.some((i) => i.id === id);
  const skin = member.card_skin && has(member.card_skin) ? member.card_skin : 'skin_classic';
  const stamp = member.card_stamp && has(member.card_stamp) ? member.card_stamp : null;
  const orders = await env.DB.prepare(
    `SELECT o.id, o.price_cents, o.currency, o.paid_at, i.name, i.kind, i.details FROM orders o JOIN items i ON i.id = o.item_id
     WHERE o.member_id = ? AND o.status = 'paid' ORDER BY o.paid_at DESC LIMIT 100`
  ).bind(member.id).all();
  return json({
    items, using: { skin, stamp },
    purchases: orders.results.map((o) => ({ id: o.id, name: o.name, price: o.price_cents, currency: o.currency, paidAt: o.paid_at })),
  });
}

// body: { skin: item id } and/or { stamp: item id | null }. Only owned items can be put on the card.
export async function useItems({ env, request }) {
  const member = await requireMember(env, request);
  const body = await readJson(request);
  const owned = await ownedIds(env, member.id);
  const sets = [], binds = [];
  for (const kind of ['skin', 'stamp']) {
    if (body[kind] === undefined) continue;
    if (body[kind] === null && kind === 'stamp') { sets.push('card_stamp = NULL'); continue; }
    const item = await env.DB.prepare('SELECT id, kind, price_cents FROM items WHERE id = ?').bind(String(body[kind] || '')).first();
    if (!item || item.kind !== kind) fail(400, 'bad_item', 'That item cannot be used there.');
    if (item.price_cents !== 0 && !owned.has(item.id)) fail(403, 'not_owned', 'You do not own that item yet.');
    sets.push(`card_${kind} = ?`); binds.push(item.id);
  }
  if (!sets.length) fail(400, 'nothing', 'Nothing to change.');
  sets.push('updated_at = ?'); binds.push(now(), member.id);
  await env.DB.prepare(`UPDATE members SET ${sets.join(', ')} WHERE id = ?`).bind(...binds).run();
  return json({ ok: true });
}
