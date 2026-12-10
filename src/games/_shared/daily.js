// CozyPlay shared daily-loop kit (v2 roadmap item #1). Design + integration guide: docs/v2/SHARED_KIT.md
//
// - ONE reset clock for every game: UTC midnight (same as LB.dailySeed()), shown to players as a countdown.
// - Clear labels: "Today's challenge — not played yet" vs "Done ✓ — next in 13h 14m".
// - Forgiving streak: ANY completed play counts for the day; 1 streak freeze earned per 7 streak days (max 2 held);
//   a freeze covers one missed day automatically when the player comes back.
// - Milestone hooks at 3 / 7 / 14 / 30 streak days (each game decides the cosmetic; reached milestones stay unlocked).
// - Emoji share-line builder. localStorage only, schema-versioned, migrates each game's old streak fields once.
// - No network, no DOM access at import time (unit-testable in Node: `node --test tests/shared/`).
//
// Quick use:
//   import { createDaily } from '../_shared/daily.js';
//   const DL = createDaily('wash-3d');           // loads + migrates `cozyplay.wash-3d` streak fields once
//   DL.label().short                             // "Not played yet · 13h 14m left" | "Done ✓ · next in 13h 14m"
//   const ev = DL.play();                        // after ANY completed play (job, level, run, visit…)
//   DL.dailyDone({ score: 4210 });               // after the daily challenge (also counts as a play)
//   ev.milestones -> [3]; ev.earnedFreeze; ev.usedFreezes; ev.broke
//   DL.pendingMilestones() / DL.claim(7)         // grant a cosmetic once
//   DL.share({ title: 'Satisfying Wash 3D', parts: ['⏱ 42.30s'] })

export const SCHEMA = 1;
export const DAY_MS = 864e5;
export const MILESTONES = [3, 7, 14, 30];
export const FREEZE_EVERY = 7;
export const FREEZE_MAX = 2;
const KEEP_USED = 30; // how many freeze-covered days to remember (for a calendar UI)

// ---------- UTC day helpers ----------
export const dayIndex = (ms) => Math.floor(ms / DAY_MS);
export const dayKey = (d) => new Date(d * DAY_MS).toISOString().slice(0, 10);
export const seedOf = (d) => { const t = new Date(d * DAY_MS); return t.getUTCFullYear() * 10000 + (t.getUTCMonth() + 1) * 100 + t.getUTCDate(); };
export const dayFromSeed = (s) => { s = Math.floor(Number(s)); if (!(s > 19700101)) return null; return dayIndex(Date.UTC(Math.floor(s / 10000), Math.floor(s / 100) % 100 - 1, s % 100)); };
export const dayFromKey = (k) => { const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(k || '')); return m ? dayIndex(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; };
export const msToReset = (ms) => DAY_MS - (((ms % DAY_MS) + DAY_MS) % DAY_MS);
export function fmtCountdown(ms) {
  const m = Math.floor(Math.max(0, ms) / 6e4), h = Math.floor(m / 60);
  return h > 0 ? `${h}h ${m % 60}m` : m > 0 ? `${m}m` : '<1m';
}
// local wall-clock time of the next UTC reset, e.g. "01:00" in Berlin, "4:00 PM" in Los Angeles
export function resetLocalTime(ms = Date.now(), locale) {
  try { return new Date((dayIndex(ms) + 1) * DAY_MS).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; }
}

// ---------- state ----------
const int = (v, lo = 0, hi = 1e9) => { v = Math.floor(Number(v)); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo; };
const dayOrNull = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : int(v, 0, 1e7));

export function fresh(slug = '') {
  return { v: SCHEMA, slug, n: 0, best: 0, last: null, days: 0, freezes: 0, used: [], ms: {}, claimed: {}, daily: null, mig: 'new', skew: 0 };
}

// Validate + upgrade any stored object to the current schema. Unknown fields are kept (forward compatible:
// a newer build's extra fields survive an older build reading and re-writing the save).
export function migrate(raw, slug = '') {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  let o = raw;
  if (o.v === undefined) {
    // v0 = pre-release draft shape {n, last} (kept as the documented example of an upgrade step)
    if (!('n' in o) && !('last' in o)) return null;
    o = { ...o, v: 1 };
  }
  const v = int(o.v, 0, 1e6);
  if (v < 1) return null;
  const s = { ...o };
  s.v = Math.max(v, SCHEMA); // never downgrade a newer save
  s.slug = String(o.slug || slug);
  s.n = int(o.n); s.best = Math.max(int(o.best), s.n); s.last = dayOrNull(o.last); s.days = int(o.days);
  s.freezes = int(o.freezes, 0, FREEZE_MAX);
  s.used = Array.isArray(o.used) ? o.used.map((x) => int(x, 0, 1e7)).slice(-KEEP_USED) : [];
  s.ms = {}; s.claimed = {};
  for (const m of MILESTONES) {
    if (o.ms && o.ms[m] != null) s.ms[m] = int(o.ms[m], 0, 1e7);
    if (o.claimed && o.claimed[m]) s.claimed[m] = 1;
  }
  s.daily = o.daily && typeof o.daily === 'object' && dayOrNull(o.daily.d) !== null
    ? { d: int(o.daily.d, 0, 1e7), done: o.daily.done ? 1 : 0, score: o.daily.score == null ? null : Number(o.daily.score) || 0, plays: int(o.daily.plays, 0, 1e6) }
    : null;
  s.mig = String(o.mig || 'new');
  s.skew = int(o.skew);
  return s;
}

// Legacy readers: each game's save object (key `cozyplay.<slug>`) -> {n, last (UTC day index), dailyDone, approx}.
// They only READ; the game's own save is never modified by the kit.
export const LEGACY = {
  // ranked runs only; streak.last = UTC day index
  'lanternfall': (o, d) => ({ n: o.streak && o.streak.n, last: o.streak && o.streak.last, dailyDone: !!(o.daily && o.daily.seed === seedOf(d) && o.daily.done) }),
  // visits on boot; streak.d = UTC 'YYYY-MM-DD'
  'postcard-planet': (o, d) => ({ n: o.streak && o.streak.n, last: dayFromKey(o.streak && o.streak.d), dailyDone: !!(o.myst && o.myst.seed === seedOf(d)) }),
  // daily wins only; sday = UTC day index; dbest[seed] >= 1000 means today's daily was won
  'camo-critter': (o, d) => ({ n: o.streak, last: o.sday || null, dailyDone: !!(o.dbest && o.dbest[seedOf(d)] >= 1000) }),
  // any level win; sd = UTC day index; dd[seed] = today's daily score
  'shout-hop': (o, d) => ({ n: o.sk, last: o.sd || null, dailyDone: !!(o.dd && o.dd[seedOf(d)] > 0) }),
  // any finished job; st.d = UTC 'YYYY-MM-DD'; dBest[seed] = today's daily time
  'wash-3d': (o, d) => ({ n: o.st && o.st.n, last: dayFromKey(o.st && o.st.d), dailyDone: !!(o.dBest && o.dBest[seedOf(d)] > 0) }),
  // visits on boot. v1 saves: streak.d = LOCAL 'Y-M-D' (unpadded) -> can be one day off from UTC.
  // Snow Globe's own v1->v2 save migration (S.v = 2) turns it into a UTC day number of the same calendar date,
  // so a number gets the same one-day benefit of the doubt.
  'snow-globe': (o) => { const k = o.streak && o.streak.d; return { n: o.streak && o.streak.n, last: typeof k === 'number' ? (k >= 0 ? k : null) : dayFromKey(k), approx: true, dailyDone: false }; },
  // visits on boot; vday = UTC YYYYMMDD; rushDay = seed of the last Daily Rush played
  'cat-cafe': (o, d) => ({ n: o.streak, last: dayFromSeed(o.vday), dailyDone: o.rushDay === seedOf(d) }),
};

export function fromLegacy(slug, legacyObj, d) {
  const s = fresh(slug);
  const rd = LEGACY[slug];
  if (!rd || !legacyObj || typeof legacyObj !== 'object') return s;
  let r;
  try { r = rd(legacyObj, d) || {}; } catch (e) { return s; }
  let n = int(r.n, 0, 100000), last = dayOrNull(r.last);
  s.mig = 'legacy:' + slug;
  if (last === null || n === 0) { if (r.dailyDone) s.daily = { d, done: 1, score: null, plays: 1 }; return s; }
  if (last > d) last = d; // saved under a clock that was ahead: don't keep a future day
  if (r.approx && last === d - 2) last = d - 1; // local-date source: give the benefit of the doubt
  s.best = n;
  if (last >= d - 1) { s.n = n; s.last = last; s.days = n; } else { s.n = 0; s.last = last; s.days = n; }
  // what the new rules would have earned so far: freezes for every 7 streak days, milestones reached
  if (s.n > 0) s.freezes = Math.min(FREEZE_MAX, Math.floor(s.n / FREEZE_EVERY));
  for (const m of MILESTONES) if (n >= m) s.ms[m] = last;
  if (r.dailyDone) s.daily = { d, done: 1, score: null, plays: 1 };
  return s;
}

// ---------- pure streak rules ----------
// applyPlay(state, d) -> { s: newState, ev } ; never mutates its input.
export function applyPlay(state, d) {
  const s = { ...state, ms: { ...state.ms }, claimed: { ...state.claimed }, used: [...state.used] };
  const ev = { counted: false, n: s.n, started: false, extended: false, broke: false, brokeFrom: 0, usedFreezes: 0, earnedFreeze: false, milestones: [], skew: false };
  if (s.last === null || s.n === 0) {
    s.n = 1; ev.started = true; // first play ever, or first play after a reset / a migrated dead streak
  } else if (d === s.last) {
    return { s, ev }; // already counted today
  } else if (d < s.last) {
    // clock moved backwards (manual change, bad RTC, device swap). Never punish, never double count.
    if (s.last - d <= 1) return { s, ev }; // within a day: treat as "already played today"
    s.skew++; ev.skew = true; // big jump back: re-anchor on today, keep the streak
    s.last = d; s.days++; ev.counted = true; ev.n = s.n;
    return { s, ev };
  } else {
    const gap = d - s.last - 1;
    if (gap === 0) { s.n++; ev.extended = true; }
    else if (gap <= s.freezes) {
      s.freezes -= gap; ev.usedFreezes = gap;
      for (let k = s.last + 1; k < d; k++) s.used.push(k);
      s.used = s.used.slice(-KEEP_USED);
      s.n++; ev.extended = true;
    } else { ev.broke = true; ev.brokeFrom = s.n; s.n = 1; ev.started = true; } // freezes are kept for next time
  }
  s.last = d; s.days++; ev.counted = true;
  if (ev.extended && s.n % FREEZE_EVERY === 0 && s.freezes < FREEZE_MAX) { s.freezes++; ev.earnedFreeze = true; }
  s.best = Math.max(s.best, s.n);
  for (const m of MILESTONES) if (s.n >= m && s.ms[m] == null) { s.ms[m] = d; ev.milestones.push(m); }
  ev.n = s.n;
  return { s, ev };
}

// view(state, d) -> everything a UI needs, without changing anything
export function view(state, ms) {
  const d = dayIndex(ms);
  const last = state.last;
  const playedToday = last !== null && state.n > 0 && last >= d;
  const gap = last === null ? null : d - last - 1;
  const alive = state.n > 0 && last !== null && (gap <= 0 || gap <= state.freezes);
  const n = alive ? state.n : 0;
  const dailyDone = !!(state.daily && state.daily.d === d && state.daily.done);
  const nextMs = MILESTONES.find((m) => m > n) || null;
  return {
    day: d, seed: seedOf(d), n, best: state.best, freezes: state.freezes, playedToday, alive,
    atRisk: alive && !playedToday,
    freezeWillCover: alive && gap > 0 ? gap : 0, // missed days a freeze will cover on the next play
    nextFreezeIn: state.freezes >= FREEZE_MAX ? null : FREEZE_EVERY - (n % FREEZE_EVERY),
    nextMilestone: nextMs, toMilestone: nextMs ? nextMs - n : null,
    dailyDone, dailyScore: dailyDone ? state.daily.score : null,
    msLeft: msToReset(ms), countdown: fmtCountdown(msToReset(ms)),
  };
}

export function dailyLabel(v) {
  return v.dailyDone
    ? { done: true, short: `Done ✓ · next in ${v.countdown}`, long: `Done ✓ — next challenge in ${v.countdown}` }
    : { done: false, short: `Not played yet · ${v.countdown} left`, long: "Today's challenge — not played yet" };
}

export function streakLabel(v) {
  if (v.n <= 0) return 'Play today to start a streak';
  const fz = v.freezes ? ` · ❄️${v.freezes}` : '';
  if (v.atRisk) return `Play today to keep your 🔥${v.n}${fz}`;
  return `🔥 ${v.n}-day streak${fz}`;
}

// "Satisfying Wash 3D · Daily #1209 · ⏱ 42.30s · 🔥5"
export function shareLine({ title = 'CozyPlay', label = 'Daily', seed, num, parts = [], streak = 0, url = '' } = {}) {
  const clean = (x) => String(x).replace(/[\r\n\t]+/g, ' ').trim();
  const no = num != null ? num : seed != null ? String(seed).slice(4) : '';
  const bits = [clean(title) + (label ? ` · ${clean(label)}${no !== '' ? ' #' + no : ''}` : '')];
  for (const p of parts) if (p !== null && p !== undefined && clean(p)) bits.push(clean(p));
  if (streak > 1) bits.push(`🔥${streak}`);
  return bits.join(' · ') + (url ? ' ' + url : '');
}
// 🟩🟩🟩⬜⬜ for 0.6
export function emojiBar(frac, cells = 5, on = '🟩', off = '⬜') {
  const k = Math.round(Math.min(1, Math.max(0, Number(frac) || 0)) * cells);
  return on.repeat(k) + off.repeat(cells - k);
}

// ---------- storage ----------
function defaultStorage() {
  try { if (typeof localStorage !== 'undefined' && localStorage) return localStorage; } catch (e) { /* blocked */ }
  return null;
}
const KEY_PREFIX = 'cozyplay.daily.';

export function createDaily(slug, opts = {}) {
  const now = opts.now || (() => Date.now());
  const st = opts.storage === undefined ? defaultStorage() : opts.storage;
  const key = KEY_PREFIX + slug;
  const legacyKey = opts.legacyKey || 'cozyplay.' + slug;
  const read = (k) => { try { return st ? st.getItem(k) : null; } catch (e) { return null; } };
  const write = (k, v) => { try { if (st) st.setItem(k, v); } catch (e) { /* storage full / blocked */ } };
  const listeners = [];
  let s = null;
  try { s = migrate(JSON.parse(read(key)), slug); } catch (e) { s = null; }
  if (!s) {
    let legacy = null;
    try { legacy = JSON.parse(read(legacyKey)); } catch (e) { legacy = null; }
    s = fromLegacy(slug, legacy, dayIndex(now()));
    persist();
  }
  function persist() { write(key, JSON.stringify(s)); }
  function emit(ev) { for (const f of listeners) { try { f(ev, api); } catch (e) { /* a game hook must not break the kit */ } } }

  const api = {
    key,
    get state() { return JSON.parse(JSON.stringify(s)); },
    view: () => view(s, now()),
    label: () => dailyLabel(view(s, now())),
    streakLabel: () => streakLabel(view(s, now())),
    seed: () => seedOf(dayIndex(now())),
    dayKey: () => dayKey(dayIndex(now())),
    msLeft: () => msToReset(now()),
    countdown: () => fmtCountdown(msToReset(now())),
    resetLocalTime: (locale) => resetLocalTime(now(), locale),
    isDailyDone: () => view(s, now()).dailyDone,
    // ANY completed play: returns the event (counted=false if today was already counted)
    play() {
      const r = applyPlay(s, dayIndex(now()));
      s = r.s; persist();
      if (r.ev.counted) emit(r.ev);
      return r.ev;
    },
    // today's daily challenge finished (win or lose — the game decides when to call it). Also counts as a play.
    dailyDone(result = {}) {
      const d = dayIndex(now());
      const prev = s.daily && s.daily.d === d ? s.daily : null;
      const score = result.score == null ? (prev ? prev.score : null) : Number(result.score);
      const better = result.lowerIsBetter ? (a, b) => a < b : (a, b) => a > b;
      s.daily = { d, done: 1, score: prev && prev.score != null && score != null && !better(score, prev.score) ? prev.score : score, plays: (prev ? prev.plays : 0) + 1 };
      const ev = api.play();
      ev.firstDaily = !prev;
      persist();
      return ev;
    },
    milestones: () => MILESTONES.map((m) => ({ day: m, reached: s.ms[m] != null, claimed: !!s.claimed[m] })),
    pendingMilestones: () => MILESTONES.filter((m) => s.ms[m] != null && !s.claimed[m]),
    claim(m) { if (s.ms[m] == null || s.claimed[m]) return false; s.claimed[m] = 1; persist(); return true; },
    on(fn) { listeners.push(fn); return () => { const i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); }; },
    onMilestone(fn) { return api.on((ev) => { for (const m of ev.milestones) fn(m, ev); }); },
    share: (o = {}) => shareLine({ seed: seedOf(dayIndex(now())), streak: view(s, now()).n, ...o }),
    reset() { s = fresh(slug); s.mig = 'reset'; persist(); },
  };
  return api;
}
