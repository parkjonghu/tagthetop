-- Two more real games, both MIT licensed, each in /web/games/<slug>/ with its LICENSE.txt and a credit line.
--   Tower Building by BMQB (github.com/iamkun/tower_game)
--   Radius Raid by Jack Rugile (github.com/jackrugile/radius-raid-js13k)
-- They are listed first (sort_order 0) and shown as new for 14 days.
INSERT OR IGNORE INTO developers (id, name, created_at, updated_at) VALUES
  ('d_bmqb', 'BMQB', unixepoch(), unixepoch()),
  ('d_jack-rugile', 'Jack Rugile', unixepoch(), unixepoch());

INSERT OR IGNORE INTO games (id, slug, title, genre_id, developer_id, description, controls, thumb_url, build_url, exclusive,
    rank_order, score_unit, review_above, min_play_seconds, status, sort_order, created_at, updated_at, published_at, blurb, details, new_until) VALUES
  ('g_tower-building', 'tower-building', 'Tower Building', 'arcade', 'd_bmqb',
    'A crane swings a block over your tower. Drop it at the right moment to stack it. A block that lands dead center is a perfect drop and scores extra, more for each perfect drop in a row. A block that misses costs a heart, and the round ends after three misses. The swing gets faster as the tower grows.',
    'Click: Drop the block; Tap: Drop the block on a touch screen', '/games/tower-building/thumb.jpg', '/games/tower-building/', 0,
    'high', NULL, 20000, 3, 'new', 0, unixepoch(), unixepoch(), unixepoch(),
    'Drop swinging blocks and build the tallest tower', '{"controls": [["Click", "Drop the block"], ["Tap", "Drop the block on a touch screen"]], "scoring": [["Each block that lands", "25"], ["Perfect drop, dead center", "+25"], ["Each perfect drop in a row", "+25 more"]], "tested": {"build": true}, "newDays": 14}', unixepoch() + 14 * 86400),
  ('g_radius-raid', 'radius-raid', 'Radius Raid', 'action', 'd_jack-rugile',
    'Fly a small ship around an open space field and shoot the enemies that close in from every side. Each enemy destroyed adds points, and tougher enemies are worth more. Clear a level to face the next wave. Power-ups give health, slow the enemies or upgrade your shots. The round ends when your health runs out.',
    'W A S D or arrow keys: Move; Mouse: Aim and hold to fire; F: Autofire; P: Pause; M: Sound', '/games/radius-raid/thumb.jpg', '/games/radius-raid/', 0,
    'high', NULL, 200000, 3, 'new', 0, unixepoch(), unixepoch(), unixepoch(),
    'Shoot the waves closing in from every side', '{"controls": [["W A S D", "Move"], ["↑ ← ↓ →", "Move"], ["Mouse", "Aim and hold to fire"], ["F", "Turn autofire on or off"], ["P", "Pause"], ["M", "Sound on or off"]], "scoring": [["Weakest enemy", "5"], ["Each tougher kind", "+5"], ["Toughest enemy", "65"]], "tested": {"build": true}, "newDays": 14}', unixepoch() + 14 * 86400);

-- 2048 had no description or control rows, so its game page showed sample text. Fill them only if still empty.
UPDATE games SET description = 'Slide the tiles on a 4 by 4 board. Two tiles with the same number merge into one with their sum, and the merged value is added to your score. A new tile appears after every move. The round ends when no move is left.'
  WHERE id = 'g_number-merge' AND (description IS NULL OR description = '');
UPDATE games SET details = '{"controls": [["↑ ← ↓ →", "Slide all tiles"], ["Swipe", "Slide all tiles on a touch screen"]], "scoring": [["Merge two tiles", "Their new value"]], "tested": {"build": true}, "newDays": 0}'
  WHERE id = 'g_number-merge' AND (details IS NULL OR details = '' OR details = '{}');
