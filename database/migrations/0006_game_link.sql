-- What a game tells the site about a round, beyond the score.
-- game_version: the game's own version, so a rule change can be told apart later.
-- mode: for games with modes (easy/hard). One board per game for now; the column lets boards split later.
-- extra: small JSON of round facts from the game (stage, biggest tile ...), shown or analysed later.
ALTER TABLE plays ADD COLUMN game_version TEXT;
ALTER TABLE plays ADD COLUMN mode TEXT;
ALTER TABLE records ADD COLUMN game_version TEXT;
ALTER TABLE records ADD COLUMN mode TEXT;
ALTER TABLE records ADD COLUMN extra TEXT;

-- First real game: 2048 by Gabriele Cirulli (MIT), in /web/games/2048, on the Number Merge entry.
INSERT OR IGNORE INTO developers (id, name, created_at, updated_at) VALUES ('d_gabriele-cirulli', 'Gabriele Cirulli', unixepoch(), unixepoch());
UPDATE games SET title = '2048', developer_id = 'd_gabriele-cirulli', build_url = '/games/2048/',
  controls = 'Arrow keys or swipe', updated_at = unixepoch()
  WHERE id = 'g_number-merge';
