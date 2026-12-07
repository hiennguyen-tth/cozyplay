// POST /api/pp/like {cid, id} -> {ok, likes, liked: true, already: bool}  (one like per player per place)
import { json, err, cleanId, isCid, readJson, ensurePPSchema, rateCount, rateHit, LIMITS } from './_pp.js';

export async function onRequestPost({ request, env }) {
  if (!env.DB) return err('no-db', 503);
  const { body: b, error } = await readJson(request, 2048);
  if (error) return err(error, error === 'too-large' ? 413 : 400);
  const player = cleanId(b.id);
  const cid = String(b.cid || '');
  if (player.length < 8) return err('bad-id');
  if (!isCid(cid)) return err('bad-cid');
  await ensurePPSchema(env.DB);
  const place = await env.DB.prepare("SELECT player, likes FROM pp_places WHERE cid = ? AND status = 'approved'").bind(cid).first();
  if (!place) return err('not-found', 404);
  if (place.player === player) return err('own-place', 403);
  const kP = 'like:p:' + player;
  if (await rateCount(env.DB, kP) >= LIMITS.likesPerPlayer) return err('rate-limited', 429);
  await rateHit(env.DB, kP);
  const ins = await env.DB.prepare('INSERT OR IGNORE INTO pp_likes (cid, player, ts) VALUES (?, ?, ?)').bind(cid, player, Date.now()).run();
  const added = ins.meta && ins.meta.changes > 0;
  if (added) await env.DB.prepare('UPDATE pp_places SET likes = likes + 1 WHERE cid = ?').bind(cid).run();
  const r = await env.DB.prepare('SELECT likes FROM pp_places WHERE cid = ?').bind(cid).first();
  return json({ ok: true, likes: r ? r.likes : place.likes, liked: true, already: !added });
}

export const onRequestGet = () => err('use POST', 405);
