import { kit, P } from './kit.js';

// Grand Canyon: a winding gorge cut through stepped red, orange and cream rock layers, the Colorado River below,
// juniper on the rim and a lookout point
export default function build(T) {
  const K = kit(T), R = 6.1, LAYERS = ['#a94a34', '#c9643f', '#e0915a', '#ecc08a', '#c97a52'], TH = 0.8, W0 = 0.45, STEP = 0.5;
  K.plinth(6.2, '#4f9aa0', '#9a5a3c');
  const c = (z) => 0.9 * Math.sin(z * 0.55 + 0.4);
  const rr = (a) => R * (0.92 + 0.04 * Math.sin(a * 3) + 0.02 * Math.sin(a * 8));
  for (const side of [-1, 1]) {
    for (let k = 0; k < LAYERS.length; k++) {
      const off = W0 + k * STEP, sh = new T.Shape(), pts = [];
      for (let z = -5.2; z <= 5.21; z += 0.65) pts.push([c(z) + side * off, z]);
      // outside arc from front back to back side
      const a1 = Math.atan2(pts[pts.length - 1][0], pts[pts.length - 1][1]), a2 = Math.atan2(pts[0][0], pts[0][1]);
      let s1 = a1, s2 = a2; if (side > 0 && s2 < s1) s2 += Math.PI * 2; if (side < 0 && s2 > s1) s2 -= Math.PI * 2;
      for (let i = 1; i < 12; i++) { const a = s1 + (s2 - s1) * (i / 12); pts.push([rr(a) * Math.sin(a), rr(a) * Math.cos(a)]); }
      pts.forEach(([x, z], i) => sh[i ? 'lineTo' : 'moveTo'](x, -z)); sh.closePath();
      K.ext(sh, TH, (x, y, z, n) => (n.y > 0.5 ? (k === LAYERS.length - 1 ? '#c9a86a' : LAYERS[k + 1]) : LAYERS[k]), [0, k * TH, 0], [-Math.PI / 2, 0, 0]);
    }
  }
  const TOP = LAYERS.length * TH;
  // a butte standing in a wide bend, river sparkle
  for (let k = 0; k < 3; k++) K.cyl(0.55 - k * 0.15, 0.6 - k * 0.15, TH, 7, LAYERS[k + 1], [c(-4.6) + 0.1, k * TH + TH / 2, -4.6 + 0.4]);
  K.box(0.6, 0.05, 11, '#5fc0c8', [0, 0.02, 0], 0, 0, 'w');
  for (let z = -5; z <= 5; z += 0.5) K.box(0.5, 0.06, 0.55, '#5fc0c8', [c(z), 0.03, z], [0, Math.atan(0.9 * 0.55 * Math.cos(z * 0.55 + 0.4)), 0], 0, 'w');
  // junipers on the rim
  for (const [x, z] of [[-4.6, 1.2], [-4.0, -2.6], [-3.6, 3.2], [4.2, 2.4], [4.4, -1.4], [3.4, -3.6], [-2.6, -4.4]]) {
    K.cyl(0.05, 0.07, 0.4, 5, P.wood, [x, TOP + 0.2, z]); K.ico(0.32, '#5f8a4a', [x, TOP + 0.5, z], [1, 0.85, 1]);
  }
  // lookout on the south rim with a railing and a tiny hiker
  const lx = 3.0, lz = 3.6;
  K.box(1.4, 0.12, 1.0, '#d9c8a6', [lx, TOP + 0.06, lz]);
  for (let i = 0; i < 5; i++) K.box(0.05, 0.4, 0.05, '#5a4a40', [lx - 0.6 + i * 0.3, TOP + 0.3, lz - 0.45]);
  K.box(1.3, 0.04, 0.04, '#5a4a40', [lx, TOP + 0.48, lz - 0.45]);
  K.cyl(0.08, 0.1, 0.35, 6, '#e4503f', [lx + 0.2, TOP + 0.3, lz + 0.1]); K.sph(0.08, 6, 4, '#f0c8a0', [lx + 0.2, TOP + 0.55, lz + 0.1]);
  K.cloud(-2.0, TOP + 2.2, -2.6, 0.7);
  return K.build('grandcanyon');
}
