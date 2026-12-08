import { kit, P, noise } from './kit.js';

// Mount Everest: a sharp snow-capped pyramid with its neighbour peaks, and a colourful base camp with prayer flags
export default function build(T) {
  const K = kit(T), ROCK = '#9c96aa', DR = '#7e7890', SNOW = '#f7fbff', ICE = '#cfe6f5';
  K.plinth(6.2, '#cfc7bd', '#9a8e80');
  const col = (h0) => (x, y, z, n) => (y > h0 || (y > h0 * 0.55 && n.y > 0.55) ? SNOW : n.y < 0.42 ? DR : noise(x * 2, y, z * 2) > 0.35 ? ICE : ROCK);
  K.hill([[5.0, -0.05], [4.3, 1.4], [3.1, 3.6], [1.8, 6.0], [0.8, 8.2], [0.25, 9.3], [0, 9.6]], 6, 0.22, col(5.6), [0.2, 0, -1.6], [1, 1, 0.85], 2);
  K.hill([[3.2, -0.05], [2.7, 1.4], [1.6, 3.8], [0.5, 5.6], [0, 6.0]], 6, 0.22, col(3.6), [-3.6, 0, -2.6], [1, 1, 0.9], 5);
  K.hill([[3.0, -0.05], [2.4, 1.6], [1.3, 3.6], [0.4, 4.9], [0, 5.2]], 6, 0.2, col(3.2), [3.9, 0, -2.2], [1, 1, 0.9], 8);
  // glacier tongue flowing toward base camp
  K.terrain(6.2, 5, 28, (x, z) => (z > 0 ? 0.05 + 0.08 * noise(x * 2, 0, z * 2) : 0.2), (x, y, z) => (Math.abs(x + z * 0.2) < 1.2 && z < 3.5 ? ICE : '#c4bcb0'), 0.01);
  // base camp tents
  const tent = (x, z, c, r = 0) => {
    K.add(new T.CylinderGeometry(0, 0.5, 0.55, 4), c, [x, 0.33, z], [0, Math.PI / 4 + r, 0], [1.2, 1, 0.8]);
    K.box(0.12, 0.22, 0.02, '#3d3550', [x + Math.sin(r) * 0.3, 0.17, z + Math.cos(r) * 0.31], [0, r, 0]);
  };
  [[-2.6, 3.6, P.orange], [-1.6, 4.4, P.yellow], [-3.4, 4.6, P.red], [2.4, 3.8, P.yellow], [3.3, 4.6, P.orange], [1.2, 4.9, '#3b7fe0']].forEach(([x, z, c], i) => tent(x, z, c, i * 0.3 - 0.6));
  // prayer flags strung from a cairn
  K.cyl(0.35, 0.5, 0.6, 6, '#a09a90', [0, 0.3, 3.4]);
  K.cyl(0.03, 0.04, 1.8, 5, P.wood, [0, 1.2, 3.4]);
  const FL = ['#3b7fe0', '#fbf6ec', '#e4503f', '#6cbf5e', '#f5cf55'];
  for (const [ex, ez] of [[-2.2, 2.6], [2.3, 2.7], [-1.0, 5.4], [1.3, 5.4]]) {
    const n = 7;
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, sag = (t) => 2.05 - t * 1.75 - Math.sin(t * Math.PI) * 0.25;
      K.beam([ex * t0, sag(t0), 3.4 + (ez - 3.4) * t0], [ex * t1, sag(t1), 3.4 + (ez - 3.4) * t1], 0.015, '#6a5a50');
      K.box(0.16, 0.2, 0.02, FL[i % 5], [ex * (t0 + 0.07), sag(t0 + 0.07) - 0.12, 3.4 + (ez - 3.4) * (t0 + 0.07)], [0, Math.atan2(ex, ez - 3.4) + Math.PI / 2, 0], 0, 'd');
    }
    K.cyl(0.03, 0.03, 0.3, 4, P.wood, [ex, 0.15, ez]);
  }
  K.cloud(-4.2, 6.0, -1.0, 0.8); K.cloud(4.4, 5.0, -0.6, 0.7);
  return K.build('everest');
}
