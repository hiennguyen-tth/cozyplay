import { kit, P, noise } from './kit.js';

export default function build(T) {
  const K = kit(T), ST = '#c9c0ae', ST2 = '#ada392', TURF = '#8fd06a', THATCH = '#d9b45a';
  K.plinth(6.2, P.green);
  // Huayna Picchu, the steep sugarloaf peak behind the ruins
  const col = (x, y, z, n) => (n.y < 0.3 && noise(x * 3, y * 2, z * 3) > 0.35 ? P.rock : noise(x * 2, y, z * 2) > 0 ? P.dgreen : P.green);
  K.hill([[3.0, -0.05], [2.8, 1.2], [2.3, 3.5], [1.7, 5.6], [1.2, 7.5], [0.8, 8.9], [0.35, 9.6], [0, 9.75]], 11, 0.2, col, [0.6, 0, -3.6], [1, 1, 0.7], 2);
  K.hill([[2.0, -0.05], [1.7, 1.5], [0.9, 3.4], [0, 3.9]], 9, 0.12, col, [-3.6, 0, -3.0], [1, 1, 0.8], 5);
  // terraced ridge: plateau + steps stepping down toward the viewer
  const tcol = (x, y, z, n) => (n.y > 0.7 ? TURF : noise(x * 4, y * 4, z) > 0.3 ? ST2 : ST);
  K.box(8.4, 2.0, 3.6, tcol, [0, 1.0, -0.6]);
  for (let j = 0; j < 5; j++) {
    const w = 8.0 - j * 1.1, z = 1.55 + j * 0.5;
    K.box(w * 0.45, 1.75 - j * 0.35, 0.5, tcol, [-w * 0.27 - 0.5, (1.75 - j * 0.35) / 2, z]);
    if (j < 4) K.box(w * 0.38, 1.75 - j * 0.35, 0.5, tcol, [w * 0.3 + 0.6, (1.75 - j * 0.35) / 2, z]);
  }
  // roofless granite houses, a couple with thatch
  const room = (x, z, w, d, roof) => {
    const y = 2.0, h = 0.6;
    for (const s of [-1, 1]) {
      K.box(w, h, 0.14, ST, [x, y + h / 2, z + s * (d / 2)]);
      K.box(0.14, h, d, ST, [x + s * (w / 2), y + h / 2, z]);
      const gab = new T.Shape(); gab.moveTo(-d / 2, 0); gab.lineTo(d / 2, 0); gab.lineTo(0, 0.45); gab.closePath();
      K.ext(gab, 0.14, ST, [x + s * (w / 2) - 0.07, y + h, z], [0, Math.PI / 2, 0]);
    }
    K.box(0.18, 0.28, 0.05, P.dark, [x - w * 0.2, y + 0.3, z + d / 2 + 0.05]);
    if (roof) K.add(new T.CylinderGeometry(0.5, 0.5, w + 0.25, 3), THATCH, [x, y + h + 0.22, z], [-Math.PI / 2, 0, Math.PI / 2], [d * 1.3, 1, 0.8]);
  };
  room(-2.8, -0.2, 1.4, 0.9, true); room(-1.1, -1.4, 1.2, 0.9, false); room(-2.6, -1.8, 1.0, 0.8, false);
  room(2.2, -0.4, 1.3, 0.9, false); room(3.3, -1.6, 1.0, 0.8, true); room(1.6, -1.9, 1.0, 0.8, false);
  K.box(2.2, 0.06, 1.6, '#9fe07a', [0.2, 2.02, 0.0]); // main plaza
  // a llama!
  const lx = -1.2, lz = 3.0, ly = 1.05, m = K.mark();
  K.box(0.5, 0.28, 0.24, P.white, [0, 0.48, 0], 0, 0.1);
  for (const [dx, dz] of [[-0.17, -0.08], [-0.17, 0.08], [0.17, -0.08], [0.17, 0.08]]) K.box(0.07, 0.36, 0.07, '#efe6d6', [dx, 0.18, dz]);
  K.box(0.12, 0.38, 0.12, P.white, [0.22, 0.72, 0], [0, 0, -0.15], 0.04);
  K.box(0.22, 0.13, 0.12, P.white, [0.3, 0.92, 0], 0, 0.04);
  for (const dz of [-0.04, 0.04]) K.box(0.03, 0.12, 0.03, '#efe6d6', [0.24, 1.03, dz]);
  K.box(0.03, 0.03, 0.08, P.dark, [0.4, 0.95, 0]);
  K.box(0.2, 0.08, 0.26, P.red, [-0.05, 0.64, 0]);
  K.since(m, (g) => { g.scale(1.6, 1.6, 1.6); g.rotateY(-0.5); g.translate(lx, ly, lz); });
  K.cloud(-2.2, 6.2, -2.6, 0.8); K.cloud(3.4, 4.8, -2.4, 0.6);
  for (const [x, z] of [[4.6, 2.4], [-4.8, 1.8], [4.2, -3.2]]) K.tree(x, z, 0.8, P.dgreen);
  return K.build('machupicchu');
}
