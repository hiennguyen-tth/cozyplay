// Unit tests: _shared/metrics.js (client), functions/api/ev.js (server, with a fake D1), _shared/cloudsave.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as M from '../../src/games/_shared/metrics.js';
import * as EV from '../../functions/api/ev.js';
import { createCloudSave } from '../../src/games/_shared/cloudsave.js';

const DAY = 864e5;
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m }; };
const ON = { enabled: true, portal: false, dnt: false, gpc: false, protocol: 'https:', search: '' };

test('metrics: off by default and blocked in portal builds / DNT / GPC / http / ?nometrics', () => {
  assert.equal(M.METRICS_ENABLED, false);
  const sent = [];
  const def = M.createMetrics('wash-3d', { send: (b) => sent.push(b), storage: mem() }); // real env -> disabled
  assert.equal(def.blocked, 'disabled'); assert.equal(def.start(), false); assert.equal(def.ev('result_seen'), false);
  assert.equal(sent.length, 0);
  assert.equal(M.blockedReason({ ...ON, portal: true }), 'portal-build');
  assert.equal(M.blockedReason({ ...ON, dnt: true }), 'do-not-track');
  assert.equal(M.blockedReason({ ...ON, gpc: true }), 'do-not-track');
  assert.equal(M.blockedReason({ ...ON, protocol: 'http:' }), 'not-https');
  assert.equal(M.blockedReason({ ...ON, search: '?a=1&nometrics' }), 'opt-out-param');
  assert.equal(M.blockedReason(ON), null);
});

test('metrics: payload has only game/event/bucket/weight; once per session; return buckets; per-day sampling', () => {
  const store = mem(); let t = Date.parse('2026-12-09T10:00:00Z'); const sent = [];
  const mk = (r = 0) => M.createMetrics('wash-3d', { env: ON, storage: store, now: () => t, random: () => r, send: (b) => sent.push(b) });
  let m = mk();
  assert.equal(m.start(), true); assert.equal(m.start(), false);
  assert.ok(m.ev('first_action')); assert.equal(m.ev('first_action'), false);
  assert.ok(m.ev('result_seen')); assert.ok(m.ev('daily_done'));
  assert.equal(m.ev('bogus'), false); assert.equal(m.ev('return'), false);
  assert.deepEqual(sent, ['g=wash-3d&e=session_start&b=new&w=4', 'g=wash-3d&e=first_action&b=-&w=4', 'g=wash-3d&e=result_seen&b=-&w=4', 'g=wash-3d&e=daily_done&b=-&w=4']);
  // same day, new page load: daily_done not repeated, no return event
  sent.length = 0; m = mk(); m.start(); m.ev('daily_done');
  assert.deepEqual(sent, ['g=wash-3d&e=session_start&b=returning&w=4']);
  // next day -> return d1; 7 days after first -> d7
  sent.length = 0; t += DAY; mk().start();
  assert.deepEqual(sent, ['g=wash-3d&e=session_start&b=returning&w=4', 'g=wash-3d&e=return&b=d1&w=4']);
  sent.length = 0; t += 6 * DAY; mk().start();
  assert.ok(sent.includes('g=wash-3d&e=return&b=d7&w=4'));
  // a device-day that is not sampled sends nothing all day, even on later page loads
  sent.length = 0; t += DAY; mk(0.9).start(); mk(0.0).ev('result_seen');
  assert.deepEqual(sent, []);
  // nothing identifying in what is sent or stored
  const stored = store.getItem('cozyplay.metrics');
  for (const s of [stored, ...sent]) assert.ok(!/id|name|ip|ua/i.test(s.replace(/"(first|seen|s|in|day|dd)"/g, '')), s);
  assert.deepEqual(['d1', 'd2_6', 'd7', 'd8_29', 'd30p', null, null].map((x, i) => x), [1, 3, 7, 20, 45, 0, -2].map(M.returnBucket));
});

test('metrics client and server agree on the event list', () => {
  assert.deepEqual(M.EVENTS, EV.EVENTS);
});

// ---------- server ----------
function fakeD1() {
  const rows = new Map(); const log = [];
  return {
    rows, log,
    prepare(sql) {
      return {
        sql, args: [],
        bind(...a) { this.args = a; return this; },
        async run() {
          log.push(this.sql.trim().split(/\s+/).slice(0, 3).join(' '));
          if (/^INSERT INTO ev_daily/.test(this.sql.trim())) {
            const [day, g, e, b, w] = this.args; const k = [day, g, e, b].join('|');
            const r = rows.get(k) || { n: 0, w: 0 }; r.n += 1; r.w += w; rows.set(k, r);
          }
          return { success: true };
        },
      };
    },
  };
}
const req = (body, headers = {}) => new Request('https://x.test/api/ev', { method: 'POST', body, headers: { 'content-type': 'text/plain', 'cf-connecting-ip': '203.0.113.9', cookie: 'a=b', ...headers } });

test('ev.js: off unless METRICS=on; counts valid events; drops invalid; always 204 with no body', async () => {
  const db = fakeD1();
  let r = await EV.onRequestPost({ request: req('g=wash-3d&e=session_start&b=new&w=4'), env: { DB: db } });
  assert.equal(r.status, 204); assert.equal(db.rows.size, 0);
  const env = { DB: db, METRICS: 'on' };
  for (let i = 0; i < 3; i++) r = await EV.onRequestPost({ request: req('g=wash-3d&e=session_start&b=new&w=4'), env });
  await EV.onRequestPost({ request: req('g=wash-3d&e=return&b=d1&w=4'), env });
  assert.equal(r.status, 204); assert.equal(await r.text(), '');
  const day = new Date().toISOString().slice(0, 10);
  assert.deepEqual(db.rows.get(`${day}|wash-3d|session_start|new`), { n: 3, w: 12 });
  assert.deepEqual(db.rows.get(`${day}|wash-3d|return|d1`), { n: 1, w: 4 });
  const before = db.rows.size;
  for (const bad of ['g=evil&e=session_start&b=new', 'g=wash-3d&e=steal&b=-', 'g=wash-3d&e=return&b=d99', 'g=wash-3d&e=session_start&b=new&w=0',
    'g=wash-3d&e=session_start&b=new&w=1000', 'g=wash-3d&e=constructor&b=-', 'x'.repeat(500), '', 'g=wash-3d&e=first_action&b=-&w=2.5']) {
    r = await EV.onRequestPost({ request: req(bad), env }); assert.equal(r.status, 204, bad);
  }
  assert.equal(db.rows.size, before);
  assert.equal((await EV.onRequestGet()).status, 405);
  // a failing DB never breaks the response
  const broken = { prepare() { return { bind() { return this; }, async run() { throw new Error('D1 down'); } }; } };
  assert.equal((await EV.onRequestPost({ request: req('g=wash-3d&e=first_action&b=-'), env: { DB: broken, METRICS: 'on' } })).status, 204);
});

test('ev.js source never touches IP, headers or cookies', () => {
  const src = readFileSync(fileURLToPath(new URL('../../functions/api/ev.js', import.meta.url)), 'utf8').replace(/\/\/.*$/gm, '');
  for (const w of ['headers.get', 'cf-connecting-ip', 'x-forwarded-for', 'request.cf', 'cookie', 'user-agent', 'console.']) assert.ok(!src.toLowerCase().includes(w), w);
});

// ---------- cloud save ----------
class FakeStorage {
  constructor() { this.m = new Map(); }
  get length() { return this.m.size; }
  key(i) { return [...this.m.keys()][i] ?? null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}
function fakeSdk(initial = {}) { const m = new Map(Object.entries(initial)); return { m, data: { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) } }; }
const timers = () => { const q = []; return { q, setTimer: (f) => { q.push(f); return q.length; }, clearTimer: () => {}, run: () => { while (q.length) q.shift()(); } }; };

test('cloudsave: newer cloud value restored before the game reads; local edits mirrored (debounced); other keys ignored', async () => {
  const st = new FakeStorage(); let t = 1000; const tm = timers();
  st.setItem('cozyplay.wash-3d', '{"coins":5}'); st.setItem('cozyplay.__cs', JSON.stringify({ 'cozyplay.wash-3d': 500 }));
  const sdk = fakeSdk({ 'cozyplay.wash-3d': '{"coins":99}', 'cozyplay.__cs': JSON.stringify({ 'cozyplay.wash-3d': 900, 'other.key': 999 }), 'other.key': 'x' });
  const cs = createCloudSave({ sdk, storage: st, now: () => t, setTimer: tm.setTimer, clearTimer: tm.clearTimer });
  const r = await cs.init();
  assert.deepEqual(r, { on: true, restored: ['cozyplay.wash-3d'] });
  assert.equal(st.getItem('cozyplay.wash-3d'), '{"coins":99}'); assert.equal(st.getItem('other.key'), null);
  t = 2000; st.setItem('cozyplay.wash-3d', '{"coins":120}'); st.setItem('cozyplay.daily.wash-3d', '{"v":1}'); st.setItem('unrelated', 'z');
  assert.equal(sdk.m.get('cozyplay.wash-3d'), '{"coins":99}', 'debounced, not yet pushed');
  tm.run();
  assert.equal(sdk.m.get('cozyplay.wash-3d'), '{"coins":120}'); assert.equal(sdk.m.get('cozyplay.daily.wash-3d'), '{"v":1}');
  assert.equal(sdk.m.has('unrelated'), false); assert.equal(JSON.parse(sdk.m.get('cozyplay.__cs'))['cozyplay.wash-3d'], 2000);
  st.removeItem('cozyplay.daily.wash-3d'); tm.run(); assert.equal(sdk.m.has('cozyplay.daily.wash-3d'), false);
  cs.unhook();
});

test('cloudsave: older cloud value never overwrites local; SDK errors keep local; no SDK -> off', async () => {
  const st = new FakeStorage(); const tm = timers();
  st.setItem('cozyplay.g', 'local'); st.setItem('cozyplay.__cs', JSON.stringify({ 'cozyplay.g': 900 }));
  const sdk = fakeSdk({ 'cozyplay.g': 'cloud-old', 'cozyplay.__cs': JSON.stringify({ 'cozyplay.g': 100 }) });
  const cs = createCloudSave({ sdk, storage: st, setTimer: tm.setTimer, clearTimer: tm.clearTimer });
  assert.deepEqual((await cs.init()).restored, []); assert.equal(st.getItem('cozyplay.g'), 'local');
  sdk.data.setItem = () => { throw new Error('dataModuleDisabled'); };
  st.setItem('cozyplay.g', 'local2'); assert.doesNotThrow(() => tm.run()); assert.equal(st.getItem('cozyplay.g'), 'local2');
  cs.unhook();
  assert.deepEqual(await createCloudSave({ sdk: {}, storage: new FakeStorage() }).init(), { on: false, restored: [] });
});
