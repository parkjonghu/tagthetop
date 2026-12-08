-- TagTheTop: first schema.
-- Rules for every table (keep these in later migrations):
--   * ids are random text (UUID), never reused, safe to move to another database
--   * times are whole seconds since 1970 (UTC)
--   * nothing is hard-deleted except sessions and email codes; rows get a status instead
--   * never edit this file after it has run in production: add a new numbered file

-- Lookup: game genres. A table, not a fixed list, so genres can be added from the admin later.
CREATE TABLE genres (
  id          TEXT PRIMARY KEY,            -- 'arcade'
  name        TEXT NOT NULL,               -- 'Arcade'
  color       TEXT NOT NULL,               -- '#ffd23f'
  sort_order  INTEGER NOT NULL DEFAULT 0
);

INSERT INTO genres (id, name, color, sort_order) VALUES
  ('arcade', 'Arcade', '#ffd23f', 1),
  ('puzzle', 'Puzzle', '#2ee6d6', 2),
  ('action', 'Action', '#ff3d8b', 3),
  ('card-board', 'Card & Board', '#7b5cff', 4);

-- Game studios we have a contract with.
CREATE TABLE developers (
  id                 TEXT PRIMARY KEY,
  name               TEXT NOT NULL,
  contact_email      TEXT,
  -- Developer's share (percent) of rewarded-video and in-game revenue. Banner revenue is ours.
  revenue_share_pct  INTEGER NOT NULL DEFAULT 60 CHECK (revenue_share_pct BETWEEN 0 AND 100),
  note               TEXT,
  status             TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended')),
  created_at         INTEGER NOT NULL,
  updated_at         INTEGER NOT NULL
);

CREATE TABLE games (
  id            TEXT PRIMARY KEY,
  slug          TEXT NOT NULL UNIQUE,       -- address: /games/<slug>
  title         TEXT NOT NULL,
  genre_id      TEXT REFERENCES genres(id),
  developer_id  TEXT REFERENCES developers(id),
  description   TEXT,
  controls      TEXT,
  thumb_url     TEXT,
  build_url     TEXT,                       -- where the already-hosted game runs
  exclusive     INTEGER NOT NULL DEFAULT 0, -- exclusive games use a 70:30 split
  -- Ranking method
  rank_order    TEXT NOT NULL DEFAULT 'high' CHECK (rank_order IN ('high', 'low')),
  score_unit    TEXT,                       -- 'pts', 'sec' ... shown next to the score
  review_above  INTEGER,                    -- scores beyond this wait for admin review
  min_play_seconds INTEGER NOT NULL DEFAULT 3,
  status        TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'new', 'live', 'hidden')),
  sort_order    INTEGER NOT NULL DEFAULT 0,
  plays         INTEGER NOT NULL DEFAULT 0,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  published_at  INTEGER
);
CREATE INDEX games_status ON games (status, sort_order);

CREATE TABLE members (
  id             TEXT PRIMARY KEY,
  initials       TEXT NOT NULL,             -- 3 chars, A-Z 0-9, not unique
  email          TEXT,                      -- contact address; sign-in lives in member_identities
  photo_url      TEXT,
  alerts_rank    INTEGER NOT NULL DEFAULT 1,
  alerts_new_games INTEGER NOT NULL DEFAULT 0,
  locale         TEXT,
  country        TEXT,
  role           TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  status         TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'muted', 'suspended', 'deleted')),
  status_reason  TEXT,
  status_until   INTEGER,                   -- NULL = until lifted
  created_at     INTEGER NOT NULL,
  updated_at     INTEGER NOT NULL,
  last_login_at  INTEGER,
  deleted_at     INTEGER
);
CREATE INDEX members_status ON members (status, created_at);
CREATE INDEX members_email ON members (email);

-- One row per way of signing in. A member can have several (Google and email, ...),
-- and new providers need no schema change.
CREATE TABLE member_identities (
  id            TEXT PRIMARY KEY,
  member_id     TEXT NOT NULL REFERENCES members(id),
  provider      TEXT NOT NULL,              -- 'email' | 'google' | 'apple' | ...
  provider_uid  TEXT NOT NULL,              -- email address, or the provider's user id
  email         TEXT,
  created_at    INTEGER NOT NULL,
  last_used_at  INTEGER,
  UNIQUE (provider, provider_uid)
);
CREATE INDEX member_identities_member ON member_identities (member_id);

CREATE TABLE member_photos (
  member_id   TEXT PRIMARY KEY REFERENCES members(id),
  mime        TEXT NOT NULL,
  data        BLOB NOT NULL,                -- small square image; moves to file storage later
  updated_at  INTEGER NOT NULL
);

-- Signed-in browsers. The cookie holds a random token; only its hash is stored.
CREATE TABLE sessions (
  token_hash  TEXT PRIMARY KEY,
  member_id   TEXT NOT NULL REFERENCES members(id),
  created_at  INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL,
  user_agent  TEXT
);
CREATE INDEX sessions_member ON sessions (member_id);
CREATE INDEX sessions_expires ON sessions (expires_at);

-- Six-digit email codes. Only the hash is stored.
CREATE TABLE email_codes (
  id           TEXT PRIMARY KEY,
  email        TEXT NOT NULL,
  code_hash    TEXT NOT NULL,
  attempts     INTEGER NOT NULL DEFAULT 0,
  ip_hash      TEXT,
  created_at   INTEGER NOT NULL,
  expires_at   INTEGER NOT NULL,
  consumed_at  INTEGER
);
CREATE INDEX email_codes_email ON email_codes (email, created_at);
CREATE INDEX email_codes_ip ON email_codes (ip_hash, created_at);

-- One row each time a game is opened. A score can only be registered against a play,
-- once, and not sooner than the game's minimum play time.
CREATE TABLE plays (
  id           TEXT PRIMARY KEY,
  game_id      TEXT NOT NULL REFERENCES games(id),
  member_id    TEXT REFERENCES members(id), -- NULL when the player was not signed in
  ip_hash      TEXT,
  started_at   INTEGER NOT NULL,
  record_id    TEXT                          -- set when a score is registered
);
CREATE INDEX plays_game ON plays (game_id, started_at);

CREATE TABLE records (
  id             TEXT PRIMARY KEY,
  game_id        TEXT NOT NULL REFERENCES games(id),
  member_id      TEXT NOT NULL REFERENCES members(id),
  play_id        TEXT UNIQUE REFERENCES plays(id),
  score          INTEGER NOT NULL,
  initials       TEXT NOT NULL,             -- as shown when the record was made
  message        TEXT,
  message_hidden INTEGER NOT NULL DEFAULT 0,
  -- public: on the board. review: waiting for an admin. removed: taken off by an admin.
  status         TEXT NOT NULL DEFAULT 'public' CHECK (status IN ('public', 'review', 'removed')),
  -- 1 on the member's best public record for this game. The board lists these only.
  is_best        INTEGER NOT NULL DEFAULT 0,
  country        TEXT,
  created_at     INTEGER NOT NULL,
  updated_at     INTEGER NOT NULL
);
CREATE INDEX records_board ON records (game_id, is_best, score);
CREATE INDEX records_member ON records (member_id, created_at);
CREATE INDEX records_member_game ON records (member_id, game_id, status);
CREATE INDEX records_status ON records (status, created_at);

CREATE TABLE reports (
  id            TEXT PRIMARY KEY,
  record_id     TEXT NOT NULL REFERENCES records(id),
  reporter_id   TEXT REFERENCES members(id),
  reason        TEXT NOT NULL,              -- 'message' | 'score' | 'other'
  note          TEXT,
  status        TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'kept', 'actioned')),
  resolved_by   TEXT REFERENCES members(id),
  resolved_at   INTEGER,
  created_at    INTEGER NOT NULL
);
CREATE INDEX reports_status ON reports (status, created_at);
CREATE INDEX reports_record ON reports (record_id);

-- Site-wide settings, one JSON value per key ('home', ...). New settings need no schema change.
CREATE TABLE settings (
  key         TEXT PRIMARY KEY,
  value       TEXT NOT NULL,
  updated_at  INTEGER NOT NULL,
  updated_by  TEXT REFERENCES members(id)
);

-- Every change made in the admin.
CREATE TABLE admin_log (
  id           TEXT PRIMARY KEY,
  admin_id     TEXT REFERENCES members(id),
  action       TEXT NOT NULL,               -- 'game.update', 'member.suspend', ...
  target_type  TEXT,
  target_id    TEXT,
  detail       TEXT,                        -- JSON
  created_at   INTEGER NOT NULL
);
CREATE INDEX admin_log_time ON admin_log (created_at);
CREATE INDEX admin_log_target ON admin_log (target_type, target_id);
