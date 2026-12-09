-- Every record gets a short code for its own page: tagthetop.com/r/<code>.
-- rank_at: the rank the score had when it was registered (the page says "was #1 when set").
-- card_image / card_look: the share picture made in the member's browser, and the skin, stamp and
--   initials it was drawn with, so it is redrawn when those change.
-- link_views: how often the record page was opened. plays.ref_code: plays started from a record page.
ALTER TABLE records ADD COLUMN code TEXT;
ALTER TABLE records ADD COLUMN rank_at INTEGER;
ALTER TABLE records ADD COLUMN card_image TEXT REFERENCES images(id);
ALTER TABLE records ADD COLUMN card_look TEXT;
ALTER TABLE records ADD COLUMN link_views INTEGER NOT NULL DEFAULT 0;
UPDATE records SET code = lower(hex(randomblob(5))) WHERE code IS NULL;
CREATE UNIQUE INDEX records_code ON records (code);
ALTER TABLE plays ADD COLUMN ref_code TEXT;
CREATE INDEX plays_ref ON plays (ref_code) WHERE ref_code IS NOT NULL;
