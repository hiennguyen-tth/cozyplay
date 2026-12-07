// GET /api/pp/places -> {ok, places:[{id,name,city,country,lat,lon,photo,model,author,likes,ts}]} (cached 60 s)
import { err, ensurePPSchema, publicJson, publicPlace } from './_pp.js';

export async function onRequestGet({ env }) {
  if (!env.DB) return err('no-db', 503, { places: [] });
  await ensurePPSchema(env.DB);
  const { results } = await env.DB.prepare(
    `SELECT cid, name, city, country, lat, lon, nick, likes, ts, model_bytes, gen_ts FROM pp_places
     WHERE status = 'approved' ORDER BY ts DESC LIMIT 500`
  ).all();
  return publicJson({ ok: true, places: (results || []).map(publicPlace) }, 60);
}
