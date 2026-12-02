// D1 tables for the Instagram comment bot (created on first request by server.ts).
export const IG_SQL = [
  `CREATE TABLE IF NOT EXISTS ig_comments (id TEXT PRIMARY KEY, media_id TEXT NOT NULL, username TEXT NOT NULL DEFAULT '', text TEXT NOT NULL DEFAULT '', category TEXT NOT NULL DEFAULT '', liked INTEGER NOT NULL DEFAULT 0, reply_text TEXT NOT NULL DEFAULT '', reply_id TEXT NOT NULL DEFAULT '', error TEXT NOT NULL DEFAULT '', commented_at TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
  `CREATE INDEX IF NOT EXISTS idx_ig_comments_created ON ig_comments (created_at)`,
  `CREATE TABLE IF NOT EXISTS ig_media (id TEXT PRIMARY KEY, comments_seen INTEGER NOT NULL DEFAULT 0, permalink TEXT NOT NULL DEFAULT '', updated_at TEXT NOT NULL DEFAULT (datetime('now')))`,
  `CREATE TABLE IF NOT EXISTS ig_runs (id INTEGER PRIMARY KEY AUTOINCREMENT, summary TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
];
