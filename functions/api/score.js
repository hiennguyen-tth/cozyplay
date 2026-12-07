// POST /api/score  {game, board, score, name, id}  -> {ok, rank}
import { GAMES, MAX_SCORE, json, today, cleanName, cleanId, cleanBoard, safeName, ensureSchema } from './_lib.js';

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ ok: false, error: 'no-db' }, 503);
  let b;
  try { b = await request.json(); } catch (e) { return json({ ok: false, error: 'bad-json' }, 400); }
  const game = String(b.game || '');
  const board = cleanBoard(b.board);
  const player = cleanId(b.id);
  const name = safeName(cleanName(b.name));
  const score = Math.round(Number(b.score));
  if (!GAMES.has(game) || !board || player.length < 8 || name.length < 2 || !Number.isFinite(score) || score < 0 || score > MAX_SCORE) {
    return json({ ok: false, error: 'invalid' }, 400);
  }
  await ensureSchema(env.DB);
  const day = today();
  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO scores (game, board, player, name, score, day, ts) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
     ON CONFLICT(game, board, player, day) DO UPDATE SET
       score = MAX(score, excluded.score), name = excluded.name,
       ts = CASE WHEN excluded.score > score THEN excluded.ts ELSE ts END`
  ).bind(game, board, player, name, score, day, now).run();
  const r = await env.DB.prepare(
    `SELECT COUNT(*) + 1 AS rank FROM scores WHERE game = ?1 AND board = ?2 AND day = ?3 AND score >
       (SELECT score FROM scores WHERE game = ?1 AND board = ?2 AND day = ?3 AND player = ?4)`
  ).bind(game, board, day, player).first();
  return json({ ok: true, rank: r ? r.rank : null });
}

export const onRequestGet = () => json({ ok: false, error: 'use POST' }, 405);
