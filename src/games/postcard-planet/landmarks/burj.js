import { kit, P } from './kit.js';

// Burj Khalifa: a Y-plan tower whose three wings step back in a spiral to a needle spire, fountain lake at its foot
export default function build(T) {
  const K = kit(T), G1 = '#d3dde8', G2 = '#9fb6cf', ST = '#e9e2d4';
  K.plinth(6.2, P.sand, '#c99a5e');
  // the fountain lake and promenade
  K.cyl(4.0, 4.0, 0.1, 24, ST, [0, 0.05, 3.2], 0, [1.4, 1, 0.5]);
  K.cyl(3.7, 3.7, 0.12, 24, '#3fa9d6', [0, 0.06, 3.2], 0, [1.4, 1, 0.45], 'w');
  for (let i = 0; i < 9; i++) { const x = -3.6 + i * 0.9, h = 0.5 + 0.45 * Math.sin(i * 1.3) ** 2; K.cyl(0.03, 0.08, h, 5, '#e8f8ff', [x, 0.12 + h / 2, 3.25 + Math.sin(i) * 0.25], 0, 1, 'w'); }
  // podium
  K.cyl(1.9, 2.1, 0.7, 12, ST, [0, 0.35, -0.6]);
  const CZ = -0.6, TH = 0.95;
  // three wings, each stepping back at staggered heights (the spiral setbacks)
  const lens = [2.3, 2.05, 1.8, 1.55, 1.3, 1.05, 0.8, 0.55];
  for (let k = 0; k < 3; k++) {
    const a = (k * 2 * Math.PI) / 3, s = Math.sin(a), c = Math.cos(a);
    let y = 0.7;
    lens.forEach((L, i) => {
      const h = TH + (i === 0 ? k * 0.32 : 0);
      K.box(0.95, h, L, i % 2 ? G2 : G1, [s * L / 2, y + h / 2, CZ + c * L / 2], [0, a, 0], 0.08);
      K.cyl(0.475, 0.475, h, 8, i % 2 ? G2 : G1, [s * L, y + h / 2, CZ + c * L]);
      y += h;
    });
  }
  // central core and spire
  K.cyl(0.62, 0.72, 8.6, 9, G1, [0, 0.7 + 4.3, CZ]);
  K.cyl(0.45, 0.6, 1.2, 9, G2, [0, 9.9, CZ]);
  K.cyl(0.3, 0.45, 0.9, 9, G1, [0, 10.95, CZ]);
  K.cyl(0.02, 0.3, 2.6, 8, '#e8eef4', [0, 12.7, CZ]);
  // low-rise neighbours and palms
  for (const [x, z, h] of [[-4.6, -2.4, 1.6], [4.4, -2.8, 2.0], [-4.9, 0.4, 1.0], [4.9, 0.2, 1.2]]) K.box(1.3, h, 1.3, '#efe4cc', [x, h / 2, z], 0, 0.06);
  for (const [x, z] of [[-2.6, 1.6], [2.6, 1.6], [-5.3, 2.3], [5.3, 2.3], [-1.6, 5.2], [1.6, 5.2]]) {
    K.cyl(0.06, 0.09, 1.5, 5, P.wood, [x, 0.75, z]);
    for (let i = 0; i < 6; i++) { const b = i * 1.047; K.box(0.75, 0.05, 0.2, P.green, [x + Math.sin(b) * 0.33, 1.5, z + Math.cos(b) * 0.33], [0, b + Math.PI / 2, -0.35]); }
  }
  return K.build('burj');
}
