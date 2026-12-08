import { kit, P } from './kit.js';

// Angkor Wat: three stepped galleries, five lotus-bud towers in a quincunx, moat and causeway
export default function build(T) {
  const K = kit(T), S1 = '#c2ad8c', S2 = '#a8957a', S3 = '#8f7f68', ROOF = '#9a8a72';
  K.plinth();
  // moat across the front with a stone causeway
  K.box(8.4, 0.1, 1.1, '#4fb0c8', [0, 0.03, 3.55], 0, 0, 'w');
  K.box(1.3, 0.22, 1.6, S1, [0, 0.11, 3.55]);
  for (const x of [-0.6, 0.6]) K.box(0.1, 0.2, 1.6, S2, [x, 0.3, 3.55]);
  // stepped terraces with galleries (low walls + roofs)
  const roofX = (x, y, z, len, w) => K.add(new T.CylinderGeometry(0.5, 0.5, len, 3), ROOF, [x, y, z], [-Math.PI / 2, 0, Math.PI / 2], [w, 1, 0.55]);
  const roofZ = (x, y, z, len, w) => { const m = K.mark(); roofX(0, y, 0, len, w); K.since(m, (g) => { g.rotateY(Math.PI / 2); g.translate(x, 0, z); }); };
  const tier = (w, d, y, h) => {
    K.box(w, h, d, S1, [0, y + h / 2, -0.6], 0, 0.06);
    K.box(w + 0.15, 0.1, d + 0.15, S2, [0, y + h, -0.6]);
    const gy = y + h + 0.3, t = 0.4;
    K.box(w, 0.55, t, S2, [0, gy, -0.6 + d / 2 - t / 2]); K.box(w, 0.55, t, S2, [0, gy, -0.6 - d / 2 + t / 2]);
    K.box(t, 0.55, d, S2, [w / 2 - t / 2, gy, -0.6]); K.box(t, 0.55, d, S2, [-w / 2 + t / 2, gy, -0.6]);
    roofX(0, gy + 0.38, -0.6 + d / 2 - t / 2, w, 0.62); roofX(0, gy + 0.38, -0.6 - d / 2 + t / 2, w, 0.62);
    roofZ(w / 2 - t / 2, gy + 0.38, -0.6, d, 0.62); roofZ(-w / 2 + t / 2, gy + 0.38, -0.6, d, 0.62);
    // window rhythm on the front gallery
    for (let x = -w / 2 + 0.5; x < w / 2 - 0.3; x += 0.55) K.box(0.18, 0.3, 0.04, S3, [x, gy, -0.6 + d / 2 + 0.01]);
    // front stair
    const ns = Math.max(2, Math.round(h / 0.22));
    for (let i = 0; i < ns; i++) K.box(1.1, (h / ns) * (i + 1), 0.24, S2, [0, y + (h / ns) * (i + 1) / 2, -0.6 + d / 2 + 0.12 + (ns - 1 - i) * 0.24]);
    return y + h;
  };
  let y = tier(9.2, 6.0, 0, 0.5);
  y = tier(7.0, 4.7, y, 1.0);
  y = tier(4.8, 3.6, y, 1.3);
  // lotus-bud towers: stacked tiers that taper to a point
  const bud = (x, z, s, y0) => {
    const pts = [[0.95, 0], [1.0, 0.45], [0.98, 0.9], [0.9, 1.35], [0.78, 1.8], [0.62, 2.2], [0.44, 2.6], [0.26, 2.95], [0.1, 3.25], [0, 3.45]];
    K.cyl(1.05 * s, 1.1 * s, 0.5 * s, 8, S1, [x, y0 + 0.25 * s, z]);
    K.lathe(pts, 8, (px, py) => (Math.floor((py - y0) / (0.44 * s)) % 2 ? S2 : S1), [x, y0 + 0.5 * s, z], s, 'm', [0, Math.PI / 8, 0]);
    for (let i = 0; i < 4; i++) { const r = i * Math.PI / 2; K.box(0.35 * s, 0.5 * s, 0.1, S3, [x + Math.sin(r) * 1.07 * s, y0 + 0.9 * s, z + Math.cos(r) * 1.07 * s], [0, r, 0]); }
  };
  const top = y + 0.85;
  bud(0, -0.6, 1.25, top + 0.6);
  K.box(2.2, 0.6, 2.2, S1, [0, top + 0.3, -0.6], 0, 0.05);
  for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) bud(dx * 2.0, -0.6 + dz * 1.5, 0.72, top - 0.1);
  // palms and sugar palms
  const palm = (x, z, s = 1) => {
    K.cyl(0.07 * s, 0.1 * s, 2.0 * s, 5, P.wood, [x, s, z]);
    for (let i = 0; i < 6; i++) { const a = i * 1.047; K.box(0.9 * s, 0.05, 0.25 * s, P.green, [x + Math.sin(a) * 0.4 * s, 2.0 * s, z + Math.cos(a) * 0.4 * s], [0.0, a + Math.PI / 2, -0.35]); }
  };
  for (const [x, z] of [[-4.9, 3.0], [-5.6, 0.4], [5.2, 2.8], [5.6, 0.0], [-2.6, 5.0], [2.8, 5.0]]) palm(x, z, 0.9);
  K.tree(-4.0, -4.3, 0.9); K.tree(4.2, -4.4, 0.8);
  return K.build('angkor');
}
