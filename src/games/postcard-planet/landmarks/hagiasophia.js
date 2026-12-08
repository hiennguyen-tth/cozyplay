import { kit, P } from './kit.js';

// Hagia Sophia, Istanbul: great dome on a windowed drum, half-domes, buttresses and four pencil minarets
export default function build(T) {
  const K = kit(T), WL = '#e9a687', WL2 = '#d68d70', DM = '#8e9bb0', MN = '#f0e2cf', WIN = '#4a3f58';
  K.plinth();
  K.pad(5.8, '#ece0cc');
  const dome = (r, x, y, z, sy = 0.62, phiL = Math.PI * 2, rotY = 0, col = DM) =>
    K.add(new T.SphereGeometry(r, 14, 6, 0, phiL, 0, Math.PI / 2), col, [x, y, z], [0, rotY, 0], [1, sy / 1, 1]);
  // main block with buttresses
  K.box(5.2, 2.8, 4.6, WL, [0, 1.4, -0.5], 0, 0.05);
  for (const d of [-1, 1]) for (const z of [-2.0, 1.0]) K.box(1.0, 3.3, 1.0, WL2, [d * 2.6, 1.65, z - 0.5], 0, 0.06);
  for (const d of [-1, 1]) K.box(4.6, 2.0, 0.9, WL, [0, 1.0, -0.5 + d * 2.75], 0, 0.04);
  // rows of arched windows
  for (const zf of [1.84, -2.84]) for (let i = 0; i < 7; i++) { const x = -1.8 + i * 0.6; K.box(0.22, 0.5, 0.04, WIN, [x, 1.0, zf + (zf > 0 ? 0.02 : -0.02)]); }
  for (const d of [-1, 1]) for (let i = 0; i < 5; i++) K.box(0.04, 0.5, 0.22, WIN, [d * 2.62, 2.2, -2.0 + i * 0.75]);
  // drum with 40 windows (here 20) and the great dome
  K.cyl(1.95, 2.05, 0.55, 20, WL, [0, 3.07, -0.5]);
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; K.box(0.2, 0.3, 0.04, WIN, [Math.sin(a) * 1.97, 3.07, -0.5 + Math.cos(a) * 1.97], [0, a, 0]); }
  dome(2.0, 0, 3.34, -0.5, 0.62);
  K.cyl(0.05, 0.08, 0.6, 6, P.gold, [0, 4.8, -0.5]);
  // half-domes front and back, and little semi-domes
  dome(1.7, 0, 2.8, 0.9, 0.7, Math.PI, 0);
  dome(1.7, 0, 2.8, -1.9, 0.7, Math.PI, Math.PI);
  for (const d of [-1, 1]) { dome(0.75, d * 1.25, 2.0, 1.6, 0.8, Math.PI, 0); dome(0.75, d * 1.25, 2.0, -2.6, 0.8, Math.PI, Math.PI); }
  // four minarets
  for (const [x, z] of [[-3.6, 2.3], [3.6, 2.3], [-3.6, -3.4], [3.6, -3.4]]) {
    K.box(0.7, 0.9, 0.7, MN, [x, 0.45, z], 0, 0.04);
    K.cyl(0.2, 0.25, 5.6, 8, MN, [x, 3.7, z]);
    for (const y of [3.6, 5.4]) { K.cyl(0.36, 0.26, 0.16, 10, MN, [x, y, z]); K.cyl(0.36, 0.36, 0.12, 10, '#d8c7b0', [x, y + 0.14, z]); }
    K.cyl(0.0, 0.24, 1.3, 8, DM, [x, 7.15, z]);
    K.cyl(0.02, 0.03, 0.35, 5, P.gold, [x, 7.95, z]);
  }
  // garden, fountain and cypresses
  K.cyl(0.6, 0.7, 0.3, 10, P.stone, [0, 0.15, 3.9]);
  K.cyl(0.5, 0.5, 0.31, 10, P.water, [0, 0.16, 3.9], 0, 1, 'w');
  for (const x of [-2.2, -1.2, 1.2, 2.2]) K.cyl(0, 0.26, 1.4, 6, P.dgreen, [x, 0.7, 4.4]);
  for (const [x, z] of [[-4.9, 0.0], [4.9, -0.2], [-4.4, 4.0], [4.4, 4.0]]) K.tree(x, z, 0.8);
  return K.build('hagiasophia');
}
