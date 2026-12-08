import { kit, P } from './kit.js';

// Marina Bay Sands: three splayed hotel towers carrying a ship-shaped SkyPark with a rooftop pool, by the bay
export default function build(T) {
  const K = kit(T), W = '#e6ecf2', GL = '#86b4d8', DK = '#56627a';
  K.plinth();
  // bay water in front with a promenade edge
  K.box(12.0, 0.1, 2.4, '#49b0d6', [0, 0.03, 4.4], 0, 0, 'w');
  K.box(12.0, 0.16, 0.3, P.stone, [0, 0.08, 3.1]);
  const H = 7.8;
  for (const x of [-3.0, 0, 3.0]) {
    // each tower: a straight leg and a leaning leg that meet near the top
    K.box(1.3, H, 0.8, W, [x, H / 2, -0.9]);
    const m = K.mark();
    K.box(1.3, H + 0.2, 0.8, W, [0, (H + 0.2) / 2, 0]);
    K.since(m, (g) => { g.rotateX(-0.09); g.translate(x, 0, 0.35); });
    for (let y = 0.6; y < H - 0.3; y += 0.45) {
      K.box(1.2, 0.16, 0.04, GL, [x, y, -1.32], 0, 0, 'w');
      K.box(1.2, 0.16, 0.04, GL, [x, y, 0.77 - 0.09 * y], [-0.09, 0, 0], 0, 'w');
    }
  }
  // SkyPark: a long boat hull, cantilevered off the right tower
  const hull = new T.Shape();
  [[-4.3, 0.5], [-4.0, 0.1], [-3.6, 0], [4.6, 0], [5.4, 0.25], [5.9, 0.55]].forEach(([x, y], i) => hull[i ? 'lineTo' : 'moveTo'](x, y));
  const hg = new T.ExtrudeGeometry(hull, { depth: 1.9, bevelEnabled: false }); hg.translate(0, H + 0.05, -1.35);
  K.add(hg, W);
  K.box(10.0, 0.06, 1.7, '#cfd8e2', [0.8, H + 0.56, -0.4]);
  K.box(5.2, 0.08, 0.5, '#3fb6e6', [-1.0, H + 0.6, 0.15], 0, 0, 'w');
  for (let x = -3.6; x < 5.2; x += 0.75) { K.cyl(0.03, 0.03, 0.35, 4, P.wood, [x, H + 0.75, -0.9]); K.ico(0.17, P.green, [x, H + 1.0, -0.9]); }
  // podium and the waterfront
  K.box(9.6, 0.8, 1.6, '#dfe6ee', [0, 0.4, 1.9], 0, 0.06);
  for (let x = -4.4; x <= 4.4; x += 0.5) K.box(0.34, 0.4, 0.04, GL, [x, 0.42, 2.71], 0, 0, 'w');
  // a little lotus-like pavilion on the water and palms
  K.lathe([[0, 0], [0.7, 0.1], [1.0, 0.6], [0.55, 0.6], [0.3, 0.9], [0, 0.95]], 10, '#f4f0ea', [-4.3, 0.05, 4.4], 1, 's');
  for (const [x, z] of [[-5.2, 1.6], [5.3, 1.4], [-5.0, -2.4], [5.0, -2.6], [2.2, -4.6], [-2.0, -4.8]]) {
    K.cyl(0.06, 0.09, 1.6, 5, P.wood, [x, 0.8, z]);
    for (let i = 0; i < 6; i++) { const a = i * 1.047; K.box(0.8, 0.05, 0.22, P.green, [x + Math.sin(a) * 0.35, 1.6, z + Math.cos(a) * 0.35], [0, a + Math.PI / 2, -0.35]); }
  }
  K.box(0.6, 0.14, 0.24, P.red, [2.0, 0.14, 4.6], [0, 0.3, 0], 0.05);
  return K.build('marinabay');
}
