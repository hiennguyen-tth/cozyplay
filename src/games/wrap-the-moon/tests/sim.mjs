// Pacing simulation for Gift-Wrap the Moon. Uses the real economy module (../econ.js).
//   node src/games/wrap-the-moon/tests/sim.mjs
// A simulated player taps at a fixed rate, catches some shooting stars and buys whatever pays back fastest
// (or, for the naive profile, always the cheapest affordable item). Shooting stars start at 30 s like the game.
// No rewarded ads are watched (the game must be fine without them) and no offline time is counted.
import * as E from '../econ.js';

function run({ tps, starCatch, moons = 0, seed = 7, ads = false, cheap = false }) {
  let rnd = seed; const rand = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
  const S = E.newState(); S.moons = moons;
  const dt = 0.1; let tapAcc = 0, nextStar = 30, firstBuy = null, buys = 0;
  const ms = {}; const log = []; const seen = new Set(); const events = [];
  while (!E.done(S) && S.t < 4 * 3600) {
    E.tick(S, dt).forEach((i) => (ms[i] = S.t));
    tapAcc += tps * dt;
    while (tapAcc >= 1) { tapAcc--; E.tap(S).forEach((i) => (ms[i] = S.t)); }
    if (S.t >= nextStar) {
      nextStar = S.t + E.STAR.min + rand() * (E.STAR.max - E.STAR.min);
      if (rand() < starCatch) E.earn(S, Math.max(E.STAR.secs * E.rps(S), E.STAR.tapMul * E.tapVal(S))).forEach((i) => (ms[i] = S.t));
    }
    if (ads && S.boostLeft <= 0 && S.t % 600 < dt) S.boostLeft = E.AD_BOOST.secs;
    // "new things": milestones and first appearance of each Workshop row
    if (Math.round(S.t * 10) % 10 === 0) for (const it of E.shop(S)) { const k = it.k + it.i; if (it.show && !seen.has(k)) { seen.add(k); events.push([S.t, 'new row: ' + it.n]); } }
    // buy loop
    for (;;) {
      const r = E.rps(S), inc = r + tps * E.tapVal(S), m = E.mult(S);
      let best = null, bv = Infinity;
      for (const it of E.shop(S)) {
        if (!it.show) continue;
        let d = 0;
        if (it.k === 'gen') d = E.GENS[it.i].r * 2 ** S.gu[it.i] * m;
        else if (it.k === 'gup') d = E.genRate(S, it.i) * m;
        else if (it.k === 'tap') d = tps * 2 ** S.tu * m;
        else if (it.k === 'fin') d = tps * (E.FINGERS[S.fu].p - E.fingerP(S)) * r;
        if (d <= 0) continue;
        const v = cheap ? it.cost : it.cost / d + Math.max(0, it.cost - S.sp) / Math.max(inc, 1e-9);
        if (v < bv) { bv = v; best = it; }
      }
      if (!best || !best.can) break;
      E.buy(S, best); buys++;
      if (firstBuy === null) firstBuy = S.t;
      if (log.length < 12) log.push(`${S.t.toFixed(1)}s ${best.n}`);
    }
  }
  E.MILESTONES.forEach((m, i) => ms[i] != null && events.push([ms[i], 'milestone: ' + m.n]));
  events.sort((a, b) => a[0] - b[0]);
  return { events, firstBuy, ms, end: E.done(S) ? S.t : null, buys, rps: E.rps(S), g: S.g.slice(), gu: S.gu.slice(), tu: S.tu, fu: S.fu, log };
}

const mmss = (s) => (s == null ? '—' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`);
const profiles = [
  ['active (5 taps/s, catches 80% of stars)', { tps: 5, starCatch: 0.8 }],
  ['casual (2 taps/s, catches 50% of stars)', { tps: 2, starCatch: 0.5 }],
  ['mostly idle (0.5 taps/s, catches 20% of stars)', { tps: 0.5, starCatch: 0.2 }],
  ['casual, 2nd Moon (prestige ×1.5)', { tps: 2, starCatch: 0.5, moons: 1 }],
  ['casual + one 2× ad every 10 min', { tps: 2, starCatch: 0.5, ads: true }],
  ['casual, naive buyer (always buys the cheapest thing)', { tps: 2, starCatch: 0.5, cheap: true }],
];
for (const [name, p] of profiles) {
  const r = run(p);
  console.log(`\n== ${name}`);
  console.log(`first upgrade: ${r.firstBuy?.toFixed(1)} s   ending: ${mmss(r.end)}   purchases: ${r.buys}   final rate: ${Math.round(r.rps).toLocaleString()} km²/s`);
  console.log('milestones: ' + E.MILESTONES.map((m, i) => `${E.msPct(i)} ${mmss(r.ms[i])}`).join(' | '));
  const ts = r.events.map((e) => e[0]).filter((x) => x >= 60);
  let gap = 0, at = 0; for (let k = 1; k < ts.length; k++) if (ts[k] - ts[k - 1] > gap) { gap = ts[k] - ts[k - 1]; at = ts[k - 1]; }
  console.log(`longest stretch with nothing new (after the first minute): ${mmss(gap)} starting at ${mmss(at)}; new things: ${r.events.length}`);
  console.log(`owned helpers ${r.g.join('/')}, helper ×2 ups ${r.gu.join('/')}, ribbon ${r.tu}, fingers ${r.fu}`);
  if (name.startsWith('active')) console.log('first buys: ' + r.log.join(', '));
}
if (process.argv[2] === 'events') for (const [name, p] of profiles) { const r = run(p); console.log('\n== ' + name); console.log(r.events.map(([t, s]) => mmss(t) + ' ' + s).join('\n')); }
