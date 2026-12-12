-- The Contact form asks for a subject line (required from now on; older messages have none).
ALTER TABLE contact_messages ADD COLUMN subject TEXT;
