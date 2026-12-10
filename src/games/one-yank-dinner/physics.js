// One Yank Dinner: physics and rules. Pure module, no DOM or three.js, so tests can import it in Node.
// Table plane: x across (−TW/2..TW/2), y depth (−TD/2..TD/2, +y away from the player). Units: metres, seconds.
export const G = 9.81, DT = 1 / 240, TW = 1.5, TD = 1.0, OVER = 0.22, MU_T = 0.45, VCAP = 4.5, E = 0.3;
export const CW = TW + 2 * OVER, CD = TD + 2 * OVER; // cloth size
export const KINDS = {
  plate: { r: 0.11, h: 0.025, hc: 0.012, k: 1, v: 10, m: 0.4, tip: false },
  bowl: { r: 0.075, h: 0.05, hc: 0.025, k: 1, v: 12, m: 0.35, tip: false },
  mug: { r: 0.045, h: 0.09, hc: 0.045, k: 1, v: 12, m: 0.35, tip: true },
  glass: { r: 0.03, h: 0.17, hc: 0.08, k: 0.9, v: 15, m: 0.22, tip: true },
  candle: { r: 0.024, h: 0.25, hc: 0.105, k: 1.25, v: 20, m: 0.3, tip: true },
  bottle: { r: 0.036, h: 0.28, hc: 0.12, k: 1, v: 25, m: 0.8, tip: true },
  vase: { r: 0.04, h: 0.22, hc: 0.1, k: 1.1, v: 25, m: 0.6, tip: true },
  teapot: { r: 0.07, h: 0.15, hc: 0.06, k: 1, v: 30, m: 0.9, tip: true },
  cake: { r: 0.1, h: 0.13, hc: 0.06, k: 1, v: 40, m: 1.5, tip: false },
  roast: { r: 0.16, h: 0.12, hc: 0.05, k: 1, v: 50, m: 3, tip: false },
};
const UNLOCK = [['plate', 'bowl', 'mug'], ['glass'], ['candle', 'roast'], ['bottle'], ['cake', 'vase'], ['teapot']];
export const clothName = (mu) => mu < 0.19 ? 'Silk' : mu < 0.23 ? 'Linen' : mu < 0.28 ? 'Cotton' : mu < 0.33 ? 'Flannel' : 'Wool';

export function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Seeded table for difficulty index t.
export function makeTable(t, seed) {
  const R = rng(Math.imul(seed >>> 0, 2654435761) ^ (t * 0x9E3779B1) ^ 0x5bd1e995);
  const n = Math.min(12, 3 + t), mu = +Math.min(0.38, 0.16 + 0.02 * t + (t >= 5 ? R() * 0.02 : 0)).toFixed(3);
  const pool = []; for (let i = 0; i <= Math.min(t, UNLOCK.length - 1); i++) pool.push(...UNLOCK[i]);
  const kinds = [];
  if (t >= 2) kinds.push(R() < 0.5 ? 'roast' : t >= 4 ? 'cake' : 'roast');
  // newly unlocked items always show up on their first table
  if (t > 0 && t < UNLOCK.length) for (const k of UNLOCK[t]) if (!kinds.includes(k)) kinds.push(k);
  while (kinds.length < n) {
    const k = pool[Math.floor(R() * pool.length)];
    if ((k === 'roast' || k === 'cake') && kinds.filter((q) => q === 'roast' || q === 'cake').length >= 1 + (t >= 7)) continue;
    kinds.push(k);
  }
  const margin = Math.max(0.03, 0.14 - 0.018 * t), items = [];
  kinds.sort((a, b) => KINDS[b].r - KINDS[a].r); // place big things first
  for (const kind of kinds) {
    const r = KINDS[kind].r;
    for (let tries = 0; tries < 400; tries++) {
      const lim = tries > 300 ? 0.02 : margin;
      const x = (R() * 2 - 1) * (TW / 2 - r - lim), y = (R() * 2 - 1) * (TD / 2 - r - lim);
      if (items.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r + 0.025)) continue;
      items.push({ kind, r, x: +x.toFixed(4), y: +y.toFixed(4) });
      break;
    }
  }
  return { t, mu, items };
}

export class World {
  constructor(table) {
    this.T = table; this.mu = table.mu;
    this.cx = 0; this.cy = 0; this.cvx = 0; this.cvy = 0; this.clothOn = true;
    this.events = [];
    this.stats = { steps: 0, maxPen: 0, nan: 0, maxSpeed: 0, eGain: 0, deep: 0 };
    this.bodies = table.items.map((it, i) => {
      const K = KINDS[it.kind];
      return { id: i, kind: it.kind, ...K, x: it.x, y: it.y, x0: it.x, y0: it.y, vx: 0, vy: 0, th: 0, w: 0, dx: 0, dy: 1, state: 'ok', touched: 0 };
    });
  }
  onCloth(b) { return this.clothOn && Math.abs(b.x - this.cx) <= CW / 2 && Math.abs(b.y - this.cy) <= CD / 2; }
  clothOverTable() { return Math.abs(this.cx) < (CW + TW) / 2 && Math.abs(this.cy) < (CD + TD) / 2; }
  ke() { let e = 0; for (const b of this.bodies) if (b.state !== 'fall') e += 0.5 * b.m * (b.vx * b.vx + b.vy * b.vy); return e; }
  atRest() { return !this.bodies.some((b) => b.state !== 'fall' && (b.vx !== 0 || b.vy !== 0 || b.th !== 0 || b.w !== 0)); }
  // cloth velocity is set by the controller before stepping
  step() {
    const st = this.stats, on = this.bodies.filter((b) => b.state !== 'fall');
    st.steps++;
    if (this.clothOn) { this.cx += this.cvx * DT; this.cy += this.cvy * DT; if (!this.clothOverTable()) this.clothOn = false; }
    for (const b of on) {
      const pvx = b.vx, pvy = b.vy;
      if (this.onCloth(b)) {
        const rx = this.cvx - b.vx, ry = this.cvy - b.vy, rel = Math.hypot(rx, ry), a = this.mu * b.k * G * DT;
        if (rel <= a) { b.vx = this.cvx; b.vy = this.cvy; } else { b.vx += rx / rel * a; b.vy += ry / rel * a; }
      } else {
        const sp = Math.hypot(b.vx, b.vy), d = MU_T * G * DT * (b.state === 'down' ? 1.2 : 1);
        if (sp <= d) { b.vx = 0; b.vy = 0; } else { b.vx -= b.vx / sp * d; b.vy -= b.vy / sp * d; }
      }
      b.x += b.vx * DT; b.y += b.vy * DT;
      const ax = (b.vx - pvx) / DT, ay = (b.vy - pvy) / DT;
      if (b.tip && b.state === 'ok') this.tilt(b, ax, ay);
      const sp = Math.hypot(b.vx, b.vy); if (sp > st.maxSpeed) st.maxSpeed = sp;
      if (!Number.isFinite(b.x + b.y + b.vx + b.vy + b.th + b.w)) { st.nan++; b.vx = b.vy = b.w = b.th = 0; b.x = b.x0; b.y = b.y0; }
    }
    const e0 = this.ke();
    for (let it = 0; it < 2; it++) for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) this.pair(on[i], on[j], it === 0);
    const e1 = this.ke(); if (e1 - e0 > st.eGain) st.eGain = e1 - e0;
    for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) {
      const p = on[i].r + on[j].r - Math.hypot(on[i].x - on[j].x, on[i].y - on[j].y); if (p > st.maxPen) st.maxPen = p;
    }
    for (const b of on) {
      if (Math.hypot(b.x - b.x0, b.y - b.y0) > 0.005) b.touched = 1;
      if (Math.abs(b.x) > TW / 2 || Math.abs(b.y) > TD / 2) {
        b.state = 'fall'; b.th = 0; b.w = 0;
        this.events.push({ type: 'fall', b, vx: b.vx, vy: b.vy });
      }
    }
  }
  tilt(b, ax, ay) {
    const rho2 = b.hc * b.hc + b.r * b.r, gr = G * b.r;
    if (b.th === 0 && b.w === 0) {
      const a = Math.hypot(ax, ay);
      if (a * b.hc <= gr) return;
      b.dx = -ax / a; b.dy = -ay / a; // the top lags behind the base
    }
    const lag = -(ax * b.dx + ay * b.dy);
    const acc = (lag * b.hc * Math.cos(b.th) + G * (b.hc * Math.sin(b.th) - b.r * Math.cos(b.th))) / rho2;
    b.w += acc * DT; b.th += b.w * DT;
    if (b.th <= 0) { b.th = 0; b.w = b.w < -0.15 ? -b.w * 0.3 : 0; if (b.w > 0) this.events.push({ type: 'wobble', b }); }
    if (b.th > Math.atan2(b.r, b.hc) + 0.03) { b.state = 'down'; b.th = 0; b.w = 0; this.events.push({ type: 'topple', b }); }
  }
  kick(b, dvx, dvy) { // a sudden base velocity change (from a contact) tips tall items
    if (!b.tip || b.state !== 'ok') return;
    const dv = Math.hypot(dvx, dvy); if (dv < 1e-4) return;
    const rho2 = b.hc * b.hc + b.r * b.r;
    if (b.th === 0 && b.w === 0) { b.dx = -dvx / dv; b.dy = -dvy / dv; }
    b.w += (-(dvx * b.dx + dvy * b.dy)) * b.hc / rho2 * 0.6;
    if (b.th === 0 && b.w < 0) b.w = 0;
  }
  pair(a, b, first) {
    let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); const rs = a.r + b.r;
    if (d >= rs) return;
    if (d < 1e-9) { dx = 0; dy = 1; d = 1e-9; }
    const nx = dx / d, ny = dy / d, pen = rs - d, ia = 1 / a.m, ib = 1 / b.m;
    if (first && pen > Math.min(a.r, b.r)) this.stats.deep++;
    const c = pen / (ia + ib);
    a.x -= nx * c * ia; a.y -= ny * c * ia; b.x += nx * c * ib; b.y += ny * c * ib;
    const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (vn < 0) {
      const j = -(1 + E) * vn / (ia + ib);
      a.vx -= j * nx * ia; a.vy -= j * ny * ia; b.vx += j * nx * ib; b.vy += j * ny * ib;
      this.kick(a, -j * nx * ia, -j * ny * ia); this.kick(b, j * nx * ib, j * ny * ib);
      if (first && j > 0.02) this.events.push({ type: 'hit', a, b, j, x: a.x + nx * a.r, y: a.y + ny * a.r });
    }
  }
}

// Table result: which items survived and the points.
export function scoreTable(world, mult) {
  let pts = 0, broken = 0, untouched = 0, saved = 0;
  for (const b of world.bodies) {
    if (b.state !== 'ok') { broken++; continue; }
    saved++;
    const u = !b.touched; if (u) untouched++;
    pts += b.v * (u ? 1.5 : 1);
  }
  const clean = broken === 0;
  return { pts: Math.round(pts * mult) + (clean ? 50 : 0), broken, untouched, saved, clean, total: world.bodies.length };
}

// A run (Dinner Party or Daily Feast). The renderer drives the cloth and calls finish() when the world is at rest.
export const SPARE_MAX = 5;
export class Run {
  constructor(mode, seed) {
    this.mode = mode; this.seed = seed >>> 0; this.ti = 0; this.spare = mode === 'daily' ? Infinity : SPARE_MAX;
    this.score = 0; this.streak = 0; this.cleans = 0; this.saved = 0; this.broken = 0; this.over = false; this.continued = false; this.log = [];
    this.newTable();
  }
  tIndex() { return this.mode === 'daily' ? this.ti + 1 : this.ti; }
  newTable() { this.table = makeTable(this.tIndex(), this.mode === 'daily' ? this.seed : this.seed + this.ti * 7919); this.world = new World(this.table); }
  mult() { return Math.min(3, 1 + 0.25 * this.streak); }
  // spare dishes: each broken item uses one, a Clean table earns one back (max 5); game over when you need one and have none
  finish() {
    const r = scoreTable(this.world, this.mult());
    this.score += r.pts; this.saved += r.saved; this.broken += r.broken;
    if (r.clean) { this.streak++; this.cleans++; if (this.spare < SPARE_MAX) { this.spare++; r.spareBack = 1; } } else this.streak = 0;
    if (this.spare !== Infinity) { r.spareLost = Math.min(this.spare, r.broken); this.spare -= r.broken; if (this.spare < 0) this.spare = 0; }
    this.log.push({ t: this.table.t, pts: r.pts, broken: r.broken, clean: r.clean });
    this.ti++;
    if ((this.spare <= 0 && r.broken > 0) || (this.mode === 'daily' && this.ti >= 5)) this.over = true;
    return r;
  }
  revive() { if (this.continued || this.mode === 'daily') return false; this.continued = true; this.spare = 2; this.over = false; return true; }
}

// Drive a full yank without a renderer (tests and the QA hook): constant cloth velocity in direction dir
// (0 = toward the player, i.e. −y; positive angles turn toward +x), until the cloth is off and everything rests.
export function simulateYank(world, dir, speed, maxSteps = 240 * 15) {
  const v = Math.min(VCAP, speed);
  world.cvx = Math.sin(dir) * v; world.cvy = -Math.cos(dir) * v;
  let i = 0;
  for (; i < maxSteps; i++) { world.step(); if (!world.clothOn && world.atRest()) break; }
  return i;
}
