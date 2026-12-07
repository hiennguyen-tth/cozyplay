// GET /api/pp/mine?id=<player> -> {ok, items:[{cid,name,city,country,status,model,likes,ts}]}
// status: pending | approved | rejected; model: none | generating | ready | failed (no admin details leak)
import { json, err, cleanId, ensurePPSchema } from './_pp.js';

export async function onRequestGet({ request, env }) {
  if (!env.DB) return err('no-db', 503, { items: [] });
  const player = cleanId(new URL(request.url).searchParams.get('id'));
  if (player.length < 8) return err('bad-id', 400, { items: [] });
  await ensurePPSchema(env.DB);
  const { results } = await env.DB.prepare(
    `SELECT cid, name, city, country, status, model_status, likes, ts FROM pp_places
     WHERE player = ? ORDER BY ts DESC LIMIT 50`
  ).bind(player).all();
  const items = (results || []).map((r) => ({
    cid: r.cid, name: r.name, city: r.city, country: r.country, status: r.status,
    model: r.model_status === 'queued' ? 'generating' : r.model_status, likes: r.likes, ts: r.ts,
    photo: '/api/pp/photo/' + r.cid + '?id=' + encodeURIComponent(player),
  }));
  return json({ ok: true, items });
}
