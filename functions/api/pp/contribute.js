// POST /api/pp/contribute {name, city, country, lat, lon, photo (data URL), id, nick} -> {ok, cid, status}
import {
  json, err, today, cleanId, cleanText, cleanNick, isBad, newCid, decodePhoto, readJson,
  ensurePPSchema, rateCount, rateHit, rateGc, ipKey, LIMITS,
} from './_pp.js';

export async function onRequestPost({ request, env }) {
  if (!env.DB) return err('no-db', 503);
  if (!env.PP) return err('no-storage', 503);
  const { body: b, error } = await readJson(request, LIMITS.bodyBytes);
  if (error) return err(error, error === 'too-large' ? 413 : 400);

  const player = cleanId(b.id);
  const nick = cleanNick(b.nick);
  const name = cleanText(b.name, 60);
  const city = cleanText(b.city, 60);
  const country = cleanText(b.country, 56);
  const lat = Number(b.lat);
  const lon = Number(b.lon);
  if (player.length < 8) return err('bad-id');
  if (name.length < 2) return err('bad-name');
  if (city.length < 1) return err('bad-city');
  if (country.length < 2) return err('bad-country');
  if (isBad(name) || isBad(city)) return err('inappropriate');
  if (typeof b.lat !== 'number' || !Number.isFinite(lat) || lat < -90 || lat > 90) return err('bad-lat');
  if (typeof b.lon !== 'number' || !Number.isFinite(lon) || lon < -180 || lon > 180) return err('bad-lon');
  const photo = decodePhoto(b.photo);
  if (photo.error) return err(photo.error, photo.error === 'photo-too-large' ? 413 : 400);

  await ensurePPSchema(env.DB);
  const kP = 'contrib:p:' + player;
  const kI = 'contrib:ip:' + await ipKey(request);
  const kG = 'contrib:all';
  const [nP, nI, nG] = await Promise.all([rateCount(env.DB, kP), rateCount(env.DB, kI), rateCount(env.DB, kG)]);
  if (nP >= LIMITS.contribPerPlayer) return err('rate-limited', 429, { scope: 'player', limit: LIMITS.contribPerPlayer });
  if (nI >= LIMITS.contribPerIp) return err('rate-limited', 429, { scope: 'ip', limit: LIMITS.contribPerIp });
  if (nG >= LIMITS.contribGlobal) return err('rate-limited', 429, { scope: 'global', limit: LIMITS.contribGlobal });
  await Promise.all([rateHit(env.DB, kP), rateHit(env.DB, kI), rateHit(env.DB, kG)]);

  const cid = newCid();
  try {
    await env.PP.put('photo:' + cid, photo.bytes, { metadata: { type: photo.type } });
  } catch (e) { return err('storage-failed', 503); }
  try {
    await env.DB.prepare(
      `INSERT INTO pp_places (cid, name, city, country, lat, lon, player, nick, status, photo_type, photo_bytes, day, ts)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)`
    ).bind(cid, name, city, country, Math.round(lat * 1e5) / 1e5, Math.round(lon * 1e5) / 1e5, player, nick,
      photo.type, photo.bytes.length, today(), Date.now()).run();
  } catch (e) {
    try { await env.PP.delete('photo:' + cid); } catch (e2) { /* ignore */ }
    return err('db-failed', 503);
  }
  await rateGc(env.DB);
  return json({ ok: true, cid, status: 'pending' });
}

export const onRequestGet = () => err('use POST', 405);
