import { kit, P } from './kit.js';

// Hawa Mahal, Jaipur: a five-storey pink honeycomb of little bay windows with tiny domes, rising to a peak
export default function build(T) {
  const K = kit(T), PK = '#ec9a84', PK2 = '#d77a63', TR = '#f8e6d2', WIN = '#5a3d4a', DOME = '#f3c9b4';
  K.plinth(6.2, '#e9d7b4', '#c9a27a');
  // street in front
  K.box(9.6, 0.04, 2.4, '#d9c3a0', [0, 0.02, 3.3]);
  // ground storey: arcade with shops
  K.box(10.4, 1.3, 2.6, PK, [0, 0.65, -0.9], 0, 0.04);
  K.box(10.6, 0.12, 2.8, TR, [0, 1.36, -0.9]);
  for (let x = -4.6; x <= 4.61; x += 0.92) { K.box(0.5, 0.7, 0.05, WIN, [x, 0.42, 0.42]); K.cyl(0.25, 0.25, 0.05, 8, WIN, [x, 0.77, 0.42], [Math.PI / 2, 0, 0]); }
  // honeycomb storeys: each a wall with a row of projecting bays
  const levels = [[13, 0.62], [11, 0.62], [9, 0.62], [5, 0.62], [3, 0.6]];
  let y = 1.42;
  levels.forEach(([n, bw], li) => {
    const h = 0.95, w = n * bw + 0.2;
    K.box(w, h, 1.6 - li * 0.18, PK2, [0, y + h / 2, -1.2 + li * 0.05]);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * bw, z = -0.42 + li * 0.05 + 0.1;
      K.cyl(bw * 0.5, bw * 0.46, h * 0.82, 6, PK, [x, y + h * 0.45, z], [0, Math.PI / 6, 0]);
      K.box(bw * 0.38, h * 0.38, 0.04, WIN, [x, y + h * 0.42, z + bw * 0.45]);
      K.box(bw * 0.95, 0.06, 0.6, TR, [x, y + h * 0.86, z + 0.06]);
      K.lathe([[0, 0], [bw * 0.46, 0], [bw * 0.42, 0.12], [bw * 0.24, 0.26], [0, 0.34]], 6, DOME, [x, y + h * 0.9, z], 1, 's', [0, Math.PI / 6, 0]);
    }
    y += h;
  });
  // crowning arch and finials
  K.box(1.2, 0.6, 0.3, PK, [0, y + 0.3, -0.35]);
  K.cyl(0.6, 0.6, 0.3, 10, PK, [0, y + 0.6, -0.35], [Math.PI / 2, 0, 0], [1, 1, 1]);
  K.cyl(0.03, 0.08, 0.5, 6, P.gold, [0, y + 1.25, -0.35]);
  for (const d of [-1, 1]) K.cyl(0.02, 0.06, 0.35, 6, P.gold, [d * 0.95, y + 0.3, -0.42]);
  // side wings + street life
  for (const d of [-1, 1]) { K.box(1.3, 2.4, 2.2, PK2, [d * 5.6, 1.2, -1.0], 0, 0.05); K.lathe([[0, 0], [0.5, 0], [0.4, 0.3], [0, 0.5]], 8, DOME, [d * 5.6, 2.4, -1.0], 1, 's'); }
  K.box(0.9, 0.5, 0.5, '#f5cf55', [-2.6, 0.5, 3.6], 0, 0.12); for (const x of [-2.9, -2.3]) K.cyl(0.18, 0.18, 0.08, 8, '#3d3550', [x, 0.2, 3.85], [Math.PI / 2, 0, 0]);
  K.box(0.7, 0.4, 0.42, '#3fb7a8', [2.2, 0.45, 3.2], 0, 0.1);
  for (const [x, z] of [[-4.6, 2.6], [4.6, 2.8]]) K.tree(x, z, 0.85);
  return K.build('hawamahal');
}
