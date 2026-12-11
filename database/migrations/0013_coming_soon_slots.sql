-- The sample games from the starting catalogue become plain "Coming soon" slots: no made-up title,
-- genre, developer or text. A slot is an open game with no game link; the site shows it as an
-- empty card that cannot be opened, keeps it out of the Hall of Fame, and lists it after real
-- games. Filling a slot in the admin (title, link, ...) turns it into a real game.
-- Only rows still without a game link are touched, so a sample already made real stays as it is.

-- the draft and hidden samples are not slots on the site: removed (they have no records)
DELETE FROM plays WHERE game_id IN ('g_color-sort', 'g_tower-hop') AND record_id IS NULL;
DELETE FROM games WHERE id IN ('g_color-sort', 'g_tower-hop') AND build_url IS NULL
  AND NOT EXISTS (SELECT 1 FROM records r WHERE r.game_id = games.id)
  AND NOT EXISTS (SELECT 1 FROM plays p WHERE p.game_id = games.id);

-- the open samples: one name for all, numbered addresses
UPDATE games SET
    title = 'Coming soon',
    slug = 'coming-soon-' || (SELECT COUNT(*) FROM games g2
                              WHERE g2.id IN ('g_bubble-shooter','g_jump-runner','g_minesweeper','g_solitaire','g_snake','g_tile-match','g_space-dodger','g_word-hunt','g_fruit-slice','g_maze-escape','g_pixel-racer','g_sudoku','g_memory-match','g_pinball')
                                AND g2.build_url IS NULL AND g2.sort_order <= games.sort_order),
    genre_id = NULL, developer_id = NULL, description = NULL, controls = NULL, blurb = NULL, details = NULL,
    thumb_url = NULL, exclusive = 0, status = 'live', new_until = NULL, updated_at = unixepoch()
  WHERE id IN ('g_bubble-shooter','g_jump-runner','g_minesweeper','g_solitaire','g_snake','g_tile-match','g_space-dodger','g_word-hunt','g_fruit-slice','g_maze-escape','g_pixel-racer','g_sudoku','g_memory-match','g_pinball')
    AND build_url IS NULL;

-- made-up developers that no game uses any more
DELETE FROM developers WHERE id IN ('d_paddle-co','d_bricksmith','d_two-tiles','d_pop-lab','d_leap-works','d_grid-garden','d_deck-hands','d_pixel-pond')
  AND NOT EXISTS (SELECT 1 FROM games g WHERE g.developer_id = developers.id);
