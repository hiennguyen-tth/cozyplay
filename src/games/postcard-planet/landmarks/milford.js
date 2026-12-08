import { kit, P, noise } from './kit.js';

// Milford Sound: a glacier-carved fiord with rainforest walls, Mitre Peak rising from the water, waterfalls and a boat
export default function build(T) {
  const K = kit(T), CLF = '#7d8590', FOR = '#3f8a5a', FOR2 = '#5fa86a', SNOW = '#f4f8ff';
  K.plinth(6.2, '#3d93b5', '#5a6a6a');
  K.cyl(6.1, 6.1, 0.06, 30, '#3d93b5', [0, 0.03, 0], 0, 1, 'w');
  const col = (snow) => (x, y, z, n) => (y > snow ? SNOW : n.y < 0.4 ? CLF : noise(x * 2, y, z * 2) > 0.3 ? FOR2 : FOR);
  // Mitre Peak on the right, a long ridge on the left, the Lion further back
  K.hill([[2.6, -0.05], [2.0, 1.6], [1.2, 4.6], [0.55, 7.4], [0.15, 8.8], [0, 9.2]], 7, 0.15, col(7.4), [2.6, 0, -1.2], [1, 1, 1], 3);
  K.hill([[3.0, -0.05], [2.6, 2.0], [1.8, 4.2], [0.8, 5.4], [0, 5.7]], 8, 0.22, col(5.1), [-3.6, 0, -0.8], [0.9, 1, 1.6], 7);
  K.hill([[2.2, -0.05], [1.8, 1.8], [1.0, 3.6], [0, 4.3]], 7, 0.2, col(3.9), [0.2, 0, -4.6], [1.3, 1, 0.7], 11);
  // waterfalls down the left wall
  for (const [x, z, h] of [[-2.3, 0.4, 3.4], [-2.6, -1.8, 2.6]]) {
    K.box(0.22, h, 0.1, '#f4fbff', [x, h / 2, z], [0, 1.2, 0.12], 0, 's');
    K.ico(0.32, '#ffffff', [x + 0.1, 0.15, z], [1.3, 0.5, 1]);
  }
  // tour boat cruising the fiord
  const bm = K.mark();
  K.box(1.4, 0.26, 0.5, P.white, [0, 0.15, 0], 0, 0.08);
  K.box(0.8, 0.3, 0.42, '#e4503f', [-0.1, 0.42, 0], 0, 0.04);
  K.box(0.84, 0.05, 0.46, P.white, [-0.1, 0.6, 0]);
  K.cyl(0.04, 0.06, 0.25, 5, '#3d3550', [-0.3, 0.75, 0]);
  K.since(bm, (g) => { g.rotateY(-1.3); g.translate(-0.2, 0, 1.4); });
  // seals on a rock, wake ripples, a little wharf in front
  K.ico(0.5, '#8a8a8a', [1.4, 0.1, 3.4], [1.3, 0.5, 1]);
  for (const x of [1.2, 1.6]) K.sph(0.13, 6, 4, '#5a524c', [x, 0.36, 3.4], [1.6, 0.8, 0.8]);
  K.box(2.2, 0.12, 1.0, P.wood, [-1.6, 0.25, 4.6]);
  for (const [x, z] of [[-2.6, 4.2], [-0.6, 4.2], [-2.6, 5.0], [-0.6, 5.0]]) K.cyl(0.06, 0.06, 0.4, 5, '#7a5a46', [x, 0.1, z]);
  K.cloud(-1.2, 6.2, -2.2, 1.0); K.cloud(3.8, 5.6, 1.2, 0.7);
  return K.build('milford');
}
