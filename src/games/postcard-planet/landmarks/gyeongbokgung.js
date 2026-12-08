import { kit, P } from './kit.js';

// Gyeongbokgung, Seoul: the throne hall on a two-tier stone terrace with double curved roofs, mountain behind
export default function build(T) {
  const K = kit(T), GR = '#d9d3c4', TILE = '#5b5f6c', RED = '#b8453a', DAN = '#3f9a8a', WALL = '#efe2c6';
  K.plinth();
  // Bugaksan mountain behind
  K.hill([[3.6, -0.05], [3.0, 1.8], [1.8, 3.8], [0.7, 5.0], [0, 5.3]], 12, 0.22,
    (x, y, z, n) => (n.y < 0.45 || y > 4.4 ? '#a49aa8' : y > 2.6 ? P.dgreen : P.green), [1.2, 0, -5.6], [1.5, 1, 0.42], 2);
  // stone courtyard and two-tier terrace with balustrades
  K.box(9.0, 0.08, 8.0, '#e8e2d2', [0, 0.04, 0.6]);
  const terrace = (w, d, y, h) => {
    K.box(w, h, d, GR, [0, y + h / 2, -0.6], 0, 0.04);
    for (let x = -w / 2; x <= w / 2 + 0.01; x += 0.5) for (const z of [-0.6 - d / 2, -0.6 + d / 2]) K.box(0.08, 0.32, 0.08, '#c9c2b0', [x, y + h + 0.16, z]);
    for (let z = -d / 2; z <= d / 2 + 0.01; z += 0.5) for (const x of [-w / 2, w / 2]) K.box(0.08, 0.32, 0.08, '#c9c2b0', [x, y + h + 0.16, -0.6 + z]);
    for (const z of [-0.6 - d / 2, -0.6 + d / 2]) K.box(w, 0.05, 0.06, '#c9c2b0', [0, y + h + 0.3, z]);
    K.box(1.2, h + 0.02, 0.8, '#cfc8b6', [0, y + h / 2, -0.6 + d / 2 + 0.3], [-0.35, 0, 0]);
  };
  terrace(7.6, 5.8, 0, 0.55);
  terrace(6.2, 4.6, 0.55, 0.55);
  // curved hip roof: concave lathe with 4 sides, stretched to a rectangle
  const roof = (y, sx, sz, h) => {
    K.lathe([[1.0, 0], [0.9, 0.12], [0.68, 0.38], [0.38, 0.75], [0, 0.95]], 4, TILE, [0, y, -0.6], [sx, h, sz], 'm', [0, Math.PI / 4, 0]);
    K.box(sx * 0.8, 0.14, 0.14, '#3f424c', [0, y + h * 0.86, -0.6]);
    K.box(sx * 1.3, 0.12, sz * 1.3, DAN, [0, y - 0.04, -0.6]);
  };
  const B = 1.1;
  // ground storey: red columns, lattice doors
  K.box(4.4, 1.5, 2.6, WALL, [0, B + 0.75, -0.6]);
  for (let i = 0; i < 6; i++) { const x = -2.25 + i * 0.9; for (const z of [-0.6 - 1.4, -0.6 + 1.4]) K.cyl(0.1, 0.1, 1.6, 6, RED, [x, B + 0.8, z]); }
  for (const x of [-1.35, -0.45, 0.45, 1.35]) K.box(0.75, 1.1, 0.05, RED, [x, B + 0.7, 0.72]);
  roof(B + 1.6, 3.8, 2.6, 1.3);
  // upper storey
  K.box(3.4, 0.9, 1.8, WALL, [0, B + 2.55, -0.6]);
  for (let i = 0; i < 5; i++) K.cyl(0.08, 0.08, 0.9, 6, RED, [-1.6 + i * 0.8, B + 2.55, 0.32]);
  for (const x of [-1.2, -0.4, 0.4, 1.2]) K.box(0.6, 0.5, 0.05, DAN, [x, B + 2.6, 0.31]);
  roof(B + 3.0, 3.2, 2.1, 1.55);
  // gate pavilion and stone lanterns in the courtyard
  K.box(2.6, 1.0, 0.8, WALL, [0, 0.5, 4.5]);
  K.box(0.9, 0.8, 0.82, RED, [0, 0.4, 4.5]);
  K.lathe([[1.0, 0], [0.9, 0.12], [0.68, 0.38], [0.38, 0.75], [0, 0.95]], 4, TILE, [0, 1.0, 4.5], [2.1, 0.8, 0.85], 'm', [0, Math.PI / 4, 0]);
  K.box(3.2, 0.1, 1.2, DAN, [0, 0.98, 4.5]);
  for (const x of [-2.6, 2.6]) { K.box(0.3, 0.6, 0.3, '#c9c2b0', [x, 0.3, 3.2]); K.cyl(0, 0.3, 0.3, 4, '#c9c2b0', [x, 0.75, 3.2], [0, Math.PI / 4, 0]); }
  for (const [x, z] of [[-4.8, 2.4], [4.8, 2.2], [-5.0, -1.4], [5.0, -1.6], [-3.4, 4.9], [3.4, 5.0]]) K.pine(x, z, 1.0, '#4f9a5a');
  return K.build('gyeongbokgung');
}
