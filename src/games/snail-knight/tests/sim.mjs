// Pacing simulation for Snail Knight. Uses the game's own rules (logic.js), so the numbers are what the game does
// when choices are made by the auto policy (the same one used for idle/offline play).
//   node src/games/snail-knight/tests/sim.mjs [--json out.json]
// Model of "active play": auto choices + perfect timing on a share of taps, 20 s naps, the player spends coins at
// camp on the cheapest upgrade whenever affordable. "Event time" is EV_T seconds per stop (offline accounting); a
// real player spends longer on cards, so active real-time numbers are an upper bound on progress per minute.
import * as L from '../logic.js';
import { writeFileSync } from 'node:fs';

const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const r1 = (v) => Math.round(v * 10) / 10;
function spend(st) {
  for (;;) {
    let best = null;
    for (const u of L.UPS) { const l = st.up[u.id] || 0; if (l >= u.max) continue; const c = L.upCost(u, l); if (!best || c < best.c) best = { id: u.id, c }; }
    if (!best || st.coins < best.c) return;
    L.buyUp(st, best.id);
  }
}
function firstMinute(st) { // scripted opening, same as the live game: charge the frog, equip the lance, pick a fork
  L.travel(st, 999); let o = L.resolve(st, 'charge', true); if (o.item) L.equip(st, o.item);
  L.travel(st, 999); L.resolve(st, 1);
}
function snapshot(st, label, t, sum) {
  const S = L.stats(st), g = st.gear;
  const atl = Object.keys(st.atlas.b).length + Object.keys(st.atlas.f).length + Object.keys(st.atlas.m).length;
  return { label, t_min: r1(t / 60), dist_m: Math.round(st.dist), zone: L.zone(st), lv: st.lv, coins_bank: st.coins,
    atk: S.atk, def: S.def, hp: S.hp, gear_rarity: L.SLOTS.map((s) => (g[s] ? L.RAR[g[s].r][0][0] : '-')).join(''),
    ups: L.UPS.map((u) => st.up[u.id] || 0).join('/'), wins: st.stat.wins, losses: st.stat.loss, faints: st.stat.faint,
    win_rate: r1((100 * st.stat.wins) / Math.max(1, st.stat.wins + st.stat.loss)), inns: st.stat.inns, legs: st.legs, atlas: `${atl}/42` };
}
const OUT = {};

// 1) active play timeline (5 seeds, median reported per checkpoint)
const CK = [1, 5, 15, 30, 60, 120, 240, 480, 1440].map((m) => m * 60);
const runs = [];
for (let seed = 1; seed <= 5; seed++) {
  const st = L.newGame(seed * 7777);
  firstMinute(st);
  let t = 60; const rows = [snapshot(st, 'start', 60)];
  let evs = 0;
  for (const c of CK.slice(1)) { const s = L.simulate(st, c - t, { perfectRate: 0.5, nap: L.NAP_T, spend }); evs += s.events; t = c; rows.push({ ...snapshot(st, '', t), events: evs }); }
  runs.push(rows);
}
OUT.active = CK.slice(1).map((c, k) => {
  const col = runs.map((r) => r[k + 1]);
  const med = (f) => pct(col.map((x) => x[f]), 0.5);
  return { t_min: c / 60, dist_m: med('dist_m'), zone: med('zone'), lv: med('lv'), atk: med('atk'), def: med('def'), hp: med('hp'), win_rate: med('win_rate'), faints: med('faints'), inns: med('inns'), events: med('events'), atlas: col[0].atlas, gear_seed1: col[0].gear_rarity, ups_seed1: col[0].ups };
});

// 2) live pacing per stop (seconds of riding between stops) and per inn, from the first hour of seed 1
{
  const st = L.newGame(4242); firstMinute(st);
  const gaps = [], innT = []; let t = 0, lastInn = 0;
  for (let k = 0; k < 400 && t < 3600; k++) {
    const s = L.stop(st); const sp = L.stats(st).speed * (st.buff.bard > 0 ? 1.3 : 1);
    const ride = (s.d - st.dist) / sp; gaps.push(ride); t += ride + L.EV_T; L.travel(st, ride + 1e-6);
    const o = L.resolve(st, L.autoPick(st, s), false);
    if (o.item) { if (L.better(st, o.item)) L.equip(st, o.item); else L.sell(st, o.item); }
    if (s.t === 'inn') { innT.push(t - lastInn); lastInn = t; }
    spend(st);
  }
  OUT.live = { ride_s_between_stops: { p10: r1(pct(gaps, 0.1)), median: r1(pct(gaps, 0.5)), p90: r1(pct(gaps, 0.9)) },
    stops_per_min_incl_5s_event: r1(60 / (pct(gaps, 0.5) + L.EV_T)), min_between_inns: innT.map((x) => r1(x / 60)).slice(0, 6) };
}

// 3) first-minute script timing (base speed, plus assumed player decision time)
{
  const st = L.newGame(99); const sp = L.stats(st).speed;
  const enc = 9 / sp, DEC = 2.5, RING = 1.25, RES = 0.42 + 0.7;
  const equip = enc + DEC + RING + RES + DEC;
  const fork = equip + 0.7 + (34 - 9) / sp;
  OUT.first_minute_model = { encounter_s: r1(enc), equip_s: r1(equip), fork_s: r1(fork), note: 'decision time assumed 2.5 s per card; measured with real input in tests/slice.py' };
}

// 4) offline returns from a 15-minute save
OUT.offline = [];
for (const camp of [0, 2, 4]) {
  for (const h of [0.5, 1, 4, 8, 12]) {
    const st = L.newGame(31337); firstMinute(st); L.simulate(st, 14 * 60, { perfectRate: 0.5, nap: L.NAP_T, spend });
    st.up.camp = camp;
    const d0 = st.dist, c0 = st.coins, lv0 = st.lv;
    const s = L.offline(st, h * 3600);
    OUT.offline.push({ camp, away_h: h, credited_h: r1(s.capped / 3600), pace: s.eff, dist_m: Math.round(st.dist - d0), coins: s.coins, lv_gain: st.lv - lv0, wins: s.wins, losses: s.loss, faints: s.faint, new_gear: s.items.length });
  }
}

// 4b) standing orders (fork preference) over 4 h of active play, 5 seeds
OUT.orders = {};
for (const pref of ['balanced', 'safe', 'treasure', 'explore']) {
  let f = 0, w = 0, l = 0, coins = 0, atl = 0;
  for (let seed = 1; seed <= 5; seed++) {
    const st = L.newGame(seed * 31); st.pref = pref; firstMinute(st);
    const s = L.simulate(st, 4 * 3600, { perfectRate: 0.5, nap: L.NAP_T }); // no spending, so coins are comparable
    f += st.stat.faint; w += st.stat.wins; l += st.stat.loss; coins += s.coins; atl += Object.keys(st.atlas.b).length + Object.keys(st.atlas.f).length + Object.keys(st.atlas.m).length;
  }
  OUT.orders[pref] = { win_rate: Math.round((100 * w) / (w + l)), faints_per_4h: f / 5, coins_4h: Math.round(coins / 5), atlas_after_4h: r1(atl / 5) + '/42' };
}

// 5) Daily Road: 60 seeds x 4 policies
const policies = {
  auto_no_taps: (st, s) => [L.autoPick(st, s), false],
  auto_all_perfect: (st, s) => [L.autoPick(st, s), true],
  random: (st, s, R) => [s.t === 'fork' ? Math.floor(R() * s.routes.length) : s.t === 'foe' ? ['charge', 'shell', 'bribe'][Math.floor(R() * 3)] : s.t === 'shrine' ? 'pray' : s.t === 'bard' ? 'listen' : 'open', R() < 0.3],
  greedy_perilous: (st, s) => [s.t === 'fork' ? s.routes.reduce((b, r, i) => (r.d > s.routes[b].d ? i : b), 0) : L.autoPick(st, s), true],
};
OUT.daily = {};
for (const [name, pol] of Object.entries(policies)) {
  const sc = [], fin = [];
  for (let seed = 20261201; seed < 20261261; seed++) {
    let rs = seed; const R = () => ((rs = (rs * 1103515245 + 12345) >>> 0) / 4294967296);
    const st = L.newDaily(seed); const log = [];
    for (let k = 0; k < 40 && !st.over; k++) { const s = L.stop(st); L.travel(st, 999); const [c, p] = pol(st, s, R); log.push([c, p ? 1 : 0]); L.resolve(st, c, p); }
    const re = L.replayDaily(seed, log);
    if (re.score !== st.score) throw new Error('daily replay mismatch ' + seed);
    sc.push(Math.round(st.score)); fin.push(st.finished ? 1 : 0);
  }
  OUT.daily[name] = { p10: pct(sc, 0.1), median: pct(sc, 0.5), p90: pct(sc, 0.9), max: Math.max(...sc), finish_rate: r1((100 * fin.reduce((a, b) => a + b)) / fin.length) + '%' };
}
OUT.daily.replay_check = 'every run replayed from its choice log gave the identical score';

console.log(JSON.stringify(OUT, null, 1));
const j = process.argv.indexOf('--json');
if (j > 0) writeFileSync(process.argv[j + 1], JSON.stringify(OUT, null, 1));
