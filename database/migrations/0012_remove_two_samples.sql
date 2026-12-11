-- Remove two sample games from the starting catalogue at the owner's request: Brick Breaker and
-- Block Stack. They never had a game link and have no records. Starts that never produced a score
-- go with them; a game that has records is left alone.
DELETE FROM plays WHERE game_id IN ('g_brick-breaker', 'g_block-stack') AND record_id IS NULL;
DELETE FROM games WHERE id IN ('g_brick-breaker', 'g_block-stack')
  AND NOT EXISTS (SELECT 1 FROM records r WHERE r.game_id = games.id)
  AND NOT EXISTS (SELECT 1 FROM plays p WHERE p.game_id = games.id);
