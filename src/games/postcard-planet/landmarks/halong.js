import { kit, P, noise } from './kit.js';

export default function build(T) {
  const K = kit(T), SAIL = '#e86a3a', HULL = '#8a5a3c';
  K.plinth(6.2, '#43c3b5', '#2f97b0');
  K.terrain(6.2, 4, 28, (x, z) => 0.05 * Math.sin(x * 2.5 + z * 2), '#55cfc0', 0.02);
  // limestone karst towers with jungle tops
  const karst = (x, z, r, h, seed, lean = 0) => {
    const m = K.mark();
    const col = (px, y, pz, n) => (n.y > 0.55 || (y > h * 0.55 && noise(px * 3, y * 2, pz * 3) > -0.1) ? (noise(px * 2, y, pz * 2) > 0 ? P.green : P.dgreen)
      : y < 0.35 ? '#8a8496' : noise(px * 4, y * 3, pz * 4) > 0.45 ? '#9fcf76' : '#c4bdcc');
    K.hill([[r * 0.7, -0.05], [r * 0.78, 0.3], [r * 0.95, h * 0.3], [r * 1.12, h * 0.68], [r, h * 0.86], [r * 0.6, h * 0.97], [0, h]], 7, 0.3, col, [0, 0, 0], [1, 1, 0.8], seed);
    K.since(m, (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + p.getY(i) * lean); g.rotateY(seed); g.translate(x, 0, z); });
  };
  karst(-2.6, -2.0, 1.5, 8.5, 1, 0.06); karst(1.4, -3.0, 1.6, 6.6, 2, -0.08); karst(4.0, -0.6, 1.1, 4.6, 3, 0.1);
  karst(-4.4, 1.2, 1.0, 4.2, 4, -0.12); karst(-0.6, -0.4, 0.8, 3.2, 5, 0.12); karst(3.9, 3.1, 0.7, 2.2, 6); karst(-3.2, 4.0, 0.6, 1.6, 7);
  // junk boat with battened sails
  const bx = 0.6, bz = 2.6, m = K.mark();
  const hull = new T.Shape();
  [[-1.7, 0.75], [-1.45, 0.15], [-1.0, 0], [1.1, 0], [1.6, 0.35], [1.85, 0.7], [1.2, 0.5], [-1.0, 0.5]].forEach(([x, y], i) => hull[i ? 'lineTo' : 'moveTo'](x, y));
  const hg = new T.ExtrudeGeometry(hull, { depth: 0.9, bevelEnabled: false }); hg.translate(0, -0.1, -0.45);
  K.add(hg, HULL);
  K.box(3.0, 0.06, 0.8, '#c99568', [0.1, 0.42, 0]);
  K.box(1.0, 0.45, 0.6, '#b0714a', [-0.9, 0.65, 0], 0, 0.04);
  const sail = new T.Shape();
  [[0, 0], [1.2, 0], [1.45, 0.9], [1.35, 1.8], [1.0, 2.5], [0.15, 2.2]].forEach(([x, y], i) => sail[i ? 'lineTo' : 'moveTo'](x, y));
  for (const [x, s] of [[-0.6, 0.8], [0.45, 1.0], [1.3, 0.65]]) {
    K.cyl(0.04, 0.05, 3.1 * s + 0.3, 5, '#6a4a3a', [x, 0.45 + (3.1 * s + 0.3) / 2, 0]);
    K.add(new T.ShapeGeometry(sail), SAIL, [x - 0.1 * s, 0.75, 0.05], [0, 0, 0], [-s, s, 1], 'd');
    for (let i = 1; i < 5; i++) K.box(1.35 * s, 0.035, 0.06, '#9a3f2a', [x - 0.68 * s, 0.75 + i * 0.5 * s, 0.07]);
  }
  K.since(m, (g) => { g.scale(0.85, 0.85, 0.85); g.rotateY(0.35); g.translate(bx, 0.02, bz); });
  // a little floating village hut
  K.box(1.3, 0.1, 0.9, '#c99568', [4.2, 0.07, 1.0]);
  K.box(0.8, 0.5, 0.6, P.yellow, [4.2, 0.37, 1.0], 0, 0.04);
  K.cyl(0, 0.7, 0.4, 4, P.terra, [4.2, 0.82, 1.0], [0, Math.PI / 4, 0], [1, 1, 0.8]);
  return K.build('halong');
}
