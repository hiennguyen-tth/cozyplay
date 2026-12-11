// Inkfog Isles: sail into fog around a procedural island while a parchment map inks itself.
// QA hook window.__game (read-mostly; tests drive the game with real keyboard/pointer input):
//   state, info(), start() (= today's isle), startVoyage(seed), timeScale,
//   debugOil(v) (set lamp oil), debugTeleport(x,z), debugHeading(h), debugReveal(x,z,r), debugEnd(returned),
//   debugLayers({fog,shadows,pr}), mapImage(cropped), height(x,z), perf()
import * as THREE from 'three';
import { Ads } from '../_shared/ads.js';
import { LB } from '../_shared/leaderboard.js';
import { W, N, CELL, HARBOR, makeIsland, cellsInRadius, tally, PTS, mapMax } from './island.js';
import * as WD from './world.js';
import { InkMap, INKS, renderMap, renderCard, viewOf } from './map.js';
import { sfx, unlock, setOpts, seaLevel } from './audio.js';

const SLUG = 'inkfog-isles', KEY = 'cozyplay.' + SLUG, URL_ = 'https://cozyplay-games.pages.dev/inkfog-isles/';
const $ = (s) => document.querySelector(s), on = (s, f) => { const e = $(s); if (e) e.onclick = (ev) => { sfx('click'); f(ev); }; };
const BASE = { oil: 100, radius: 15, speed: 7.2 };
const RANKS = [['Apprentice', 0], ['Deckhand Mapper', 2500], ['Surveyor', 8000], ['Chartmaster', 20000], ['Fogwalker', 45000], ['Grand Cartographer', 90000]];
const CASK = 12;
const SPY = { r: 38, cost: 5, cd: 8 };
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (n) => Math.round(n).toLocaleString('en-US');

// ---------- save ----------
let sv = { fame: 0, best: 0, daily: {}, streak: { d: 0, n: 0 }, sfx: 1, mus: 1, ink: 0, tut: 0, atlas: [] };
try { Object.assign(sv, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* storage unavailable */ }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch (e) { /* ignore */ } };
const rankOf = (f) => { let i = 0; RANKS.forEach((r, k) => { if (f >= r[1]) i = k; }); return i; };
setOpts({ sfx: !!sv.sfx, music: !!sv.mus });

// ---------- renderer ----------
const canvas = $('#c');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) { $('#load').hidden = true; $('#nogl').hidden = false; throw e; }
const PR_MAX = Math.min(devicePixelRatio, 2);
let pr = PR_MAX, prT = 0, prF = 0, prMs = 0;
renderer.setPixelRatio(pr);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = WD.skyTexture();
scene.fog = new THREE.Fog('#e6dccb', 70, 190);
const cam = new THREE.PerspectiveCamera(45, 1, 0.5, 600);
scene.add(new THREE.HemisphereLight('#e4eefa', '#b49a70', 1.7));
const sun = new THREE.DirectionalLight('#fff1d6', 2.3);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 160 });
sun.shadow.bias = -0.0008;
scene.add(sun, sun.target);

// reveal mask shared by the 3D fog and the parchment map (white = charted)
const MS = 256, mask = document.createElement('canvas'); mask.width = mask.height = MS;
const mx = mask.getContext('2d', { willReadFrequently: true }); // CPU canvas: no GPU readback when uploaded as a texture
const maskTex = new THREE.CanvasTexture(mask);
maskTex.flipY = false; maskTex.generateMipmaps = false; maskTex.minFilter = THREE.LinearFilter;
const fog = WD.buildFog(maskTex); scene.add(fog);
const boat = WD.buildBoat(); scene.add(boat);
const wpRing = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.6, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff7d6', transparent: true, opacity: 0.8, depthWrite: false }));
wpRing.visible = false; scene.add(wpRing);
// wake particles
const WAKE = 60, wakeG = new THREE.BufferGeometry(), wakeP = new Float32Array(WAKE * 3), wakeA = [];
wakeG.setAttribute('position', new THREE.BufferAttribute(wakeP, 3));
const wake = new THREE.Points(wakeG, new THREE.PointsMaterial({ color: '#ffffff', size: 0.7, transparent: true, opacity: 0.75, depthWrite: false }));
wake.frustumCulled = false; scene.add(wake);
for (let i = 0; i < WAKE; i++) { wakeA.push({ t: 9, vx: 0, vz: 0 }); wakeP[i * 3 + 1] = -5; }

let world = null, isl = null, map = null, sea = null, harbor = null, wonders = [], casks = [];
function resetMask() { mx.clearRect(0, 0, MS, MS); maskTex.needsUpdate = true; } // alpha = charted
function paint(x, z, r) {
  const f = MS / (2 * W), px = (x + W) * f, pz = (z + W) * f, pr = r * f;
  const g = mx.createRadialGradient(px, pz, 0, px, pz, pr);
  g.addColorStop(0, '#fff'); g.addColorStop(0.62, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)');
  mx.globalCompositeOperation = 'source-over'; mx.fillStyle = g; mx.beginPath(); mx.arc(px, pz, pr, 0, 6.283); mx.fill();
  maskDirty = true;
}
let maskDirty = false;

function loadIsland(seed) {
  if (world) { scene.remove(world); world.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); }); }
  isl = makeIsland(seed);
  world = new THREE.Group();
  sea = WD.buildSea(isl); world.add(WD.buildTerrain(isl), sea, WD.buildFlora(isl));
  harbor = WD.buildHarbor(); world.add(harbor);
  wonders = isl.disc.map((d) => { const g = WD.buildWonder(d); world.add(g); return g; });
  casks = isl.casks.map((c) => { const g = WD.buildCask(); g.position.set(c.x, 0.2, c.z); world.add(g); return g; });
  scene.add(world);
  resetMask();
  map = new InkMap(isl, mask, 512, INKS[sv.ink] ? INKS[sv.ink][1] : INKS[0][1]);
}

// ---------- state ----------
let state = 'loading', V = null, timeScale = 1;
const B = { x: 0, z: 0, h: 0, v: 0, tv: 0 };
const keys = new Set();
let steer = null, wp = null, zoom = 1, shake = 0, lastPaint = 0, hudT = 0, mapT = 0, bumpT = 0, titleT = 0;

function startRun(mode, seed) {
  unlock();
  if (!isl || isl.seed !== seed) loadIsland(seed); else { resetMask(); map = new InkMap(isl, mask, 512, INKS[sv.ink][1]); }
  const rk = mode === 'voyage' ? rankOf(sv.fame) : 0; // daily isle: everyone sails the same boat
  V = {
    mode, seed, rk, oilMax: BASE.oil * (1 + 0.08 * rk), radius: BASE.radius * (1 + 0.05 * rk), speed: BASE.speed * (1 + 0.03 * rk),
    oil: 0, t: 0, rev: new Uint8Array(N * N), cnt: [0, 0, 0, 0], found: new Set(), casks: new Set(), route: [], spy: null, spyCd: 0,
    low: false, adUsed: false, over: false, dist: 0,
  };
  V.oil = V.oilMax;
  wonders.forEach((g) => (g.visible = true)); casks.forEach((g) => (g.visible = true));
  Object.assign(B, { x: HARBOR.x - 2.5, z: HARBOR.z - 7, h: 0, v: 0, tv: 0 });
  steer = wp = null; keys.clear(); camLook.set(B.x, 0, B.z - 4);
  reveal(B.x, B.z, V.radius + 4);
  $('#title').hidden = true; $('#hud').hidden = false; $('#bDock').hidden = true;
  fog.userData.mats.forEach((m) => (m.uniforms.uLow.value = 0));
  $('#vig').classList.remove('low'); $('#home').classList.remove('urgent');
  renderComms();
  state = 'playing';
  Ads.gameplayStart();
  hint(sv.tut ? '' : matchMedia('(pointer:coarse)').matches ? 'Touch and hold the sea where you want to sail' : 'Hold the mouse on the sea to steer, or use WASD / arrow keys');
  toast(`<b>Isle of ${isl.name}</b>${mode === 'daily' ? "Today's isle: the same for every cartographer" : 'An uncharted voyage'}`, 3200);
}

// reveal fog + queue map ink for newly charted cells, nearest first
function reveal(x, z, r) {
  paint(x, z, r);
  const ks = cellsInRadius(x, z, r * 0.8).filter((k) => !V.rev[k]);
  const cx = (k) => -W + ((k % N) + 0.5) * CELL - x, cz = (k) => -W + (Math.floor(k / N) + 0.5) * CELL - z;
  ks.sort((a, b) => cx(a) ** 2 + cz(a) ** 2 - cx(b) ** 2 - cz(b) ** 2);
  for (const k of ks) { V.rev[k] = 1; V.cnt[isl.T[k]]++; map.push(k); }
}

function liveScore() { return V.cnt[2] * PTS.coast + V.cnt[3] * PTS.land + V.cnt[1] * PTS.shallow + isl.disc.filter((d) => V.found.has(d.id)).reduce((a, d) => a + d.pts, 0); }
const lampK = () => (V.oil > 25 ? 1 : 0.55 + 0.45 * Math.max(0, V.oil) / 25);
const dockD = () => Math.hypot(B.x - (HARBOR.x - 2.5), B.z - (HARBOR.z - 1));

// ---------- input ----------
const ray = new THREE.Raycaster(), seaPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v2 = new THREE.Vector2(), hit = new THREE.Vector3();
function seaPoint(cx, cy) {
  v2.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(v2, cam);
  return ray.ray.intersectPlane(seaPlane, hit) ? { x: hit.x, z: hit.z } : null;
}
const ptrs = new Map();
let pinch0 = 0, zoom0 = 1;
canvas.addEventListener('pointerdown', (e) => {
  unlock();
  if (state !== 'playing') return;
  canvas.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); zoom0 = zoom; steer = null; return; }
  steer = seaPoint(e.clientX, e.clientY); wp = null; tut(1);
});
canvas.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  p.x = e.clientX; p.y = e.clientY;
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; zoom = Math.min(1.45, Math.max(0.7, zoom0 * pinch0 / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)))); return; }
  if (steer) steer = seaPoint(e.clientX, e.clientY) || steer;
});
const up = (e) => { if (!ptrs.delete(e.pointerId)) return; if (steer) { const land = solid(steer.x, steer.z); wp = { x: steer.x, z: steer.z, land, best: 1e9, t: V ? V.t : 0 }; steer = null; } };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', (e) => { zoom = Math.min(1.45, Math.max(0.7, zoom * (e.deltaY > 0 ? 1.08 : 0.93))); }, { passive: true });
const KMAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
addEventListener('keydown', (e) => {
  unlock();
  if (KMAP[e.code]) { keys.add(KMAP[e.code]); wp = null; if (state === 'playing') { e.preventDefault(); tut(1); } }
  if (state !== 'playing') return;
  if (e.code === 'Space') { e.preventDefault(); spyglass(); }
  else if (e.code === 'KeyM') toggleMap();
  else if (e.code === 'Enter' && !$('#bDock').hidden) dock();
  else if (e.code === 'Escape' || e.code === 'KeyP') pause();
});
addEventListener('keyup', (e) => { if (KMAP[e.code]) keys.delete(KMAP[e.code]); });
addEventListener('blur', () => keys.clear());

// ---------- actions ----------
function spyglass() {
  if (state !== 'playing' || V.spy || V.spyCd > 0) return;
  if (V.oil <= SPY.cost + 1) { toast('Not enough oil for the spyglass'); return; }
  V.oil -= SPY.cost; V.spy = { t: 0, x: B.x, z: B.z }; V.spyCd = SPY.cd; sfx('spy'); tut(3);
  floatText('-' + SPY.cost + ' oil', '#oilT');
}
function dock() { if (state === 'playing' && V.away && dockD() < 9.5) endRun(true); }

function find(d) {
  V.found.add(d.id); map.wonder(d); sfx('wonder');
  const g = wonders[d.id]; g.scale.setScalar(1.25); g.userData.pop = 0.6;
  let extra = '';
  if (d.oil) { V.oil = Math.min(V.oilMax, V.oil + d.oil); extra = ` · +${d.oil} oil from the hermit's lamp`; }
  toast(`<b>Sketched: ${d.name}</b>+${d.pts} map points${extra}`, 3000);
  floatWorld('+' + d.pts, d.x, 3, d.z);
  pop('#woT'); renderComms();
}

// ---------- update ----------
const fwd = new THREE.Vector3(), camLook = new THREE.Vector3(), camOff = new THREE.Vector3();
function solid(x, z) {
  const hx = x - (HARBOR.x + 4), hz = z - (HARBOR.z + 4);
  return isl.height(x, z) > -0.75 || hx * hx + hz * hz < 40;
}
// pointer steering helpers: keep targets on the water, steer around land, slide along the coast on contact
const clearRay = (h, len) => {
  const sx = Math.sin(h), sz = -Math.cos(h);
  for (let s = 1.2; s <= Math.max(len, 2.4); s += 1.2) for (const o of [0, 1, -1]) if (solid(B.x + sx * s - sz * o, B.z + sz * s + sx * o)) return false;
  return true;
};
let stallT = 0, backT = 0;
let side = 1, sideT = 0;
function avoid(want, len, dt) {
  if (len < 1.5 || clearRay(want, len)) { sideT -= dt; return want; }
  if (sideT <= 0) { // choose the side whose free heading is nearer the target, then stick with it for a while
    for (let k = 1; k <= 10; k++) { if (clearRay(want + k * 0.26, len)) { side = 1; break; } if (clearRay(want - k * 0.26, len)) { side = -1; break; } }
  }
  sideT = 1.5;
  for (let k = 1; k <= 12; k++) { const h = want + side * k * 0.26; if (clearRay(h, len)) return h; }
  return want + side * Math.PI / 2;
}
function slide(dt) {
  const e = 0.8, gx = isl.height(B.x + e, B.z) - isl.height(B.x - e, B.z), gz = isl.height(B.x, B.z + e) - isl.height(B.x, B.z - e), gl = Math.hypot(gx, gz);
  if (gl < 1e-4) return false;
  const nx = gx / gl, nz = gz / gl, dot = fwd.x * nx + fwd.z * nz;
  let tx = fwd.x - nx * dot, tz = fwd.z - nz * dot; const tl = Math.hypot(tx, tz);
  if (tl < 0.15) return false;
  tx /= tl; tz /= tl;
  const st = B.v * dt * tl, sg = Math.sign(B.v || 1), px = B.x + tx * st - nx * 0.02, pz = B.z + tz * st - nz * 0.02;
  if (solid(px, pz) || solid(px + tx * 1.5 * sg, pz + tz * 1.5 * sg)) return false;
  B.x = px; B.z = pz; B.v *= 0.985; V.dist += Math.abs(st);
  return true;
}
function update(dt) {
  V.t += dt;
  // controls -> throttle / turn
  let thr = 0, turn = 0;
  const k = (c) => keys.has(c);
  if (keys.size) {
    thr = k('u') ? 1 : k('d') ? -0.35 : (k('l') || k('r') ? 0.45 : 0);
    turn = (k('r') ? 1 : 0) - (k('l') ? 1 : 0);
  } else {
    const tgt = steer || wp; // a held finger keeps its true target (we route around land); a tap course was clamped to the shore when set
    if (tgt) {
      const dx = tgt.x - B.x, dz = tgt.z - B.z, d = Math.hypot(dx, dz);
      const head = avoid(Math.atan2(dx, -dz), Math.min(11, d), dt);
      let diff = head - B.h; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      turn = Math.max(-1, Math.min(1, diff * 2.2));
      thr = Math.min(1, Math.max(0, (d - 1.5) / 7)) * (Math.abs(diff) > 1.8 ? 0.35 : 1);
      if (backT > 0) { backT -= dt; thr = -0.45; turn = -turn; }
      if (!steer && wp) {
        // tap-to-course: arrive, or stop cleanly when the course stops making progress (e.g. a dead-end bay)
        if (d < 2.5) wp = null;
        else if (d < wp.best - 1) { wp.best = d; wp.t = V.t; } else if (V.t - wp.t > (wp.land ? 2.5 : 5)) { if (!wp.land) toast('Course blocked by land: pick another heading'); wp = null; } // land taps: follow the coast toward it, stop when no closer
      }
    }
  }
  if (V.oil <= 0) thr *= 0.25;
  B.v += (thr * V.speed - B.v) * Math.min(1, dt * (thr ? 1.1 : 0.7));
  B.tv += (turn * 1.75 * (0.55 + 0.45 * Math.min(1, Math.abs(B.v) / V.speed)) - B.tv) * Math.min(1, dt * 6);
  B.h += B.tv * dt;
  fwd.set(Math.sin(B.h), 0, -Math.cos(B.h));
  const nx = B.x + fwd.x * B.v * dt, nz = B.z + fwd.z * B.v * dt, bow = Math.sign(B.v || 1) * 1.7;
  const blocked = (x, z) => solid(x + fwd.x * bow, z + fwd.z * bow) || solid(x, z) || solid(x + fwd.x * bow * 0.5 - fwd.z * 0.8, z + fwd.z * bow * 0.5 + fwd.x * 0.8) || solid(x + fwd.x * bow * 0.5 + fwd.z * 0.8, z + fwd.z * bow * 0.5 - fwd.x * 0.8);
  const x0 = B.x, z0 = B.z;
  if (!blocked(nx, nz) || (!solid(nx, nz) && isl.height(nx, nz) < isl.height(B.x, B.z) - 1e-3)) { V.dist += Math.hypot(nx - B.x, nz - B.z); B.x = nx; B.z = nz; }
  else if (!blocked(nx, B.z)) { B.x = nx; B.v *= 0.96; }
  else if (!blocked(B.x, nz)) { B.z = nz; B.v *= 0.96; }
  else if (!slide(dt)) {
    if (Math.abs(B.v) > 1.5 && V.t - bumpT > 0.6) { bumpT = V.t; sfx('bump'); shake = 0.35; }
    B.v *= -0.3;
  }
  // pointer steering watchdog: if the hull makes no headway for a second, back off and try the other side
  if ((steer || wp) && !keys.size && thr > 0.3 && Math.hypot(B.x - x0, B.z - z0) < 0.3 * dt) {
    if ((stallT += dt) > 1) { stallT = 0; side = -side; sideT = 2.5; backT = 0.9; }
  } else stallT = Math.max(0, stallT - dt);
  const r0 = Math.hypot(B.x, B.z);
  if (r0 > 112) { B.x *= 112 / r0; B.z *= 112 / r0; B.v *= 0.5; if (!V.edgeT || V.t - V.edgeT > 6) { V.edgeT = V.t; toast('The fog is too thick out there. Turn back!'); } }
  // oil
  const burn = (0.12 + 0.72 * Math.min(1, Math.abs(B.v) / V.speed)) * dt;
  if (V.oil > 0) {
    V.oil -= burn;
    if (!V.low && V.oil < 25) { V.low = true; sfx('low'); toast('<b>Lamp oil low!</b>Your light is shrinking. Head back to the harbour ⚓', 3500); $('#vig').classList.add('low'); $('#home').classList.add('urgent'); }
    if (V.oil <= 0) { V.oil = 0; lampOut(); return; }
  }
  // reveal (10 Hz) + route
  const R = V.radius * lampK();
  if (V.t - lastPaint > 0.1) { lastPaint = V.t; reveal(B.x, B.z, R); const l = V.route[V.route.length - 1]; if (!l || Math.hypot(l[0] - B.x, l[1] - B.z) > 2) V.route.push([B.x, B.z]); }
  if (V.spy) {
    V.spy.t += dt; const sr = R + (SPY.r - R) * Math.min(1, V.spy.t / 1.1);
    reveal(V.spy.x, V.spy.z, sr);
    for (const d of isl.disc) if (!V.found.has(d.id) && Math.hypot(d.x - V.spy.x, d.z - V.spy.z) < sr * 0.85) find(d);
    if (V.spy.t > 1.2) V.spy = null;
  }
  if (V.spyCd > 0) V.spyCd = Math.max(0, V.spyCd - dt);
  for (const d of isl.disc) if (!V.found.has(d.id) && Math.hypot(d.x - B.x, d.z - B.z) < R * 0.85) find(d);
  isl.casks.forEach((c, i) => {
    if (V.casks.has(i) || Math.hypot(c.x - B.x, c.z - B.z) > 3) return;
    V.casks.add(i); casks[i].visible = false; sfx('cask');
    V.oil = Math.min(V.oilMax, V.oil + CASK); floatText('+' + CASK + ' oil', '#oilT'); pop('.oil'); renderComms();
    if (V.low && V.oil >= 25) { V.low = false; $('#vig').classList.remove('low'); $('#home').classList.remove('urgent'); }
  });
  if (dockD() > 28) V.away = true;
  const inDock = V.away && dockD() < 9.5;
  if ($('#bDock').hidden === inDock) { $('#bDock').hidden = !inDock; if (inDock) { sfx('bell'); } }
  fog.userData.mats.forEach((m) => (m.uniforms.uLow.value += ((V.low ? 1 : 0) - m.uniforms.uLow.value) * dt));
  seaLevel(Math.abs(B.v));
  if (V.dist > 14) tut(2);
}

function lampOut() {
  sfx('out'); toast('<b>Your lamp went out</b>The fog closes in…', 2500);
  state = 'adrift'; Ads.gameplayStop();
  setTimeout(() => {
    if (V.mode === 'voyage' && !V.adUsed) {
      modal(`<h2>Lamp out!</h2><p>You are adrift in the fog. A fishing boat can tow you home, but your map gets soaked: <b>half points</b> and no commission pay.</p>
        <button class="pbtn ad" id="mAd">▶ Watch ad: refill the lamp (+40 oil)</button><button class="pbtn" id="mTow">Get towed home</button>`);
      on('#mAd', async () => { const ok = await Ads.reward('refill-oil'); if (!ok) return; /* no ad: nothing granted, the card stays open (the ads adapter shows "No ad available right now") */ closeModal(); if (ok) { V.adUsed = true; V.oil = 40; V.low = false; state = 'playing'; Ads.gameplayStart(); $('#vig').classList.remove('low'); toast('🕯 The lamp flares back to life!'); } else endRun(false); });
      on('#mTow', () => { closeModal(); endRun(false); });
    } else endRun(false);
  }, 1600);
}

// ---------- end of run ----------
const today = () => LB.dailySeed();
const dayStr = (seed) => String(seed).replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3');
function endRun(returned) {
  if (V.over) return; V.over = true; state = 'over'; Ads.gameplayStop();
  wp = steer = null; keys.clear(); $('#bDock').hidden = true; $('#hint').hidden = true;
  map.flush();
  const t = tally(isl, { revealed: V.rev, found: V.found, casks: V.casks.size, oil: V.oil, returned });
  V.result = t; V.returned = returned;
  sfx(returned ? 'win' : 'fail');
  const prevBest = sv.best, rk0 = rankOf(sv.fame);
  sv.fame += t.total; sv.best = Math.max(sv.best, t.total);
  let dailyNew = false;
  if (V.mode === 'daily') {
    dailyNew = t.total > (sv.daily[V.seed] || 0);
    sv.daily = { [V.seed]: Math.max(sv.daily[V.seed] || 0, t.total) }; // keep only today's entry
    if (returned && sv.streak.d !== V.seed) {
      const y = new Date(Date.UTC(+String(V.seed).slice(0, 4), +String(V.seed).slice(4, 6) - 1, +String(V.seed).slice(6, 8) - 1));
      const ys = y.getUTCFullYear() * 10000 + (y.getUTCMonth() + 1) * 100 + y.getUTCDate();
      sv.streak = { d: V.seed, n: sv.streak.d === ys ? sv.streak.n + 1 : 1 };
    }
  }
  // atlas thumbnail
  try {
    const th = renderMap(isl, V.rev, mask, V.found, V.route, 220, map.ink, true, viewOf(V.rev));
    sv.atlas.unshift({ n: isl.name, s: t.total, d: new Date().toISOString().slice(0, 10), m: V.mode, img: th.toDataURL('image/jpeg', 0.7) });
    sv.atlas = sv.atlas.slice(0, 12);
  } catch (e) { /* ignore */ }
  persist();
  const rk1 = rankOf(sv.fame);
  if (V.mode === 'daily') LB.submit(SLUG, 'daily-' + V.seed, t.total);
  LB.submit(SLUG, 'best', t.total);
  setTimeout(() => results(t, returned, t.total > prevBest, dailyNew, rk1 > rk0), returned ? 900 : 300);
}
function results(t, returned, newBest, dailyNew, rankUp) {
  const rows = [
    [`🗺 Island mapped: ${t.mapPct}%`, 0, 1], [`Coastline charted (${t.coastPct}%)`, t.coast * PTS.coast], [`Land surveyed (${t.landPct}%)`, t.land * PTS.land],
    ['Shallows sounded', t.shallow * PTS.shallow], [`Wonders sketched (${t.wonders}/${isl.disc.length})`, t.wonderPts],
  ];
  if (returned) rows.push([`Commissions (${t.done.filter(Boolean).length}/3)`, t.comm], [`Oil left (${Math.floor(V.oil)})`, t.oilPts]);
  else rows.push(['Soaked map: lamp out at sea', -(t.raw - t.total)]);
  const rk = rankOf(sv.fame), nx = RANKS[rk + 1];
  const fameP = nx ? ((sv.fame - RANKS[rk][1]) / (nx[1] - RANKS[rk][1])) * 100 : 100;
  const isDaily = V.mode === 'daily';
  modal(`<div class="rgrid"><div><h2>${returned ? '⚓ Home safe!' : '🌫 Towed home'}</h2>
    <p>Isle of ${isl.name} · ${isDaily ? "Today's isle" : 'Uncharted voyage'}</p>
    <div id="resMap"></div></div><div>
    <div class="total" id="resTot">0</div>
    ${newBest || dailyNew ? `<span class="newb">${dailyNew && isDaily ? 'New best today!' : 'New best!'}</span>` : ''}
    <ul class="tally">${rows.map(([k, v, hd], i) => `<li class="${v < 0 ? 'neg' : ''}${hd ? ' hd' : ''}" style="animation-delay:${0.15 + i * 0.12}s"><span>${k}</span><b>${hd ? '' : v < 0 ? '−' + fmt(-v) : '+' + fmt(v)}</b></li>`).join('')}</ul>
    ${rankUp ? `<p>🎉 New rank: <b>${RANKS[rk][0]}</b> (bigger lamp and tank on voyages)</p>` : ''}
    <p class="sm">${RANKS[rk][0]} · ${fmt(sv.fame)} fame${nx ? ` · next: ${nx[0]} at ${fmt(nx[1])}` : ''}${isDaily ? ` · 🔥 streak ${sv.streak.n || 0}` : ''}</p>
    <div class="fame"><b style="width:${fameP}%"></b></div>
    ${LB.name() ? '' : `<div class="nick"><input id="nkI" maxlength="16" placeholder="Nickname for the leaderboard" aria-label="Nickname"><button id="nkB">Save</button></div>${LB.privacyNote()}`}
    <button class="pbtn go" id="mExp">🖼 Export map image</button>
    <div class="two"><button class="pbtn" id="mLB">🏆 Leaderboard</button><button class="pbtn" id="mShare" data-share>📣 Share</button></div>
    ${!isDaily && !V.famed ? '<button class="pbtn ad" id="mFame">▶ Watch ad: double the fame from this map</button>' : ''}
    <div class="two"><button class="pbtn" id="mAgain">${isDaily ? 'Chart it again' : 'New voyage'}</button><button class="pbtn" id="mHome">Home</button></div></div></div>`, 'res');
  const m = renderMap(isl, V.rev, mask, V.found, V.route, 640, map.ink, true, viewOf(V.rev)); m.className = 'res-map'; $('#resMap').append(m);
  // count the total up
  const el = $('#resTot'), t0 = performance.now(), dur = REDUCED ? 1 : 1200;
  const tick = (n) => { const k = Math.min(1, (n - t0) / dur); el.textContent = fmt(t.total * (1 - (1 - k) ** 3)) + ' pts'; if (k < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  if (returned) confetti();
  on('#nkB', () => { const n = LB.setName($('#nkI').value); if (n.length >= 2) { $('#nkI').closest('.nick').nextElementSibling.remove(); $('#nkI').closest('.nick').remove(); toast('Hi, ' + n + '!'); if (isDaily) LB.submit(SLUG, 'daily-' + V.seed, t.total); LB.submit(SLUG, 'best', t.total); } });
  on('#mExp', () => exportMap(t));
  on('#mLB', openLB);
  on('#mShare', () => share(t));
  on('#mFame', async () => { const ok = await Ads.reward('double-fame'); if (ok && !V.famed) { V.famed = true; sv.fame += t.total; persist(); toast(`+${fmt(t.total)} fame`); const b = $('#mFame'); if (b) b.remove(); } });
  on('#mAgain', async () => { closeModal(); await Ads.interstitial('run-end'); startRun(V.mode, isDaily ? today() : (Math.random() * 1e9) | 0); });
  on('#mHome', () => { closeModal(); toTitle(); }); // no midgame ad on a navigation button (CrazyGames ad rules)
}
function cardCanvas(t) {
  const who = LB.name() ? 'Charted by ' + LB.name() : 'Charted by a wandering cartographer';
  return renderCard({
    isl, revealed: V.rev, mask, found: V.found, route: V.route, ink: map.ink, score: t.total,
    sub: `${who} · ${V.mode === 'daily' ? "Daily isle " + dayStr(V.seed) : 'Uncharted voyage'}`,
    line: `Map ${t.mapPct}% · Coast ${t.coastPct}% · Wonders ${t.wonders}/${isl.disc.length} · ${V.returned ? 'Docked safely' : 'Towed home'}`,
    url: URL_ ? URL_.replace('https://', '') : '',
  });
}
function exportMap(t) {
  const c = cardCanvas(t), name = `inkfog-${isl.name.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.png`;
  c.toBlob(async (blob) => {
    if (!blob) { toast('Could not create the image'); return; }
    const file = typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null;
    if (!window.CZ_PORTAL && file && navigator.canShare && matchMedia('(pointer:coarse)').matches && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Inkfog Isles map', text: `My map of the Isle of ${isl.name}: ${fmt(t.total)} pts` }); return; } catch (e) { /* fall back to download */ }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('🖼 Map image saved');
  }, 'image/png');
}
async function share(t) {
  if (window.CZ_PORTAL) return; // portal builds: no off-site links
  const text = `🗺 I mapped ${t.mapPct}% of the Isle of ${isl.name} in Inkfog Isles: ${fmt(t.total)} pts${V.mode === 'daily' ? " on today's isle" : ''}. Can you beat my map?`;
  try { if (navigator.share) { await navigator.share({ title: 'Inkfog Isles', text, url: URL_ }); return; } } catch (e) { return; }
  try { await navigator.clipboard.writeText(text + ' ' + URL_); toast('Copied to clipboard!'); } catch (e) { toast('Share: ' + URL_); }
}
function openLB() { LB.openPanel(SLUG, [{ id: 'daily-' + today(), label: "Today's isle" }, { id: 'best', label: 'Best map' }], { onName: () => toast('Nickname saved') }); }
function confetti() {
  if (REDUCED) return;
  const cols = ['#e0644a', '#ffcf6b', '#5fb0d8', '#4fae6a', '#f6ead0'];
  for (let i = 0; i < 40; i++) {
    const d = document.createElement('i'); d.style.cssText = `position:absolute;left:${50 + (Math.random() - 0.5) * 40}%;top:30%;width:8px;height:12px;background:${cols[i % 5]};border-radius:2px;transition:transform 1.6s cubic-bezier(.2,.7,.4,1),opacity 1.6s;`;
    $('#fx').append(d);
    requestAnimationFrame(() => { d.style.transform = `translate(${(Math.random() - 0.5) * 600}px,${200 + Math.random() * 400}px) rotate(${Math.random() * 720}deg)`; d.style.opacity = '0'; });
    setTimeout(() => d.remove(), 1700);
  }
}

// ---------- visuals per frame ----------
function animate(t, dt) {
  sea.userData.u.uT.value = t;
  fog.userData.mats.forEach((m) => (m.uniforms.uT.value = t));
  harbor.userData.glow.material.opacity = 0.75 + Math.sin(t * 2.4) * 0.25;
  harbor.userData.ring.material.opacity = V && !$('#bDock').hidden ? 0.9 : 0.35 + Math.sin(t * 2) * 0.15;
  wonders.forEach((g, i) => {
    if (g.userData.glow) g.userData.glow.material.opacity = 0.6 + Math.sin(t * 2 + i) * 0.3;
    if (g.userData.pop > 0) { g.userData.pop -= dt; g.scale.setScalar(1 + Math.max(0, g.userData.pop) * 0.4 * Math.sin(g.userData.pop * 20)); }
  });
  casks.forEach((g, i) => { g.position.y = 0.15 + Math.sin(t * 1.7 + i) * 0.15; g.rotation.y = t * 0.4 + i; });
  // boat
  const ud = boat.userData;
  boat.position.set(B.x, Math.sin(t * 1.6) * 0.12, B.z);
  boat.rotation.y = -B.h;
  ud.body.rotation.z = -B.tv * 0.12 + Math.sin(t * 1.3) * 0.03;
  ud.body.rotation.x = Math.sin(t * 1.9) * 0.025 + Math.min(0.08, B.v * 0.006);
  ud.sail.rotation.y = -B.tv * 0.25 + Math.sin(t * 0.7) * 0.05;
  ud.flag.rotation.y = Math.PI / 2 + Math.sin(t * 6) * 0.25;
  const flick = V && V.low ? 0.55 + Math.random() * 0.3 + Math.sin(t * 9) * 0.1 : 1;
  const lit = V && state !== 'title' ? (V.oil > 0 ? lampK() * flick : 0.05) : 1;
  ud.light.intensity = 14 * lit; ud.lampMat.color.setRGB(1, 0.82 * lit + 0.1, 0.48 * lit + 0.05);
  // wake
  let wi = Math.floor(t * 20) % WAKE;
  if (Math.abs(B.v) > 0.8 && state === 'playing') {
    const a = wakeA[wi]; a.t = 0; wakeP[wi * 3] = B.x - Math.sin(B.h) * 1.8 + (Math.random() - 0.5) * 0.6; wakeP[wi * 3 + 2] = B.z + Math.cos(B.h) * 1.8 + (Math.random() - 0.5) * 0.6;
    a.vx = Math.cos(B.h) * (Math.random() - 0.5) * 1.5; a.vz = Math.sin(B.h) * (Math.random() - 0.5) * 1.5;
  }
  for (let i = 0; i < WAKE; i++) { const a = wakeA[i]; a.t += dt; wakeP[i * 3] += a.vx * dt; wakeP[i * 3 + 2] += a.vz * dt; wakeP[i * 3 + 1] = a.t < 1.6 ? 0.15 : -5; }
  wakeG.attributes.position.needsUpdate = true;
  // waypoint ring
  const tg = steer || wp;
  wpRing.visible = !!tg && state === 'playing';
  if (tg) { wpRing.position.set(tg.x, 0.3, tg.z); wpRing.scale.setScalar(1 + Math.sin(t * 5) * 0.12); }
}

function camera(dt, t) {
  if (state === 'title' || state === 'loading') {
    const a = Math.sin(t * 0.06) * 0.9; cam.position.set(HARBOR.x + Math.sin(a) * 62, 44, HARBOR.z - 12 + Math.cos(a) * 62); cam.lookAt(HARBOR.x, 0, HARBOR.z - 22); return;
  }
  const portrait = innerHeight > innerWidth;
  camOff.set(0, portrait ? 60 : 40, portrait ? 30 : 27).multiplyScalar(zoom);
  const lx = B.x + Math.sin(B.h) * 4, lz = B.z - Math.cos(B.h) * 4 + (portrait ? -4 : 0);
  const k = 1 - Math.exp(-dt * 3);
  camLook.x += (lx - camLook.x) * k; camLook.z += (lz - camLook.z) * k;
  cam.position.set(camLook.x + camOff.x, camOff.y, camLook.z + camOff.z);
  if (shake > 0 && !REDUCED) { cam.position.x += (Math.random() - 0.5) * shake; cam.position.y += (Math.random() - 0.5) * shake; shake -= dt; }
  cam.lookAt(camLook.x, 0, camLook.z);
  sun.position.set(B.x + 30, 60, B.z + 20); sun.target.position.set(B.x, 0, B.z);
}

// ---------- HUD ----------
function hud() {
  const pct = Math.max(0, V.oil / V.oilMax);
  $('#oilB').style.width = pct * 100 + '%'; $('#oilT').textContent = Math.ceil(V.oil);
  $('.oil').classList.toggle('low', V.oil < 25);
  // v2.1: headline = island mapped % (coast + land + wonders, by map points); coastline % stays in the tooltip, results, commissions
  const wp = isl.disc.filter((d) => V.found.has(d.id)).reduce((a, d) => a + d.pts, 0);
  $('#coT').textContent = Math.round((100 * (V.cnt[2] * PTS.coast + V.cnt[3] * PTS.land + wp)) / mapMax(isl)) + '%';
  $('#coT').parentNode.title = `Island mapped (coast, land, wonders) · coastline ${Math.round((100 * V.cnt[2]) / isl.cnt[2])}%`;
  $('#woT').textContent = V.found.size + '/' + isl.disc.length;
  $('#scT').textContent = fmt(liveScore());
  const dx = HARBOR.x - 2.5 - B.x, dz = HARBOR.z - 1 - B.z;
  $('#homeA').style.transform = `rotate(${Math.atan2(dz, dx)}rad)`;
  $('#homeT').textContent = Math.round(Math.hypot(dx, dz)) + ' m';
  const sp = $('#bSpy'); sp.disabled = V.spyCd > 0 || V.oil <= SPY.cost + 1; $('#spyCd').style.setProperty('--p', (V.spyCd / SPY.cd) * 100 + '%');
}
function renderComms() {
  if (!V) return;
  const t = tally(isl, { revealed: V.rev, found: V.found, casks: V.casks.size, oil: V.oil, returned: true });
  $('#comms').innerHTML = isl.commissions.map((m, i) => `<li class="${t.done[i] && m.kind !== 'oil' ? 'ok' : ''}">${m.text}</li>`).join('');
}
const miniC = document.createElement('canvas'); miniC.width = miniC.height = 300; $('#mini').prepend(miniC);
function miniMap(dt) {
  const n = map.step(dt);
  const q = $('#quill');
  if (n) sfx('ink');
  mapT += dt;
  if ((n && mapT > 0.12) || mapT > 0.3) {
    mapT = 0; map.compose(V.route.concat([[B.x, B.z]]), { x: B.x, z: B.z, heading: B.h });
    const o = map.mini(miniC, { x: B.x, z: B.z }), s = $('#mini').clientWidth / miniC.width;
    q.classList.toggle('on', map.queue.length > 0 || n > 0);
    if (map.nib) { q.style.left = (map.nib[0] - o.ox) * o.k * s + 'px'; q.style.top = (map.nib[1] - o.oy) * o.k * s - 18 + 'px'; }
  }
}
function toggleMap() {
  const f = $('#mapFull');
  if (f.hidden) { if (state !== 'playing') return; $('#mfSlot').append(map.view); f.hidden = false; state = 'map'; }
  else { f.hidden = true; state = 'playing'; }
}

// ---------- UI helpers ----------
function toast(html, ms = 2200) {
  const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = html; $('#toasts').append(el);
  while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 450); }, ms);
}
function pop(sel) { const e = $(sel); if (!e) return; const p = e.closest('.pill') || e; p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); }
function floatText(txt, sel) {
  const r = $(sel).closest('.pill').getBoundingClientRect(), el = document.createElement('div'); el.className = 'ft'; el.textContent = txt;
  el.style.left = r.right + 8 + 'px'; el.style.top = r.top + 'px'; // beside the pill, so it never covers another counter $('#fx').append(el); setTimeout(() => el.remove(), 1100);
}
const pv = new THREE.Vector3();
function floatWorld(txt, x, y, z) {
  pv.set(x, y, z).project(cam);
  const el = document.createElement('div'); el.className = 'ft'; el.textContent = txt;
  el.style.left = ((pv.x + 1) / 2) * innerWidth + 'px'; el.style.top = ((1 - pv.y) / 2) * innerHeight + 'px'; $('#fx').append(el); setTimeout(() => el.remove(), 1100);
}
function modal(html, cls = '') { const m = $('#modal'), c = m.querySelector('.card'); c.className = 'card m ' + cls; c.innerHTML = html; c.scrollTop = 0; m.hidden = false; }
function closeModal() { $('#modal').hidden = true; }
let tutStep = 0;
function hint(txt) { $('#hint').hidden = !txt; $('#hintT').textContent = txt; $('#hint .hand').hidden = !txt || tutStep > 0; }
function tut(s) {
  if (sv.tut || s <= tutStep) return;
  if (s === 1) { tutStep = 1; hint(''); }
  if (s === 2 && tutStep === 1) { tutStep = 2; hint('Watch your map ink itself as the fog lifts ↗'); setTimeout(() => tutStep === 2 && hint(matchMedia('(pointer:coarse)').matches ? `Tap the Spyglass to see much further (costs ${SPY.cost} oil)` : `Spyglass (Space): see much further, costs ${SPY.cost} oil`), 4500); setTimeout(() => tutStep === 2 && tut(3), 10000); }
  if (s === 3 && tutStep >= 1) { tutStep = 3; hint(''); sv.tut = 1; persist(); }
}

function pause() {
  if (state !== 'playing') return; state = 'paused';
  modal(`<h2>Paused</h2>${settingsHtml()}<button class="pbtn go" id="mRes">Resume</button><button class="pbtn" id="mHow">How to play</button><button class="pbtn ghost" id="mQuit">Abandon voyage (map ×0.5)</button>`);
  bindSettings(); on('#mRes', () => { closeModal(); state = 'playing'; }); on('#mHow', () => howTo(() => { state = 'playing'; pause(); })); on('#mQuit', () => { closeModal(); state = 'playing'; endRun(false); });
}
function settingsHtml(full) {
  const rk = rankOf(sv.fame);
  return `<div class="tog">Sound effects <button id="tS" aria-pressed="${!!sv.sfx}">${sv.sfx ? 'On' : 'Off'}</button></div><div class="tog">Music <button id="tM" aria-pressed="${!!sv.mus}">${sv.mus ? 'On' : 'Off'}</button></div>` +
    (full ? `<p class="sm">Ink colour (new colours unlock with rank)</p><div class="inks">${INKS.map(([n, c], i) => `<button data-ink="${i}" style="background:${c}" aria-label="${n} ink${i > rk ? ' (locked)' : ''}" aria-pressed="${sv.ink === i}" ${i > rk ? 'disabled' : ''}></button>`).join('')}</div>
    <button class="pbtn" id="tR">Reset progress</button>` : '');
}
function bindSettings() {
  on('#tS', () => { sv.sfx = sv.sfx ? 0 : 1; persist(); setOpts({ sfx: !!sv.sfx }); $('#tS').textContent = sv.sfx ? 'On' : 'Off'; $('#tS').setAttribute('aria-pressed', !!sv.sfx); });
  on('#tM', () => { sv.mus = sv.mus ? 0 : 1; persist(); setOpts({ music: !!sv.mus }); $('#tM').textContent = sv.mus ? 'On' : 'Off'; $('#tM').setAttribute('aria-pressed', !!sv.mus); });
  document.querySelectorAll('[data-ink]').forEach((b) => { b.onclick = () => { sfx('click'); sv.ink = +b.dataset.ink; persist(); document.querySelectorAll('[data-ink]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }; });
  on('#tR', () => {
    modal(`<h2>Reset progress?</h2><p>This deletes your fame, rank, best scores, streak and atlas on this device. Leaderboard entries stay.</p><div class="two"><button class="pbtn" id="rNo">Keep</button><button class="pbtn go" id="rYes">Reset</button></div>`);
    on('#rNo', closeModal);
    on('#rYes', () => { sv = { fame: 0, best: 0, daily: {}, streak: { d: 0, n: 0 }, sfx: sv.sfx, mus: sv.mus, ink: 0, tut: 0, atlas: [] }; persist(); closeModal(); toTitle(); toast('Progress reset'); });
  });
}
function howTo(back) {
  const touch = matchMedia('(pointer:coarse)').matches;
  modal(`<h2>How to chart</h2>
    <p>⛵ ${touch ? 'Touch and hold the sea to steer toward your finger, or tap to set a course.' : 'Hold the mouse on the sea to steer, click to set a course, or use WASD / arrow keys.'}</p>
    <p>🌫 Your lamp lifts the fog. Everything you see is inked onto your map: coastline is worth the most.</p>
    <p>⭐ Sail close to wonders to sketch them. 🛢 Grab floating casks for oil.</p>
    <p>🔭 Spyglass (${touch ? 'button' : 'Space'}): see far, even inland. Costs ${SPY.cost} oil.</p>
    <p>⚓ Dock inside the ring at the lighthouse before the oil runs out. Commissions only pay if you dock. Lamp out = soaked map (half points).</p>
    <p>🗓 Today's isle is the same for everyone. Uncharted voyages use your rank upgrades.</p>
    <button class="pbtn go" id="mOk">Got it</button>`);
  on('#mOk', () => { closeModal(); if (typeof back === 'function') back(); });
}
function atlas() {
  const a = sv.atlas || [];
  modal(`<h2>📖 Your atlas</h2>${a.length ? `<div class="atlas">${a.map((m) => `<figure><img src="${m.img}" alt="Map of the Isle of ${m.n}"><figcaption>${m.n}<br>${fmt(m.s)} pts · ${m.d}${m.m === 'daily' ? ' · daily' : ''}</figcaption></figure>`).join('')}</div>` : '<p>No maps yet. Chart an island and it will be bound here.</p>'}<button class="pbtn go" id="mOk">Close</button>`);
  on('#mOk', closeModal);
}

// ---------- title ----------
function toTitle() {
  state = 'title'; $('#hud').hidden = true; $('#title').hidden = false; closeModal(); $('#mapFull').hidden = true;
  const seed = LB.dailySeed();
  if (!isl || isl.seed !== seed) loadIsland(seed);
  // a few fog holes so the island peeks through behind the logo
  resetMask(); V = null; boat.visible = true; Object.assign(B, { x: HARBOR.x - 2.5, z: HARBOR.z - 7, h: 0, v: 0, tv: 0 });
  paint(B.x, B.z - 8, 30); paint(B.x - 22, B.z - 30, 16); paint(B.x + 26, B.z - 26, 14);
  $('#dName').textContent = 'Isle of ' + isl.name;
  const db = sv.daily[seed];
  $('#dStat').textContent = db ? `Your best today: ${fmt(db)} pts` : 'Not charted yet today';
  $('#streak').textContent = '🔥 ' + (sv.streak.n || 0);
  $('#rank').textContent = RANKS[rankOf(sv.fame)][0];
}
on('#bDaily', () => startRun('daily', LB.dailySeed()));
on('#bVoy', () => startRun('voyage', (Math.random() * 1e9) | 0));
on('#bPause', pause);
on('#mini', toggleMap); on('#mfX', toggleMap);
on('#bSpy', spyglass); on('#bDock', dock);
on('#bSet', () => { modal(`<h2>Settings</h2>${settingsHtml(true)}<button class="pbtn go" id="mOk">Done</button>`); bindSettings(); on('#mOk', closeModal); });
on('#bHow', () => howTo()); on('#bLB', openLB); on('#bAtlas', atlas);

function countdown() {
  const n = new Date(), next = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + 1), s = Math.max(0, (next - n) / 1000 | 0);
  $('#cd').textContent = `New isle in ${String(s / 3600 | 0).padStart(2, '0')}:${String((s / 60 | 0) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
setInterval(countdown, 1000); countdown();

// ---------- loop ----------
function resize() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = innerHeight > innerWidth ? 52 : 45; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const prof = { upd: 0, map: 0, gl: 0 };
let last = performance.now(), last0 = last, clock = 0, frames = 0, ftAcc = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (document.hidden) { last = last0 = now; return; }
  const raw = Math.min(0.1, (now - last) / 1000); last = now;
  const dt = raw * timeScale; clock += dt; frames++; ftAcc += (now - last0) / 1000;
  // adaptive resolution: keep weak GPUs smooth by trading pixels for frame rate
  prT += (now - last0) / 1000; prF++; prMs += now - last0; last0 = now;
  if (prT > 2) { const ms = prMs / prF; const np = ms > 26 ? Math.max(0.5, pr * 0.8) : ms < 14 ? Math.min(PR_MAX, pr * 1.1) : pr; if (Math.abs(np - pr) > 0.01) { pr = np; renderer.setPixelRatio(pr); resize(); } prT = prF = prMs = 0; }
  let p0 = performance.now();
  if (state === 'playing') for (let r = dt; r > 1e-6 && state === 'playing'; r -= 0.1) update(Math.min(r, 0.1)); // substeps keep collision exact at any timeScale
  let p1 = performance.now(); prof.upd += p1 - p0;
  if (V && (state === 'playing' || state === 'map' || state === 'adrift')) { miniMap(dt); if ((hudT += dt) > 0.1) { hudT = 0; hud(); } }
  p0 = performance.now(); prof.map += p0 - p1;
  if (maskDirty) { maskDirty = false; maskTex.needsUpdate = true; }
  animate(clock, dt); camera(dt, clock);
  renderer.render(scene, cam);
  prof.gl += performance.now() - p0;
}
Ads.init({ onPause: () => { if (state === 'playing') pause(); }, onMute: () => setOpts({ muted: true }), onUnmute: () => setOpts({ muted: false }) });

window.__game = {
  get state() { return state; },
  get timeScale() { return timeScale; }, set timeScale(v) { timeScale = v; },
  start() { startRun('daily', LB.dailySeed()); },
  startVoyage(seed) { startRun('voyage', seed ?? 12345); },
  info() {
    return {
      state, mode: V && V.mode, seed: isl && isl.seed, name: isl && isl.name, islandHash: isl && isl.hash,
      boat: { x: +B.x.toFixed(2), z: +B.z.toFixed(2), h: +B.h.toFixed(3), v: +B.v.toFixed(2) },
      oil: V && +V.oil.toFixed(1), oilMax: V && V.oilMax, radius: V && V.radius * lampK(), t: V && V.t, low: V && V.low,
      cnt: V && V.cnt.slice(), totals: isl && isl.cnt, coastPct: V && Math.round((100 * V.cnt[2]) / isl.cnt[2]), mapPct: V && $('#coT') && parseInt($('#coT').textContent, 10), score: V && liveScore(),
      inkQueue: map && map.queue.length, found: V ? [...V.found] : [], casksGot: V ? V.casks.size : 0, casksTaken: V ? [...V.casks] : [],
      disc: isl && isl.disc.map((d) => ({ id: d.id, type: d.type, name: d.name, x: d.x, z: d.z })), casks: isl && isl.casks,
      scr: (pv.set(B.x, 0, B.z).project(cam), { x: ((pv.x + 1) / 2) * innerWidth, y: ((1 - pv.y) / 2) * innerHeight }),
      harbor: { x: HARBOR.x - 2.5, z: HARBOR.z - 1 }, dockVisible: !$('#bDock').hidden, result: V && V.result, commissions: isl && isl.commissions,
      route: V ? V.route.length : 0, settings: { sfx: sv.sfx, mus: sv.mus, ink: sv.ink }, fame: sv.fame, best: sv.best,
    };
  },
  height(x, z) { return isl.height(x, z); },
  debugOil(v) { V.oil = v; },
  debugTeleport(x, z) { B.x = x; B.z = z; },
  debugEnd(r) { endRun(!!r); },
  mapImage(view) { map.flush(); map.compose(V.route, { x: B.x, z: B.z, heading: B.h }); return (view ? renderMap(isl, V.rev, mask, V.found, V.route, 900, map.ink, true, viewOf(V.rev)) : map.view).toDataURL('image/png'); },
  debugHeading(h) { B.h = h; },
  debugReveal(x, z, r) { reveal(x, z, r); }, // staging helper for store covers
  debugLayers(o) { if ('fog' in o) fog.visible = o.fog; if ('shadows' in o) { renderer.shadowMap.enabled = o.shadows; sun.castShadow = o.shadows; } if ('pr' in o) { renderer.setPixelRatio(o.pr); resize(); } },
  perf() { const r = { pixelRatio: +pr.toFixed(2), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, frames, avgFrameMs: +(1000 * ftAcc / Math.max(1, frames)).toFixed(1) };
    for (const k in prof) { r[k + 'Ms'] = +(prof[k] / Math.max(1, frames)).toFixed(1); prof[k] = 0; } frames = 0; ftAcc = 0; return r; },
};

// boot
const lb = $('.lbar b'); lb.style.width = '60%';
loadIsland(LB.dailySeed());
requestAnimationFrame((t) => { last = t; lb.style.width = '100%'; toTitle(); setTimeout(() => $('#load').classList.add('out'), 250); setTimeout(() => ($('#load').hidden = true), 800); requestAnimationFrame(loop); });
