// Postcard Planet — community API client. Every call resolves (never throws) and tolerates odd shapes.
const BASE = '/api/pp';
async function req(path, opts = {}, ms = 6000) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(BASE + path, { ...opts, signal: ctl.signal, headers: opts.body ? { 'content-type': 'application/json' } : undefined });
    let j = null; try { j = await r.json(); } catch (e) { j = null; }
    return { ok: r.ok && j !== null && typeof j === 'object', status: r.status, j: j || {} };
  } catch (e) { return { ok: false, status: 0, j: {} }; } finally { clearTimeout(t); }
}
const arr = (j, ...keys) => (Array.isArray(j) ? j : keys.map((k) => j && j[k]).find(Array.isArray) || []);
const str = (v, n = 60) => (typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, n) : '');
const num = (v) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);
const safeUrl = (u) => (typeof u === 'string' && /^(\/api\/pp\/|https:\/\/)[\w\-./%?=&:]+$/.test(u) ? u : null);

const ERR = { 'bad-name': 'Please use 2–60 letters for the place name.', 'bad-city': 'Please add the city or area (letters, digits and simple punctuation).', 'bad-country': 'Please choose the country.',
  inappropriate: 'Please choose a friendlier name.', 'bad-lat': 'Please drop the pin again.', 'bad-lon': 'Please drop the pin again.', 'photo-type': 'Please use a JPG, PNG or WebP photo.',
  'photo-too-large': 'That photo is too large — try another one.', 'photo-too-small': 'That photo is too small — try a bigger one.', 'photo-bad-base64': 'That photo could not be read.', 'photo-content-mismatch': 'That photo could not be read.',
  'too-large': 'That photo is too large — try another one.', 'bad-id': 'Please reload the game and try again.', 'no-storage': 'Sharing is switched off on the server right now.', 'no-db': 'Sharing is unavailable right now — try again later.' };
export function cleanPlace(p) {
  if (!p || typeof p !== 'object') return null;
  const lat = num(p.lat), lon = num(p.lon), id = str(p.id ?? p.cid, 40), name = str(p.name, 60);
  if (!id || !name || !isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { id, name, city: str(p.city), country: str(p.country), lat, lon, photo: safeUrl(p.photo) || `${BASE}/photo/${encodeURIComponent(id)}`,
    model: safeUrl(p.model), author: str(p.author || p.nick, 16) || 'Traveller', likes: Math.max(0, num(p.likes) || 0), ts: num(p.ts) || 0 };
}
export const API = {
  available: null,
  async places() {
    const r = await req('/places');
    API.available = r.ok;
    return r.ok ? arr(r.j, 'places', 'items', 'rows', 'results').map(cleanPlace).filter(Boolean).slice(0, 300) : [];
  },
  async contribute(body) {
    const r = await req('/contribute', { method: 'POST', body: JSON.stringify(body) }, 20000);
    if (!r.ok || r.j.ok === false) { const e = str(r.j.error, 40); return { ok: false, error: ERR[e] || (e === 'rate-limited' ? (r.j.scope === 'global' ? 'Lots of travellers shared places today — please try again tomorrow.' : 'You can share 3 places a day — come back tomorrow!') : r.status ? 'Sorry, the postcard could not be sent (' + (e || r.status) + ').' : 'You seem to be offline — try again later.') }; }
    return { ok: r.j.ok !== false, cid: str(r.j.cid ?? r.j.id, 40) || null, status: str(r.j.status, 20) || 'pending', error: str(r.j.error, 140) };
  },
  async mine(id) {
    const r = await req('/mine?id=' + encodeURIComponent(id));
    return r.ok ? arr(r.j, 'items', 'places', 'rows', 'mine').filter((x) => x && typeof x === 'object').map((x) => ({ cid: str(x.cid ?? x.id, 40), status: str(x.status, 20), model: str(x.model, 20), likes: num(x.likes) || 0, name: str(x.name), photo: safeUrl(x.photo) })).filter((x) => x.cid) : null;
  },
  async like(cid, id) {
    const r = await req('/like', { method: 'POST', body: JSON.stringify({ cid, id }) });
    return { ok: r.ok && r.j.ok !== false, likes: isFinite(num(r.j.likes)) ? num(r.j.likes) : null, error: str(r.j.error, 30), status: r.status };
  },
};
