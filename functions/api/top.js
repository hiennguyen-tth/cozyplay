// GET /api/top?game=&board=&period=day|week|all&n=20&id=  -> {ok, rows:[{name, score, me}]}
import { GAMES, json, cleanId, cleanBoard, periodWhere, ensureSchema } from './_lib.js';

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ ok: false, error: 'no-db', rows: [] }, 503);
  const u = new URL(request.url);
  const game = u.searchParams.get('game') || '';
  const board = cleanBoard(u.searchParams.get('board'));
  const period = ['day', 'week', 'all'].includes(u.searchParams.get('period')) ? u.searchParams.get('period') : 'week';
  const n = Math.min(Math.max(parseInt(u.searchParams.get('n') || '20', 10) || 20, 1), 50);
  const me = cleanId(u.searchParams.get('id'));
  if (!GAMES.has(game) || !board) return json({ ok: false, error: 'invalid', rows: [] }, 400);
  await ensureSchema(env.DB);
  const w = periodWhere(period);
  const { results } = await env.DB.prepare(
    `SELECT player, MAX(score) AS score, (SELECT name FROM scores s2 WHERE s2.game = s.game AND s2.board = s.board
        AND s2.player = s.player ORDER BY ts DESC LIMIT 1) AS name
     FROM scores s WHERE game = ? AND board = ? AND ${w.sql}
     GROUP BY player ORDER BY score DESC LIMIT ?`
  ).bind(game, board, ...w.args, n).all();
  const rows = (results || []).map((r) => ({ name: r.name, score: r.score, me: r.player === me }));
  return new Response(JSON.stringify({ ok: true, rows }), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=20' },
  });
}
