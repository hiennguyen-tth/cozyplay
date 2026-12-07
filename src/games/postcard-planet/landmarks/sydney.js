import { kit, P } from './kit.js';

export default function build(T) {
  const K = kit(T), POD = '#e0a77c', POD2 = '#c98a62';
  K.plinth(6.2, '#4fb6dd', '#3b8fc0');
  K.terrain(6.2, 4, 28, (x, z) => 0.05 * Math.sin(x * 2 + z * 3), '#5cc0e4', 0.02);
  // granite podium with the grand stairs at the back
  K.box(7.4, 0.9, 4.6, POD, [-0.3, 0.45, -0.4], 0, 0.08);
  for (let i = 0; i < 4; i++) K.box(3.6, 0.22 * (4 - i), 0.35, POD2, [-1.4, 0.11 * (4 - i), -2.85 - i * 0.35]);
  K.box(7.6, 0.08, 4.8, POD2, [-0.3, 0.92, -0.4]);
  // a shell: a lune cut from a sphere, tip pointing toward the harbour (+X)
  const tile = (x, y, z) => ((Math.round(x * 4) + Math.round(y * 4) + Math.round(z * 4)) % 3 ? P.white : '#efe5cf');
  const shell = (x, z, s, dir = 1, lean = 0.35) => {
    const g = new T.SphereGeometry(4, 5, 7, Math.PI / 2 - 0.5, 1.0, 0, 1.25);
    g.translate(0, -4 * Math.cos(1.25), 0);
    g.rotateY(dir > 0 ? -Math.PI / 2 : Math.PI / 2); // spine runs back along -X (dir 1)
    
    K.add(g, tile, [x, 0.95, z], 0, s, 'd');
  };
  // concert hall row (larger) and theatre row (smaller), both facing +X
  [[-2.5, 0.72], [-0.8, 0.95], [1.3, 1.2]].forEach(([x, s]) => shell(x, -1.1, s));
  [[-2.2, 0.58], [-0.8, 0.76], [0.9, 0.95]].forEach(([x, s]) => shell(x, 1.0, s));
  shell(-3.4, -1.1, 0.45, -1); shell(-3.2, 1.0, 0.38, -1);
  shell(3.0, 1.2, 0.42); // little restaurant shell
  // halls under the shells, with bronze glass fronts
  for (const [z, w, x1] of [[-1.1, 2.4, 1.3], [1.0, 1.9, 0.9]]) {
    K.box(x1 + 3.0, 0.6, w * 0.7, POD2, [(x1 - 3.0) / 2, 1.2, z], 0, 0.05);
  }
  // boats and a ferry
  K.box(1.2, 0.3, 0.5, P.white, [3.0, 0.15, 4.1], [0, 0.4, 0], 0.08);
  K.box(0.6, 0.3, 0.4, P.yellow, [3.0, 0.45, 4.1], [0, 0.4, 0], 0.06);
  K.box(0.7, 0.18, 0.28, P.white, [-3.5, 0.1, 3.4], [0, -0.3, 0], 0.06);
  K.add(new T.ConeGeometry(0.3, 0.9, 3), P.white, [-3.5, 0.6, 3.4], [0, -0.3, 0], [1, 1, 0.15]);
  for (const [x, z] of [[-4.2, -3.2], [-3, -4.2]]) K.tree(x, z, 0.7, P.green, 0);
  K.cyl(1.8, 2.1, 0.25, 12, P.grass, [-3.4, 0.0, -3.4], 0, [1, 1, 0.8]);
  return K.build('sydney');
}
