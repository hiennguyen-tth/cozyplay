// Inkfog Isles: procedural three.js world (terrain, sea, fog layers, boat, harbor, wonders, casks).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { W, HARBOR, rng, fbm } from './island.js';

const C = (h) => new THREE.Color(h);
const lam = (o = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
// paint a geometry one colour (for merging multi-colour props into one draw call)
function tint(g, col) {
  g = g.index ? g.toNonIndexed() : g;
  const c = C(col), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));
  return g.applyMatrix4(m);
};
const box = (w, h, d, col) => tint(new THREE.BoxGeometry(w, h, d), col);
const cyl = (a, b, h, col, seg = 8) => tint(new THREE.CylinderGeometry(a, b, h, seg), col);
const ball = (r, col, d = 0) => tint(new THREE.IcosahedronGeometry(r, d), col);
const merged = (parts, mat) => { const m = new THREE.Mesh(mergeGeometries(parts), mat || lam()); m.castShadow = true; m.receiveShadow = true; return m; };

function landColor(h, n, out) {
  if (h < 0.7) out.set('#ecd9a0');
  else if (h < 1.4) out.set('#d8d08e');
  else if (h < 7.5) out.set(n > 0.5 ? '#86b85e' : '#9cc766');
  else if (h < 10.5) out.set('#a8a083');
  else out.set('#f4f1ea');
  if (h < 0) out.set('#d9c48a').lerp(C('#7fae9c'), Math.min(1, -h / 4));
  return out;
}

export function buildTerrain(isl) {
  const S = 110, g = new THREE.PlaneGeometry(2 * W, 2 * W, S, S);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, isl.height(p.getX(i), p.getZ(i)));
  const ng = g.toNonIndexed(); ng.computeVertexNormals();
  const q = ng.attributes.position, col = new Float32Array(q.count * 3), c = new THREE.Color();
  for (let i = 0; i < q.count; i += 3) {
    const cx = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3, cz = (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3;
    const h = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3;
    const ny = ng.attributes.normal.getY(i);
    landColor(h, fbm(cx / 9, cz / 9, isl.s + 5, 2), c);
    if (h > 1.4 && ny < 0.8) c.lerp(C('#9b8f74'), 0.55);
    c.offsetHSL(0, 0, (fbm(cx / 3, cz / 3, isl.s + 9, 1) - 0.5) * 0.06);
    for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
  }
  ng.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(ng, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  m.receiveShadow = true;
  return m;
}

export function buildSea(isl) {
  const S = 96, R = 300, g = new THREE.PlaneGeometry(2 * R, 2 * R, S, S);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const deep = C('#2f6f9a'), mid = C('#3d9bb0'), shal = C('#7fd6c9'), foam = C('#e8fbf4');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const h = Math.abs(x) < W && Math.abs(z) < W ? isl.height(x, z) : -14;
    const d = Math.min(1, Math.max(0, -h / 12));
    c.copy(shal).lerp(mid, Math.min(1, d * 2.2)).lerp(deep, Math.max(0, d * 1.6 - 0.5));
    if (h > -0.9) c.lerp(foam, 0.6);
    c.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x557788 });
  const u = { uT: { value: 0 } };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = u.uT;
    sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
      float w1 = sin(position.x*.16+uT*1.1)*cos(position.z*.13+uT*.8), w2 = sin((position.x+position.z)*.37+uT*1.9);
      transformed.y += w1*.18 + w2*.05;`);
  };
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  m.userData.u = u;
  return m;
}

// trees + rocks as instanced meshes (one draw call each)
export function buildFlora(isl) {
  const r = rng(isl.seed + 99), group = new THREE.Group();
  const pine = mergeGeometries([at(cyl(0.12, 0.18, 0.8, '#7a5634', 5), 0, 0.4, 0), at(tint(new THREE.ConeGeometry(0.9, 1.6, 6), '#3f8a52'), 0, 1.4, 0),
    at(tint(new THREE.ConeGeometry(0.65, 1.2, 6), '#4c9d5c'), 0, 2.1, 0)]);
  const round = mergeGeometries([at(cyl(0.12, 0.16, 0.9, '#7a5634', 5), 0, 0.45, 0), at(ball(0.85, '#6eae4f', 0), 0, 1.4, 0)]);
  const palm = mergeGeometries([at(cyl(0.09, 0.14, 2.2, '#9b7448', 5), 0, 1.1, 0, 0, 0, 0.12),
    ...[0, 1, 2, 3, 4].map((k) => at(box(1.5, 0.06, 0.4, '#5fae4e'), 0.75, 2.2, 0, 0, 0, -0.35).applyMatrix4(new THREE.Matrix4().makeRotationY(k * 1.26)))]);
  const rock = ball(1, '#9a958a', 0);
  const lists = [[], [], [], []], d = new THREE.Object3D();
  for (let k = 0; k < 2600; k++) {
    const x = (r() * 2 - 1) * 110, z = (r() * 2 - 1) * 110, h = isl.height(x, z), n = fbm(x / 14, z / 14, isl.s + 33, 3);
    if (h > 1.6 && h < 9 && n > 0.47) lists[n > 0.56 ? 0 : 1].push([x, h, z]);
    else if (h > 0.5 && h < 1.6 && r() < 0.06) lists[2].push([x, h, z]);
    else if (h > -1.2 && h < 0.6 && r() < 0.08) lists[3].push([x, h, z]);
  }
  [pine, round, palm, rock].forEach((g, t) => {
    const L = lists[t].slice(0, [900, 500, 60, 140][t]);
    const im = new THREE.InstancedMesh(g, lam(), Math.max(1, L.length));
    im.count = L.length;
    L.forEach(([x, y, z], i) => {
      const s = t === 3 ? 0.4 + r() * 0.9 : 0.75 + r() * 0.7;
      d.position.set(x, y - (t === 3 ? 0.2 : 0.05), z); d.rotation.set(t === 3 ? r() * 3 : 0, r() * 6.28, t === 3 ? r() * 3 : (r() - 0.5) * 0.12);
      d.scale.set(s, t === 3 ? s * 0.7 : s, s); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
    });
    im.castShadow = t !== 3; im.receiveShadow = true;
    group.add(im);
  });
  return group;
}

// fog: stacked translucent layers that read a shared reveal mask (white = revealed)
export function buildFog(maskTex, color = '#f3f1ee') {
  const group = new THREE.Group(), mats = [];
  const vs = 'varying vec2 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xz; gl_Position = projectionMatrix*viewMatrix*w; }';
  const fs = `uniform sampler2D uMask; uniform float uT, uA, uK, uLow, uY; uniform vec3 uC; varying vec2 vW;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+1.),f.x), f.y); }
  void main(){
    // sample the mask where this view ray meets the sea, so holes line up on screen (mostly) instead of forming walls
    vec2 g = cameraPosition.xz + (vW - cameraPosition.xz) * (cameraPosition.y / max(1., cameraPosition.y - uY));
    vec2 uv = mix(vW, g, .85)/${(2 * W).toFixed(1)}+.5;
    float m = texture2D(uMask, uv).a * step(abs(uv.x-.5), .497) * step(abs(uv.y-.5), .497);
    vec2 p = vW*.05*uK + vec2(uT*.06, uT*.035);
    float f = n(p)*.5 + n(p*2.13+3.1)*.3 + n(p*4.7-uT*.12)*.2;
    float big = n(vW*.012 + vec2(uT*.01, 0.));
    float a = 1. - smoothstep(.12, .72, m + (f-.5)*.55);
    a *= uA*(.55 + .6*f);
    vec3 c = mix(uC*vec3(.72,.74,.84), uC*1.06, smoothstep(.25, .85, f*.8 + big*.4));
    gl_FragColor = vec4(c * (1. - uLow*.4), a);
  }`;
  [[1.2, 0.75, 1], [6.5, 0.8, 1.35], [14.5, 0.93, 0.8]].forEach(([y, a, k], i) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: { uMask: { value: maskTex }, uY: { value: y }, uT: { value: 0 }, uA: { value: a }, uK: { value: k }, uC: { value: C(color) }, uLow: { value: 0 } },
      vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), mat);
    m.position.y = y; m.renderOrder = 2 + i; group.add(m); mats.push(mat);
  });
  group.userData.mats = mats;
  return group;
}

export function buildBoat() {
  const g = new THREE.Group(), body = new THREE.Group();
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, -1.9); hullShape.quadraticCurveTo(0.95, -0.9, 0.85, 0.9); hullShape.lineTo(0.7, 1.35); hullShape.lineTo(-0.7, 1.35); hullShape.lineTo(-0.85, 0.9); hullShape.quadraticCurveTo(-0.95, -0.9, 0, -1.9);
  const hull = tint(new THREE.ExtrudeGeometry(hullShape, { depth: 0.55, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2 }).rotateX(Math.PI / 2).translate(0, 0.45, 0), '#a8653a');
  const deck = at(tint(new THREE.ExtrudeGeometry(hullShape, { depth: 0.05, bevelEnabled: false }).rotateX(Math.PI / 2), '#e2b77c'), 0, 0.5, 0, 0, 0, 0, 0.86);
  const stripe = at(tint(new THREE.ExtrudeGeometry(hullShape, { depth: 0.12, bevelEnabled: false }).rotateX(Math.PI / 2), '#f4f0e6'), 0, 0.25, 0, 0, 0, 0, 1.04);
  const mast = at(cyl(0.07, 0.09, 3.4, '#6b4a2c'), 0, 2.1, -0.2);
  const boom = at(cyl(0.05, 0.05, 1.8, '#6b4a2c'), 0, 1.0, 0.55, Math.PI / 2);
  const crate = at(box(0.5, 0.4, 0.5, '#c98d4a'), 0.3, 0.75, 0.85);
  const roll = at(cyl(0.12, 0.12, 0.7, '#f1e4c4'), -0.35, 0.65, 0.8, 0, 0, Math.PI / 2);
  body.add(merged([hull, deck, stripe, mast, boom, crate, roll]));
  // sail: curved plane
  const sg = new THREE.PlaneGeometry(1.7, 2.6, 6, 6), sp = sg.attributes.position;
  for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), y = sp.getY(i); sp.setZ(i, 0.35 * (1 - (x / 0.85) ** 2) * (0.6 + 0.4 * (y + 1.3) / 2.6)); sp.setX(i, x * (1 - (y + 1.3) / 2.6 * 0.55)); }
  sg.computeVertexNormals();
  const sail = new THREE.Mesh(sg, new THREE.MeshLambertMaterial({ color: '#fff6e4', side: THREE.DoubleSide }));
  sail.position.set(0, 2.35, 0.45); sail.rotation.y = Math.PI / 2; sail.castShadow = true;
  const sailPivot = new THREE.Group(); sailPivot.position.set(0, 0, -0.2); sailPivot.add(sail); sail.position.set(0, 2.35, 0.62);
  // flag
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.32), new THREE.MeshLambertMaterial({ color: '#e0644a', side: THREE.DoubleSide }));
  flag.position.set(0, 3.8, 0.1); flag.rotation.y = Math.PI / 2;
  body.add(sailPivot, flag);
  // lantern on a bow pole
  const pole = merged([at(cyl(0.04, 0.04, 1.3, '#5a3e26'), 0, 1.05, -1.35, -0.25), at(box(0.32, 0.36, 0.32, '#4a3424'), 0, 1.75, -1.55)]);
  const lampMat = new THREE.MeshBasicMaterial({ color: '#ffd27a' });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), lampMat); lamp.position.set(0, 1.62, -1.55);
  const light = new THREE.PointLight('#ffc469', 14, 16, 1.6); light.position.set(0, 2.1, -1.6);
  body.add(pole, lamp, light);
  g.add(body);
  g.userData = { body, sail: sailPivot, flag, lamp, lampMat, light };
  return g;
}

export function glowSprite(col = '#ffd27a', s = 3) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d', { willReadFrequently: true }), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  sp.scale.set(s, s, 1);
  return sp;
}

export function buildHarbor() {
  const g = new THREE.Group(), { x, z } = HARBOR, parts = [];
  for (let k = 0; k < 9; k++) parts.push(at(ball(1.6 + (k % 3) * 0.6, k % 2 ? '#8f8a7e' : '#a39e90', 0), 4 + Math.cos(k * 0.8) * 3.2, -0.4, 4 + Math.sin(k * 0.8) * 3.2, k, k * 2, 0, 1));
  parts.push(at(cyl(4.6, 5.4, 1.6, '#b9a983', 9), 4, -0.3, 4));
  // lighthouse
  for (let k = 0; k < 5; k++) parts.push(at(cyl(1.05 - k * 0.1, 1.15 - k * 0.1, 1.6, k % 2 ? '#d9493e' : '#f6f1e6', 12), 4, 1.3 + k * 1.6, 4));
  parts.push(at(cyl(0.95, 0.95, 0.25, '#3c3a40', 12), 4, 9.2, 4), at(cyl(0.3, 0.75, 0.9, '#3c3a40', 12), 4, 11.0, 4));
  // dock
  parts.push(at(box(2.4, 0.25, 9, '#b98a55'), -2.5, 0.55, 3));
  for (let k = 0; k < 4; k++) parts.push(at(cyl(0.15, 0.15, 2.2, '#7b5a3a', 6), -3.7 + (k % 2) * 2.4, -0.2, -0.6 + Math.floor(k / 2) * 3.4));
  parts.push(at(box(1.2, 0.7, 0.9, '#c98d4a'), -2.6, 1.0, 5.6), at(cyl(0.35, 0.35, 0.8, '#7c5a3c', 8), -1.8, 1.05, 6.6));
  const m = merged(parts); g.add(m);
  const lampHouse = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.1, 12), new THREE.MeshBasicMaterial({ color: '#ffe7a8' }));
  lampHouse.position.set(4, 10, 4); g.add(lampHouse);
  const glow = glowSprite('#ffd27a', 6); glow.position.set(4, 10, 4); g.add(glow);
  // buoy ring marking the dock zone
  const ring = new THREE.Mesh(new THREE.TorusGeometry(9, 0.12, 6, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff3c4', transparent: true, opacity: 0.55 }));
  ring.position.set(-2.5, 0.25, -1); g.add(ring);
  g.position.set(x, 0, z);
  g.userData = { ring, glow, dock: new THREE.Vector3(x - 2.5, 0, z - 1) };
  return g;
}

// one small diorama per wonder type
export function buildWonder(d) {
  const g = new THREE.Group(), P = [];
  let glow = null;
  const stone = '#b0a898', moss = '#79a85a';
  switch (d.type) {
    case 'arch':
      P.push(at(box(1.6, 5, 1.8, stone), -2.6, 1.2, 0, 0, 0, 0.08), at(box(1.6, 5, 1.8, '#a59d8c'), 2.6, 1.2, 0, 0, 0, -0.08), at(box(7, 1.6, 2, stone), 0, 4.2, 0),
        at(ball(0.9, moss), -1.5, 5.1, 0.2), at(ball(0.7, moss), 1.2, 5.0, -0.3));
      break;
    case 'wreck':
      P.push(at(box(2.4, 1.2, 6.5, '#6e4b2f'), 0, 0, 0, 0.18, 0, 0.42), at(cyl(0.12, 0.12, 5, '#5a3e26'), 0.6, 2, 0.6, 0.5, 0, 0.2),
        at(box(2.6, 0.2, 0.2, '#5a3e26'), 0.9, 3.2, 1.2, 0.5, 0, 0.2), at(box(1.4, 1.2, 0.1, '#d9cdb2'), 1.1, 2.7, 1.0, 0.5, 0.3, 0.2));
      break;
    case 'bell':
      P.push(at(cyl(0.6, 0.6, 1.6, '#c9473c', 10), 0, 0.3, 0), at(tint(new THREE.ConeGeometry(0.6, 1, 10), '#f4efe2'), 0, 1.6, 0),
        at(tint(new THREE.LatheGeometry([[0, 0], [0.55, 0], [0.5, 0.2], [0.32, 0.7], [0.2, 0.9], [0, 0.95]].map(([a, b]) => new THREE.Vector2(a, b)), 12), '#d7a84a'), 0, 2.1, 0));
      glow = '#ffe08a';
      break;
    case 'stones':
      for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.283; P.push(at(box(0.9, 2.6 + (k % 3) * 0.5, 0.6, k % 2 ? '#c9c2b2' : stone), Math.cos(a) * 3.2, 1.1, Math.sin(a) * 3.2, 0, -a, (k % 2 - 0.5) * 0.15)); }
      P.push(at(box(2.4, 0.5, 1, '#c9c2b2'), 0, 0.4, 0));
      glow = '#b8e6ff';
      break;
    case 'hut':
      P.push(at(box(3, 2, 2.6, '#c99b62'), 0, 1, 0), at(tint(new THREE.ConeGeometry(2.6, 1.8, 4), '#9c5a3c'), 0, 2.9, 0, 0, Math.PI / 4),
        at(box(0.7, 1.2, 0.1, '#5a3e26'), 0, 0.6, 1.31), at(box(0.3, 1.2, 0.3, '#7b6a5a'), 1, 3.3, -0.6));
      glow = '#ffc469';
      break;
    case 'bones':
      for (let k = 0; k < 8; k++) P.push(at(tint(new THREE.TorusGeometry(1.6 - Math.abs(k - 3.5) * 0.16, 0.13, 5, 10, Math.PI), '#f3ead7'), (k - 3.5) * 0.85, 0, 0, 0, Math.PI / 2, 0));
      P.push(at(box(7, 0.3, 0.35, '#efe4cc'), 0, 0.1, 0), at(ball(1.2, '#efe4cc', 0), 4, 0.3, 0, 0, 0, 0, 1));
      break;
    case 'tower':
      P.push(at(cyl(1.4, 1.8, 6, '#b8ae9c', 8), 0, 3, 0), at(cyl(1.8, 1.8, 0.7, '#a39a88', 8), 0, 6.3, 0));
      for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283; P.push(at(box(0.6, 0.7, 0.6, '#a39a88'), Math.cos(a) * 1.6, 7, Math.sin(a) * 1.6)); }
      P.push(at(cyl(0.05, 0.05, 2, '#5a3e26'), 0, 7.6, 0), at(box(0.1, 0.5, 0.9, '#3f7fbf'), 0, 8.3, 0.45));
      break;
    case 'turtle':
      P.push(at(tint(new THREE.SphereGeometry(3.4, 12, 8, 0, 6.283, 0, 1.4), '#5d8f5a'), 0, -1.2, 0, 0, 0, 0, 1),
        at(ball(1, '#8fb37a', 1), 0, 0.2, -3.8), at(ball(0.5, '#3d6e3f', 0), 1.3, 1.6, 0.6), at(ball(0.6, '#3d6e3f', 0), -1.1, 1.8, -0.8),
        at(ball(0.7, '#6fae5a', 0), 0.2, 2.1, 0.3));
      break;
    case 'kelp':
      for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283; P.push(at(cyl(0.08, 0.16, 2.4, k % 2 ? '#3fae8a' : '#2f8f6f', 5), Math.cos(a) * 2.6, 0.6, Math.sin(a) * 2.6, 0.2 * Math.sin(k), 0, 0.2 * Math.cos(k))); }
      glow = '#7dffd2';
      break;
  }
  const m = merged(P); g.add(m);
  if (glow) { const s = glowSprite(glow, 5); s.position.y = d.type === 'hut' ? 2 : 2.4; g.add(s); g.userData.glow = s; }
  const y = d.type === 'bell' || d.type === 'kelp' || d.type === 'wreck' || d.type === 'turtle' || d.type === 'arch' ? 0 : Math.max(0, d.h);
  g.position.set(d.x, y, d.z); g.rotation.y = d.rot;
  return g;
}

export function buildCask() {
  const g = new THREE.Group();
  g.add(merged([cyl(0.55, 0.55, 1.2, '#a8743f', 10), at(cyl(0.58, 0.58, 0.12, '#55473a', 10), 0, 0.35, 0), at(cyl(0.58, 0.58, 0.12, '#55473a', 10), 0, -0.35, 0),
    at(cyl(0.12, 0.12, 0.3, '#e0644a', 6), 0, 0.7, 0)]));
  g.children[0].rotation.z = Math.PI / 2;
  const s = glowSprite('#ffcf6b', 3.2); s.position.y = 0.8; g.add(s);
  return g;
}

export function skyTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const x = c.getContext('2d', { willReadFrequently: true }), gr = x.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#8fb6d8'); gr.addColorStop(0.5, '#d9dfe0'); gr.addColorStop(1, '#efe5d3');
  x.fillStyle = gr; x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
