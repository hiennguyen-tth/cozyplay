import { kit, P } from './kit.js';

export default function build(T) {
  const K = kit(T), WALL = '#d9bf94', TOP = '#bba07a', DK = '#5a4a5a';
  K.plinth();
  const hgt = (x, z) => 3.4 * Math.exp(-((x - 2) ** 2 + (z - 0.24) ** 2) / 5) + 2.1 * Math.exp(-((x + 3) ** 2 + (z - 1.2) ** 2) / 3.5)
    + 0.25 * Math.sin(x * 1.7 + z) * Math.cos(z * 1.3);
  const h = (x, z) => Math.max(0, hgt(x, z)) * Math.min(1, (6.2 - Math.hypot(x, z)) * 2);
  K.terrain(6.2, 9, 30, h, (x, y, z, n) => (n.y < 0.75 ? P.green : y > 1.8 ? '#8fcc62' : P.grass), 0.005);
  // wall path snaking across the hills
  const path = [];
  for (let i = 0; i <= 19; i++) { const x = -4.5 + i * 0.5; path.push([x, -0.42 * x + 0.8 * Math.sin(x * 0.9) + 0.3]); }
  const col = (x, y, z, n) => (n.y > 0.8 ? TOP : WALL);
  for (let i = 0; i < path.length - 1; i++) {
    const [x0, z0] = path[i], [x1, z1] = path[i + 1];
    const y0 = h(x0, z0) + 0.7, y1 = h(x1, z1) + 0.7, dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz);
    const yaw = -Math.atan2(dz, dx), pitch = Math.atan2(y1 - y0, L), len = Math.hypot(L, y1 - y0) + 0.08;
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, my = (y0 + y1) / 2;
    K.add(new T.BoxGeometry(len, 2.2, 0.85), col, [mx, my - 0.75, mz], [0, yaw, pitch]);
    // crenellations
    const nx = -dz / L, nz = dx / L;
    for (const side of [-1, 1]) for (const t of [0.25, 0.75]) {
      const px = x0 + dx * t + nx * side * 0.36, pz = z0 + dz * t + nz * side * 0.36, py = y0 + (y1 - y0) * t;
      K.box(0.22, 0.34, 0.14, WALL, [px, py + 0.5, pz], [0, yaw, 0]);
    }
  }
  // watchtowers
  const tower = (i, s) => {
    const [x, z] = path[i], y = h(x, z), r = Math.atan2(path[i + 1][1] - path[i - 1][1], path[i + 1][0] - path[i - 1][0]);
    K.box(1.5 * s, 2.6 * s + y, 1.5 * s, WALL, [x, (2.6 * s + y) / 2 - 0.2, z], [0, -r, 0], 0.05);
    K.box(1.62 * s, 0.14, 1.62 * s, TOP, [x, y + 2.4 * s, z], [0, -r, 0]);
    for (let k = 0; k < 4; k++) for (const t of [-0.55, 0, 0.55]) {
      const a = -r + (k * Math.PI) / 2, c = Math.cos(a), sn = Math.sin(a);
      K.box(0.28 * s, 0.34 * s, 0.14, WALL, [x + c * t * s - sn * 0.72 * s, y + 2.62 * s, z - sn * t * s - c * 0.72 * s], [0, a, 0]);
      if (t) K.box(0.22 * s, 0.4 * s, 0.1, DK, [x + c * t * s - sn * 0.76 * s, y + 1.6 * s, z - sn * t * s - c * 0.76 * s], [0, a, 0]);
    }
    // little pavilion roof
    K.cyl(0, 1.15 * s, 0.6 * s, 4, P.red, [x, y + 3.15 * s, z], [0, -r + Math.PI / 4, 0]);
    K.cyl(0.06, 0.06, 0.5 * s, 4, TOP, [x, y + 2.6 * s, z]);
  };
  tower(13, 1.1); tower(3, 0.95);
  for (const [x, z] of [[1.4, 3.6], [3.4, 2.6], [4.6, 1.0], [-1.6, -2.6], [-3.8, -2.2], [0.4, -3.8], [2.6, -3.9]]) K.pine(x, z, 1.1, P.dgreen, h(x, z) - 0.05);
  for (const [x, z] of [[0, 2.2], [2.6, 4.4], [-2.4, -4.4], [-4.8, -0.6]]) K.tree(x, z, 0.8, '#7cc860', h(x, z) - 0.05);
  return K.build('greatwall');
}
