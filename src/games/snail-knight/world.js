/* Snail Knight: procedural 3D world. Endless curving road (midline is a pure function of distance s), pooled
 * terrain chunks with vertex colours blended between biomes, instanced props, sky with day-night, weather,
 * landmarks, encounter actors and a small particle system. Road coordinates: world z = -s, x = roadX(s). */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BIOMES, FOES } from './logic.js';

export const CH = 40, NCH = 6;
export const roadX = (s) => 7 * Math.sin(s * 0.011) + 3 * Math.sin(s * 0.029 + 1.3) + 1.1 * Math.sin(s * 0.067 + 0.4);
export const roadY = (s) => 0.7 * Math.sin(s * 0.017) + 0.4 * Math.sin(s * 0.041 + 2);
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function groundY(x, s) {
  const u = x - roadX(s), au = Math.abs(u);
  const hill = 1.1 * Math.sin(x * 0.13 + s * 0.05) + 0.8 * Math.sin(s * 0.09 - x * 0.06) + 0.5 * Math.sin(x * 0.31 + s * 0.21);
  const side = Math.pow(Math.max(0, au - 7), 1.25) * 0.16;
  return roadY(s) + ss(3, 10, au) * (hill + side + 0.4);
}
export const heading = (s) => Math.atan2(roadX(s + 1) - roadX(s - 1), 2); // yaw offset from -z
export const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0, ...o });
function hash(n) { n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
function prng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const col = (h) => new THREE.Color(h);

// ---------- prop geometry library (each kind = list of [geometry, colour, tintable]) ----------
function G() {
  const cyl = (rt, rb, h, n = 7) => new THREE.CylinderGeometry(rt, rb, h, n);
  const sph = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
  const at = (g, x, y, z, sx = 1, sy = 1, sz = 1) => { g.scale(sx, sy, sz); g.translate(x, y, z); return g; };
  const m = (...g) => mergeGeometries(g);
  return {
    tree: [[at(cyl(0.16, 0.24, 1.6), 0, 0.8, 0), 0x8a5a3a], [m(at(sph(1.1), 0, 2.2, 0), at(sph(0.8), 0.5, 2.7, 0.2), at(sph(0.7), -0.5, 2.5, -0.2)), 0xffffff, 1]],
    atree: [[at(cyl(0.15, 0.22, 1.5), 0, 0.75, 0), 0x7a4a2a], [m(at(sph(1.05), 0, 2.1, 0), at(sph(0.75), 0.45, 2.6, 0.2)), 0xffffff, 1]],
    pine: [[at(cyl(0.12, 0.18, 1), 0, 0.5, 0), 0x6a4a32], [m(at(new THREE.ConeGeometry(1.1, 1.8, 7), 0, 1.6, 0), at(new THREE.ConeGeometry(0.8, 1.5, 7), 0, 2.4, 0), at(new THREE.ConeGeometry(0.5, 1.1, 7), 0, 3.1, 0)), 0xffffff, 1]],
    shroom: [[at(cyl(0.22, 0.3, 1.8), 0, 0.9, 0), 0xf3e9d8], [at(new THREE.SphereGeometry(1.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0, 1.7, 0, 1, 0.7, 1), 0xffffff, 1]],
    shroomS: [[at(cyl(0.06, 0.08, 0.35), 0, 0.17, 0), 0xf3e9d8], [at(new THREE.SphereGeometry(0.25, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.33, 0), 0xffffff, 1]],
    bush: [[m(at(sph(0.6), 0, 0.4, 0), at(sph(0.45), 0.45, 0.35, 0.1), at(sph(0.4), -0.4, 0.3, -0.1)), 0xffffff, 1]],
    flower: [[at(cyl(0.02, 0.02, 0.3, 4), 0, 0.15, 0), 0x4f9a3a], [at(sph(0.09, 6, 4), 0, 0.32, 0), 0xffffff, 1]],
    grass: [[m(at(new THREE.ConeGeometry(0.05, 0.45, 3), 0, 0.22, 0), at(new THREE.ConeGeometry(0.05, 0.35, 3), 0.08, 0.17, 0.04), at(new THREE.ConeGeometry(0.05, 0.38, 3), -0.07, 0.19, -0.03)), 0xffffff, 1]],
    rock: [[at(new THREE.DodecahedronGeometry(0.6, 0), 0, 0.25, 0, 1, 0.6, 1), 0xffffff, 1]],
    crystal: [[m(at(new THREE.OctahedronGeometry(0.4, 0), 0, 0.5, 0, 0.6, 1.6, 0.6), at(new THREE.OctahedronGeometry(0.3, 0), 0.3, 0.3, 0.1, 0.6, 1.3, 0.6)), 0xffffff, 1]],
    cactus: [[m(at(cyl(0.22, 0.25, 1.6, 8), 0, 0.8, 0), at(cyl(0.13, 0.13, 0.6, 6), 0.35, 1.0, 0), at(sph(0.22, 8, 6), 0, 1.6, 0)), 0x5f9a5a]],
    pumpkin: [[at(sph(0.45, 10, 8), 0, 0.3, 0, 1, 0.75, 1), 0xff8a2a], [at(cyl(0.04, 0.05, 0.2, 5), 0, 0.68, 0), 0x4f7a2a]],
    reed: [[m(at(cyl(0.025, 0.03, 1.4, 4), 0, 0.7, 0), at(cyl(0.06, 0.06, 0.3, 5), 0, 1.35, 0), at(cyl(0.025, 0.03, 1.1, 4), 0.12, 0.55, 0.05)), 0xffffff, 1]],
    lamp: [[at(cyl(0.05, 0.06, 1.8, 5), 0, 0.9, 0), 0x4a3a2a], [at(sph(0.2, 8, 6), 0, 1.9, 0), 0xffd27a, 0, 1]],
    lily: [[at(cyl(0.45, 0.45, 0.04, 9), 0, 0.03, 0), 0x3f9a6a], [at(sph(0.08, 6, 4), 0.1, 0.1, 0), 0xffb0d0]],
    pond: [[at(cyl(1.8, 1.8, 0.04, 14), 0, 0.02, 0, 1, 1, 0.7), 0x6fb8d8, 0, 0, 1]],
  };
}
// per-biome tint for tintable parts
const TINT = {
  meadow: { tree: [0x6cc04a, 0x8fd14f], bush: [0x5fb54a, 0x7cc95a], flower: [0xffffff, 0xffd84a, 0xff8fb5, 0xb59bff], grass: [0x5fae43, 0x7cc95a], rock: [0xbab4aa, 0xa49c90] },
  shroom: { shroom: [0xe2503e, 0xb072e0, 0xf08a3a], shroomS: [0xe2503e, 0xffd84a, 0x9fd0ff], tree: [0x4f9a5a, 0x3f8a4a], grass: [0x4f8f4a, 0x6aa65a], rock: [0x8a8f86] },
  salt: { crystal: [0xffffff, 0xe8f4ff, 0xffe8f0], rock: [0xd8c8b4, 0xc2ae98] },
  orchard: { atree: [0xf09a3a, 0xe0682e, 0xf5c04a], bush: [0xc8823a, 0xa8723a], grass: [0xc89a4a, 0xb5893a] },
  marsh: { reed: [0x7a9a5a, 0x5f8a4a], tree: [0x2f6a5a, 0x3f7a6a] },
  frost: { pine: [0x3f7a6a, 0x4f8a7a], rock: [0xdfe6f0, 0xc0cad8], crystal: [0xbfe6ff, 0xe0f4ff] },
};

export function createWorld(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
  scene.fog = new THREE.Fog(0xdff4ff, 40, 120);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x6a7a5a, 1.3);
  const sun = new THREE.DirectionalLight(0xfff2dd, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 });
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
  scene.add(hemi, sun, sun.target);

  // ---------- sky ----------
  const skyU = { top: { value: col(0x7ec8ff) }, bot: { value: col(0xdff4ff) }, sunDir: { value: new THREE.Vector3(0.3, 0.6, -0.7) }, night: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform vec3 top; uniform vec3 bot; uniform vec3 sunDir; uniform float night; varying vec3 vP;
      void main(){ float h = clamp(vP.y*1.6+0.15,0.,1.); vec3 c = mix(bot, top, pow(h,0.8));
      float d = max(dot(normalize(vP), normalize(sunDir)), 0.); c += vec3(1.,.85,.6) * (pow(d, 600.)*2. + pow(d, 12.)*0.25) * (1.-night*0.9);
      gl_FragColor = vec4(c,1.); }`,
  }));
  sky.renderOrder = -10;
  scene.add(sky);
  const starG = new THREE.BufferGeometry(), sp = [];
  for (let i = 0; i < 300; i++) { const a = hash(i * 3 + 1) * Math.PI * 2, y = 0.15 + hash(i * 3 + 2) * 0.85, r = Math.sqrt(1 - y * y); sp.push(Math.cos(a) * r * 280, y * 280, Math.sin(a) * r * 280); }
  starG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(starG, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  scene.add(stars);
  // clouds
  const cloudGeo = mergeGeometries([new THREE.SphereGeometry(4, 9, 6), new THREE.SphereGeometry(3, 9, 6).translate(4, -0.5, 0.5), new THREE.SphereGeometry(2.6, 9, 6).translate(-4, -0.8, 0)]);
  const clouds = new THREE.InstancedMesh(cloudGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0x99aabb, emissiveIntensity: 0.35, fog: false }), 10);
  const cloudPos = [];
  for (let i = 0; i < 10; i++) cloudPos.push([(hash(i * 7 + 3) - 0.5) * 300, 40 + hash(i * 7 + 4) * 30, -hash(i * 7 + 5) * 300, 0.6 + hash(i) * 0.8]);
  scene.add(clouds);

  // ---------- terrain chunks + instanced props ----------
  const lib = G();
  const PER = 40; // max instances per kind per chunk
  const kinds = {};
  for (const k in lib) {
    kinds[k] = lib[k].map(([g, c, tint, glow, water]) => {
      const mat = M(c, glow ? { emissive: c, emissiveIntensity: 1.6 } : water ? { roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.8 } : {});
      const im = new THREE.InstancedMesh(g, mat, PER * NCH);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (tint) im.setColorAt(0, col(0xffffff));
      im.castShadow = !water && (k === 'tree' || k === 'atree' || k === 'pine' || k === 'shroom' || k === 'cactus');
      im.receiveShadow = false;
      im.frustumCulled = false;
      const zero = new THREE.Matrix4().makeScale(0, 0, 0);
      for (let i = 0; i < PER * NCH; i++) im.setMatrixAt(i, zero);
      scene.add(im);
      return { im, tint };
    });
  }
  const terrMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, flatShading: false });
  const chunks = [];
  const NU = 26, NS = 16;
  const us = []; for (let i = 0; i <= NU; i++) { const k = (i / NU) * 2 - 1; us.push(Math.sign(k) * Math.pow(Math.abs(k), 1.7) * 55); }
  for (let i = 0; i < NCH; i++) {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array((NU + 1) * (NS + 1) * 3), cl = new Float32Array(pos.length), idx = [];
    for (let r = 0; r < NS; r++) for (let c = 0; c < NU; c++) { const a = r * (NU + 1) + c, b = a + 1, d = a + NU + 1, e = d + 1; idx.push(a, b, d, b, e, d); }
    g.setIndex(idx);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(cl, 3));
    const mesh = new THREE.Mesh(g, terrMat);
    mesh.receiveShadow = true; mesh.frustumCulled = false;
    scene.add(mesh);
    chunks.push({ mesh, k: -999 });
  }
  let bAt = () => 0;
  const tmpC = new THREE.Color(), tmpC2 = new THREE.Color(), dummy = new THREE.Object3D();
  function palAt(s, j) { // biome palette entry j, blended over ±12 m around biome borders
    tmpC.setRGB(0, 0, 0);
    for (let o = -12; o <= 12; o += 6) { tmpC2.setHex(BIOMES[bAt(s + o)].pal[j]); tmpC.r += tmpC2.r / 5; tmpC.g += tmpC2.g / 5; tmpC.b += tmpC2.b / 5; }
    return tmpC;
  }
  function buildChunk(ch, k) {
    ch.k = k;
    const s0 = k * CH, g = ch.mesh.geometry, pos = g.attributes.position.array, cl = g.attributes.color.array;
    const c1 = new THREE.Color(), c2 = new THREE.Color(), rd = new THREE.Color();
    for (let r = 0; r <= NS; r++) {
      const s = s0 + (r / NS) * CH, rx = roadX(s);
      c1.copy(palAt(s, 0)); c2.copy(palAt(s, 1)); rd.copy(palAt(s, 2));
      for (let c = 0; c <= NU; c++) {
        const i = (r * (NU + 1) + c) * 3, x = rx + us[c];
        pos[i] = x; pos[i + 1] = groundY(x, s); pos[i + 2] = -s;
        const n = hash((Math.round(x * 3) * 7919) ^ Math.round(s * 3)) * 0.5 + 0.5 * Math.sin(x * 0.4 + s * 0.3) * 0.5 + 0.25;
        tmpC.copy(c1).lerp(c2, Math.max(0, Math.min(1, n)));
        const au = Math.abs(us[c]);
        const roadF = 1 - ss(1.6, 2.6, au);
        if (roadF > 0) tmpC.lerp(rd, roadF).multiplyScalar(1 - 0.06 * hash(i + k * 131));
        cl[i] = tmpC.r; cl[i + 1] = tmpC.g; cl[i + 2] = tmpC.b;
      }
    }
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
    g.computeVertexNormals();
    // props
    const slot = chunks.indexOf(ch), base = slot * PER, used = {};
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const kk in kinds) for (const p of kinds[kk]) for (let i = 0; i < PER; i++) p.im.setMatrixAt(base + i, zero);
    const rnd = prng(k * 977 + 13);
    const bm = BIOMES[bAt(s0 + CH / 2)], b2 = BIOMES[bAt(s0)];
    for (const B of bm === b2 ? [bm] : [b2, bm]) {
      for (const [kind, cnt] of B.props) {
        const n = Math.round(cnt / (bm === b2 ? 1 : 2));
        for (let j = 0; j < n; j++) {
          const s = s0 + rnd() * CH;
          if ((bAt(s) !== BIOMES.indexOf(B))) continue;
          const small = kind === 'grass' || kind === 'flower' || kind === 'shroomS' || kind === 'lily';
          let u = (rnd() < 0.5 ? -1 : 1) * ((small ? 2.8 : kind === 'lamp' ? 3.2 : 5.5) + Math.pow(rnd(), small ? 1.2 : 0.8) * (small ? 20 : 34));
          const x = roadX(s) + u, ui = used[kind] = (used[kind] || 0);
          if (ui >= PER) continue;
          used[kind]++;
          const sc = (kind === 'tree' || kind === 'atree' || kind === 'pine' || kind === 'shroom') ? 0.7 + rnd() * 0.8 : 0.7 + rnd() * 0.6;
          dummy.position.set(x, groundY(x, s) - 0.05, -s);
          dummy.rotation.set(0, rnd() * 6.28, 0);
          dummy.scale.setScalar(sc);
          dummy.updateMatrix();
          const tints = (TINT[B.id] || {})[kind];
          const tc = tints ? tints[Math.floor(rnd() * tints.length)] : 0xffffff;
          for (const p of kinds[kind]) { p.im.setMatrixAt(base + ui, dummy.matrix); if (p.tint) p.im.setColorAt(base + ui, tmpC.setHex(tc)); }
        }
      }
    }
    if (bm.id === 'marsh') { // ponds
      for (let j = 0; j < 4; j++) { const s = s0 + rnd() * CH, u = (rnd() < 0.5 ? -1 : 1) * (6 + rnd() * 14), x = roadX(s) + u; dummy.position.set(x, groundY(x, s) + 0.02, -s); dummy.rotation.set(0, rnd() * 6, 0); dummy.scale.setScalar(0.8 + rnd()); dummy.updateMatrix(); kinds.pond[0].im.setMatrixAt(base + j, dummy.matrix); }
    }
    for (const kk in kinds) for (const p of kinds[kk]) { p.im.instanceMatrix.needsUpdate = true; if (p.im.instanceColor) p.im.instanceColor.needsUpdate = true; }
  }
  function updateChunks(s, force) {
    const k0 = Math.floor(s / CH) - 1;
    const want = new Set(); for (let k = k0; k < k0 + NCH; k++) want.add(k);
    const free = chunks.filter((c) => !want.has(c.k) || (force != null && c.k * CH + CH > force));
    for (const k of want) if (!chunks.some((c) => c.k === k && !free.includes(c))) { const c = free.pop(); if (c) buildChunk(c, k); }
  }

  // ---------- particles ----------
  const PN = 260;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 3), pVel = new Float32Array(PN * 3), pLife = new Float32Array(PN);
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const dot = document.createElement('canvas'); dot.width = dot.height = 32;
  const dx = dot.getContext('2d'), grd = dx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.45, 'rgba(255,255,255,.85)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  dx.fillStyle = grd; dx.fillRect(0, 0, 32, 32);
  const dotTex = new THREE.CanvasTexture(dot);
  const parts = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.35, map: dotTex, vertexColors: true, transparent: true, depthWrite: false }));
  parts.frustumCulled = false;
  scene.add(parts);
  let pi = 0;
  function burst(p, n, color, spd = 4, up = 3) {
    const c = col(color);
    for (let i = 0; i < n; i++) {
      const j = pi++ % PN;
      pPos.set([p.x, p.y, p.z], j * 3);
      const a = Math.random() * 6.28, r = Math.random() * spd;
      pVel.set([Math.cos(a) * r, up + Math.random() * up, Math.sin(a) * r], j * 3);
      pCol.set([c.r, c.g, c.b], j * 3); pLife[j] = 0.8 + Math.random() * 0.6;
    }
  }
  // weather
  const WN = 160, wGeo = new THREE.BufferGeometry(), wPos = new Float32Array(WN * 3);
  for (let i = 0; i < WN; i++) wPos.set([(hash(i) - 0.5) * 40, hash(i + 99) * 12, (hash(i + 7) - 0.5) * 40], i * 3);
  wGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3));
  const wMat = new THREE.PointsMaterial({ size: 0.22, map: dotTex, transparent: true, depthWrite: false, color: 0xffffff, opacity: 0.85 });
  const weather = new THREE.Points(wGeo, wMat); weather.frustumCulled = false; scene.add(weather);
  const WX = { petal: [0xffb6d0, 0.22, -0.6, 0.8], spore: [0xd7ff9a, 0.16, 0.25, 0.3], dust: [0xf0dcb4, 0.2, -0.1, 2.4], leaf: [0xff9a3a, 0.26, -0.8, 1.2], fly: [0xfff08a, 0.2, 0.15, 0.4], snow: [0xffffff, 0.2, -1.2, 0.4] };

  // ---------- actors (encounters / props on the road) ----------
  const actors = new Set();
  function addActor(obj, s, side = 0, kind = 'foe') {
    const x = roadX(s) + side, y = groundY(x, s);
    obj.position.set(x, y, -s);
    obj.rotation.y = -heading(s) + (side ? -Math.sign(side) * 0.6 : 0); // face the knight (models face +z)
    obj.userData = { ...(obj.userData || {}), s, kind, t: Math.random() * 6, by: y, base: obj.scale.x || 1, spawn: 0 };
    obj.scale.setScalar(0.001);
    obj.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(obj); actors.add(obj);
    return obj;
  }
  function removeActor(o, poof) {
    if (!o || !actors.has(o)) return;
    if (poof) { burst(o.position.clone().setY(o.position.y + 0.8), 18, 0xffffff, 3, 2); o.userData.die = 0.001; return; }
    actors.delete(o); scene.remove(o);
  }
  function clearActors(fn) { for (const o of [...actors]) if (!fn || fn(o)) { actors.delete(o); scene.remove(o); } }

  // ---------- frame ----------
  let dayT = 0.18, nightAmt = 0;
  const fogDay = new THREE.Color(), tmp = new THREE.Vector3();
  function setDay(t, biomeIdx, darkF) {
    // t in [0,1): 0..0.62 day, 0.62..0.72 dusk, 0.72..0.92 night, 0.92..1 dawn
    const n = t < 0.62 ? 0 : t < 0.72 ? (t - 0.62) / 0.1 : t < 0.92 ? 1 : 1 - (t - 0.92) / 0.08;
    nightAmt = Math.min(1, n * 0.85 + darkF * 0.35);
    const B = BIOMES[biomeIdx];
    const top = col(B.pal[3]), bot = col(B.pal[4]);
    const nTop = col(0x14183a), nBot = col(0x3a3f6a), dusk = col(0xffa070);
    const duskF = t > 0.58 && t < 0.76 ? Math.sin(((t - 0.58) / 0.18) * Math.PI) : 0;
    skyU.top.value.copy(top).lerp(nTop, nightAmt);
    skyU.bot.value.copy(bot).lerp(dusk, duskF * 0.6).lerp(nBot, nightAmt);
    skyU.night.value = nightAmt;
    fogDay.copy(skyU.bot.value);
    scene.fog.color.copy(fogDay);
    stars.material.opacity = Math.max(0, nightAmt - 0.3);
    hemi.intensity = 1.35 - nightAmt * 0.85;
    hemi.color.set(0xffffff).lerp(col(0x8a9aff), nightAmt);
    sun.intensity = 2.3 * (1 - nightAmt * 0.8);
    sun.color.set(0xfff2dd).lerp(dusk, duskF * 0.6).lerp(col(0x9ab0ff), nightAmt);
  }
  let wType = '';
  function update(dt, camS, focus, opts = {}) {
    if (!opts.still) dayT = (dayT + dt / 300) % 1;
    updateChunks(camS);
    const bi = bAt(camS);
    setDay(opts.dayT != null ? opts.dayT : dayT, bi, BIOMES[bi].dark ? 1 : 0);
    sky.position.copy(camera.position); stars.position.copy(camera.position);
    sun.position.set(focus.x + 10, focus.y + 22, focus.z + 6); sun.target.position.copy(focus);
    skyU.sunDir.value.set(0.35, 0.45, -0.8);
    for (let i = 0; i < 10; i++) { const c = cloudPos[i]; c[0] += dt * 0.8; if (c[0] > 160) c[0] = -160; dummy.position.set(focus.x + c[0], c[1], focus.z - 80 - (c[2] % 160)); dummy.scale.set(c[3] * 1.6, c[3] * 0.8, c[3]); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); clouds.setMatrixAt(i, dummy.matrix); }
    clouds.instanceMatrix.needsUpdate = true;
    clouds.material.emissiveIntensity = 0.35 - nightAmt * 0.3;
    // particles
    for (let i = 0; i < PN; i++) {
      if (pLife[i] <= 0) { pPos[i * 3 + 1] = -999; continue; }
      pLife[i] -= dt; pVel[i * 3 + 1] -= 9 * dt;
      pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt; pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
    }
    pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
    // weather
    const w = WX[BIOMES[bi].wx] || WX.petal;
    if (wType !== BIOMES[bi].wx) { wType = BIOMES[bi].wx; wMat.color.setHex(w[0]); wMat.size = w[1]; }
    wMat.opacity = opts.reduced ? 0.35 : 0.85;
    const tt = performance.now() / 1000;
    for (let i = 0; i < WN; i++) {
      let x = wPos[i * 3], y = wPos[i * 3 + 1], z = wPos[i * 3 + 2];
      y += w[2] * dt * (0.6 + hash(i) * 0.8); x += Math.sin(tt * w[3] + i) * dt * w[3];
      if (y < -1) y += 13; if (y > 12) y -= 13;
      wPos[i * 3] = x; wPos[i * 3 + 1] = y; wPos[i * 3 + 2] = z;
    }
    weather.position.set(focus.x, roadY(camS) - 0.5, focus.z);
    wGeo.attributes.position.needsUpdate = true;
    // actors idle + spawn/despawn
    for (const o of actors) {
      const u = o.userData;
      u.t += dt;
      if (u.die != null) { u.die += dt; const k = Math.max(0, 1 - u.die * 3); o.scale.setScalar(u.base * k); o.position.y += dt * 2; if (k <= 0) { actors.delete(o); scene.remove(o); } continue; }
      u.spawn = Math.min(1, u.spawn + dt * 2.5);
      const e = 1 - Math.pow(1 - u.spawn, 3), sq = 1 + Math.sin(u.spawn * Math.PI) * 0.25;
      // every actor grows in from its spawn size; only foes/friends also bob and breathe (bug fix: noBob actors
      // such as the fork signpost, the inn and landmarks used to stay at their 0.001 spawn scale, i.e. invisible)
      if (!u.noBob) { o.position.y = u.by + Math.abs(Math.sin(u.t * 2.2)) * 0.08 * (u.kind === 'foe' ? 1 : 0); o.scale.set(u.base * e / Math.sqrt(sq), u.base * e * sq * (1 + Math.sin(u.t * 4.4) * 0.03), u.base * e / Math.sqrt(sq)); }
      else if (u.spawn < 1 || o.scale.x !== u.base) o.scale.setScalar(u.base * e);
      if (u.spin) o.children[0] && (o.children[0].rotation.y += dt * u.spin);
      if (u.spinObj) u.spinObj.rotation[u.spinAxis || 'z'] += dt * 0.8;
      if (u.s < camS - 30) { actors.delete(o); scene.remove(o); }
    }
  }
  function resize(w, h) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  return {
    THREE, renderer, scene, camera, sun, hemi, burst, addActor, removeActor, clearActors, actors, update, resize,
    setBiomeFn(fn) { bAt = fn; }, rebuild(from) { updateChunks(from - CH, from); }, refreshAll() { for (const c of chunks) c.k = -999; },
    get night() { return nightAmt; }, get dayT() { return dayT; }, set dayT(v) { dayT = v; },
    render() { renderer.render(scene, camera); }, tmp,
  };
}

// ---------- actor builders ----------
const rb = (w, h, d, r = 0.1) => new RoundedBoxGeometry(w, h, d, 2, r);
const mesh = (g, c, o) => new THREE.Mesh(g, M(c, o));
function eyes(g, y, z, sep, r, top) {
  for (const sx of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(r, 10, 8), 0xffffff); e.position.set(sx * sep, y + (top ? r * 0.8 : 0), z); g.add(e);
    const p = mesh(new THREE.SphereGeometry(r * 0.55, 8, 6), 0x1d1a2a); p.position.set(sx * sep, y + (top ? r * 0.8 : 0), z + r * 0.6); g.add(p);
  }
}
export function buildFoe(id) {
  const f = FOES[id], [shape, c, c2, size, ...parts] = f.look, g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  let topY = 1, fz = 0.5;
  if (shape === 'blob') { const b = mesh(new THREE.SphereGeometry(0.6, 14, 10), c); b.scale.set(1, 0.85, 0.9); b.position.y = 0.5; body.add(b); topY = 0.95; fz = 0.45; const bl = mesh(new THREE.SphereGeometry(0.42, 12, 8), 0xffffff); bl.material.color.set(c).lerp(col(0xffffff), 0.45); bl.scale.set(1, 0.7, 0.5); bl.position.set(0, 0.4, 0.33); body.add(bl); }
  if (shape === 'flat') { const b = mesh(new THREE.SphereGeometry(0.6, 14, 10), c); b.scale.set(1.1, 0.55, 1.2); b.position.y = 0.33; body.add(b); topY = 0.62; fz = 0.55; for (const sx of [-1, 1]) for (const z of [-0.3, 0.1, 0.4]) { const l = mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.35, 5), c2); l.position.set(sx * 0.6, 0.15, z); l.rotation.z = sx * 0.9; body.add(l); } }
  if (shape === 'tall') { const b = mesh(new THREE.CapsuleGeometry(0.38, 0.6, 6, 12), c); b.position.y = 0.75; body.add(b); topY = 1.35; fz = 0.32; for (const sx of [-1, 1]) { const l = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.35, 5), c2); l.position.set(sx * 0.15, 0.15, 0); body.add(l); } }
  if (shape === 'wisp') { const b = mesh(new THREE.SphereGeometry(0.5, 14, 10), c, { emissive: c, emissiveIntensity: 0.8, transparent: true, opacity: 0.9 }); b.position.y = 1; body.add(b); const t = mesh(new THREE.ConeGeometry(0.4, 0.9, 10), c, { emissive: c, emissiveIntensity: 0.5, transparent: true, opacity: 0.7 }); t.rotation.x = Math.PI; t.position.y = 0.4; body.add(t); topY = 1.4; fz = 0.42; }
  const eyeY = shape === 'tall' ? 1.05 : shape === 'wisp' ? 1.05 : shape === 'flat' ? 0.55 : 0.7;
  if (parts.includes('pumpkin')) { /* eyes live on the pumpkin head */ }
  else if (!parts.includes('glow') && !parts.includes('swirl')) eyes(body, eyeY, fz, 0.17, parts.includes('eyesBig') ? 0.14 : 0.1, parts.includes('eyesTop'));
  else eyes(body, eyeY, fz, 0.14, 0.09, 0);
  for (const p of parts) {
    if (p === 'mask') { const m = mesh(new THREE.TorusGeometry(0.42, 0.07, 6, 18, Math.PI), c2); m.rotation.set(0, 0, 0); m.position.set(0, eyeY + 0.07, fz - 0.05); m.scale.set(1, 0.5, 1); body.add(m); }
    if (p === 'horns') for (const sx of [-1, 1]) { const h = mesh(new THREE.ConeGeometry(0.09, 0.35, 6), 0xf3e9d8); h.position.set(sx * 0.25, topY + 0.1, 0); h.rotation.z = -sx * 0.4; body.add(h); }
    if (p === 'shell') { const s = mesh(new THREE.SphereGeometry(0.62, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), c2, { metalness: 0.3, roughness: 0.4 }); s.scale.set(1.05, 0.7, 1.15); s.position.set(0, 0.36, -0.05); body.add(s); }
    if (p === 'beak') { const b = mesh(new THREE.ConeGeometry(0.1, 0.32, 6), c2); b.rotation.x = Math.PI / 2; b.position.set(0, eyeY - 0.12, fz + 0.18); body.add(b); }
    if (p === 'neck') { body.children[0].scale.y = 1.15; }
    if (p === 'cap') { const s = mesh(new THREE.SphereGeometry(0.62, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), c2); s.scale.set(1.2, 0.8, 1.2); s.position.y = topY - 0.05; body.add(s); for (let i = 0; i < 5; i++) { const d = mesh(new THREE.SphereGeometry(0.08, 6, 4), 0xffffff); const a = i * 1.3; d.position.set(Math.cos(a) * 0.45, topY + 0.25, Math.sin(a) * 0.45); body.add(d); } }
    if (p === 'wings') for (const sx of [-1, 1]) { const w = mesh(new THREE.CircleGeometry(0.5, 12), c2, { side: THREE.DoubleSide, transparent: true, opacity: 0.85 }); w.position.set(sx * 0.45, 0.95, -0.15); w.rotation.set(0, sx * 1.1, sx * 0.3); w.scale.set(1, 1.3, 1); body.add(w); g.userData.wing = 1; }
    if (p === 'crown') { const cr = mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.16, 6, 1, true), 0xffc94a, { metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide }); cr.position.y = topY + 0.08; body.add(cr); }
    if (p === 'helm') { const h = mesh(new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), c2, { metalness: 0.6, roughness: 0.35 }); h.position.set(0, topY - 0.08, 0.05); body.add(h); }
    if (p === 'stalks') for (const sx of [-1, 1]) { const s = mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.4, 5), c); s.position.set(sx * 0.15, 0.8, 0.45); s.rotation.z = -sx * 0.25; body.add(s); }
    if (p === 'claws') for (const sx of [-1, 1]) { const cl = mesh(new THREE.SphereGeometry(0.22, 8, 6), c); cl.scale.set(1, 0.6, 1.3); cl.position.set(sx * 0.6, 0.5, 0.45); body.add(cl); }
    if (p === 'tail') { const t = mesh(new THREE.ConeGeometry(0.15, 0.9, 6), c); t.rotation.x = -Math.PI / 2; t.position.set(0, 0.25, -0.9); body.add(t); }
    if (p === 'swirl') { for (let i = 0; i < 4; i++) { const t = mesh(new THREE.TorusGeometry(0.5 - i * 0.08, 0.05, 6, 16), c2, { transparent: true, opacity: 0.6 }); t.rotation.x = Math.PI / 2; t.position.y = 0.3 + i * 0.35; body.add(t); } g.userData.spin = 4; }
    if (p === 'glow') { const l = new THREE.PointLight(0x8af0ff, 2, 6); l.position.y = 1; body.add(l); }
    if (p === 'pumpkin') { const h = mesh(new THREE.SphereGeometry(0.34, 12, 8), c2); h.scale.y = 0.8; h.position.y = topY + 0.1; body.add(h); eyes(body, topY + 0.12, 0.3, 0.12, 0.06, 0); }
    if (p === 'hat') { const b = mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.04, 12), 0x6a4a2a); b.position.y = topY + 0.34; body.add(b); const c3 = mesh(new THREE.ConeGeometry(0.25, 0.4, 10), 0x6a4a2a); c3.position.y = topY + 0.55; body.add(c3); }
    if (p === 'spikes') for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, sp = mesh(new THREE.ConeGeometry(0.07, 0.32, 5), c2); sp.position.set(Math.cos(a) * 0.45, 0.65 + Math.sin(i * 2.1) * 0.12, Math.sin(a) * 0.35 - 0.1); sp.lookAt(sp.position.x * 3, 1.6, sp.position.z * 3 - 0.3); sp.rotateX(Math.PI / 2); body.add(sp); }
    if (p === 'ears') for (const sx of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(0.09, 0.25, 4), c); e.position.set(sx * 0.2, topY + 0.05, 0); body.add(e); }
  }
  g.scale.setScalar(size);
  g.userData.base = size;
  return g;
}
export function buildFriend(t, extra) {
  const g = new THREE.Group();
  if (t === 'chest') {
    const b = mesh(rb(0.9, 0.5, 0.6, 0.06), 0xa8693a); b.position.y = 0.25; g.add(b);
    const lid = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 12, 1, false, 0, Math.PI), 0xb8793a); lid.rotation.z = Math.PI / 2; lid.position.y = 0.5; g.add(lid);
    for (const x of [-0.3, 0.3]) { const band = mesh(rb(0.08, 0.82, 0.64, 0.02), 0xffc94a, { metalness: 0.6, roughness: 0.3 }); band.position.set(x, 0.42, 0); g.add(band); }
    g.userData.lid = lid;
  } else if (t === 'shrine') {
    const base = mesh(rb(1, 0.3, 0.8, 0.05), 0xb8b0a0); base.position.y = 0.15; g.add(base);
    for (const x of [-0.38, 0.38]) { const p = mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.4, 6), 0xd8463e); p.position.set(x, 1, 0); g.add(p); }
    const top = mesh(rb(1.3, 0.12, 0.3, 0.04), 0xd8463e); top.position.y = 1.72; g.add(top);
    const stone = mesh(new THREE.SphereGeometry(0.25, 10, 8), 0x9fe0ff, { emissive: 0x6fd0ff, emissiveIntensity: 0.9 }); stone.position.y = 0.6; g.add(stone);
  } else if (t === 'merchant') {
    const cart = mesh(rb(1.2, 0.5, 0.8, 0.06), 0x9a6a3a); cart.position.y = 0.55; g.add(cart);
    for (const x of [-0.5, 0.5]) { const w = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 12), 0x5a3a2a); w.rotation.x = Math.PI / 2; w.rotation.y = Math.PI / 2; w.position.set(x, 0.3, 0.42); g.add(w); }
    const can = mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.2, 12, 1, true, 0, Math.PI), 0xff8fb5, { side: THREE.DoubleSide }); can.rotation.z = Math.PI / 2; can.position.y = 0.9; can.scale.set(1, 1, 0.6); g.add(can);
    const m = mesh(new THREE.CapsuleGeometry(0.22, 0.35, 4, 10), 0x7a5ac8); m.position.set(0.9, 0.5, 0.2); g.add(m);
    const h = mesh(new THREE.SphereGeometry(0.2, 10, 8), 0xf2c9a0); h.position.set(0.9, 0.95, 0.2); g.add(h);
    const hat = mesh(new THREE.ConeGeometry(0.22, 0.35, 10), 0x4a3a8a); hat.position.set(0.9, 1.2, 0.2); g.add(hat);
  } else if (t === 'bard') {
    const b = mesh(new THREE.CapsuleGeometry(0.25, 0.4, 4, 10), 0x3fa06a); b.position.y = 0.5; g.add(b);
    const h = mesh(new THREE.SphereGeometry(0.22, 10, 8), 0xffe0b0); h.position.y = 1.05; g.add(h);
    const hat = mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.12, 10), 0xd8463e); hat.position.y = 1.25; g.add(hat);
    const fe = mesh(new THREE.ConeGeometry(0.05, 0.45, 5), 0xfff0a0); fe.position.set(0.15, 1.4, 0); fe.rotation.z = -0.5; g.add(fe);
    const lute = mesh(new THREE.SphereGeometry(0.2, 10, 8), 0xc8823a); lute.scale.set(1, 1.3, 0.4); lute.position.set(0.2, 0.55, 0.25); g.add(lute);
  } else if (t === 'inn') {
    const w = mesh(rb(3, 2, 2.4, 0.1), 0xf3e2c2); w.position.y = 1; g.add(w);
    const roof = mesh(new THREE.ConeGeometry(2.4, 1.6, 4), 0xc8543e); roof.position.y = 2.75; roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.85); g.add(roof);
    const door = mesh(rb(0.7, 1.1, 0.1, 0.05), 0x7a4a2a); door.position.set(0, 0.55, 1.2); g.add(door);
    for (const x of [-0.95, 0.95]) { const win = mesh(rb(0.5, 0.5, 0.08, 0.04), 0xffd27a, { emissive: 0xffb84a, emissiveIntensity: 1.2 }); win.position.set(x, 1.2, 1.2); g.add(win); }
    const ch = mesh(rb(0.4, 0.9, 0.4, 0.05), 0x9a8a7a); ch.position.set(0.8, 3.1, -0.3); g.add(ch);
    const sign = mesh(rb(0.8, 0.45, 0.06, 0.04), 0x8a5a3a); sign.position.set(1.8, 1.6, 1.0); g.add(sign);
    const sn = mesh(new THREE.TorusGeometry(0.12, 0.05, 6, 12), 0xffc94a); sn.position.set(1.8, 1.6, 1.05); g.add(sn);
    g.userData.noBob = 1;
  } else if (t === 'fork') {
    const post = mesh(new THREE.CylinderGeometry(0.09, 0.12, 2.9, 7), 0x7a4a2a); post.position.y = 1.45; g.add(post);
    const top = mesh(new THREE.ConeGeometry(0.16, 0.25, 7), 0x5a3a22); top.position.y = 3.0; g.add(top);
    (extra || []).forEach((r, i) => {
      const dir = i % 2 ? -1 : 1, y = 2.55 - i * 0.48;
      const arm = mesh(rb(1.5, 0.36, 0.08, 0.05), 0xe8c48a); arm.position.set(dir * 0.62, y, 0.1); g.add(arm);
      const tip = mesh(new THREE.ConeGeometry(0.22, 0.3, 4), BIOMES[r.b].pal[1]); tip.rotation.z = -dir * Math.PI / 2; tip.position.set(dir * 1.5, y, 0.1); g.add(tip);
      const badge = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 12), BIOMES[r.b].pal[1]); badge.rotation.x = Math.PI / 2; badge.position.set(dir * 0.62, y, 0.16); g.add(badge);
    });
    g.userData.noBob = 1;
  }
  return g;
}
export function buildMark(id) {
  const g = new THREE.Group(), add = (gg, c, x, y, z, o) => { const m = mesh(gg, c, o); m.position.set(x, y, z); g.add(m); return m; };
  const C = THREE;
  if (id === 'windmill') { add(new C.CylinderGeometry(1, 1.6, 6, 8), 0xf3e2c2, 0, 3, 0); add(new C.ConeGeometry(1.5, 1.6, 8), 0xc8543e, 0, 6.8, 0); const hub = new C.Group(); hub.position.set(0, 5.5, 1.4); for (let i = 0; i < 4; i++) { const b = mesh(rb(0.6, 4, 0.08, 0.04), 0xffffff); b.position.y = 2; const p = new C.Group(); p.rotation.z = i * Math.PI / 2; p.add(b); hub.add(p); } g.add(hub); g.userData.spinObj = hub; }
  if (id === 'arch') { add(rb(1.2, 5, 1.2, 0.2), 0xb8b0a0, -2.2, 2.5, 0); add(rb(1.2, 5, 1.2, 0.2), 0xa8a090, 2.2, 2.5, 0); add(rb(6, 1.2, 1.4, 0.2), 0xc0b8a8, 0, 5.4, 0); add(new C.SphereGeometry(0.8, 8, 6), 0x6cc04a, -2.4, 6, 0.3); }
  if (id === 'ring') { for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; add(new C.SphereGeometry(0.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xe2503e, Math.cos(a) * 3, 0.6, Math.sin(a) * 3).scale.set(1, 0.8, 1); add(new C.CylinderGeometry(0.12, 0.15, 0.6, 6), 0xf3e9d8, Math.cos(a) * 3, 0.3, Math.sin(a) * 3); } add(new C.SphereGeometry(0.3, 8, 6), 0xd0ffb0, 0, 1.2, 0, { emissive: 0xb0ff80, emissiveIntensity: 1.5 }); }
  if (id === 'log') { const l = add(new C.CylinderGeometry(2.2, 2.2, 7, 14, 1, true), 0x7a5a3a, 0, 2.2, 0, { side: C.DoubleSide }); l.rotation.z = Math.PI / 2; add(new C.SphereGeometry(0.9, 8, 6), 0x5f9a4a, 1, 4.2, 0); }
  if (id === 'bones') { for (let i = 0; i < 7; i++) { const r = add(new C.TorusGeometry(2.6 - Math.abs(i - 3) * 0.25, 0.18, 6, 16, Math.PI), 0xf6f1e6, 0, 0, (i - 3) * 1.3); r.rotation.y = 0; } add(new C.SphereGeometry(1.5, 10, 8), 0xf6f1e6, 0, 0.8, 5.5).scale.set(1, 0.7, 1.5); }
  if (id === 'mirror') { add(new C.CylinderGeometry(4, 4, 0.05, 24), 0xbfe8ff, 0, 0.05, 0, { metalness: 0.9, roughness: 0.05 }); add(new C.OctahedronGeometry(0.8, 0), 0xffffff, 0, 1.2, 0, { emissive: 0xaaddff, emissiveIntensity: 0.6 }); }
  if (id === 'mill') { add(rb(3, 3, 3, 0.15), 0xb5793a, 0, 1.5, 0); add(new C.ConeGeometry(2.6, 1.8, 4), 0x8a4a2a, 0, 3.9, 0).rotation.y = Math.PI / 4; const w = add(new C.CylinderGeometry(1.6, 1.6, 0.3, 12), 0x7a5a3a, 1.7, 1.6, 0); w.rotation.z = Math.PI / 2; g.userData.spinObj = w; g.userData.spinAxis = 'x'; }
  if (id === 'pumpkin') { add(new C.SphereGeometry(2.4, 16, 12), 0xff8a2a, 0, 1.8, 0).scale.set(1, 0.75, 1); add(new C.CylinderGeometry(0.2, 0.3, 1, 6), 0x4f7a2a, 0, 3.6, 0); add(rb(1.4, 0.8, 0.1, 0.05), 0xffffff, 2.6, 0.8, 0).rotation.y = 0.5; }
  if (id === 'bell') { add(rb(2.4, 6, 2.4, 0.15), 0x8a9aa8, 0, 2, 0).rotation.z = 0.12; add(new C.ConeGeometry(2, 2, 4), 0x4a5a6a, 0.5, 5.8, 0).rotation.set(0, Math.PI / 4, 0.12); add(new C.SphereGeometry(0.6, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xffc94a, 0.4, 4.2, 1.3, { metalness: 0.7, roughness: 0.3 }); }
  if (id === 'lily') { add(new C.CylinderGeometry(4, 4, 0.05, 20), 0x3a6a8a, 0, 0.04, 0, { roughness: 0.2 }); for (let i = 0; i < 6; i++) { const a = i * 1.05; add(new C.SphereGeometry(0.3, 8, 6), 0xfff0a0, Math.cos(a) * 2.4, 0.2, Math.sin(a) * 2.4, { emissive: 0xffe080, emissiveIntensity: 1.6 }); } }
  if (id === 'falls') { add(rb(5, 6, 2, 0.3), 0x9aa8b8, 0, 3, -1); add(rb(2.4, 5.4, 0.6, 0.2), 0xd8f0ff, 0, 2.8, 0.3, { emissive: 0x9fd8ff, emissiveIntensity: 0.3, roughness: 0.1 }); add(new C.CylinderGeometry(2.2, 2.2, 0.2, 16), 0xe0f4ff, 0, 0.1, 1.2); }
  if (id === 'castle') { for (const x of [-2.5, 2.5]) { add(new C.CylinderGeometry(0.9, 1, 6, 8), 0xd8eaff, x, 3, 0); add(new C.ConeGeometry(1.1, 2, 8), 0x8ab8f0, x, 7, 0); } add(rb(4, 4, 1.6, 0.1), 0xe8f4ff, 0, 2, 0); add(new C.ConeGeometry(1.2, 2.4, 8), 0x8ab8f0, 0, 5.2, 0); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  g.userData.noBob = 1;
  return g;
}
