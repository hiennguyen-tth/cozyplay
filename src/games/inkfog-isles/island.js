// Inkfog Isles: pure, deterministic island rules (no three.js, no DOM, no Math.random).
// Runs in node too (tests/sim.mjs). Same seed -> same island, wonders, casks, commissions, name.
export const W = 120;            // world half-size (x,z in [-W, W])
export const N = 80;             // map/score grid cells per side
export const CELL = (2 * W) / N; // 3 world units per cell
export const HARBOR = { x: 0, z: 104 };

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(ix, iz, s) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(s, 982451653)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, z, s) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz, s), b = hash(ix + 1, iz, s), c = hash(ix, iz + 1, s), d = hash(ix + 1, iz + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, z, s, o = 4) {
  let t = 0, amp = 0.5, f = 1, n = 0;
  for (let i = 0; i < o; i++) { t += amp * vnoise(x * f, z * f, s + i * 17); n += amp; amp *= 0.5; f *= 2.03; }
  return t / n;
}
const bump = (dx, dz, s) => { const q = (dx * dx + dz * dz) / (s * s); return 1 / ((1 + q) * (1 + q)); };

export const DISC = {
  arch: { name: 'Stone Arch', pts: 300 },
  wreck: { name: 'Old Shipwreck', pts: 300 },
  bell: { name: 'Sunken Bell', pts: 400 },
  stones: { name: 'Standing Stones', pts: 300 },
  hut: { name: "Hermit's Hut", pts: 250, oil: 25 },
  bones: { name: 'Whale Bones', pts: 300 },
  tower: { name: 'Old Watchtower', pts: 350 },
  turtle: { name: 'Sleeping Turtle', pts: 400 },
  kelp: { name: 'Glowing Kelp', pts: 300 },
};
const A = ['Bramble', 'Gull', 'Kettle', 'Moss', 'Thistle', 'Amber', 'Cinder', 'Hollow', 'Wren', 'Pebble', 'Saffron', 'Tumble',
  'Fern', 'Drift', 'Marrow', 'Quill', 'Otter', 'Brindle', 'Juniper', 'Heron', 'Barley', 'Sorrel', 'Puffin', 'Copper'];
const B = ['mere', 'holm', 'wick', 'ness', 'reach', 'fell', 'haven', 'cairn', 'skerry', 'combe', 'stead', 'shaw'];

export const PTS = { coast: 15, land: 4, shallow: 1, commission: 300, oil: 10 };

export function makeIsland(seed) {
  const r = rng(seed * 7919 + 13);
  const s = Math.floor(r() * 1e6);
  const R0 = 56 + r() * 14;
  const peaks = [], islets = [];
  const np = 1 + Math.floor(r() * 3);
  for (let i = 0; i < np; i++) peaks.push({ x: (r() * 2 - 1) * 26, z: (r() * 2 - 1) * 26, s: 12 + r() * 10, a: 0.35 + r() * 0.45 });
  const ni = 2 + Math.floor(r() * 3);
  for (let k = 0; islets.length < ni && k < 400; k++) {
    const x = (r() * 2 - 1) * 100, z = (r() * 2 - 1) * 100, d = Math.sqrt(x * x + z * z);
    if (d < 74 || d > 96 || (z > 30 && Math.abs(x) < 50)) continue;
    if (islets.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < 900)) continue;
    islets.push({ x, z, s: 6 + r() * 5, a: 0.75 + r() * 0.35 });
  }
  function elev(x, z) {
    const d = Math.sqrt(x * x + z * z) + 1e-6;
    const m = fbm((x / d) * 1.6 + 5, (z / d) * 1.6 + 5, s, 3) - 0.5;
    let e = 1 - d / (R0 * (1 + m * 0.8));
    e += (fbm(x / 38, z / 38, s + 101, 4) - 0.5) * 0.7 + (fbm(x / 11, z / 11, s + 202, 3) - 0.5) * 0.18;
    for (const p of peaks) e += p.a * bump(x - p.x, z - p.z, p.s);
    for (const p of islets) e += p.a * bump(x - p.x, z - p.z, p.s);
    const hx = x - HARBOR.x, hz = z - HARBOR.z, hd = Math.sqrt(hx * hx + hz * hz);
    if (hd < 32) e -= (1 - hd / 32) * 0.9;
    if (d > 106) e -= (d - 106) * 0.05;
    return e;
  }
  const toH = (e) => (e > 0 ? (16 * e * e) / (e * e + 0.6) : Math.max(-14, e * 14));
  const height = (x, z) => toH(elev(x, z));

  // corner grid (N+1)^2
  const M = N + 1, H = new Float32Array(M * M);
  let hs = 0;
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const h = height(-W + i * CELL, -W + j * CELL); H[j * M + i] = h; hs = (hs + Math.round(h * 100) * (i + 1) * (j + 3)) % 2147483647;
  }
  // cell types: 0 deep sea, 1 shallow, 2 coast, 3 land
  const T = new Uint8Array(N * N);
  const cnt = [0, 0, 0, 0];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const c = [H[j * M + i], H[j * M + i + 1], H[(j + 1) * M + i], H[(j + 1) * M + i + 1]];
    const mx = Math.max(...c), mn = Math.min(...c);
    const t = mn >= 0 ? 3 : mx >= 0 ? 2 : mx > -3.5 ? 1 : 0;
    T[j * N + i] = t; cnt[t]++;
  }
  // corner distance (in cells) to sea / to land (8-neighbour BFS)
  const bfs = (src) => {
    const D = new Int16Array(M * M).fill(999), q = [];
    for (let k = 0; k < M * M; k++) if (src(H[k])) { D[k] = 0; q.push(k); }
    for (let h = 0; h < q.length; h++) {
      const k = q[h], i = k % M, j = (k - i) / M;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= M || b >= M) continue;
        const n = b * M + a; if (D[n] > D[k] + 1) { D[n] = D[k] + 1; q.push(n); }
      }
    }
    return D;
  };
  const toSea = bfs((h) => h < 0), toLand = bfs((h) => h >= 0);
  const wx = (k) => -W + (k % M) * CELL, wz = (k) => -W + Math.floor(k / M) * CELL;
  const nearHarbor = (x, z, d) => (x - HARBOR.x) ** 2 + (z - HARBOR.z) ** 2 < d * d;
  const rule = {
    arch: (h, k) => h < -0.4 && h > -2.2 && toLand[k] === 1,
    wreck: (h, k) => h < -1.4 && h > -3.6 && toLand[k] >= 2,
    bell: (h, k) => h < -1.2 && h > -3.4 && toLand[k] >= 1,
    kelp: (h, k) => h < -1.5 && h > -4 && toLand[k] >= 2,
    stones: (h, k) => h > 2 && h < 7 && toSea[k] <= 3,
    hut: (h, k) => h > 0.6 && h < 3 && toSea[k] <= 2,
    bones: (h, k) => h > 0.2 && h < 1.3 && toSea[k] === 1,
    tower: (h, k) => h > 6 && toSea[k] <= 5,
    turtle: (h, k) => h < -5 && toLand[k] >= 4 && toLand[k] <= 8,
  };
  const types = Object.keys(DISC);
  for (let i = types.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [types[i], types[k]] = [types[k], types[i]]; }
  const disc = [];
  const place = (type, near) => {
    const cand = [];
    for (let k = 0; k < M * M; k++) {
      const x = wx(k), z = wz(k);
      if (x * x + z * z > 104 * 104 || nearHarbor(x, z, 30) || !rule[type](H[k], k)) continue;
      if (near && !nearHarbor(x, z, 52)) continue;
      if (disc.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < 28 * 28)) continue;
      cand.push(k);
    }
    if (!cand.length) return;
    const k = cand[Math.floor(r() * cand.length)];
    disc.push({ id: disc.length, type, x: wx(k), z: wz(k), h: H[k], rot: r() * 6.283, ...DISC[type] });
  };
  // onboarding: the first wonder sits within a short sail of the harbour whenever the island allows it
  for (const type of types) { place(type, true); if (disc.length) break; }
  for (const type of types) if (disc.length < 6 && !disc.some((d) => d.type === type)) place(type, false);
  const casks = [];
  for (let k = 0; casks.length < 5 && k < 4000; k++) {
    const x = (r() * 2 - 1) * 100, z = (r() * 2 - 1) * 100;
    if (x * x + z * z > 102 * 102 || nearHarbor(x, z, 26) || height(x, z) > -3) continue;
    const i = Math.round((x + W) / CELL), j = Math.round((z + W) / CELL);
    if (toLand[j * M + i] < 2 || toLand[j * M + i] > 5) continue; // along the coast, where you chart anyway
    if (casks.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < 24 * 24)) continue;
    casks.push({ id: casks.length, x, z });
  }
  const name = A[Math.floor(r() * A.length)] + B[Math.floor(r() * B.length)];
  // commissions (paid only when you dock): 3 distinct kinds
  const pool = [
    () => { const n = [40, 50, 60][Math.floor(r() * 3)]; return { kind: 'coast', n, text: `Chart ${n}% of the coastline` }; },
    () => { const d = disc[Math.floor(r() * disc.length)]; return { kind: 'find', n: d.id, text: `Sketch the ${d.name}` }; },
    () => { const n = 3 + Math.floor(r() * 2); return { kind: 'wonders', n, text: `Sketch ${n} wonders` }; },
    () => { const n = [10, 20][Math.floor(r() * 2)]; return { kind: 'oil', n, text: `Dock with ${n}+ lamp oil` }; },
    () => { const n = 2 + Math.floor(r() * 2); return { kind: 'casks', n, text: `Recover ${n} oil casks` }; },
    () => { const n = [20, 30][Math.floor(r() * 2)]; return { kind: 'land', n, text: `Survey ${n}% of the land` }; },
  ];
  const order = [0, 1, 2, 3, 4, 5];
  for (let i = 5; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [order[i], order[k]] = [order[k], order[i]]; }
  const commissions = order.slice(0, 3).map((i) => pool[i]());
  return { seed, s, name, H, M, T, cnt, toSea, toLand, height, disc, casks, commissions, hash: hs, R0 };
}

// cell indices whose centre is within r of (x,z)
export function cellsInRadius(x, z, r, out = []) {
  const i0 = Math.max(0, Math.floor((x - r + W) / CELL)), i1 = Math.min(N - 1, Math.floor((x + r + W) / CELL));
  const j0 = Math.max(0, Math.floor((z - r + W) / CELL)), j1 = Math.min(N - 1, Math.floor((z + r + W) / CELL));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const cx = -W + (i + 0.5) * CELL - x, cz = -W + (j + 0.5) * CELL - z;
    if (cx * cx + cz * cz <= r * r) out.push(j * N + i);
  }
  return out;
}

// progress = {revealed:Uint8Array(N*N), found:Set(disc ids), casks:n, oil, returned}
export const mapMax = (isl) => isl.cnt[2] * PTS.coast + isl.cnt[3] * PTS.land + isl.disc.reduce((a, d) => a + d.pts, 0);
export function tally(isl, p) {
  const c = [0, 0, 0, 0];
  for (let k = 0; k < N * N; k++) if (p.revealed[k]) c[isl.T[k]]++;
  const coastPct = Math.round((100 * c[2]) / Math.max(1, isl.cnt[2]));
  const landPct = Math.round((100 * c[3]) / Math.max(1, isl.cnt[3]));
  const wonders = isl.disc.filter((d) => p.found.has(d.id));
  const wonderPts = wonders.reduce((a, d) => a + d.pts, 0);
  const raw = c[2] * PTS.coast + c[3] * PTS.land + c[1] * PTS.shallow + wonderPts;
  const done = isl.commissions.map((m) => (
    m.kind === 'coast' ? coastPct >= m.n : m.kind === 'find' ? p.found.has(m.n) : m.kind === 'wonders' ? wonders.length >= m.n
      : m.kind === 'oil' ? p.oil >= m.n : m.kind === 'casks' ? p.casks >= m.n : landPct >= m.n));
  const comm = p.returned ? done.filter(Boolean).length * PTS.commission : 0;
  const oilPts = p.returned ? Math.floor(p.oil) * PTS.oil : 0;
  const total = p.returned ? raw + comm + oilPts : Math.floor(raw * 0.5);
  // v2.1 headline: share of the island's map points charted (coast 15, land 4 per cell, wonders), see docs/v2.1/inkfog-isles.md
  const mapPct = Math.round((100 * (c[2] * PTS.coast + c[3] * PTS.land + wonderPts)) / mapMax(isl));
  return { coast: c[2], land: c[3], shallow: c[1], coastPct, landPct, mapPct, wonders: wonders.length, wonderPts, raw, done, comm, oilPts, total };
}
