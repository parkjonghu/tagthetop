// Avatars: a picture before the initials. The free ones are everyone's; paid ones are Gift Shop items
// (kind 'avatar') the member has to own. The pictures are web/avatars/<slug>.svg (design/tools/avatars.py).
import { fail } from './core.js';

export const FREE_AVATARS = ['bravo', 'brava', 'blob', 'bot', 'kit', 'boo', 'zip', 'bun', 'chick', 'cube', 'star', 'drop', 'moon', 'spike', 'frog', 'owl', 'rock', 'mush'];

// Slugs of the paid avatars the member owns, in shop order.
export async function ownedAvatars(env, memberId) {
  const rows = await env.DB.prepare(
    `SELECT i.slug FROM items i JOIN member_items mi ON mi.item_id = i.id AND mi.member_id = ?
     WHERE i.kind = 'avatar' ORDER BY i.sort, i.id`
  ).bind(memberId).all();
  return rows.results.map((r) => r.slug);
}

// What may go in members.avatar: null (the initials tile), a free slug, or a paid one the member owns.
export async function cleanAvatar(env, memberId, value) {
  if (value === null || value === '') return null;
  const slug = String(value);
  if (FREE_AVATARS.includes(slug)) return slug;
  const item = await env.DB.prepare("SELECT id, price_cents FROM items WHERE kind = 'avatar' AND slug = ?").bind(slug).first();
  if (!item) fail(400, 'bad_avatar', 'Choose an avatar from the list.');
  if (item.price_cents !== 0) {
    const own = await env.DB.prepare('SELECT 1 FROM member_items WHERE member_id = ? AND item_id = ?').bind(memberId, item.id).first();
    if (!own) fail(403, 'not_owned', 'You do not own that avatar yet.');
  }
  return slug;
}
