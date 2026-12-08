import { kit, P, noise } from './kit.js';

// Potala Palace, Lhasa: white palace wings climbing the Red Hill with the crimson Red Palace and gold roofs on top
export default function build(T) {
  const K = kit(T), WH = '#f6f1e6', RD = '#a8342e', MR = '#6e2a2a', WIN = '#3a2f3a', G = P.gold;
  K.plinth(6.2, '#a9c46a', P.dirt);
  // the hill, rising toward the back
  K.hill([[6.0, -0.05], [5.4, 0.7], [4.2, 1.7], [2.6, 2.5], [0, 2.8]], 16, 0.12,
    (x, y, z, n) => (n.y < 0.5 ? '#9a8a78' : noise(x * 2, y, z * 2) > 0.3 ? '#8fb85a' : '#a9c46a'), [0, 0, -1.2], [1, 1, 0.75], 4);
  const windows = (cx, cy, cz, w, h, cols, rows, frame = WIN) => {
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = cx - w / 2 + (c + 0.5) * (w / cols), y = cy + (r + 0.5) * (h / rows);
      K.box(0.16, 0.26, 0.05, frame, [x, y, cz]);
    }
  };
  // stepped white wings (wide, battered blocks)
  const block = (x, y, z, w, h, d, col, cols, rows) => {
    K.box(w, h, d, col, [x, y + h / 2, z], 0, 0.05);
    K.box(w + 0.08, 0.14, d + 0.08, MR, [x, y + h - 0.07, z]);
    if (cols) windows(x, y + 0.15, z + d / 2 + 0.01, w * 0.92, h - 0.45, cols, rows);
  };
  block(0, 1.2, -0.2, 11.0, 1.6, 2.2, WH, 22, 2);
  block(-3.2, 2.8, -0.9, 4.2, 1.6, 2.0, WH, 8, 2);
  block(3.2, 2.8, -0.9, 4.2, 1.6, 2.0, WH, 8, 2);
  block(-3.0, 4.4, -1.3, 3.2, 1.3, 1.6, WH, 6, 2);
  block(3.0, 4.4, -1.3, 3.2, 1.3, 1.6, WH, 6, 2);
  // the Red Palace in the middle, taller and deeper
  block(0, 2.8, -1.1, 2.4, 1.6, 2.2, WH, 4, 2);
  block(0, 4.4, -1.4, 3.0, 2.6, 2.0, RD, 5, 3);
  K.box(2.6, 0.5, 0.06, WH, [0, 4.95, -0.37]);
  K.box(3.1, 0.35, 2.1, MR, [0, 7.15, -1.4]);
  // little gilded roofs on top
  const groof = (x, z, s) => {
    K.box(0.9 * s, 0.35 * s, 0.9 * s, RD, [x, 7.5 + 0.17 * s, z]);
    K.cyl(0, 0.85 * s, 0.6 * s, 4, G, [x, 7.5 + 0.35 * s + 0.3 * s, z], [0, Math.PI / 4, 0], [1, 1, 1]);
    K.cyl(0.02, 0.07, 0.4 * s, 5, G, [x, 7.5 + 1.15 * s, z]);
  };
  groof(-0.9, -1.4, 1); groof(0.9, -1.4, 1); groof(0, -1.9, 0.8);
  for (const d of [-1, 1]) K.cyl(0.08, 0.12, 0.45, 6, G, [d * 1.5, 7.55, -0.5]);
  // zig-zag stairways climbing the front of the hill
  const zig = [[-4.8, 0.1, 3.6], [-2.6, 0.7, 2.6], [-4.2, 1.2, 1.8]];
  for (let i = 0; i < zig.length - 1; i++) K.beam(zig[i], zig[i + 1], 0.32, WH);
  const zig2 = [[4.8, 0.1, 3.6], [2.6, 0.7, 2.6], [4.2, 1.2, 1.8]];
  for (let i = 0; i < zig2.length - 1; i++) K.beam(zig2[i], zig2[i + 1], 0.32, WH);
  // prayer-flag poles and willows at the foot
  for (const [x, z] of [[-5.3, 2.4], [5.2, 2.6]]) {
    K.cyl(0.04, 0.05, 2.2, 5, P.wood, [x, 1.1, z]);
    ['#3b7fe0', '#fbf6ec', '#e4503f', '#6cbf5e', '#f5cf55'].forEach((c, i) => K.box(0.25, 0.18, 0.02, c, [x + 0.35 + i * 0.3, 1.9 - i * 0.18, z], 0, 0, 'd'));
  }
  for (const [x, z] of [[-2.0, 5.2], [2.2, 5.0], [0, 5.6]]) K.tree(x, z, 0.8, '#7fbf5e');
  return K.build('potala');
}
