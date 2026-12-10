CREATE TABLE IF NOT EXISTS scores (game TEXT NOT NULL, board TEXT NOT NULL, player TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, day TEXT NOT NULL, ts INTEGER NOT NULL, PRIMARY KEY (game, board, player, day));
CREATE INDEX IF NOT EXISTS idx_rank ON scores (game, board, day, score DESC);

-- v2 (off by default, see docs/v2/SHARED_KIT.md section 4): aggregate usage counters written by functions/api/ev.js.
-- Created automatically on first use when METRICS=on; no IP, no IDs, one row per (day, game, event, bucket).
-- CREATE TABLE IF NOT EXISTS ev_daily (day TEXT NOT NULL, game TEXT NOT NULL, event TEXT NOT NULL, bucket TEXT NOT NULL, n INTEGER NOT NULL, w INTEGER NOT NULL, PRIMARY KEY (day, game, event, bucket));
