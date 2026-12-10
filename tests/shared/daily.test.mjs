// Unit tests for src/games/_shared/daily.js — run: node --test tests/shared/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as D from '../../src/games/_shared/daily.js';

const DAY = 864e5;
const T = (iso) => Date.parse(iso); // all fixtures are explicit UTC instants
class Mem { constructor(o = {}) { this.m = new Map(Object.entries(o)); } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } }
function clock(iso) { const c = { t: T(iso) }; c.now = () => c.t; c.set = (x) => { c.t = T(x); }; c.addDays = (n) => { c.t += n * DAY; }; return c; }
const mk = (iso, store = new Mem(), slug = 'test-game') => { const c = clock(iso); return { c, store, dl: D.createDaily(slug, { now: c.now, storage: store }) }; };

// ---------- UTC clock ----------
test('seedOf matches the LB.dailySeed() formula and rolls over exactly at UTC midnight', () => {
  const lbSeed = (ms) => { const d = new Date(ms); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
  for (const iso of ['2026-12-09T23:59:59.999Z', '2026-12-10T00:00:00.000Z', '2024-02-29T12:00:00Z', '2026-12-31T23:59:59Z', '2027-01-01T00:00:00Z']) {
    assert.equal(D.seedOf(D.dayIndex(T(iso))), lbSeed(T(iso)), iso);
  }
  assert.equal(D.seedOf(D.dayIndex(Date.now())), lbSeed(Date.now()));
  assert.equal(D.dayIndex(T('2026-12-10T00:00:00Z')) - D.dayIndex(T('2026-12-09T23:59:59.999Z')), 1);
  assert.equal(D.dayFromSeed(20261209), D.dayIndex(T('2026-12-09T05:00:00Z')));
  assert.equal(D.dayFromKey('2026-12-09'), D.dayIndex(T('2026-12-09T05:00:00Z')));
  assert.equal(D.dayFromKey('2026-1-5'), D.dayIndex(T('2026-01-05T00:00:00Z')));
  assert.equal(D.dayFromKey('nope'), null);
  assert.equal(D.dayKey(D.dayIndex(T('2026-12-09T23:00:00Z'))), '2026-12-09');
});

test('countdown helpers', () => {
  assert.equal(D.msToReset(T('2026-12-09T10:45:30Z')), 13 * 3600e3 + 14 * 60e3 + 30e3);
  assert.equal(D.fmtCountdown(D.msToReset(T('2026-12-09T10:45:30Z'))), '13h 14m');
  assert.equal(D.fmtCountdown(D.msToReset(T('2026-12-09T23:15:00Z'))), '45m');
  assert.equal(D.fmtCountdown(D.msToReset(T('2026-12-09T23:59:30Z'))), '<1m');
  assert.equal(D.msToReset(T('2026-12-10T00:00:00Z')), DAY); // a fresh day has a full 24h left
  assert.equal(D.fmtCountdown(-5), '<1m');
});

test('labels: not played vs done', () => {
  const { c, dl } = mk('2026-12-09T10:45:30Z');
  assert.deepEqual(dl.label(), { done: false, short: 'Not played yet · 13h 14m left', long: "Today's challenge — not played yet" });
  dl.dailyDone({ score: 10 });
  assert.equal(dl.label().short, 'Done ✓ · next in 13h 14m');
  assert.equal(dl.label().long, 'Done ✓ — next challenge in 13h 14m');
  c.set('2026-12-10T00:00:01Z'); // new UTC day -> daily open again
  assert.equal(dl.label().done, false);
  assert.equal(dl.isDailyDone(), false);
});

// ---------- streak rules ----------
test('any play counts once per UTC day; consecutive days extend', () => {
  const { c, dl } = mk('2026-12-01T08:00:00Z');
  assert.equal(dl.streakLabel(), 'Play today to start a streak');
  let ev = dl.play(); assert.equal(ev.n, 1); assert.ok(ev.started && ev.counted);
  ev = dl.play(); assert.equal(ev.counted, false); assert.equal(dl.view().n, 1);
  c.set('2026-12-01T23:59:59Z'); ev = dl.play(); assert.equal(ev.counted, false);
  c.set('2026-12-02T00:00:00Z');
  assert.equal(dl.view().atRisk, true);
  assert.equal(dl.streakLabel(), 'Play today to keep your 🔥1');
  ev = dl.play(); assert.equal(ev.n, 2); assert.ok(ev.extended);
  assert.equal(dl.streakLabel(), '🔥 2-day streak');
});

test('a missed day without a freeze breaks the streak (best kept)', () => {
  const { c, dl } = mk('2026-12-01T12:00:00Z');
  dl.play(); c.addDays(1); dl.play(); c.addDays(1); dl.play();
  assert.equal(dl.view().n, 3);
  c.addDays(2); // skipped one day
  assert.equal(dl.view().n, 0); assert.equal(dl.view().alive, false);
  const ev = dl.play();
  assert.ok(ev.broke); assert.equal(ev.brokeFrom, 3); assert.equal(ev.n, 1);
  assert.equal(dl.state.best, 3);
});

test('freeze: earned at day 7, covers one missed day, max 2 held, kept when a gap is too long', () => {
  const { c, dl } = mk('2026-12-01T12:00:00Z');
  const evs = [];
  for (let i = 0; i < 7; i++) { evs.push(dl.play()); c.addDays(1); }
  assert.equal(evs[6].n, 7); assert.ok(evs[6].earnedFreeze); assert.equal(dl.view().freezes, 1);
  assert.equal(evs.filter((e) => e.earnedFreeze).length, 1);
  assert.equal(dl.streakLabel(), 'Play today to keep your 🔥7 · ❄️1');
  // c is now day 8; skip it and play on day 9
  c.addDays(1);
  assert.equal(dl.view().alive, true); assert.equal(dl.view().freezeWillCover, 1);
  let ev = dl.play();
  assert.equal(ev.usedFreezes, 1); assert.equal(ev.n, 8); assert.equal(dl.view().freezes, 0);
  assert.equal(dl.state.used.length, 1);
  // build to 14 and 21 -> two freezes, then 28 must not give a third
  for (let i = 0; i < 20; i++) { c.addDays(1); ev = dl.play(); }
  assert.equal(ev.n, 28); assert.equal(dl.view().freezes, D.FREEZE_MAX);
  // gap of 3 days with 2 freezes -> breaks, freezes kept
  c.addDays(4);
  assert.equal(dl.view().alive, false);
  ev = dl.play(); assert.ok(ev.broke); assert.equal(dl.view().freezes, 2);
  // gap of exactly 2 with 2 freezes -> covered
  c.addDays(3); ev = dl.play();
  assert.equal(ev.usedFreezes, 2); assert.equal(ev.n, 2); assert.equal(dl.view().freezes, 0);
});

test('milestones 3/7/14/30 fire once; claim is idempotent; re-reaching after a break does not re-fire', () => {
  const { c, dl } = mk('2026-12-01T12:00:00Z');
  const hits = []; dl.onMilestone((m) => hits.push(m));
  for (let i = 0; i < 30; i++) { dl.play(); c.addDays(1); }
  assert.deepEqual(hits, [3, 7, 14, 30]);
  assert.deepEqual(dl.pendingMilestones(), [3, 7, 14, 30]);
  assert.equal(dl.claim(3), true); assert.equal(dl.claim(3), false); assert.equal(dl.claim(99), false);
  assert.deepEqual(dl.pendingMilestones(), [7, 14, 30]);
  c.addDays(10); dl.play(); c.addDays(1); dl.play(); c.addDays(1); dl.play();
  assert.deepEqual(hits, [3, 7, 14, 30]);
  assert.equal(dl.view().nextMilestone, 7); assert.equal(dl.view().toMilestone, 4);
});

test('a throwing listener does not break play()', () => {
  const { dl } = mk('2026-12-01T12:00:00Z');
  dl.on(() => { throw new Error('game bug'); });
  assert.equal(dl.play().n, 1);
});

// ---------- clock skew / timezones ----------
test('clock moved back by < 1 day: no double count, streak kept', () => {
  const { c, dl } = mk('2026-12-05T00:30:00Z');
  dl.play(); c.addDays(1); dl.play(); // n=2, last = Dec 6
  c.set('2026-12-05T23:00:00Z'); // device clock 1.5h behind after a sync
  const ev = dl.play(); assert.equal(ev.counted, false);
  assert.equal(dl.view().n, 2); assert.equal(dl.view().playedToday, true);
});

test('clock moved back by weeks: re-anchor on today, keep the streak, no punishment', () => {
  const { c, dl } = mk('2026-12-20T12:00:00Z');
  dl.play(); c.addDays(1); dl.play(); c.addDays(1); dl.play(); // n=3 on Dec 22
  c.set('2026-11-01T12:00:00Z');
  assert.equal(dl.view().n, 3);
  let ev = dl.play(); assert.ok(ev.skew); assert.equal(ev.n, 3); assert.equal(dl.state.skew, 1);
  assert.equal(dl.play().counted, false);
  c.addDays(1); ev = dl.play(); assert.equal(ev.n, 4); assert.ok(ev.extended);
});

test('clock jumped forward then back (documented limitation): the forward jump looks like missed days', () => {
  const { c, dl } = mk('2026-12-01T12:00:00Z');
  dl.play(); c.addDays(1); dl.play();
  c.set('2027-06-01T12:00:00Z'); let ev = dl.play(); assert.ok(ev.broke); assert.equal(ev.n, 1);
  c.set('2026-12-03T12:00:00Z'); ev = dl.play(); assert.ok(ev.skew); assert.equal(dl.view().n, 1);
  assert.equal(dl.state.best, 2);
});

const SCENARIO = `
import * as D from ${JSON.stringify(new URL('../../src/games/_shared/daily.js', import.meta.url).href)};
const store = { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = String(v); } };
let t = Date.parse('2026-12-09T23:30:00Z');
const dl = D.createDaily('tz', { now: () => t, storage: store });
const out = [];
for (const step of [0, 0.5, 1, 2, 3.75, 3.9, 5]) { t = Date.parse('2026-12-09T23:30:00Z') + step * 864e5; const e = dl.play(); const v = dl.view(); out.push([e.counted, e.n, v.seed, v.msLeft, v.dailyDone, dl.label().short]); }
out.push(new Date().getTimezoneOffset() === new Date().getTimezoneOffset());
console.log(JSON.stringify(out));`;

test('results are identical in every time zone (UTC-only logic)', () => {
  const tzs = ['UTC', 'America/Los_Angeles', 'Pacific/Kiritimati', 'Asia/Kolkata', 'Pacific/Pago_Pago', 'Europe/Berlin'];
  const outs = tzs.map((tz) => execFileSync(process.execPath, ['--input-type=module', '-e', SCENARIO], { env: { ...process.env, TZ: tz } }).toString().trim());
  for (const o of outs) assert.equal(o, outs[0]);
  // sanity: the offsets really differ between those processes
  const off = (tz) => execFileSync(process.execPath, ['-e', 'console.log(new Date("2026-12-09T12:00:00Z").getTimezoneOffset())'], { env: { ...process.env, TZ: tz } }).toString().trim();
  assert.notEqual(off('America/Los_Angeles'), off('Pacific/Kiritimati'));
  const parsed = JSON.parse(outs[0]);
  // 23:30 Dec 9 -> +0.5 day = 11:30 Dec 10 (new day) -> streak 2
  assert.deepEqual(parsed.slice(0, 2).map((r) => r[1]), [1, 2]);
});

test('travelling across time zones the same evening never double counts or skips (UTC days)', () => {
  // Plays at 23:00 local in Tokyo (14:00Z) then 2 hours later lands in Los Angeles: still the same UTC day.
  const { c, dl } = mk('2026-12-09T14:00:00Z');
  dl.play(); c.set('2026-12-09T16:00:00Z');
  assert.equal(dl.play().counted, false);
  assert.equal(dl.view().n, 1);
});

test('resetLocalTime returns a non-empty local clock string', () => {
  assert.match(D.resetLocalTime(T('2026-12-09T10:00:00Z'), 'en-GB'), /\d\d:\d\d/);
});

// ---------- daily result ----------
test('dailyDone keeps the best score (higher or lower is better) and counts as a play', () => {
  const { dl } = mk('2026-12-09T10:00:00Z');
  let ev = dl.dailyDone({ score: 50 }); assert.equal(ev.n, 1); assert.equal(ev.firstDaily, true);
  dl.dailyDone({ score: 30 }); assert.equal(dl.view().dailyScore, 50);
  dl.dailyDone({ score: 80 }); assert.equal(dl.view().dailyScore, 80);
  assert.equal(dl.state.daily.plays, 3);
  const b = mk('2026-12-09T10:00:00Z').dl;
  b.dailyDone({ score: 42300, lowerIsBetter: true }); b.dailyDone({ score: 50000, lowerIsBetter: true });
  assert.equal(b.view().dailyScore, 42300);
  b.dailyDone({ score: 39000, lowerIsBetter: true }); assert.equal(b.view().dailyScore, 39000);
});

// ---------- share ----------
test('share line + emoji bar', () => {
  const { c, dl } = mk('2026-12-09T10:00:00Z');
  dl.play(); c.addDays(1); dl.play();
  assert.equal(dl.share({ title: 'Satisfying Wash 3D', parts: ['⏱ 42.30s', null, '', '⭐⭐⭐'] }), 'Satisfying Wash 3D · Daily #1210 · ⏱ 42.30s · ⭐⭐⭐ · 🔥2');
  assert.equal(D.shareLine({ title: 'A\nB', label: 'Daily', num: 7, parts: ['x'], url: 'https://e.x/' }), 'A B · Daily #7 · x https://e.x/');
  assert.equal(D.shareLine({ title: 'Solo', label: '' }), 'Solo');
  assert.equal(D.emojiBar(0.6), '🟩🟩🟩⬜⬜'); assert.equal(D.emojiBar(2, 3), '🟩🟩🟩'); assert.equal(D.emojiBar('x', 2), '⬜⬜');
});

// ---------- persistence / migration ----------
test('state persists under cozyplay.daily.<slug> with schema v1 and reloads', () => {
  const { c, store, dl } = mk('2026-12-09T10:00:00Z');
  dl.play(); c.addDays(1); dl.dailyDone({ score: 5 });
  const raw = JSON.parse(store.getItem('cozyplay.daily.test-game'));
  assert.equal(raw.v, 1); assert.equal(raw.n, 2);
  const again = D.createDaily('test-game', { now: c.now, storage: store });
  assert.equal(again.view().n, 2); assert.equal(again.isDailyDone(), true);
  again.reset(); assert.equal(again.view().n, 0); assert.equal(again.state.mig, 'reset');
});

const NOW = '2026-12-09T10:00:00Z';
const today = D.dayIndex(T(NOW)), seed = 20261209;
const LEGACY_CASES = {
  'lanternfall': [{ streak: { n: 5, last: today - 1 }, daily: { seed, done: 1 } }, 5, true],
  'postcard-planet': [{ streak: { d: '2026-12-09', n: 4 }, myst: { seed } }, 4, true],
  'camo-critter': [{ streak: 3, sday: today, dbest: { [seed]: 1450 } }, 3, true],
  'shout-hop': [{ sk: 9, sd: today - 1, dd: { [seed]: 300 } }, 9, true],
  'wash-3d': [{ st: { d: '2026-12-08', n: 2 }, dBest: { [seed]: 41200 } }, 2, true],
  'snow-globe': [{ streak: { d: '2026-12-8', n: 6 } }, 6, false],
  'cat-cafe': [{ streak: 15, vday: 20261209, rushDay: seed }, 15, true],
};
for (const [slug, [legacy, n, daily]] of Object.entries(LEGACY_CASES)) {
  test(`migration from ${slug}'s own save`, () => {
    const store = new Mem({ ['cozyplay.' + slug]: JSON.stringify(legacy) });
    const before = store.getItem('cozyplay.' + slug);
    const dl = D.createDaily(slug, { now: () => T(NOW), storage: store });
    const v = dl.view();
    assert.equal(v.n, n); assert.equal(v.dailyDone, daily);
    assert.equal(dl.state.mig, 'legacy:' + slug);
    assert.equal(v.freezes, Math.min(2, Math.floor(n / 7)));
    assert.deepEqual(dl.pendingMilestones(), D.MILESTONES.filter((m) => n >= m));
    assert.equal(store.getItem('cozyplay.' + slug), before, 'legacy save untouched');
    assert.ok(store.getItem('cozyplay.daily.' + slug));
  });
}

test('migration: dead legacy streak -> 0 but best kept; future legacy day clamped; snow-globe local-date tolerance', () => {
  const dead = D.createDaily('shout-hop', { now: () => T(NOW), storage: new Mem({ 'cozyplay.shout-hop': JSON.stringify({ sk: 12, sd: today - 5 }) }) });
  assert.equal(dead.view().n, 0); assert.equal(dead.state.best, 12); assert.equal(dead.view().freezes, 0);
  assert.equal(dead.play().n, 1);
  const fut = D.createDaily('lanternfall', { now: () => T(NOW), storage: new Mem({ 'cozyplay.lanternfall': JSON.stringify({ streak: { n: 4, last: today + 40 } }) }) });
  assert.equal(fut.view().n, 4); assert.equal(fut.state.last, today); assert.equal(fut.play().counted, false);
  // snow globe stored a LOCAL date two UTC days ago (e.g. player east of UTC just after local midnight)
  const sg = D.createDaily('snow-globe', { now: () => T(NOW), storage: new Mem({ 'cozyplay.snow-globe': JSON.stringify({ streak: { d: '2026-12-7', n: 3 } }) }) });
  assert.equal(sg.view().n, 3);
});

test('migration: snow-globe save already converted by the game (S.v = 2, streak.d = UTC day number)', () => {
  const mk2 = (o) => D.createDaily('snow-globe', { now: () => T(NOW), storage: new Mem({ 'cozyplay.snow-globe': JSON.stringify(o) }) });
  const alive = mk2({ v: 2, streak: { d: today - 1, n: 8 } });
  assert.equal(alive.view().n, 8); assert.equal(alive.view().freezes, 1); assert.equal(alive.state.mig, 'legacy:snow-globe');
  assert.equal(alive.play().n, 9);
  assert.equal(mk2({ v: 2, streak: { d: today, n: 2 } }).play().counted, false, 'already counted today');
  assert.equal(mk2({ v: 2, streak: { d: today - 2, n: 3 } }).view().n, 3, 'same one-day tolerance as the local-date key');
  assert.equal(mk2({ v: 2, streak: { d: today - 3, n: 3 } }).view().n, 0, 'dead');
  assert.equal(mk2({ v: 2, streak: { d: -1, n: 0 } }).view().n, 0, 'fresh v2 save (d = -1)');
});

test('migration runs once: later legacy changes are ignored; missing/garbage legacy -> fresh', () => {
  const store = new Mem({ 'cozyplay.wash-3d': JSON.stringify({ st: { d: '2026-12-09', n: 3 } }) });
  D.createDaily('wash-3d', { now: () => T(NOW), storage: store });
  store.setItem('cozyplay.wash-3d', JSON.stringify({ st: { d: '2026-12-09', n: 99 } }));
  assert.equal(D.createDaily('wash-3d', { now: () => T(NOW), storage: store }).view().n, 3);
  for (const bad of [null, 'not json', '[]', '{"st":{"d":"x","n":"lots"}}', '{"st":null}']) {
    const s = new Mem(bad === null ? {} : { 'cozyplay.wash-3d': bad });
    const dl = D.createDaily('wash-3d', { now: () => T(NOW), storage: s });
    assert.equal(dl.view().n, 0, String(bad));
  }
  assert.equal(D.createDaily('unknown-game', { now: () => T(NOW), storage: new Mem({ 'cozyplay.unknown-game': '{"streak":5}' }) }).state.mig, 'new');
});

test('schema: corrupt kit save falls back to legacy; v0 shape upgrades; newer schema keeps unknown fields; values sanitised', () => {
  const s1 = new Mem({ 'cozyplay.daily.wash-3d': '{oops', 'cozyplay.wash-3d': JSON.stringify({ st: { d: '2026-12-09', n: 2 } }) });
  assert.equal(D.createDaily('wash-3d', { now: () => T(NOW), storage: s1 }).view().n, 2);
  const v0 = D.migrate({ n: 3, last: today });
  assert.equal(v0.v, 1); assert.equal(v0.n, 3);
  const v2 = D.migrate({ v: 2, n: 4, last: today, freezes: 9, futureThing: { a: 1 }, ms: { 3: today, 99: 1 }, used: [1, 'x'] });
  assert.equal(v2.v, 2); assert.deepEqual(v2.futureThing, { a: 1 }); assert.equal(v2.freezes, 2);
  assert.deepEqual(Object.keys(v2.ms), ['3']); assert.deepEqual(v2.used, [1, 0]);
  const g = D.migrate({ v: 1, n: -4, best: 'x', last: 'never', daily: { d: 'x' } });
  assert.equal(g.n, 0); assert.equal(g.best, 0); assert.equal(g.last, null); assert.equal(g.daily, null);
  assert.equal(D.migrate('str'), null); assert.equal(D.migrate([1]), null); assert.equal(D.migrate({ v: 0 }), null); assert.equal(D.migrate({ foo: 1 }), null);
  // round trip through the store with a newer schema keeps the unknown field
  const s2 = new Mem({ 'cozyplay.daily.g': JSON.stringify({ v: 2, n: 1, last: today - 1, extra: 'keep' }) });
  const dl = D.createDaily('g', { now: () => T(NOW), storage: s2 }); dl.play();
  const back = JSON.parse(s2.getItem('cozyplay.daily.g'));
  assert.equal(back.extra, 'keep'); assert.equal(back.v, 2); assert.equal(back.n, 2);
});

test('storage unavailable (iframe / privacy mode): works in memory, never throws', () => {
  const boom = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('QuotaExceeded'); } };
  const dl = D.createDaily('wash-3d', { now: () => T(NOW), storage: boom });
  assert.equal(dl.play().n, 1); assert.equal(dl.view().n, 1);
  const none = D.createDaily('wash-3d', { now: () => T(NOW), storage: null });
  assert.equal(none.play().n, 1);
});

test('no network code in daily.js', () => {
  const src = readFileSync(fileURLToPath(new URL('../../src/games/_shared/daily.js', import.meta.url)), 'utf8').replace(/\/\/.*$/gm, '');
  for (const w of ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'EventSource', 'import(']) assert.ok(!src.includes(w), w);
});
