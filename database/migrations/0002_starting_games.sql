-- Starting catalogue: the games shown in the design, so every game has its own page and board.
-- They have no game link yet; add one in the admin when the real build is ready.

INSERT INTO developers (id, name, revenue_share_pct, created_at, updated_at) VALUES
  ('d_paddle-co', 'Paddle & Co', 60, unixepoch(), unixepoch()),
  ('d_bricksmith', 'Bricksmith', 60, unixepoch(), unixepoch()),
  ('d_two-tiles', 'Two Tiles', 60, unixepoch(), unixepoch()),
  ('d_pop-lab', 'Pop Lab', 60, unixepoch(), unixepoch()),
  ('d_leap-works', 'Leap Works', 60, unixepoch(), unixepoch()),
  ('d_grid-garden', 'Grid Garden', 60, unixepoch(), unixepoch()),
  ('d_deck-hands', 'Deck Hands', 60, unixepoch(), unixepoch()),
  ('d_pixel-pond', 'Pixel Pond', 60, unixepoch(), unixepoch());

INSERT INTO games (id, slug, title, genre_id, developer_id, exclusive, status, sort_order, created_at, updated_at, published_at) VALUES
  ('g_brick-breaker', 'brick-breaker', 'Brick Breaker', 'arcade', 'd_paddle-co', 0, 'live', 1, unixepoch(), unixepoch(), unixepoch()),
  ('g_block-stack', 'block-stack', 'Block Stack', 'puzzle', 'd_bricksmith', 1, 'live', 2, unixepoch(), unixepoch(), unixepoch()),
  ('g_number-merge', 'number-merge', 'Number Merge', 'puzzle', 'd_two-tiles', 0, 'live', 3, unixepoch(), unixepoch(), unixepoch()),
  ('g_bubble-shooter', 'bubble-shooter', 'Bubble Shooter', 'arcade', 'd_pop-lab', 0, 'live', 4, unixepoch(), unixepoch(), unixepoch()),
  ('g_jump-runner', 'jump-runner', 'Jump Runner', 'action', 'd_leap-works', 0, 'live', 5, unixepoch(), unixepoch(), unixepoch()),
  ('g_minesweeper', 'minesweeper', 'Minesweeper', 'puzzle', 'd_grid-garden', 0, 'live', 6, unixepoch(), unixepoch(), unixepoch()),
  ('g_solitaire', 'solitaire', 'Solitaire', 'card-board', 'd_deck-hands', 0, 'live', 7, unixepoch(), unixepoch(), unixepoch()),
  ('g_snake', 'snake', 'Snake', 'arcade', 'd_pixel-pond', 0, 'live', 8, unixepoch(), unixepoch(), unixepoch()),
  ('g_tile-match', 'tile-match', 'Tile Match', 'puzzle', 'd_grid-garden', 0, 'live', 9, unixepoch(), unixepoch(), unixepoch()),
  ('g_space-dodger', 'space-dodger', 'Space Dodger', 'action', 'd_leap-works', 0, 'live', 10, unixepoch(), unixepoch(), unixepoch()),
  ('g_word-hunt', 'word-hunt', 'Word Hunt', 'puzzle', 'd_two-tiles', 0, 'live', 11, unixepoch(), unixepoch(), unixepoch()),
  ('g_fruit-slice', 'fruit-slice', 'Fruit Slice', 'action', 'd_pop-lab', 0, 'live', 12, unixepoch(), unixepoch(), unixepoch()),
  ('g_maze-escape', 'maze-escape', 'Maze Escape', 'puzzle', 'd_pixel-pond', 0, 'live', 13, unixepoch(), unixepoch(), unixepoch()),
  ('g_pixel-racer', 'pixel-racer', 'Pixel Racer', 'arcade', 'd_paddle-co', 0, 'live', 14, unixepoch(), unixepoch(), unixepoch()),
  ('g_sudoku', 'sudoku', 'Sudoku', 'puzzle', 'd_grid-garden', 0, 'new', 15, unixepoch(), unixepoch(), unixepoch()),
  ('g_memory-match', 'memory-match', 'Memory Match', 'card-board', 'd_deck-hands', 0, 'new', 16, unixepoch(), unixepoch(), unixepoch()),
  ('g_pinball', 'pinball', 'Pinball', 'action', 'd_bricksmith', 1, 'new', 17, unixepoch(), unixepoch(), unixepoch()),
  ('g_color-sort', 'color-sort', 'Color Sort', 'puzzle', 'd_pop-lab', 0, 'draft', 18, unixepoch(), unixepoch(), NULL),
  ('g_tower-hop', 'tower-hop', 'Tower Hop', 'action', 'd_leap-works', 0, 'hidden', 19, unixepoch(), unixepoch(), NULL);
