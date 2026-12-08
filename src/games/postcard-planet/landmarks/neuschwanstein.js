import { kit, P } from './kit.js';

// Neuschwanstein: a white fairy-tale castle with slate-blue turrets on a forested crag in the Alps
export default function build(T) {
  const K = kit(T), WH = '#f6f2ea', WH2 = '#e2dccf', SL = '#4f6a9a', BR = '#cf8a62', WIN = '#3d4f86';
  K.plinth(6.2, P.green, P.dirt);
  // rocky crag
  K.hill([[5.6, -0.05], [5.0, 0.8], [4.2, 1.6], [3.4, 2.0], [0, 2.2]], 12, 0.2, (x, y, z, n) => (n.y < 0.55 ? '#9a94a8' : P.green), [0, 0, -0.6], [1, 1, 0.85], 2);
  const B = 2.05;
  const gable = (x, y, z, w, d, h, rot = 0) => { const m = K.mark(); K.add(new T.CylinderGeometry(0.5, 0.5, w, 3), SL, [0, y + h * 0.25, 0], [-Math.PI / 2, 0, Math.PI / 2], [d * 1.16, 1, h * 1.33]); K.since(m, (g) => { g.rotateY(rot); g.translate(x, 0, z); }); };
  const turret = (x, z, r, h, y0 = B, cap = 1.6) => {
    K.cyl(r, r * 1.05, h, 10, WH, [x, y0 + h / 2, z]);
    K.cyl(r * 1.2, r * 1.2, 0.14, 10, WH2, [x, y0 + h, z]);
    K.cyl(0, r * 1.25, cap, 10, SL, [x, y0 + h + cap / 2 + 0.07, z]);
    K.cyl(0.015, 0.03, 0.4, 4, P.gold, [x, y0 + h + cap + 0.25, z]);
  };
  const windows = (x0, x1, y, z, n, rot = 0) => { for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / n; K.box(0.16, 0.36, 0.04, WIN, [x, y, z], [0, rot, 0]); } };
  // Palas: the tall main hall with a steep gabled roof
  K.box(4.6, 4.2, 1.9, WH, [-0.4, B + 2.1, -1.4], 0, 0.04);
  gable(-0.4, B + 4.2, -1.4, 4.6, 1.9, 1.5);
  for (const y of [B + 1.0, B + 2.1, B + 3.2]) windows(-2.4, 1.6, y, -0.43, 7);
  K.box(1.0, 1.0, 0.4, WH, [-0.4, B + 4.7, -0.5]); gable(-0.4, B + 5.2, -0.5, 1.0, 0.6, 0.6, Math.PI / 2);
  // tall slender stair tower and the big round keep-like tower
  turret(2.3, -1.5, 0.45, 6.2, B, 1.4);
  turret(-2.9, -1.3, 0.55, 4.6, B, 1.6);
  turret(-2.4, -2.3, 0.3, 5.2, B, 1.1);
  // lower wing and courtyard buildings
  K.box(3.0, 2.2, 1.6, WH, [1.4, B + 1.1, 0.6], 0, 0.04); gable(1.4, B + 2.2, 0.6, 3.0, 1.6, 1.0);
  windows(0.1, 2.7, B + 1.2, 1.42, 4);
  turret(3.1, 1.2, 0.32, 3.0, B, 1.0);
  // red-brick gatehouse in front
  K.box(2.6, 1.8, 1.2, BR, [-1.4, B + 0.9, 1.2], 0, 0.04);
  for (let x = -2.6; x <= -0.2; x += 0.4) K.box(0.22, 0.25, 1.2, BR, [x, B + 1.92, 1.2]);
  K.box(0.6, 0.9, 0.05, '#4a3f58', [-1.4, B + 0.45, 1.81]);
  turret(-2.7, 1.3, 0.35, 2.4, B, 0.9); turret(-0.1, 1.3, 0.35, 2.4, B, 0.9);
  // curtain walls
  K.box(6.4, 0.7, 0.3, WH2, [0, B + 0.35, 2.0]);
  // pine forest on the slopes
  for (const [x, z, s] of [[-4.6, 2.6, 1.1], [-5.1, 0.6, 1.0], [4.8, 2.4, 1.1], [5.0, 0.2, 0.9], [-3.6, 3.9, 0.9], [3.6, 3.8, 1.0], [-4.4, -2.8, 1.0], [4.4, -2.6, 1.0], [-1.6, 4.6, 0.8], [1.8, 4.5, 0.85]]) K.pine(x, z, s, P.dgreen, Math.max(0, 2.0 - Math.hypot(x / 5.6, z / 4.8) * 2.2) + 0.0);
  K.cloud(4.2, 7.2, -2.2, 0.8);
  return K.build('neuschwanstein');
}
