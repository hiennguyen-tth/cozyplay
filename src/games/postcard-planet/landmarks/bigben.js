import { kit, P } from './kit.js';

export default function build(T) {
  const K = kit(T), ST = '#e8c98e', RIB = '#cfa565', SL = '#55658f', G = P.gold, D = '#3b3350';
  K.plinth();
  K.box(8.4, 0.04, 1.4, P.cream, [0, 0.02, 3.6]);
  // tower shaft with ribs and string courses
  K.box(1.9, 5.6, 1.9, ST, [0, 2.8, 0]);
  K.box(2.15, 0.5, 2.15, RIB, [0, 0.25, 0], 0, 0.04);
  for (let f = 0; f < 4; f++) {
    const r = (f * Math.PI) / 2, s = Math.sin(r), c = Math.cos(r);
    for (const k of [-0.62, -0.2, 0.2, 0.62]) K.box(0.11, 5.1, 0.08, RIB, [s * 0.97 + c * k, 2.95, c * 0.97 - s * k], [0, r, 0]);
    for (const y of [1.4, 2.6, 3.8]) for (const k of [-0.41, 0, 0.41]) K.box(0.14, 0.5, 0.06, D, [s * 0.99 + c * k, y, c * 0.99 - s * k], [0, r, 0]);
    // clock face
    const cp = (d) => [s * d, 6.35, c * d];
    K.box(2.3, 2.1, 0.08, RIB, cp(1.12), [0, r, 0]);
    K.add(new T.CylinderGeometry(0.78, 0.78, 0.08, 18), G, cp(1.17), [Math.PI / 2, 0, -r], 1);
    K.add(new T.CylinderGeometry(0.68, 0.68, 0.08, 18), '#fff4d6', cp(1.21), [Math.PI / 2, 0, -r], 1, 'g');
    K.box(0.08, 0.5, 0.04, D, [s * 1.27 + c * 0.0, 6.55, c * 1.27], [0, r, 0]);
    K.box(0.34, 0.07, 0.04, D, [s * 1.27 + c * 0.17, 6.35, c * 1.27 - s * 0.17], [0, r, 0]);
    for (const k of [-1, 1]) K.cyl(0, 0.1, 0.4, 4, G, [s * 1.1 + c * k * 1.08, 7.6, c * 1.1 - s * k * 1.08]);
    // belfry arches
    for (const k of [-0.45, 0, 0.45]) K.box(0.26, 0.6, 0.05, D, [s * 0.96 + c * k, 7.95, c * 0.96 - s * k], [0, r, 0]);
  }
  K.box(2.35, 2.2, 2.35, ST, [0, 6.35, 0]);
  K.box(2.5, 0.18, 2.5, RIB, [0, 7.5, 0]);
  K.box(1.85, 0.9, 1.85, ST, [0, 8, 0]);
  K.box(2.0, 0.12, 2.0, G, [0, 8.48, 0]);
  // slate spire with gold pinnacles
  K.cyl(0, 1.38, 1.7, 4, SL, [0, 9.35, 0], [0, Math.PI / 4, 0]);
  K.box(0.36, 0.42, 0.36, SL, [0, 10.15, 0]);
  K.cyl(0, 0.08, 0.8, 6, G, [0, 10.7, 0]);
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) K.cyl(0, 0.11, 0.7, 4, G, [x * 0.92, 8.8, z * 0.92]);
  // a sliver of the gothic palace
  K.box(4.2, 2.4, 2.2, ST, [3.3, 1.2, -1.4], 0, 0.04);
  K.add(new T.CylinderGeometry(0.75, 0.75, 4.3, 3), SL, [3.3, 2.75, -1.4], [-Math.PI / 2, 0, Math.PI / 2], [1.7, 1, 1]);
  for (let i = 0; i < 6; i++) {
    const x = 1.6 + i * 0.68;
    K.cyl(0, 0.08, 0.6, 4, G, [x, 2.7, -0.3]);
    for (const y of [0.7, 1.6]) K.box(0.18, 0.5, 0.05, D, [x + 0.34, y, -0.28]);
  }
  for (const [x, z] of [[-3.6, 1.6], [-4.4, -1.4], [-2.4, -4.2], [4.6, 2.2]]) K.tree(x, z, 0.85);
  return K.build('bigben');
}
