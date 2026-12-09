// Hushlight world: builds a level's meshes from the parsed grid (procedural geometry and
// canvas textures only) and animates mirrors, doors, sigils, items and moonbeams.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CS, key, cellAt } from './logic.js';

export const WALL_H = 3.4, BEAM_Y = 1.3;
const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

// ---------- canvas textures ----------
const texCache = {};
function canvasTex(name, w, h, draw, repeat = true) {
  if (texCache[name]) return texCache[name];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return (texCache[name] = t);
}
export function glowTex() {
  return canvasTex('glow', 128, 128, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
  }, false);
}
function noiseDots(g, w, h, n, col, r0, r1, seed) {
  const R = rnd(seed); g.fillStyle = col;
  for (let i = 0; i < n; i++) { g.globalAlpha = 0.04 + R() * 0.08; g.beginPath(); g.arc(R() * w, R() * h, r0 + R() * (r1 - r0), 0, 7); g.fill(); }
  g.globalAlpha = 1;
}
const TEX = {
  tiles: () => canvasTex('tiles', 256, 256, (g, w) => {
    g.fillStyle = '#5a3a35'; g.fillRect(0, 0, w, w);
    const R = rnd(7);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const l = 38 + R() * 10; g.fillStyle = `hsl(${12 + R() * 10},38%,${l}%)`;
      g.fillRect(x * 64 + 3, y * 64 + 3, 58, 58);
    }
    noiseDots(g, w, w, 500, '#000', 1, 4, 3);
  }),
  planks: () => canvasTex('planks', 256, 256, (g, w) => {
    const R = rnd(11);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = `hsl(${26 + R() * 8},${40 + R() * 12}%,${24 + R() * 8}%)`; g.fillRect(0, i * 32, w, 32);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, i * 32, w, 2); g.fillRect(((i * 97) % 200) + 20, i * 32, 2, 32);
      g.strokeStyle = 'rgba(255,220,180,.06)';
      for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(0, i * 32 + 6 + k * 6 + R() * 3); g.bezierCurveTo(80, i * 32 + R() * 30, 170, i * 32 + R() * 30, w, i * 32 + 8 + k * 6); g.stroke(); }
    }
  }),
  slate: () => canvasTex('slate', 256, 256, (g, w) => {
    g.fillStyle = '#2b3043'; g.fillRect(0, 0, w, w);
    noiseDots(g, w, w, 700, '#9ab', 1, 5, 5);
    g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 3; g.strokeRect(0, 0, w, w);
    g.strokeStyle = 'rgba(214,176,94,.5)'; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i < 5; i++) { const a = (i * 4 * Math.PI) / 5 - Math.PI / 2; g.lineTo(w / 2 + Math.cos(a) * 30, w / 2 + Math.sin(a) * 30); }
    g.closePath(); g.stroke();
  }),
  glasswall: () => canvasTex('glasswall', 256, 410, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1d2f55'); gr.addColorStop(1, '#0d1628');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    noiseDots(g, w, h * 0.6, 60, '#fff', 0.5, 1.4, 9);
    g.fillStyle = '#6b5a45'; g.fillRect(0, h - 70, w, 70);           // brick footing
    g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = h - 70; y < h; y += 14) g.fillRect(0, y, w, 2);
    g.fillStyle = '#c9d6cf'; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 78, w, 8); g.fillRect(0, 0, 8, h); g.fillRect(w / 2 - 4, 0, 8, h - 70);
    g.fillRect(0, (h - 70) / 2, w, 6);
    // ivy
    const R = rnd(21); g.fillStyle = '#3f6b3c';
    for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(R() * w, h - 70 - R() * 160, 6, 3, R() * 3, 0, 7); g.fill(); }
  }),
  wallpaper: () => canvasTex('wallpaper', 256, 410, (g, w, h) => {
    g.fillStyle = '#23403a'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(255,240,200,.05)'; g.fillRect(x, 0, 14, h); }
    g.fillStyle = 'rgba(230,200,140,.12)';
    for (let y = 30; y < h - 120; y += 56) for (let x = 16; x < w; x += 64) { g.beginPath(); g.ellipse(x + ((y / 56) % 2) * 32, y, 6, 11, 0, 0, 7); g.fill(); }
    g.fillStyle = '#4a2e22'; g.fillRect(0, h - 120, w, 120);                 // wainscot
    g.fillStyle = '#5c3a2a'; for (let x = 10; x < w; x += 128) g.fillRect(x, h - 108, 108, 92);
    g.fillStyle = '#8a6a3a'; g.fillRect(0, h - 124, w, 6);
  }),
  stone: () => canvasTex('stone', 256, 410, (g, w, h) => {
    g.fillStyle = '#39405a'; g.fillRect(0, 0, w, h);
    const R = rnd(31);
    for (let y = 0; y < h; y += 41) for (let x = -((y / 41) % 2) * 32; x < w; x += 64) {
      g.fillStyle = `hsl(${225 + R() * 12},${14 + R() * 8}%,${24 + R() * 8}%)`; g.fillRect(x + 2, y + 2, 60, 37);
    }
    noiseDots(g, w, h, 400, '#000', 1, 4, 17);
  }),
  books: () => canvasTex('books', 256, 410, (g, w, h) => {
    g.fillStyle = '#2a170f'; g.fillRect(0, 0, w, h);
    const R = rnd(41), cols = ['#7a2e2e', '#2e4a7a', '#3e6b3a', '#8a6a2a', '#5a3a6a', '#a8784a', '#3a5a5a'];
    for (let s = 0; s < 5; s++) {
      const y0 = 10 + s * 80; let x = 8;
      while (x < w - 10) {
        const bw = 9 + R() * 12, bh = 52 + R() * 18;
        g.fillStyle = cols[(R() * cols.length) | 0]; g.fillRect(x, y0 + 70 - bh, bw, bh);
        g.fillStyle = 'rgba(255,220,150,.35)'; g.fillRect(x + 2, y0 + 70 - bh + 8, bw - 4, 3);
        x += bw + 1 + (R() < 0.1 ? 14 : 0);
      }
      g.fillStyle = '#5a3a22'; g.fillRect(0, y0 + 70, w, 10);
    }
    g.fillStyle = '#4a2c1a'; g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h);
  }),
  ceiling: (theme) => canvasTex('ceil-' + theme, 256, 256, (g, w) => {
    g.fillStyle = theme === 'greenhouse' ? '#0e1a33' : theme === 'library' ? '#1d130e' : '#111528'; g.fillRect(0, 0, w, w);
    if (theme !== 'library') noiseDots(g, w, w, 90, '#fff', 0.6, 1.6, 13);
    if (theme === 'dome') { // painted constellations
      const R = rnd(99); g.strokeStyle = 'rgba(214,176,94,.55)'; g.fillStyle = '#ffe9b0'; g.lineWidth = 1.5;
      for (let c = 0; c < 2; c++) {
        let x = 40 + R() * 170, y = 40 + R() * 170; g.beginPath(); g.moveTo(x, y);
        for (let i = 0; i < 4; i++) { g.fillRect(x - 2, y - 2, 4, 4); x = Math.max(10, Math.min(246, x + (R() - 0.5) * 90)); y = Math.max(10, Math.min(246, y + (R() - 0.5) * 90)); g.lineTo(x, y); }
        g.stroke(); g.fillRect(x - 2, y - 2, 4, 4);
      }
    }
    g.fillStyle = theme === 'greenhouse' ? '#9fb3a8' : '#2e1f16';
    g.fillRect(0, 0, w, 6); g.fillRect(0, 0, 6, w);
  }),
  door: () => canvasTex('door', 128, 256, (g, w, h) => {
    g.fillStyle = '#5c3624'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#3a2016'; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h / 2 - 24); g.strokeRect(14, h / 2 + 6, w - 28, h / 2 - 22);
    g.fillStyle = '#d6b05e'; g.beginPath(); g.arc(w - 18, h / 2, 6, 0, 7); g.fill();
  }, false),
  paper: () => canvasTex('paper', 128, 160, (g, w, h) => {
    g.fillStyle = '#f2e6c8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#7a6040'; g.lineWidth = 1;
    for (let s = 0; s < 3; s++) for (let l = 0; l < 5; l++) { g.beginPath(); g.moveTo(10, 24 + s * 44 + l * 5); g.lineTo(w - 10, 24 + s * 44 + l * 5); g.stroke(); }
    g.fillStyle = '#3a2a1a';
    const R = rnd(5); for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(14 + R() * (w - 28), 24 + ((i / 6) | 0) * 44 + ((R() * 5) | 0) * 5, 2.4, 0, 7); g.fill(); }
  }, false),
  mirror: () => canvasTex('mirror', 128, 128, (g, w) => {
    const gr = g.createLinearGradient(0, 0, w, w); gr.addColorStop(0, '#dff2ff'); gr.addColorStop(0.45, '#6f8fb8'); gr.addColorStop(1, '#1c2a48');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
    g.fillStyle = 'rgba(255,255,255,.55)';
    for (const [o, t] of [[18, 14], [44, 6], [84, 10]]) { g.beginPath(); g.moveTo(o, 0); g.lineTo(o + t, 0); g.lineTo(0, o + t); g.lineTo(0, o); g.closePath(); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, w - 8);
  }, false),
  beam: () => canvasTex('beamstreak', 32, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const R = rnd(3);
    for (let i = 0; i < 26; i++) { const y = R() * h; const gr = g.createLinearGradient(0, y, 0, y + 30); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(R() * w, y, 2 + R() * 3, 30); }
  }),
  sky: () => canvasTex('sky', 1024, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#02030c'); gr.addColorStop(0.55, '#0c1638'); gr.addColorStop(1, '#1b2a5c');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const R = rnd(77);
    for (let i = 0; i < 900; i++) { g.globalAlpha = 0.3 + R() * 0.7; g.fillStyle = R() < 0.1 ? '#ffe7b8' : '#dfe8ff'; g.fillRect(R() * w, R() * h * 0.7, R() < 0.06 ? 2 : 1, R() < 0.06 ? 2 : 1); }
    g.globalAlpha = 1;
  }, false),
};

const THEMES = {
  greenhouse: { floor: 'tiles', wall: 'glasswall', fog: 0x0b1830, fogD: 0.045, hemi: [0x6f8fd0, 0x2a1a18, 1.05], wallEm: 0.28 },
  library: { floor: 'planks', wall: 'wallpaper', fog: 0x0e0d1a, fogD: 0.05, hemi: [0x5a6aa0, 0x24140e, 0.95], wallEm: 0.12 },
  dome: { floor: 'slate', wall: 'stone', fog: 0x0a0f24, fogD: 0.045, hemi: [0x6878c0, 0x1a1428, 1.0], wallEm: 0.2 },
  finale: { floor: 'slate', wall: 'stone', fog: 0x0f1a3a, fogD: 0.028, hemi: [0x8aa0e0, 0x2a2040, 1.2], wallEm: 0.25 },
};

// ---------- shared materials ----------
let M = null;
function mats() {
  if (M) return M;
  M = {
    brass: new THREE.MeshStandardMaterial({ color: 0xc9a14a, metalness: 0.75, roughness: 0.35 }),
    darkwood: new THREE.MeshStandardMaterial({ color: 0x4a2c1c, roughness: 0.7 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x7a4e30, roughness: 0.65 }),
    mirror: new THREE.MeshStandardMaterial({ map: TEX.mirror(), color: 0xc8d8f0, metalness: 0.5, roughness: 0.15, emissive: 0xffffff, emissiveMap: TEX.mirror(), emissiveIntensity: 0.35 }),
    mirrorLit: new THREE.MeshStandardMaterial({ map: TEX.mirror(), color: 0xd8f0ff, metalness: 0.4, roughness: 0.1, emissive: 0x9fe0ff, emissiveMap: TEX.mirror(), emissiveIntensity: 1.1 }),
    soil: new THREE.MeshStandardMaterial({ color: 0x3a2618, roughness: 1 }),
    pot: new THREE.MeshStandardMaterial({ color: 0xa0583a, roughness: 0.8 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x4f8a4a, roughness: 0.8, flatShading: true }),
    leaf2: new THREE.MeshStandardMaterial({ color: 0x6aa85a, roughness: 0.8, flatShading: true }),
    sigilOff: new THREE.MeshStandardMaterial({ color: 0x6a4aa8, emissive: 0x5a2ea8, emissiveIntensity: 0.9, roughness: 0.3, flatShading: true }),
    sigilOn: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xbff4ff, emissiveIntensity: 3, roughness: 0.2, flatShading: true }),
    stoneped: new THREE.MeshStandardMaterial({ color: 0x5a6078, roughness: 0.8 }),
    prism: new THREE.MeshStandardMaterial({ color: 0xd8f0ff, emissive: 0x7aa0ff, emissiveIntensity: 0.8, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.85, flatShading: true }),
    jar: new THREE.MeshStandardMaterial({ color: 0xd8ffe0, roughness: 0.1, transparent: true, opacity: 0.45 }),
    jarGlow: new THREE.MeshBasicMaterial({ color: 0xc8ff9a }),
    cloth: new THREE.MeshStandardMaterial({ color: 0x7a3044, roughness: 0.95 }),
    paper: new THREE.MeshStandardMaterial({ map: TEX.paper(), emissive: 0xffe0a0, emissiveIntensity: 0.35, side: THREE.DoubleSide, roughness: 0.9 }),
    door: new THREE.MeshStandardMaterial({ map: TEX.door(), roughness: 0.7 }),
    exitGlow: new THREE.MeshBasicMaterial({ color: 0xffc070 }),
    window: new THREE.MeshBasicMaterial({ color: 0xdff4ff }),
    beamCore: new THREE.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }),
    beamGlow: new THREE.MeshBasicMaterial({ color: 0x7fd8ff, map: TEX.beam(), transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    beamHalo: new THREE.MeshBasicMaterial({ color: 0x3a8ad0, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }),
    rug: new THREE.MeshStandardMaterial({ color: 0x6a2a3a, roughness: 1 }),
  };
  return M;
}

function glowSprite(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size);
  return s;
}

const cx = (x) => x * CS + CS / 2;
/** mark meshes as static: they are merged per material after the level is built (fewer draw calls) */
const ST = (...ms) => { for (const m of ms) m.userData.static = true; return ms[0]; };

export class World {
  constructor(scene) {
    this.scene = scene;
    this.root = null;
    this.beamPool = [];
    this.beamLights = [];
    this.time = 0;
  }

  dispose() {
    if (!this.root) return;
    this.scene.remove(this.root);
    this.root.traverse((o) => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); });
    this.root = null; this.beamPool = []; this.beamLights = [];
  }

  build(L, P) {
    this.dispose();
    const m = mats(), th = THEMES[L.def.theme], root = (this.root = new THREE.Group());
    this.L = L; this.theme = th;
    this.scene.add(root);
    this.scene.fog = new THREE.FogExp2(th.fog, th.fogD);
    this.scene.background = new THREE.Color(th.fog);
    // lights
    const hemi = new THREE.HemisphereLight(th.hemi[0], th.hemi[1], th.hemi[2]);
    root.add(hemi); this.hemi = hemi; this.sky = null;
    const moon = new THREE.DirectionalLight(0x9fb8ff, 0.35); moon.position.set(-10, 20, -6); root.add(moon);
    // floor + ceiling
    const W = L.w * CS, H = L.h * CS;
    const ft = TEX[th.floor]().clone(); ft.needsUpdate = true; ft.repeat.set(L.w, L.h);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.85 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, 0, H / 2); floor.receiveShadow = true; root.add(floor);
    if (L.def.theme !== 'finale') {
      const ct = TEX.ceiling(L.def.theme).clone(); ct.needsUpdate = true; ct.repeat.set(L.w, L.h);
      const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: ct, color: L.def.theme === 'dome' ? 0xc0c8e0 : 0x8890a0 }));
      ceil.rotation.x = Math.PI / 2; ceil.position.set(W / 2, WALL_H, H / 2); root.add(ceil);
    } else this.buildSky(root, W, H);
    // walls (merged per material)
    const wallGeos = [], shelfGeos = [];
    for (let z = 0; z < L.h; z++) for (let x = 0; x < L.w; x++) {
      const c = L.grid[z][x];
      if (c === '#' || c === 'W' || c === 'X' || c === 'L') {
        const g = new THREE.BoxGeometry(CS, WALL_H, CS); g.translate(cx(x), WALL_H / 2, cx(z)); wallGeos.push(g);
      } else if (c === 'K') {
        const g = new THREE.BoxGeometry(CS, WALL_H - 0.2, CS * 0.9); g.translate(cx(x), (WALL_H - 0.2) / 2, cx(z)); shelfGeos.push(g);
      }
    }
    const wt = TEX[th.wall]();
    const wallMat = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.9, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: th.wallEm });
    const walls = new THREE.Mesh(mergeGeometries(wallGeos), wallMat); walls.receiveShadow = true; walls.castShadow = true; root.add(walls);
    if (shelfGeos.length) {
      const bt = TEX.books();
      const shelves = new THREE.Mesh(mergeGeometries(shelfGeos), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.85, emissive: 0xffffff, emissiveMap: bt, emissiveIntensity: 0.05 }));
      shelves.castShadow = shelves.receiveShadow = true; root.add(shelves);
    }
    wallGeos.forEach((g) => g.dispose()); shelfGeos.forEach((g) => g.dispose());

    this.mirrorObjs = {}; this.sigilObjs = []; this.doorObjs = []; this.itemObjs = []; this.prismObjs = []; this.anim = [];
    // moon windows
    for (const s of L.def.src) this.buildWindow(root, s);
    // props
    const R = rnd(L.w * 31 + L.h);
    for (let z = 0; z < L.h; z++) for (let x = 0; x < L.w; x++) {
      const c = L.grid[z][x];
      if (c === 'g') this.buildPlanter(root, x, z, R);
      else if (c === 'T') this.buildTable(root, x, z, R);
      else if (c === 'Y') this.buildPrism(root, x, z);
      else if (c === 'X') this.buildExit(root, x, z, false);
      else if (c === 'L') this.buildExit(root, x, z, true);
      else if (c === 'O') this.buildTelescope(root, x, z);
      else if (c === 'M') this.buildMusicBox(root, x, z);
    }
    for (const k in P.mirrors) this.buildStand(root, k, P.mirrors[k], !!L.mirrors[k]);
    for (const s of L.sigils) this.buildSigil(root, s, P.latched.includes(s.id));
    for (const d of L.doors) this.buildDoor(root, d);
    for (const it of L.items) if (!P.taken.includes(it.id)) this.buildItem(root, it);
    this.buildDecor(root, L, R);
    this.bake(root);
    // beam light pool
    for (let i = 0; i < 3; i++) { const l = new THREE.PointLight(0x9fe0ff, 0, 7, 1.6); root.add(l); this.beamLights.push(l); }
    // dust motes
    const n = 260, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = R() * W; pos[i * 3 + 1] = 0.3 + R() * 2.6; pos[i * 3 + 2] = R() * H; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.motes = new THREE.Points(pg, new THREE.PointsMaterial({ map: glowTex(), color: 0xbfe0ff, size: 0.09, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
    root.add(this.motes);
    this.jars = [];
  }

  /** Merge every static mesh into one mesh per material. */
  bake(root) {
    root.updateMatrixWorld(true);
    const buckets = new Map(), done = [];
    root.traverse((o) => {
      if (!o.isMesh || !o.userData.static) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
      g.morphAttributes = {}; g.clearGroups();
      const b = buckets.get(o.material.uuid) || { m: o.material, gs: [] };
      b.gs.push(g); buckets.set(o.material.uuid, b); done.push(o);
    });
    done.forEach((o) => { o.parent.remove(o); o.geometry.dispose(); });
    for (const b of buckets.values()) {
      const merged = mergeGeometries(b.gs);
      b.gs.forEach((g) => g.dispose());
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, b.m); mesh.castShadow = mesh.receiveShadow = true; root.add(mesh);
    }
  }

  buildSky(root, W, H) {
    const sky = new THREE.Mesh(new THREE.SphereGeometry(80, 32, 16), new THREE.MeshBasicMaterial({ map: TEX.sky(), side: THREE.BackSide, fog: false }));
    sky.position.set(W / 2, 0, H / 2); root.add(sky); this.sky = sky;
    const moon = new THREE.Mesh(new THREE.SphereGeometry(4, 32, 16), new THREE.MeshBasicMaterial({ color: 0xeef4ff, fog: false }));
    moon.position.set(W / 2 + 6, 26, -22); root.add(moon);
    const halo = glowSprite(0x9fc8ff, 26, 0.6); halo.material.fog = false; halo.position.copy(moon.position); root.add(halo);
    this.moon = moon; this.moonHalo = halo;
    // dome ribs (open roof)
    const rim = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 0.18, 0.4), mats().brass);
    for (const [px, pz, ry] of [[W / 2, -0.1, 0], [W / 2, H + 0.1, 0], [-0.1, H / 2, 1], [W + 0.1, H / 2, 1]]) {
      const r = rim.clone(); r.position.set(px, WALL_H + 0.09, pz); if (ry) { r.rotation.y = Math.PI / 2; r.scale.x = (H + 0.4) / (W + 0.4); } root.add(r);
    }
  }

  buildWindow(root, s) {
    const m = mats();
    const [dx, dz] = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] }[s.dir];
    const px = cx(s.x) + dx * (CS / 2 + 0.01), pz = cx(s.z) + dz * (CS / 2 + 0.01);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), m.window);
    disc.position.set(px, BEAM_Y + 0.4, pz); disc.lookAt(px + dx, BEAM_Y + 0.4, pz + dz); root.add(ST(disc));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.07, 8, 32), m.brass);
    ring.position.copy(disc.position); ring.lookAt(px + dx, BEAM_Y + 0.4, pz + dz); root.add(ST(ring));
    // cross bars
    for (const r of [0, Math.PI / 2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.05), m.brass); b.position.copy(disc.position); b.lookAt(px + dx, BEAM_Y + 0.4, pz + dz); b.rotateZ(r); root.add(ST(b)); }
    const gl = glowSprite(0xaee4ff, 3.2, 0.8); gl.position.set(px + dx * 0.2, BEAM_Y + 0.4, pz + dz * 0.2); root.add(gl);
    const pl = new THREE.PointLight(0x9fd0ff, 6, 9, 1.5); pl.position.set(px + dx * 0.6, BEAM_Y + 0.4, pz + dz * 0.6); root.add(pl);
  }

  buildStand(root, k, o, fixed) {
    const m = mats(), [x, z] = k.split(',').map(Number);
    const g = new THREE.Group(); g.position.set(cx(x), 0, cx(z)); root.add(g);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.16, 20), fixed ? m.brass : m.stoneped);
    base.position.y = 0.08; base.castShadow = true; g.add(ST(base));
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 8), m.brass); post.position.y = 0.5; g.add(ST(post));
    if (!fixed) { // empty-stand cradle hint
      const cr = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 6, 16, Math.PI), m.brass); cr.position.y = 0.86; cr.rotation.z = Math.PI; g.add(ST(cr));
    }
    const piv = new THREE.Group(); piv.position.y = BEAM_Y; g.add(piv);
    // oval vanity mirror in a brass ring, swung in a U-shaped yoke
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.05, 8, 40), m.brass); frame.scale.set(1, 1.18, 1.6); frame.castShadow = true; piv.add(frame);
    const back = new THREE.Mesh(new THREE.CircleGeometry(0.46, 40), m.darkwood); back.scale.set(1, 1.18, 1); piv.add(back);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.43, 40), m.mirror); glass.scale.set(1, 1.18, 1); glass.position.z = 0.03; piv.add(glass);
    const glass2 = glass.clone(); glass2.position.z = -0.03; glass2.rotation.y = Math.PI; piv.add(glass2);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), m.brass); cap.position.y = 0.6; piv.add(cap);
    for (const sx of [-1, 1]) { const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 8), m.brass); pin.rotation.z = Math.PI / 2; pin.position.x = sx * 0.52; piv.add(pin); }
    piv.visible = !!o;
    piv.rotation.y = o === '\\' ? -Math.PI / 4 : Math.PI / 4;
    this.mirrorObjs[k] = { g, piv, glass: [glass, glass2], target: piv.rotation.y };
  }
  setMirror(k, o) {
    const mo = this.mirrorObjs[k]; if (!mo) return;
    mo.piv.visible = !!o;
    if (o) { const t = o === '\\' ? -Math.PI / 4 : Math.PI / 4; mo.target = t + Math.round((mo.piv.rotation.y - t) / Math.PI) * Math.PI; }
  }

  buildSigil(root, s, on) {
    const m = mats(), g = new THREE.Group(); g.position.set(cx(s.x), 0, cx(s.z)); root.add(g);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.48, 0.9, 6), m.stoneped); ped.position.y = 0.45; ped.castShadow = true; g.add(ST(ped));
    const crys = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), on ? m.sigilOn : m.sigilOff); crys.scale.y = 1.5; crys.position.y = BEAM_Y; g.add(crys);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.03, 6, 32), m.brass); ring.position.y = BEAM_Y; ring.rotation.x = Math.PI / 2; g.add(ring);
    const gl = glowSprite(on ? 0xbff4ff : 0x8a5aff, on ? 3 : 1.4, on ? 0.9 : 0.5); gl.position.y = BEAM_Y; g.add(gl);
    const l = new THREE.PointLight(0xbff4ff, on ? 5 : 0, 6, 1.6); l.position.y = BEAM_Y + 0.3; g.add(l);
    this.sigilObjs[s.id] = { g, crys, ring, gl, l, on };
  }
  setSigil(id) {
    const o = this.sigilObjs[id]; if (!o || o.on) return;
    o.on = true; o.crys.material = mats().sigilOn; o.gl.material.color.set(0xbff4ff); o.gl.material.opacity = 0.9; o.pulse = 1;
  }

  buildDoor(root, d) {
    const m = mats(), L = this.L;
    const alongX = '#KWX'.includes(cellAt(L, d.x - 1, d.z)) || '#KWX'.includes(cellAt(L, d.x + 1, d.z));
    const g = new THREE.Group(); g.position.set(cx(d.x), 0, cx(d.z)); if (!alongX) g.rotation.y = Math.PI / 2; root.add(g);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(CS, WALL_H - 2.6, CS * 0.9), m.darkwood); lintel.position.y = 2.6 + (WALL_H - 2.6) / 2; g.add(ST(lintel));
    for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 0.3), m.darkwood); p.position.set(sx * (CS / 2 - 0.08), 1.3, 0); g.add(ST(p)); }
    const leaves = [];
    for (const sx of [-1, 1]) {
      const hinge = new THREE.Group(); hinge.position.set(sx * (CS / 2 - 0.16), 0, 0); g.add(hinge);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(CS / 2 - 0.16, 2.5, 0.12), m.door);
      leaf.position.set(-sx * (CS / 2 - 0.16) / 2, 1.25, 0); leaf.castShadow = true; hinge.add(leaf);
      if (sx > 0) leaf.scale.x = -1;
      leaves.push({ hinge, sx });
    }
    // sigil emblem above the door
    const em = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), m.sigilOff); em.position.set(0, 2.9, CS * 0.46); g.add(em);
    const em2 = em.clone(); em2.position.z = -CS * 0.46; g.add(em2);
    this.doorObjs[d.id] = { g, leaves, open: 0, target: 0, em: [em, em2] };
  }
  setDoor(id, open) { const o = this.doorObjs[id]; if (o) { o.target = open ? 1 : 0; o.em.forEach((e) => (e.material = open ? mats().sigilOn : mats().sigilOff)); } }

  buildExit(root, x, z, back) {
    const m = mats(), L = this.L;
    const n = [[0, 1], [0, -1], [1, 0], [-1, 0]].find(([dx, dz]) => '.PJNmhH'.includes(cellAt(L, x + dx, z + dz))) || [0, 1];
    const g = new THREE.Group(); g.position.set(cx(x) + n[0] * (CS / 2 + 0.02), 0, cx(z) + n[1] * (CS / 2 + 0.02));
    g.rotation.y = Math.atan2(n[0], n[1]); root.add(g);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.5, 0.12), m.darkwood); frame.position.y = 1.25; g.add(ST(frame));
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.25), back ? m.door : m.exitGlow); panel.position.set(0, 1.18, 0.07); g.add(ST(panel));
    if (!back) {
      const gl = glowSprite(0xffb060, 3.4, 0.55); gl.position.set(0, 1.3, 0.5); g.add(gl);
      const l = new THREE.PointLight(0xffb070, 4, 6, 1.6); l.position.set(0, 1.6, 0.8); g.add(l);
    } else {
      const l = new THREE.PointLight(0xffd8a0, 1.5, 4, 1.6); l.position.set(0, 2.4, 0.5); g.add(l);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), m.exitGlow); lamp.position.set(0, 2.62, 0.12); g.add(lamp);
    }
    this.exitPos = g.position;
  }

  buildPlanter(root, x, z, R) {
    const m = mats(), g = new THREE.Group(); g.position.set(cx(x), 0, cx(z)); root.add(g);
    const box = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.7, 1.7, 2, 0.08), m.pot); box.position.y = 0.35; box.castShadow = box.receiveShadow = true; g.add(ST(box));
    const soil = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 1.5), m.soil); soil.position.y = 0.69; g.add(ST(soil));
    for (let i = 0; i < 5; i++) {
      const h = 0.4 + R() * 0.7, leaf = new THREE.Mesh(new THREE.ConeGeometry(0.18 + R() * 0.16, h, 5), R() < 0.5 ? m.leaf : m.leaf2);
      leaf.position.set((R() - 0.5) * 1.1, 0.7 + h / 2, (R() - 0.5) * 1.1); leaf.rotation.set((R() - 0.5) * 0.6, R() * 3, (R() - 0.5) * 0.6); leaf.castShadow = true; g.add(ST(leaf));
    }
    const bulb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 0), m.leaf2); bulb.position.set((R() - 0.5) * 0.6, 0.95, (R() - 0.5) * 0.6); g.add(ST(bulb));
  }
  buildTable(root, x, z, R) {
    const m = mats(), g = new THREE.Group(); g.position.set(cx(x), 0, cx(z)); g.rotation.y = (R() - 0.5) * 0.4; root.add(g);
    const top = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.1, 1.0, 2, 0.03), m.wood); top.position.y = 0.82; top.castShadow = top.receiveShadow = true; g.add(ST(top));
    for (const [a, b] of [[-0.65, -0.4], [0.65, -0.4], [-0.65, 0.4], [0.65, 0.4]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), m.darkwood); l.position.set(a, 0.4, b); g.add(ST(l)); }
    const chart = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), m.paper); chart.rotation.x = -Math.PI / 2; chart.rotation.z = 0.3; chart.position.set(-0.2, 0.88, 0); g.add(ST(chart));
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), new THREE.MeshStandardMaterial({ color: 0x3a6a9a, roughness: 0.5 })); globe.position.set(0.45, 1.06, 0.1); g.add(ST(globe));
    const gs = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.08, 0.1, 8), m.brass); gs.position.set(0.45, 0.92, 0.1); g.add(ST(gs));
  }
  buildPrism(root, x, z) {
    const m = mats(), g = new THREE.Group(); g.position.set(cx(x), 0, cx(z)); root.add(g);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 1.0, 8), m.stoneped); ped.position.y = 0.5; g.add(ST(ped));
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.6, 3), m.prism); p.position.y = BEAM_Y; g.add(p);
    const gl = glowSprite(0xc8a0ff, 1.2, 0.5); gl.position.y = BEAM_Y; g.add(gl);
    this.prismObjs.push({ p, gl });
  }
  buildTelescope(root, x, z) {
    const m = mats(), g = new THREE.Group(); g.position.set(cx(x), 0, cx(z)); root.add(g);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 0.5, 16), m.stoneped); base.position.y = 0.25; g.add(ST(base));
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 1.4, 10), m.brass); col.position.y = 1.2; g.add(ST(col));
    const tube = new THREE.Mesh(new THREE.LatheGeometry([[0.22, -1.6], [0.3, -1.4], [0.3, 1.2], [0.4, 1.4], [0.42, 1.8], [0.36, 1.8]].map(([r, y]) => new THREE.Vector2(r, y)), 20), m.brass);
    const piv = new THREE.Group(); piv.position.y = 1.9; g.add(piv); tube.rotation.x = -0.9; piv.add(tube);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.36, 24), m.mirrorLit); lens.position.set(0, 1.79, 0); lens.rotation.x = -Math.PI / 2; tube.add(lens);
    tube.castShadow = true;
    this.telescope = piv;
  }
  buildMusicBox(root, x, z) {
    const m = mats(), g = new THREE.Group(); g.position.set(cx(x), 0, cx(z)); root.add(g);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.9, 12), m.darkwood); t.position.y = 0.45; g.add(ST(t));
    const box = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.35, 0.5, 2, 0.05), m.wood); box.position.y = 1.08; g.add(ST(box));
    const lid = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.06, 0.52, 2, 0.02), m.cloth); lid.position.set(0, 1.28, -0.22); lid.rotation.x = -1.0; lid.position.y = 1.45; g.add(ST(lid));
    const comb = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 10), m.brass); comb.rotation.z = Math.PI / 2; comb.position.y = 1.28; g.add(comb);
    const crank = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 6, 12), m.brass); crank.position.set(0.4, 1.1, 0); crank.rotation.y = Math.PI / 2; g.add(ST(crank));
    const gl = glowSprite(0xffd890, 1.6, 0.5); gl.position.y = 1.3; g.add(gl);
    this.musicBox = { g, comb };
  }

  buildItem(root, it) {
    const m = mats(), g = new THREE.Group(); g.position.set(cx(it.x), 0, cx(it.z)); root.add(g);
    let light = null;
    if (it.kind === 'J') {
      const j = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 14), m.jar); j.position.y = 0.6; g.add(j);
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), m.jarGlow); core.position.y = 0.6; g.add(core);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 14), m.brass); lid.position.y = 0.79; g.add(lid);
      const gl = glowSprite(0xb8ff8a, 1.4, 0.8); gl.position.y = 0.6; g.add(gl);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.42, 8), m.darkwood); st.position.y = 0.21; g.add(st);
      light = new THREE.PointLight(0xb8ff8a, 1.6, 4, 1.6); light.position.y = 0.8; g.add(light);
    } else if (it.kind === 'N') {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.52), m.paper); p.position.y = 1.0; g.add(p);
      const gl = glowSprite(0xffe0a0, 1.6, 0.7); gl.position.y = 1.0; g.add(gl);
      this.anim.push({ o: p, spin: true });
    } else if (it.kind === 'm') {
      const fr = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 8, 32), m.brass); fr.scale.set(1, 1.18, 1.5); fr.position.set(0, 0.5, 0); fr.rotation.x = -0.25; g.add(fr);
      const gl = new THREE.Mesh(new THREE.CircleGeometry(0.32, 32), m.mirror); gl.scale.set(1, 1.18, 1); gl.position.set(0, 0.5, 0.02); gl.rotation.x = -0.25; g.add(gl);
      const crate = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.12, 0.5, 2, 0.03), m.wood); crate.position.y = 0.06; g.add(crate);
      const sp = glowSprite(0x9fd8ff, 1.5, 0.5); sp.position.y = 0.5; g.add(sp);
    }
    this.itemObjs[it.id] = g;
  }
  removeItem(id) { const g = this.itemObjs[id]; if (g) { g.parent.remove(g); this.itemObjs[id] = null; } }

  addJar(x, z) {
    const m = mats(), g = new THREE.Group(); g.position.set(x, 0, z); this.root.add(g);
    const j = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 14), m.jar); j.position.y = 0.17; g.add(j);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), m.jarGlow); core.position.y = 0.17; g.add(core);
    const gl = glowSprite(0xb8ff8a, 4.5, 0.55); gl.position.y = 0.4; g.add(gl);
    const l = new THREE.PointLight(0xc0ff90, 7, 7.5, 1.5); l.position.y = 0.9; g.add(l);
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.0, 3.2, 48), new THREE.MeshBasicMaterial({ color: 0xc8ff9a, transparent: true, opacity: 0.25, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; g.add(ring);
    const jar = { g, l, gl, ring, x, z, life: 50 };
    this.jars.push(jar);
    return jar;
  }

  buildDecor(root, L, R) {
    const m = mats(), rugs = [], candles = [];
    for (let z = 1; z < L.h - 1; z++) for (let x = 1; x < L.w - 1; x++) {
      if (L.grid[z][x] !== '.' || R() > 0.08) continue;
      if (L.def.theme === 'library' || L.def.theme === 'dome') rugs.push([x, z]);
    }
    for (const [x, z] of rugs.slice(0, 4)) {
      const r = new THREE.Mesh(new THREE.CircleGeometry(0.8, 24), m.rug); r.rotation.x = -Math.PI / 2; r.position.set(cx(x), 0.01, cx(z)); r.receiveShadow = true; root.add(ST(r));
    }
    // a few wall candles: warm pools of light along walls (pooled: max 3)
    const spots = [];
    for (let z = 1; z < L.h - 1; z++) for (let x = 1; x < L.w - 1; x++) if (L.grid[z][x] === '.' && L.grid[z - 1][x] === '#') spots.push([x, z]);
    for (let i = 0; i < 2 && spots.length; i++) {
      const [x, z] = spots.splice((R() * spots.length) | 0, 1)[0];
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 8), new THREE.MeshStandardMaterial({ color: 0xf0e6d0 })); c.position.set(cx(x), 2.1, z * CS + 0.15); root.add(ST(c));
      const sc = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.25), m.brass); sc.position.set(cx(x), 2.0, z * CS + 0.12); root.add(ST(sc));
      const f = glowSprite(0xffb050, 0.7, 0.9); f.position.set(cx(x), 2.28, z * CS + 0.15); root.add(f);
      const l = new THREE.PointLight(0xffa850, 2.2, 5, 1.7); l.position.set(cx(x), 2.3, z * CS + 0.4); root.add(l);
      candles.push({ f, l, ph: R() * 9 });
    }
    this.candles = candles;
  }

  /** Rebuild moonbeam meshes from traced segments. */
  setBeams(beams) {
    const m = mats(), root = this.root;
    const segs = beams.segs;
    while (this.beamPool.length < segs.length) {
      const g = new THREE.Group();
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 8, 1, true), m.beamCore);
      const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1, 10, 1, true), m.beamGlow);
      g.add(core, glow); root.add(g); this.beamPool.push(g);
    }
    const up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
    this.beamPool.forEach((g, i) => {
      const s = segs[i]; g.visible = !!s;
      if (!s) return;
      const a = new THREE.Vector3(s[0][0] * CS + CS / 2, BEAM_Y, s[0][1] * CS + CS / 2), b = new THREE.Vector3(s[1][0] * CS + CS / 2, BEAM_Y, s[1][1] * CS + CS / 2);
      v.subVectors(b, a); const len = v.length();
      g.position.copy(a).addScaledVector(v, 0.5);
      g.quaternion.setFromUnitVectors(up, v.normalize());
      g.scale.set(1, Math.max(len, 0.01), 1);
    });
    // lights at segment ends (mirror bounces / sigils)
    const ends = segs.map((s) => s[1]).slice(0, this.beamLights.length);
    this.beamLights.forEach((l, i) => {
      const e = ends[i]; l.intensity = e ? 3.2 : 0;
      if (e) l.position.set(e[0] * CS + CS / 2, BEAM_Y + 0.2, e[1] * CS + CS / 2);
    });
    for (const k in this.mirrorObjs) this.mirrorObjs[k].glass.forEach((gl) => (gl.material = beams.mirrorsLit.has(k) ? mats().mirrorLit : mats().mirror));
  }

  update(dt, t) {
    if (!this.root) return;
    this.time = t;
    for (const k in this.mirrorObjs) { const mo = this.mirrorObjs[k]; mo.piv.rotation.y += (mo.target - mo.piv.rotation.y) * Math.min(1, dt * 10); }
    for (const s of this.sigilObjs) if (s) {
      s.crys.rotation.y += dt * (s.on ? 2.2 : 0.6); s.crys.position.y = BEAM_Y + Math.sin(t * 2 + s.g.position.x) * 0.05;
      s.ring.rotation.z += dt * 0.5;
      if (s.on) { s.pulse = Math.max(0, (s.pulse || 0) - dt * 0.7); s.l.intensity = 4 + s.pulse * 14; s.gl.scale.setScalar(3 + s.pulse * 4); }
    }
    for (const d of this.doorObjs) if (d) {
      d.open += (d.target - d.open) * Math.min(1, dt * 2.5);
      d.leaves.forEach(({ hinge, sx }) => (hinge.rotation.y = sx * d.open * 1.75));
    }
    for (const a of this.anim) {
      if (a.spin) { a.o.rotation.y += dt * 1.2; a.o.position.y = 1.0 + Math.sin(t * 2 + a.o.parent.position.x) * 0.08; }
      else if (a.sway !== undefined) a.o.rotation.z = Math.sin(t * 0.7 + a.sway) * 0.015;
    }
    for (const p of this.prismObjs) { p.p.rotation.y += dt * 0.8; }
    for (const c of this.candles) { const f = 0.85 + Math.sin(t * 13 + c.ph) * 0.08 + Math.sin(t * 7.3 + c.ph) * 0.07; c.l.intensity = 2.2 * f; c.f.scale.setScalar(0.7 * f); }
    for (let i = this.jars.length - 1; i >= 0; i--) {
      const j = this.jars[i]; j.life -= dt;
      const f = Math.min(1, j.life / 6) * (0.92 + Math.sin(t * 5 + i) * 0.08);
      j.l.intensity = 7 * f; j.gl.material.opacity = 0.55 * f; j.ring.material.opacity = 0.25 * f;
      if (j.life <= 0) { this.root.remove(j.g); this.jars.splice(i, 1); }
    }
    for (const g of this.beamPool) if (g.visible) { g.children[1].material.map.offset.y -= dt * 0.25; break; }
    if (this.motes) { this.motes.rotation.y = 0; const p = this.motes.geometry.attributes.position; for (let i = 0; i < p.count; i += 7) { p.array[i * 3 + 1] += Math.sin(t + i) * dt * 0.05; } p.needsUpdate = true; }
    if (this.musicBox) this.musicBox.comb.rotation.x += dt * (this.musicBoxPlaying ? 3 : 0);
  }
}
