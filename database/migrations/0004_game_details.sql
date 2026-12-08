-- More of what the admin's game form holds.
ALTER TABLE games ADD COLUMN blurb TEXT;          -- one line under the title
ALTER TABLE games ADD COLUMN details TEXT;        -- JSON: control rows, scoring rows, checks done, days shown as new
ALTER TABLE games ADD COLUMN new_until INTEGER;   -- shown as "new" until this time, then as a normal game
