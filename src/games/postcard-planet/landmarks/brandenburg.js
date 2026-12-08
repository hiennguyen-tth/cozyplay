import { kit, P } from './kit.js';

// Brandenburg Gate, Berlin: twelve Doric columns, five passages, and the Quadriga on top
export default function build(T) {
  const K = kit(T), SS = '#e8d8b0', SS2 = '#cdbb8f', CU = '#5fa892';
  K.plinth();
  K.pad(5.9, '#ddd3c0');
  // base and columns (two rows of six)
  K.box(8.4, 0.3, 2.6, SS2, [0, 0.15, 0]);
  const xs = [-3.7, -2.25, -0.75, 0.75, 2.25, 3.7];
  for (const z of [-0.95, 0.95]) for (const x of xs) {
    K.cyl(0.26, 0.3, 4.2, 12, SS, [x, 2.4, z]);
    K.box(0.7, 0.18, 0.7, SS2, [x, 4.58, z]);
  }
  // walls between the outer passages
  for (const x of [-2.95, 2.95]) K.box(0.2, 3.9, 1.7, SS2, [x, 2.25, 0]);
  // entablature with triglyphs + stepped attic
  K.box(8.6, 0.8, 2.7, SS, [0, 5.07, 0], 0, 0.03);
  for (let x = -4.0; x <= 4.01; x += 0.5) K.box(0.18, 0.45, 0.04, SS2, [x, 5.1, 1.36]);
  K.box(8.8, 0.14, 2.9, SS2, [0, 5.54, 0]);
  K.box(6.2, 0.8, 2.2, SS, [0, 6.0, 0]);
  K.box(4.6, 0.9, 1.8, SS, [0, 6.8, 0]);
  K.box(4.0, 0.5, 0.05, SS2, [0, 6.1, 1.11]);
  // Quadriga: goddess in a chariot pulled by four horses
  const q = K.mark();
  for (const x of [-0.75, -0.25, 0.25, 0.75]) {
    K.box(0.32, 0.38, 0.9, CU, [x, 0.75, 0.25], 0, 0.1);
    for (const [dx, dz] of [[-0.09, -0.05], [0.09, -0.05], [-0.09, 0.55], [0.09, 0.55]]) K.box(0.08, 0.6, 0.08, CU, [x + dx, 0.3, dz]);
    K.beam([x, 0.9, 0.6], [x, 1.35, 0.85], 0.17, CU);
    K.box(0.15, 0.18, 0.4, CU, [x, 1.38, 1.0], [0.3, 0, 0]);
  }
  K.box(1.1, 0.55, 0.6, CU, [0, 0.55, -0.45], 0, 0.06);
  K.cyl(0.24, 0.2, 0.7, 7, CU, [0, 1.15, -0.45]);
  K.sph(0.15, 7, 5, CU, [0, 1.62, -0.45]);
  K.box(0.04, 1.6, 0.04, CU, [0.3, 1.5, -0.35]);
  K.box(0.3, 0.3, 0.05, CU, [0.3, 2.3, -0.35]);
  for (const d of [-1, 1]) K.box(0.5, 0.6, 0.05, CU, [d * 0.3, 1.35, -0.62], [0, 0, d * 0.5]);
  K.since(q, (g) => { g.scale(1.15, 1.15, 1.15); g.translate(0, 7.25, 0); });
  // small side pavilions
  for (const d of [-1, 1]) {
    K.box(1.3, 2.6, 2.0, SS, [d * 5.2, 1.3, -0.3], 0, 0.04);
    for (const z of [0.5]) for (const k of [-0.35, 0.35]) K.cyl(0.13, 0.15, 2.3, 8, SS, [d * 5.2 + k, 1.15, z + 0.3]);
    K.add(new T.CylinderGeometry(0.5, 0.5, 2.2, 3), SS2, [d * 5.2, 2.85, -0.2], [0, 0, 0], [1.6, 1, 0.5]);
  }
  for (const [x, z] of [[-4.2, 3.2], [-2.4, 3.9], [2.4, 3.9], [4.2, 3.2], [-4.4, -2.8], [4.4, -2.8]]) K.tree(x, z, 0.75);
  return K.build('brandenburg');
}
