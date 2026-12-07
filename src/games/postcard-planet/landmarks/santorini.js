import { kit, P, noise, rng } from './kit.js';

export default function build(T) {
  const K = kit(T), BLUE = '#2f6fd6', ROCK = '#b9785e', ROCK2 = '#94604f', PATH = '#f6ecdc', r = rng(7);
  K.plinth(6.2, '#3aa6d8', '#2f84b5');
  K.terrain(6.2, 4, 28, (x, z) => 0.05 * Math.sin(x * 2 + z * 2.6), '#48b4e2', 0.02);
  // volcanic cliff in four terraces rising to the back
  const lv = [[5.3, 1.3, -1.0, 0], [4.2, 2.7, -1.5, 0.3], [3.1, 4.1, -2.0, -0.2], [2.0, 5.5, -2.5, 0.2]];
  const col = (x, y, z, n) => (n.y > 0.8 ? PATH : noise(x * 2, y * 3, z * 2) > 0.2 ? ROCK2 : ROCK);
  lv.forEach(([rad, top, cz, cx], i) => K.hill([[rad * 1.02, -0.05], [rad * 1.04, top * 0.35], [rad, top * 0.7], [rad * 0.97, top - 0.1], [rad * 0.94, top], [0, top]], 16, 0.09, col, [cx, 0, cz], [1, 1, 0.8], i * 3));
  // whitewashed houses along each terrace
  const house = (x, y, z, rot, w, h, d) => {
    const m = K.mark(), c = r();
    K.box(w, h, d, c > 0.82 ? '#f7c9a0' : c > 0.7 ? '#fbe3a0' : P.white, [0, h / 2, 0], 0, 0.06);
    K.box(0.16, 0.3, 0.04, c > 0.5 ? BLUE : '#3fa3a0', [w * 0.2, 0.15, d / 2 + 0.01]);
    K.box(0.14, 0.14, 0.04, BLUE, [-w * 0.22, h * 0.6, d / 2 + 0.01]);
    if (c < 0.25) K.box(w * 0.92, 0.12, d * 0.92, P.white, [0, h + 0.05, 0], 0, 0.04);
    K.since(m, (g) => { g.rotateY(rot); g.translate(x, y, z); });
  };
  lv.forEach(([rad, top, cz, cx], i) => {
    const inner = i < 3 ? lv[i + 1][0] : 0, rr = (rad * 0.94 + inner) / 2 + 0.1;
    for (let a = -1.25; a <= 1.25; a += 0.3 + r() * 0.12) {
      if (i === 3 && Math.abs(a) < 0.5) continue;
      const x = cx + Math.sin(a) * rr, z = cz + Math.cos(a) * rr * 0.8;
      house(x, top, z, a, 0.55 + r() * 0.3, 0.45 + r() * 0.35, 0.5 + r() * 0.2);
      if (i < 2 && r() > 0.35) house(cx + Math.sin(a + 0.15) * (rr - 0.55), top, cz + Math.cos(a + 0.15) * (rr - 0.55) * 0.8, a, 0.5 + r() * 0.2, 0.7 + r() * 0.4, 0.45);
    }
  });
  // blue-domed church with bell tower on top
  const ty = 5.5, tz = -1.3;
  K.box(1.3, 0.9, 1.1, P.white, [0, ty + 0.45, tz], 0, 0.06);
  K.cyl(0.42, 0.45, 0.3, 12, P.white, [0, ty + 1.05, tz]);
  K.sph(0.46, 12, 6, BLUE, [0, ty + 1.2, tz], [1, 1, 1], 's');
  K.cyl(0.02, 0.02, 0.4, 4, P.gold, [0, ty + 1.85, tz]); K.box(0.2, 0.03, 0.03, P.gold, [0, ty + 1.92, tz]);
  K.box(0.5, 1.5, 0.4, P.white, [1.0, ty + 0.75, tz + 0.2], 0, 0.04);
  for (const z of [-0.21, 0.21]) K.box(0.22, 0.34, 0.03, '#4a5a8a', [1.0, ty + 1.15, tz + 0.2 + z]);
  K.sph(0.22, 8, 4, BLUE, [1.0, ty + 1.5, tz + 0.2], [1, 1, 1], 's');
  // a small blue dome lower down + windmill on the left
  K.box(0.8, 0.6, 0.7, P.white, [1.9, 2.7 + 0.3, 1.6], 0, 0.06);
  K.sph(0.3, 10, 5, BLUE, [1.9, 3.3, 1.6], [1, 1, 1], 's');
  const wx = -1.5, wy = 5.5, wz = -2.4;
  K.cyl(0.38, 0.45, 1.3, 10, P.white, [wx, wy + 0.65, wz]);
  K.cyl(0, 0.48, 0.45, 10, '#b98a4a', [wx, wy + 1.52, wz]);
  for (let i = 0; i < 4; i++) K.box(0.08, 1.5, 0.03, '#8b5a3a', [wx, wy + 1.15, wz + 0.42], [0, 0, (i * Math.PI) / 4 + 0.3]);
  // sailboat in the caldera
  K.box(1.0, 0.2, 0.36, P.white, [-2.6, 0.12, 4.2], [0, 0.5, 0], 0.08);
  K.add(new T.ConeGeometry(0.35, 1.1, 3), P.white, [-2.6, 0.75, 4.2], [0, 0.5, 0], [1, 1, 0.12]);
  return K.build('santorini');
}
