-- Flags: every record already keeps the country it was registered from (records.country).
-- A member can hide it; the boards then show the question-mark flag for all their records.
ALTER TABLE members ADD COLUMN hide_country INTEGER NOT NULL DEFAULT 0;
