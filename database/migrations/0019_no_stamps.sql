-- Message stamps are taken out of the service for now (too much for the first version).
-- The stamp items are switched off rather than deleted, so they can come back later;
-- no card shows a stamp any more. members.card_stamp stays as an unused column.
UPDATE items SET status = 'off' WHERE kind = 'stamp';
UPDATE members SET card_stamp = NULL WHERE card_stamp IS NOT NULL;
