import { kit, P, noise } from './kit.js';

// Mount Kilimanjaro: a broad snow-streaked volcano with a flat crater summit above the savanna, acacias and a giraffe
export default function build(T) {
  const K = kit(T), SNOW = '#f7fbff', RK = '#a08b76', RK2 = '#8c7a6a', FOR = '#5f9a5a';
  K.plinth(6.2, '#d9c27a', '#b58d5a');
  const col = (x, y, z, n) => (y > 5.0 || (y > 4.3 && noise(x * 3, 0, z * 3) > 0.1) ? SNOW : y < 1.3 ? FOR : y < 2.2 ? '#8fae6a' : n.y < 0.5 ? RK2 : RK);
  K.hill([[6.2, -0.05], [5.4, 1.1], [4.0, 3.0], [2.6, 4.7], [1.9, 5.45], [1.5, 5.6], [1.2, 5.4], [0, 5.2]], 14, 0.12, col, [0.4, 0, -2.6], [1.0, 1, 0.55], 1);
  K.hill([[2.4, -0.05], [1.9, 1.4], [1.1, 3.0], [0.45, 4.1], [0, 4.3]], 7, 0.3, col, [4.5, 0, -2.0], [1, 1, 0.8], 6);
  // savanna: acacia trees, grass tufts, a giraffe
  const acacia = (x, z, s) => {
    K.beam([x, 0, z], [x + 0.15 * s, 1.3 * s, z], 0.12 * s, P.wood);
    K.beam([x + 0.15 * s, 1.1 * s, z], [x + 0.6 * s, 1.55 * s, z + 0.2 * s], 0.08 * s, P.wood);
    K.cyl(1.0 * s, 0.85 * s, 0.32 * s, 9, '#6fa84f', [x + 0.25 * s, 1.68 * s, z]);
    K.cyl(0.6 * s, 0.7 * s, 0.2 * s, 9, '#7fbf5e', [x + 0.25 * s, 1.92 * s, z]);
  };
  acacia(-3.6, 1.6, 1.1); acacia(3.4, 2.8, 0.9); acacia(-1.2, 4.6, 0.8); acacia(4.6, 0.4, 0.75);
  for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 2.2 + (i % 4) * 0.9; K.cyl(0, 0.16, 0.32, 4, '#c9a84f', [Math.sin(a) * r, 0.16, 1.6 + Math.cos(a) * r * 0.6]); }
  // giraffe
  const gm = K.mark(), GY = '#f0b85a', SP = '#a8643a';
  K.box(0.9, 0.5, 0.42, GY, [0, 1.45, 0], 0, 0.1);
  for (const [x, z] of [[-0.32, -0.14], [-0.32, 0.14], [0.32, -0.14], [0.32, 0.14]]) K.box(0.1, 1.2, 0.1, GY, [x, 0.6, z]);
  K.beam([0.35, 1.55, 0], [0.75, 2.75, 0], 0.17, GY);
  K.box(0.42, 0.2, 0.2, GY, [0.88, 2.82, 0], [0, 0, -0.3], 0.05);
  for (const z of [-0.06, 0.06]) K.cyl(0.02, 0.03, 0.16, 4, SP, [0.72, 3.0, z]);
  for (const [x, y, z] of [[-0.2, 1.62, 0.22], [0.15, 1.5, 0.22], [-0.25, 1.45, -0.22], [0.2, 1.62, -0.22], [0.55, 2.1, 0.09], [0.62, 2.4, -0.09]]) K.box(0.14, 0.12, 0.03, SP, [x, y, z]);
  K.since(gm, (g) => { g.rotateY(0.7); g.translate(1.4, 0, 2.6); });
  K.cloud(-3.6, 3.6, -1.4, 0.9); K.cloud(2.4, 3.0, -0.8, 0.7);
  return K.build('kilimanjaro');
}
