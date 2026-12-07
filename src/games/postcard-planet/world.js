// Postcard Planet — destination diorama: floating island, landmark, props (instanced), avatar, NPC tourists, hotspots.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { gradientTex } from './globe.js';

const ISLAND = 25.5;
const col = (g, c) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3), cc = new THREE.Color(c); for (let i = 0; i < n; i++) cc.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const merge = (parts) => mergeGeometries(parts.map(([g, c]) => col(g, c)));
const VC = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true });
const rnd = (a, b) => a + Math.random() * (b - a);

const SKY = {
  temperate: ['#64b3f0', '#bfe3ff', '#ffe6cc', '#86c75e', '#9fd46a', '#b07a52'],
  tropic: ['#3fb4ef', '#a6e6ff', '#e4fbf2', '#4fb860', '#6ccc6a', '#a6784e'],
  cold: ['#6ea4e0', '#c6dbf5', '#eef2f8', '#79b36a', '#93c27a', '#8c6d55'],
  desert: ['#5fb0ec', '#bde2fb', '#ffe8bc', '#edca8c', '#f3d8a2', '#c99a5e'],
  snow: ['#7aa8e2', '#cfe1f7', '#f3f6fb', '#eef3fa', '#ffffff', '#9aa6b8'],
};

// ---------- characters ----------
export const LOOK = { skin: '#f2c7a5', shirt: '#ff7a6b', pants: '#4a5f9c', hat: 'sun', hatColor: '#ffd166', pack: '#3fa7a0' };
export function makeChar(look = LOOK) {
  const L = { ...LOOK, ...look }, g = new THREE.Group(), mat = VC();
  const parts = [
    [new THREE.CapsuleGeometry(0.36, 0.38, 4, 12).translate(0, 1.12, 0), L.shirt],
    [new THREE.SphereGeometry(0.44, 16, 12).translate(0, 1.86, 0), L.skin],
    [new THREE.SphereGeometry(0.055, 8, 6).translate(-0.15, 1.9, 0.39), '#2b2340'], [new THREE.SphereGeometry(0.055, 8, 6).translate(0.15, 1.9, 0.39), '#2b2340'],
    [new THREE.SphereGeometry(0.07, 8, 6).scale(1, 0.6, 0.4).translate(-0.25, 1.77, 0.36), '#ff9aa2'], [new THREE.SphereGeometry(0.07, 8, 6).scale(1, 0.6, 0.4).translate(0.25, 1.77, 0.36), '#ff9aa2'],
    [new THREE.BoxGeometry(0.56, 0.62, 0.3).translate(0, 1.16, -0.4), L.pack], [new THREE.BoxGeometry(0.58, 0.22, 0.33).translate(0, 1.4, -0.41), new THREE.Color(L.pack).multiplyScalar(0.8)],
    [new THREE.CylinderGeometry(0.37, 0.37, 0.18, 14).translate(0, 0.78, 0), L.pants],
  ];
  const hc = L.hatColor;
  if (L.hat === 'sun') parts.push([new THREE.CylinderGeometry(0.7, 0.72, 0.05, 20).translate(0, 2.16, 0), hc], [new THREE.CylinderGeometry(0.33, 0.38, 0.28, 16).translate(0, 2.3, 0), hc], [new THREE.CylinderGeometry(0.385, 0.385, 0.08, 16).translate(0, 2.21, 0), '#ff6f91']);
  if (L.hat === 'cap') parts.push([new THREE.SphereGeometry(0.45, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 2.0, 0), hc], [new THREE.BoxGeometry(0.5, 0.04, 0.36).translate(0, 2.02, 0.5), hc]);
  if (L.hat === 'beanie') parts.push([new THREE.SphereGeometry(0.46, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 2.0, 0), hc], [new THREE.CylinderGeometry(0.47, 0.47, 0.14, 16).translate(0, 2.02, 0), '#fff7ea'], [new THREE.SphereGeometry(0.12, 8, 6).translate(0, 2.48, 0), '#fff7ea']);
  if (L.hat === 'beret') parts.push([new THREE.SphereGeometry(0.5, 16, 8).scale(1, 0.32, 1).rotateZ(-0.25).translate(0.05, 2.22, 0), hc]);
  const body = new THREE.Mesh(merge(parts), mat);
  const limb = (r, h, c, x, y) => { const m = new THREE.Mesh(col(new THREE.CapsuleGeometry(r, h, 3, 8).translate(0, -h / 2 - r * 0.4, 0), c), mat); m.position.set(x, y, 0); return m; };
  const legs = [limb(0.15, 0.36, L.pants, -0.17, 0.78), limb(0.15, 0.36, L.pants, 0.17, 0.78)];
  const arms = [limb(0.1, 0.38, L.shirt, -0.46, 1.38), limb(0.1, 0.38, L.shirt, 0.46, 1.38)];
  arms[0].rotation.z = -0.2; arms[1].rotation.z = 0.2;
  const rig = new THREE.Group(); rig.add(body, ...legs, ...arms); g.add(rig);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.userData = { rig, legs, arms, phase: 0, vel: 0 };
  return g;
}
function animChar(c, dt, speed, pose) {
  const u = c.userData; u.phase += dt * speed * 2.4;
  const s = Math.min(1, speed / 3), sw = Math.sin(u.phase) * 0.7 * s;
  u.legs[0].rotation.x = sw; u.legs[1].rotation.x = -sw;
  u.arms[0].rotation.x = -sw * 0.8; u.arms[1].rotation.x = pose === 'wave' ? -2.6 + Math.sin(u.phase * 0.25 + performance.now() / 150) * 0.3 : pose === 'photo' ? -1.5 : sw * 0.8;
  u.rig.position.y = Math.abs(Math.sin(u.phase)) * 0.12 * s + (s < 0.1 ? Math.sin(performance.now() / 500) * 0.015 : 0);
}

// ---------- prop geometries ----------
function treeGeo(type) {
  if (type === 'palm') { const p = [[new THREE.CylinderGeometry(0.16, 0.26, 4, 6).translate(0, 2, 0).rotateZ(0.12), '#a67b52']];
    for (let i = 0; i < 6; i++) p.push([new THREE.ConeGeometry(0.5, 2.6, 4).rotateZ(Math.PI / 2).scale(1, 0.25, 1).translate(1.2, 0, 0).rotateZ(-0.35).rotateY(i * Math.PI / 3).translate(-0.25, 4.05, 0), i % 2 ? '#3dad5b' : '#58c06a']);
    p.push([new THREE.SphereGeometry(0.22, 6, 4).translate(-0.2, 3.85, 0.15), '#8a5a33']); return merge(p); }
  if (type === 'pine' || type === 'snowpine') { const s = type === 'snowpine';
    return merge([[new THREE.CylinderGeometry(0.18, 0.24, 1.2, 6).translate(0, 0.6, 0), '#8a5f3c'], [new THREE.ConeGeometry(1.4, 2.2, 7).translate(0, 2, 0), s ? '#e9f1fb' : '#3f8a58'], [new THREE.ConeGeometry(1.05, 1.8, 7).translate(0, 3.1, 0), '#4e9c63'], [new THREE.ConeGeometry(0.7, 1.4, 7).translate(0, 4.1, 0), s ? '#ffffff' : '#5cad6c']]); }
  return merge([[new THREE.CylinderGeometry(0.18, 0.26, 1.6, 6).translate(0, 0.8, 0), '#8f6240'], [new THREE.IcosahedronGeometry(1.3, 0).translate(0, 2.5, 0), '#5fb860'], [new THREE.IcosahedronGeometry(0.9, 0).translate(0.6, 3.2, 0.2), '#79c96a'], [new THREE.IcosahedronGeometry(0.8, 0).translate(-0.6, 2.9, -0.3), '#4fa85a']]);
}
const benchGeo = () => merge([[new THREE.BoxGeometry(2, 0.12, 0.6).translate(0, 0.55, 0), '#c98a52'], [new THREE.BoxGeometry(2, 0.5, 0.1).translate(0, 0.95, -0.28), '#c98a52'], [new THREE.BoxGeometry(0.1, 0.55, 0.5).translate(-0.85, 0.27, 0), '#5a4a5f'], [new THREE.BoxGeometry(0.1, 0.55, 0.5).translate(0.85, 0.27, 0), '#5a4a5f']]);
const lampGeo = () => merge([[new THREE.CylinderGeometry(0.07, 0.1, 3, 6).translate(0, 1.5, 0), '#4b4462'], [new THREE.SphereGeometry(0.28, 8, 6).translate(0, 3.15, 0), '#fff1b8'], [new THREE.ConeGeometry(0.34, 0.25, 6).translate(0, 3.45, 0), '#4b4462']]);
const signGeo = () => merge([[new THREE.CylinderGeometry(0.09, 0.09, 1.8, 6).translate(0, 0.9, 0), '#8f6240'], [new THREE.BoxGeometry(1.3, 0.8, 0.12).translate(0, 1.7, 0), '#f6d9a8'], [new THREE.BoxGeometry(1.42, 0.92, 0.08).translate(0, 1.7, -0.04), '#b07a4a'], [new THREE.BoxGeometry(0.8, 0.08, 0.02).translate(0, 1.85, 0.07), '#8a6a4f'], [new THREE.BoxGeometry(0.9, 0.08, 0.02).translate(0, 1.68, 0.07), '#8a6a4f'], [new THREE.BoxGeometry(0.6, 0.08, 0.02).translate(0, 1.51, 0.07), '#8a6a4f']]);
function boothGeo(accent) {
  const p = [[new THREE.BoxGeometry(2.4, 1.1, 1.2).translate(0, 0.55, 0), '#fff4e2'], [new THREE.BoxGeometry(2.6, 0.12, 1.4).translate(0, 1.15, 0), '#b07a4a'],
    [new THREE.CylinderGeometry(0.18, 0.22, 0.35, 10).translate(0.5, 1.38, 0.1), '#5a4a5f'], [new THREE.CylinderGeometry(0.32, 0.32, 0.1, 12).translate(0.5, 1.22, 0.1), accent], [new THREE.BoxGeometry(0.6, 0.02, 0.45).translate(-0.5, 1.22, 0.15), '#fffdf7']];
  for (const x of [-1.1, 1.1]) p.push([new THREE.CylinderGeometry(0.06, 0.06, 2.1, 6).translate(x, 2.2, -0.5), '#b07a4a']);
  for (let i = 0; i < 6; i++) p.push([new THREE.BoxGeometry(0.46, 0.08, 1.7).rotateX(0.35).translate(-1.15 + i * 0.46, 3.15, 0.05), i % 2 ? '#fff7ea' : accent]);
  return merge(p);
}

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

export function createWorld() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, 1, 0.3, 500);
  const hemi = new THREE.HemisphereLight('#dff0ff', '#8a7a6a', 1.4); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff1d6', 2.8);
  sun.position.set(-18, 34, 22); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 5, far: 90 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  scene.add(sun);
  const root = new THREE.Group(); scene.add(root);
  const W = { scene, camera, dest: null, keys: {}, target: null, near: null, hotspots: [], cam: { yaw: 0.35, pitch: 0.42, dist: 17, vy: 0 }, onNear: null, onArrive: null, photoMode: false, pose: null, time: 0 };
  let player = null, npcs = [], box = null, markers = null, water = null, extras = [];
  const tmpM = new THREE.Matrix4(), tq = new THREE.Quaternion(), tv = new THREE.Vector3(), ts = new THREE.Vector3();

  function clear() {
    if (W.landmark) { root.remove(W.landmark); W.landmark = null; } // shared landmark group: keep for reuse
    root.traverse((o) => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; ms.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); });
    root.clear(); npcs = []; W.hotspots = []; extras = [];
  }

  function blocked(x, z, r = 0.5) {
    if (box && x > box.x0 - r && x < box.x1 + r && z > box.z0 - r && z < box.z1 + r) return true;
    return Math.hypot(x, z) > ISLAND - r;
  }
  function pushOut(p, r = 0.55) {
    const d = Math.hypot(p.x, p.z); if (d > ISLAND - r) { p.x *= (ISLAND - r) / d; p.z *= (ISLAND - r) / d; }
    if (box && p.x > box.x0 - r && p.x < box.x1 + r && p.z > box.z0 - r && p.z < box.z1 + r) {
      const o = [[p.x - (box.x0 - r), 'x', box.x0 - r], [(box.x1 + r) - p.x, 'x', box.x1 + r], [p.z - (box.z0 - r), 'z', box.z0 - r], [(box.z1 + r) - p.z, 'z', box.z1 + r]].sort((a, b) => a[0] - b[0])[0];
      p[o[1]] = o[2];
    }
  }

  function enter(dest, look) {
    clear(); W.dest = dest;
    const pal = SKY[dest.biome] || SKY.temperate;
    scene.background = gradientTex([[0, pal[0]], [0.5, pal[1]], [0.72, pal[2]], [1, pal[2]]]);
    scene.fog = new THREE.Fog(pal[2], 90, 260);
    // island
    const isl = new THREE.Mesh(new THREE.CylinderGeometry(ISLAND + 0.5, ISLAND + 1.1, 1.6, 64), [new THREE.MeshStandardMaterial({ color: pal[5], roughness: 1, flatShading: true }), new THREE.MeshStandardMaterial({ color: pal[3], roughness: 1 }), new THREE.MeshStandardMaterial({ color: pal[5] })]);
    isl.position.y = -0.8; isl.receiveShadow = true; root.add(isl);
    const cliff = new THREE.Mesh(new THREE.CylinderGeometry(ISLAND + 1.1, 15, 7, 20, 2), new THREE.MeshStandardMaterial({ color: new THREE.Color(pal[5]).multiplyScalar(0.8), roughness: 1, flatShading: true }));
    { const p = cliff.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 3.4) { p.setX(i, p.getX(i) * rnd(0.85, 1.1)); p.setZ(i, p.getZ(i) * rnd(0.85, 1.1)); } cliff.geometry.computeVertexNormals(); }
    cliff.position.y = -5.1; root.add(cliff);
    const beach = new THREE.Mesh(new THREE.CylinderGeometry(ISLAND + 3.2, ISLAND + 4.2, 1, 64), new THREE.MeshStandardMaterial({ color: '#f5dfaa', roughness: 1 }));
    beach.position.y = -1.55; beach.receiveShadow = true; root.add(beach);
    // grass blotches for texture variation
    const blot = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 7).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: pal[4], roughness: 1 }), 40);
    for (let i = 0; i < 40; i++) { const a = rnd(0, 6.28), r = rnd(3, ISLAND - 3), s = rnd(1, 3.2); blot.setMatrixAt(i, tmpM.compose(tv.set(Math.cos(a) * r, 0.01 + i * 0.0004, Math.sin(a) * r), tq.identity(), ts.set(s, 1, s * rnd(0.6, 1)))); }
    blot.receiveShadow = true; root.add(blot);
    // water
    water = new THREE.Mesh(new THREE.CircleGeometry(320, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, fc: { value: new THREE.Color(pal[2]) } },
      vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `uniform float t;uniform vec3 fc;varying vec3 vW;void main(){float d=length(vW.xz);vec3 c=mix(vec3(.42,.86,.86),vec3(.17,.52,.84),smoothstep(30.,75.,d));
float r=sin(d*1.1-t*1.5)*.5+.5;c+=smoothstep(.9,1.,r)*.16*(1.-smoothstep(30.,58.,d));float n=sin(vW.x*.6+t*.8)*sin(vW.z*.7-t*.6);c+=n*.025;
c+=smoothstep(31.5,29.6,d)*.35*(.6+.4*sin(t*2.));c=mix(c,fc,smoothstep(70.,250.,d));gl_FragColor=vec4(c,1.);}`,
    }));
    water.position.y = -1.6; root.add(water);
    // landmark / centrepiece
    box = null;
    let cx = 3, cz = 3;
    if (dest.group) {
      const lm = dest.group; lm.position.set(0, 0, 0); lm.rotation.set(0, 0, 0); lm.scale.setScalar(1); lm.updateMatrixWorld(true);
      const pl = lm.getObjectByName('plinth'), pp = pl && pl.parent; if (pl) pp.remove(pl);
      const bb = new THREE.Box3().setFromObject(lm), sz = bb.getSize(new THREE.Vector3()); if (pl) pp.add(pl);
      const sc = Math.min(1.25, 20 / Math.max(sz.x, sz.z, 1), 16 / Math.max(sz.y, 1)); lm.scale.setScalar(sc);
      lm.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      root.add(lm); W.landmark = lm;
      cx = Math.max(1.2, sz.x * sc / 2 * 0.92); cz = Math.max(1.2, sz.z * sc / 2 * 0.92);
      box = { x0: bb.min.x * sc * 0.92, x1: bb.max.x * sc * 0.92, z0: bb.min.z * sc * 0.92, z1: bb.max.z * sc * 0.92 };
      W.lmHeight = sz.y * sc;
    } else {
      // community place: big framed postcard on an easel + optional souvenir model
      const g = new THREE.Group();
      const frame = merge([[new THREE.BoxGeometry(6.6, 5, 0.3).translate(0, 4.6, 0), '#fff8ee'], [new THREE.BoxGeometry(0.25, 7, 0.25).rotateX(-0.12).translate(-2.4, 3.3, -0.3), '#b07a4a'], [new THREE.BoxGeometry(0.25, 7, 0.25).rotateX(-0.12).translate(2.4, 3.3, -0.3), '#b07a4a'], [new THREE.BoxGeometry(0.25, 6.6, 0.25).rotateX(0.4).translate(0, 3.1, -1.4), '#b07a4a']]);
      const fm = new THREE.Mesh(frame, VC()); fm.castShadow = true; g.add(fm);
      const ph = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.4), new THREE.MeshBasicMaterial({ map: dest.photoTex || null, color: dest.photoTex ? '#fff' : '#cfd8e8' }));
      ph.position.set(0, 4.6, 0.16); g.add(ph); g.rotation.x = -0.05;
      root.add(g); box = { x0: -3.4, x1: 3.4, z0: -1.8, z1: 0.6 }; W.lmHeight = 8;
      cx = 3.4; cz = 1.8;
      if (dest.model) loadModel(dest.model, new THREE.Vector3(6, 0, 1), 3.2);
    }
    // layout
    const rr = Math.min(19, Math.max(cx, cz) + 3.2);
    W.ring = rr;
    const front = Math.min(23, Math.max(cz + 7, rr + 2.5));
    W.spawn = new THREE.Vector3(0, 0, Math.min(23.5, front + 2));
    const hs = [];
    const facts = dest.facts || [];
    const sang = [-0.95, 2.1, 3.9];
    facts.slice(0, 3).forEach((f, i) => { const a = sang[i]; hs.push({ type: 'sign', i, text: f, x: Math.sin(a) * (rr + 1.2), z: Math.cos(a) * (rr + 1.2), rot: a + Math.PI, c: '#ffd34d' }); });
    if (dest.kind === 'lm') hs.push({ type: 'booth', x: 7.2, z: front - 1.2, rot: -0.5, c: dest.color || '#ff7a59' });
    hs.push({ type: 'photo', x: -5, z: front + 0.6, rot: 0, c: '#ff8fb1' });
    (dest.gallery || []).slice(0, 3).forEach((pl, i) => { const a = Math.PI + (i - 1) * 0.42; hs.push({ type: 'gallery', place: pl, x: Math.sin(a) * 22, z: Math.cos(a) * 22, rot: a + Math.PI, c: '#6fb6ff' }); });
    if (dest.kind === 'place') hs.push({ type: 'postcard', x: 0, z: 2.6, rot: 0, c: '#ff8fb1' });
    hs.forEach((h) => { const p = new THREE.Vector3(h.x, 0, h.z); if (h.type !== 'postcard') pushOut(p, 1.2); h.x = p.x; h.z = p.z; });
    W.hotspots = hs;
    // signs
    const signs = hs.filter((h) => h.type === 'sign');
    if (signs.length) { const im = new THREE.InstancedMesh(signGeo(), VC(), signs.length); signs.forEach((h, i) => im.setMatrixAt(i, tmpM.compose(tv.set(h.x, 0, h.z), tq.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, h.rot), ts.set(1, 1, 1)))); im.castShadow = true; root.add(im); }
    hs.filter((h) => h.type === 'booth').forEach((h) => { const m = new THREE.Mesh(boothGeo(h.c), VC()); m.position.set(h.x, 0, h.z); m.rotation.y = h.rot; m.castShadow = true; m.receiveShadow = true; root.add(m); });
    hs.filter((h) => h.type === 'photo').forEach((h) => {
      const t = canvasTex(128, 128, (x) => { x.fillStyle = '#ffffff'; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill(); x.strokeStyle = '#ff8fb1'; x.lineWidth = 8; x.setLineDash([12, 8]); x.beginPath(); x.arc(64, 64, 52, 0, 7); x.stroke(); x.setLineDash([]); x.fillStyle = '#ff6f91'; x.fillRect(36, 50, 56, 36); x.fillRect(50, 42, 22, 10); x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 68, 12, 0, 7); x.fill(); });
      const m = new THREE.Mesh(new THREE.CircleGeometry(1.3, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 1 })); m.position.set(h.x, 0.04, h.z); m.receiveShadow = true; root.add(m);
    });
    hs.filter((h) => h.type === 'gallery').forEach((h) => {
      const g = new THREE.Group(), fr = new THREE.Mesh(merge([[new THREE.BoxGeometry(2.4, 1.9, 0.14).translate(0, 2.1, 0), '#fff8ee'], [new THREE.BoxGeometry(0.12, 3, 0.12).translate(-0.8, 1.5, -0.1), '#b07a4a'], [new THREE.BoxGeometry(0.12, 3, 0.12).translate(0.8, 1.5, -0.1), '#b07a4a']]), VC());
      const ph = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.6), new THREE.MeshBasicMaterial({ map: h.place.tex || null, color: h.place.tex ? '#fff' : '#cfd8e8' })); ph.position.set(0, 2.1, 0.08);
      fr.castShadow = true; g.add(fr, ph); g.position.set(h.x, 0, h.z); g.rotation.y = h.rot; root.add(g);
      if (h.place.model) loadModel(h.place.model, new THREE.Vector3(h.x * 0.92 + 1.6, 0, h.z * 0.92), 1.6);
    });
    // floating hotspot markers
    markers = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshStandardMaterial({ roughness: 0.3, emissive: '#ffffff', emissiveIntensity: 0.25 }), hs.length || 1);
    hs.forEach((h, i) => markers.setColorAt(i, new THREE.Color(h.c))); markers.count = hs.length; root.add(markers);
    // path tiles: ring + spoke to spawn
    const tiles = [];
    const n = Math.floor(rr * 2 * Math.PI / 1.3);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; tiles.push([Math.sin(a) * rr, Math.cos(a) * rr, a]); }
    for (let z = rr + 1.3; z < ISLAND - 0.6; z += 1.3) tiles.push([0, z, 0]);
    const tm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.62, 0.68, 0.1, 7), new THREE.MeshStandardMaterial({ color: dest.biome === 'desert' ? '#d9b27a' : '#e9ddc8', roughness: 1, flatShading: true }), tiles.length);
    tiles.forEach(([x, z, a], i) => tm.setMatrixAt(i, tmpM.compose(tv.set(x + rnd(-0.1, 0.1), 0.04, z + rnd(-0.1, 0.1)), tq.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, a + rnd(0, 1)), ts.set(rnd(0.85, 1.1), 1, rnd(0.85, 1.1)))));
    tm.receiveShadow = true; root.add(tm);
    // scatter trees, rocks, flowers, benches, lamps
    const free = (x, z, r) => !blocked(x, z, r) && Math.abs(Math.hypot(x, z) - rr) > 1.6 && !(Math.abs(x) < 1.8 && z > rr) && hs.every((h) => Math.hypot(h.x - x, h.z - z) > r + 1.8) && Math.hypot(x - W.spawn.x, z - W.spawn.z) > 3;
    const scatter = (count, rmin, rmax, r) => { const out = []; for (let k = 0; k < count * 12 && out.length < count; k++) { const a = rnd(0, 6.283), d = rnd(rmin, rmax), x = Math.sin(a) * d, z = Math.cos(a) * d; if (free(x, z, r) && out.every((o) => Math.hypot(o[0] - x, o[1] - z) > r * 1.6)) out.push([x, z]); } return out; };
    const tt = dest.biome === 'snow' ? 'snowpine' : dest.biome === 'cold' ? 'pine' : dest.biome === 'tropic' || dest.biome === 'desert' ? 'palm' : 'round';
    const tp = scatter(dest.biome === 'desert' ? 12 : 26, rr + 2.5, ISLAND - 1.2, 1.3);
    if (tp.length) { const trees = new THREE.InstancedMesh(treeGeo(tt), VC(), tp.length); const c = new THREE.Color();
      tp.forEach(([x, z], i) => { const s = rnd(0.8, 1.3); trees.setMatrixAt(i, tmpM.compose(tv.set(x, 0, z), tq.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, rnd(0, 6.28)), ts.set(s, s * rnd(0.9, 1.15), s))); trees.setColorAt(i, c.setHSL(0, 0, rnd(0.88, 1.08))); });
      trees.castShadow = true; trees.receiveShadow = true; root.add(trees); W.trees = trees; }
    if (tt === 'round' || tt === 'pine') {
      const bp = scatter(14, 4, ISLAND - 1, 0.7);
      if (bp.length) { const bush = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.7, 0), new THREE.MeshStandardMaterial({ color: '#58ad5e', flatShading: true, roughness: 1 }), bp.length); bp.forEach(([x, z], i) => { const s = rnd(0.7, 1.2); bush.setMatrixAt(i, tmpM.compose(tv.set(x, 0.3, z), tq.identity(), ts.set(s, s * 0.8, s))); }); bush.castShadow = true; root.add(bush); }
    }
    const rp = scatter(10, 6, ISLAND - 0.5, 0.6);
    if (rp.length) { const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.6, 0), new THREE.MeshStandardMaterial({ color: '#b9b0a8', flatShading: true, roughness: 1 }), rp.length); rp.forEach(([x, z], i) => { const s = rnd(0.5, 1.3); rocks.setMatrixAt(i, tmpM.compose(tv.set(x, 0.15, z), tq.setFromEuler(new THREE.Euler(rnd(0, 3), rnd(0, 3), 0)), ts.set(s, s * 0.7, s))); }); rocks.castShadow = true; root.add(rocks); }
    const fp = scatter(110, 2, ISLAND - 0.6, 0.15), fc = [dest.color || '#ff7a59', '#ffffff', '#ffd34d', '#ff9ec7', '#b99cff'];
    if (fp.length) { const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 0), new THREE.MeshStandardMaterial({ roughness: 0.6, flatShading: true }), fp.length); const c = new THREE.Color();
      fp.forEach(([x, z], i) => { fl.setMatrixAt(i, tmpM.compose(tv.set(x, 0.18, z), tq.identity(), ts.setScalar(rnd(0.7, 1.2)))); fl.setColorAt(i, c.set(fc[i % fc.length])); }); root.add(fl); }
    const furn = [];
    [[-1, 1], [1, 1]].forEach(([sx]) => furn.push(['b', sx * 2.8, rr + 3.2, sx * Math.PI / 2]));
    [[1.6, rr + 1.5], [-1.6, rr + 1.5], [1.6, ISLAND - 2], [-1.6, ISLAND - 2]].forEach(([x, z]) => furn.push(['l', x, z, 0]));
    const bs = furn.filter((f) => f[0] === 'b' && !blocked(f[1], f[2], 1) && hs.every((h) => Math.hypot(h.x - f[1], h.z - f[2]) > 2.5)), ls = furn.filter((f) => f[0] === 'l' && !blocked(f[1], f[2], 0.4));
    if (bs.length) { const b = new THREE.InstancedMesh(benchGeo(), VC(), bs.length); bs.forEach((f, i) => b.setMatrixAt(i, tmpM.compose(tv.set(f[1], 0, f[2]), tq.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, -f[3]), ts.set(1, 1, 1)))); b.castShadow = true; root.add(b); }
    if (ls.length) { const l = new THREE.InstancedMesh(lampGeo(), VC(), ls.length); ls.forEach((f, i) => l.setMatrixAt(i, tmpM.makeTranslation(f[1], 0, f[2]))); l.castShadow = true; root.add(l); }
    // clouds
    const cl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 1 }), 36);
    for (let c = 0, k = 0; c < 9; c++) { const a = c / 9 * 6.28 + rnd(0, 0.4), d = rnd(45, 85), y = rnd(14, 30); for (let j = 0; j < 4; j++, k++) { const s = rnd(2.5, 4.5); cl.setMatrixAt(k, tmpM.compose(tv.set(Math.sin(a) * d + (j - 1.5) * 3.2, y + rnd(-0.6, 0.6), Math.cos(a) * d + rnd(-1.5, 1.5)), tq.identity(), ts.set(s * 1.2, s * 0.7, s))); } }
    W.clouds = cl; root.add(cl);
    // birds
    const birdG = merge([[new THREE.BoxGeometry(0.9, 0.05, 0.25).translate(-0.45, 0, 0).rotateZ(0.35), '#ffffff'], [new THREE.BoxGeometry(0.9, 0.05, 0.25).translate(0.45, 0, 0).rotateZ(-0.35), '#ffffff']]);
    W.birds = new THREE.InstancedMesh(birdG, VC(), 4); root.add(W.birds);
    // characters
    player = makeChar(look); player.position.copy(W.spawn); player.position.y = 9; player.rotation.y = Math.PI; root.add(player);
    player.userData.vy = 0;
    W.player = player;
    const pal2 = ['#ff9f43', '#5fd39a', '#7a8cff', '#ff6fa3', '#ffd166', '#54c6eb'], hats = ['cap', 'none', 'beanie', 'sun', 'beret'], skins = ['#f2c7a5', '#d9a17c', '#a8714f', '#7a4f36', '#f7d9c4'];
    for (let i = 0; i < 5; i++) {
      const c = makeChar({ shirt: pal2[i], pants: pal2[(i + 3) % 6], hat: hats[i], hatColor: pal2[(i + 2) % 6], pack: pal2[(i + 4) % 6], skin: skins[i] });
      let p; for (let k = 0; k < 30; k++) { const a = rnd(0, 6.28), d = rnd(rr - 1, ISLAND - 3); p = new THREE.Vector3(Math.sin(a) * d, 0, Math.cos(a) * d); if (!blocked(p.x, p.z, 1)) break; }
      c.position.copy(p); c.scale.setScalar(rnd(0.85, 1)); root.add(c); npcs.push({ c, t: null, wait: rnd(0, 3), pose: null });
    }
    W.cam.yaw = 0.3; W.cam.pitch = 0.5; W.cam.dist = 22; W.camT = new THREE.Vector3(0, 4, 0); W.target = null; W.near = null; W.pose = null; W.arrived = false;
    W.camTarget = W.spawn.clone();
    W.cam.dist = Math.max(16, Math.min(26, W.lmHeight * 1.6 + 8)) * (camera.aspect < 0.8 ? 1.2 : 1);
    W.cam.goal = W.cam.dist;
  }

  async function loadModel(url, pos, size) {
    try {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      new GLTFLoader().load(url, (gl) => {
        if (!W.dest) return;
        const m = gl.scene, bb = new THREE.Box3().setFromObject(m), sz = bb.getSize(new THREE.Vector3()), s = size / Math.max(sz.x, sz.y, sz.z, 0.001);
        m.scale.setScalar(s); m.position.set(pos.x - (bb.min.x + sz.x / 2) * s, 0.9 - bb.min.y * s, pos.z - (bb.min.z + sz.z / 2) * s);
        m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, 0.9, 16), new THREE.MeshStandardMaterial({ color: '#fff4e2', roughness: 0.8 }));
        ped.position.set(pos.x, 0.45, pos.z); ped.castShadow = true; ped.receiveShadow = true;
        root.add(ped, m); extras.push(m);
      }, undefined, () => { /* model unavailable — postcard only */ });
    } catch (e) { /* loader unavailable */ }
  }

  // ---------- update ----------
  const mv = new THREE.Vector3();
  function update(dt) {
    W.time += dt; const t = W.time;
    if (water) water.material.uniforms.t.value = t;
    if (!player) return;
    // movement
    const k = W.keys; let ix = (k.right ? 1 : 0) - (k.left ? 1 : 0), iz = (k.down ? 1 : 0) - (k.up ? 1 : 0);
    if (W.joy) { ix += W.joy.x; iz += W.joy.y; }
    mv.set(0, 0, 0);
    if (ix || iz) {
      W.target = null; W.pose = null; const y = W.cam.yaw;
      mv.set(ix * Math.cos(y) + iz * Math.sin(y), 0, -ix * Math.sin(y) + iz * Math.cos(y));
      if (mv.lengthSq() > 1) mv.normalize();
    } else if (W.target) {
      mv.set(W.target.x - player.position.x, 0, W.target.z - player.position.z); const d = mv.length();
      if (d < 0.25) { const tg = W.target; W.target = null; mv.set(0, 0, 0); if (tg.hs && W.onInteract) W.onInteract(tg.hs); }
      else mv.multiplyScalar(1 / Math.max(d, 1));
    }
    const sp = mv.length() * 6.5;
    const u = player.userData;
    if (player.position.y > 0 || u.vy) { u.vy -= 30 * dt; player.position.y += u.vy * dt; if (player.position.y <= 0) { player.position.y = 0; if (u.vy < -4) { u.squash = 1; W.onLand && W.onLand(); } u.vy = 0; } }
    if (sp > 0.01) {
      const before = player.position.clone();
      player.position.addScaledVector(mv, 6.5 * dt); pushOut(player.position);
      if (W.target && player.position.distanceTo(before) < 6.5 * dt * 0.2) W.target = null;
      const ang = Math.atan2(mv.x, mv.z); let da = ang - player.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); player.rotation.y += da * Math.min(1, dt * 12);
    }
    u.squash = Math.max(0, (u.squash || 0) - dt * 4); const q = Math.sin(u.squash * Math.PI) * 0.25;
    player.scale.set(1 + q, 1 - q, 1 + q);
    animChar(player, dt, sp, W.pose);
    // NPCs
    npcs.forEach((n) => {
      const c = n.c;
      if (!n.t) { n.wait -= dt; if (n.wait <= 0) { for (let i = 0; i < 10; i++) { const a = rnd(0, 6.28), d = rnd(W.ring - 1, ISLAND - 2), x = Math.sin(a) * d, z = Math.cos(a) * d; if (!blocked(x, z, 1)) { n.t = new THREE.Vector3(x, 0, z); n.pose = null; break; } } n.wait = rnd(2, 5); }
        animChar(c, dt, 0, n.pose); return; }
      tv.set(n.t.x - c.position.x, 0, n.t.z - c.position.z); const d = tv.length();
      if (d < 0.3) { n.t = null; n.pose = Math.random() < 0.5 ? 'photo' : null; if (n.pose) c.rotation.y = Math.atan2(-c.position.x, -c.position.z); animChar(c, dt, 0, n.pose); return; }
      tv.multiplyScalar(1 / d); const before = c.position.clone(); c.position.addScaledVector(tv, 2.2 * dt); pushOut(c.position);
      if (c.position.distanceTo(before) < 0.2 * 2.2 * dt) n.t = null;
      const ang = Math.atan2(tv.x, tv.z); let da = ang - c.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); c.rotation.y += da * Math.min(1, dt * 6);
      if (c.position.distanceTo(player.position) < 1.1) { tv.subVectors(c.position, player.position).setY(0).normalize(); c.position.addScaledVector(tv, dt * 2); }
      animChar(c, dt, 2.2, null);
    });
    // hotspots
    let best = null, bd = 2.8;
    W.hotspots.forEach((h, i) => {
      const d = Math.hypot(h.x - player.position.x, h.z - player.position.z); if (d < bd) { bd = d; best = h; }
      const s = (W.near === h ? 1.3 : 1) * (W.photoMode ? 0 : 1);
      markers.setMatrixAt(i, tmpM.compose(tv.set(h.x, (h.type === 'booth' ? 4.2 : h.type === 'gallery' ? 3.7 : h.type === 'postcard' ? 0.8 : 3) + Math.sin(t * 2 + i) * 0.18, h.z), tq.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, t * 1.5 + i), ts.set(s, s * 1.3, s)));
    });
    if (markers) markers.instanceMatrix.needsUpdate = true;
    if (best !== W.near) { W.near = best; W.onNear && W.onNear(best); }
    // birds
    if (W.birds) { for (let i = 0; i < 4; i++) { const a = t * 0.25 + i * 0.35, r = 30 + i * 1.5; W.birds.setMatrixAt(i, tmpM.compose(tv.set(Math.cos(a) * r, 16 + i * 0.8 + Math.sin(t * 2 + i) * 0.4, Math.sin(a) * r), tq.setFromEuler(new THREE.Euler(0, -a, Math.sin(t * 9 + i) * 0.4)), ts.setScalar(0.9))); } W.birds.instanceMatrix.needsUpdate = true; }
    if (W.clouds) W.clouds.rotation.y += dt * 0.01;
    extras.forEach((m) => { m.rotation.y += dt * 0.4; });
    // camera
    const c = W.cam; c.dist += (c.goal - c.dist) * Math.min(1, dt * 5);
    W.camTarget.lerp(tv.set(player.position.x, Math.max(0, player.position.y) * 0.3, player.position.z), Math.min(1, dt * 5));
    const ty = 1.6 + c.dist * 0.08;
    camera.position.set(W.camTarget.x + Math.sin(c.yaw) * Math.cos(c.pitch) * c.dist, W.camTarget.y + ty + Math.sin(c.pitch) * c.dist, W.camTarget.z + Math.cos(c.yaw) * Math.cos(c.pitch) * c.dist);
    camera.lookAt(W.camTarget.x, W.camTarget.y + ty, W.camTarget.z);
  }

  // ---------- input helpers ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  W.click = (x, y, w, h) => {
    // hotspot under cursor?
    let hit = null, bd = 44 * 44;
    W.hotspots.forEach((hs) => { for (const yy of [0.5, 1.6, 3]) { tv.set(hs.x, yy, hs.z).project(camera); const sx = (tv.x + 1) / 2 * w, sy = (1 - tv.y) / 2 * h, d = (sx - x) ** 2 + (sy - y) ** 2; if (d < bd) { bd = d; hit = hs; } } });
    ndc.set(x / w * 2 - 1, -(y / h) * 2 + 1); ray.setFromCamera(ndc, camera);
    if (hit) { const p = new THREE.Vector3(hit.x, 0, hit.z), dir = p.clone().sub(player.position).setY(0); const d = dir.length(); if (d < 2) { W.onInteract && W.onInteract(hit); return 'hs'; } dir.normalize(); p.addScaledVector(dir, -1.4); pushOut(p); W.target = { x: p.x, z: p.z, hs: hit }; return 'walk'; }
    const p = ray.ray.intersectPlane(plane, new THREE.Vector3());
    if (p && Math.hypot(p.x, p.z) < ISLAND + 0.5) { pushOut(p); W.target = { x: p.x, z: p.z }; return 'walk'; }
    return null;
  };
  W.facePhoto = () => {
    // stand at the photo spot facing the camera, landmark behind
    const h = W.hotspots.find((x) => x.type === 'photo'); if (!h) return;
    player.position.set(h.x, 0, h.z); W.target = null; player.rotation.y = Math.atan2(h.x, h.z); W.pose = 'wave';
    W.cam.yaw = Math.atan2(h.x, h.z) + 0.25; W.cam.pitch = 0.18; W.cam.goal = Math.max(13, (W.lmHeight || 8) * 1.4 + 4);
  };
  W.setLook = (look) => {
    if (!player) return; const p = player.position.clone(), r = player.rotation.y; root.remove(player);
    player.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); player = makeChar(look); player.position.copy(p); player.rotation.y = r; player.userData.vy = 0; root.add(player); W.player = player;
  };
  W.enter = enter; W.update = update; W.exit = () => { clear(); W.dest = null; player = null; markers = null; water = null; };
  return W;
}
