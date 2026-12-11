// One Yank Dinner: procedural cabin room, table, tablecloth drape, dinnerware meshes, particles. No asset files.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TW, TD, CW, CD } from './physics.js';
export const TOP = 0.76;
const TAU = Math.PI * 2;
const mats = new Map();
export const mat = (c, r = 0.6, o = {}) => {
  const k = c + '|' + r + '|' + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o }));
  return mats.get(k);
};
const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const tex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
const shadow = (m) => { m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return m; };

export function initScene(R) {
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2a1720);
  scene.fog = new THREE.Fog(0x2a1720, 6, 12);
  scene.add(new THREE.HemisphereLight(0xffe2c4, 0x4a2a35, 1.15));
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.3);
  sun.position.set(1.2, 3.6, 1.8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = sc.bottom = -1.6; sc.right = sc.top = 1.6; sc.near = 0.5; sc.far = 7;
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; scene.add(sun);
  const fire = new THREE.PointLight(0xff8a3c, 2.2, 5, 1.6); fire.position.set(-3.0, 0.5, -0.6); scene.add(fire);
  const cam = new THREE.PerspectiveCamera(42, 1, 0.05, 30);
  return { scene, cam, sun, fire };
}

export function buildRoom(scene, fire) {
  // floor planks
  const fc = cnv(256, 256), f = fc.getContext('2d');
  for (let i = 0; i < 8; i++) { f.fillStyle = `hsl(${24 + (i % 3) * 3},${42 + (i % 2) * 6}%,${30 + ((i * 37) % 9)}%)`; f.fillRect(0, i * 32, 256, 32); f.fillStyle = 'rgba(0,0,0,.25)'; f.fillRect(0, i * 32, 256, 2); f.fillRect(((i * 97) % 200) + 20, i * 32, 2, 32); }
  for (let i = 0; i < 400; i++) { f.fillStyle = 'rgba(60,30,10,.08)'; f.fillRect(Math.random() * 256, Math.random() * 256, 20 + Math.random() * 40, 1); }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex(fc, 4, 4), roughness: 0.8 }));
  floor.receiveShadow = true; scene.add(floor);
  // rug
  const rc = cnv(256, 256), r = rc.getContext('2d');
  r.fillStyle = '#9e2f3c'; r.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6; i++) { r.strokeStyle = i % 2 ? '#f3d9a8' : '#2f5d45'; r.lineWidth = 6; r.strokeRect(12 + i * 14, 12 + i * 14, 232 - i * 28, 232 - i * 28); }
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex(rc), roughness: 1 }));
  rug.position.y = 0.004; rug.receiveShadow = true; scene.add(rug);
  // log walls
  const wc = cnv(64, 256), w = wc.getContext('2d');
  for (let i = 0; i < 8; i++) { const g = w.createLinearGradient(0, i * 32, 0, i * 32 + 32); g.addColorStop(0, '#5b3423'); g.addColorStop(0.5, '#8a5536'); g.addColorStop(1, '#4a2817'); w.fillStyle = g; w.fillRect(0, i * 32, 64, 32); }
  const wm = new THREE.MeshStandardMaterial({ map: tex(wc, 8, 3), roughness: 0.9 });
  const walls = [[0, -3.5, 0], [-3.5, 0, Math.PI / 2], [3.5, 0, -Math.PI / 2], [0, 3.5, Math.PI]];
  for (const [x, z, ry] of walls) { const m = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.2), wm); m.position.set(x, 1.6, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m); }
  // window with night sky and snow (back wall)
  const nc = cnv(128, 128), n = nc.getContext('2d'), ng = n.createLinearGradient(0, 0, 0, 128);
  ng.addColorStop(0, '#1b2a5c'); ng.addColorStop(1, '#5a6fb3'); n.fillStyle = ng; n.fillRect(0, 0, 128, 128);
  n.fillStyle = '#fff8dc'; n.beginPath(); n.arc(92, 30, 12, 0, TAU); n.fill(); n.fillStyle = '#e9f0ff'; n.fillRect(0, 108, 128, 20);
  for (let i = 0; i < 6; i++) { n.fillStyle = '#16341f'; n.beginPath(); const x = 8 + i * 22; n.moveTo(x, 110); n.lineTo(x + 9, 76 - (i % 2) * 10); n.lineTo(x + 18, 110); n.fill(); }
  const win = new THREE.Group(); win.position.set(0.9, 1.55, -3.48); scene.add(win);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.0), new THREE.MeshBasicMaterial({ map: tex(nc), fog: false }));
  win.add(glass);
  const fm = mat(0xf3e6d0, 0.7);
  for (const [x, y, sx, sy] of [[0, 0.53, 1.56, 0.08], [0, -0.53, 1.56, 0.08], [-0.74, 0, 0.08, 1.1], [0.74, 0, 0.08, 1.1], [0, 0, 0.05, 1.0], [0, 0, 1.4, 0.05]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, 0.06), fm); b.position.set(x, y, 0.03); win.add(b);
  }
  const snowN = 90, sp = new Float32Array(snowN * 3);
  for (let i = 0; i < snowN; i++) { sp[i * 3] = (Math.random() - 0.5) * 1.36; sp[i * 3 + 1] = (Math.random() - 0.5) * 0.96; sp[i * 3 + 2] = 0.01; }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.018, fog: false }));
  win.add(snow);
  // fireplace (left wall)
  const fp = new THREE.Group(); fp.position.set(-3.38, 0, -0.6); fp.rotation.y = Math.PI / 2; scene.add(fp);
  const stone = mat(0x9a8f88, 0.95);
  const fb = new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.2, 0.4, 2, 0.04), stone); fb.position.y = 0.6; fp.add(fb);
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), new THREE.MeshBasicMaterial({ color: 0x1a0c08 })); hole.position.set(0, 0.42, 0.205); fp.add(hole);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 7), new THREE.MeshBasicMaterial({ color: 0xffa23c, transparent: true, opacity: 0.9 })); flame.position.set(0, 0.32, 0.24); fp.add(flame);
  const flame2 = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 6), new THREE.MeshBasicMaterial({ color: 0xffe07a })); flame2.position.set(0.04, 0.27, 0.27); fp.add(flame2);
  const mantel = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.08, 0.5, 2, 0.03), mat(0x6b3b22, 0.7)); mantel.position.y = 1.24; fp.add(mantel);
  for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.26, 0.05, 2, 0.03), mat([0xc8334a, 0x2f7d4f, 0xe8b23a][i], 0.8)); st.position.set(-0.45 + i * 0.45, 1.06, 0.27); st.rotation.z = (i - 1) * 0.08; fp.add(st); }
  // tree in the corner
  const tree = new THREE.Group(); tree.position.set(2.7, 0, -2.7); scene.add(tree);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.3, 8), mat(0x5b3423)); trunk.position.y = 0.15; tree.add(trunk);
  for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.7 - i * 0.14, 0.7, 10), mat(0x2f6d45, 0.85)); c.position.y = 0.55 + i * 0.36; tree.add(c); }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshBasicMaterial({ color: 0xffd25a })); star.position.y = 2.0; tree.add(star);
  // string lights (instanced) along the back and left walls + tree baubles
  const LN = 64, bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), LN);
  const pal = [0xffd25a, 0xff6b6b, 0x7ee0a1, 0x7ab8ff, 0xffa3e0].map((c) => new THREE.Color(c)), m4 = new THREE.Matrix4();
  for (let i = 0; i < LN; i++) {
    let x, y, z;
    if (i < 36) { const u = i / 35; x = -3.4 + u * 6.8; z = -3.44; y = 2.75 - Math.sin(u * Math.PI * 4 % Math.PI) * 0.22; }
    else if (i < 52) { const u = (i - 36) / 15; x = -3.44; z = -3.4 + u * 4; y = 2.75 - Math.sin(u * Math.PI * 2 % Math.PI) * 0.22; }
    else { const a = i * 2.4, hh = 0.5 + (i - 52) / 12 * 1.3; x = 2.7 + Math.cos(a) * (0.62 - (hh - 0.5) * 0.36); z = -2.7 + Math.sin(a) * (0.62 - (hh - 0.5) * 0.36); y = hh; }
    m4.makeTranslation(x, y, z); bulbs.setMatrixAt(i, m4); bulbs.setColorAt(i, pal[i % pal.length]);
  }
  scene.add(bulbs);
  // table
  const tbl = new THREE.Group(); scene.add(tbl);
  const wood = mat(0x8a5233, 0.55);
  const top = new THREE.Mesh(new RoundedBoxGeometry(TW, 0.05, TD, 2, 0.012), wood); top.position.y = TOP - 0.025; tbl.add(top);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, TOP - 0.05, 10), wood); l.position.set(sx * (TW / 2 - 0.08), (TOP - 0.05) / 2, sz * (TD / 2 - 0.08)); tbl.add(l); }
  shadow(tbl);
  // chairs at the short ends
  const chairs = [];
  for (const s of [-1, 1]) {
    const ch = new THREE.Group(); chairs.push(ch); ch.position.set(s * (TW / 2 + 0.36), 0, 0); ch.rotation.y = s * Math.PI / 2; scene.add(ch);
    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.05, 0.42, 2, 0.02), mat(0x6b3b22, 0.6)); seat.position.y = 0.46; ch.add(seat);
    const back = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.5, 0.05, 2, 0.02), mat(0x6b3b22, 0.6)); back.position.set(0, 0.72, 0.19); ch.add(back);
    const cush = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.05, 0.36, 2, 0.02), mat(0x2f7d4f, 0.9)); cush.position.y = 0.5; ch.add(cush);
    for (const lx of [-1, 1]) for (const lz of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.46, 0.04), mat(0x6b3b22, 0.6)); l.position.set(lx * 0.19, 0.23, lz * 0.18); ch.add(l); }
    shadow(ch);
  }
  let tw = 0;
  return {
    chairs,
    update(t, dt) {
      const p = sg.attributes.position.array;
      for (let i = 0; i < snowN; i++) { p[i * 3 + 1] -= dt * (0.05 + (i % 5) * 0.015); p[i * 3] += Math.sin(t + i) * dt * 0.02; if (p[i * 3 + 1] < -0.48) p[i * 3 + 1] = 0.48; }
      sg.attributes.position.needsUpdate = true;
      const fl = 0.85 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23.7) * 0.06;
      flame.scale.set(1, fl, 1); flame2.scale.set(1, 2 - fl, 1); fire.intensity = 2.0 * fl;
      star.rotation.y = t;
      if ((tw += dt) > 0.25) { tw = 0; const c = new THREE.Color(); for (let i = 0; i < LN; i++) { c.copy(pal[i % pal.length]).multiplyScalar(0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2 + i * 1.7))); bulbs.setColorAt(i, c); } bulbs.instanceColor.needsUpdate = true; }
    },
  };
}

// Tablecloth: a grid whose vertices follow the rigid cloth offset and drape over the table edges.
export class Cloth {
  constructor(scene) {
    const c = cnv(256, 256), g = c.getContext('2d');
    g.fillStyle = '#f6ead6'; g.fillRect(0, 0, 256, 256);
    g.globalAlpha = 0.55; g.fillStyle = '#c8334a';
    for (let i = 0; i < 8; i++) { g.fillRect(i * 32 + 4, 0, 14, 256); g.fillRect(0, i * 32 + 4, 256, 14); }
    g.globalAlpha = 0.5; g.fillStyle = '#2f7d4f';
    for (let i = 0; i < 8; i++) { g.fillRect(i * 32 + 24, 0, 3, 256); g.fillRect(0, i * 32 + 24, 256, 3); }
    g.globalAlpha = 1;
    this.geo = new THREE.PlaneGeometry(CW, CD, 40, 28);
    const pos = this.geo.attributes.position;
    this.uv0 = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) { this.uv0[i * 2] = pos.getX(i); this.uv0[i * 2 + 1] = pos.getY(i); }
    this.mesh = new THREE.Mesh(this.geo, new THREE.MeshStandardMaterial({ map: tex(c, 3, 2), roughness: 0.95, side: THREE.DoubleSide, transparent: true }));
    this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    scene.add(this.mesh);
    this.reset();
  }
  reset() { this.cx = 0; this.cy = 0; this.vx = 0; this.vy = 0; this.off = 0; this.mesh.material.opacity = 1; this.mesh.visible = true; this.update(0, 0); }
  // cx, cy: rigid offset (physics coordinates). off: seconds since the cloth left the table.
  update(t, speed) {
    const pos = this.geo.attributes.position, hx = TW / 2 + 0.004, hy = TD / 2 + 0.004;
    const drop = this.off > 0 ? 4.9 * this.off * this.off : 0, rip = Math.min(1, speed / 3) * 0.012;
    for (let i = 0; i < pos.count; i++) {
      const u = this.uv0[i * 2], v = this.uv0[i * 2 + 1], px = this.cx + u, py = this.cy + v;
      const qx = Math.max(-hx, Math.min(hx, px)), qy = Math.max(-hy, Math.min(hy, py));
      const dx = px - qx, dy = py - qy, d = Math.hypot(dx, dy);
      let X, Y, Z;
      if (d < 1e-6) { X = px; Z = -py; Y = TOP + 0.003 + (rip ? (0.5 + 0.5 * Math.sin(u * 14 + v * 9 + t * 40)) * rip * 0.3 : 0); } // ripple stays above the wood
      else {
        const nx = dx / d, ny = dy / d, hang = TOP - 0.015;
        if (d < hang) { X = qx + nx * 0.008; Z = -(qy + ny * 0.008); Y = TOP - d; }
        else { const e = d - hang; X = qx + nx * (0.008 + e); Z = -(qy + ny * (0.008 + e)); Y = 0.015; }
        if (rip) { X += Math.sin(v * 12 + t * 30) * rip; Z += Math.cos(u * 12 + t * 30) * rip; }
      }
      if (drop) Y = Math.max(0.015 + 0.006 * (1 + Math.sin(u * 9) * Math.cos(v * 7)), Y - drop);
      pos.setXYZ(i, X, Y, Z);
    }
    pos.needsUpdate = true; this.geo.computeVertexNormals(); this.geo.computeBoundingSphere();
  }
}

// ---------- dinnerware ----------
const lathe = (pts, seg = 20) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
const M = {
  china: mat(0xfffaf2, 0.25), rimR: mat(0xc8334a, 0.4), rimG: mat(0x2f7d4f, 0.4), gold: mat(0xd9a93a, 0.3, { metalness: 0.7 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xdff3ff, roughness: 0.05, transparent: true, opacity: 0.38, depthWrite: false }),
  wine: mat(0x8e1b3a, 0.2), cider: mat(0xe5a33a, 0.25), cocoa: mat(0x5a2e1c, 0.35), wax: mat(0xfff1d6, 0.6), waxR: mat(0xd2394a, 0.6),
  flame: new THREE.MeshBasicMaterial({ color: 0xffc845 }), bottle: mat(0x2f6d45, 0.15, { transparent: true, opacity: 0.85 }), label: mat(0xf6ead6, 0.7),
  vase: mat(0x5b8fd6, 0.3), stem: mat(0x3d7a3a, 0.8), petal: mat(0xf05a6a, 0.6), petalW: mat(0xffffff, 0.6),
  teapot: mat(0x6fbfa6, 0.3), icing: mat(0xfff7ee, 0.5), sponge: mat(0xb8743f, 0.8), cherry: mat(0xc8102e, 0.2),
  roast: mat(0x8a4a22, 0.55), crisp: mat(0x5e2f15, 0.6), greens: mat(0x4f9a3a, 0.7), soup: mat(0xe07a2e, 0.3), mug: mat(0xe8434f, 0.35), marsh: mat(0xffffff, 0.8),
};
export const SHARD_COLORS = {
  plate: [0xfffaf2, 0xc8334a], bowl: [0xfffaf2, 0xe07a2e], mug: [0xe8434f, 0x5a2e1c], glass: [0xdff3ff, 0x8e1b3a], candle: [0xfff1d6, 0xd9a93a],
  bottle: [0x2f6d45, 0xe5a33a], vase: [0x5b8fd6, 0xf05a6a], teapot: [0x6fbfa6, 0xfffaf2], cake: [0xfff7ee, 0xb8743f], roast: [0x8a4a22, 0x4f9a3a],
};
export function makeItem(kind, k = 0) {
  const g = new THREE.Group(), add = (geo, m, y = 0, x = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  let flame = null;
  switch (kind) {
    case 'plate':
      add(lathe([[0, 0.004], [0.07, 0.004], [0.075, 0.008], [0.105, 0.02], [0.11, 0.024], [0.104, 0.024], [0.072, 0.012], [0, 0.012]], 28), M.china);
      add(new THREE.TorusGeometry(0.098, 0.0035, 6, 32).rotateX(Math.PI / 2), k % 2 ? M.rimG : M.rimR, 0.02);
      add(new THREE.SphereGeometry(0.03, 10, 8).scale(1.2, 0.45, 1), k % 2 ? M.greens : M.roast, 0.016, 0.02, 0.01);
      break;
    case 'bowl':
      add(lathe([[0, 0.002], [0.04, 0.002], [0.06, 0.02], [0.074, 0.05], [0.069, 0.05], [0.055, 0.022], [0, 0.012]], 24), M.china);
      add(new THREE.CircleGeometry(0.066, 20).rotateX(-Math.PI / 2), M.soup, 0.04);
      break;
    case 'mug':
      add(lathe([[0, 0.002], [0.042, 0.002], [0.045, 0.01], [0.045, 0.09], [0.04, 0.09], [0.04, 0.012], [0, 0.012]], 20), M.mug);
      add(new THREE.CircleGeometry(0.04, 16).rotateX(-Math.PI / 2), M.cocoa, 0.078);
      add(new THREE.TorusGeometry(0.022, 0.006, 6, 12, Math.PI), M.mug, 0.05, 0.045).rotation.z = -Math.PI / 2;
      for (let i = 0; i < 3; i++) add(new RoundedBoxGeometry(0.016, 0.012, 0.016, 1, 0.004), M.marsh, 0.082, Math.cos(i * 2.1) * 0.018, Math.sin(i * 2.1) * 0.018);
      break;
    case 'glass':
      add(lathe([[0, 0.001], [0.03, 0.001], [0.03, 0.004], [0.004, 0.008], [0.004, 0.08], [0.028, 0.1], [0.034, 0.14], [0.032, 0.17], [0.03, 0.17], [0.031, 0.14], [0.026, 0.1], [0, 0.088]], 18), M.glass);
      add(lathe([[0, 0.09], [0.025, 0.1], [0.03, 0.135], [0, 0.135]], 14), k % 2 ? M.cider : M.wine);
      break;
    case 'candle':
      add(lathe([[0, 0.001], [0.024, 0.001], [0.022, 0.01], [0.008, 0.02], [0.008, 0.05], [0.018, 0.06], [0.016, 0.066], [0, 0.066]], 16), M.gold);
      add(new THREE.CylinderGeometry(0.011, 0.012, 0.17, 10), k % 2 ? M.waxR : M.wax, 0.15);
      flame = add(new THREE.SphereGeometry(0.009, 8, 6).scale(1, 2.2, 1), M.flame, 0.247);
      break;
    case 'bottle':
      add(lathe([[0, 0.001], [0.035, 0.001], [0.036, 0.01], [0.036, 0.18], [0.03, 0.21], [0.013, 0.24], [0.013, 0.28], [0, 0.28]], 18), M.bottle);
      add(new THREE.CylinderGeometry(0.0375, 0.0375, 0.07, 18, 1, true), M.label, 0.1);
      add(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 10), M.rimR, 0.275);
      break;
    case 'vase':
      add(lathe([[0, 0.001], [0.032, 0.001], [0.04, 0.05], [0.035, 0.11], [0.02, 0.15], [0.024, 0.17], [0, 0.16]], 18), M.vase);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26, s = add(new THREE.CylinderGeometry(0.002, 0.002, 0.08, 4), M.stem, 0.19, Math.cos(a) * 0.012, Math.sin(a) * 0.012);
        s.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3);
        add(new THREE.IcosahedronGeometry(0.018, 0), i % 2 ? M.petalW : M.petal, 0.235, Math.cos(a) * 0.03, Math.sin(a) * 0.03);
      }
      break;
    case 'teapot':
      add(new THREE.SphereGeometry(0.068, 18, 12).scale(1, 0.85, 1), M.teapot, 0.06);
      add(new THREE.CylinderGeometry(0.03, 0.045, 0.02, 14), M.teapot, 0.125);
      add(new THREE.SphereGeometry(0.012, 8, 6), M.gold, 0.14);
      add(new THREE.CylinderGeometry(0.008, 0.014, 0.07, 8), M.teapot, 0.08, 0.075).rotation.z = -0.9;
      add(new THREE.TorusGeometry(0.03, 0.007, 6, 12, Math.PI), M.teapot, 0.07, -0.066).rotation.z = Math.PI / 2;
      break;
    case 'cake':
      add(lathe([[0, 0.001], [0.11, 0.001], [0.112, 0.008], [0, 0.008]], 28), M.china);
      add(new THREE.CylinderGeometry(0.09, 0.092, 0.1, 24), M.sponge, 0.058);
      add(new THREE.CylinderGeometry(0.094, 0.094, 0.025, 24), M.icing, 0.112);
      for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(0.012, 8, 6), M.cherry, 0.13, Math.cos(i * 1.05) * 0.06, Math.sin(i * 1.05) * 0.06);
      break;
    case 'roast':
      add(lathe([[0, 0.002], [0.15, 0.002], [0.16, 0.016], [0.152, 0.016], [0.13, 0.008], [0, 0.008]], 28).scale(1, 1, 0.78), M.china);
      add(new THREE.SphereGeometry(0.085, 16, 12).scale(1.2, 0.7, 0.85), M.roast, 0.055);
      add(new THREE.SphereGeometry(0.03, 8, 6).scale(1.2, 0.6, 1), M.crisp, 0.1, 0.03, 0.01);
      for (let i = 0; i < 7; i++) add(new THREE.IcosahedronGeometry(0.018, 0), i % 2 ? M.greens : M.cherry, 0.02, Math.cos(i * 0.9) * 0.12, Math.sin(i * 0.9) * 0.085);
      break;
  }
  shadow(g);
  if (flame) flame.castShadow = false;
  // root (table position) -> pivot (rim, tilts) -> g (offset back)
  const root = new THREE.Group(), pivot = new THREE.Group();
  root.add(pivot); pivot.add(g);
  return { root, pivot, g, flame };
}

// ---------- particles: shards, droplets, confetti (instanced, one draw call each) ----------
export class FX {
  constructor(scene) {
    const mk = (geo, n, m) => { const im = new THREE.InstancedMesh(geo, m, n); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; scene.add(im); return im; };
    this.sh = mk(new THREE.TetrahedronGeometry(0.018), 220, new THREE.MeshStandardMaterial({ roughness: 0.3 }));
    this.cf = mk(new THREE.PlaneGeometry(0.03, 0.018), 220, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    this.ps = { sh: [], cf: [] }; this.o = new THREE.Object3D(); this.c = new THREE.Color();
  }
  burst(type, p, n, colors, spd = 1.6, up = 1.4) {
    const arr = this.ps[type];
    for (let i = 0; i < n; i++) {
      if (arr.length >= 220) arr.shift();
      const a = Math.random() * TAU, s = spd * (0.3 + Math.random());
      arr.push({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * s, vy: up * (0.5 + Math.random()), vz: Math.sin(a) * s, rx: Math.random() * 6, ry: Math.random() * 6, w: 4 + Math.random() * 10, life: type === 'cf' ? 2.2 : 1.6 + Math.random(), col: colors[i % colors.length], sc: 0.6 + Math.random() * 0.9 });
    }
  }
  update(dt) {
    for (const [type, im] of [['sh', this.sh], ['cf', this.cf]]) {
      const arr = this.ps[type]; let n = 0;
      for (let i = arr.length - 1; i >= 0; i--) {
        const q = arr[i]; q.life -= dt;
        if (q.life <= 0) { arr.splice(i, 1); continue; }
        const drag = type === 'cf' ? 2.2 : 0.2;
        q.vy -= (type === 'cf' ? 3 : 9.8) * dt; q.vx *= 1 - drag * dt; q.vz *= 1 - drag * dt;
        q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
        if (q.y < 0.01) { q.y = 0.01; q.vy *= -0.3; q.vx *= 0.6; q.vz *= 0.6; q.w *= 0.6; }
        q.rx += q.w * dt; q.ry += q.w * 0.7 * dt;
      }
      for (const q of arr) {
        const s = q.sc * Math.min(1, q.life * 2);
        this.o.position.set(q.x, q.y, q.z); this.o.rotation.set(q.rx, q.ry, 0); this.o.scale.setScalar(s); this.o.updateMatrix();
        im.setMatrixAt(n, this.o.matrix); im.setColorAt(n, this.c.set(q.col)); n++;
      }
      im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
  }
}

// Fit the camera so the table (plus margin for the hanging cloth) fills the view. Portrait views from the short side.
export function fitCamera(cam, aspect, orbit = 0, extra = 1) {
  cam.aspect = aspect;
  // v2.1 portrait (phones): steeper view and the table top's own edge (not the hanging cloth) sets the width, so the
  // dishes are ~30% larger on a 390x844 screen (10 cm mug: 24 -> 31 px); the cloth's lower hem may touch the screen edge.
  const portrait = aspect < 0.8, az = (portrait ? -Math.PI / 2 : 0) + orbit, el = portrait ? 1.25 : 0.7;
  cam.fov = portrait ? 44 : 40; cam.updateProjectionMatrix();
  const corners = [], m = portrait ? 0.03 : 0.12;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const y of [0.4, TOP + 0.22]) corners.push(new THREE.Vector3(sx * (TW / 2 + (y > 0.5 ? m : 0.12)), y, sz * (TD / 2 + (y > 0.5 ? m : 0.12))));
  const tgt = new THREE.Vector3(0, TOP - 0.05, 0), v = new THREE.Vector3();
  const xMax = (c) => (!portrait ? 0.94 : c.y > 0.5 ? 0.97 : 1.2);
  let d = 1.2;
  for (; d < 8; d += 0.02) {
    cam.position.set(Math.sin(az) * Math.cos(el) * d, TOP + Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d);
    cam.lookAt(tgt); cam.updateMatrixWorld();
    if (corners.every((c) => { v.copy(c).project(cam); return Math.abs(v.x) < xMax(c) && v.y < 0.62 && v.y > -0.86; })) break;
  }
  d *= extra;
  cam.position.set(Math.sin(az) * Math.cos(el) * d, TOP + Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d);
  cam.lookAt(tgt);
  return { pos: cam.position.clone(), tgt };
}
