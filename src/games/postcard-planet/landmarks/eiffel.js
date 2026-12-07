import { kit, P } from './kit.js';

export default function build(T) {
  const K = kit(T), IRON = '#b8744c', DECK = '#d08a5c';
  K.plinth();
  K.box(1.1, 0.04, 12, P.cream, [0, 0.02, 0]); K.box(12, 0.04, 1.1, P.cream, [0, 0.02, 0]);
  const w = (y) => 2.45 * Math.pow(1 - y / 9.6, 2.05) + 0.12;
  const lv = [0, 0.9, 1.7, 2.5, 3.3, 4.2, 5.1, 6.1, 7.2, 8.5];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (let i = 0; i < lv.length - 1; i++) {
      const a = lv[i], b = lv[i + 1], t = i < 6 ? 0.5 - i * 0.05 : 0.2;
      K.beam([sx * w(a), a, sz * w(a)], [sx * w(b), b + 0.05, sz * w(b)], t, IRON);
    }
    K.box(0.9, 0.3, 0.9, P.stone, [sx * w(0), 0.15, sz * w(0)], [0, 0, 0], 0.08);
  }
  // lattice bracing on every face
  for (let f = 0; f < 4; f++) {
    const rot = (x, y, z) => [[x, y, z], [z, y, x], [x, y, -z], [-z, y, x]][f];
    for (let i = 2; i < lv.length - 1; i++) {
      const a = lv[i], b = lv[i + 1], t = i < 5 ? 0.13 : 0.09;
      K.beam(rot(-w(a), a, w(a)), rot(w(b), b, w(b)), t, IRON);
      K.beam(rot(w(a), a, w(a)), rot(-w(b), b, w(b)), t, IRON);
    }
    // the big ground arch
    const g = new T.TorusGeometry(1.85, 0.15, 4, 12, Math.PI);
    K.add(g, IRON, rot(0, 0.35, w(1.2)), [0, f % 2 ? Math.PI / 2 : 0, 0], [1, 0.95, 1]);
  }
  // platforms
  const deck = (y, s, h) => { K.box(s, h, s, DECK, [0, y, 0], [0, 0, 0], 0.06); K.box(s + 0.3, 0.08, s + 0.3, IRON, [0, y + h / 2 + 0.04, 0]); };
  deck(2.4, 2 * w(2.4) + 0.5, 0.42);
  deck(5.1, 2 * w(5.1) + 0.35, 0.3);
  K.box(0.55, 0.45, 0.55, DECK, [0, 8.65, 0], [0, 0, 0], 0.05);
  K.cyl(0.18, 0.3, 0.25, 8, IRON, [0, 9.0, 0]);
  K.cyl(0.02, 0.08, 1.0, 6, P.gold, [0, 9.6, 0]);
  K.sph(0.08, 6, 4, P.red, [0, 10.12, 0]);
  // tiny gardens
  for (const [x, z] of [[-4.2, 3], [4.2, 3], [-4.2, -3], [4.2, -3], [-2.6, 4.6], [2.6, 4.6]]) K.tree(x, z, 0.9);
  return K.build('eiffel');
}
