// POST /api/ev   body (text/plain): g=<game>&e=<event>&b=<bucket>&w=<weight>   -> 204, always, no body
//
// Aggregate-only usage counter (v2 roadmap item #9, design in docs/v2/SHARED_KIT.md §4). OFF unless the Pages
// environment variable METRICS is "on" (and the client switch in _shared/metrics.js is on too).
// Privacy: this handler reads ONLY the request body. It never reads or stores the IP address, headers, cookies,
// user agent, referrer or any identifier. Each valid event adds 1 to one counter row (UTC day, game, event,
// bucket) and adds the sample weight to `w` (estimated total). Nothing else is written.
import { GAMES, today } from './_lib.js';

export const EVENTS = { session_start: ['new', 'returning'], first_action: ['-'], result_seen: ['-'], daily_done: ['-'], return: ['d1', 'd2_6', 'd7', 'd8_29', 'd30p'] };
const NO = () => new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });

let ready = false;
export async function ensureEvSchema(db) {
  if (ready) return;
  await db.prepare(`CREATE TABLE IF NOT EXISTS ev_daily (day TEXT NOT NULL, game TEXT NOT NULL, event TEXT NOT NULL,
    bucket TEXT NOT NULL, n INTEGER NOT NULL, w INTEGER NOT NULL, PRIMARY KEY (day, game, event, bucket))`).run();
  ready = true;
}

export function parseEvent(text) {
  if (typeof text !== 'string' || text.length > 200) return null;
  let p;
  try { p = new URLSearchParams(text); } catch (e) { return null; }
  const g = p.get('g') || '', e = p.get('e') || '', b = p.get('b') || '-', w = Number(p.get('w') || 1);
  if (!GAMES.has(g) || !Object.prototype.hasOwnProperty.call(EVENTS, e) || !EVENTS[e].includes(b)) return null;
  if (!Number.isInteger(w) || w < 1 || w > 100) return null;
  return { g, e, b, w };
}

export async function onRequestPost({ request, env }) {
  if (env.METRICS !== 'on' || !env.DB) return NO();
  let text = '';
  try { text = await request.text(); } catch (e) { return NO(); }
  const ev = parseEvent(text);
  if (!ev) return NO(); // invalid input is dropped silently (no error oracle, nothing logged)
  try {
    await ensureEvSchema(env.DB);
    await env.DB.prepare(
      `INSERT INTO ev_daily (day, game, event, bucket, n, w) VALUES (?1, ?2, ?3, ?4, 1, ?5)
       ON CONFLICT(day, game, event, bucket) DO UPDATE SET n = n + 1, w = w + excluded.w`
    ).bind(today(), ev.g, ev.e, ev.b, ev.w).run();
  } catch (e) { /* counting must never break a game */ }
  return NO();
}

export const onRequestGet = () => new Response(null, { status: 405, headers: { allow: 'POST' } });
