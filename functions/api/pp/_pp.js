// Shared helpers for Postcard Planet (Cloudflare Pages Functions).
// Bindings: DB (D1), PP (KV: photo:<cid>, model:<cid>), env ADMIN_TOKEN; 3D generation env: see _gen.js.
import { json, today, cleanId, safeName } from '../_lib.js';

export { json, today, cleanId };

export const LIMITS = {
  contribPerPlayer: 3,     // per UTC day
  contribPerIp: 6,         // per UTC day (hashed IP)
  contribGlobal: 50,       // per UTC day
  likesPerPlayer: 200,     // per UTC day
  gen3dGlobal: 30,         // 3D generation tasks per UTC day (Meshy costs credits)
  adminFailPerIp: 30,      // wrong admin tokens per UTC day per IP
  photoBytes: 400 * 1024,  // decoded photo
  bodyBytes: 600 * 1024,   // raw JSON request
  modelBytes: 20 * 1024 * 1024,
};

const NOSTORE = { 'cache-control': 'no-store, private', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff' };

export const err = (error, status = 400, extra = {}) => json({ ok: false, error, ...extra }, status);

// Admin responses: never cached, never indexed.
export function adminJson(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status, headers: { 'content-type': 'application/json; charset=utf-8', ...NOSTORE },
  });
}

export const publicJson = (data, maxAge = 60) => new Response(JSON.stringify(data), {
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': `public, max-age=${maxAge}` },
});

// ---------- validation ----------
// Place/city/country names: letters, digits, spaces and a little punctuation.
export function cleanText(s, max) {
  return String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} '’.,&()\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max);
}
export const cleanNick = (s) => safeName(String(s ?? '').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 16)) || 'Traveller';
export const isCid = (s) => typeof s === 'string' && /^p[0-9a-f]{16}$/.test(s);
const BAD = /(fuck|shit|bitch|cunt|nigg|fag|porn|sex|dick|pussy|rape|hitler|nazi)/i;
export const isBad = (s) => BAD.test(s);

export function newCid() {
  const b = crypto.getRandomValues(new Uint8Array(8));
  return 'p' + [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

const MAGIC = {
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  'image/webp': (b) => b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,
};

// -> {type, bytes} or {error}
export function decodePhoto(dataUrl) {
  if (typeof dataUrl !== 'string') return { error: 'photo-missing' };
  const m = /^data:(image\/(?:jpeg|webp|png));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!m) return { error: 'photo-type' };
  const type = m[1];
  const b64 = m[2];
  if (Math.floor(b64.length * 3 / 4) > LIMITS.photoBytes + 3) return { error: 'photo-too-large' };
  let bin;
  try { bin = atob(b64); } catch (e) { return { error: 'photo-bad-base64' }; }
  if (bin.length > LIMITS.photoBytes) return { error: 'photo-too-large' };
  if (bin.length < 64) return { error: 'photo-too-small' };
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  if (!MAGIC[type](bytes)) return { error: 'photo-content-mismatch' };
  return { type, bytes };
}

export function bytesToBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

// Read a JSON body with a hard size cap (does not trust content-length alone).
export async function readJson(request, maxBytes = 16 * 1024) {
  const cl = Number(request.headers.get('content-length') || 0);
  if (cl > maxBytes) return { error: 'too-large' };
  let text;
  try { text = await request.text(); } catch (e) { return { error: 'bad-body' }; }
  if (text.length > maxBytes) return { error: 'too-large' };
  try { const v = JSON.parse(text); return v && typeof v === 'object' ? { body: v } : { error: 'bad-json' }; }
  catch (e) { return { error: 'bad-json' }; }
}

// ---------- schema ----------
let schemaReady = false;
export async function ensurePPSchema(db) {
  if (schemaReady) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS pp_places (
      cid TEXT PRIMARY KEY, name TEXT NOT NULL, city TEXT NOT NULL, country TEXT NOT NULL,
      lat REAL NOT NULL, lon REAL NOT NULL, player TEXT NOT NULL, nick TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending', photo_type TEXT NOT NULL, photo_bytes INTEGER NOT NULL,
      model_status TEXT NOT NULL DEFAULT 'none', task_id TEXT, model_progress INTEGER NOT NULL DEFAULT 0,
      model_error TEXT, model_bytes INTEGER, gen_ts INTEGER, likes INTEGER NOT NULL DEFAULT 0,
      day TEXT NOT NULL, ts INTEGER NOT NULL, reviewed_ts INTEGER)`),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_pp_status ON pp_places (status, ts DESC)'),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_pp_player ON pp_places (player, ts DESC)'),
    db.prepare('CREATE INDEX IF NOT EXISTS idx_pp_model ON pp_places (model_status)'),
    db.prepare(`CREATE TABLE IF NOT EXISTS pp_likes (cid TEXT NOT NULL, player TEXT NOT NULL, ts INTEGER NOT NULL,
      PRIMARY KEY (cid, player))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS pp_rate (k TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL,
      PRIMARY KEY (k, day))`),
  ]);
  schemaReady = true;
}

// ---------- rate limiting (D1 counters per UTC day) ----------
export async function rateCount(db, key) {
  const r = await db.prepare('SELECT n FROM pp_rate WHERE k = ? AND day = ?').bind(key, today()).first();
  return r ? r.n : 0;
}
// Atomically increments and returns the new count.
export async function rateHit(db, key) {
  const r = await db.prepare(
    `INSERT INTO pp_rate (k, day, n) VALUES (?1, ?2, 1)
     ON CONFLICT(k, day) DO UPDATE SET n = n + 1 RETURNING n`
  ).bind(key, today()).first();
  return r ? r.n : 1;
}
// Housekeeping: drop counters older than 3 days (cheap, called occasionally).
export async function rateGc(db) {
  if (Math.random() < 0.05) {
    const cut = new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 10);
    await db.prepare('DELETE FROM pp_rate WHERE day < ?').bind(cut).run();
  }
}

export async function ipKey(request) {
  const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-real-ip') || 'local';
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('pp-ip:' + ip));
  return [...new Uint8Array(h).slice(0, 8)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

// ---------- admin auth ----------
async function sha256(s) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s))));
}
// Constant-time: both sides hashed to 32 bytes, compared with XOR accumulation.
export async function tokenEquals(given, expected) {
  const a = await sha256(given);
  const b = await sha256(expected);
  if (crypto.subtle.timingSafeEqual) return crypto.subtle.timingSafeEqual(a, b);
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}

export function tokenFrom(request, body) {
  const h = request.headers.get('authorization') || '';
  if (/^Bearer\s+/i.test(h)) return h.replace(/^Bearer\s+/i, '').trim();
  if (body && typeof body.token === 'string') return body.token;
  return new URL(request.url).searchParams.get('token') || '';
}

// Returns null when authorised, otherwise an error Response.
export async function requireAdmin(request, env, body) {
  if (!env.ADMIN_TOKEN || String(env.ADMIN_TOKEN).length < 4) return adminJson({ ok: false, error: 'admin-disabled' }, 503);
  if (!env.DB) return adminJson({ ok: false, error: 'no-db' }, 503);
  await ensurePPSchema(env.DB);
  const ik = 'adminfail:' + await ipKey(request);
  if (await rateCount(env.DB, ik) >= LIMITS.adminFailPerIp) return adminJson({ ok: false, error: 'locked' }, 429);
  const tok = tokenFrom(request, body);
  if (!tok || !(await tokenEquals(tok, env.ADMIN_TOKEN))) {
    await rateHit(env.DB, ik);
    return adminJson({ ok: false, error: 'unauthorized' }, 401);
  }
  return null;
}

// Public shape of an approved place.
export const publicPlace = (r) => ({
  id: r.cid, name: r.name, city: r.city, country: r.country, lat: r.lat, lon: r.lon,
  photo: '/api/pp/photo/' + r.cid,
  model: r.model_bytes ? '/api/pp/model/' + r.cid + '?v=' + (r.gen_ts || 0) : null, // kept while a regeneration runs
  author: r.nick, likes: r.likes, ts: r.ts,
});
