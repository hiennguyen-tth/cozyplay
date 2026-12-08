import { kit, P } from './kit.js';

// Niagara Falls: the curving Horseshoe Falls and the straight American Falls either side of Goat Island,
// a tour boat in the misty basin and an observation tower on the shore
export default function build(T) {
  const K = kit(T), RK = '#8f8578', RK2 = '#756c62', RIV = '#5ab3d6', FOAM = '#f4fbff', TOPY = 2.6, R = 6.15;
  K.plinth(6.2, '#3f9fc6', '#6f6a62');
  K.cyl(6.1, 6.1, 0.04, 30, '#3f9fc6', [0, 0.02, 0], 0, 1, 'w');
  const CX = 0.5, CZ = -0.3, CR = 1.8, FZ = 1.0;
  const shape = (pts) => { const s = new T.Shape(); pts.forEach(([x, z], i) => s[i ? 'lineTo' : 'moveTo'](x, -z)); s.closePath(); return s; };
  const arc = (cx, cz, r, t0, t1, n) => Array.from({ length: n + 1 }, (_, i) => { const t = t0 + (t1 - t0) * (i / n); return [cx + r * Math.cos(t), cz + r * Math.sin(t)]; });
  // upper plateau with the horseshoe notch cut into its front edge
  const rr = (a) => R * (0.9 + 0.05 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 7));
  const a0 = Math.acos(FZ / R), back = Array.from({ length: 17 }, (_, i) => { const a = a0 + (Math.PI * 2 - 2 * a0) * (i / 16); return [rr(a) * Math.sin(a), rr(a) * Math.cos(a)]; });
  const plateau = [[back[16][0], FZ], [CX - CR, FZ], ...arc(CX, CZ, CR, Math.PI, Math.PI * 2, 10), [CX + CR, FZ], [back[0][0], FZ], ...back];
  K.ext(shape(plateau), TOPY, (x, y, z, n) => (n.y > 0.5 ? P.green : Math.floor(y * 2.6) % 2 ? RK : RK2), [0, 0, 0], [-Math.PI / 2, 0, 0]);
  // rivers on top: the main channel to the horseshoe and the branch to the American Falls
  K.ext(shape([...arc(CX, CZ, CR + 0.02, Math.PI, Math.PI * 2, 10).reverse(), [3.8, -2.4], [3.2, -4.6], [-0.8, -5.0], [-1.6, -3.0]]), 0.06, RIV, [0, TOPY, 0], [-Math.PI / 2, 0, 0], 1, 'w');
  K.ext(shape([[-4.6, FZ], [-2.6, FZ], [-2.1, -1.4], [-1.6, -3.0], [-3.6, -2.6]]), 0.05, RIV, [0, TOPY + 0.005, 0], [-Math.PI / 2, 0, 0], 1, 'w');
  // falling water: horseshoe curtain + side walls + American Falls
  const strip = (x, z, rot, h, i) => K.box(0.3, h, 0.1, i % 2 ? FOAM : '#cdeefa', [x, h / 2 + 0.02, z], [0, rot, 0], 0, 's');
  arc(CX, CZ, CR - 0.06, Math.PI, Math.PI * 2, 18).forEach(([x, z], i) => strip(x, z, -(Math.PI + (i / 18) * Math.PI) + Math.PI / 2, TOPY, i));
  for (let z = CZ + 0.2, i = 0; z < FZ; z += 0.3, i++) { strip(CX - CR + 0.06, z, Math.PI / 2, TOPY, i); strip(CX + CR - 0.06, z, Math.PI / 2, TOPY, i + 1); }
  for (let x = -4.45, i = 0; x < -2.7; x += 0.3, i++) strip(x, FZ + 0.06, 0, TOPY, i);
  for (let x = -4.4; x < -2.7; x += 0.45) K.ico(0.28, '#9a948a', [x, 0.15, FZ + 0.45], [1, 0.6, 1]);
  // mist and foam in the basin
  for (const [x, z, s] of [[CX, CZ + 1.2, 0.9], [CX - 1.2, CZ + 0.6, 0.6], [CX + 1.2, CZ + 0.7, 0.6]]) K.ico(0.6 * s, FOAM, [x, 0.25, z], [1.3, 0.5, 1], 1);
  K.cloud(CX, TOPY + 0.6, CZ + 0.6, 0.9); K.cloud(-3.6, 1.9, FZ + 0.6, 0.6);
  // Goat Island trees, shore trees
  for (const [x, z] of [[-2.0, 0.4], [-1.9, -0.8], [-4.6, -1.0], [3.6, 0.0], [4.6, -1.2], [-5.2, 0.2]]) K.tree(x, z, 0.7, P.dgreen, TOPY);
  // tour boat in the basin
  const bm = K.mark();
  K.box(1.1, 0.24, 0.42, P.white, [0, 0.14, 0], 0, 0.08);
  K.box(0.7, 0.26, 0.34, '#3b7fe0', [-0.05, 0.38, 0], 0, 0.04);
  K.box(0.74, 0.04, 0.4, P.white, [-0.05, 0.53, 0]);
  K.since(bm, (g) => { g.rotateY(0.4); g.translate(0.6, 0, 2.6); });
  // front shore with a promenade and an observation tower
  const fz = 3.9, b0 = Math.acos(fz / R), front = Array.from({ length: 13 }, (_, i) => { const a = -b0 + 2 * b0 * (i / 12); return [rr(a) * Math.sin(a), rr(a) * Math.cos(a)]; });
  front.unshift([front[0][0], fz]); front.push([front[13][0], fz]);
  K.ext(shape(front), 0.5, (x, y, z, n) => (n.y > 0.5 ? '#8fcc62' : RK), [0, 0, 0], [-Math.PI / 2, 0, 0]);
  for (let x = -3.6; x <= 3.6; x += 0.6) K.box(0.05, 0.3, 0.05, '#4a3f58', [x, 0.65, fz + 0.12]);
  K.box(7.4, 0.04, 0.04, '#4a3f58', [0, 0.78, fz + 0.12]);
  K.cyl(0.18, 0.24, 6.2, 8, '#e9e4da', [3.2, 3.6, 4.5]);
  K.cyl(0.85, 0.55, 0.5, 14, '#f2c14e', [3.2, 6.6, 4.5]);
  K.cyl(0.7, 0.85, 0.25, 14, '#e9e4da', [3.2, 6.98, 4.5]);
  K.cyl(0.02, 0.05, 0.7, 5, '#e9e4da', [3.2, 7.45, 4.5]);
  for (const [x, z] of [[-3.4, 4.8], [-1.2, 5.3], [1.4, 5.2]]) K.tree(x, z, 0.7, P.green, 0.5);
  return K.build('niagara');
}
