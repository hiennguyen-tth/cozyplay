// GET /api/pp/model/<cid> -> model/gltf-binary from KV "model:<cid>" (approved places only, or admin).
import { err, isCid, ensurePPSchema, tokenEquals } from '../_pp.js';

export async function onRequestGet({ request, env, params }) {
  const cid = String(params.id || '');
  if (!isCid(cid)) return err('bad-cid');
  if (!env.DB) return err('no-db', 503);
  if (!env.PP) return err('no-storage', 503);
  await ensurePPSchema(env.DB);
  const row = await env.DB.prepare('SELECT status, model_bytes FROM pp_places WHERE cid = ?').bind(cid).first();
  if (!row || !row.model_bytes) return err('not-found', 404);
  let pub = row.status === 'approved';
  if (!pub) {
    const auth = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (!(auth && env.ADMIN_TOKEN && await tokenEquals(auth, env.ADMIN_TOKEN))) return err('not-found', 404);
  }
  const value = await env.PP.get('model:' + cid, { type: 'arrayBuffer' });
  if (!value) return err('not-found', 404);
  return new Response(value, {
    headers: {
      'content-type': 'model/gltf-binary',
      'cache-control': pub ? 'public, max-age=2592000' : 'no-store, private',
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'",
    },
  });
}
