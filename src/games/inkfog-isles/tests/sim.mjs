// Node checks of the pure island rules: determinism, sane island stats across many seeds, scoring.
import { makeIsland, tally, N, HARBOR, cellsInRadius } from '../island.js';
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } };
const a = makeIsland(20261209), b = makeIsland(20261209), c = makeIsland(20261210);
ok(a.hash === b.hash && a.name === b.name && JSON.stringify(a.disc) === JSON.stringify(b.disc), 'same seed same island');
ok(a.hash !== c.hash, 'different seed different island');
let near = 0; const st = { coast: [], land: [], disc: [], casks: [] };
for (let s = 20260101; s < 20260101 + 120; s++) {
  const i = makeIsland(s);
  st.coast.push(i.cnt[2]); st.land.push(i.cnt[3]); st.disc.push(i.disc.length); st.casks.push(i.casks.length);
  ok(i.height(HARBOR.x, HARBOR.z) < -2, 'harbor in water ' + s);
  ok(i.height(HARBOR.x, HARBOR.z - 14) < -0.5, 'harbor lane clear ' + s);
  ok(i.disc.length >= 5, 'wonders ' + s + ' ' + i.disc.length);
  const d0 = Math.hypot(i.disc[0].x - HARBOR.x, i.disc[0].z - HARBOR.z); if (d0 < 52) near++;
}
const mm = (v) => `${Math.min(...v)}..${Math.max(...v)} avg ${(v.reduce((x, y) => x + y, 0) / v.length).toFixed(1)}`;
console.log('first wonder within 52 of harbour on', near, '/ 120 islands');
console.log('coast cells', mm(st.coast), '| land cells', mm(st.land), '| wonders', mm(st.disc), '| casks', mm(st.casks));
const rev = new Uint8Array(N * N); for (const k of cellsInRadius(0, 0, 999)) rev[k] = 1;
const t = tally(a, { revealed: rev, found: new Set(a.disc.map((d) => d.id)), casks: 7, oil: 30, returned: true });
const t2 = tally(a, { revealed: rev, found: new Set(), casks: 0, oil: 0, returned: false });
console.log(a.name, 'full map score', t.total, 'lost-at-sea score', t2.total, a.commissions.map((m) => m.text).join(' / '));
ok(t.coastPct === 100 && t2.total === Math.floor(t2.raw * 0.5), 'tally');
console.log(fail ? `${fail} FAILED` : 'all island checks passed'); process.exit(fail ? 1 : 0);
