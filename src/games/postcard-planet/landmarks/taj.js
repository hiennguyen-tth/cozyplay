import { kit, P } from './kit.js';

export default function build(T) {
  const K = kit(T), W = '#fbf7f0', SH = '#cdbfe6', TR = '#efe4d6';
  K.plinth();
  const cz = -1.0; // main complex centre
  K.box(7.2, 0.7, 7.2, TR, [0, 0.35, cz], 0, 0.06);
  K.box(7.4, 0.1, 7.4, W, [0, 0.72, cz]);
  // chamfered main hall
  const hall = new T.Shape(), a = 2.1, c = 0.6;
  [[-a + c, -a], [a - c, -a], [a, -a + c], [a, a - c], [a - c, a], [-a + c, a], [-a, a - c], [-a, -a + c]]
    .forEach(([x, y], i) => hall[i ? 'lineTo' : 'moveTo'](x, y));
  K.ext(hall, 3.0, W, [0, 0.75, cz], [-Math.PI / 2, 0, 0]);
  K.ext(hall, 0.18, TR, [0, 3.75, cz], [-Math.PI / 2, 0, 0], [1.04, 1.04, 1]);
  // pointed arches on the faces and chamfers
  const arch = (w, h) => {
    const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h * 0.62);
    s.quadraticCurveTo(w / 2, h * 0.9, 0, h); s.quadraticCurveTo(-w / 2, h * 0.9, -w / 2, h * 0.62); s.closePath(); return s;
  };
  const big = arch(1.45, 2.3), small = arch(0.55, 0.85), frame = arch(1.85, 2.75);
  for (let i = 0; i < 4; i++) {
    const r = (i * Math.PI) / 2, s = Math.sin(r), co = Math.cos(r);
    K.box(2.3, 2.9, 0.06, TR, [s * (a + 0.01), 2.3, cz + co * (a + 0.01)], [0, r, 0]);
    K.ext(frame, 0.05, W, [s * (a + 0.04), 0.85, cz + co * (a + 0.04)], [0, r, 0]);
    K.ext(big, 0.05, SH, [s * (a + 0.07), 0.85, cz + co * (a + 0.07)], [0, r, 0]);
    const r2 = r + Math.PI / 4, d = a - c / 2 + 0.02, s2 = Math.sin(r2), c2 = Math.cos(r2);
    for (const y of [0.95, 2.3]) K.ext(small, 0.05, SH, [s2 * d, y, cz + c2 * d], [0, r2, 0]);
  }
  // drum, onion dome and finial
  K.cyl(1.25, 1.3, 0.7, 14, W, [0, 4.2, cz]);
  K.lathe([[0, 0], [1.3, 0], [1.6, 0.55], [1.55, 1.15], [1.15, 1.85], [0.55, 2.3], [0.14, 2.6], [0, 2.7]], 16, W, [0, 4.5, cz], 1, 's');
  K.cyl(0.05, 0.07, 0.7, 6, P.gold, [0, 7.5, cz]);
  K.sph(0.1, 6, 4, P.gold, [0, 7.45, cz]);
  K.cyl(0, 0.05, 0.3, 6, P.gold, [0, 8.0, cz]);
  // chhatris on the roof corners
  const chhatri = (x, y, z, s) => {
    for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) K.cyl(0.05 * s, 0.05 * s, 0.55 * s, 5, W, [x + dx * 0.28 * s, y + 0.27 * s, z + dz * 0.28 * s]);
    K.cyl(0.45 * s, 0.4 * s, 0.1 * s, 10, TR, [x, y + 0.58 * s, z]);
    K.lathe([[0, 0], [0.38, 0], [0.4, 0.2], [0.24, 0.45], [0, 0.6]], 10, W, [x, y + 0.62 * s, z], s, 's');
    K.cyl(0.015 * s, 0.03 * s, 0.25 * s, 5, P.gold, [x, y + 1.3 * s, z]);
  };
  for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    chhatri(dx * 1.45, 3.9, cz + dz * 1.45, 1);
    // minaret
    const mx = dx * 3.2, mz = cz + dz * 3.2;
    K.cyl(0.22, 0.3, 5.4, 8, W, [mx, 3.4, mz]);
    for (const y of [2.2, 3.9, 5.6]) K.cyl(0.42, 0.32, 0.14, 8, TR, [mx, y, mz]);
    chhatri(mx, 6.1, mz, 0.75);
  }
  // reflecting pool and cypress avenue
  K.box(1.6, 0.12, 3.2, TR, [0, 0.06, 4.1]);
  K.box(1.1, 0.14, 2.9, P.water, [0, 0.07, 4.1], 0, 0, 'w');
  for (const x of [-1.25, 1.25]) for (const z of [2.9, 3.9, 4.9]) K.cyl(0, 0.24, 1.2, 6, P.dgreen, [x, 0.6, z]);
  for (const [x, z] of [[-4.3, 3.6], [4.3, 3.6]]) K.tree(x, z, 0.9);
  return K.build('taj');
}
