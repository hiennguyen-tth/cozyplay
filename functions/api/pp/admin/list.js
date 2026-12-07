// GET /api/pp/admin/list?status=pending|approved|rejected|all  (auth: Authorization: Bearer <token> or ?token=)
// -> {ok, items:[...], counts:{pending,approved,rejected}, gen:'custom'|'meshy'|'mock'|'off', storage:bool}
import { adminJson, requireAdmin } from '../_pp.js';
import { genMode } from '../_gen.js';

export async function onRequestGet({ request, env }) {
  const deny = await requireAdmin(request, env);
  if (deny) return deny;
  const u = new URL(request.url);
  const st = u.searchParams.get('status') || 'pending';
  const status = ['pending', 'approved', 'rejected', 'all'].includes(st) ? st : 'pending';
  const where = status === 'all' ? '1 = 1' : 'status = ?';
  const args = status === 'all' ? [] : [status];
  const { results } = await env.DB.prepare(
    `SELECT cid, name, city, country, lat, lon, player, nick, status, photo_type, photo_bytes, model_status,
            task_id, model_progress, model_error, model_bytes, gen_ts, likes, ts, reviewed_ts
     FROM pp_places WHERE ${where} ORDER BY ts DESC LIMIT 200`
  ).bind(...args).all();
  const c = await env.DB.prepare('SELECT status, COUNT(*) AS n FROM pp_places GROUP BY status').all();
  const counts = { pending: 0, approved: 0, rejected: 0 };
  for (const r of c.results || []) counts[r.status] = r.n;
  const items = (results || []).map((r) => ({
    ...r,
    photo: '/api/pp/photo/' + r.cid,
    model: r.model_bytes ? '/api/pp/model/' + r.cid + '?v=' + (r.gen_ts || 0) : null,
    map: `https://www.openstreetmap.org/?mlat=${r.lat}&mlon=${r.lon}#map=12/${r.lat}/${r.lon}`,
  }));
  return adminJson({ ok: true, status, items, counts, gen: genMode(env), storage: !!env.PP });
}
