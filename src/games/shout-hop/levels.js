// Shout Hop: seeded level generator + deterministic physics + autoplay planner (pure JS, no DOM).
export const G = 34, WALK = 4.8, ACC = 22, STEP = 1 / 120, R = 0.34, KILL = -5.2, MUSH = 7, COUNT = 36;
// v2 tap-mode assists: walk at 30% while a jump is charging and stop at the ledge; 0.12 s coyote time;
// 0.25 m ledge-grab when falling just short of a platform's near edge; a jump with walk held leaves at full walk speed.
export const CHARGE_WALK = 0.3, COYOTE = 0.12, GRAB = 0.25, EDGE_STOP = 0.05;
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
export const jumpH = (p) => 0.9 + 3.9 * cl(p, 0, 1);
export const jumpV = (p) => Math.sqrt(2 * G * jumpH(p));
const MUSHV = Math.sqrt(2 * G * MUSH);

function rng(a) {
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const reach = (dh) => { const v = jumpV(1), q = v * v - 2 * G * dh; return q < 0 ? 0 : (WALK * (v + Math.sqrt(q))) / G; };

// i = difficulty index (0..COUNT-1); seed optional (daily challenge)
export function genLevel(i, seed) {
  const r = rng(seed ?? i * 7919 + 17), d = Math.min(1, i / 26), U = (a, b) => a + (b - a) * r();
  const P = [], C = [], F = [], flags = [];
  let y = 0, e = 7;
  const add = (o) => { const p = { ax: 0, ay: 0, sp: 1, ph: 0, k: 'n', ...o }; P.push(p); return p; };
  add({ x: 3, y: 0, w: 8 });
  const next = (g, dh, w, o) => {
    const ny = cl(y + dh, -1.5, 6.5); dh = ny - y;
    g = Math.max(0.7, Math.min(g, reach(dh) * 0.66 - 0.3));
    const x0 = e + g;
    if (g > 1.4 && r() < 0.55) for (let j = 1; j <= 3; j++) { const f = j / 4; C.push([e + g * f, y + dh * f + 1.4 * Math.sin(Math.PI * f) + 0.7]); }
    const p = add({ x: x0 + w / 2, y: ny, w, ...o });
    if (w >= 3 && r() < 0.6) for (let j = -1; j <= 1; j++) C.push([p.x + j * 0.8, ny + 0.6]);
    e = x0 + w; y = ny; return p;
  };
  const n = 7 + Math.floor(i * 0.45);
  const pool = ['g', 'g', 'd'];
  if (i >= 1) pool.push('u'); if (i >= 2) pool.push('m'); if (i >= 3) pool.push('h', 'h');
  if (i >= 5) pool.push('v'); if (i >= 6) pool.push('s'); if (i >= 10) pool.push('h', 'v', 's', 'u');
  const intro = { 1: 'u', 2: 'm', 3: 'h', 5: 'v', 6: 's' }[i];
  for (let s = 0; s < n; s++) {
    let k = s === 2 && intro && seed == null ? intro : pool[Math.floor(r() * pool.length)];
    if (y > 4 && (k === 'u' || k === 'm')) k = 'd';
    if (y < -0.5 && k === 'd') k = 'g';
    if (k === 'g') next(U(1, 1.6 + 2.2 * d), U(-1, 0.5 + 1.3 * d), U(4.6 - 2 * d, 6.5 - 2.5 * d));
    else if (k === 'd') next(U(1.4, 2.6), -U(1.4, 2.4), U(3.5, 5.5));
    else if (k === 'u') next(U(0.5, 1.2), U(2.1, 2.5 + d), U(3.2, 5));
    else if (k === 'm') {
      const m = add({ x: e + U(1.2, 1.8) + 0.8, y: y - U(1.2, 2), w: 1.6, k: 'm' });
      e = m.x + 0.8; y = m.y;
      const ny = Math.min(7.5, y + U(4.4, 5.6)), w = U(3.5, 5), x0 = e + U(0.9, 1.4);
      C.push([m.x, m.y + 2.5], [m.x + 0.4, m.y + 4]);
      add({ x: x0 + w / 2, y: ny, w }); e = x0 + w; y = ny;
    } else if (k === 'h') {
      const a = U(1, 1.4 + 0.8 * d), py = cl(y + U(-0.4, 0.6), -1.5, 6.5), cx = e + 0.9 + a + 1.3;
      add({ x: cx, y: py, w: 2.6, ax: a, sp: U(0.8, 1.2 + 0.6 * d), ph: U(0, 6.28) });
      e = cx + a + 1.3; y = py; next(U(0.9, 1.5), U(-0.5, 0.8), U(3, 4.5));
    } else if (k === 'v') {
      const a = U(1, 1.6 + 0.5 * d), by = cl(y + U(0, 1), -1, 5.5), g = U(1, 1.6);
      add({ x: e + g + 1.3, y: by, w: 2.6, ay: a, sp: U(0.8, 1.3), ph: U(0, 6.28) });
      e += g + 2.6; y = by; next(U(0.9, 1.4), U(0, 1.2), U(3, 4.5));
    } else {
      const c = 2 + (r() < d ? 1 : 0);
      for (let j = 0; j < c; j++) next(U(1.2, 1.6 + 0.8 * d), U(-0.6, 0.9), U(1.4, 2 - 0.4 * d));
    }
  }
  const last = next(U(1.2, 2), U(-0.5, 0.5), 8);
  const nest = [last.x + 1, last.y];
  const cand = P.filter((p, j) => j > 0 && j < P.length - 1 && p.k === 'n' && !p.ax && !p.ay && p.w >= 2.4);
  [0.2, 0.5, 0.8].forEach((f) => { const p = cand[Math.floor(f * cand.length)]; if (p) F.push([p.x, p.y + 2.3]); });
  const nf = n >= 15 || (i < 6 && seed == null) ? 2 : 1; // v2: levels 1-6 get two checkpoints
  for (let j = 1; j <= nf; j++) {
    const p = cand[Math.floor((j / (nf + 1)) * cand.length)];
    if (p) flags.push({ k: P.indexOf(p), x: p.x - p.w / 2 + 0.8, y: p.y });
  }
  flags.sort((a, b) => a.x - b.x);
  return { i, world: seed != null ? seed % 3 : Math.floor(i / 12) % 3, P, C, F, flags, nest, len: e, par: Math.round(e / 4 + n * 0.3 + 3) };
}

export function pos(p, t) { const s = Math.sin(p.sp * t + p.ph); return [p.x + p.ax * s, p.y + p.ay * s]; }
export function newPlayer(x = 1, y = 0, k = 0) { return { x, y, vx: 0, vy: 0, g: k, lk: k, co: 0, buf: 0, bp: 0, ty: y, apex: y, imp: 0, j: 0 }; }

// One fixed physics step. walk: bool, jp: jump power (0..1) or -1, hold: a jump is being charged (tap mode).
// Returns event ''|'jump'|'land'|'bounce'|'die'|'win'.
export function step(L, s, walk, jp, t, hold = false) {
  const P = L.P, dt = STEP, t1 = t + dt, lo = Math.max(0, s.lk - 2), hi = Math.min(P.length, s.lk + 6);
  let ev = '';
  if (s.g >= 0) { const p = P[s.g], a = pos(p, t), b = pos(p, t1); s.x += b[0] - a[0]; s.y = b[1]; }
  if (s.g >= 0) { const tg = walk ? WALK * (hold ? CHARGE_WALK : 1) : 0; s.vx += Math.sign(tg - s.vx) * Math.min(Math.abs(tg - s.vx), ACC * dt); }
  else if (walk) s.vx = Math.min(WALK, s.vx + ACC * 0.5 * dt); else s.vx *= 1 - 0.6 * dt;
  if (jp >= 0) { s.buf = 0.12; s.bp = jp; }
  if (s.buf > 0 && (s.g >= 0 || s.co > 0)) { s.vy = jumpV(s.bp); if (walk) s.vx = Math.max(s.vx, WALK); s.j = 1; s.g = -1; s.co = 0; s.buf = 0; s.ty = s.apex = s.y; ev = 'jump'; }
  s.buf -= dt;
  if (s.g < 0) { s.vy = Math.max(-30, s.vy - G * dt); s.co -= dt; }
  let nx = s.x + s.vx * dt;
  for (let k = lo; k < hi; k++) {
    const p = P[k]; if (k === s.g) continue;
    const [px, py] = pos(p, t1), l = px - p.w / 2;
    if (s.x + R <= l + 1e-6 && nx + R > l && s.y < py - 0.15 && s.y + 0.8 > py - (p.k === 'm' ? 0.5 : 1.4)) { nx = l - R; s.vx = 0; }
  }
  if (hold && s.g >= 0) { const p = P[s.g], ex = Math.max(pos(p, t1)[0] + p.w / 2 + EDGE_STOP, s.x); if (nx > ex) { nx = ex; s.vx = 0; } } // never walk off while charging
  s.x = nx;
  if (s.g < 0) {
    const ny = s.y + s.vy * dt;
    if (s.vy <= 0) for (let k = lo; k < hi; k++) {
      const p = P[k], [px, py] = pos(p, t1), oy = pos(p, t)[1];
      if (Math.abs(s.x - px) <= p.w / 2 + 0.15 && s.y >= oy - 0.06 && ny <= py) {
        s.y = py; s.lk = k;
        if (p.k === 'm') { s.imp = -s.vy; s.vy = MUSHV; s.ty = s.apex = py; ev = 'bounce'; s.bk = k; s.j = 1; }
        else { s.g = k; s.imp = -s.vy; s.vy = 0; ev = 'land'; s.j = 0; }
        break;
      }
    }
    // ledge-grab assist (only after a jump/bounce): falling, feet <= 0.45 below the top, centre within 0.15 + GRAB of the near edge
    if (s.g < 0 && !ev && s.vy <= 0) for (let k = lo; k < hi; k++) {
      const p = P[k]; if (p.k === 'm') continue;
      const [px, py] = pos(p, t1), l = px - p.w / 2;
      if (s.j && ny < py && ny > py - 0.45 && s.x >= l - 0.15 - GRAB && s.x <= l + 0.2) { s.x = Math.max(s.x, l + 0.05); s.y = py; s.lk = k; s.g = k; s.imp = -s.vy; s.vy = 0; ev = 'land'; s.j = 0; break; }
    }
    if (s.g < 0 && ev !== 'bounce') s.y = ny;
    if (s.g < 0) s.apex = Math.max(s.apex, s.y);
  } else {
    const p = P[s.g];
    if (Math.abs(s.x - pos(p, t1)[0]) > p.w / 2 + 0.15) { s.g = -1; s.co = COYOTE; s.ty = s.apex = s.y; }
  }
  if (s.g === P.length - 1 && s.x >= L.nest[0] - 0.6) ev = 'win';
  if (s.y < KILL) ev = 'die';
  return ev;
}

function simJump(L, s0, t, p) {
  const s = { ...s0 }, P = L.P;
  for (let j = 0; j < 480; j++) {
    const ev = step(L, s, true, j ? -1 : p, t + j * STEP);
    if (ev === 'die') return -1;
    if (ev === 'win') return 3;
    if (ev === 'land') {
      if (s.g <= s0.g) return -1;
      if (s.g === P.length - 1) return 2;
      const q = P[s.g], qx = pos(q, t + (j + 1) * STEP)[0];
      return Math.min(s.x - (qx - q.w / 2), qx + q.w / 2 - s.x);
    }
  }
  return -1;
}

// Autoplay: returns [walk, jumpPower|-1]
export function plan(L, s, t) {
  const P = L.P;
  if (s.g < 0 || s.g === P.length - 1) return [true, -1];
  const p = P[s.g], toE = pos(p, t)[0] + p.w / 2 - s.x;
  let wall = false;
  for (let k = s.g + 1; k < Math.min(P.length, s.g + 3); k++) { const [qx, qy] = pos(P[k], t), l = qx - P[k].w / 2; if (l > s.x && l - s.x < 1.6 && qy > s.y + 0.3) wall = true; }
  if (toE > 1.9 && !wall) return [true, -1];
  let best = -1, bm = 0.2;
  for (let j = 0; j <= 12; j++) { const m = simJump(L, s, t, j / 12); if (m > bm + 0.02) { bm = m; best = j / 12; } }
  if (best >= 0 && (bm >= 0.7 || toE < 0.6 || wall)) return [true, best];
  return [toE > 0.5, -1];
}
