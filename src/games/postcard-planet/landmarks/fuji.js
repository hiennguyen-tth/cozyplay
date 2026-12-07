import { kit, P, noise } from './kit.js';

export default function build(T) {
  const K = kit(T), RED = '#e5483b', BLK = '#3b3350';
  K.plinth();
  const col = (x, y, z, n) => {
    const snow = 5.4 + 0.9 * noise(x * 2.2, 0, z * 2.2);
    if (y > snow) return y > 8.3 ? '#e9eef8' : P.white;
    if (y < 1.0) return n.y > 0.6 ? P.green : P.dgreen;
    return y < 2.2 && noise(x * 3, y, z * 3) > 0 ? '#5d9a72' : y < 3.4 ? '#6f86c4' : '#7d8fd0';
  };
  K.hill([[5.9, -0.05], [5.0, 0.8], [3.9, 2.2], [2.8, 4.0], [1.8, 6.0], [1.0, 7.8], [0.62, 8.55], [0.45, 8.5], [0, 8.2]], 26, 0.06, col, [0, 0, -1.2], [1, 1, 0.85], 3);
  // torii gate
  const tx = -2.3, tz = 4.0;
  for (const d of [-0.85, 0.85]) {
    K.cyl(0.12, 0.15, 2.3, 8, RED, [tx + d, 1.15, tz]);
    K.cyl(0.2, 0.2, 0.18, 8, BLK, [tx + d, 0.09, tz]);
  }
  K.box(2.2, 0.16, 0.18, RED, [tx, 1.75, tz]);
  K.box(0.16, 0.45, 0.16, RED, [tx, 2.05, tz]);
  K.box(2.6, 0.2, 0.28, RED, [tx, 2.3, tz], 0, 0.03);
  K.box(2.9, 0.12, 0.34, BLK, [tx, 2.46, tz], 0, 0.03);
  for (const d of [-1, 1]) K.box(0.4, 0.12, 0.34, BLK, [tx + d * 1.5, 2.55, tz], [0, 0, d * 0.35]);
  // five-storey pagoda
  const px = 2.8, pz = 3.2;
  K.box(1.1, 0.3, 1.1, P.stone, [px, 0.15, pz]);
  for (let i = 0; i < 5; i++) {
    const s = 1 - i * 0.13, y = 0.3 + i * 0.62;
    K.box(0.7 * s, 0.4, 0.7 * s, RED, [px, y + 0.2, pz]);
    K.cyl(0.32 * s, 0.95 * s, 0.22, 4, BLK, [px, y + 0.5, pz], [0, Math.PI / 4, 0]);
  }
  K.cyl(0.02, 0.05, 0.9, 5, P.gold, [px, 3.85, pz]);
  // cherry blossoms, pines, a lake and a cloud
  for (const [x, z, s] of [[-4.2, 2.8, 1], [0.4, 4.6, 0.85], [4.4, 1.2, 0.9]]) K.tree(x, z, s, P.pink);
  for (const [x, z] of [[-3.5, 4.9], [1.4, 4.0], [4.6, 3.0], [-5.0, 0.8]]) K.pine(x, z, 0.9);
  K.cyl(1.4, 1.4, 0.06, 12, P.water, [-0.4, 0.02, 3.6], 0, [1.2, 1, 0.6], 'w');
  K.cloud(-3.2, 5.2, 0.6, 0.9); K.cloud(3.4, 6.2, -0.4, 0.75);
  return K.build('fuji');
}
