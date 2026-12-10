// Headless physics checks for One Yank Dinner (run: node tests/sim.mjs [seedsPerTier])
// 1) Solvability: for each difficulty tier and many seeds, try 24 directions at max speed and record
//    whether at least one direction gives a Clean table.
// 2) Stability: thousands of random yanks (random direction, speed 0.2..6 m/s, plus mid-yank direction changes)
//    record NaNs, max residual overlap, deep penetrations, contact energy gain, max item speed, step budget overruns.
import { makeTable, World, simulateYank, scoreTable, VCAP, Run, TW, TD } from '../physics.js';

const N = +(process.argv[2] || 40);
const out = { solvable: {}, stability: null, determinism: null, bot: null };

for (let t = 0; t <= 10; t++) {
  let solvable = 0, bestBroken = [], items = 0;
  for (let s = 0; s < N; s++) {
    const T = makeTable(t, 1000 + s);
    items += T.items.length;
    let best = 99;
    for (let k = 0; k < 24; k++) {
      const w = new World(T); simulateYank(w, k / 24 * Math.PI * 2, VCAP);
      best = Math.min(best, scoreTable(w, 1).broken);
    }
    if (best === 0) solvable++;
    bestBroken.push(best);
  }
  out.solvable[t] = { seeds: N, cleanPossible: solvable, avgItems: +(items / N).toFixed(1), worstBestBroken: Math.max(...bestBroken) };
}

// stability
const agg = { yanks: 0, steps: 0, nan: 0, maxPen: 0, deep: 0, eGain: 0, maxSpeed: 0, timeouts: 0, falls: 0, topples: 0, outOfBoundsAtRest: 0, overlapAtRest: 0 };
const R = (() => { let a = 12345; return () => { a = (a * 1103515245 + 12345) >>> 0; return a / 4294967296; }; })();
for (let i = 0; i < +(process.argv[3] || 4000); i++) {
  const T = makeTable(Math.floor(R() * 12), Math.floor(R() * 1e6));
  const w = new World(T);
  const speed = 0.2 + R() * (VCAP + 1 - 0.2); // includes requests above the cap
  const dir = R() * Math.PI * 2;
  let steps;
  if (R() < 0.3) { // slow drag first (carries dishes), then a flick in another direction
    const d2 = R() * Math.PI * 2, v2 = 0.3 + R() * 0.8;
    w.cvx = Math.sin(d2) * v2; w.cvy = -Math.cos(d2) * v2;
    for (let k = 0; k < 60; k++) w.step();
  }
  steps = simulateYank(w, dir, speed);
  const st = w.stats; agg.yanks++; agg.steps += st.steps; agg.nan += st.nan; agg.deep += st.deep;
  agg.maxPen = Math.max(agg.maxPen, st.maxPen); agg.eGain = Math.max(agg.eGain, st.eGain); agg.maxSpeed = Math.max(agg.maxSpeed, st.maxSpeed);
  if (steps >= 240 * 15) agg.timeouts++;
  for (const b of w.bodies) {
    if (b.state === 'fall') agg.falls++; if (b.state === 'down') agg.topples++;
    if (b.state !== 'fall' && (Math.abs(b.x) > TW / 2 || Math.abs(b.y) > TD / 2)) agg.outOfBoundsAtRest++;
  }
  const on = w.bodies.filter((b) => b.state !== 'fall');
  for (let a = 0; a < on.length; a++) for (let b = a + 1; b < on.length; b++) if (on[a].r + on[b].r - Math.hypot(on[a].x - on[b].x, on[a].y - on[b].y) > 0.001) agg.overlapAtRest++;
}
out.stability = agg;

// determinism: same table + yank twice -> identical positions
{
  const T = makeTable(6, 777), a = new World(T), b = new World(T);
  simulateYank(a, 0.7, 5.5); simulateYank(b, 0.7, 5.5);
  out.determinism = a.bodies.every((x, i) => x.x === b.bodies[i].x && x.y === b.bodies[i].y && x.state === b.bodies[i].state);
}

// bot runs: a "smart" bot picks the best of 24 directions at a random human-ish speed (4.5..6 m/s)
{
  const scores = [], tables = [];
  for (let r = 0; r < 60; r++) {
    const run = new Run('shift', 5000 + r);
    while (!run.over && run.ti < 40) {
      let bestD = 0, bestB = 99;
      for (let k = 0; k < 24; k++) { const w = new World(run.table); simulateYank(w, k / 24 * Math.PI * 2, VCAP); const s = scoreTable(w, 1); if (s.broken < bestB) { bestB = s.broken; bestD = k / 24 * Math.PI * 2; } }
      simulateYank(run.world, bestD + (R() - 0.5) * 0.2, VCAP * (0.85 + R() * 0.15));
      run.finish(); if (!run.over) run.newTable();
    }
    scores.push(run.score); tables.push(run.ti);
  }
  scores.sort((a, b) => a - b); tables.sort((a, b) => a - b);
  const q = (a, p) => a[Math.floor(p * (a.length - 1))];
  out.bot = { runs: scores.length, score: { p10: q(scores, 0.1), median: q(scores, 0.5), p90: q(scores, 0.9), max: scores.at(-1) }, tables: { p10: q(tables, 0.1), median: q(tables, 0.5), p90: q(tables, 0.9) } };
}
console.log(JSON.stringify(out, null, 1));
