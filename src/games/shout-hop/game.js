/* Shout Hop — voice-controlled 3D side-scroller (CozyPlay).
 * Debug / QA API on window.__game:
 *   state          'loading'|'title'|'calibrate'|'playing'|'paused'|'dying'|'won'|'lost'
 *   start()        skip title -> play the current level in tap mode
 *   startLevel(i)  play level i (0-based, 0..35); startDaily() plays today's daily course
 *   setVolume(v)   inject voice volume 0..1 (null = off). >0.15 walks, >0.4 jumps (louder = higher)
 *   walk(bool)     hold / release walk;  tapJump(p) jump with power 0..1 (like a charged tap)
 *   autoplay(bool) built-in bot plays the level with tap-style jumps
 *   debugWin() / debugFail() / stats()
 * v2: tap-mode charge slows Pip to 30% and stops him at the ledge (levels.js step(..., hold)); checkpoints are free.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Ads } from '../_shared/ads.js';
import { LB } from '../_shared/leaderboard.js';
import * as L from './levels.js';
import { ensure, Sfx, Mic } from './audio.js';
import { createDaily } from '../_shared/daily.js';
import { nextGoal } from '../_shared/nextgoal.js';

const { sin, cos, max, min, abs, PI } = Math;
const SLUG = 'shout-hop', KEY = 'cozyplay.' + SLUG, URL_ = `https://cozyplay-games.pages.dev/${SLUG}/`;
const $ = (id) => document.getElementById(id);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (a, b) => a + (b - a) * Math.random();
const cl = (v, a, b) => max(a, min(b, v));

// ---------- save ----------
const S = Object.assign({ un: 0, st: [], coins: 0, hats: [0], hat: 0, snd: 1, mus: 0, mode: 'tap', cal: null, bl: 0, bh: 0, ach: [], tut: 0, falls: 0, sd: 0, sk: 0, dd: {}, pb: {} }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable */ } };
// v2 shared daily kit: UTC day, forgiving streak (any level win counts; migrates sk/sd once), labels, share line.
// sk/sd stay in the save for older builds but are no longer written.
const DL = createDaily(SLUG); let NG = null;
const totalStars = () => S.st.reduce((a, b) => a + (b || 0), 0);
const RANKS = [[0, 'Bronze'], [15, 'Silver'], [35, 'Gold'], [60, 'Platinum'], [90, 'Diamond']];
const rank = () => RANKS.filter((r) => totalStars() >= r[0]).pop()[1];
const shoutTitle = (db) => db < 70 ? 'Whisperer' : db < 80 ? 'Chatterbox' : db < 90 ? 'Loudmouth' : db < 98 ? 'Foghorn' : 'Thunder Beak';
const dbOfLvl = (l) => Math.round(40 + l * 0.65);

// ---------- renderer / scene ----------
const canvas = $('c');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); if (!renderer.getContext()) renderer = null; } catch (e) { renderer = null; }
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 260);
if (renderer) {
  renderer.setPixelRatio(min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
}
const hemi = new THREE.HemisphereLight(0xdff4ff, 0x9b8a6a, 1.5); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2dc, 2.4);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 14, bottom: -14, near: 1, far: 60 });
sun.shadow.bias = -0.0005; scene.add(sun, sun.target);

const WORLDS = [
  { name: 'Meadow Isles', sky: ['#4cb8ff', '#a8e2ff', '#fff1cf'], fog: 0xc6ebff, grass: 0x7ed957, dirt: 0xa0704f, rock: 0x7d5a46, sea: 0x22c3d6, deco: [0xff7aa8, 0xffe066, 0xffffff], tree: 0x4fbf5a, mush: 0xff4d5e, splash: 1 },
  { name: 'Cotton Clouds', sky: ['#7d8cff', '#cdbfff', '#ffe0f0'], fog: 0xe2d8ff, grass: 0xffe3f1, dirt: 0xb9a6f5, rock: 0x9d8ae6, sea: 0xf4eeff, deco: [0x7ee0c9, 0xff9ecb, 0xfff3a0], tree: 0xff8fc7, mush: 0x9b6dff, splash: 0 },
  { name: 'Sunset Lagoon', sky: ['#ff7a6b', '#ffb98a', '#ffe7b0'], fog: 0xffcfa6, grass: 0xf3d27a, dirt: 0xd5895a, rock: 0xa9664a, sea: 0x2b9fc6, deco: [0xff6b6b, 0xffffff, 0xffb84d], tree: 0x3fbf6a, mush: 0xff8a2b, splash: 1 },
];
const skyCv = document.createElement('canvas'); skyCv.width = 2; skyCv.height = 256;
const skyTex = new THREE.CanvasTexture(skyCv); skyTex.colorSpace = THREE.SRGBColorSpace;
scene.background = skyTex; scene.fog = new THREE.Fog(0xc6ebff, 40, 150);

// ---------- geometry helpers ----------
const VC = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
const tc = new THREE.Color();
function part(g, c, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
  g = g.index ? g.toNonIndexed() : g;
  g.scale(sx, sy, sz); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z);
  const n = g.attributes.position.count, a = new Float32Array(n * 3); tc.set(c);
  for (let i = 0; i < n; i++) { a[i * 3] = tc.r; a[i * 3 + 1] = tc.g; a[i * 3 + 2] = tc.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const mesh = (parts, mat = VC, shadow = true) => { const m = new THREE.Mesh(mergeGeometries(parts), mat); m.castShadow = shadow; m.receiveShadow = true; return m; };
const Sph = (r = 1, w = 12, h = 9) => new THREE.SphereGeometry(r, w, h);
const Cyl = (a, b, h, s = 10) => new THREE.CylinderGeometry(a, b, h, s);
const Cone = (r, h, s = 8) => new THREE.ConeGeometry(r, h, s);
const Tor = (a, b, c, d) => new THREE.TorusGeometry(a, b, c, d);

// ---------- environment ----------
const clouds = new THREE.InstancedMesh(Sph(1, 12, 8), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xc8d2f2, emissiveIntensity: 0.75 }), 300);
clouds.frustumCulled = false; scene.add(clouds);
{
  const d = new THREE.Object3D(); let n = 0;
  for (let c = 0; c < 62 && n < 294; c++) {
    const fg = c % 6 === 0, x = -40 + c * 5.4 + rnd(-2, 2), z = fg ? rnd(5, 8) : rnd(-55, -16), y = fg ? rnd(-4.6, -3.6) : rnd(-1, 16), s = fg ? rnd(0.7, 1.1) : rnd(1.4, 3);
    for (let k = 0; k < 5; k++) { d.position.set(x + (k - 2) * s * 0.9, y + (k % 2 ? 0.4 : 0) * s, z + rnd(-0.5, 0.5)); d.scale.set(s * rnd(0.8, 1.2), s * rnd(0.6, 0.9), s * 0.8); d.updateMatrix(); clouds.setMatrixAt(n++, d.matrix); }
  }
  clouds.count = n;
}
const waterGeo = new THREE.PlaneGeometry(320, 120, 80, 24); waterGeo.rotateX(-PI / 2);
const water = new THREE.Mesh(waterGeo, new THREE.MeshStandardMaterial({ color: 0x22c3d6, roughness: 0.25, metalness: 0.1, flatShading: true, transparent: true, opacity: 0.94 }));
water.position.set(0, -4.6, -30); water.receiveShadow = true; scene.add(water);
const wBase = Float32Array.from(waterGeo.attributes.position.array);
const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(7, 32), new THREE.MeshBasicMaterial({ color: 0xfffbe6, fog: false, toneMapped: false }));
const halo = new THREE.Mesh(new THREE.CircleGeometry(13, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, opacity: 0.25 }));
sunDisc.add(halo); halo.position.z = -0.1; scene.add(sunDisc);
let far = null;
function buildFar(W) {
  if (far) { scene.remove(far); far.geometry.dispose(); }
  const ps = [];
  for (let i = 0; i < 16; i++) {
    const x = -40 + i * 19 + rnd(-5, 5), y = rnd(-1, 9), z = rnd(-75, -42), s = rnd(2.5, 5);
    ps.push(part(Sph(1, 10, 6), W.grass, x, y, z, s * 1.3, s * 0.35, s), part(Cone(1, 1, 7), W.rock, x, y - s * 0.9, z, s * 1.1, s * 1.6, s, PI));
    if (i % 2) ps.push(part(Sph(1, 8, 6), W.tree, x + s * 0.3, y + s * 0.6, z, s * 0.4));
  }
  far = mesh(ps, VC, false); far.receiveShadow = false; scene.add(far);
}

// ---------- character: "Pip", a fluffy chick with a megaphone beak ----------
const pip = new THREE.Group(), sq = new THREE.Group(), body = new THREE.Group();
pip.add(sq); sq.add(body); body.position.y = 0.5;
const YEL = 0xffd447, ORG = 0xff8a2b;
body.add(mesh([
  part(Sph(0.5, 20, 16), YEL, 0, 0, 0, 1, 0.95, 1), part(Sph(0.36, 16, 12), 0xfff1b8, 0.2, -0.1, 0, 0.6, 0.9, 1),
  part(Sph(0.12), YEL, -0.05, 0.5, 0, 1, 1.3, 1, 0, 0, 0.4), part(Sph(0.09), YEL, -0.14, 0.47, 0.04, 1, 1.3, 1, 0, 0, 0.9), part(Sph(0.08), YEL, 0.05, 0.48, -0.05, 1, 1.2, 1, 0, 0, -0.3),
  part(Sph(0.08), 0xff9fb2, 0.33, -0.02, 0.33, 1, 0.6, 0.4, 0, -0.8), part(Sph(0.08), 0xff9fb2, 0.33, -0.02, -0.33, 1, 0.6, 0.4, 0, 0.8),
  part(Tor(0.44, 0.08, 8, 24), 0x4cc9f0, 0, -0.24, 0, 1, 1, 1, PI / 2), part(new RoundedBoxGeometry(0.14, 0.34, 0.06, 2, 0.03), 0x4cc9f0, -0.38, -0.42, 0.22, 1, 1, 1, 0, 0, -0.3),
  part(Sph(0.13, 10, 8), 0x7a1c2c, 0.42, 0.0, 0),
]));
const eyes = mesh([0.2, -0.2].flatMap((z) => [part(Sph(0.12), 0xffffff, 0.37, 0.16, z, 0.7, 1.1, 1), part(Sph(0.07), 0x1d1d2b, 0.44, 0.16, z * 1.08, 0.6, 1.1, 1), part(Sph(0.025), 0xffffff, 0.48, 0.2, z * 1.08 + 0.02)]), VC, false);
const eyeP = new THREE.Group(); eyeP.position.set(0.37, 0.16, 0); eyes.position.set(-0.37, -0.16, 0); eyeP.add(eyes); body.add(eyeP);
const beakM = new THREE.MeshStandardMaterial({ color: ORG, roughness: 0.5, side: THREE.DoubleSide });
const beakG = (s) => { const g = new THREE.CylinderGeometry(0.27, 0.1, 0.42, 18, 1, true, s, PI); g.rotateZ(-PI / 2); g.translate(0.21, 0, 0); return g; };
const upper = new THREE.Mesh(beakG(PI), beakM), jaw = new THREE.Mesh(beakG(0), beakM);
upper.position.set(0.4, 0.0, 0); jaw.position.set(0.4, 0.0, 0); upper.castShadow = jaw.castShadow = true; body.add(upper, jaw);
const wingG = () => part(Sph(0.2, 10, 8), 0xffc21f, 0, -0.12, 0, 1.1, 1.5, 0.45);
const wings = [1, -1].map((s) => { const w = mesh([wingG()]); w.position.set(-0.05, 0.02, 0.46 * s); body.add(w); return w; });
const feet = [1, -1].map((s) => { const f = mesh([part(new RoundedBoxGeometry(0.26, 0.08, 0.16, 2, 0.03), ORG, 0.06, 0.04, 0), part(Cyl(0.03, 0.03, 0.12, 6), ORG, 0, 0.12, 0)]); f.position.set(0, 0, 0.17 * s); sq.add(f); return f; });
const hatSlot = new THREE.Group(); hatSlot.position.set(-0.02, 0.43, 0); body.add(hatSlot);
pip.traverse((o) => { if (o.isMesh) o.castShadow = true; });
pip.scale.setScalar(1.15); scene.add(pip);

const HATS = [
  ['No hat', 0], ['Party Cone', 25], ['Daisy', 40], ['Cozy Beanie', 60], ['Chef Puff', 80],
  ['Top Hat', 120], ['Viking', 160], ['Propeller', 200], ['Crown', 280], ['Halo', 400],
];
let prop = null;
function makeHat(id) {
  const P = [];
  prop = null;
  if (id === 1) P.push(part(Cone(0.2, 0.5, 16), 0xff5d8f, 0, 0.25, 0, 1, 1, 1, 0, 0, 0.15), part(Sph(0.08), 0xffe066, -0.07, 0.5, 0));
  if (id === 2) { P.push(part(Sph(0.08), 0xffd447, 0, 0.06, 0.25)); for (let i = 0; i < 6; i++) P.push(part(Sph(0.08), 0xffffff, cos(i) * 0.12, 0.06, 0.25 + sin(i) * 0.12, 1, 0.5, 1)); }
  if (id === 3) P.push(part(new THREE.SphereGeometry(0.3, 16, 10, 0, PI * 2, 0, PI / 2), 0x4c6fff, 0, -0.02, 0, 1, 0.75, 1), part(Tor(0.29, 0.06, 8, 20), 0xffffff, 0, 0.02, 0, 1, 1, 1, PI / 2), part(Sph(0.1), 0xffffff, 0, 0.27, 0));
  if (id === 4) P.push(part(Cyl(0.2, 0.2, 0.22, 16), 0xffffff, 0, 0.11, 0), part(Sph(0.24, 12, 8), 0xffffff, 0, 0.3, 0, 1, 0.6, 1), part(Sph(0.13, 10, 8), 0xffffff, 0.12, 0.33, 0.1), part(Sph(0.13, 10, 8), 0xffffff, -0.12, 0.33, -0.1));
  if (id === 5) P.push(part(Cyl(0.36, 0.36, 0.04, 20), 0x23232f, 0, 0.02, 0), part(Cyl(0.22, 0.22, 0.42, 20), 0x23232f, 0, 0.23, 0), part(Cyl(0.225, 0.225, 0.08, 20), 0xff4d5e, 0, 0.09, 0));
  if (id === 6) P.push(part(Sph(0.3, 16, 10), 0x9aa3b5, 0, 0, 0, 1, 0.7, 1), part(Cone(0.07, 0.36, 8), 0xfff1cf, 0, 0.2, 0.33, 1, 1, 1, 0.9), part(Cone(0.07, 0.36, 8), 0xfff1cf, 0, 0.2, -0.33, 1, 1, 1, -0.9), part(Tor(0.29, 0.04, 6, 20), 0xc9a25a, 0, 0.02, 0, 1, 1, 1, PI / 2));
  if (id === 7) P.push(part(Sph(0.28, 16, 10), 0xff5d5d, 0, 0, 0, 1, 0.6, 1), part(Sph(0.12), 0x3cc9ff, 0, 0.12, 0.2, 1, 0.5, 1), part(Cyl(0.02, 0.02, 0.18, 6), 0x555555, 0, 0.24, 0));
  if (id === 8) { P.push(part(Cyl(0.25, 0.22, 0.2, 16), 0xffc83d, 0, 0.1, 0)); for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; P.push(part(Cone(0.06, 0.16, 6), 0xffc83d, cos(a) * 0.22, 0.27, sin(a) * 0.22), part(Sph(0.035), [0xff4d5e, 0x3cc9ff, 0x7ed957][i % 3], cos(a) * 0.245, 0.1, sin(a) * 0.245)); } }
  if (id === 9) P.push(part(Tor(0.26, 0.04, 8, 28), 0xffe066, 0, 0.32, 0, 1, 1, 1, PI / 2));
  if (!P.length) return null;
  const m = mesh(P, id === 9 ? new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xffc800, emissiveIntensity: 0.8 }) : VC);
  if (id === 7) { prop = mesh([part(new RoundedBoxGeometry(0.5, 0.02, 0.08, 1, 0.01), 0xffe066)]); prop.position.y = 0.33; m.add(prop); }
  return m;
}
function wearHat(id) { hatSlot.children.slice().forEach((c) => { hatSlot.remove(c); c.traverse((o) => o.geometry && o.geometry.dispose()); }); const h = makeHat(id); if (h) hatSlot.add(h); }

// ---------- particles ----------
const dummy = new THREE.Object3D(), ZM = new THREE.Matrix4().makeScale(0, 0, 0);
function pool(geo, mat, n) {
  const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const ps = []; for (let i = 0; i < n; i++) { ps.push({ l: 0, m: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), sp: 0, s: 1, g: 0, dr: 0, gr: 0, a: 1 }); m.setMatrixAt(i, ZM); m.setColorAt(i, tc.set(0xffffff)); }
  scene.add(m); return { m, ps, i: 0 };
}
const puffs = pool(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ flatShading: true }), 220);
const flats = pool(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), 200);
const PM = RM ? 0.4 : 1;
function emit(P, x, y, z, vx, vy, vz, life, size, color, o = {}) {
  P.i = (P.i + 1) % P.ps.length; const q = P.ps[P.i];
  q.p.set(x, y, z); q.v.set(vx, vy, vz); q.l = q.m = life; q.s = size; q.g = o.g || 0; q.dr = o.dr || 0; q.gr = o.gr || 0; q.a = o.a || 1; q.sp = o.sp || 0;
  q.r.set(rnd(0, 6), rnd(0, 6), rnd(0, 6));
  P.m.setColorAt(P.i, tc.set(color)); P.m.instanceColor.needsUpdate = true;
}
function updPool(P, dt) {
  P.ps.forEach((q, i) => {
    if (q.l <= 0) return;
    q.l -= dt; q.v.y -= q.g * dt; q.v.multiplyScalar(max(0, 1 - q.dr * dt)); q.p.addScaledVector(q.v, dt);
    q.r.x += q.sp * dt; q.r.y += q.sp * 0.7 * dt;
    const k = max(0, q.l / q.m), s = q.l > 0 ? q.s * (1 + (1 - k) * q.gr) * min(1, k * 3) : 0;
    dummy.position.copy(q.p); dummy.rotation.copy(q.r); dummy.scale.set(s * q.a, s, s); dummy.updateMatrix(); P.m.setMatrixAt(i, dummy.matrix);
  });
  P.m.instanceMatrix.needsUpdate = true;
}
const FX = {
  dust(x, y, n = 6, c = 0xf3e6cf) { for (let i = 0; i < n * PM; i++) emit(puffs, x + rnd(-0.3, 0.3), y + 0.1, rnd(-0.4, 0.4), rnd(-1.5, 1.5), rnd(0.5, 1.8), rnd(-1, 1), rnd(0.35, 0.6), rnd(0.1, 0.2), c, { dr: 3, gr: 1.5 }); },
  feathers(x, y, n = 14) { for (let i = 0; i < n * PM; i++) emit(flats, x, y, rnd(-0.3, 0.3), rnd(-3, 3), rnd(2, 6), rnd(-2, 2), rnd(1.4, 2.4), rnd(0.25, 0.4), i % 3 ? YEL : 0xffffff, { g: 3, dr: 2.2, a: 0.4, sp: rnd(-6, 6) }); },
  splash(x, y, wet) {
    for (let i = 0; i < 34 * PM; i++) emit(puffs, x + rnd(-0.4, 0.4), y, rnd(-0.5, 0.5), rnd(-3.5, 3.5), rnd(5, 11), rnd(-2, 2), rnd(0.7, 1.2), rnd(0.12, 0.26), wet ? (i % 2 ? 0xffffff : 0x9be8ff) : 0xffffff, { g: wet ? 22 : 4, dr: wet ? 0.5 : 3, gr: wet ? 0 : 3 });
    FX.feathers(x, y + 0.5, 18);
  },
  confetti(x, y, n = 50) { const C = [0xff5d8f, 0xffc83d, 0x3ccf6e, 0x5ec8ff, 0xb68cff]; for (let i = 0; i < n * PM; i++) emit(flats, x + rnd(-1, 1), y, rnd(-1, 1), rnd(-5, 5), rnd(7, 13), rnd(-3, 3), rnd(1.6, 2.6), rnd(0.15, 0.25), C[i % 5], { g: 9, dr: 1.8, a: 0.6, sp: rnd(-10, 10) }); },
  sparkle(x, y, c = 0xfff1a0, n = 10) { for (let i = 0; i < n * PM; i++) { const a = rnd(0, 6.3); emit(puffs, x, y, 0.2, cos(a) * 3, sin(a) * 3, 0, 0.45, 0.09, c, { dr: 4 }); } },
};

// ---------- level building ----------
let lv = null, LG = null, statics = [], movers = [], coinIM = null, feaMs = [], flagMs = [], nestM = null, ring = null, pads = null;
const padMat = new THREE.MeshBasicMaterial({ color: 0xffc21f, transparent: true, opacity: 0.7, depthWrite: false });
const coinMat = new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 0.35, roughness: 0.3, emissive: 0xb07800, emissiveIntensity: 0.8 });
const feaMat = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0x7a5200, roughness: 0.4 });
const coinGeo = Cyl(0.3, 0.3, 0.08, 18).rotateX(PI / 2);
const feaGeo = mergeGeometries([part(Sph(1, 10, 6), 0xffd23f, 0, 0, 0, 0.14, 0.42, 0.035), part(Cyl(0.015, 0.015, 0.95, 5), 0xfff1cf, 0, -0.08, 0)]);
function platParts(p, W, deco) {
  const w = p.w, P = [];
  if (p.k === 'm') {
    P.push(part(Cyl(0.22, 0.28, 1.6, 10), 0xfff1d8, 0, -1.3, 0), part(new THREE.SphereGeometry(0.85, 18, 8, 0, PI * 2, 0, PI / 2), W.mush, 0, -0.51, 0, 1, 0.6, 1));
    for (let i = 0; i < 5; i++) { const a = i * 1.3; P.push(part(Sph(0.11, 8, 6), 0xffffff, cos(a) * 0.5, -0.17 + (i === 4 ? 0.12 : 0), sin(a) * 0.5 * (i === 4 ? 0 : 1), 1, 0.5, 1)); }
    return P;
  }
  P.push(part(new RoundedBoxGeometry(w, 0.5, 2.6, 2, 0.18), W.grass, 0, -0.25, 0), part(new RoundedBoxGeometry(w - 0.2, 1.2, 2.3, 2, 0.25), W.dirt, 0, -0.95, 0), part(Cone(min(w * 0.4, 1.8), 2, 7), W.rock, 0, -2.5, 0, 1, 1, 1, PI));
  for (let x = -w / 2 + 0.3; x < w / 2 - 0.2; x += 0.55) P.push(part(Sph(0.2, 8, 6), W.grass, x, -0.42, 1.25, 1, 0.8, 0.7));
  if (deco) {
    for (let i = 0; i < w * 0.8; i++) { const x = rnd(-w / 2 + 0.3, w / 2 - 0.3), z = Math.random() < 0.5 ? rnd(-1.1, -0.6) : rnd(0.7, 1.1); P.push(part(Cyl(0.015, 0.015, 0.2, 4), 0x3f9a46, x, 0.1, z), part(Sph(0.07, 6, 5), W.deco[i % 3], x, 0.22, z)); }
    if (w >= 4.5) {
      const x = rnd(-w / 2 + 1, w / 2 - 1), z = -0.95, wi = W === WORLDS[1] ? 1 : W === WORLDS[2] ? 2 : 0;
      if (wi === 0) P.push(part(Cyl(0.1, 0.14, 1.2, 7), 0x8a5a3c, x, 0.6, z), part(Sph(0.6, 10, 8), W.tree, x, 1.4, z), part(Sph(0.45, 10, 8), W.tree, x + 0.3, 1.8, z - 0.1));
      else if (wi === 1) P.push(part(Cyl(0.04, 0.04, 1.3, 6), 0xffffff, x, 0.65, z), part(Sph(0.42, 14, 10), W.tree, x, 1.45, z, 1, 1, 0.4), part(Tor(0.25, 0.05, 6, 16), 0xffffff, x, 1.45, z + 0.17));
      else { P.push(part(Cyl(0.08, 0.13, 1.8, 7), 0xa0704f, x, 0.9, z, 1, 1, 1, 0, 0, -0.15)); for (let i = 0; i < 5; i++) P.push(part(Sph(0.5, 8, 5), W.tree, x + 0.15 + cos(i * 1.26) * 0.45, 1.75, z + sin(i * 1.26) * 0.45, 1.3, 0.18, 0.5, 0, -i * 1.26, 0.3)); }
    }
  }
  return P;
}
function buildLevel(L_) {
  if (LG) { scene.remove(LG); LG.traverse((o) => { if (o.geometry && o.geometry !== coinGeo && o.geometry !== feaGeo) o.geometry.dispose(); if (o.material && ![VC, coinMat, feaMat].includes(o.material)) o.material.dispose(); }); }
  lv = L_; LG = new THREE.Group(); scene.add(LG);
  const W = WORLDS[lv.world];
  const g = skyCv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, W.sky[0]); gr.addColorStop(0.55, W.sky[1]); gr.addColorStop(1, W.sky[2]); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); skyTex.needsUpdate = true;
  scene.fog.color.set(W.fog); water.material.color.set(W.sea); water.material.opacity = W.splash ? 0.94 : 1; water.material.emissive.set(W.splash ? 0 : 0x9d90d8); water.material.roughness = W.splash ? 0.25 : 1;
  hemi.color.set(W.splash ? 0xdff4ff : 0xf3e8ff); sunDisc.material.color.set(lv.world === 2 ? 0xffe6b0 : 0xfffbe6);
  buildFar(W);
  const SP = []; movers = [];
  lv.P.forEach((p, k) => {
    const parts = platParts(p, W, k > 0 && p.k === 'n' && !p.ax && !p.ay);
    if (p.ax || p.ay || p.k === 'm') { const m = mesh(parts); m.userData = { p, sq: 0 }; LG.add(m); movers.push(m); }
    else { parts.forEach((q) => q.translate(p.x, p.y, 0)); SP.push(...parts); }
  });
  LG.add(mesh(SP));
  coinIM = new THREE.InstancedMesh(coinGeo, coinMat, max(1, lv.C.length)); coinIM.count = lv.C.length; coinIM.castShadow = true; LG.add(coinIM);
  feaMs = lv.F.map(([x, y]) => { const m = new THREE.Mesh(feaGeo, feaMat); m.position.set(x, y, 0); m.castShadow = true; LG.add(m); return m; });
  flagMs = lv.flags.map((f) => {
    const gq = new THREE.Group(), cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55, 4, 1).translate(0.45, 0, 0), new THREE.MeshStandardMaterial({ color: 0xc9cfe0, side: THREE.DoubleSide }));
    gq.add(mesh([part(Cyl(0.05, 0.05, 2.2, 8), 0xffffff, 0, 1.1, 0), part(Sph(0.1), 0xffc83d, 0, 2.25, 0)]), cloth);
    cloth.position.set(0.05, 1.85, 0); cloth.castShadow = true; gq.position.set(f.x, f.y, -0.6); gq.userData.cloth = cloth; LG.add(gq); return gq;
  });
  const [nx, ny] = lv.nest;
  nestM = mesh([part(Tor(0.75, 0.32, 10, 24), 0x9c6b3e, 0, 0.25, 0, 1, 1, 1, PI / 2), part(Cyl(0.8, 0.6, 0.25, 16), 0x7a5230, 0, 0.12, 0),
    part(Sph(0.2, 12, 10), 0xbfe8ff, -0.25, 0.4, -0.1, 0.85, 1.1, 0.85), part(Sph(0.2, 12, 10), 0xffd6e5, 0.2, 0.42, -0.2, 0.85, 1.1, 0.85), part(Sph(0.2, 12, 10), 0xfff1b8, 0.05, 0.4, 0.25, 0.85, 1.1, 0.85)]);
  nestM.position.set(nx, ny, 0); LG.add(nestM);
  ring = new THREE.Mesh(Tor(1.3, 0.09, 8, 40), new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffa000, emissiveIntensity: 0.8 }));
  ring.position.set(nx, ny + 2.2, 0); LG.add(ring);
  water.position.x = 0; pads = null;
}
// v2: glowing "charge zone" at the end of each static platform (tap mode, levels 1-3 until cleared once)
function buildPads() {
  const ps = [];
  lv.P.forEach((p, k) => {
    if (k >= lv.P.length - 1 || p.k !== 'n' || p.ax || p.ay) return;
    const e = p.x + p.w / 2;
    ps.push(part(new THREE.BoxGeometry(1.1, 0.03, 1.5), 0xffffff, e - 0.6, p.y + 0.03, 0));
    for (let j = 0; j < 2; j++) ps.push(part(new THREE.BoxGeometry(0.34, 0.04, 0.12), 0xffffff, e - 0.78 + j * 0.34, p.y + 0.05, 0.12, 1, 1, 1, 0, -0.75), part(new THREE.BoxGeometry(0.34, 0.04, 0.12), 0xffffff, e - 0.78 + j * 0.34, p.y + 0.05, -0.12, 1, 1, 1, 0, 0.75));
  });
  if (!ps.length) return;
  pads = new THREE.Mesh(mergeGeometries(ps), padMat); pads.renderOrder = 2; LG.add(pads);
}

// ---------- game state ----------
const G = { state: 'loading' };
let run = null, T = 0, acc = 0, tt = 0, vs = 0, dv = 0, rms = 0, inject = null, mouth = 0, shake = 0, camMode = 'title';
const inp = { kw: false, bw: false, ch: false, cT: 0, pend: -1, dw: false };
const DEFCAL = { n: 0.004, s: 0.03, l: 0.25 };
function norm(r) {
  const c = S.cal || DEFCAL, w = max(c.n * 2.2, c.s * 0.55, 0.004), j = max(w * 1.6, c.s + (c.l - c.s) * 0.3), f = max(j * 1.5, c.l * 0.85);
  return r < w ? (0.15 * r) / w : r < j ? 0.15 + (0.25 * (r - w)) / (j - w) : min(1, 0.4 + (0.6 * (r - j)) / (f - j));
}
const micLvl = (r) => cl((64 + 20 * Math.log10(r + 1e-7)) / 0.65, 0, 100);
const vpow = (v) => cl((v - 0.4) / 0.6, 0, 1);
const voiceOn = () => inject != null || (S.mode === 'voice' && Mic.on);

function newRun(L_, opts = {}) {
  buildLevel(L_);
  run = { i: L_.i, daily: !!opts.daily, s: L.newPlayer(1, 0, 0), time: 0, coins: 0, got: new Set(), fea: [0, 0, 0], cp: -1, loud: 0, mic: 0, hop: 0, jumps: 0, boost: 0, bp: 0, jcd: 0, auto: false, ai: 0, plan: [true, -1], dieT: 0, winT: 0, rw: false, dustT: 0 };
  T = 0; acc = 0; camY = 0;
}
function play(i, opts = {}) {
  ensure(); Ads.gameplayStart();
  newRun(opts.daily ? Object.assign(L.genLevel(14, LB.dailySeed()), { i: -1 }) : L.genLevel(i), opts);
  run.seed = opts.daily ? LB.dailySeed() : 0;
  hideAll(); $('hud').hidden = false; $('tapc').hidden = S.mode === 'voice' && Mic.on;
  $('mode').textContent = voiceOn() ? 'VOICE' : 'TAP';
  $('hLv').textContent = run.daily ? 'Daily' : 'Lv ' + (i + 1);
  [...$('pFea').children].forEach((e) => e.classList.remove('got'));
  if (!run.daily && i < 3 && !(S.st[i] > 0) && !voiceOn()) buildPads();
  updCoins(); G.state = 'playing'; camMode = 'play'; tut = !S.tut && i === 0 && !run.daily ? 0 : -1; showHint();
  pip.rotation.set(0, -0.5, 0); Sfx.play('whoosh');
}
function respawn() {
  const f = lv.flags[run.cp]; run.s = L.newPlayer(f.x, f.y, f.k);
  hideAll(); $('hud').hidden = false; G.state = 'playing'; updCoins(); pip.rotation.set(0, -0.5, 0); FX.sparkle(f.x, f.y + 0.5, 0xffffff, 16); Sfx.play('pop');
  Ads.gameplayStart(); // v2.1: playing again after a checkpoint respawn (the death sent gameplayStop)
}

// ---------- events ----------
function onEvent(ev) {
  const s = run.s;
  if (ev === 'jump') {
    const p = s.bp; run.jumps++; run.jcd = 0.25; squash(-0.25);
    Sfx.play('jump', p); FX.dust(s.x, s.y, 5); ach('first', 'First Squawk!');
    if (tut === 1) { tut = -1; S.tut = 1; save(); showHint(); }
  } else if (ev === 'land' || ev === 'bounce') {
    const hop = (run.apex0 ?? s.apex) - (run.ty0 ?? s.ty);
    recordHop(hop);
    if (ev === 'bounce') {
      const m = movers.find((o) => o.userData.p === lv.P[s.bk]); if (m) m.userData.sq = 1;
      Sfx.play('bounce'); FX.dust(s.x, s.y, 10, 0xffffff); squash(-0.4); addShake(0.15); fl('BOING!', s.x, s.y + 1.5, 'big');
    } else {
      if (s.imp > 5) { Sfx.play('land'); FX.dust(s.x, s.y, min(14, s.imp * 0.6)); }
      squash(cl(s.imp * 0.022, 0.05, 0.45)); if (s.imp > 17) addShake(0.25);
    }
  } else if (ev === 'die') fail();
  else if (ev === 'win') win();
}
function recordHop(h) {
  if (h < 0.3) return;
  run.hop = max(run.hop, h);
  if (h >= 3.4) fl(h.toFixed(1) + ' m!', run.s.x, run.s.y + 1.6, h >= 4.3 ? 'big' : '');
  if (h >= 4) ach('sky', 'Sky High: 4 m hop!');
  if (h >= 6.5) ach('moon', 'Moon Bounce!');
}
function squash(a) { pipSq.v -= a * 9; }
const pipSq = { x: 0, v: 0 };
function addShake(a) { if (!RM) shake = max(shake, a); }

function fail() {
  if (G.state !== 'playing') return;
  G.state = 'dying'; run.dieT = 0; Ads.gameplayStop();
  const W = WORLDS[lv.world], s = run.s;
  recordHop(s.apex - s.ty);
  s.y = water.position.y; FX.splash(s.x, s.y, W.splash); Sfx.play(W.splash ? 'splash' : 'poof'); addShake(0.5);
  S.falls++; if (S.falls >= 10) ach('flop', 'Belly Flop Pro: 10 splashes'); save();
  setTimeout(() => { Sfx.play('fail'); G.state = 'lost'; showEnd(false); }, 1500);
}
function win() {
  if (G.state !== 'playing') return;
  G.state = 'won'; run.winT = 0; Ads.gameplayStop();
  Sfx.play('win'); FX.confetti(lv.nest[0], lv.nest[1] + 1, 70);
  const nf = run.fea.filter(Boolean).length, stars = 1 + (run.time <= lv.par ? 1 : 0) + (nf === 3 ? 1 : 0);
  run.stars = stars; run.reward = run.coins + (run.daily ? 15 : 10 + stars * 5);
  run.coins0 = S.coins; S.coins += run.reward;
  if (!run.daily) { S.st[run.i] = max(S.st[run.i] || 0, stars); S.un = max(S.un, min(L.COUNT - 1, run.i + 1)); }
  if (nf === 3) ach('fea', 'Featherweight: all 3 feathers!');
  if (stars === 3) ach('star', 'Superstar: 3 stars!');
  save(); setTimeout(() => { showEnd(true); }, 1600); setTimeout(() => FX.confetti(lv.nest[0], lv.nest[1] + 1, 40), 600);
}

// ---------- leaderboard / share ----------
const BOARDS = () => [
  { id: 'daily-' + LB.dailySeed(), label: 'Daily', format: (v) => v.toLocaleString() + ' pts' },
  { id: 'loudest', label: 'Loudest', format: (v) => dbOfLvl(v) + ' dB-ish' },
  { id: 'hop', label: 'Highest hop', format: (v) => (v / 100).toFixed(1) + ' m' },
  { id: 'stars', label: 'Total stars', format: (v) => v + ' ★' },
];
const openLB = () => { Sfx.play('click'); LB.openPanel(SLUG, BOARDS()); };
async function submitAll(won) {
  const best = [];
  if (run.mic > 0) { if (run.mic > S.bl) { S.bl = run.mic; best.push('loudest shout'); } LB.submit(SLUG, 'loudest', run.mic); }
  if (run.hop > 0.3) { const h = Math.round(run.hop * 100); if (h > S.bh) { S.bh = h; best.push('highest hop'); } LB.submit(SLUG, 'hop', h); }
  if (won && !run.daily) LB.submit(SLUG, 'stars', totalStars());
  if (won && run.daily) { const seed = LB.dailySeed(); if (run.score > (S.dd[seed] || 0)) { S.dd = { [seed]: run.score }; best.push('daily score'); } LB.submit(SLUG, 'daily-' + seed, run.score); }
  save(); return best;
}
async function share() {
  if (window.CZ_PORTAL) return; // portal builds: no off-site links
  const txt = run && run.stars && run.daily ? DL.share({ title: 'Shout Hop', parts: ['⭐'.repeat(run.stars), run.score.toLocaleString('en-US') + ' pts', run.mic ? `🔊 ${dbOfLvl(run.loud)} dB-ish` : `🪶 ${run.fea.filter(Boolean).length}/3`] }) : run && run.stars ? `I hopped through ${run.daily ? "today's Daily Challenge" : 'level ' + (run.i + 1)} of Shout Hop with ${run.stars}★ — loudest shout ${dbOfLvl(run.loud)} dB-ish, highest hop ${run.hop.toFixed(1)} m! 📣🐥` : `I'm a ${rank()} ${shoutTitle(dbOfLvl(S.bl))} in Shout Hop — the louder you shout, the higher you hop! 📣🐥`;
  try { if (navigator.share) { await navigator.share({ title: 'Shout Hop', text: txt, url: URL_ }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(txt + ' ' + URL_); toast('Copied to clipboard!'); } catch (e) { toast('Share: ' + URL_); }
}

// ---------- UI ----------
const hideAll = () => document.querySelectorAll('.modal,.scr').forEach((e) => { if (e.id !== 'loading') e.hidden = true; });
function toast(t) { const d = document.createElement('div'); d.textContent = t; $('toast').appendChild(d); setTimeout(() => d.remove(), 2700); }
function ach(id, name) { if (S.ach.includes(id)) return; S.ach.push(id); save(); toast('🏆 ' + name); Sfx.play('feather'); }
const proj = new THREE.Vector3();
function scr(x, y, z = 0) { proj.set(x, y, z).project(camera); return [(proj.x + 1) * innerWidth / 2, (1 - proj.y) * innerHeight / 2]; }
function fl(t, x, y, cls = '') { const [sx, sy] = scr(x, y); const d = document.createElement('div'); d.className = 'fl ' + cls; d.textContent = t; d.style.left = sx + 'px'; d.style.top = sy + 'px'; $('fx').appendChild(d); d.addEventListener('animationend', () => d.remove()); }
function coinFly(x, y) {
  const [sx, sy] = scr(x, y), r = $('pCoin').getBoundingClientRect(), d = document.createElement('div');
  d.className = 'coin cf'; d.style.left = sx + 'px'; d.style.top = sy + 'px'; $('fx').appendChild(d);
  requestAnimationFrame(() => requestAnimationFrame(() => { d.style.transform = `translate(${r.left + 18 - sx}px,${r.top + r.height / 2 - sy}px) scale(.8)`; }));
  setTimeout(() => { d.remove(); const p = $('pCoin'); p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); }, 640);
}
function updCoins() { document.querySelectorAll('.cCoin').forEach((e) => { e.textContent = run && G.state === 'playing' ? run.coins : S.coins; }); }
function toTitle() {
  if (G.state !== 'loading' && G.state !== 'title') Ads.gameplayStop(); // no stray stop at boot
  G.state = 'title'; camMode = 'title'; hideAll();
  newRun(L.genLevel(min(S.un, L.COUNT - 1)));
  $('hud').hidden = true; $('title').hidden = false; pip.rotation.set(0, -0.9, 0);
  updCoins(); $('streak').hidden = false; countdown();
  const rk = rank(); $('rank').className = 'pill rank ' + rk; $('rank').textContent = rk + ' · ' + totalStars() + '★';
}
function countdown() {
  const l = DL.label(), b = $('dCount').closest('button');
  $('dCount').textContent = l.short; b.setAttribute('aria-label', 'Daily Challenge: ' + l.long); b.classList.toggle('dn', l.done);
  if (G.state === 'title') $('streak').textContent = DL.streakLabel();
}
function showEnd(won) {
  hideAll(); $('hud').hidden = true; $('end').hidden = false;
  const s = run.s, nf = run.fea.filter(Boolean).length;
  if (won && run.daily) run.score = 1000 + run.coins * 20 + nf * 250 + max(0, Math.round((90 - run.time) * 25));
  // v2: a won level (or today's daily course) counts for the streak; milestones gift a hat
  const ev = won ? (run.daily && run.seed === DL.seed() ? DL.dailyDone({ score: run.score }) : DL.play()) : null, gift = won ? grantHats() : '';
  if (ev) { const t = [ev.milestones.length ? `🔥 ${ev.milestones[ev.milestones.length - 1]}-day streak!${gift}` : '', ev.earnedFreeze ? '❄️ Streak freeze earned: a missed day won\'t break your streak' : '', ev.usedFreezes ? '❄️ A streak freeze saved your streak!' : ''].filter(Boolean).join(' '); run.msg = t; }
  if (NG) NG.destroy(); NG = nextGoal({ goal: goalData(won ? run.coins0 : null), daily: DL, compact: innerHeight < 760 || innerWidth < 500 }); $('endGoal').replaceChildren(NG.el);
  const titles = WORLDS[lv.world].splash ? ['Splashdown!', 'Feather Fiasco!', 'Belly Flop!', 'Oops, Pip!'] : ['Poof!', 'Lost in the clouds!', 'Feather Fiasco!'];
  $('endT').textContent = won ? (run.daily ? 'Daily cleared!' : `Level ${run.i + 1} complete!`) : titles[Math.floor(Math.random() * titles.length)];
  $('endStars').hidden = !won;
  [...$('endStars').children].forEach((e, i) => { e.classList.toggle('on', won && i < run.stars); e.style.animationDelay = i * 0.25 + 's'; });
  if (run.loud) { $('sDbL').textContent = 'LOUDEST SHOUT'; $('sDb').textContent = dbOfLvl(run.loud); $('sDbU').textContent = 'dB-ish'; }
  else if (won) { $('sDbL').textContent = 'FEATHERS'; $('sDb').textContent = nf + '/3'; $('sDbU').textContent = nf === 3 ? 'all found!' : 'golden'; }
  else { // v2 tap mode: progress tile instead of an empty "voice mode only" tile
    const key = run.daily ? 'd' + LB.dailySeed() : run.i, pc = Math.round(cl((s.x - 1) / (lv.nest[0] - 1), 0, 1) * 100), m = s.x - 1, prev = lastTry[key], best = S.pb[key] || 0;
    $('sDbL').textContent = 'BEST TRY'; $('sDb').textContent = max(best, pc) + '%';
    $('sDbU').textContent = pc > best ? 'new best!' : prev != null && m > prev + 0.5 ? `+${(m - prev).toFixed(1)} m further` : 'your record';
    lastTry[key] = m; if (pc > best) { if (run.daily) for (const k in S.pb) if (k[0] === 'd') delete S.pb[k]; S.pb[key] = pc; save(); }
  }
  $('sHop').textContent = run.hop.toFixed(1);
  $('sTime').textContent = won ? run.time.toFixed(1) + 's' : Math.round(cl((s.x - 1) / (lv.nest[0] - 1), 0, 1) * 100) + '%';
  $('sPar').textContent = won ? 'par ' + lv.par + 's' : 'of the way';
  $('sTimeL').textContent = won ? 'TIME' : 'PROGRESS';
  const info = [];
  if (won) info.push(run.daily ? `Score <b>${run.score.toLocaleString()}</b> · +${run.reward} coins` : `+${run.reward} coins`);
  if (run.mic) info.push(`<span class="badge">${shoutTitle(dbOfLvl(run.mic))}</span>`);
  info.push(`<span class="badge">${rank()} rank</span>`);
  if (won && run.msg) info.push(`<br><b class="msl">${run.msg}</b>`);
  $('endInfo').innerHTML = info.join(' ');
  run.won = won; submitAll(won).then((best) => {
    if (best.length) $('endInfo').innerHTML += `<br><b style="color:#ff5d8f">New best ${best.join(' & ')}!</b>`;
    if (!$('nameAsk').querySelector('.cz-pv')) $('nameAsk').insertAdjacentHTML('beforeend', LB.privacyNote());
    $('nameAsk').hidden = !(best.length && !LB.name());
  });
  const rw = $('bRw'), nx = $('bNext');
  rw.disabled = false;
  const br = $('bRetry');
  // v2 ad rule: one ad type per result screen. Wins alternate: every 2nd win offers "2x coins" (then Next shows no
  // interstitial); the other wins offer nothing and Next may show the adapter-rate-limited interstitial.
  if (won) { wins++; run.offer = wins % 2 === 0; rw.hidden = !run.offer; rw.textContent = '▶ Watch ad: 2× coins'; rw.dataset.a = 'rw'; nx.textContent = run.daily || run.i >= L.COUNT - 1 ? 'Back to menu' : 'Next level'; nx.dataset.a = run.daily || run.i >= L.COUNT - 1 ? 'quit' : 'next'; br.hidden = false; br.textContent = 'Replay'; }
  // fails: free continue from the last flag (no ad), or restart. No ads on the fail screen.
  else { rw.hidden = true; run.offer = false; if (run.cp >= 0) { nx.textContent = 'Continue from flag'; nx.dataset.a = 'cont'; br.hidden = false; br.textContent = 'Restart'; } else { nx.textContent = 'Try again'; nx.dataset.a = 'retry'; br.hidden = true; } }
  updCoins(); setTimeout(() => nx.focus({ preventScroll: true }), 50);
}
function buildLevels() {
  const g = $('lvGrid'); g.innerHTML = '';
  for (let i = 0; i < L.COUNT; i++) {
    if (i % 12 === 0) { const h = document.createElement('h3'); h.textContent = WORLDS[i / 12].name; g.appendChild(h); }
    const b = document.createElement('button'); b.className = 'lv' + (i === S.un ? ' cur' : ''); b.disabled = i > S.un;
    b.innerHTML = `${i + 1}<span>${'★'.repeat(S.st[i] || 0)}${'☆'.repeat(3 - (S.st[i] || 0))}</span>`; b.setAttribute('aria-label', `Level ${i + 1}`);
    b.onclick = () => { Sfx.play('click'); startMode(i); }; g.appendChild(b);
  }
}
// v2 next-goal panel: cheapest hat not owned (coins), else stars to the next rank
function goalData(from) {
  const h = HATS.map((x, i) => [x[0], x[1], i]).filter((x) => !S.hats.includes(x[2])).sort((a, b) => a[1] - b[1])[0];
  if (h) return { label: 'Next hat', name: h[0], cur: S.coins, max: h[1], from, unit: 'coins', icon: '🎩', doneText: 'You can afford it! Buy it in the Hat Shop.' };
  const r = RANKS.find((x) => x[0] > totalStars());
  return r ? { label: 'Next rank', name: r[1], cur: totalStars(), max: r[0], unit: 'stars', icon: '⭐' } : { label: 'Collection', name: 'Stars', cur: totalStars(), max: L.COUNT * 3, icon: '⭐', doneText: 'Every star collected!' };
}
// streak milestones (3/7/14/30 days) gift the cheapest hat not owned yet (cosmetic). Unclaimed if every hat is owned.
function grantHats() {
  let t = '';
  for (const m of DL.pendingMilestones()) {
    const h = HATS.map((x, i) => [x[1], i]).filter((x) => !S.hats.includes(x[1])).sort((a, b) => a[0] - b[0])[0]; if (!h) break;
    S.hats.push(h[1]); save(); DL.claim(m); t = ` Free hat: ${HATS[h[1]][0]}!`;
  }
  return t;
}
let shopSel = 0;
function buildShop() {
  const g = $('hatGrid'); g.innerHTML = '';
  HATS.forEach(([n, price], i) => {
    const own = S.hats.includes(i), b = document.createElement('button');
    b.className = 'hat' + (S.hat === i ? ' on' : '') + (shopSel === i ? ' sel' : '');
    b.innerHTML = `<span>${n}</span>${own ? (S.hat === i ? '<em>Wearing</em>' : '<em>Owned</em>') : `<em><span class="coin"></span>${price}</em>`}`;
    b.onclick = () => {
      shopSel = i; wearHat(i);
      if (own) { S.hat = i; Sfx.play('pop'); }
      else if (S.coins >= price) { S.coins -= price; S.hats.push(i); S.hat = i; Sfx.play('buy'); FX.confetti(pip.position.x, 1.5, 25); ach('hat', 'Fancy Hatter!'); }
      else { Sfx.play('squeak'); toast(`Need ${price - S.coins} more coins — try it on for free!`); }
      save(); updCoins(); buildShop();
    };
    g.appendChild(b);
  });
}
let tut = -1, wins = 0;
const lastTry = {};
function showHint() {
  const h = $('hint');
  if (tut < 0 || G.state !== 'playing') { h.hidden = true; return; }
  h.hidden = false;
  const v = voiceOn(), el = v ? $('meter') : tut === 0 ? $('bWalk') : $('bJump'), r = el.getBoundingClientRect();
  const b = $('hintT'); b.textContent = v ? (tut === 0 ? 'Hum “mmmm” to walk' : 'Now SHOUT to jump!') : tut === 0 ? 'Hold to walk' : 'Hold JUMP — Pip waits at the edge. Let go to hop!';
  const hw = max(110, b.offsetWidth / 2 + 8), x = cl(r.left + r.width / 2, hw, innerWidth - hw), y = v ? r.bottom + 60 : r.top + r.height / 2; // keep the whole bubble on screen
  h.querySelector('.ring').style.cssText = `left:${r.left + r.width / 2}px;top:${v ? r.top + r.height / 2 : y}px`;
  b.style.cssText = `left:${x}px;top:${v ? y + 50 : y - 62}px`;
}

// ---------- voice / calibration ----------
const cal = { ph: '', t: 0, dur: 0, xs: [], res: null };
let calRet = 'play', calLevel = 0, preCalState = 'title';
function micUI(step, btns, prog = 0) { $('micStep').textContent = step; $('micProg').style.width = prog * 100 + '%'; $('micBtns').innerHTML = btns.map(([a, t, c]) => `<button class="btn ${c || ''}" data-a="${a}">${t}</button>`).join(''); }
async function voiceFlow(ret, i) {
  calRet = ret; calLevel = i; ensure(); hideAll(); $('mic').hidden = false; G.state = 'calibrate';
  micUI('Waiting for microphone permission…', [['useTap', 'Use tap mode instead', 'alt']]);
  try { await Mic.start(); } catch (e) {
    S.mode = 'tap'; pendingMode = 'tap'; save();
    micUI('No microphone access — no worries, Tap mode is on! Hold WALK, release JUMP.', [['afterCal', 'Play in tap mode']]);
    return;
  }
  S.mode = 'voice'; save();
  if (S.cal && ret === 'play') micUI('Mic ready! Use your saved voice settings?', [['afterCal', "Let's hop!"], ['doCal', 'Recalibrate', 'alt']]);
  else calibrate();
}
const meas = (ph, txt, dur) => new Promise((res) => { Object.assign(cal, { ph, t: 0, dur, xs: [], res }); micUI(txt, []); });
const pct = (a, p) => { const b = [...a].sort((x, y) => x - y); return b[min(b.length - 1, Math.floor(p * b.length))] || 0; };
async function calibrate() {
  $('mic').querySelectorAll('.mk').forEach((m) => { m.style.left = '0'; });
  const q = await meas('q', 'Shh… stay quiet for a second', 1);
  const s = await meas('s', 'Say “ahhh” softly…', 2.2);
  const l = await meas('l', 'Now SHOUT as loud as you like! 📣', 2);
  const n = pct(q, 0.5), so = max(pct(s, 0.6), n * 2.5, 0.006), lo = max(pct(l, 0.95), so * 2.5);
  S.cal = { n, s: so, l: lo }; save();
  const ms = $('mic').querySelectorAll('.mk'); ms[0].style.left = micLvl(so) + '%'; ms[1].style.left = micLvl(lo) + '%';
  micUI(`All set! Your shout hit ${dbOfLvl(micLvl(lo))} dB-ish — ${shoutTitle(dbOfLvl(micLvl(lo)))}!`, [['afterCal', "Let's hop!"], ['doCal', 'Redo', 'alt']], 1);
  Sfx.play('flag');
}
function afterCal() {
  cal.ph = '';
  if (calRet === 'resume' && run && preCalState === 'paused') { hideAll(); $('hud').hidden = false; $('tapc').hidden = S.mode === 'voice' && Mic.on; $('mode').textContent = voiceOn() ? 'VOICE' : 'TAP'; G.state = 'playing'; camMode = 'play'; }
  else if (calRet === 'daily') play(0, { daily: true });
  else if (calRet === 'play') play(calLevel);
  else toTitle();
}
let pendingMode = 'tap';
function startMode(i, daily) {
  if (pendingMode === 'voice' && !Mic.on) voiceFlow(daily ? 'daily' : 'play', i);
  else { if (pendingMode === 'tap') S.mode = 'tap'; else S.mode = 'voice'; save(); play(i, { daily }); }
}

// ---------- actions ----------
function pause() { if (G.state !== 'playing') return; G.state = 'paused'; openSettings(true); }
function openSettings(inGame) {
  $('pause').hidden = false; $('pauseT').textContent = inGame ? 'Paused' : 'Settings';
  $('bResume').textContent = inGame ? 'Resume' : 'Close'; $('bQuit').hidden = !inGame; syncToggles();
}
function syncToggles() {
  const t = (a, v) => document.querySelector(`[data-a=${a}]`).setAttribute('aria-pressed', !!v);
  t('snd', S.snd); t('mus', S.mus); t('mVoice', S.mode === 'voice'); t('mTap', S.mode !== 'voice');
  Sfx.set('sfx', !!S.snd); Sfx.set('mus', !!S.mus);
}
const ACT = {
  voice: () => { pendingMode = 'voice'; startMode(S.un); },
  tap: () => { pendingMode = 'tap'; startMode(S.un); },
  daily: () => { pendingMode = S.mode === 'voice' ? 'voice' : 'tap'; startMode(0, true); },
  levels: () => { pendingMode = S.mode === 'voice' ? 'voice' : 'tap'; buildLevels(); $('levels').hidden = false; },
  shop: () => { shopSel = S.hat; buildShop(); $('title').hidden = true; $('shop').hidden = false; camMode = 'shop'; },
  how: () => { $('how').hidden = false; },
  lb: openLB,
  settings: () => openSettings(false),
  close: (e) => { const m = e.target.closest('.modal'); m.hidden = true; if (m.id === 'shop') { wearHat(S.hat); camMode = 'title'; $('title').hidden = false; } },
  pause,
  resume: () => { $('pause').hidden = true; if (G.state === 'paused') G.state = 'playing'; },
  quit: () => { $('pause').hidden = true; toTitle(); },
  snd: () => { S.snd = S.snd ? 0 : 1; save(); syncToggles(); },
  mus: () => { S.mus = S.mus ? 0 : 1; save(); syncToggles(); },
  mTap: () => { S.mode = 'tap'; save(); syncToggles(); $('tapc').hidden = false; $('mode').textContent = voiceOn() ? 'VOICE' : 'TAP'; },
  mVoice: () => { preCalState = G.state; if (Mic.on) { S.mode = 'voice'; save(); syncToggles(); $('tapc').hidden = true; $('mode').textContent = 'VOICE'; } else voiceFlow(run && G.state === 'paused' ? 'resume' : 'title'); },
  recal: () => { preCalState = G.state; voiceFlow(run && G.state === 'paused' ? 'resume' : 'title'); },
  reset: () => { $('confirm').hidden = false; },
  doReset: () => { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } DL.reset(); location.reload(); },
  useTap: () => { S.mode = 'tap'; pendingMode = 'tap'; save(); afterCal(); },
  afterCal, doCal: () => calibrate(),
  next: async () => { $('end').hidden = true; if (!run.offer) await Ads.interstitial('next-level'); play(run.i + 1); },
  retry: () => { run.daily ? play(0, { daily: true }) : play(run.i); },
  rw: async () => { const b = $('bRw'); b.disabled = true; const ok = await Ads.reward('double-coins'); if (ok) { S.coins += run.reward; save(); updCoins(); toast(`+${run.reward} bonus coins!`); Sfx.play('buy'); b.textContent = 'Coins doubled!'; } else b.disabled = false; },
  cont: () => { if (run && run.cp >= 0) respawn(); },
  share,
  saveName: () => { const n = LB.setName($('nameIn').value); if (n) { toast('Hi ' + n + '!'); $('nameAsk').hidden = true; submitAll(run.won); } },
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  ensure(); if (!['snd'].includes(b.dataset.a)) Sfx.play('click');
  const f = ACT[b.dataset.a]; if (f) f(e);
});

// ---------- input ----------
const jumpPress = () => { if (G.state === 'playing' && !inp.ch) { inp.ch = true; inp.cT = 0; $('bJump').classList.add('on'); } };
const jumpRelease = () => { if (!inp.ch) return; inp.ch = false; $('bJump').classList.remove('on'); $('bJump').style.setProperty('--c', 0); if (G.state === 'playing') inp.pend = min(1, inp.cT / 0.75); };
const hold = (el, on, off) => {
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); ensure(); try { el.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } on(); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => el.addEventListener(t, off));
};
hold($('bWalk'), () => { inp.bw = true; $('bWalk').classList.add('on'); }, () => { inp.bw = false; $('bWalk').classList.remove('on'); });
hold($('bJump'), jumpPress, jumpRelease);
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (['ArrowRight', 'KeyD'].includes(e.code)) inp.kw = true;
  else if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) { if (G.state === 'playing') { e.preventDefault(); if (!e.repeat) jumpPress(); } }
  else if (['Escape', 'KeyP'].includes(e.code)) { if (G.state === 'playing') pause(); else if (G.state === 'paused') ACT.resume(); }
});
addEventListener('keyup', (e) => {
  if (['ArrowRight', 'KeyD'].includes(e.code)) inp.kw = false;
  if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) jumpRelease();
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

// ---------- per-frame gameplay ----------
function updPlay(dt) {
  const s = run.s, vo = voiceOn();
  if (vo && vs > 0.15) { const lvl = inject != null ? vs * 100 : micLvl(rms); run.loud = max(run.loud, lvl); if (inject == null) run.mic = max(run.mic, lvl); }
  if (vo && vs > 0.4 && run.jcd <= 0 && (s.g >= 0 || s.co > 0) && inp.pend < 0) { inp.pend = vpow(vs); run.vj = true; }
  run.jcd -= dt;
  acc += dt;
  while (acc >= L.STEP) {
    acc -= L.STEP;
    let walk = inp.kw || inp.bw || inp.dw || (vo && vs > 0.15), jp = inp.pend;
    if (run.auto) { if (--run.ai <= 0) { run.ai = 5; run.plan = L.plan(lv, s, T); } walk = run.plan[0]; if (run.plan[1] >= 0) { jp = run.plan[1]; run.plan[1] = -1; } }
    inp.pend = -1;
    const ap = s.apex, ty = s.ty;
    const ev = L.step(lv, s, walk, jp, T, inp.ch && !run.auto); T += L.STEP; run.time += L.STEP;
    if (ev === 'jump') { run.boost = run.vj ? 0.16 : 0; run.bp = s.bp; run.vj = false; }
    if (run.boost > 0) { run.boost -= L.STEP; if (s.vy > 0 && vo) { const p = vpow(vs); if (p > run.bp) { s.vy += L.jumpV(p) - L.jumpV(run.bp); run.bp = p; } } }
    if (ev === 'land' || ev === 'bounce') { run.apex0 = ap; run.ty0 = ty; }
    if (ev) onEvent(ev);
    if (G.state !== 'playing') break;
    run.walking = walk;
  }
  if (tut === 0 && s.x > 4) { tut = 1; showHint(); }
  // pickups
  const cy = s.y + 0.5;
  lv.C.forEach(([x, y], i) => { if (!run.got.has(i) && (x - s.x) ** 2 + (y - cy) ** 2 < 0.5) { run.got.add(i); run.coins++; Sfx.play('coin'); coinFly(x, y); FX.sparkle(x, y, 0xffe066, 6); updCoins(); } });
  lv.F.forEach(([x, y], i) => { if (!run.fea[i] && (x - s.x) ** 2 + (y - cy) ** 2 < 0.7) { run.fea[i] = 1; feaMs[i].visible = false; Sfx.play('feather'); FX.sparkle(x, y, 0xffd23f, 16); fl('Golden feather!', x, y + 0.6, 'big'); $('pFea').children[i].classList.add('got'); } });
  lv.flags.forEach((f, i) => { if (run.cp < i && s.x >= f.x) { run.cp = i; flagMs[i].userData.cloth.material.color.set(0xff5d8f); Sfx.play('flag'); FX.sparkle(f.x, f.y + 2, 0xff9ecb, 18); fl('Checkpoint!', f.x, f.y + 2.6); } });
  if (s.g >= 0 && abs(s.vx) > 3) { run.dustT -= dt; if (run.dustT < 0) { run.dustT = 0.16; FX.dust(s.x - 0.2, s.y, 1); } }
  $('hTime').textContent = run.time.toFixed(1) + 's';
}

// ---------- visuals ----------
const camT = new THREE.Vector3(), camL = new THREE.Vector3(), look = new THREE.Vector3(0, 1, 0);
let last = performance.now(), phase = 0, idleT = 0;
function animPip(dt) {
  const s = run.s, st = G.state;
  let px = s.x, py = s.y;
  for (let n = Math.ceil(dt / 0.008), h = dt / n; n-- > 0;) { pipSq.v += (-pipSq.x * 180 - pipSq.v * 12) * h; pipSq.x = cl(pipSq.x + pipSq.v * h, -0.5, 0.5); }
  let stretch = s.g < 0 && st === 'playing' ? cl(s.vy * 0.012, -0.12, 0.22) : 0;
  let targetMouth = dv;
  if (st === 'title' || st === 'calibrate') {
    idleT += dt; const c = idleT % 3.2;
    if (st === 'title' && c > 2.4) { targetMouth = max(targetMouth, sin(((c - 2.4) / 0.8) * PI)); py += max(0, sin(((c - 2.4) / 0.8) * PI)) * 0.6; }
    pip.rotation.y = camMode === 'shop' ? -1.1 + sin(tt * 0.8) * 0.5 : -0.9;
  }
  if (st === 'dying' || st === 'lost') {
    run.dieT += dt; py = water.position.y + 0.05 + sin(tt * 3) * 0.08 + (run.dieT < 0.3 ? -0.4 : 0);
    pip.rotation.z += (PI * 0.92 - pip.rotation.z) * min(1, dt * 6); targetMouth = 0.6;
    feet.forEach((f, i) => { f.rotation.z = sin(tt * 18 + i * 2) * 0.6; });
  } else if (st === 'won') {
    run.winT += dt; const nx = lv.nest[0];
    run.s.x += (nx - run.s.x) * min(1, dt * 3); px = run.s.x;
    py = lv.nest[1] + 0.15 + abs(sin(run.winT * 5)) * 0.9; pip.rotation.y = -0.5 + run.winT * 4; targetMouth = 0.8;
    if (Math.random() < dt * 3) FX.confetti(nx, py + 1, 8);
  } else {
    pip.rotation.z = -cl(s.vx, -5, 5) * 0.035;
    feet.forEach((f) => { f.rotation.z = 0; });
  }
  pip.position.set(px, py, 0);
  const sy = 1 + pipSq.x * 0.6 - stretch * -1, sx = 1 / Math.sqrt(max(0.3, sy));
  sq.scale.set(sx, sy + (st === 'title' ? sin(tt * 3) * 0.03 : 0), sx);
  phase += abs(s.vx) * dt * 3.2;
  const onG = s.g >= 0 && st === 'playing';
  if (onG && abs(s.vx) > 0.3) feet.forEach((f, i) => { const a = phase + i * PI; f.position.x = sin(a) * 0.14; f.position.y = max(0, cos(a)) * 0.1; });
  else feet.forEach((f) => { f.position.x *= 0.8; f.position.y *= 0.8; });
  body.position.y = 0.5 + (onG ? abs(sin(phase)) * 0.05 : 0);
  const fly = s.g < 0 && st === 'playing';
  wings.forEach((w, i) => { w.rotation.x = (i ? -1 : 1) * (fly ? 0.6 + sin(tt * 32) * 0.6 : 0.1 + sin(tt * 2) * 0.05 + mouth * 0.5); });
  mouth += (targetMouth - mouth) * min(1, dt * 18);
  jaw.rotation.z = -mouth * 0.8; upper.rotation.z = mouth * 0.25;
  eyeP.scale.y = st === 'dying' || st === 'lost' ? 0.2 : mouth > 0.55 ? 0.35 : sin(tt * 0.9) > 0.995 ? 0.1 : 1;
  if (prop) prop.rotation.y += dt * (fly ? 40 : 8);
}
let camY = 0;
const mFill = $('meter').querySelector('.fill'), mWaves = [...$('meter').querySelectorAll('.waves i')];
function frame(now) {
  requestAnimationFrame(frame);
  const rdt = min(0.5, (now - last) / 1000), dt = min(0.1, rdt); last = now;
  if (document.hidden || !lv) return;
  tt += dt;
  const live = Mic.on && (S.mode === 'voice' || G.state === 'calibrate');
  rms = live ? Mic.rms() : 0;
  const raw = inject != null ? inject : live ? norm(rms) : 0;
  vs += (raw - vs) * (1 - Math.exp(-dt * (raw > vs ? 30 : 8)));
  if (inp.ch) { inp.cT += dt; $('bJump').style.setProperty('--c', min(1, inp.cT / 0.75).toFixed(3)); }
  const walkHeld = inp.kw || inp.bw || inp.dw || (run && run.auto && run.walking && G.state === 'playing');
  dv = max(vs, inp.ch ? 0.4 + 0.6 * min(1, inp.cT / 0.75) : walkHeld ? 0.22 : 0);
  if (G.state === 'calibrate') {
    const l = micLvl(rms); $('mic').querySelector('.fill').style.transform = `scaleX(${(l / 100).toFixed(3)})`; dv = max(dv, l / 100);
    if (cal.ph) { cal.t += rdt; cal.xs.push(rms); $('micProg').style.width = min(100, (cal.t / cal.dur) * 100) + '%'; if (cal.t >= cal.dur) { const r = cal.res; cal.ph = ''; r(cal.xs); } }
  }
  if (G.state === 'playing') { updPlay(dt); const y = run.s.y; if (run.s.g >= 0 || y < camY - 0.5) camY += (y - camY) * min(1, dt * 5); else if (y > camY + 3) camY = y - 3; }
  else if (G.state === 'won') camY = lv.nest[1];
  else if (G.state !== 'paused') T += dt;
  // meter
  mFill.style.transform = `scaleX(${dv.toFixed(3)})`;
  mWaves.forEach((b, k) => { b.style.transform = `scaleY(${(0.15 + dv * 0.85 * (0.55 + 0.45 * abs(sin(tt * 13 + k * 1.7)))).toFixed(3)})`; });
  // world animation
  movers.forEach((m) => { const p = m.userData.p, [x, y] = L.pos(p, T); m.position.set(x, y, 0); const u = m.userData; if (u.sq > 0) { u.sq = max(0, u.sq - dt * 3); const k = sin(u.sq * PI * 3) * u.sq * 0.3; m.scale.set(1 + k, 1 - k, 1 + k); } });
  const d = dummy;
  lv.C.forEach(([x, y], i) => { const g = run.got.has(i); d.position.set(x, y + sin(tt * 3 + i) * 0.08, 0); d.rotation.set(0, tt * 3 + i * 0.4, 0); d.scale.setScalar(g ? 0 : 1); d.updateMatrix(); coinIM.setMatrixAt(i, d.matrix); });
  coinIM.instanceMatrix.needsUpdate = true;
  feaMs.forEach((m, i) => { m.rotation.set(0, tt * 2, 0.4 + sin(tt * 2 + i) * 0.2); m.position.y = lv.F[i][1] + sin(tt * 2.2 + i) * 0.15; });
  flagMs.forEach((f, i) => { f.userData.cloth.rotation.y = sin(tt * 4 + i) * 0.3; });
  if (pads) padMat.opacity = 0.5 + 0.35 * abs(sin(tt * 3.2));
  ring.rotation.y = tt * 1.5; ring.rotation.x = sin(tt) * 0.15; nestM.rotation.y = sin(tt * 1.4) * 0.05;
  const wp = waterGeo.attributes.position, A = wp.array, wx = water.position.x, wa = WORLDS[lv.world].splash;
  for (let i = 0; i < A.length; i += 3) { const x = wBase[i] + wx, z = wBase[i + 2]; A[i + 1] = wa ? sin(x * 0.35 + tt * 1.6) * 0.2 + cos(z * 0.45 + tt * 1.2 + x * 0.1) * 0.18 : (sin(x * 0.9 + z * 0.3) * cos(z * 0.8 - x * 0.2) + 1) * 0.45 + sin(tt + x * 0.2) * 0.08; }
  wp.needsUpdate = true;
  clouds.position.x = sin(tt * 0.05) * 4;
  animPip(dt); updPool(puffs, dt); updPool(flats, dt);
  // camera
  const s = run.s, asp = innerWidth / innerHeight, port = asp < 1;
  camera.fov = port ? 55 : 45;
  if (camMode === 'play') {
    const dist = cl((port ? 9.5 : 13) / (2 * Math.tan((camera.fov * PI) / 360) * asp), 11, 26), cx = (G.state === 'won' ? lv.nest[0] : s.x) + (port ? 1.6 : 3), cy = max(-1.5, G.state === 'dying' || G.state === 'lost' ? run.s.y : camY);
    camT.set(cx, cy + (port ? 2.6 : 2.6), dist * (G.state === 'won' ? 0.7 : 1)); camL.set(cx, cy + (port ? 0.6 : 0.8), 0);
  } else if (camMode === 'shop') { camT.set(pip.position.x, 1.3, port ? 6 : 4.6); camL.set(pip.position.x, port ? -0.2 : 0.15, 0); }
  else { camT.set(pip.position.x + (port ? 0.8 : 2.4), 1.5, port ? 9 : 5.8); camL.set(pip.position.x + (port ? 0.4 : 2.4), port ? 1.0 : 0.75, 0); }
  const k = 1 - Math.exp(-dt * (camMode === 'play' ? 4 : 2.5));
  camera.position.lerp(camT, k); look.lerp(camL, k);
  shake = max(0, shake - dt * 1.5);
  camera.position.x += rnd(-1, 1) * shake * 0.4; camera.position.y += rnd(-1, 1) * shake * 0.4;
  camera.lookAt(look); camera.updateProjectionMatrix();
  sun.position.set(camera.position.x - 8, look.y + 16, 10); sun.target.position.set(camera.position.x, look.y - 2, 0);
  sunDisc.position.set(camera.position.x * 0.85 + 30, 30, -110);
  water.position.x = Math.round(camera.position.x / 4) * 4;
  if (renderer) renderer.render(scene, camera);
}
function resize() { if (renderer) renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); showHint(); }
addEventListener('resize', resize);

// ---------- boot ----------
Ads.init({
  onPause: () => { if (G.state === 'playing') { G.state = 'paused'; G.adPause = true; } },
  onResume: () => { if (G.adPause) { G.adPause = false; G.state = 'playing'; } },
  onMute: () => Sfx.set('muted', true), onUnmute: () => Sfx.set('muted', false),
});
wearHat(S.hat); syncToggles();
if (!renderer) { $('loading').hidden = true; $('nogl').hidden = false; }
else {
  { const g = grantHats(); if (g) setTimeout(() => toast('🔥 Streak reward!' + g), 1500); }
  resize(); toTitle(); camera.position.set(2, 1.6, 7); requestAnimationFrame(frame);
  countdown(); setInterval(countdown, 30000);
  setTimeout(() => { $('loading').classList.add('out'); setTimeout(() => { $('loading').hidden = true; }, 500); G.state === 'title' && ($('title').hidden = false); }, 700);
}

// ---------- QA hook ----------
window.__game = {
  daily: DL, get state() { return G.state; },
  start() { pendingMode = 'tap'; S.mode = 'tap'; play(min(S.un, L.COUNT - 1)); },
  startLevel(i) { pendingMode = 'tap'; if (!Mic.on) S.mode = 'tap'; play(cl(i | 0, 0, L.COUNT - 1)); },
  startDaily() { play(0, { daily: true }); },
  setVolume(v) { inject = v == null ? null : cl(+v, 0, 1); if (G.state === 'playing') $('mode').textContent = voiceOn() ? 'VOICE' : 'TAP'; },
  walk(b) { inp.dw = !!b; },
  tapJump(p = 1) { inp.pend = cl(+p, 0, 1); },
  autoplay(b = true) { if (run) run.auto = !!b; },
  debugWin() { if (G.state === 'playing') { run.s.x = lv.nest[0]; run.s.y = lv.nest[1]; win(); } },
  debugFail() { if (G.state === 'playing') { fail(); } },
  stats() { const s = run && run.s; return { state: G.state, level: run && run.i, daily: run && run.daily, x: s && +s.x.toFixed(2), y: s && +s.y.toFixed(2), goal: lv && lv.nest[0], coins: run && run.coins, feathers: run && run.fea.filter(Boolean).length, time: run && +run.time.toFixed(1), par: lv && lv.par, loudestDb: run && run.loud ? dbOfLvl(run.loud) : 0, bestHop: run && +run.hop.toFixed(2), checkpoint: run && run.cp, mode: voiceOn() ? 'voice' : 'tap', volume: +vs.toFixed(2), totalCoins: S.coins, unlocked: S.un, stars: totalStars(), rank: rank(), streak: S.sk }; },
  levelCount: L.COUNT,
};
