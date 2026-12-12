-- Messages sent from the Contact page. Read in the admin under Messages.
-- The sender's email is kept only to reply; ip_hash is a keyed hash used to limit how many
-- messages one connection can send, never the address itself.
CREATE TABLE contact_messages (
  id TEXT PRIMARY KEY,
  topic TEXT NOT NULL,             -- question | problem | record | game | business
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  member_id TEXT,                  -- set when the sender was logged in (no link kept after the account is deleted)
  page TEXT,                       -- the page they came from, when known
  ip_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new', -- new | done
  created_at INTEGER NOT NULL,
  done_at INTEGER
);
CREATE INDEX contact_messages_status ON contact_messages (status, created_at);
CREATE INDEX contact_messages_ip ON contact_messages (ip_hash, created_at);
