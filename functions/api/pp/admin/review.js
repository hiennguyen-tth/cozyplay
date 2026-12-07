// POST /api/pp/admin/review {token?, cid, action: 'approve'|'reject'|'generate3d'}
// generate3d uses the provider chosen by genMode(env) (custom | meshy | mock); the request to the provider
// is capped at 25 s and only made from this admin endpoint, never from player-facing ones.
// (token may also be sent as Authorization: Bearer <token>)
import { adminJson, requireAdmin, readJson, isCid, bytesToBase64, rateCount, rateHit, LIMITS } from '../_pp.js';
import { createTask, genMode } from '../_gen.js';

export async function onRequestPost({ request, env }) {
  const { body: b, error } = await readJson(request, 4096);
  if (error) return adminJson({ ok: false, error }, 400);
  const deny = await requireAdmin(request, env, b);
  if (deny) return deny;
  const cid = String(b.cid || '');
  const action = String(b.action || '');
  if (!isCid(cid)) return adminJson({ ok: false, error: 'bad-cid' }, 400);
  const row = await env.DB.prepare('SELECT cid, name, status, model_status, photo_type FROM pp_places WHERE cid = ?').bind(cid).first();
  if (!row) return adminJson({ ok: false, error: 'not-found' }, 404);
  const now = Date.now();

  if (action === 'approve' || action === 'reject') {
    const status = action === 'approve' ? 'approved' : 'rejected';
    await env.DB.prepare('UPDATE pp_places SET status = ?, reviewed_ts = ? WHERE cid = ?').bind(status, now, cid).run();
    return adminJson({ ok: true, cid, status, model_status: row.model_status });
  }

  if (action === 'generate3d') {
    const mode = genMode(env);
    if (mode === 'off') return adminJson({ ok: false, error: 'gen-not-configured' }, 503);
    if (!env.PP) return adminJson({ ok: false, error: 'no-storage' }, 503);
    if (row.status === 'rejected') return adminJson({ ok: false, error: 'rejected' }, 409);
    if (row.model_status === 'generating') return adminJson({ ok: false, error: 'already-generating' }, 409);
    if (await rateCount(env.DB, 'gen3d:all') >= LIMITS.gen3dGlobal) return adminJson({ ok: false, error: 'rate-limited' }, 429);
    const photo = await env.PP.get('photo:' + cid, { type: 'arrayBuffer' });
    if (!photo) return adminJson({ ok: false, error: 'photo-missing' }, 404);
    const dataUri = `data:${row.photo_type};base64,` + bytesToBase64(new Uint8Array(photo));
    const r = await createTask(env, mode, dataUri, cid, row.name);
    if (r.error) {
      await env.DB.prepare("UPDATE pp_places SET model_status = CASE WHEN model_bytes IS NULL THEN 'failed' ELSE 'ready' END, model_error = ? WHERE cid = ?")
        .bind((r.error + (r.message ? ': ' + r.message : '')).slice(0, 240), cid).run();
      return adminJson({ ok: false, error: r.error, message: r.message || '' }, 502);
    }
    await rateHit(env.DB, 'gen3d:all');
    if (r.bytes) { // synchronous custom generator returned the GLB directly
      await env.PP.put('model:' + cid, r.bytes, { metadata: { type: 'model/gltf-binary' } });
      await env.DB.prepare("UPDATE pp_places SET model_status = 'ready', task_id = 'sync', model_progress = 100, model_bytes = ?, model_error = NULL, gen_ts = ? WHERE cid = ?")
        .bind(r.bytes.length, now, cid).run();
      return adminJson({ ok: true, cid, status: row.status, model_status: 'ready', mode, bytes: r.bytes.length });
    }
    await env.DB.prepare(
      "UPDATE pp_places SET model_status = 'generating', task_id = ?, model_progress = 0, model_error = NULL, gen_ts = ? WHERE cid = ?"
    ).bind(r.taskId, now, cid).run();
    return adminJson({ ok: true, cid, status: row.status, model_status: 'generating', task_id: r.taskId, mode });
  }

  return adminJson({ ok: false, error: 'bad-action' }, 400);
}

export const onRequestGet = () => adminJson({ ok: false, error: 'use POST' }, 405);
