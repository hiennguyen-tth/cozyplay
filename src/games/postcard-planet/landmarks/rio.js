import { kit, P, noise } from './kit.js';

export default function build(T) {
  const K = kit(T), SOAP = '#f1ece2', SOAP2 = '#d9d2c6';
  K.plinth(6.2, P.grass);
  // Corcovado: steep granite peak with jungle slopes
  const col = (x, y, z, n) => (n.y < 0.45 && y > 1.2 ? (noise(x * 3, y, z * 3) > 0.2 ? P.drock : P.rock)
    : noise(x * 2, y * 2, z * 2) > 0.1 ? P.dgreen : P.green);
  K.hill([[5.6, -0.05], [4.8, 0.5], [3.6, 1.4], [2.5, 2.8], [1.7, 4.3], [1.15, 5.4], [0.95, 5.75], [0, 5.8]], 18, 0.12, col, [0, 0, -0.4], [1, 1, 0.9], 1.7);
  // little Sugarloaf by the bay
  K.hill([[1.5, -0.05], [1.35, 1.2], [0.9, 2.3], [0.4, 2.8], [0, 2.85]], 10, 0.06, col, [4.3, 0, 2.6], 1, 4);
  K.cyl(1.7, 1.7, 0.05, 14, P.water, [-2.9, 0.01, 3.0], 0, [1, 1, 0.8], 'w');
  // summit platform + pedestal
  K.cyl(1.05, 1.0, 0.3, 10, P.cream, [0, 5.75, -0.4]);
  K.box(0.75, 0.85, 0.75, SOAP2, [0, 6.32, -0.4], 0, 0.04);
  // the statue, arms wide open
  const y0 = 6.74, z0 = -0.4;
  K.lathe([[0, 0], [0.5, 0], [0.42, 0.7], [0.36, 1.6], [0.44, 2.15], [0.3, 2.42], [0, 2.46]], 10, SOAP, [0, y0, z0]);
  for (let i = 0; i < 4; i++) K.beam([-0.27 + i * 0.18, y0 + 0.05, z0 + 0.42], [-0.18 + i * 0.12, y0 + 1.6, z0 + 0.32], 0.06, SOAP2);
  K.add(new T.BoxGeometry(3.4, 0.24, 0.24), SOAP, [0, y0 + 2.2, z0]);
  for (const d of [-1, 1]) {
    const sl = new T.Shape(); sl.moveTo(0, 0); sl.lineTo(1.2, 0.05); sl.lineTo(0.35, -0.75); sl.closePath();
    K.ext(sl, 0.12, SOAP2, [d * 0.3, y0 + 2.12, z0 - 0.06], [0, 0, 0], [d, 1, 1]);
    K.box(0.14, 0.18, 0.16, SOAP, [d * 1.75, y0 + 2.2, z0], 0, 0.04);
  }
  K.cyl(0.11, 0.13, 0.2, 6, SOAP, [0, y0 + 2.52, z0]);
  K.sph(0.23, 8, 6, SOAP, [0, y0 + 2.78, z0], [0.95, 1.1, 1]);
  // jungle trees on the slopes
  for (const [x, z, y] of [[-3.8, 2.6, 0.3], [-2.4, 3.6, 0.3], [-4.6, 0.2, 0.2], [2.2, 3.8, 0.3], [0.3, 4.5, 0.2], [3.4, -2.4, 0.9], [-1.6, -3.6, 1.4]]) K.tree(x, z, 0.75, P.dgreen, y - 0.2);
  return K.build('rio');
}
