// Shared helpers for CozyPlay leaderboard functions (Cloudflare Pages Functions + D1 binding "DB").
//
// Schema (run once in the D1 console):
//   CREATE TABLE IF NOT EXISTS scores (game TEXT NOT NULL, board TEXT NOT NULL, player TEXT NOT NULL,
//     name TEXT NOT NULL, score INTEGER NOT NULL, day TEXT NOT NULL, ts INTEGER NOT NULL,
//     PRIMARY KEY (game, board, player, day));
//   CREATE INDEX IF NOT EXISTS idx_rank ON scores (game, board, day, score DESC);
// One row per player per board per UTC day (keeps their best of the day) — "week" and "all"
// are computed by MAX over days, so storage stays small.

export const GAMES = new Set(['camo-critter', 'shout-hop', 'wash-3d', 'snow-globe', 'cat-cafe', 'lanternfall', 'postcard-planet', 'snail-knight', 'inkfog-isles', 'one-yank-dinner']);
export const MAX_SCORE = 2_000_000_000;

export const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

export const today = () => new Date().toISOString().slice(0, 10);
export const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);

export const cleanName = (s) => String(s || '').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 16);
export const cleanId = (s) => String(s || '').replace(/[^a-zA-Z0-9-]/g, '').slice(0, 40);
export const cleanBoard = (s) => String(s || '').replace(/[^a-z0-9:_-]/gi, '').slice(0, 32);

// very small profanity filter for public nicknames
const BAD = /(fuck|shit|bitch|cunt|nigg|fag|porn|sex|dick|pussy|rape|hitler|nazi)/i;
export const safeName = (n) => (BAD.test(n) ? 'Player' : n);

// Create the table on first use (once per isolate) so no manual console step is needed.
let schemaReady = false;
export async function ensureSchema(db) {
  if (schemaReady) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS scores (game TEXT NOT NULL, board TEXT NOT NULL, player TEXT NOT NULL,
      name TEXT NOT NULL, score INTEGER NOT NULL, day TEXT NOT NULL, ts INTEGER NOT NULL,
      PRIMARY KEY (game, board, player, day))`),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_rank ON scores (game, board, day, score DESC)'),
  ]);
  schemaReady = true;
}

export function periodWhere(period) {
  if (period === 'day') return { sql: 'day = ?', args: [today()] };
  if (period === 'week') return { sql: 'day >= ?', args: [daysAgo(6)] };
  return { sql: '1 = 1', args: [] };
}
