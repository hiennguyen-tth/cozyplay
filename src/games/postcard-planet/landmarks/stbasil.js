import { kit, P } from './kit.js';

// St Basil's Cathedral, Moscow: a red-brick cluster of chapels crowned with swirling, striped onion domes
export default function build(T) {
  const K = kit(T), BR = '#c9503e', BR2 = '#a83e32', WT = '#f4ecdc', G = P.gold;
  K.plinth();
  K.pad(5.9, '#b9aea0');
  // brick platform with a white arcade
  K.box(6.4, 1.2, 6.0, BR, [0, 0.6, -0.4], 0, 0.06);
  K.box(6.6, 0.12, 6.2, WT, [0, 1.2, -0.4]);
  for (let i = 0; i < 9; i++) { const x = -2.8 + i * 0.7; K.box(0.36, 0.6, 0.04, WT, [x, 0.55, 2.62]); K.cyl(0.18, 0.18, 0.04, 8, WT, [x, 0.85, 2.62], [Math.PI / 2, 0, 0]); }
  // swirling onion dome: spiral stripes from the angle around its own centre
  const onion = (x, z, y, s, c1, c2, twist = 4) => {
    const col = (px, py, pz) => (Math.floor(Math.atan2(px - x, pz - z) / (Math.PI / 6) + (py - y) * twist / s) % 2 ? c1 : c2);
    K.lathe([[0, 0], [0.5, 0.04], [0.74, 0.32], [0.72, 0.62], [0.48, 0.95], [0.2, 1.2], [0.07, 1.36], [0, 1.45]], 12, col, [x, y, z], s, 's');
    K.cyl(0.02, 0.04, 0.5 * s, 5, G, [x, y + 1.6 * s, z]);
    K.box(0.3 * s, 0.04, 0.04, G, [x, y + 1.62 * s, z]);
  };
  const chapel = (x, z, r, h, s, c1, c2) => {
    K.cyl(r, r * 1.08, h, 8, BR, [x, 1.2 + h / 2, z]);
    for (let k = 0; k < 3; k++) K.cyl(r * 1.1, r * 1.1, 0.1, 8, WT, [x, 1.2 + h * (0.35 + k * 0.3), z]);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; K.cyl(0, 0.16, 0.36, 4, WT, [x + Math.sin(a) * r * 0.85, 1.2 + h + 0.15, z + Math.cos(a) * r * 0.85]); }
    K.cyl(r * 0.62, r * 0.7, 0.45, 10, BR2, [x, 1.2 + h + 0.22, z]);
    onion(x, z, 1.2 + h + 0.42, s, c1, c2);
  };
  // central tower with its tent roof
  K.cyl(0.95, 1.05, 4.6, 8, BR, [0, 1.2 + 2.3, -0.4]);
  for (const y of [2.4, 3.6, 4.9]) K.cyl(1.07, 1.07, 0.12, 8, WT, [0, y, -0.4]);
  K.cyl(0.62, 1.0, 3.0, 8, (px, py) => (Math.floor(py * 2.6) % 2 ? '#e7c35a' : '#4aa07a'), [0, 7.3, -0.4]);
  K.cyl(0.3, 0.42, 0.4, 8, BR2, [0, 8.95, -0.4]);
  onion(0, -0.4, 9.12, 0.55, G, '#f6d36a', 2);
  // eight chapels: four big, four small, every dome different
  const big = [[0, 1.85, '#e4503f', '#3fa36a'], [2.15, -0.4, '#3b7fe0', '#fbf6ec'], [0, -2.65, '#f5cf55', '#e4503f'], [-2.15, -0.4, '#3fa36a', '#f5cf55']];
  big.forEach(([x, z, a, b]) => chapel(x, z, 0.62, 2.9, 0.85, a, b));
  const small = [[1.6, 1.25, '#e4503f', '#f5cf55'], [1.6, -2.05, '#3fa36a', '#fbf6ec'], [-1.6, -2.05, '#3b7fe0', '#f5cf55'], [-1.6, 1.25, '#e4503f', '#fbf6ec']];
  small.forEach(([x, z, a, b]) => chapel(x, z, 0.45, 1.9, 0.6, a, b));
  // little bell tower on the corner
  K.box(0.8, 3.4, 0.8, BR, [3.6, 1.7, 2.0], 0, 0.04);
  K.cyl(0, 0.55, 1.2, 4, '#3fa36a', [3.6, 4.0, 2.0], [0, Math.PI / 4, 0]);
  onion(3.6, 2.0, 4.6, 0.35, G, '#f6d36a', 2);
  // a stretch of red crenellated wall behind
  K.box(7.6, 1.6, 0.5, BR2, [0, 0.8, -4.6]);
  for (let x = -3.6; x <= 3.6; x += 0.55) K.cyl(0, 0.18, 0.4, 4, BR2, [x, 1.8, -4.6]);
  for (const [x, z] of [[-4.6, 2.8], [4.8, -1.6], [-4.8, -1.8]]) K.pine(x, z, 0.9);
  return K.build('stbasil');
}
