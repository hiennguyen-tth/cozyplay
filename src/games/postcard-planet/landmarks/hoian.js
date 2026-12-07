import { kit, P } from './kit.js';

export default function build(T) {
  const K = kit(T), WALL = '#f5cf55', TILE = '#a94c36', WOOD = '#8b4a32', GLOW = ['#ff5a4a', '#ffc94a', '#ff7fb0', '#ff9a3c', '#c58cff'];
  K.plinth();
  // canal with stone banks
  K.box(2.6, 0.06, 11.2, '#46b4cf', [0, 0.01, 0], 0, 0, 'w');
  for (const d of [-1, 1]) K.box(0.3, 0.3, 11.0, P.stone, [d * 1.42, 0.1, 0]);
  // gable roof helper: triangular prism along X
  const roof = (x, y, z, len, w, h, col = TILE) =>
    K.add(new T.CylinderGeometry(0.5, 0.5, len, 3), col, [x, y + h * 0.25, z], [-Math.PI / 2, 0, Math.PI / 2], [w * 1.16, 1, h * 1.33]);
  // the covered bridge: arched deck + pink-red pavilion
  const pts = [-2.6, -1.7, -0.85, 0, 0.85, 1.7, 2.6].map((x) => [x, 0.35 + 0.45 * Math.cos((x / 2.6) * Math.PI / 2)]);
  const bm = K.mark();
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    K.box(Math.hypot(x1 - x0, y1 - y0) + 0.05, 0.3, 1.5, P.stone, [(x0 + x1) / 2, (y0 + y1) / 2, 0], [0, 0, Math.atan2(y1 - y0, x1 - x0)]);
  }
  for (const x of [-1.1, 1.1]) K.box(0.5, 0.6, 1.5, P.stone, [x, 0.3, 0]);
  const top = 0.8 + 0.35;
  for (const x of [-2.1, -1.4, -0.7, 0, 0.7, 1.4, 2.1]) for (const z of [-0.6, 0.6]) K.cyl(0.06, 0.06, 1.25, 5, WOOD, [x, top + 0.55 - Math.abs(x) * 0.1, z]);
  for (const z of [-0.62, 0.62]) { K.box(4.6, 0.12, 0.06, WOOD, [0, top + 0.05, z]); K.box(4.4, 0.4, 0.05, '#c9654a', [0, top - 0.15, z]); }
  K.box(4.8, 0.14, 1.5, WOOD, [0, top + 1.15, 0]);
  roof(0, top + 1.2, 0, 5.2, 1.9, 0.75);
  K.box(5.3, 0.06, 0.1, '#f4e9d8', [0, top + 1.98, 0]);
  // little temple on the north side
  K.box(1.4, 1.2, 1.3, WALL, [0, top + 0.55, -1.35], 0, 0.04);
  K.box(0.5, 0.7, 0.05, WOOD, [0, top + 0.45, -0.68]);
  roof(0, top + 1.2, -1.35, 1.9, 1.7, 0.7);
  K.cyl(0, 0.12, 0.3, 4, P.gold, [0, top + 2.1, -1.35]);
  K.since(bm, (g) => g.scale(1.3, 1.3, 1.3));
  // yellow merchant houses
  const house = (x, z, w, h, d, rot) => {
    const m = K.mark();
    K.box(w, h, d, WALL, [0, h / 2, 0], 0, 0.04);
    K.box(w * 0.8, 0.8, 0.06, WOOD, [0, 0.4, d / 2 + 0.01]);
    for (const k of [-0.25, 0.25]) K.box(0.32, 0.42, 0.06, '#3f9b8a', [k * w, h * 0.72, d / 2 + 0.02]);
    K.box(w + 0.1, 0.08, 0.5, WOOD, [0, h * 0.52, d / 2 + 0.25]);
    roof(0, h, 0, w + 0.3, d + 0.5, 0.9);
    K.since(m, (g) => { g.rotateY(rot); g.translate(x, 0, z); });
  };
  house(-3.0, -2.4, 2.2, 2.2, 1.6, Math.PI / 2 - 0.1);
  house(-3.4, 0.4, 2.0, 1.9, 1.6, Math.PI / 2);
  house(3.0, -2.4, 2.2, 2.0, 1.6, -Math.PI / 2 + 0.1);
  house(3.4, 0.4, 1.8, 2.4, 1.5, -Math.PI / 2);
  house(0, -4.4, 1.8, 2.0, 1.3, 0);
  // lantern strings over the canal
  let n = 0;
  for (const x of [-1.85, 1.85]) {
    const zs = [1.3, 1.95, 2.6, 3.25, 3.9, 4.55], sag = (z) => 2.3 - 0.35 * Math.sin(((z - 1.3) / 3.25) * Math.PI);
    for (let i = 0; i < zs.length - 1; i++) K.beam([x, sag(zs[i]) + 0.18, zs[i]], [x, sag(zs[i + 1]) + 0.18, zs[i + 1]], 0.025, P.dark);
    for (const z of zs.slice(1, -1)) K.sph(0.17, 7, 5, GLOW[n++ % 5], [x, sag(z), z], [1, 1.25, 1], 'g');
    for (const z of [1.3, 4.55]) K.cyl(0.05, 0.06, 2.6, 5, WOOD, [x, 1.3, z]);
  }
  for (const x of [-1.6, -0.5, 0.5, 1.6]) K.sph(0.13, 7, 5, P.red, [x, top + 0.85, 0.75], [1, 1.3, 1], 'g');
  // sampan boat and bougainvillea
  K.box(1.4, 0.22, 0.5, WOOD, [0.3, 0.12, 3.9], 0, 0.08);
  K.cyl(0.32, 0.32, 0.6, 6, '#d9b45a', [0.3, 0.35, 3.9], [0, 0, Math.PI / 2], [1, 1, 0.8]);
  K.tree(-3.6, 2.8, 1, P.pink); K.tree(3.6, 2.6, 0.9, P.green); K.tree(-3.2, 1.0, 0.7, P.green); K.tree(3.4, 4.2, 0.75, P.pink);
  return K.build('hoian');
}
