import { kit, P } from './kit.js';

export default function build(T) {
  const K = kit(T), OR = '#e0553a', OR2 = '#b9432e', ROAD = '#5d5866';
  K.plinth(6.2, '#4fb6dd', '#3b8fc0', 1.3, 0.75);
  K.terrain(6.2, 3, 28, (x, z) => 0.05 * Math.sin(x * 2 + z * 3), '#5cc0e4', 0.02);
  // green headlands at each end
  for (const [x, s] of [[-6.6, 1], [6.6, -1]]) {
    const col = (px, y, pz, n) => (n.y < 0.5 ? P.rock : y > 0.8 ? P.green : '#8fcc62');
    K.hill([[2.2, -0.05], [1.9, 1.2], [1.2, 2.4], [0, 2.8]], 10, 0.12, col, [x, 0, 0], [0.75, 1, 1.45], x);
  }
  const TX = 3.4, DY = 3.0, TOP = 10;
  // towers: twin legs with stepped setbacks and portal beams
  for (const tx of [-TX, TX]) {
    K.box(1.0, 0.8, 2.4, P.stone, [tx, 0.4, 0], 0, 0.08);
    for (const z of [-0.75, 0.75]) {
      K.box(0.5, 5.0, 0.56, OR, [tx, 3.0, z]);
      K.box(0.42, 3.2, 0.48, OR, [tx, 7.0, z]);
      K.box(0.34, 1.6, 0.4, OR, [tx, 9.3, z]);
      K.box(0.12, 4.5, 0.12, OR2, [tx + 0.24, 3.4, z]);
    }
    for (const [y, h] of [[DY - 0.35, 0.3], [5.6, 0.45], [7.6, 0.4], [9.0, 0.35], [TOP - 0.1, 0.3]]) K.box(0.4, h, 1.5, OR, [tx, y, 0]);
  }
  // deck + truss
  K.box(15.4, 0.22, 1.7, OR, [0, DY, 0]);
  K.box(15.4, 0.05, 1.3, ROAD, [0, DY + 0.13, 0]);
  K.box(15.4, 0.4, 0.06, OR2, [0, DY - 0.3, 0.8]); K.box(15.4, 0.4, 0.06, OR2, [0, DY - 0.3, -0.8]);
  for (let x = -7.4; x <= 7.4; x += 0.6) K.beam([x, DY - 0.5, 0.8], [x + 0.3, DY - 0.1, 0.8], 0.05, OR2);
  // main cables + suspenders
  const cy = (x) => (Math.abs(x) <= TX ? DY + 0.5 + (TOP - DY - 0.5) * (x / TX) ** 2
    : TOP - (TOP - DY - 0.3) * ((Math.abs(x) - TX) / (7.6 - TX)) ** 1.2);
  for (const z of [-0.82, 0.82]) {
    const xs = []; for (let x = -7.6; x <= 7.61; x += 0.4) xs.push(+x.toFixed(2));
    for (let i = 0; i < xs.length - 1; i++) K.beam([xs[i], cy(xs[i]), z], [xs[i + 1], cy(xs[i + 1]), z], 0.09, OR);
    for (const x of xs) if (Math.abs(Math.abs(x) - TX) > 0.2 && cy(x) - DY > 0.3) K.beam([x, cy(x), z], [x, DY + 0.1, z], 0.03, OR2);
  }
  // tiny traffic and a sailboat
  [[-4.6, 0.3, P.yellow], [-1.2, -0.3, P.blue], [1.8, 0.3, P.white], [5.0, -0.3, P.red]].forEach(([x, z, c]) => K.box(0.4, 0.16, 0.22, c, [x, DY + 0.23, z], 0, 0.05));
  K.box(0.9, 0.18, 0.32, P.white, [1.6, 0.12, 3.0], [0, 0.3, 0], 0.07);
  K.add(new T.ConeGeometry(0.32, 1.0, 3), P.white, [1.6, 0.7, 3.0], [0, 0.3, 0], [1, 1, 0.12]);
  K.cloud(-1.6, 1.0, -2.2, 0.9); K.cloud(5.2, 1.4, 2.4, 0.7);
  return K.build('goldengate');
}
