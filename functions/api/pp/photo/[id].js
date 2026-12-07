// GET /api/pp/photo/<cid>  -> image bytes from KV "photo:<cid>".
// Approved photos are public (cached 1 day). Pending/rejected ones are only served to the admin
// (Authorization: Bearer <ADMIN_TOKEN>) or to their contributor (?id=<player id>), never cached.
import { err, isCid, cleanId, ensurePPSchema, tokenEquals } from '../_pp.js';

export async function onRequestGet({ request, env, params }) {
  const cid = String(params.id || '');
  if (!isCid(cid)) return err('bad-cid');
  if (!env.DB) return err('no-db', 503);
  if (!env.PP) return err('no-storage', 503);
  await ensurePPSchema(env.DB);
  const row = await env.DB.prepare('SELECT status, player FROM pp_places WHERE cid = ?').bind(cid).first();
  if (!row) return err('not-found', 404);
  let allowed = row.status === 'approved';
  if (!allowed) {
    const player = cleanId(new URL(request.url).searchParams.get('id'));
    const auth = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (player.length >= 8 && player === row.player) allowed = true;
    else if (auth && env.ADMIN_TOKEN && await tokenEquals(auth, env.ADMIN_TOKEN)) allowed = true;
  }
  if (!allowed) return err('not-found', 404);
  const { value, metadata } = await env.PP.getWithMetadata('photo:' + cid, { type: 'arrayBuffer' });
  if (!value) return err('not-found', 404);
  const type = metadata && /^image\/(jpeg|png|webp)$/.test(metadata.type) ? metadata.type : 'application/octet-stream';
  return new Response(value, {
    headers: {
      'content-type': type,
      'cache-control': row.status === 'approved' ? 'public, max-age=86400' : 'no-store, private',
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'",
    },
  });
}
