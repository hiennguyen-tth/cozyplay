// CozyPlay privacy-respecting usage counter, client side (v2 roadmap item #9). Design: docs/v2/SHARED_KIT.md §4
//
// OFF BY DEFAULT. Nothing is sent unless METRICS_ENABLED below is set to true by the owner AND the privacy
// policy update in docs/v2/PRIVACY_POLICY_DRAFT.md is live. Portal builds (jam / CrazyGames) replace this file
// with a no-op stub (tools/portal/build_portal.py), so it can never run there.
//
// What is sent (only when enabled): one tiny text/plain POST per event to /api/ev:  g=<slug>&e=<event>&b=<bucket>&w=<weight>
//   - no cookies (credentials:'omit'), no player ID, no nickname, no URL/referrer, no user agent, no timestamps.
//   - the server only increments a counter row (day, game, event, bucket) and never stores the IP.
//   - sampled per device per UTC day (default 25 %); weight w = 1 / sample rate so totals can be estimated.
// Events (each at most once per page session; daily_done and return at most once per UTC day):
//   session_start  b = new | returning       (first time this browser opened this game, or not)
//   first_action   the player did something (game calls Metrics.ev('first_action'))
//   result_seen    a result / end screen was shown
//   daily_done     today's daily challenge finished
//   return         b = d1 | d2_6 | d7 | d8_29 | d30p   days since this browser FIRST opened this game (local only)
// Device-local helper data lives in localStorage `cozyplay.metrics` ({first:{slug:day}, seen:{slug:day}, s:{day,in}})
// and is never sent.

export const METRICS_ENABLED = false; // owner switch — see docs/v2/SHARED_KIT.md before turning on
const ENDPOINT = '../../api/ev'; // relative to /play/<slug>/index.html on the website -> /api/ev
const SAMPLE = 0.25;
const KEY = 'cozyplay.metrics';
export const EVENTS = { session_start: ['new', 'returning'], first_action: ['-'], result_seen: ['-'], daily_done: ['-'], return: ['d1', 'd2_6', 'd7', 'd8_29', 'd30p'] };
const DAY_MS = 864e5;

export function returnBucket(days) {
  if (days === 1) return 'd1';
  if (days >= 2 && days <= 6) return 'd2_6';
  if (days === 7) return 'd7';
  if (days >= 8 && days <= 29) return 'd8_29';
  if (days >= 30) return 'd30p';
  return null; // same day as the first visit (or clock moved back): nothing to report
}

// Why metrics would be off on this page load (null = allowed). Exported for tests.
export function blockedReason(env) {
  if (!env.enabled) return 'disabled';
  if (env.portal) return 'portal-build';
  if (env.dnt || env.gpc) return 'do-not-track';
  if (!/^https:$/.test(env.protocol || '')) return 'not-https';
  if (/(^|[?&])nometrics(=|&|$)/.test(env.search || '')) return 'opt-out-param';
  return null;
}

export function createMetrics(slug, o = {}) {
  const now = o.now || (() => Date.now());
  const rand = o.random || Math.random;
  const st = o.storage !== undefined ? o.storage : (() => { try { return localStorage; } catch (e) { return null; } })();
  const send = o.send || ((body) => { try { fetch(o.endpoint || ENDPOINT, { method: 'POST', body, credentials: 'omit', keepalive: true, cache: 'no-store', referrerPolicy: 'no-referrer', headers: { 'content-type': 'text/plain' } }).catch(() => {}); } catch (e) { /* offline */ } });
  const env = o.env || (() => {
    const w = typeof window !== 'undefined' ? window : {}, n = typeof navigator !== 'undefined' ? navigator : {};
    return { enabled: METRICS_ENABLED, portal: !!w.CZ_PORTAL, dnt: n.doNotTrack === '1' || w.doNotTrack === '1', gpc: n.globalPrivacyControl === true, protocol: w.location && w.location.protocol, search: w.location && w.location.search };
  })();
  const blocked = blockedReason(env);
  const sent = new Set();
  const day = () => Math.floor(now() / DAY_MS);
  const load = () => { try { return JSON.parse(st.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = (v) => { try { st.setItem(KEY, JSON.stringify(v)); } catch (e) { /* ignore */ } };

  function sampled(m) {
    const d = day();
    if (!m.s || m.s.day !== d) m.s = { day: d, in: rand() < (o.sample ?? SAMPLE) ? 1 : 0 };
    return !!m.s.in;
  }
  function post(e, b = '-') {
    if (!EVENTS[e] || !EVENTS[e].includes(b)) return false;
    const body = `g=${encodeURIComponent(slug)}&e=${e}&b=${b}&w=${Math.round(1 / (o.sample ?? SAMPLE))}`;
    send(body);
    return true;
  }
  const api = {
    blocked,
    // call once at boot (after the game's save is loaded)
    start() {
      if (blocked || sent.has('session_start')) return false;
      sent.add('session_start');
      const m = load(), d = day();
      m.first = m.first || {}; m.seen = m.seen || {};
      const isNew = m.first[slug] == null;
      if (isNew) m.first[slug] = d;
      const inS = sampled(m);
      const lastSeen = m.seen[slug];
      m.seen[slug] = d;
      save(m);
      if (!inS) return false;
      post('session_start', isNew ? 'new' : 'returning');
      if (!isNew && lastSeen !== d) { const b = returnBucket(d - m.first[slug]); if (b) post('return', b); }
      return true;
    },
    // first_action / result_seen: once per page session; daily_done: once per UTC day
    ev(e) {
      if (blocked || !EVENTS[e] || e === 'session_start' || e === 'return' || sent.has(e)) return false;
      sent.add(e);
      const m = load();
      if (e === 'daily_done') { m.dd = m.dd || {}; if (m.dd[slug] === day()) return false; m.dd[slug] = day(); }
      const inS = sampled(m); save(m);
      return inS ? post(e) : false;
    },
  };
  return api;
}
