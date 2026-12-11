-- Visit counting without cookies (see server/src/routes/traffic.js).
-- visit_days: one row per browser per day, only to count each visitor once a day. The id is a keyed
-- hash of IP + browser + day with a key that changes daily, so it cannot be joined across days or
-- turned back into an IP. Rows older than two days are deleted.
CREATE TABLE visit_days (
  day      TEXT NOT NULL,              -- YYYY-MM-DD, Korea time
  vid      TEXT NOT NULL,
  first_at INTEGER NOT NULL,
  hits     INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (day, vid)
);

-- traffic_daily: counters kept for good. metric is one of
--   visitors (key ''), pageviews (key = page), sources, countries, devices, landings (key = value),
--   plays, share_plays (key = game slug). Signed-in admins and bots are not counted.
CREATE TABLE traffic_daily (
  day    TEXT NOT NULL,
  metric TEXT NOT NULL,
  key    TEXT NOT NULL DEFAULT '',
  n      INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, metric, key)
);
