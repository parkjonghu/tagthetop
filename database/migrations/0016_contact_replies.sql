-- Replies an admin sends from Messages. The text is kept with the message so the next admin sees it.
-- reply_to is the address the sender's own answer goes to (the Reply-To of the email).
CREATE TABLE contact_replies (
  id TEXT PRIMARY KEY,
  message_id TEXT NOT NULL REFERENCES contact_messages(id),
  admin_id TEXT,
  reply_to TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX contact_replies_message ON contact_replies (message_id, created_at);
