// Weekly Pilgrimage (v2.1) pure-logic checks: determinism + replay, 16 stops, finish/score distribution vs the Daily
// Road over 60 weeks/days, and no duplicate fork routes. node tests/v2.1/snail_pilgrim_sim.mjs
import * as L from '../../src/games/snail-knight/logic.js';
const pol = { auto_no_taps: (st, s) => [L.autoPick(st, s), false], auto_all_perfect: (st, s) => [L.autoPick(st, s), true] };
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } };
function ride(st, f) { const log = []; let n = 0, dup = 0;
  while (!st.over && n++ < 200) { const s = L.stop(st); if (!s) break;
    if (s.t === 'fork') { const k = s.routes.map((r) => r.b + ':' + r.d + ':' + r.loot); if (new Set(k).size < k.length) dup++; }
    st.dist = s.d; const [c, p] = f(st, s); log.push([c, p ? 1 : 0]); L.resolve(st, c, p); }
  return { log, dup }; }
const med = (v) => { v = [...v].sort((a, b) => a - b); return v[v.length >> 1]; };
for (const [name, f] of Object.entries(pol)) {
  const P = [], D = []; let pf = 0, df = 0, dups = 0;
  for (let w = 2960; w < 3020; w++) {
    const st = L.newPilgrim(w), r = ride(st, f); dups += r.dup;
    const re = L.replayPilgrim(w, r.log);
    ok(re.score === st.score && re.finished === st.finished, 'replay ' + w);
    ok(st.stops.every((s) => s.n <= L.PIL_LEN), 'stop numbers ' + w);
    P.push(Math.round(st.score)); if (st.finished) pf++;
    const sd = L.newDaily(20261100 + (w - 2960)), rd = ride(sd, f); D.push(Math.round(sd.score)); if (sd.finished) df++;
  }
  ok(dups === 0, 'duplicate fork routes ' + dups);
  console.log(`${name}: pilgrimage finish ${pf}/60, median treasure ${med(P)} | daily finish ${df}/60, median ${med(D)}`);
}
const a = L.newPilgrim(2971), b = L.newPilgrim(2971), c = L.newPilgrim(2972);
ok(JSON.stringify(a.stops) === JSON.stringify(b.stops), 'same week same road');
ok(JSON.stringify(a.stops) !== JSON.stringify(c.stops), 'next week different road');
console.log(fail ? `${fail} FAILED` : 'all pilgrimage checks passed'); process.exit(fail ? 1 : 0);
