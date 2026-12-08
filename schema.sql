CREATE TABLE IF NOT EXISTS scores (game TEXT NOT NULL, board TEXT NOT NULL, player TEXT NOT NULL, name TEXT NOT NULL, score INTEGER NOT NULL, day TEXT NOT NULL, ts INTEGER NOT NULL, PRIMARY KEY (game, board, player, day));
CREATE INDEX IF NOT EXISTS idx_rank ON scores (game, board, day, score DESC);
