import { kit, P, noise } from './kit.js';

// Petra: the Treasury (Al-Khazneh) carved into a rose-red cliff at the end of the Siq canyon, with a camel
export default function build(T) {
  const K = kit(T), RK = '#d9846a', RK2 = '#c46e58', RK3 = '#e9a585', FC = '#ebb08e', FD = '#c98068', DK = '#4a3036';
  K.plinth(6.2, '#e8b98e', '#c98d66');
  // cliff block with a flat carved face in the middle
  const cliff = (w, h, d, x, z, flat, seed) => {
    const g = new T.BoxGeometry(w, h, d, 10, 9, 3), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), py = p.getY(i) + h / 2, pz = p.getZ(i);
      if (py < 0.01) continue;
      const inFace = flat && Math.abs(px) < flat && pz > d / 2 - 0.01 && py < h - 1.2;
      const k = inFace ? 0 : 0.3;
      p.setXYZ(i, px + k * noise(px + seed, py, pz) * 0.6, p.getY(i) + (py > h - 0.01 ? 0.6 * noise(px * 0.7, seed, pz) : 0), pz + k * noise(pz, py * 0.8, px + seed));
    }
    g.translate(0, h / 2, 0);
    K.add(g, (cx, cy) => (Math.floor(cy * 1.6 + Math.sin(cx * 0.9) * 0.8) % 3 === 0 ? RK2 : Math.floor(cy * 1.6) % 3 === 1 ? RK : RK3), [x, 0, z]);
  };
  cliff(12.0, 9.0, 3.0, 0, -3.4, 2.6, 1);
  cliff(2.6, 6.4, 4.2, -4.9, 1.2, 0, 3);
  cliff(2.4, 5.6, 4.0, 4.9, 1.6, 0, 7);
  const fz = -1.85;
  // lower storey: six columns, entablature, pediment
  K.box(4.8, 0.3, 1.0, FD, [0, 0.15, fz + 0.2]);
  for (const x of [-2.05, -1.35, -0.45, 0.45, 1.35, 2.05]) { K.cyl(0.17, 0.19, 3.3, 8, FC, [x, 1.95, fz + 0.4]); K.box(0.45, 0.25, 0.45, FC, [x, 3.7, fz + 0.4]); }
  K.box(1.1, 1.9, 0.05, DK, [0, 1.25, fz - 0.0]);
  K.box(5.0, 0.55, 1.1, FC, [0, 4.07, fz + 0.3]);
  K.add(new T.CylinderGeometry(0.5, 0.5, 3.2, 3), FC, [0, 4.6, fz + 0.3], [-Math.PI / 2, 0, Math.PI / 2], [1.0, 1, 1.25]);
  // upper storey: round tholos with a conical roof and urn, flanked by broken half-pediments
  K.box(5.0, 0.25, 0.8, FD, [0, 5.0, fz + 0.15]);
  K.cyl(0.7, 0.7, 2.4, 12, FC, [0, 6.3, fz + 0.2]);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI - Math.PI; K.cyl(0.1, 0.1, 2.3, 6, FD, [Math.cos(a) * 0.78, 6.3, fz + 0.2 - Math.sin(a) * 0.78]); }
  K.cyl(0, 0.85, 0.8, 12, FC, [0, 7.9, fz + 0.2]);
  K.lathe([[0, 0], [0.22, 0.05], [0.28, 0.25], [0.16, 0.45], [0, 0.55]], 8, FC, [0, 8.25, fz + 0.2]);
  for (const d of [-1, 1]) {
    for (const x of [1.55, 2.25]) K.cyl(0.14, 0.15, 2.3, 7, FC, [d * x, 6.25, fz + 0.3]);
    K.box(1.2, 0.35, 0.8, FC, [d * 1.9, 7.55, fz + 0.25]);
    K.add(new T.CylinderGeometry(0.5, 0.5, 0.65, 3), FC, [d * 2.2, 8.0, fz + 0.25], [-Math.PI / 2, 0, Math.PI / 2], [0.8, 1, 1.0]);
  }
  // a resting camel and a few desert shrubs
  const cm = K.mark(), CA = '#d7a86a';
  K.box(1.0, 0.45, 0.42, CA, [0, 0.75, 0], 0, 0.14);
  K.sph(0.28, 7, 5, CA, [0, 1.0, 0], [1.2, 0.9, 1]);
  for (const [x, z] of [[-0.38, -0.14], [-0.38, 0.14], [0.38, -0.14], [0.38, 0.14]]) K.box(0.1, 0.6, 0.1, CA, [x, 0.3, z]);
  K.beam([0.45, 0.85, 0], [0.75, 1.35, 0], 0.16, CA);
  K.box(0.36, 0.18, 0.18, CA, [0.85, 1.42, 0], 0, 0.05);
  K.box(0.5, 0.06, 0.46, '#e4503f', [0, 0.99, 0]);
  K.since(cm, (g) => { g.rotateY(-0.5); g.translate(2.3, 0, 3.0); });
  for (const [x, z] of [[-2.6, 3.8], [-1.2, 5.0], [3.6, 4.6], [0.6, 4.4]]) K.ico(0.28, '#9fae6a', [x, 0.18, z], [1, 0.7, 1]);
  return K.build('petra');
}
