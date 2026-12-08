// Postcard Planet — the stylised low-poly globe: land mesh from a canvas land mask, ocean shader,
// clouds, landmark minis (merged), pins, community postcard billboards, flight, markers, picking.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LAND, WATER } from './data.js';

const D = Math.PI / 180;
export const ll2v = (lat, lon, r = 1, o = new THREE.Vector3()) => {
  const p = (90 - lat) * D, t = (lon + 180) * D;
  return o.set(-r * Math.sin(p) * Math.cos(t), r * Math.cos(p), r * Math.sin(p) * Math.sin(t));
};
export const v2ll = (v) => {
  const r = v.length(); let lon = Math.atan2(v.z, -v.x) / D - 180;
  if (lon < -180) lon += 360;
  return { lat: 90 - Math.acos(THREE.MathUtils.clamp(v.y / r, -1, 1)) / D, lon };
};
export const distKm = (a, b) => {
  const s = Math.sin((b.lat - a.lat) * D / 2) ** 2 + Math.cos(a.lat * D) * Math.cos(b.lat * D) * Math.sin((b.lon - a.lon) * D / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(s)));
};

// ---------- land mask ----------
const MW = 1024, MH = 512;
const mc = document.createElement('canvas'); mc.width = MW; mc.height = MH;
const mx = mc.getContext('2d', { willReadFrequently: true });
mx.fillStyle = '#000'; mx.fillRect(0, 0, MW, MH);
const poly = (pts, col) => {
  mx.fillStyle = col;
  for (const off of [-360, 0, 360]) {
    mx.beginPath();
    pts.forEach(([lo, la], i) => { const x = (lo + 180 + off) / 360 * MW, y = (90 - la) / 180 * MH; i ? mx.lineTo(x, y) : mx.moveTo(x, y); });
    mx.closePath(); mx.fill();
  }
};
LAND.forEach((p) => poly(p, '#fff')); WATER.forEach((p) => poly(p, '#000'));
const mb = document.createElement('canvas'); mb.width = MW; mb.height = MH;
const mbx = mb.getContext('2d', { willReadFrequently: true }); mbx.filter = 'blur(4px)'; mbx.drawImage(mc, 0, 0);
const MASK = mbx.getImageData(0, 0, MW, MH).data;
export const landAt = (lat, lon) => {
  const fx = ((lon + 180) / 360 * MW - 0.5 + MW) % MW, fy = THREE.MathUtils.clamp((90 - lat) / 180 * MH - 0.5, 0, MH - 1.001);
  const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = (x0 + 1) % MW, tx = fx - x0, ty = fy - y0;
  const g = (x, y) => MASK[(y * MW + x) * 4] / 255;
  return (g(x0, y0) * (1 - tx) + g(x1, y0) * tx) * (1 - ty) + (g(x0, y0 + 1) * (1 - tx) + g(x1, y0 + 1) * tx) * ty;
};
// blurred copy → shallow-water tint for the ocean shader
const sc = document.createElement('canvas'); sc.width = 512; sc.height = 256;
const sx = sc.getContext('2d'); sx.filter = 'blur(5px)'; sx.drawImage(mc, 0, 0, 512, 256);

// ---------- noise ----------
const hash = (x, y, z) => { let h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
const noise = (x, y, z) => {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash(ix + dx, iy + dy, iz + dz);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
};
const fbm = (p, f) => noise(p.x * f, p.y * f, p.z * f) * 0.6 + noise(p.x * f * 2.1, p.y * f * 2.1, p.z * f * 2.1) * 0.3 + noise(p.x * f * 4.3, p.y * f * 4.3, p.z * f * 4.3) * 0.1;

const RIDGES = [[30, 84, 8, 1], [34, 92, 10, .7], [36, 72, 5, .8], [-12, -76, 6, .8], [-22, -68, 6, .9], [-33, -70, 5, .9], [-44, -72, 5, .6], [4, -75, 5, .6], [40, -107, 8, .6],
  [50, -118, 7, .6], [61, -146, 6, .6], [46, 9, 3, .8], [42.5, 44, 3, .6], [32, -5, 4, .5], [35.4, 138.7, 1.6, .8], [-3, 37, 5, .45], [65, 14, 5, .4], [9, 39, 5, .5], [50, 87, 6, .5], [-6, 140, 5, .6], [44, 170.5, 4, .5]];
const DESERTS = [[15, 32, -17, 34], [14, 32, 34, 60], [-32, -19, 118, 146], [38, 46, 92, 114], [28, 37, -117, -104], [-28, -19, 14, 25], [25, 35, 55, 71], [-26, -16, -71, -68], [37, 45, 55, 66]];
export const desertAt = (lat, lon) => {
  let d = -99;
  for (const [a, b, c, e] of DESERTS) d = Math.max(d, Math.min(lat - a, b - lat, (lon - c) * Math.cos(lat * D), (e - lon) * Math.cos(lat * D)));
  if (d < -6) return false;
  const p = ll2v(lat, lon); return d + (noise(p.x * 9, p.y * 9, p.z * 9) - 0.5) * 9 + (noise(p.x * 23, p.y * 23, p.z * 23) - 0.5) * 3 > 1;
};
const ridgeAt = (lat, lon) => {
  let m = 0;
  for (const [a, b, r, s] of RIDGES) { const d = Math.hypot(lat - a, (lon - b) * Math.cos(lat * D)); if (d < r) m = Math.max(m, s * (1 - d / r) ** 1.4); }
  return m;
};
export const iceAt = (lat, lon) => lat > 73 || lat < -62 || (lat > 60 && lon > -75 && lon < -12);
const elev = (p, lat, lon, m) => {
  if (m < 0.15) return -0.014;
  const n = fbm(p, 5), r = ridgeAt(lat, lon), k = THREE.MathUtils.smoothstep(m, 0.15, 0.85);
  return -0.014 + k * (0.02 + n * 0.006 + r * 0.04 * (0.55 + 0.45 * fbm(p, 14)) + (iceAt(lat, lon) ? 0.008 : 0));
};
export const surfaceR = (lat, lon) => { const p = ll2v(lat, lon); return 1 + Math.max(0, elev(p, lat, lon, landAt(lat, lon))); };
const inDesert = (lat, lon) => DESERTS.some(([a, b, c, e]) => lat > a && lat < b && lon > c && lon < e);
export const biomeAt = (lat, lon) => (iceAt(lat, lon) ? 'snow' : inDesert(lat, lon) ? 'desert' : Math.abs(lat) < 23 ? 'tropic' : Math.abs(lat) > 48 ? 'cold' : 'temperate');

const C = (h) => new THREE.Color(h);
const COL = { sand: C('#f3dba0'), snow: C('#f4f7ff'), rock: C('#a7968a'), cap: C('#ffffff'), desert: C('#f0c37f'), desert2: C('#e7ad68'), tundra: C('#b8c482'), taiga: C('#4f9460'),
  tropic: C('#3fae5e'), grass: C('#7cc55b'), grass2: C('#a6d468'), dry: C('#c9c46b') };

function buildLand() {
  const src = new THREE.IcosahedronGeometry(1, 72);
  const pos = src.attributes.position, n = pos.count;
  const out = [], cols = [], tmp = new THREE.Vector3(), c = new THREE.Color();
  const vs = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], hs = [0, 0, 0], ms = [0, 0, 0];
  const cache = new Map();
  for (let i = 0; i < n; i += 3) {
    let any = false, all = true;
    for (let k = 0; k < 3; k++) {
      vs[k].fromBufferAttribute(pos, i + k).normalize();
      const key = vs[k].x.toFixed(4) + vs[k].y.toFixed(4) + vs[k].z.toFixed(4);
      let e = cache.get(key);
      if (!e) { const ll = v2ll(vs[k]); const m = landAt(ll.lat, ll.lon); e = [m, elev(vs[k], ll.lat, ll.lon, m)]; cache.set(key, e); }
      ms[k] = e[0]; hs[k] = e[1];
      if (e[0] >= 0.25) any = true;
    }
    if (!any) continue;
    tmp.copy(vs[0]).add(vs[1]).add(vs[2]).normalize();
    const { lat, lon } = v2ll(tmp), h = (hs[0] + hs[1] + hs[2]) / 3 - 0.006, j = fbm(tmp, 9);
    if (h < -0.0025) c.copy(COL.sand);
    else if (iceAt(lat, lon)) c.copy(COL.snow).lerp(C('#dfe9fb'), j);
    else if (h > 0.034) c.copy(COL.cap);
    else if (h > 0.022) c.copy(COL.rock).lerp(COL.cap, (h - 0.022) * 40 * j);
    else if (desertAt(lat, lon)) c.copy(COL.desert).lerp(COL.desert2, j);
    else if (Math.abs(lat) > 62) c.copy(COL.tundra).lerp(COL.taiga, j * 0.4);
    else if (Math.abs(lat) > 50) c.copy(COL.taiga).lerp(COL.grass, j * 0.5);
    else if (Math.abs(lat) < 13) c.copy(COL.tropic).lerp(COL.grass, j * 0.4);
    else c.copy(COL.grass).lerp(j > 0.55 ? COL.grass2 : COL.dry, Math.abs(j - 0.5) * 1.4);
    c.offsetHSL(0, 0, (hash(i, 1, 2) - 0.5) * 0.04);
    for (let k = 0; k < 3; k++) { tmp.copy(vs[k]).multiplyScalar(1 + hs[k]); out.push(tmp.x, tmp.y, tmp.z); cols.push(c.r, c.g, c.b); }
  }
  src.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
}

// landmark groups are built once and shared (globe mini + destination scene)
const LMC = new Map();
export const lmGroup = (lm) => { if (!LMC.has(lm.id)) LMC.set(lm.id, lm.build(THREE)); return LMC.get(lm.id); };

// bake any object tree into one vertex-coloured geometry (for 1-draw-call minis)
export function bake(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), geos = [], m4 = new THREE.Matrix4(), col = new THREE.Color(), ic = new THREE.Color();
  root.traverse((o) => {
    if (!o.isMesh || !o.visible || !o.geometry?.attributes?.position) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
    const cnt = g.attributes.position.count, groups = g.groups.length ? g.groups : [{ start: 0, count: cnt, materialIndex: 0 }];
    const reps = o.isInstancedMesh ? o.count : 1;
    for (let r = 0; r < reps; r++) {
      m4.multiplyMatrices(inv, o.matrixWorld);
      if (o.isInstancedMesh) { const im = new THREE.Matrix4(); o.getMatrixAt(r, im); m4.multiply(im); }
      const ng = new THREE.BufferGeometry();
      ng.setAttribute('position', g.attributes.position.clone().applyMatrix4(m4));
      const cc = new Float32Array(cnt * 3), vc = g.attributes.color;
      if (o.isInstancedMesh && o.instanceColor) o.getColorAt(r, ic); else ic.setRGB(1, 1, 1);
      for (const gr of groups) {
        const mt = mats[gr.materialIndex ?? 0] || mats[0] || {};
        if (mt.color) col.copy(mt.color); else col.setRGB(1, 1, 1); col.multiply(ic);
        for (let v = gr.start; v < Math.min(cnt, gr.start + gr.count); v++) {
          let r2 = col.r, g2 = col.g, b2 = col.b;
          if (vc && mt.vertexColors) { r2 *= vc.getX(v); g2 *= vc.getY(v); b2 *= vc.getZ(v); }
          cc[v * 3] = r2; cc[v * 3 + 1] = g2; cc[v * 3 + 2] = b2;
        }
      }
      ng.setAttribute('color', new THREE.BufferAttribute(cc, 3));
      ng.computeVertexNormals();
      geos.push(ng);
    }
    if (g !== o.geometry) g.dispose();
  });
  return geos.length ? mergeGeometries(geos) : null;
}

function gradientTex(stops) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256);
  stops.forEach(([o, col]) => gr.addColorStop(o, col)); x.fillStyle = gr; x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export { gradientTex };

const SUN = new THREE.Vector3(-0.45, 0.55, 0.7).normalize();

export function createGlobe() {
  const scene = new THREE.Scene();
  scene.background = gradientTex([[0, '#18225c'], [0.55, '#4a4aa3'], [1, '#f2a3b3']]);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 60);
  scene.add(camera);
  const sun = new THREE.DirectionalLight('#fff4e0', 2.6); sun.position.copy(SUN).multiplyScalar(5); camera.add(sun); camera.add(sun.target);
  scene.add(new THREE.HemisphereLight('#cfe6ff', '#6a5a8a', 1.3));
  const world = new THREE.Group(); scene.add(world);
  world.add(buildLand());
  const ocean = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({
    uniforms: { sh: { value: new THREE.CanvasTexture(sc) }, t: { value: 0 }, sun: { value: SUN } },
    vertexShader: 'varying vec3 vN,vP,vW;varying vec2 vU;void main(){vU=uv;vW=position;vN=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);vP=-m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader: `uniform sampler2D sh;uniform float t;uniform vec3 sun;varying vec3 vN,vP,vW;varying vec2 vU;
void main(){float s=texture2D(sh,vU).r;vec3 c=mix(vec3(.10,.33,.70),vec3(.16,.55,.86),smoothstep(.0,.2,s));c=mix(c,vec3(.3,.74,.84),smoothstep(.3,.6,s)*.8);
float w=sin(vW.x*60.+t*1.4)*sin(vW.z*55.-t*1.2)+sin(vW.y*70.+t)*.5;vec3 n=normalize(vN+.035*vec3(w,-w,w));vec3 V=normalize(vP);
float d=max(dot(n,sun),0.);float sp=pow(max(dot(reflect(-sun,n),V),0.),60.)*.55;float fr=pow(1.-max(dot(vN,V),0.),3.);
float foam=smoothstep(.40,.5,s)*(.7+.3*sin(t*1.5+vW.x*30.));
c=c*(.5+.62*d)+sp+fr*vec3(.55,.75,1.)*.45+foam*.22;gl_FragColor=vec4(c,1.);}`,
  }));
  world.add(ocean);
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(1.13, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vN,vP;void main(){vN=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);vP=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
    fragmentShader: 'varying vec3 vN,vP;void main(){float i=pow(clamp(.78+dot(vN,vP)*1.0,0.,1.),2.2);gl_FragColor=vec4(vec3(.55,.8,1.)*i,i*.9);}',
  }));
  scene.add(atmo);
  // stars
  const sg = new THREE.BufferGeometry(), sp = [];
  for (let i = 0; i < 500; i++) { const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize().multiplyScalar(30); sp.push(v.x, v.y, v.z); }
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff6e8', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.7 })));
  // clouds
  const clouds = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 1, emissive: '#5a6a9a', emissiveIntensity: 0.25 }), 150);
  const cg = new THREE.Group(); cg.add(clouds); world.add(cg);
  { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); let k = 0;
    for (let c = 0; c < 34 && k < 150; c++) {
      const lat = (Math.random() * 2 - 1) * 62, lon = Math.random() * 360 - 180, base = ll2v(lat, lon, 1.1);
      q.setFromUnitVectors(up, base.clone().normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(up, Math.random() * 6.28));
      const puffs = 3 + (Math.random() * 3 | 0);
      for (let j = 0; j < puffs && k < 150; j++, k++) {
        const off = new THREE.Vector3((j - (puffs - 1) / 2) * 0.03, 0, (Math.random() - 0.5) * 0.025).applyQuaternion(q);
        const r = 0.022 + 0.016 * (1 - Math.abs(j - (puffs - 1) / 2) / puffs) + Math.random() * 0.006;
        p.copy(base).add(off).normalize().multiplyScalar(1.1); s.set(r * 1.25, r * 0.6, r * 1.1);
        clouds.setMatrixAt(k, m.compose(p, q, s));
      }
    }
    clouds.count = k; }

  // pins + minis
  const pinGeo = new THREE.LatheGeometry([[0, 0], [0.003, 0.01], [0.01, 0.02], [0.013, 0.029], [0.011, 0.036], [0.007, 0.04], [0, 0.042]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
  const miniMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, flatShading: true });
  let pins = null, ring = null;
  const items = []; // {id, kind:'lm'|'place', data, pos(vec3 world), n(normal), mini}
  const placeGroup = new THREE.Group(); world.add(placeGroup);
  const markers = new THREE.Group(); world.add(markers);
  let pinsVisible = true, selected = null, visited = new Set();
  const up = new THREE.Vector3(0, 1, 0), tq = new THREE.Quaternion(), tm = new THREE.Matrix4(), tv = new THREE.Vector3(), ts = new THREE.Vector3();

  function setLandmarks(list) {
    items.filter((i) => i.kind === 'lm').forEach((i) => i.mini && world.remove(i.mini));
    for (let i = items.length - 1; i >= 0; i--) if (items[i].kind === 'lm') items.splice(i, 1);
    if (pins) { world.remove(pins, ring); pins.dispose(); ring.dispose(); }
    pins = new THREE.InstancedMesh(pinGeo, new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.05 }), list.length);
    ring = new THREE.InstancedMesh(new THREE.TorusGeometry(0.016, 0.004, 6, 18), new THREE.MeshStandardMaterial({ color: '#ffd34d', roughness: 0.3, metalness: 0.4, emissive: '#7a5a00' }), list.length);
    list.forEach((lm, idx) => {
      const r = surfaceR(lm.lat, lm.lon), n = ll2v(lm.lat, lm.lon), pos = n.clone().multiplyScalar(r);
      items.push({ id: lm.id, kind: 'lm', data: lm, n, base: pos, pos: pos.clone().addScaledVector(n, 0.1), idx, mini: null, f: 1, show: false, front: false });
      pins.setColorAt(idx, new THREE.Color(lm.color || '#ff7a59'));
    });
    world.add(pins, ring);
    updatePins(0);
  }
  // Minis are built lazily: only for pins that are on screen and win the declutter pass. A landmark's model
  // module is fetched on demand through the loader (set by the game), then baked — at most one per frame.
  const bakeQ = [];
  let loader = null, wantMinis = false, vw = 1280, vh = 720;
  function addMini(it, geo) {
    if (!geo) { it.failed = true; return; }
    geo.computeBoundingBox(); const bb = geo.boundingBox, h = Math.max(bb.max.y - bb.min.y, 1), w = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z);
    const s = Math.min(0.085 / h, 0.09 / w);
    const m = new THREE.Mesh(geo, miniMat);
    m.position.copy(it.base); m.quaternion.setFromUnitVectors(up, it.n); m.scale.setScalar(0.0001); m.userData.s = s;
    it.mini = m; world.add(m);
  }
  function requestMini(it) {
    if (it.mini || it.loading || it.failed) return;
    it.loading = true;
    if (typeof it.data.build === 'function') { bakeQ.push(it); return; }
    if (!loader) { it.failed = true; return; }
    loader(it.data).then(() => bakeQ.push(it), () => { it.failed = true; it.loading = false; });
  }
  function queueMinis() { wantMinis = true; }

  const frameTex = new Map();
  function setPlaces(list, onTex) {
    for (let i = items.length - 1; i >= 0; i--) if (items[i].kind === 'place') items.splice(i, 1);
    placeGroup.clear();
    list.forEach((pl) => {
      const n = ll2v(pl.lat, pl.lon), base = n.clone().multiplyScalar(surfaceR(pl.lat, pl.lon));
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: pl.tex || null, color: pl.tex ? '#fff' : '#fff7e6', depthWrite: false }));
      sp.center.set(0.5, 0); sp.scale.set(0.075, 0.087, 1); sp.position.copy(base).addScaledVector(n, 0.012);
      placeGroup.add(sp);
      items.push({ id: pl.id, kind: 'place', data: pl, n, base, pos: base.clone().addScaledVector(n, 0.04), sprite: sp });
    });
  }

  // Declutter: minis keep a capped on-screen size (they shrink as you zoom in), and where pins crowd together
  // only one mini per spot is shown — the others keep a small pin you can still click. Selected first, then
  // the minis already showing (hysteresis, no flicker), then registry order.
  const cdir = new THREE.Vector3(), xq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  let shown = [];
  function declutter() {
    const lms = items.filter((i) => i.kind === 'lm');
    const k = vh / 2 / Math.tan(camera.fov * D / 2), maxPx = THREE.MathUtils.clamp(vh * 0.08, 38, 64);
    const horizon = Math.max(0.1, 1.02 / Math.max(cam.dist, 1.05)); // beyond the visible cap when zoomed in
    const rank = (i) => (i.id === selected ? -2e3 : i.show ? -1e3 : 0) + i.idx;
    lms.sort((a, b) => rank(a) - rank(b));
    shown = [];
    for (const it of lms) {
      const facing = it.n.dot(cdir);
      const depth = camera.position.distanceTo(it.base), px = 0.09 * k / Math.max(depth, 0.05);
      it.f = Math.min(1, maxPx / px);
      tv.copy(it.base).project(camera); it.sx = (tv.x + 1) / 2 * vw; it.sy = (1 - tv.y) / 2 * vh;
      it.front = pinsVisible && facing > horizon;
      it.show = false;
      if (!it.front || it.failed) continue;
      const sep = px * it.f * 0.78;
      if (it.id !== selected && shown.some((o) => (o.sx - it.sx) ** 2 + (o.sy - it.sy) ** 2 < sep * sep)) continue;
      it.show = true; shown.push(it);
      if (wantMinis) requestMini(it);
    }
  }
  function updatePins(t) {
    if (!pins) return;
    cdir.copy(camera.position).normalize();
    declutter();
    items.forEach((it) => {
      if (it.kind !== 'lm') return;
      const sel = selected === it.id, b = Math.sin(t * 2.2 + it.idx) * 0.006 * it.f, high = it.show && it.mini;
      const s = it.front || (pinsVisible && it.n.dot(cdir) > -0.05) ? it.f * (sel ? 1.45 : high ? 1 : 0.8) : 0;
      tv.copy(it.base).addScaledVector(it.n, high ? (0.092 + b + (sel ? 0.012 : 0)) * it.f : 0.012 * it.f + b * 0.3);
      it.pos.copy(tv).addScaledVector(it.n, 0.03 * s);
      tq.setFromUnitVectors(up, it.n);
      pins.setMatrixAt(it.idx, tm.compose(tv, tq, ts.setScalar(s)));
      const vs = visited.has(it.id) && s ? 1.6 * it.f : 0;
      tv.copy(it.base).addScaledVector(it.n, 0.003);
      ring.setMatrixAt(it.idx, tm.compose(tv, tq.multiply(xq), ts.setScalar(vs)));
      if (it.mini) {
        const k = it.show ? it.mini.userData.s * it.f * (sel ? 1.4 : 1) : 0, cur = it.mini.scale.x;
        it.mini.scale.setScalar(Math.max(0.0001, cur + (k - cur) * 0.18)); it.mini.visible = pinsVisible && it.mini.scale.x > it.mini.userData.s * 0.02;
      }
    });
    pins.instanceMatrix.needsUpdate = true; ring.instanceMatrix.needsUpdate = true;
    if (pins.instanceColor) pins.instanceColor.needsUpdate = true;
    placeGroup.visible = pinsVisible;
  }

  // ---------- camera ----------
  const cam = { lat: 25, lon: 10, dist: 3.4, vlat: 0, vlon: 0, tw: null };
  const lerpAng = (a, b, t) => { let d = ((b - a + 540) % 360) - 180; return a + d * t; };
  function placeCam() {
    cam.lat = THREE.MathUtils.clamp(cam.lat, -72, 76);
    ll2v(cam.lat, cam.lon, cam.dist, camera.position); camera.lookAt(0, 0, 0);
  }
  function focus(lat, lon, dist = cam.dist, dur = 1.2) { cam.tw = { a: { lat: cam.lat, lon: cam.lon, dist: cam.dist }, b: { lat, lon, dist }, t: 0, dur }; }

  // ---------- flight ----------
  const plane = new THREE.Group();
  { const M = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, flatShading: true });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.9, 4, 10), M('#fffaf0')); body.rotation.x = Math.PI / 2;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.32), M('#ff6f61')); wing.position.set(0, 0, 0.05);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.2), M('#ff6f61')); tail.position.set(0, 0.05, -0.55);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.35, 0.25), M('#3f7de0')); fin.position.set(0, 0.2, -0.55);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.18, 8), M('#3f7de0')); nose.rotation.x = Math.PI / 2; nose.position.z = 0.7;
    const win = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 6), M('#8fd3ff')); win.position.set(0, 0.12, 0.35); win.scale.set(1, 0.7, 1.4);
    plane.add(body, wing, tail, fin, nose, win); plane.scale.setScalar(0.065); plane.visible = false; world.add(plane); }
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.004, 6, 4), new THREE.MeshBasicMaterial({ color: '#fffbe9' }), 60);
  dots.count = 0; world.add(dots);
  let flight = null;
  const slerpV = (a, b, t, o) => { const w = a.angleTo(b); if (w < 1e-4) return o.copy(a); const s = Math.sin(w); return o.copy(a).multiplyScalar(Math.sin((1 - t) * w) / s).addScaledVector(b, Math.sin(t * w) / s); };
  function fly(from, to, done, dur = 3.4) {
    const a = ll2v(from.lat, from.lon), b = ll2v(to.lat, to.lon), ang = a.angleTo(b);
    flight = { a, b, t: 0, dur: dur * (0.6 + 0.4 * Math.min(1, ang / 1.5)), h: 0.05 + 0.18 * Math.min(1, ang / 1.6), done, ang };
    plane.visible = true; dots.count = 0; cam.tw = null;
  }
  const fp = new THREE.Vector3(), fn = new THREE.Vector3();
  function stepFlight(dt) {
    const f = flight; f.t = Math.min(1, f.t + dt / f.dur);
    const e = f.t < 0.5 ? 2 * f.t * f.t : 1 - (-2 * f.t + 2) ** 2 / 2;
    const alt = 1.02 + f.h * Math.sin(Math.PI * e);
    slerpV(f.a, f.b, e, fp).normalize(); const ll = v2ll(fp);
    slerpV(f.a, f.b, Math.min(1, e + 0.01), fn).normalize().multiplyScalar(1.02 + f.h * Math.sin(Math.PI * Math.min(1, e + 0.01)));
    plane.position.copy(fp).multiplyScalar(alt); plane.up.copy(fp); plane.lookAt(fn.lengthSq() ? fn : fp);
    const nd = Math.min(60, Math.floor(e * 60));
    while (dots.count < nd) { const k = dots.count; slerpV(f.a, f.b, k / 60, tv).normalize(); tv.multiplyScalar(1.02 + f.h * Math.sin(Math.PI * k / 60)); dots.setMatrixAt(k, tm.makeTranslation(tv.x, tv.y, tv.z)); dots.count++; dots.instanceMatrix.needsUpdate = true; }
    cam.lat = lerpAng(cam.lat, ll.lat, Math.min(1, dt * 3)); cam.lon = lerpAng(cam.lon, ll.lon, Math.min(1, dt * 3));
    cam.dist += ((f.t < 0.75 ? 2.3 + f.h * 3 : 1.6) - cam.dist) * Math.min(1, dt * 1.6);
    if (f.t >= 1) { flight = null; plane.visible = false; setTimeout(() => { dots.count = 0; }, 600); f.done && f.done(); }
  }

  // ---------- markers (mystery guess / answer / contribution pin) ----------
  const flagGeo = (() => { const g = [new THREE.CylinderGeometry(0.0025, 0.0025, 0.09, 6).translate(0, 0.045, 0), new THREE.BoxGeometry(0.004, 0.03, 0.045).translate(0, 0.075, 0.022)]; return mergeGeometries(g); })();
  const mk = {};
  function marker(kind, ll, color) {
    if (mk[kind]) { markers.remove(mk[kind]); mk[kind] = null; }
    if (!ll) return;
    const n = ll2v(ll.lat, ll.lon), m = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ color, roughness: 0.4, emissive: color, emissiveIntensity: 0.25 }));
    m.position.copy(n).multiplyScalar(surfaceR(ll.lat, ll.lon)); m.quaternion.setFromUnitVectors(up, n); m.userData.pop = 0;
    markers.add(m); mk[kind] = m;
  }
  let arcLine = null;
  function arc(a, b) {
    if (arcLine) { markers.remove(arcLine); arcLine.geometry.dispose(); arcLine = null; }
    if (!a) return;
    const va = ll2v(a.lat, a.lon), vb = ll2v(b.lat, b.lon), pts = [], h = 0.03 + 0.15 * Math.min(1, va.angleTo(vb) / 1.6);
    for (let i = 0; i <= 64; i++) pts.push(slerpV(va, vb, i / 64, new THREE.Vector3()).normalize().multiplyScalar(1.03 + h * Math.sin(Math.PI * i / 64)));
    arcLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: '#ffffff', dashSize: 0.02, gapSize: 0.014 }));
    arcLine.computeLineDistances(); markers.add(arcLine);
  }

  // ---------- picking ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), sphere = new THREE.Sphere(new THREE.Vector3(), 1.0);
  function pickSurface(x, y, w, h) {
    ndc.set(x / w * 2 - 1, -(y / h) * 2 + 1); ray.setFromCamera(ndc, camera);
    const p = ray.ray.intersectSphere(sphere, new THREE.Vector3()); return p ? v2ll(p) : null;
  }
  function pick(x, y, w, h, rad = 30) {
    let best = null, bd = rad * rad; const cdir = camera.position.clone().normalize();
    for (const it of items) {
      if (!pinsVisible || it.n.dot(cdir) < Math.max(0.15, 1.02 / cam.dist)) continue;
      tv.copy(it.pos).project(camera); const sx = (tv.x + 1) / 2 * w, sy = (1 - tv.y) / 2 * h;
      const d = (sx - x) ** 2 + (sy - y) ** 2; if (d < bd) { bd = d; best = it; }
    }
    return best;
  }
  function screenOf(id, w, h) {
    const it = items.find((i) => i.id === id); if (!it) return null;
    tv.copy(it.pos).project(camera); return { x: (tv.x + 1) / 2 * w, y: (1 - tv.y) / 2 * h, front: it.n.dot(camera.position.clone().normalize()) > 0.15 };
  }

  let time = 0;
  function update(dt, idle) {
    time += dt;
    ocean.material.uniforms.t.value = time;
    cg.rotation.y += dt * 0.012;
    if (bakeQ.length) { const it = bakeQ.shift(); try { const g = lmGroup(it.data), pl = g.getObjectByName('plinth'); if (pl) pl.visible = false; const geo = bake(g); if (pl) pl.visible = true; addMini(it, geo); } catch (e) { it.failed = true; /* bad landmark: pin only */ } it.loading = false; }
    if (flight) stepFlight(dt);
    else if (cam.tw) {
      const w = cam.tw; w.t = Math.min(1, w.t + dt / w.dur); const e = 1 - (1 - w.t) ** 3;
      cam.lat = w.a.lat + (w.b.lat - w.a.lat) * e; cam.lon = lerpAng(w.a.lon, w.b.lon, e); cam.dist = w.a.dist + (w.b.dist - w.a.dist) * e;
      if (w.t >= 1) cam.tw = null;
    } else {
      cam.lon += cam.vlon * dt; cam.lat += cam.vlat * dt; const k = Math.exp(-dt * 4); cam.vlon *= k; cam.vlat *= k;
      if (idle) cam.lon += dt * 4;
    }
    placeCam(); updatePins(time);
    Object.values(mk).forEach((m) => { if (m) { m.userData.pop = Math.min(1, m.userData.pop + dt * 3); const p = m.userData.pop, s = 1 + Math.sin(p * Math.PI) * 0.6; m.scale.set(1 / s ** 0.5, s * p, 1 / s ** 0.5); } });
  }
  return { scene, camera, cam, update, setLandmarks, queueMinis, setPlaces, pick, pickSurface, screenOf, focus, fly, marker, arc, frameTex,
    setLoader(f) { loader = f; }, setViewport(w, h) { vw = w; vh = h; },
    // on-screen landmarks that currently show their mini (for name labels): [{ id, x, y, f }]
    shownPins() { return shown.filter((i) => i.mini).map((i) => ({ id: i.id, x: i.sx, y: i.sy, f: i.f })); },
    get minis() { return items.filter((i) => i.mini).length; },
    get flying() { return !!flight; }, setPinsVisible(v) { pinsVisible = v; }, select(id) { selected = id; }, setVisited(s) { visited = s; } };
}
