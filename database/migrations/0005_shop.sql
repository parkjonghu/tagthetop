-- Gift Shop: things a member can own and put on the rank card.
-- kind: skin (look of the card), stamp (badge on the message), pack (several items sold together).
-- slug is the key the page styles use (skin "neon" -> data-skin="neon").
CREATE TABLE items (
  id          TEXT PRIMARY KEY,
  kind        TEXT NOT NULL CHECK (kind IN ('skin', 'stamp', 'pack')),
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

-- One row per payment attempt. Filled in when payments open.
CREATE TABLE orders (
  id           TEXT PRIMARY KEY,
  member_id    TEXT REFERENCES members(id),    -- kept for the books; cleared when the account is deleted
  item_id      TEXT NOT NULL REFERENCES items(id),
  price_cents  INTEGER NOT NULL,
  currency     TEXT NOT NULL,
  status       TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'refunded')),
  provider     TEXT,
  provider_ref TEXT,
  created_at   INTEGER NOT NULL,
  paid_at      INTEGER
);
CREATE INDEX orders_member ON orders(member_id, created_at);

-- What each member owns. Free items are owned by everyone and have no row here.
CREATE TABLE member_items (
  member_id   TEXT NOT NULL REFERENCES members(id),
  item_id     TEXT NOT NULL REFERENCES items(id),
  source      TEXT NOT NULL DEFAULT 'purchase' CHECK (source IN ('purchase', 'pack', 'grant')),
  order_id    TEXT REFERENCES orders(id),
  acquired_at INTEGER NOT NULL,
  PRIMARY KEY (member_id, item_id)
);

-- What the member's card uses now. NULL skin = the free Classic skin, NULL stamp = no stamp.
ALTER TABLE members ADD COLUMN card_skin TEXT REFERENCES items(id);
ALTER TABLE members ADD COLUMN card_stamp TEXT REFERENCES items(id);

INSERT INTO items (id, kind, slug, name, price_cents, list_cents, details, sort, created_at) VALUES
  ('skin_classic', 'skin', 'classic', 'Classic', 0, NULL, NULL, 10, 1796774400),
  ('skin_neon',    'skin', 'neon',    'Neon',    99, NULL, NULL, 20, 1796774400),
  ('skin_gold',    'skin', 'gold',    'Gold',    99, NULL, NULL, 30, 1796774400),
  ('skin_sweet',   'skin', 'sweet',   'Sweet',   99, NULL, NULL, 40, 1796774400),
  ('skin_pixel',   'skin', 'pixel',   'Pixel',   99, NULL, NULL, 50, 1796774400),
  ('skin_comic',   'skin', 'comic',   'Comic',   99, NULL, NULL, 60, 1796774400),
  ('stamp_gg',      'stamp', 'gg',      'GG stamp',      49, NULL, '{"text":"GG","bg":"var(--lime)"}',      110, 1796774400),
  ('stamp_rematch', 'stamp', 'rematch', 'Rematch stamp', 49, NULL, '{"text":"Rematch","bg":"var(--sun)"}',  120, 1796774400),
  ('stamp_no1',     'stamp', 'no1',     'No. 1 stamp',   49, NULL, '{"text":"No. 1","bg":"var(--mint)"}',   130, 1796774400),
  ('pack_launch',   'pack',  'launch',  'Launch pack',  199, 297,  '{"items":["skin_neon","skin_gold","skin_sweet"]}', 5, 1796774400);
