// GET|POST /api/pp/admin/poll[?cid=]  (auth: Bearer header, ?token= or body.token)
// Polls the generator (custom / Meshy / mock, chosen per task id) for up to 5 'generating' tasks, downloads finished GLBs (<= 20 MB) into KV "model:<cid>".
// -> {ok, results:[{cid, model_status, progress, error?}], remaining}
import { adminJson, requireAdmin, readJson, isCid } from '../_pp.js';
import { getTask, downloadGlb, genMode } from '../_gen.js';

const STALE_MS = 3 * 86400000; // Meshy task URLs expire; give up after 3 days

async function poll(request, env, body) {
  const deny = await requireAdmin(request, env, body);
  if (deny) return deny;
  if (!env.PP) return adminJson({ ok: false, error: 'no-storage' }, 503);
  const mode = genMode(env);
  const only = (body && body.cid) || new URL(request.url).searchParams.get('cid');
  let rows;
  if (only) {
    if (!isCid(only)) return adminJson({ ok: false, error: 'bad-cid' }, 400);
    rows = (await env.DB.prepare("SELECT cid, task_id, gen_ts, model_bytes FROM pp_places WHERE cid = ? AND model_status = 'generating'").bind(only).all()).results || [];
  } else {
    rows = (await env.DB.prepare("SELECT cid, task_id, gen_ts, model_bytes FROM pp_places WHERE model_status = 'generating' ORDER BY ts LIMIT 5").all()).results || [];
  }
  const results = [];
  for (const r of rows) {
    const setFail = async (msg) => {
      // a failed regeneration falls back to the previous model if there is one
      const st = r.model_bytes ? 'ready' : 'failed';
      await env.DB.prepare('UPDATE pp_places SET model_status = ?, model_error = ? WHERE cid = ?').bind(st, String(msg).slice(0, 240), r.cid).run();
      results.push({ cid: r.cid, model_status: st, error: msg });
    };
    if (!r.task_id) { await setFail('no-task'); continue; }
    const t = await getTask(env, r.task_id);
    if (t.error) {
      if (t.error === 'meshy-not-found' || t.error === 'gen-not-found') await setFail('task-not-found');
      else results.push({ cid: r.cid, model_status: 'generating', error: t.error }); // transient: retry next poll
      continue;
    }
    if (t.status === 'SUCCEEDED') {
      if (!t.glbUrl) { await setFail('no-glb-in-result'); continue; }
      const d = await downloadGlb(env, t.glbUrl, r.cid);
      if (d.error) {
        if (d.error === 'download-network' || /^download-http-5/.test(d.error)) { results.push({ cid: r.cid, model_status: 'generating', error: d.error }); continue; }
        await setFail(d.error); continue;
      }
      await env.PP.put('model:' + r.cid, d.bytes, { metadata: { type: 'model/gltf-binary' } });
      await env.DB.prepare("UPDATE pp_places SET model_status = 'ready', model_progress = 100, model_bytes = ?, model_error = NULL WHERE cid = ?")
        .bind(d.bytes.length, r.cid).run();
      results.push({ cid: r.cid, model_status: 'ready', progress: 100, bytes: d.bytes.length });
    } else if (t.status === 'FAILED' || t.status === 'CANCELED') {
      await setFail((t.status.toLowerCase() + (t.message ? ': ' + t.message : '')));
    } else {
      if (Date.now() - (r.gen_ts || 0) > STALE_MS) { await setFail('timeout'); continue; }
      await env.DB.prepare('UPDATE pp_places SET model_progress = ? WHERE cid = ?').bind(Math.max(0, Math.min(99, t.progress | 0)), r.cid).run();
      results.push({ cid: r.cid, model_status: 'generating', progress: t.progress, provider_status: t.status });
    }
  }
  const left = await env.DB.prepare("SELECT COUNT(*) AS n FROM pp_places WHERE model_status = 'generating'").first();
  return adminJson({ ok: true, mode, results, remaining: left ? left.n : 0 });
}

export const onRequestGet = ({ request, env }) => poll(request, env, null);
export async function onRequestPost({ request, env }) {
  const { body, error } = await readJson(request, 4096);
  if (error) return adminJson({ ok: false, error }, 400);
  return poll(request, env, body);
}
