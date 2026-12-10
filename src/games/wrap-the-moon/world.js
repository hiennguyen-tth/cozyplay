// Gift-Wrap the Moon: procedural 3D scene (three.js). Moon with a painted ribbon texture, orbiting helpers,
// animated ribbon laps, bows, particles, Earth and stars. No external assets.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE };
const { PI, sin, cos, acos, atan2, max, min, sqrt, random, floor } = Math;
const TAU = PI * 2;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------- ribbon palettes (one set per Moon number) ----------
export const PALS = [
  [['#a3122a', '#e8304a', '#fff3f0'], ['#b07a12', '#f3c33c', '#fff7d6'], ['#1d6b3a', '#2fa35a', '#f4fff0'], ['#2b4aa0', '#4a7cf0', '#e9f0ff'], ['#9b2a7a', '#e05aa8', '#ffe8f6']],
  [['#0f5a6b', '#1fb3c9', '#e9fdff'], ['#5a2aa0', '#8b5cf6', '#fff2c7'], ['#a3122a', '#ffffff', '#e8304a'], ['#b07a12', '#ffd75a', '#a3122a']],
  [['#6b3a12', '#c98a4a', '#fff3e0'], ['#1d6b3a', '#d43a3a', '#ffe08a'], ['#203070', '#e8ecff', '#4a7cf0'], ['#7a1d4a', '#ff8fb8', '#ffffff']],
];

// one extra ribbon style unlocks at every milestone (shown in the milestone banner)
export const EXTRA = [
  ['#7a1d1d', '#ff6b6b', '#ffe3e3'], ['#0f5a3a', '#38d39f', '#e6fff5'], ['#5a3a00', '#ffb000', '#ffffff'], ['#3a1d6b', '#b388ff', '#ffffff'],
  ['#00505a', '#00c2d1', '#fff3b0'], ['#6b0f3a', '#ff4fa3', '#ffe08a'], ['#1d2b6b', '#ffffff', '#e8304a'], ['#304000', '#a0d020', '#ffffff'],
  ['#40201a', '#8b5a3c', '#ffd75a'], ['#00306b', '#5ab0ff', '#ffffff'], ['#5a0a0a', '#c0102a', '#ffd75a'], ['#203020', '#e8f5e9', '#2fa35a'],
  ['#4a2a00', '#ffd75a', '#e8304a'], ['#120e24', '#2b2340', '#ffd75a'], ['#5a1d4a', '#ffc0e0', '#8b5cf6'], ['#003a3a', '#7fffd4', '#ff4fa3'],
  ['#3a3a3a', '#e0e0e0', '#ffd75a'], ['#6b1d00', '#ff7a1a', '#ffffff'], ['#2a2a6b', '#8b5cf6', '#ffd75a'], ['#0a4a2a', '#2fa35a', '#e8304a'],
];
// ---------- equirectangular helpers (match SphereGeometry UVs) ----------
const TW = 1024, TH = 512, MW = 256, MH = 128;
function dirToXY(p) {
  const th = acos(max(-1, min(1, p.y)));
  let ph = atan2(p.z, -p.x); if (ph < 0) ph += TAU;
  return [ph / TAU * TW, th / PI * TH, sin(th)];
}
function xyToDir(x, y) {
  const ph = x / TW * TAU, th = y / TH * PI;
  return V3(-cos(ph) * sin(th), cos(th), sin(ph) * sin(th));
}
// CPU-backed 2D canvases: uploading them as textures needs no GPU read-back
function newCanvas() { const c = document.createElement('canvas'); c.getContext('2d', { willReadFrequently: true }); return c; }
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }

// ---------- the Moon's surface and the ribbon painter ----------
class Painter {
  constructor() {
    this.cv = newCanvas(); this.cv.width = TW; this.cv.height = TH;
    this.ctx = this.cv.getContext('2d');
    this.base = newCanvas(); this.base.width = TW; this.base.height = TH;
    this.drawBase();
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    this.rowW = new Float32Array(MH); this.total = 0;
    for (let j = 0; j < MH; j++) { this.rowW[j] = sin((j + 0.5) / MH * PI); this.total += this.rowW[j] * MW; }
    this.pal = PALS[0]; this.reset();
  }
  drawBase() {
    const c = this.base.getContext('2d'), r = rng(42);
    const g = c.createLinearGradient(0, 0, 0, TH); g.addColorStop(0, '#c9c6c1'); g.addColorStop(0.5, '#bdb9b3'); g.addColorStop(1, '#c4c1bc');
    c.fillStyle = g; c.fillRect(0, 0, TW, TH);
    const blob = (x, y, rr, col, a) => {
      const s = max(0.25, sin(y / TH * PI));
      for (const dx of [-TW, 0, TW]) {
        const gr = c.createRadialGradient(x + dx, y, 0, x + dx, y, rr);
        gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0));
        c.save(); c.translate(x + dx, y); c.scale(1 / s, 1); c.translate(-(x + dx), -y);
        c.fillStyle = gr; c.beginPath(); c.arc(x + dx, y, rr, 0, TAU); c.fill(); c.restore();
      }
    };
    for (let i = 0; i < 26; i++) blob(r() * TW, TH * (0.25 + r() * 0.5), 30 + r() * 70, 'rgba(110,106,112,A)', 0.55);
    for (let i = 0; i < 420; i++) {
      const x = r() * TW, y = TH * (0.06 + r() * 0.88), rr = 1.5 + r() ** 3 * 16, s = max(0.2, sin(y / TH * PI));
      c.save(); c.translate(x, y); c.scale(1 / s, 1);
      c.fillStyle = 'rgba(80,76,84,.35)'; c.beginPath(); c.arc(0, 0, rr, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(240,238,232,.45)'; c.lineWidth = max(1, rr * 0.25); c.beginPath(); c.arc(-rr * 0.1, -rr * 0.1, rr, PI * 0.9, PI * 1.9); c.stroke();
      c.restore();
    }
  }
  reset() {
    this.ctx.drawImage(this.base, 0, 0);
    this.mask = new Uint8Array(MW * MH); this.cov = 0; this.lap = null; this.queue = []; this.dirty = true;
  }
  get M() { return this.cov / this.total; }
  // newest unlocked style shows up often, so a fresh colour is easy to spot
  style() { const p = this.pal; return this.newest && random() < 0.35 ? this.newest : p[floor(random() * p.length)]; }
  queueDir(u, v) { this.queue.push({ u: u.clone(), v: v.clone() }); if (this.queue.length > 3) this.queue.shift(); }
  uncovered() {
    for (let k = 0; k < 80; k++) { const i = floor(random() * MW * MH); if (!this.mask[i]) return i; }
    const s = floor(random() * MW * MH);
    for (let k = 0; k < MW * MH; k++) { const i = (s + k) % (MW * MH); if (!this.mask[i]) return i; }
    return -1;
  }
  newLap(target) {
    let d = this.queue.shift(), len = TAU;
    if (!d) {
      const i = this.uncovered(); if (i < 0) return false;
      const p = xyToDir((i % MW + 0.5) * TW / MW, (floor(i / MW) + 0.5) * TH / MH);
      const n = p.clone().cross(V3(random() - 0.5, random() - 0.5, random() - 0.5).normalize()).normalize();
      d = { u: p, v: n.cross(p).normalize() };
      if (this.M > 0.7) len = 0.6 + random();
    }
    this.lap = { ...d, t: 0, len, w: 4 + 11 * target, s: this.style() };
    return true;
  }
  // paint until coverage reaches `target` (0..1); at most `budget` dots this call
  step(target, budget = 500) {
    const dots = [];
    while (this.M < target && budget-- > 0) {
      if (!this.lap || this.lap.t >= this.lap.len) { if (!this.newLap(target)) break; }
      const L = this.lap, p = L.u.clone().multiplyScalar(cos(L.t)).addScaledVector(L.v, sin(L.t));
      const [x, y, s] = dirToXY(p);
      dots.push([x, y, s, L.w, L.s]); this.stamp(x, y, s, L.w);
      L.t += 0.33 * L.w * PI / TH;
    }
    if (dots.length) this.draw(dots);
    return dots.length;
  }
  stamp(x, y, s, w) {
    const cx = x * MW / TW, cy = y * MH / TH, ry = max(0.5, w / 2 * MH / TH), rx = min(MW / 2, ry / max(s, 0.03));
    for (let j = floor(cy - ry); j <= cy + ry; j++) {
      if (j < 0 || j >= MH) continue;
      const dy = (j + 0.5 - cy) / ry; if (dy * dy > 1) continue;
      const h = rx * sqrt(1 - dy * dy);
      for (let i = floor(cx - h); i <= cx + h; i++) {
        const k = j * MW + ((i % MW) + MW) % MW;
        if (!this.mask[k]) { this.mask[k] = 1; this.cov += this.rowW[j]; }
      }
    }
  }
  draw(dots) {
    const c = this.ctx;
    const ell = (x, y, s, r) => {
      const rx = min(TW / 2, r / max(s, 0.03));
      for (const dx of [0, -TW, TW]) { if (dx && (x + dx + rx < 0 || x + dx - rx > TW)) continue; c.moveTo(x + dx + rx, y); c.ellipse(x + dx, y, rx, r, 0, 0, TAU); }
    };
    for (const [k, f] of [[0, 0.5], [1, 0.42], [2, 0.14]]) {
      const by = new Map();
      for (const d of dots) { const col = d[4][k]; if (!by.has(col)) by.set(col, []); by.get(col).push(d); }
      for (const [col, arr] of by) { c.fillStyle = col; c.beginPath(); for (const [x, y, s, w] of arr) ell(x, y, s, w * f + (k ? 0 : 0.6)); c.fill(); }
    }
    this.dirty = true;
  }
  // cover every remaining gap (used by the finale)
  fillAll() {
    const c = this.ctx, st = this.pal[0];
    c.fillStyle = st[1];
    for (let k = 0; k < MW * MH; k++) if (!this.mask[k]) {
      const i = k % MW, j = floor(k / MW), s = max(0.05, this.rowW[j]);
      c.fillRect((i - 0.5) * TW / MW, (j - 0.5) * TH / MH, TW / MW * 2 / min(1, s * 3), TH / MH * 2);
      this.mask[k] = 1; this.cov += this.rowW[j];
    }
    this.cov = this.total; this.dirty = true;
  }
}

// ---------- small model kit ----------
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
const T = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => {
  g = g.toNonIndexed ? g : g; g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); if (s !== 1) g.scale(s, s, s); g.translate(x, y, z);
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  return g.index ? g.toNonIndexed() : g;
};
const M = (...gs) => mergeGeometries(gs);
const box = (w, h, d, r = 0) => (r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d));
const cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
const sph = (r, n = 12) => new THREE.SphereGeometry(r, n, n * 0.75 | 0);
function prep(g) {
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  return g.index ? g.toNonIndexed() : g;
}
// a gift bow that reads from any angle: four flat ribbon loops in a rosette, a knot and two tails (Y = surface normal)
function bowGeo(s = 1) {
  const parts = [];
  for (let k = 0; k < 4; k++) {
    const g = new THREE.TorusGeometry(0.05, 0.013, 8, 22);
    g.scale(1, 0.6, 0.45); g.translate(0.05, 0, 0); g.rotateZ(0.6); g.translate(0, 0.01, 0); g.rotateY(k * PI / 2 + PI / 4);
    parts.push(prep(g));
  }
  const knot = sph(0.026, 12); knot.scale(1, 0.8, 1); knot.translate(0, 0.03, 0); parts.push(prep(knot));
  for (const a of [0.35, PI - 0.25]) { const t = box(0.11, 0.006, 0.03); t.translate(0.06, 0.004, 0); t.rotateY(a); parts.push(prep(t)); }
  const g = mergeGeometries(parts); g.scale(s, s, s); return g;
}
function helperKit() {
  const red = '#e23b4e', green = '#2fa35a', gold = '#f3c33c', brown = '#8a5a3c', dark = '#4a3226', skin = '#ffd2b0', white = '#fffaf2';
  return [
    { R: 1.32, tilt: 0.5, w: 0.5, max: 8, s: 0.95, parts: [
      [M(T(cyl(0.012, 0.045, 0.1, 10), 0, 0.05), T(box(0.03, 0.012, 0.05), 0, 0.03, 0)), green],
      [T(sph(0.032), 0, 0.125), skin],
      [M(T(cyl(0, 0.033, 0.08, 10), 0, 0.18, 0, 0, 0, -0.35)), red],
      [M(T(sph(0.013, 8), 0.03, 0.215), T(cyl(0.035, 0.035, 0.012, 12), 0, 0.148)), white]] },
    { R: 1.5, tilt: -0.35, w: 0.42, max: 8, s: 1.05, parts: [
      [M(T(box(0.16, 0.075, 0.075, 0.03), 0, 0.09), T(box(0.055, 0.06, 0.05, 0.02), 0.1, 0.15), T(box(0.025, 0.06, 0.03), 0.075, 0.12, 0, 0, 0, -0.5)), brown],
      [M(...[[0.055, 0.03], [0.055, -0.03], [-0.055, 0.03], [-0.055, -0.03]].map(([x, z]) => T(cyl(0.01, 0.009, 0.075, 6), x, 0.035, z)),
        T(cyl(0.005, 0.006, 0.07, 5), 0.1, 0.2, 0.018, 0.3, 0, 0.3), T(cyl(0.005, 0.006, 0.07, 5), 0.1, 0.2, -0.018, -0.3, 0, 0.3),
        T(cyl(0.004, 0.005, 0.035, 5), 0.112, 0.22, 0.035, 1.2, 0, 0), T(cyl(0.004, 0.005, 0.035, 5), 0.112, 0.22, -0.035, -1.2, 0, 0)), dark],
      [T(sph(0.014, 8), 0.13, 0.15), red, { emissive: '#ff2a2a', emissiveIntensity: 0.6 }],
      [T(box(0.16, 0.012, 0.08), 0, 0.13, 0), gold]] },
    { R: 1.68, tilt: 0.9, w: 0.33, max: 6, s: 1.1, parts: [
      [M(T(cyl(0.035, 0.04, 0.03, 14), 0, 0.03, 0.045, PI / 2), T(cyl(0.035, 0.04, 0.03, 14), 0, 0.03, -0.045, PI / 2)), dark],
      [M(T(cyl(0.032, 0.042, 0.16, 14), 0.03, 0.085, 0, 0, 0, -1.0), T(sph(0.045, 12), -0.03, 0.05)), '#5a6b8a', { metalness: 0.5, roughness: 0.35 }],
      [T(bowGeo(0.9), 0.1, 0.16, 0, 0, PI / 2), red]] },
    { R: 1.88, tilt: -0.75, w: 0.27, max: 6, s: 1.1, parts: [
      [M(T(box(0.2, 0.07, 0.11, 0.025), 0, 0.075), T(box(0.05, 0.08, 0.11, 0.02), -0.085, 0.12)), red],
      [M(T(box(0.24, 0.012, 0.012), 0.01, 0.025, 0.045), T(box(0.24, 0.012, 0.012), 0.01, 0.025, -0.045), T(new THREE.TorusGeometry(0.03, 0.006, 6, 10, PI), 0.13, 0.055, 0.045, 0, 0, -PI / 2), T(new THREE.TorusGeometry(0.03, 0.006, 6, 10, PI), 0.13, 0.055, -0.045, 0, 0, -PI / 2)), gold, { metalness: 0.6, roughness: 0.3 }],
      [M(T(box(0.06, 0.06, 0.06, 0.008), 0.02, 0.14), T(box(0.045, 0.045, 0.045, 0.008), 0.065, 0.13, 0.02, 0, 0.5)), green],
      [M(T(box(0.064, 0.064, 0.014), 0.02, 0.14), T(box(0.014, 0.064, 0.064), 0.02, 0.14)), gold]] },
    { R: 2.2, tilt: 0.25, w: 0.18, max: 3, s: 1.1, spin: 1, parts: [
      [T(cyl(0.11, 0.11, 0.22, 24), 0, 0.2, 0, PI / 2), '#e8304a'],
      [M(T(cyl(0.2, 0.2, 0.025, 24), 0, 0.2, 0.12, PI / 2), T(cyl(0.2, 0.2, 0.025, 24), 0, 0.2, -0.12, PI / 2)), '#c98a4a'],
      [T(box(0.226, 0.03, 0.03), 0, 0.2, 0, 0, PI / 2), '#fff3f0']] },
    { R: 2.55, tilt: -0.5, w: 0.62, max: 4, s: 1.1, parts: [
      [T(new THREE.IcosahedronGeometry(0.07, 1), 0, 0.1), '#dff6ff', { emissive: '#9fdcff', emissiveIntensity: 1.2 }],
      [T(cyl(0.06, 0.0, 0.45, 12), -0.25, 0.1, 0, 0, 0, -PI / 2), '#ffd6f0', { transparent: true, opacity: 0.55, emissive: '#ff8fd0', emissiveIntensity: 0.8, depthWrite: false }],
      [T(box(0.5, 0.008, 0.04), -0.32, 0.1, 0.0, 0.4, 0, 0), '#f3c33c', { emissive: '#f3c33c', emissiveIntensity: 0.3 }]] },
  ];
}

// ---------- world ----------
export function createWorld(canvas, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const sky = newCanvas(); sky.width = 4; sky.height = 256;
  { const c = sky.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#070b24'); g.addColorStop(0.55, '#1a1744'); g.addColorStop(1, '#3d2263'); c.fillStyle = g; c.fillRect(0, 0, 4, 256); }
  scene.background = new THREE.CanvasTexture(sky); scene.background.colorSpace = THREE.SRGBColorSpace;
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
  scene.add(new THREE.HemisphereLight('#9aa8ff', '#2a1838', 0.9));
  const sun = new THREE.DirectionalLight('#fff1dc', 2.6); sun.position.set(3.5, 2.5, 4);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 14 }); sun.shadow.bias = -0.002; sun.shadow.radius = 3;
  scene.add(sun);

  // stars
  { const n = 900, p = new Float32Array(n * 3), col = new Float32Array(n * 3), r = rng(9);
    for (let i = 0; i < n; i++) { const v = V3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(60 + r() * 20); p.set([v.x, v.y, v.z], i * 3); const w = 0.7 + r() * 0.3; col.set([w, w, 0.85 + r() * 0.15], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 0.35, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false }))); }

  // glow behind the Moon
  const gl = newCanvas(); gl.width = gl.height = 128;
  { const c = gl.getContext('2d'), g = c.createRadialGradient(64, 64, 20, 64, 64, 64); g.addColorStop(0, 'rgba(190,180,255,.55)'); g.addColorStop(0.5, 'rgba(150,120,255,.18)'); g.addColorStop(1, 'rgba(120,80,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }
  const glowT = new THREE.CanvasTexture(gl); glowT.colorSpace = THREE.SRGBColorSpace;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.set(3.6, 3.6, 1); glow.renderOrder = -1; scene.add(glow);

  // Earth (small, lower left, far behind)
  const ec = newCanvas(); ec.width = 256; ec.height = 128;
  { const c = ec.getContext('2d'), r = rng(5); c.fillStyle = '#2a6fd6'; c.fillRect(0, 0, 256, 128);
    c.fillStyle = '#3fae5a'; for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(r() * 256, 25 + r() * 78, 8 + r() * 22, 5 + r() * 14, r() * 3, 0, TAU); c.fill(); }
    c.fillStyle = '#f4f8ff'; c.fillRect(0, 0, 256, 9); c.fillRect(0, 119, 256, 9);
    c.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 30; i++) { c.beginPath(); c.ellipse(r() * 256, r() * 128, 6 + r() * 18, 2 + r() * 3, 0, 0, TAU); c.fill(); } }
  const et = new THREE.CanvasTexture(ec); et.colorSpace = THREE.SRGBColorSpace;
  const earth = new THREE.Mesh(sph(1, 40), mat('#ffffff', { map: et, roughness: 0.7 }));
  earth.scale.setScalar(0.9); earth.position.set(-5.5, -3.2, -9); scene.add(earth);

  // the Moon
  const painter = new Painter();
  const moonPivot = new THREE.Group(); scene.add(moonPivot);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), mat('#ffffff', { map: painter.tex, roughness: 0.82 }));
  moon.receiveShadow = true; moonPivot.add(moon); moon.rotation.x = 0.25;

  // milestone bows pinned on the Moon
  const bows = new THREE.InstancedMesh(bowGeo(1.8), mat("#ffffff", { roughness: 0.4 }), 24);
  bows.count = 0; bows.castShadow = true; moon.add(bows);
  const bowAnim = [];
  function addBow(color, dir) {
    const i = bows.count; if (i >= 24) return;
    dir = dir || V3(random() - 0.5, random() - 0.5, random() - 0.5).normalize();
    bows.count++; bows.setColorAt(i, new THREE.Color(color));
    bowAnim.push({ i, dir, t: 0 }); bows.instanceColor.needsUpdate = true;
  }
  function placeBow(a, s) {
    const y = a.dir, x = V3(0, 1, 0).cross(y); if (x.lengthSq() < 1e-4) x.set(1, 0, 0); x.normalize();
    const z = x.clone().cross(y), m = new THREE.Matrix4().makeBasis(x, y, z);
    m.scale(V3(s, s, s)); m.setPosition(y.clone().multiplyScalar(1.0)); bows.setMatrixAt(a.i, m); bows.instanceMatrix.needsUpdate = true;
  }

  // big finale bow (sits on top of the Moon, does not spin)
  const big = new THREE.Group(); big.visible = false; moonPivot.add(big);
  { const red = mat('#e23b4e', { roughness: 0.35, emissive: '#400010' }), gold = mat('#f3c33c', { roughness: 0.3, metalness: 0.4 });
    const b = new THREE.Mesh(bowGeo(6), red); b.position.y = 1.06; b.castShadow = true; big.add(b);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.012, 0.03, 8, 96), gold); ring.rotation.y = PI / 2; big.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.012, 0.03, 8, 96), gold); ring2.rotation.x = PI / 2; big.add(ring2); }

  // animated ribbon laps (pool)
  const stripe = newCanvas(); stripe.width = 64; stripe.height = 16;
  { const c = stripe.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 16); c.fillStyle = '#ddd'; for (let x = -16; x < 64; x += 16) { c.beginPath(); c.moveTo(x, 16); c.lineTo(x + 8, 0); c.lineTo(x + 16, 0); c.lineTo(x + 8, 16); c.fill(); } c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 0, 64, 2); c.fillRect(0, 14, 64, 2); }
  const stT = new THREE.CanvasTexture(stripe); stT.wrapS = THREE.RepeatWrapping; stT.colorSpace = THREE.SRGBColorSpace;
  const SEG = 128;
  function ringGeo() {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= SEG; i++) { const a = i / SEG * TAU, r = 1.03; pos.push(r * cos(a), r * sin(a), -0.045, r * cos(a), r * sin(a), 0.045); uv.push(i / SEG * 40, 0, i / SEG * 40, 1); }
    for (let i = 0; i < SEG; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const laps = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(ringGeo(), mat('#ffffff', { map: stT, side: THREE.DoubleSide, transparent: true, roughness: 0.35, emissive: '#000000' }));
    m.visible = false; m.userData.t = 9; moon.add(m); laps.push(m);
  }
  let lapI = 0;
  function playLap(u, v, color) {
    const m = laps[lapI++ % laps.length];
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, v, u.clone().cross(v)));
    m.material.color.set(color); m.material.emissive.set(color).multiplyScalar(0.25); m.material.opacity = 1;
    m.userData.t = 0; m.visible = true; m.scale.setScalar(1.06);
  }

  // helpers in orbit
  const kit = helperKit(), helpers = [];
  kit.forEach((h, ti) => {
    const meshes = h.parts.map(([g, c, o]) => { const im = new THREE.InstancedMesh(g, mat(c, o || {}), h.max); im.count = 0; im.castShadow = !(o && o.transparent); im.frustumCulled = false; scene.add(im); return im; });
    const axis = V3(sin(h.tilt), cos(h.tilt), 0.3 * sin(ti * 2.1)).normalize();
    const u = V3(0, 0, 1).cross(axis).normalize(), v = axis.clone().cross(u);
    helpers.push({ ...h, meshes, n: 0, axis, u, v, ph: ti * 1.3 });
  });
  function setHelpers(counts) { helpers.forEach((h, i) => { h.n = min(h.max, counts[i] > 0 ? 1 + floor(Math.log2(counts[i]) * 1.4) : 0); h.meshes.forEach((m) => (m.count = h.n)); }); }
  const _m = new THREE.Matrix4(), _p = V3(), _f = V3(), _x = V3(), _z = V3(), _s = V3();
  function updHelpers(t, dt) {
    for (const h of helpers) {
      if (!h.n) continue;
      for (let k = 0; k < h.n; k++) {
        const a = h.ph + t * h.w + k * TAU / h.n, bob = 0.03 * sin(t * 2 + k);
        _p.copy(h.u).multiplyScalar(cos(a)).addScaledVector(h.v, sin(a)).multiplyScalar(h.R + bob);
        _f.copy(h.u).multiplyScalar(-sin(a)).addScaledVector(h.v, cos(a)).normalize();
        const up = _p.clone().normalize();
        _z.copy(_f).cross(up).normalize(); _x.copy(_f);
        _m.makeBasis(_x, up, _z); _s.setScalar(h.s); _m.scale(_s);
        if (h.spin) _m.multiply(new THREE.Matrix4().makeRotationZ(-t * 2));
        _m.setPosition(_p);
        h.meshes.forEach((m) => m.setMatrixAt(k, _m));
      }
      h.meshes.forEach((m) => (m.instanceMatrix.needsUpdate = true));
    }
  }

  // particles (sparkles / confetti)
  const PN = 500, pp = new Float32Array(PN * 3), pc = new Float32Array(PN * 3), pv = new Float32Array(PN * 3), pl = new Float32Array(PN);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  const sp = newCanvas(); sp.width = sp.height = 32;
  { const c = sp.getContext('2d'), g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); }
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.09, map: new THREE.CanvasTexture(sp), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false; scene.add(pts); let pi = 0;
  for (let i = 0; i < PN; i++) pp[i * 3 + 1] = -999;
  const _c = new THREE.Color();
  function burst(pos, n, colors, speed = 1.2) {
    if (opts.reduced()) n = Math.ceil(n / 3);
    for (let j = 0; j < n; j++) {
      const i = pi++ % PN; _c.set(colors[j % colors.length]);
      pp.set([pos.x, pos.y, pos.z], i * 3); pc.set([_c.r, _c.g, _c.b], i * 3);
      const d = V3(random() - 0.5, random() - 0.5, random() - 0.5).normalize().multiplyScalar(speed * (0.3 + random()));
      pv.set([d.x, d.y, d.z], i * 3); pl[i] = 0.6 + random() * 0.8;
    }
  }
  function updParticles(dt) {
    for (let i = 0; i < PN; i++) {
      if (pl[i] <= 0) continue;
      pl[i] -= dt; if (pl[i] <= 0) { pp[i * 3 + 1] = -999; continue; }
      for (let k = 0; k < 3; k++) { pp[i * 3 + k] += pv[i * 3 + k] * dt; pv[i * 3 + k] *= 0.96; }
      pv[i * 3 + 1] -= 0.4 * dt;
    }
    pg.attributes.position.needsUpdate = true;
  }

  // camera layout: keep the Moon centred in the free rectangle (not under the HUD / shop)
  let L = { w: 1, h: 1, cx: 0.5, cy: 0.5, r: 100 }, zoom = 1, zoomTo = 1, squash = 0, lastUp = 0;
  function layout(w, h, rect) {
    renderer.setSize(w, h, false); camera.aspect = w / h;
    L = { w, h, cx: rect.x + rect.w / 2, cy: rect.y + rect.h / 2, r: max(60, 0.4 * min(rect.w, rect.h)) };
    camera.setViewOffset(w, h, w / 2 - L.cx, h / 2 - L.cy, w, h); camera.updateProjectionMatrix();
  }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(x, y) { // screen px -> point on Moon (Moon-local unit vector) or null
    ndc.set(x / L.w * 2 - 1, -(y / L.h) * 2 + 1); ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(moon, false)[0];
    return hit ? moon.worldToLocal(hit.point.clone()).normalize() : null;
  }
  function toLocalDir(dx, dy) { // a screen-space swipe direction -> world direction -> Moon-local
    const r = V3().setFromMatrixColumn(camera.matrixWorld, 0), u = V3().setFromMatrixColumn(camera.matrixWorld, 1);
    const d = r.multiplyScalar(dx).addScaledVector(u, -dy);
    return d.applyQuaternion(moon.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
  }
  function front() { // the Moon point facing the camera, Moon-local
    return moon.worldToLocal(camera.position.clone().normalize().add(V3(random() - 0.5, random() - 0.5, 0).multiplyScalar(0.8))).normalize();
  }
  function project(v) { const p = v.clone().project(camera); return [(p.x + 1) / 2 * L.w, (1 - p.y) / 2 * L.h]; }
  const worldOf = (local) => moon.localToWorld(local.clone().multiplyScalar(1.05));

  let bigT = -1;
  function update(dt, t) {
    moon.rotation.y += dt * 0.06;
    zoom += (zoomTo - zoom) * min(1, dt * 1.5);
    const dist = (L.h / 2) / (L.r * Math.tan(camera.fov * PI / 360)) * zoom;
    camera.position.set(0, 0.25 * zoom - 0.25, dist); camera.lookAt(0, 0.35 * (zoom - 1), 0);
    squash = max(0, squash - dt * 5);
    const s = 1 + (opts.reduced() ? 0 : 0.035 * sin(squash * PI));
    moonPivot.scale.set(s, 2 - s, s);
    for (const m of laps) {
      if (!m.visible) continue;
      m.userData.t += dt; const k = m.userData.t;
      m.geometry.setDrawRange(0, Math.ceil(min(1, k / 0.45) ** 0.6 * SEG) * 6);
      m.scale.setScalar(1.06 - 0.06 * min(1, k / 0.45));
      if (k > 0.6) m.material.opacity = max(0, 1 - (k - 0.6) / 0.5);
      if (k > 1.1) m.visible = false;
    }
    for (const a of bowAnim) if (a.t < 1) { a.t = min(1, a.t + dt * 1.6); const e = 1 + 2.2 * (a.t - 1) ** 3 + 1.2 * (a.t - 1) ** 2; placeBow(a, max(0.01, e)); }
    if (bigT >= 0 && bigT < 1) { bigT = min(1, bigT + dt * 0.6); big.scale.setScalar(max(0.01, 1 - cos(bigT * PI * 3) * (1 - bigT) ** 2)); }
    earth.rotation.y += dt * 0.1;
    updHelpers(t, dt); updParticles(dt);
    if (painter.dirty && t - lastUp > 0.1) { painter.tex.needsUpdate = true; painter.dirty = false; lastUp = t; }
    renderer.render(scene, camera);
  }
  return {
    renderer, scene, camera, painter, moon, layout, pick, toLocalDir, front, project, worldOf, playLap, burst, addBow, setHelpers, update,
    squash() { squash = 1; },
    setZoom(z) { zoomTo = z; },
    finale(on) { big.visible = on; bigT = on ? 0 : -1; if (!on) big.scale.setScalar(1); },
    clearBows() { bows.count = 0; bowAnim.length = 0; },
    setPalette(i, ms = 0) { painter.pal = PALS[i % PALS.length].concat(EXTRA.slice(0, ms)); painter.newest = ms ? EXTRA[(ms - 1) % EXTRA.length] : null; },
    moonScreen() { return [L.cx, L.cy]; },
    moonRadiusPx() { return L.r / zoom; },
  };
}
