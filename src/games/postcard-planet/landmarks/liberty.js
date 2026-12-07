import { kit, P } from './kit.js';

export default function build(T) {
  const K = kit(T), CU = '#7fd0b8', CU2 = '#5fb89e', GR = '#ead7b4', GR2 = '#d9c29a';
  K.plinth();
  // eleven-point star fort
  const st = new T.Shape();
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2, r = i % 2 ? 3.4 : 4.6;
    st[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
  }
  K.ext(st, 0.8, GR2, [0, 0, 0], [-Math.PI / 2, 0, 0]);
  K.cyl(2.6, 2.6, 0.06, 22, P.grass, [0, 0.83, 0]);
  // stepped granite pedestal
  K.box(2.9, 0.6, 2.9, GR, [0, 1.1, 0], 0, 0.06);
  K.box(2.2, 2.0, 2.2, GR, [0, 2.3, 0], 0, 0.06);
  for (const r of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const s = Math.sin(r), c = Math.cos(r);
    K.box(1.0, 1.2, 0.12, GR2, [s * 1.1, 2.3, c * 1.1], [0, r, 0]);
    for (const k of [-0.25, 0, 0.25]) K.box(0.12, 0.3, 0.1, P.dark, [s * 1.17 + c * k, 3.08, c * 1.17 - s * k], [0, r, 0]);
  }
  K.box(2.55, 0.28, 2.55, GR, [0, 3.4, 0], 0, 0.05);
  K.box(1.7, 0.5, 1.7, GR, [0, 3.78, 0], 0, 0.05);
  // the statue (faces +Z)
  const y0 = 4.03, m = K.mark();
  K.lathe([[0, 0], [0.8, 0], [0.74, 0.35], [0.58, 1.5], [0.5, 2.3], [0.56, 2.7], [0.32, 2.95], [0, 3.0]], 10, CU, [0, y0, 0]);
  for (let i = 0; i < 7; i++) { // robe folds
    const a = (i / 7) * Math.PI * 2 + 0.3;
    K.beam([Math.sin(a) * 0.74, y0 + 0.1, Math.cos(a) * 0.74], [Math.sin(a) * 0.5, y0 + 2.1, Math.cos(a) * 0.5], 0.12, CU2);
  }
  K.beam([0.5, y0 + 2.6, 0.2], [-0.45, y0 + 1.4, 0.45], 0.16, CU2); // sash
  K.cyl(0.13, 0.16, 0.25, 7, CU, [0, y0 + 3.05, 0]);
  K.sph(0.34, 9, 7, CU, [0, y0 + 3.4, 0.02], [0.95, 1.08, 1]);
  K.cyl(0.38, 0.36, 0.14, 12, CU2, [0, y0 + 3.58, 0]);
  for (let i = 0; i < 7; i++) { // crown rays
    const a = -1.35 + (i / 6) * 2.7;
    K.cyl(0, 0.07, 0.6, 4, CU, [Math.sin(a) * 0.55, y0 + 3.72, Math.cos(a) * 0.55 - 0.05], [Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9]);
  }
  // raised right arm + torch
  K.beam([0.42, y0 + 2.6, 0], [0.7, y0 + 4.2, 0.05], 0.24, CU);
  K.cyl(0.1, 0.07, 0.6, 7, CU, [0.73, y0 + 4.45, 0.05]);
  K.cyl(0.24, 0.1, 0.22, 10, P.gold, [0.74, y0 + 4.8, 0.05]);
  K.cyl(0, 0.2, 0.55, 7, '#ffcf4a', [0.74, y0 + 5.15, 0.05], 0, 1, 'g');
  // left arm with tablet
  K.beam([-0.45, y0 + 2.6, 0], [-0.55, y0 + 1.75, 0.25], 0.22, CU);
  K.box(0.5, 0.78, 0.12, CU2, [-0.55, y0 + 2.0, 0.42], [0.1, 0, 0.25], 0.03);
  K.since(m, (g) => { g.translate(0, -y0, 0); g.scale(1.2, 1.2, 1.2); g.translate(0, y0, 0); });
  for (const [x, z] of [[-3.6, 3.6], [3.6, 3.6], [-4.3, -2.5], [4.3, -2.5], [0, -5]]) K.tree(x, z, 0.85);
  return K.build('liberty');
}
