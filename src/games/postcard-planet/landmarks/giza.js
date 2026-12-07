import { kit, P } from './kit.js';

export default function build(T) {
  const K = kit(T), S1 = '#f0cd86', S2 = '#e2b56d', SPH = '#dcae6a';
  K.plinth(6.2, '#eebd6c', '#d39a5e');
  // sand dunes
  K.terrain(6.2, 6, 24, (x, z) => Math.max(0, Math.sin(x * 0.9) * Math.cos(z * 0.7) * 0.25), (x, y) => (y > 0.08 ? '#f2c97a' : '#eebd6c'), 0.005);
  // stepped pyramids: courses of slightly shrinking blocks
  const pyr = (x, z, base, h, n) => {
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      const g = new T.CylinderGeometry(base * (1 - t1) * 0.7071, base * (1 - t0) * 0.7071, h / n, 4, 1);
      K.add(g, i % 2 ? S1 : S2, [x, h * (t0 + t1) / 2, z], [0, Math.PI / 4, 0]);
    }
    K.cyl(0, base / n * 0.72, h / n, 4, P.gold, [x, h + h / n * 0.5 - 0.02, z], [0, Math.PI / 4, 0]);
  };
  pyr(-1.9, -0.9, 5.6, 6.2, 9);
  pyr(2.4, -1.9, 4.3, 4.8, 7);
  pyr(3.7, 1.9, 2.4, 2.6, 5);
  // the Sphinx, gazing to the front
  const sx = -0.9, sz = 3.3, m = K.mark();
  K.box(0.75, 0.55, 1.9, SPH, [sx, 0.3, sz - 0.2], 0, 0.15);
  K.box(0.8, 0.5, 0.6, SPH, [sx, 0.3, sz - 1.05], 0, 0.15);
  for (const d of [-0.22, 0.22]) K.box(0.2, 0.16, 0.9, SPH, [sx + d, 0.08, sz + 0.95], 0, 0.06);
  K.box(0.52, 0.55, 0.5, SPH, [sx, 0.85, sz + 0.55], 0, 0.08);
  K.cyl(0.18, 0.42, 0.75, 4, '#e8c27c', [sx, 0.95, sz + 0.45], [0, Math.PI / 4, 0], [1, 1, 0.8]);
  K.box(0.28, 0.34, 0.2, '#e8bf80', [sx, 0.8, sz + 0.74], 0, 0.05);
  K.box(0.07, 0.12, 0.08, '#c9965a', [sx, 0.8, sz + 0.86]);
  K.since(m, (g) => { g.translate(-sx, 0, -sz); g.scale(1.5, 1.5, 1.5); g.translate(sx, 0, sz); });
  // palms
  for (const [x, z, s] of [[-4.4, 2.4, 1], [-3.7, 3.4, 0.8], [1.6, 4.4, 0.9], [4.5, -0.3, 0.8]]) {
    K.beam([x, 0, z], [x + 0.25 * s, 1.9 * s, z + 0.1], 0.13 * s, P.wood);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      K.add(new T.ConeGeometry(0.16 * s, 1.1 * s, 4), P.green, [x + 0.25 * s + Math.sin(a) * 0.45 * s, 1.75 * s, z + 0.1 + Math.cos(a) * 0.45 * s], [Math.cos(a) * 1.9, 0, -Math.sin(a) * 1.9], [1, 1, 0.35]);
    }
  }
  for (const [x, z] of [[0.6, 2.4], [4.8, 3.2], [-4.8, -2.8]]) K.ico(0.25, '#d9a86c', [x, 0.12, z], [1.3, 0.7, 1]);
  return K.build('giza');
}
