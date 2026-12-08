-- Pictures uploaded in the admin (home page slides, banners, later game thumbnails).
-- Served at /api/images/<id>. Kept in the database for now; the address stays the same
-- when the files move to file storage.
CREATE TABLE images (
  id          TEXT PRIMARY KEY,
  mime        TEXT NOT NULL,
  data        BLOB NOT NULL,
  bytes       INTEGER NOT NULL,
  purpose     TEXT,                 -- 'slide' | 'banner' | 'thumb' ...
  created_by  TEXT REFERENCES members(id),
  created_at  INTEGER NOT NULL
);
