// Shared low-poly modelling kit for Postcard Planet landmarks.
// Geometry is collected per material bucket with per-face vertex colours, then merged:
// most landmarks end up as 1–3 draw calls. Buckets: m = matte (flat shaded), s = smooth,
// d = double-sided matte, g = glowing (emissive = vertex colour), w = shiny water/glass.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';

export const P = {
  white: '#fbf6ec', cream: '#f4e4c4', stone: '#dcc39b', sand: '#efcf8f', tan: '#d9a86c',
  terra: '#dc7a4e', red: '#e4503f', orange: '#ef7f3a', gold: '#f6bd3c', yellow: '#f5cf55',
  grass: '#9fd468', green: '#6cbf5e', dgreen: '#3f9a5a', teal: '#7fd0b8', sky: '#8fd0f0',
  blue: '#3b7fe0', navy: '#3d4f86', water: '#4fb6dd', rock: '#9a94a8', drock: '#6f6a80',
  dark: '#4a3f58', wood: '#a8714a', dirt: '#c99568', pink: '#f6a3bd', slate: '#5e6d93',
};

const MATS = new Map();
function mat(T, b) {
  if (MATS.has(b)) return MATS.get(b);
  const m = new T.MeshStandardMaterial({
    vertexColors: true, roughness: b === 'w' ? 0.25 : 0.82, metalness: 0,
    flatShading: b !== 's', side: b === 'd' ? T.DoubleSide : T.FrontSide,
  });
  if (b === 'g') m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * 0.45;');
  };
  MATS.set(b, m);
  return m;
}

// deterministic pseudo-random + smooth-ish 3D noise
export function rng(seed = 1) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const noise = (x, y, z) =>
  Math.sin(x * 1.9 + Math.cos(z * 1.3)) * 0.5 + Math.sin(z * 2.3 + y * 0.7 + Math.sin(x * 0.9)) * 0.35 +
  Math.sin((x + z) * 4.1 + y * 2.0) * 0.15;

export function kit(T) {
  const B = {}; // bucket -> geometries
  const o = new T.Object3D(), c = new T.Color();
  const va = new T.Vector3(), vb = new T.Vector3(), vc = new T.Vector3(), n = new T.Vector3();
  let grp = '';

  // add a geometry: p = position, r = euler rotation, s = scale (number or [x,y,z])
  function add(g, col, p = [0, 0, 0], r = [0, 0, 0], s = 1, b = 'm') {
    if (g.index) g = g.toNonIndexed();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    o.position.set(...(p || [0, 0, 0])); o.rotation.set(...(r || [0, 0, 0]));
    if (!s) o.scale.setScalar(1); else if (typeof s === 'number') o.scale.setScalar(s); else o.scale.set(...s);
    o.updateMatrix(); g.applyMatrix4(o.matrix);
    const pos = g.attributes.position, cnt = pos.count, a = new Float32Array(cnt * 3);
    if (typeof col !== 'function') c.set(col);
    for (let i = 0; i < cnt; i += 3) {
      if (typeof col === 'function') {
        va.fromBufferAttribute(pos, i); vb.fromBufferAttribute(pos, i + 1); vc.fromBufferAttribute(pos, i + 2);
        n.subVectors(vc, vb).cross(vb.clone().sub(va)).normalize().negate();
        c.set(col((va.x + vb.x + vc.x) / 3, (va.y + vb.y + vc.y) / 3, (va.z + vb.z + vc.z) / 3, n));
      }
      for (let j = 0; j < 9; j += 3) { a[i * 3 + j] = c.r; a[i * 3 + j + 1] = c.g; a[i * 3 + j + 2] = c.b; }
    }
    g.setAttribute('color', new T.BufferAttribute(a, 3));
    (B[grp + b] ||= []).push(g);
    return g;
  }
  const K = {
    T, add,
    // bev > 0 gives a chamfered box (44 tris) — the soft-edged look shared by all landmarks
    box(w, h, d, col, p, r, bev = 0, b) {
      if (!bev) return add(new T.BoxGeometry(w, h, d), col, p, r, 1, b);
      const c = Math.min(bev, w / 2.01, h / 2.01, d / 2.01), x = w / 2, y = h / 2, z = d / 2, v = [];
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) v.push(
        new T.Vector3(sx * x, sy * (y - c), sz * (z - c)), new T.Vector3(sx * (x - c), sy * y, sz * (z - c)),
        new T.Vector3(sx * (x - c), sy * (y - c), sz * z));
      return add(new ConvexGeometry(v), col, p, r, 1, b);
    },
    cyl: (rt, rb, h, seg, col, p, r, s, b) => add(new T.CylinderGeometry(rt, rb, h, seg, 1), col, p, r, s, b),
    sph: (rad, ws, hs, col, p, s, b, r) => add(new T.SphereGeometry(rad, ws, hs), col, p, r, s, b),
    lathe: (pts, seg, col, p, s, b, r) =>
      add(new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg), col, p, r, s, b),
    ext: (shape, depth, col, p, r, s, b) =>
      add(new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 }), col, p, r, s, b),
    // square-section beam between two points
    beam(a, z, t, col, b) {
      const d = new T.Vector3(z[0] - a[0], z[1] - a[1], z[2] - a[2]), L = d.length();
      const g = new T.BoxGeometry(t, L, t);
      const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
      g.applyQuaternion(q);
      return add(g, col, [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2, (a[2] + z[2]) / 2], [0, 0, 0], 1, b);
    },
    ico: (rad, col, p, s, det = 0, b) => add(new T.IcosahedronGeometry(rad, det), col, p, [0, 0, 0], s, b),
    // transform everything added since mark(): K.since(m, g => g.rotateZ(0.1))
    mark: () => Object.fromEntries(Object.entries(B).map(([k, v]) => [k, v.length])),
    since(m, f) { for (const [k, v] of Object.entries(B)) v.slice(m[k] || 0).forEach(f); },
    // shared props so every diorama feels like the same world
    tree(x, z, s = 1, col = P.green, y = 0) {
      K.cyl(0.08 * s, 0.12 * s, 0.7 * s, 5, P.wood, [x, y + 0.35 * s, z]);
      K.ico(0.5 * s, col, [x, y + 0.95 * s, z], [1, 0.9, 1]);
      K.ico(0.32 * s, col, [x + 0.22 * s, y + 1.25 * s, z + 0.1 * s]);
    },
    pine(x, z, s = 1, col = P.dgreen, y = 0) {
      K.cyl(0.07 * s, 0.1 * s, 0.5 * s, 5, P.wood, [x, y + 0.25 * s, z]);
      K.cyl(0, 0.45 * s, 0.9 * s, 6, col, [x, y + 0.85 * s, z]);
      K.cyl(0, 0.33 * s, 0.7 * s, 6, col, [x, y + 1.35 * s, z]);
    },
    cloud(x, y, z, s = 1) {
      K.ico(0.7 * s, '#ffffff', [x, y, z], [1.3, 0.75, 1]);
      K.ico(0.5 * s, '#ffffff', [x + 0.8 * s, y - 0.1 * s, z], [1.3, 0.75, 1]);
      K.ico(0.45 * s, '#ffffff', [x - 0.8 * s, y - 0.12 * s, z + 0.1 * s], [1.3, 0.75, 1]);
    },
    // radial terrain disc of radius r with height h(x,z); col(x,y,z,normal)
    terrain(r, rings, seg, h, col, y0 = 0) {
      const g = new T.LatheGeometry(Array.from({ length: rings + 1 }, (_, i) => new T.Vector2(r * (1 - i / rings) + 1e-4, 0)), seg);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setY(i, y0 + h(pos.getX(i), pos.getZ(i)));
      g.computeVertexNormals();
      return add(g, col);
    },
    // rocky hill / mountain: lathe profile [[r,y]...] displaced by noise; col(x,y,z,normal)
    hill(pts, seg, rough, col, p = [0, 0, 0], s = 1, seed = 0) {
      const g = new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), rr = Math.hypot(x, z);
        if (rr < 1e-3) continue;
        const k = 1 + rough * noise(x * 0.8 + seed, y * 0.6, z * 0.8 - seed);
        pos.setXYZ(i, x * k, y + rough * 0.4 * noise(z + seed, x, y), z * k);
      }
      g.computeVertexNormals();
      return add(g, col, p, [0, 0, 0], s);
    },
    // rounded ground patch under the landmark (separate mesh named "plinth": the game may hide it)
    plinth(r = 6.2, top = P.grass, side = P.dirt, sx = 1, sz = 1, seg = 28) {
      grp = 'plinth:';
      add(new T.CylinderGeometry(r, r, 0.22, seg), top, [0, -0.11, 0], [0, 0, 0], [sx, 1, sz]);
      add(new T.CylinderGeometry(r, r - 0.35, 0.55, seg), side, [0, -0.495, 0], [0, 0, 0], [sx, 1, sz]);
      grp = '';
    },
    // flat ground pad (plaza, courtyard) — lives with the plinth, so globe minis stay uncluttered
    pad(r, col, h = 0.06) {
      grp = 'plinth:'; add(new T.CylinderGeometry(r, r, h, 28), col, [0, h / 2, 0]); grp = '';
    },
    build(name) {
      const root = new T.Group(); root.name = name;
      const plinth = new T.Group(); plinth.name = 'plinth';
      let tris = 0;
      for (const [key, list] of Object.entries(B)) {
        const isP = key.startsWith('plinth:'), b = isP ? key.slice(7) : key;
        const g = mergeGeometries(list, false);
        list.forEach((x) => x.dispose());
        tris += g.attributes.position.count / 3;
        const m = new T.Mesh(g, mat(T, b));
        m.castShadow = !isP; m.receiveShadow = true;
        (isP ? plinth : root).add(m);
      }
      if (plinth.children.length) root.add(plinth);
      root.userData.tris = tris;
      const bb = new T.Box3().setFromObject(root);
      root.userData.size = bb.getSize(new T.Vector3()); // game can normalise scale with this
      return root;
    },
  };
  return K;
}
