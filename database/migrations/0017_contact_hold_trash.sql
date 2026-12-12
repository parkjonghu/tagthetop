-- Messages can now be on hold or in the trash (status 'hold' or 'trash').
-- trashed_at: when it went to the trash; it is deleted for good 30 days later.
-- trash_from: the status it had before, so Restore puts it back there.
ALTER TABLE contact_messages ADD COLUMN trashed_at INTEGER;
ALTER TABLE contact_messages ADD COLUMN trash_from TEXT;
