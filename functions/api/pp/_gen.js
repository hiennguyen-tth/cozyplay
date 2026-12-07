// 3D souvenir generation: pluggable providers.
//   env GEN_PROVIDER = 'custom' | 'meshy' | 'mock'
//   default: 'mock' if MESHY_MOCK=1, else 'custom' if CUSTOM_GEN_URL, else 'meshy' if MESHY_API_KEY, else 'off'.
// Task ids are prefixed so polling works even if the provider is switched later:
//   'mock-...'  mock, 'custom:<job>'  owner's own server, anything else  Meshy task id.
//
// --- Meshy (https://docs.meshy.ai/en/api/image-to-3d) ---
//   Create:   POST https://api.meshy.ai/openapi/v1/image-to-3d   -> {"result": "<task id>"}
//   Retrieve: GET  https://api.meshy.ai/openapi/v1/image-to-3d/:id -> task object
//     {id, status: PENDING|IN_PROGRESS|SUCCEEDED|FAILED|CANCELED, progress 0-100,
//      model_urls: {glb, fbx, obj, usdz, ...}, thumbnail_url, task_error: {message} | null, ...}
// --- custom (see README.md "Custom generator contract") ---
//   POST {CUSTOM_GEN_URL}/generate  (Bearer CUSTOM_GEN_TOKEN) {id, image, name, target_faces}
//     -> {"job": "<id>"}  |  {"glb_base64": "..."}  |  binary model/gltf-binary
//   GET  {CUSTOM_GEN_URL}/status/{job} -> {status: queued|running|done|failed, progress, glb_url, error?}
// --- mock --- no network; succeeds on first poll with a small vertex-coloured cube GLB.
import { LIMITS } from './_pp.js';

const API = 'https://api.meshy.ai/openapi/v1/image-to-3d';
const TIMEOUT_MS = 25000;
const sig = () => (AbortSignal.timeout ? AbortSignal.timeout(TIMEOUT_MS) : undefined);
const netErr = (e) => ({ error: e && e.name === 'TimeoutError' ? 'gen-timeout' : 'gen-network', message: String(e && e.message || e).slice(0, 200) });

export function genMode(env) {
  const p = String(env.GEN_PROVIDER || '').toLowerCase();
  if (p === 'mock') return 'mock';
  if (p === 'custom') return env.CUSTOM_GEN_URL ? 'custom' : 'off';
  if (p === 'meshy') return env.MESHY_API_KEY ? 'meshy' : 'off';
  if (env.MESHY_MOCK === '1' || env.MESHY_MOCK === 'true') return 'mock';
  if (env.CUSTOM_GEN_URL) return 'custom';
  if (env.MESHY_API_KEY) return 'meshy';
  return 'off';
}
const customBase = (env) => String(env.CUSTOM_GEN_URL || '').replace(/\/+$/, '');
const customHeaders = (env) => (env.CUSTOM_GEN_TOKEN ? { authorization: 'Bearer ' + env.CUSTOM_GEN_TOKEN } : {});

async function meshyError(res) {
  let msg = '';
  try { const j = await res.json(); msg = j && (j.message || (j.task_error && j.task_error.message)) || ''; } catch (e) { /* ignore */ }
  const map = { 400: 'meshy-bad-request', 401: 'meshy-unauthorized', 402: 'meshy-no-credits', 403: 'meshy-moderation', 404: 'meshy-not-found', 429: 'meshy-rate-limited' };
  return { error: map[res.status] || 'meshy-http-' + res.status, message: String(msg).slice(0, 200) };
}

// Unified entry points ------------------------------------------------------------
// createTask -> {taskId} | {bytes} (synchronous custom models) | {error, message}
export async function createTask(env, mode, dataUri, cid, name) {
  if (mode === 'mock') return { taskId: 'mock-' + cid + '-' + Date.now().toString(36) };
  if (mode === 'custom') return customCreate(env, dataUri, cid, name);
  if (mode === 'meshy') return meshyCreate(env, dataUri);
  return { error: 'gen-not-configured' };
}
// getTask -> {status: SUCCEEDED|FAILED|CANCELED|IN_PROGRESS|PENDING, progress, glbUrl?, message?} | {error}
export async function getTask(env, taskId) {
  if (taskId.startsWith('mock-')) return { status: 'SUCCEEDED', progress: 100, glbUrl: 'mock:' };
  if (taskId.startsWith('custom:')) return customStatus(env, taskId.slice(7));
  return meshyGet(env, taskId);
}

async function customCreate(env, dataUri, cid, name) {
  const base = customBase(env);
  if (!/^https?:\/\//.test(base)) return { error: 'gen-not-configured' };
  let res;
  try {
    res = await fetch(base + '/generate', {
      method: 'POST', signal: sig(),
      headers: { ...customHeaders(env), 'content-type': 'application/json' },
      body: JSON.stringify({ id: cid, image: dataUri, name: name || '', target_faces: 20000 }),
    });
  } catch (e) { return netErr(e); }
  if (!res.ok) {
    let m = ''; try { m = (await res.text()).slice(0, 200); } catch (e) { /* ignore */ }
    return { error: res.status === 401 || res.status === 403 ? 'gen-unauthorized' : 'gen-http-' + res.status, message: m };
  }
  const ct = res.headers.get('content-type') || '';
  if (/model\/gltf-binary|application\/octet-stream/.test(ct)) {
    const r = await readCapped(res);
    if (r.error) return r;
    return isGlb(r.bytes) ? { bytes: r.bytes } : { error: 'model-not-glb' };
  }
  const j = await res.json().catch(() => null);
  if (j && typeof j.glb_base64 === 'string') {
    if (j.glb_base64.length > LIMITS.modelBytes * 4 / 3 + 4) return { error: 'model-too-large' };
    let bin; try { bin = atob(j.glb_base64); } catch (e) { return { error: 'gen-bad-response' }; }
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return isGlb(bytes) ? { bytes } : { error: 'model-not-glb' };
  }
  if (j && (typeof j.job === 'string' || typeof j.job === 'number') && String(j.job).length <= 128) return { taskId: 'custom:' + j.job };
  return { error: 'gen-bad-response' };
}

async function customStatus(env, job) {
  const base = customBase(env);
  if (!base) return { error: 'gen-not-configured' };
  let res;
  try { res = await fetch(base + '/status/' + encodeURIComponent(job), { headers: customHeaders(env), signal: sig() }); }
  catch (e) { return netErr(e); }
  if (res.status === 404) return { error: 'gen-not-found' };
  if (!res.ok) return { error: 'gen-http-' + res.status };
  const j = await res.json().catch(() => null);
  if (!j || typeof j.status !== 'string') return { error: 'gen-bad-response' };
  const map = { queued: 'PENDING', running: 'IN_PROGRESS', done: 'SUCCEEDED', failed: 'FAILED' };
  let glbUrl = null;
  if (typeof j.glb_url === 'string' && j.glb_url) { try { glbUrl = new URL(j.glb_url, base + '/').href; } catch (e) { glbUrl = null; } }
  return { status: map[j.status] || 'IN_PROGRESS', progress: Number(j.progress) || 0, glbUrl,
    message: j.error ? String(j.error).slice(0, 200) : '' };
}

// Meshy ---------------------------------------------------------------------------
// -> {taskId} | {error, message}
async function meshyCreate(env, dataUri) {
  let res;
  try {
    res = await fetch(API, {
      method: 'POST', signal: sig(),
      headers: { authorization: 'Bearer ' + env.MESHY_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({
        image_url: dataUri,          // base64 data URI (jpeg/png/webp)
        ai_model: 'latest',
        topology: 'triangle',
        should_remesh: true,         // required for target_polycount to apply on standard models
        target_polycount: 20000,
        should_texture: true,
        enable_pbr: false,
        target_formats: ['glb'],
        origin_at: 'bottom',
      }),
    });
  } catch (e) { return netErr(e); }
  if (!res.ok) return meshyError(res);
  const j = await res.json().catch(() => null);
  if (!j || typeof j.result !== 'string') return { error: 'meshy-bad-response' };
  return { taskId: j.result };
}

// -> {status, progress, glbUrl?, message?} | {error, message}
async function meshyGet(env, taskId) {
  if (!env.MESHY_API_KEY) return { error: 'gen-not-configured' };
  let res;
  try {
    res = await fetch(API + '/' + encodeURIComponent(taskId), { headers: { authorization: 'Bearer ' + env.MESHY_API_KEY }, signal: sig() });
  } catch (e) { return netErr(e); }
  if (!res.ok) return meshyError(res);
  const t = await res.json().catch(() => null);
  if (!t || typeof t.status !== 'string') return { error: 'meshy-bad-response' };
  return {
    status: t.status,
    progress: Number(t.progress) || 0,
    glbUrl: t.model_urls && t.model_urls.glb || null,
    message: t.task_error && t.task_error.message ? String(t.task_error.message).slice(0, 200) : '',
  };
}

// -> {bytes: Uint8Array} | {error}
export async function downloadGlb(env, url, seed) {
  if (url === 'mock:') return { bytes: makeCubeGlb(seed) };
  let u;
  try { u = new URL(url); } catch (e) { return { error: 'bad-model-url' }; }
  const base = customBase(env);
  const sameCustom = base && u.href.startsWith(base + '/');
  if (u.protocol !== 'https:' && !sameCustom) return { error: 'bad-model-url' };
  let res;
  try { res = await fetch(u.href, { headers: sameCustom ? customHeaders(env) : {}, signal: sig() }); }
  catch (e) { return { error: 'download-network' }; }
  if (!res.ok) return { error: 'download-http-' + res.status };
  const r = await readCapped(res);
  if (r.error) return r;
  if (!isGlb(r.bytes)) return { error: 'model-not-glb' };
  return r;
}

async function readCapped(res) {
  const cl = Number(res.headers.get('content-length') || 0);
  if (cl > LIMITS.modelBytes) return { error: 'model-too-large' };
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    let step;
    try { step = await reader.read(); } catch (e) { return { error: 'download-network' }; }
    if (step.done) break;
    total += step.value.length;
    if (total > LIMITS.modelBytes) { try { await reader.cancel(); } catch (e) { /* ignore */ } return { error: 'model-too-large' }; }
    chunks.push(step.value);
  }
  const bytes = new Uint8Array(total);
  let o = 0;
  for (const c of chunks) { bytes.set(c, o); o += c.length; }
  return { bytes };
}

export function isGlb(b) {
  if (!b || b.length < 20) return false;
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  return dv.getUint32(0, true) === 0x46546c67 && dv.getUint32(4, true) === 2 && dv.getUint32(8, true) === b.length;
}

// ---------- mock model: a 1-unit cube (origin at bottom), flat normals, per-face vertex colours ----------
export function makeCubeGlb(seed = '') {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const hue = (h % 360) / 360;
  const hsl = (hh, s, l) => {
    const f = (n) => { const k = (n + hh * 12) % 12; const a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
    return [f(0), f(8), f(4)];
  };
  const faces = [ // normal, u, v axes
    [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
    [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]],
  ];
  const pos = []; const nor = []; const col = []; const idx = [];
  faces.forEach(([n, u, v], fi) => {
    const c = hsl((hue + fi * 0.08) % 1, 0.65, 0.55 + (n[1] > 0 ? 0.15 : 0));
    const base = pos.length / 3;
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      pos.push(0.5 * (n[0] + su * u[0] + sv * v[0]), 0.5 * (n[1] + su * u[1] + sv * v[1]) + 0.5, 0.5 * (n[2] + su * u[2] + sv * v[2]));
      nor.push(...n); col.push(...c, 1);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });
  const P = new Float32Array(pos); const N = new Float32Array(nor); const C = new Float32Array(col); const I = new Uint16Array(idx);
  const bin = new Uint8Array(P.byteLength + N.byteLength + C.byteLength + I.byteLength);
  let off = 0;
  const views = [];
  for (const [arr, target] of [[P, 34962], [N, 34962], [C, 34962], [I, 34963]]) {
    bin.set(new Uint8Array(arr.buffer), off);
    views.push({ buffer: 0, byteOffset: off, byteLength: arr.byteLength, target });
    off += arr.byteLength;
  }
  const gltf = {
    asset: { version: '2.0', generator: 'postcard-planet mock' },
    scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'souvenir' }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.8 } }],
    buffers: [{ byteLength: bin.byteLength }],
    bufferViews: views,
    accessors: [
      { bufferView: 0, componentType: 5126, count: 24, type: 'VEC3', min: [-0.5, 0, -0.5], max: [0.5, 1, 0.5] },
      { bufferView: 1, componentType: 5126, count: 24, type: 'VEC3' },
      { bufferView: 2, componentType: 5126, count: 24, type: 'VEC4' },
      { bufferView: 3, componentType: 5123, count: 36, type: 'SCALAR' },
    ],
  };
  let js = new TextEncoder().encode(JSON.stringify(gltf));
  const jsLen = (js.length + 3) & ~3;
  const binLen = (bin.length + 3) & ~3;
  const total = 12 + 8 + jsLen + 8 + binLen;
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
  dv.setUint32(12, jsLen, true); dv.setUint32(16, 0x4e4f534a, true);
  out.fill(0x20, 20, 20 + jsLen); out.set(js, 20);
  const b0 = 20 + jsLen;
  dv.setUint32(b0, binLen, true); dv.setUint32(b0 + 4, 0x004e4942, true);
  out.set(bin, b0 + 8);
  js = null;
  return out;
}
