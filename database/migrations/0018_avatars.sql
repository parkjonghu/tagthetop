-- Avatars: a small picture before the initials on rank cards, record pages and in the menu.
-- The 16 free ones are listed in the code (server/src/lib/avatars.js); the paid ones are Gift Shop
-- items of the new kind 'avatar'. members.avatar holds the avatar's slug; NULL = the initials tile.
-- Photos can no longer be uploaded. member_photos and members.photo_url stay until the old photos are removed.

PRAGMA defer_foreign_keys = true;

-- items.kind gets 'avatar'. SQLite cannot change a CHECK, so the table is copied.
CREATE TABLE items_new (
  id          TEXT PRIMARY KEY,
  kind        TEXT NOT NULL CHECK (kind IN ('skin', 'stamp', 'pack', 'avatar')),
  slug        TEXT NOT NULL,
  name        TEXT NOT NULL,
  price_cents INTEGER NOT NULL DEFAULT 0,      -- 0 = free for everyone
  list_cents  INTEGER,                         -- price before a discount, shown struck through
  currency    TEXT NOT NULL DEFAULT 'USD',
  details     TEXT,                            -- JSON. stamp: {text,bg}. pack: {items:[item ids]}
  status      TEXT NOT NULL DEFAULT 'on' CHECK (status IN ('on', 'off')),
  sort        INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL,
  UNIQUE (kind, slug)
);
INSERT INTO items_new (id, kind, slug, name, price_cents, list_cents, currency, details, status, sort, created_at)
  SELECT id, kind, slug, name, price_cents, list_cents, currency, details, status, sort, created_at FROM items;
DROP TABLE items;
ALTER TABLE items_new RENAME TO items;

ALTER TABLE members ADD COLUMN avatar TEXT;

-- The picture is web/avatars/<slug>.svg.
INSERT INTO items (id, kind, slug, name, price_cents, list_cents, details, sort, created_at) VALUES
  ('avatar_champ', 'avatar', 'champ', 'Champ', 99, NULL, NULL, 210, 1797177600),
  ('avatar_astro', 'avatar', 'astro', 'Astro', 99, NULL, NULL, 220, 1797177600),
  ('avatar_ninja', 'avatar', 'ninja', 'Ninja', 99, NULL, NULL, 230, 1797177600);
