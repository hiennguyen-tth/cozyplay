// Gift-Wrap the Moon: pure economy rules (no DOM). Shared by game.js and tests/sim.mjs.
// Units: km² of Moon wrapped. Sparkles (✨) are earned 1:1 with every km² and are what you spend.
export const GOAL = 37936000; // the Moon's surface area in km²
export const GROWTH = 1.15;
export const GENS = [
  { id: 'elf', n: 'Elf Helper', d: 'Tapes ribbon on by hand, slowly but proudly', c: 15, r: 0.18 },
  { id: 'deer', n: 'Reindeer Team', d: 'Gallops laps around the Moon with a ribbon in tow', c: 160, r: 1.35 },
  { id: 'cannon', n: 'Bow Cannon', d: 'Fires pre-tied bows at the craters', c: 2000, r: 9 },
  { id: 'sleigh', n: 'Sleigh Squadron', d: 'Twelve sleighs flying in ribbon formation', c: 26000, r: 72 },
  { id: 'spool', n: 'Orbital Spool', d: 'A spool the size of a city, unrolling in orbit', c: 340000, r: 500 },
  { id: 'comet', n: 'Comet Courier', d: 'Comets drag ribbon tails across the sky', c: 4.4e6, r: 3800 },
];
// tap: "Wider Ribbon" doubles each tap
export const TAPUPS = [
  { n: 'Wider Ribbon', c: 40 }, { n: 'Double-Sided Tape', c: 600 }, { n: 'Satin Ribbon', c: 9000 },
  { n: 'Velvet Ribbon', c: 140000 }, { n: 'Golden Ribbon', c: 2.2e6 }, { n: 'Starlight Ribbon', c: 3.5e7 },
];
// "Festive Fingers": every tap also wraps this share of your per-second rate
export const FINGERS = [
  { n: 'Festive Fingers', c: 3000, p: 0.03 }, { n: 'Nimble Mittens', c: 50000, p: 0.06 },
  { n: 'Jingle Gloves', c: 800000, p: 0.1 }, { n: 'Cosmic Mittens', c: 1.2e7, p: 0.15 },
];
// helper upgrades: ×2 for one helper type once you own enough of them
export const GENUP_AT = [10, 25, 50];
export const GENUP_COST = [5, 30, 200]; // × the helper's base cost
// b = speed bonus. Big milestones ×1.12, small "waypoints" ×1.03 (they mostly unlock a new ribbon colour)
export const MILESTONES = [
  { f: 0.00001, n: 'Tranquility Base', d: 'The first landing site, neatly wrapped' },
  { f: 0.0001, n: 'Crater Kepler', d: 'A 31 km crater with a bow on top' },
  { f: 0.00025, n: 'Crater Aristarchus', d: 'The brightest crater on the Moon, now even shinier', b: 1.03 },
  { f: 0.0005, n: 'Surveyor Crater', d: 'Where Apollo 12 parked next to a robot', b: 1.03 },
  { f: 0.001, n: 'Crater Copernicus', d: 'A 93 km crater, tied with a bow' },
  { f: 0.003, n: 'Crater Plato', d: 'A dark, flat crater floor, now striped', b: 1.03 },
  { f: 0.006, n: 'Sea of Moisture', d: 'Damp name, dry ribbon', b: 1.03 },
  { f: 0.01, n: 'Sea of Crises', d: 'One whole lunar sea under ribbon' },
  { f: 0.02, n: 'Sea of Nectar', d: 'Sweet name, sweeter wrapping', b: 1.03 },
  { f: 0.035, n: 'Sea of Clouds', d: 'Fluffy ribbon for a cloudy sea', b: 1.03 },
  { f: 0.05, n: 'Sea of Serenity', d: 'Serene, and very festive' },
  { f: 0.075, n: 'Apennine Mountains', d: 'A 600 km mountain range in a bow', b: 1.03 },
  { f: 0.1, n: 'Crater Tycho', d: 'Its bright rays are now stripes' },
  { f: 0.16, n: 'Sea of Rains', d: 'The second-biggest dark plain', b: 1.03 },
  { f: 0.25, n: 'Ocean of Storms', d: 'The biggest dark plain on the Moon' },
  { f: 0.36, n: 'Crater Clavius', d: 'One of the largest craters you can see from Earth', b: 1.03 },
  { f: 0.5, n: 'The Near Side', d: 'Half the Moon, ready to give' },
  { f: 0.75, n: 'The Far Side', d: 'Nobody on Earth can even see this bit' },
  { f: 0.9, n: 'Shackleton Crater', d: 'Even the shadowy south pole' },
  { f: 1, n: 'The Whole Moon', d: 'Every last square kilometre' },
];
export const MS_BONUS = 1.12; // default milestone bonus
export const msBonus = (i) => MILESTONES[i].b || MS_BONUS;
export function msMul(S) { let m = 1; for (let i = 0; i < S.ms; i++) m *= msBonus(i); return m; }
export const STAR = { min: 40, max: 80, life: 9, secs: 40, tapMul: 25 };
export const OFFLINE = { share: 0.5, cap: 7200 };
export const AD_BOOST = { mul: 2, secs: 180 };

export function newState() {
  return { sp: 0, W: 0, g: [0, 0, 0, 0, 0, 0], gu: [0, 0, 0, 0, 0, 0], tu: 0, fu: 0, ms: 0, moons: 0, boostLeft: 0, taps: 0, t: 0, best: 0 };
}
export const prestigeMul = (S) => 1 + 0.5 * S.moons;
export const mult = (S) => msMul(S) * prestigeMul(S) * (S.boostLeft > 0 ? AD_BOOST.mul : 1);
export const genRate = (S, i) => GENS[i].r * 2 ** S.gu[i] * S.g[i];
export function rps(S) { let r = 0; for (let i = 0; i < GENS.length; i++) r += genRate(S, i); return r * mult(S); }
export const fingerP = (S) => (S.fu ? FINGERS[S.fu - 1].p : 0);
export const tapVal = (S) => (2 ** S.tu) * mult(S) + fingerP(S) * rps(S);
export const genCost = (S, i, n = S.g[i]) => Math.ceil(GENS[i].c * GROWTH ** n);

// every purchasable thing right now, cheapest first; `can` = affordable, `show` = worth listing
export function shop(S) {
  const out = [];
  GENS.forEach((g, i) => out.push({ k: 'gen', i, n: g.n, cost: genCost(S, i), show: i === 0 || S.g[i - 1] > 0 || S.W >= g.c * 0.4 }));
  if (S.tu < TAPUPS.length) out.push({ k: 'tap', i: S.tu, n: TAPUPS[S.tu].n, cost: TAPUPS[S.tu].c, show: S.W >= TAPUPS[S.tu].c * 0.3 });
  if (S.fu < FINGERS.length) out.push({ k: 'fin', i: S.fu, n: FINGERS[S.fu].n, cost: FINGERS[S.fu].c, show: S.W >= FINGERS[S.fu].c * 0.3 });
  GENS.forEach((g, i) => {
    const k = S.gu[i];
    if (k < GENUP_AT.length && S.g[i] >= GENUP_AT[k]) out.push({ k: 'gup', i, n: g.n + ' ×2', cost: g.c * GENUP_COST[k], show: true });
  });
  for (const it of out) it.can = S.sp >= it.cost;
  return out;
}

export function buy(S, it) {
  if (S.sp < it.cost) return false;
  S.sp -= it.cost;
  if (it.k === 'gen') S.g[it.i]++;
  else if (it.k === 'tap') S.tu++;
  else if (it.k === 'fin') S.fu++;
  else if (it.k === 'gup') S.gu[it.i]++;
  return true;
}

// add wrapped area; returns indexes of milestones crossed by this gain
export function earn(S, a) {
  const room = Math.max(0, GOAL - S.W);
  a = Math.min(a, room);
  S.W += a; S.sp += a;
  const hit = [];
  while (S.ms < MILESTONES.length && S.W >= GOAL * MILESTONES[S.ms].f - 1e-6) hit.push(S.ms++);
  return hit;
}

export function tick(S, dt) {
  S.t += dt;
  if (S.boostLeft > 0) S.boostLeft = Math.max(0, S.boostLeft - dt);
  return earn(S, rps(S) * dt);
}
export function tap(S) { S.taps++; return earn(S, tapVal(S)); }
export const done = (S) => S.W >= GOAL;
export const msPct = (i) => +(MILESTONES[i].f * 100).toPrecision(6) + '%';
// start the next Moon: keeps moons (×1.5 each), taps and best time
export function prestige(S) {
  const n = newState();
  n.moons = S.moons + 1; n.taps = S.taps; n.best = S.best;
  return n;
}
