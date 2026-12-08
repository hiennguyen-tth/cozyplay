import { kit, P } from './kit.js';

// Sagrada Família, Barcelona: a forest of beehive spires with colourful mosaic finials — and its famous cranes
export default function build(T) {
  const K = kit(T), ST = '#d6b98c', ST2 = '#bf9f72', DK = '#6a5040', CR = '#f2c33c';
  K.plinth();
  K.pad(5.8, '#e8dcc4');
  // nave and apse
  K.box(3.6, 3.4, 6.0, ST, [0, 1.7, -0.8], 0, 0.06);
  K.add(new T.CylinderGeometry(0.5, 0.5, 6.0, 3), ST2, [0, 3.9, -0.8], [-Math.PI / 2, Math.PI / 2, Math.PI / 2], [3.4, 1, 1.4]);
  K.cyl(1.9, 2.0, 3.2, 10, ST, [0, 1.6, -3.9], 0, 1);
  for (let i = 0; i < 5; i++) { const z = -3.0 + i * 1.1; for (const d of [-1, 1]) { K.box(0.04, 1.6, 0.4, '#5a7fb0', [d * 1.81, 1.9, z], 0, 0, 'w'); K.cyl(0, 0.18, 0.7, 4, ST2, [d * 1.75, 3.7, z]); } }
  // beehive spire: lathe with banded stone and a mosaic finial
  const spire = (x, z, h, r, fin) => {
    const pts = [[r, 0], [r * 0.98, h * 0.45], [r * 0.86, h * 0.68], [r * 0.6, h * 0.84], [r * 0.3, h * 0.95], [0, h]];
    K.lathe(pts, 10, (px, py) => (Math.floor(py / 0.55) % 2 ? ST : ST2), [x, 0, z]);
    for (let y = 1.0; y < h * 0.7; y += 0.9) K.box(0.08, 0.4, 0.05, DK, [x, y, z + r + 0.01]);
    K.ico(r * 0.42, fin, [x, h + r * 0.25, z], 1, 0);
    for (const a of [0, 1.57, 3.14, 4.71]) K.sph(r * 0.16, 6, 4, P.white, [x + Math.sin(a) * r * 0.35, h + r * 0.3, z + Math.cos(a) * r * 0.35]);
  };
  // Nativity facade: four bell towers + portal
  [[-1.65, 7.0, P.red], [-0.6, 7.8, P.yellow], [0.6, 7.8, P.yellow], [1.65, 7.0, P.red]].forEach(([x, h, c]) => spire(x, 2.4, h, 0.5, c));
  K.box(3.0, 2.6, 0.5, ST2, [0, 1.3, 2.45]);
  K.add(new T.CylinderGeometry(0.5, 0.5, 0.6, 3), ST, [0, 3.1, 2.45], [0, 0, 0], [1.6, 1, 1.4]);
  K.box(0.8, 1.6, 0.05, DK, [0, 0.8, 2.72]);
  // central towers: Jesus (tallest), Mary and the four evangelists
  spire(0, -1.0, 10.2, 0.8, '#fbf6ec');
  K.box(0.12, 0.9, 0.12, P.white, [0, 11.0, -1.0]); K.box(0.7, 0.12, 0.12, P.white, [0, 11.05, -1.0]); K.box(0.12, 0.12, 0.7, P.white, [0, 11.05, -1.0]);
  for (const [dx, dz] of [[-1, 0.5], [1, 0.5], [-1, -2.5], [1, -2.5]]) spire(dx * 1.35, dz, 8.4, 0.5, P.orange);
  spire(0, -3.9, 9.0, 0.6, '#9fd0ff');
  // tower crane
  K.box(0.3, 9.5, 0.3, CR, [3.3, 4.75, -2.6]);
  for (let y = 0.6; y < 9.4; y += 0.6) K.box(0.34, 0.04, 0.34, '#c99a24', [3.3, y, -2.6]);
  K.box(6.0, 0.24, 0.24, CR, [2.5, 9.6, -2.6]);
  K.box(0.6, 0.5, 0.5, '#5a5e6a', [0.0, 9.6, -2.6]);
  K.box(0.4, 0.4, 0.4, '#3fb7a8', [3.3, 9.85, -2.6]);
  K.beam([3.3, 10.4, -2.6], [5.4, 9.7, -2.6], 0.03, '#5a5e6a'); K.beam([3.3, 10.4, -2.6], [0.2, 9.7, -2.6], 0.03, '#5a5e6a');
  K.box(0.02, 2.4, 0.02, '#3d3550', [5.2, 8.3, -2.6]); K.box(0.5, 0.25, 0.3, P.orange, [5.2, 7.0, -2.6]);
  for (const [x, z] of [[-4.6, 2.8], [4.6, 3.0], [-4.8, -2.0], [-3.4, 4.8], [3.2, 4.8]]) K.tree(x, z, 0.8);
  return K.build('sagrada');
}
