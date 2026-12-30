CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  category TEXT NOT NULL,
  message TEXT NOT NULL,
  contact TEXT,
  page TEXT,
  user_agent TEXT,
  lang TEXT
);

CREATE TABLE IF NOT EXISTS leaderboard (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  week INTEGER NOT NULL,
  mode TEXT NOT NULL,
  player_name TEXT NOT NULL,
  score REAL NOT NULL,
  created_at TEXT NOT NULL,
  ip_hash TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_lb_week_score ON leaderboard(week, score DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_lb_unique_entry ON leaderboard(week, mode, player_name, ip_hash);

CREATE TABLE IF NOT EXISTS telemetry (
  day TEXT NOT NULL,
  mode TEXT NOT NULL,
  edition TEXT NOT NULL,
  plays INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, mode, edition)
);

CREATE TABLE IF NOT EXISTS entitlements (
  code_hash TEXT PRIMARY KEY,
  pack_id TEXT NOT NULL,
  items_json TEXT NOT NULL,
  source TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
