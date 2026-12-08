import { kit, P } from './kit.js';

// Iguazú Falls: dozens of cascades around the horseshoe "Devil's Throat", jungle islets between them,
// a catwalk out to the brink, mist and a rainbow
export default function build(T) {
  const K = kit(T), RK = '#7d6a5a', RK2 = '#655548', RIV = '#7fb8a8', FOAM = '#f4fbff', TOPY = 2.5, R = 6.15;
  K.plinth(6.2, '#5fa89a', '#6f5a4a');
  K.cyl(6.1, 6.1, 0.04, 30, '#5fa89a', [0, 0.02, 0], 0, 1, 'w');
  const shape = (pts) => { const s = new T.Shape(); pts.forEach(([x, z], i) => s[i ? 'lineTo' : 'moveTo'](x, -z)); s.closePath(); return s; };
  const arc = (cx, cz, r, t0, t1, n) => Array.from({ length: n + 1 }, (_, i) => { const t = t0 + (t1 - t0) * (i / n); return [cx + r * Math.cos(t), cz + r * Math.sin(t)]; });
  const rr = (a) => R * (0.9 + 0.05 * Math.sin(a * 3 + 2) + 0.03 * Math.sin(a * 7));
  const FZ = 0.6, CX = 0.4, CZ = -0.9, CR = 1.6;
  const a0 = Math.acos(FZ / R), back = Array.from({ length: 17 }, (_, i) => { const a = a0 + (Math.PI * 2 - 2 * a0) * (i / 16); return [rr(a) * Math.sin(a), rr(a) * Math.cos(a)]; });
  const plateau = [[back[16][0], FZ], [CX - CR, FZ], ...arc(CX, CZ, CR, Math.PI, Math.PI * 2, 12), [CX + CR, FZ], [back[0][0], FZ], ...back];
  K.ext(shape(plateau), TOPY, (x, y, z, n) => (n.y > 0.5 ? P.dgreen : Math.floor(y * 2.8) % 2 ? RK : RK2), [0, 0, 0], [-Math.PI / 2, 0, 0]);
  // upper river spreading to every lip
  K.ext(shape([[-4.9, FZ - 0.05], [CX - CR - 0.05, FZ - 0.05], ...arc(CX, CZ, CR + 0.05, Math.PI, Math.PI * 2, 12), [CX + CR + 0.05, FZ - 0.05], [4.9, FZ - 0.05], [3.8, -3.6], [0.4, -4.8], [-3.6, -3.4]]),
    0.06, RIV, [0, TOPY, 0], [-Math.PI / 2, 0, 0], 1, 'w');
  // cascades: dense round the throat, in groups along the front edge with jungle islets between
  const strip = (x, z, rot, i) => K.box(0.28, TOPY, 0.1, i % 2 ? FOAM : '#d8f1ee', [x, TOPY / 2 + 0.02, z], [0, rot, 0], 0, 's');
  arc(CX, CZ, CR - 0.06, Math.PI, Math.PI * 2, 16).forEach(([x, z], i) => strip(x, z, -(Math.PI + (i / 16) * Math.PI) + Math.PI / 2, i));
  let i = 0;
  for (let x = -4.7; x < 4.7; x += 0.3, i++) {
    if (x > CX - CR - 0.1 && x < CX + CR + 0.1) continue;
    const gap = Math.sin(x * 2.1) > 0.45;
    if (gap) { if (i % 3 === 0) K.tree(x, FZ - 0.4, 0.55, i % 2 ? P.dgreen : P.green, TOPY); continue; }
    strip(x, FZ + 0.06, 0, i);
  }
  for (let x = -4.4; x < 4.6; x += 0.7) K.ico(0.35, FOAM, [x, 0.2, FZ + 0.5], [1.4, 0.5, 0.9], 0);
  K.cloud(CX, TOPY + 0.4, CZ + 0.4, 0.9); K.cloud(-3.0, 1.6, FZ + 0.9, 0.7); K.cloud(3.4, 1.7, FZ + 0.9, 0.6);
  ['#ff6b6b', '#ffb347', '#ffe066', '#7ad67a', '#6fb6ff', '#b38cff'].forEach((c, k) => K.add(new T.TorusGeometry(2.2 - k * 0.09, 0.045, 4, 20, Math.PI), c, [-2.6, 0.6, FZ + 1.2], [0, 0, 0], 1, 'g'));
  // catwalk across the upper river to the brink of the throat
  const cw = [[-4.4, -2.8], [-2.6, -2.2], [-0.9, -1.6], [-0.4, -1.4]];
  for (let k = 0; k < cw.length - 1; k++) {
    const [x0, z0] = cw[k], [x1, z1] = cw[k + 1];
    K.beam([x0, TOPY + 0.28, z0], [x1, TOPY + 0.28, z1], 0.34, '#c9c2b0');
    for (const o of [-0.17, 0.17]) K.beam([x0, TOPY + 0.55, z0 + o], [x1, TOPY + 0.55, z1 + o], 0.04, '#5a5e6a');
    K.box(0.08, 0.35, 0.08, '#5a5e6a', [x0, TOPY + 0.12, z0]);
  }
  K.box(0.8, 0.08, 0.6, '#c9c2b0', [-0.4, TOPY + 0.3, -1.4]);
  // front jungle bank with palms, a coati and a toucan on a branch
  const fz = 3.6, b0 = Math.acos(fz / R), front = Array.from({ length: 13 }, (_, k) => { const a = -b0 + 2 * b0 * (k / 12); return [rr(a) * Math.sin(a), rr(a) * Math.cos(a)]; });
  front.unshift([front[0][0], fz]); front.push([front[13][0], fz]);
  K.ext(shape(front), 0.45, (x, y, z, n) => (n.y > 0.5 ? '#6fbf5a' : RK), [0, 0, 0], [-Math.PI / 2, 0, 0]);
  for (const [x, z, s] of [[-3.2, 4.4, 0.8], [-1.2, 5.0, 0.7], [2.6, 4.6, 0.8], [4.0, 4.0, 0.6]]) K.tree(x, z, s, P.green, 0.45);
  for (const [x, z] of [[0.8, 4.4], [-4.2, 3.9]]) { K.cyl(0.05, 0.08, 1.5, 5, P.wood, [x, 1.2, z]); for (let k = 0; k < 6; k++) { const a = k * 1.047; K.box(0.7, 0.05, 0.2, P.green, [x + Math.sin(a) * 0.3, 1.95, z + Math.cos(a) * 0.3], [0, a + Math.PI / 2, -0.35]); } }
  K.box(0.45, 0.22, 0.18, '#9a6a4a', [1.8, 0.6, 4.0], 0, 0.06); K.box(0.2, 0.12, 0.12, '#9a6a4a', [2.1, 0.66, 4.0]); K.beam([1.55, 0.6, 4.0], [1.35, 0.95, 4.0], 0.06, '#6f4a3a');
  K.box(0.16, 0.24, 0.14, '#2f2a33', [2.6, 1.95, 4.6], 0, 0.04); K.box(0.22, 0.08, 0.08, P.orange, [2.75, 2.0, 4.6]);
  return K.build('iguazu');
}
