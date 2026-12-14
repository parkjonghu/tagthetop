-- The launch pack is not sold yet: take it off the shop. The Gift Shop's top card shows the new avatars instead.
UPDATE items SET status = 'off' WHERE kind = 'pack';
