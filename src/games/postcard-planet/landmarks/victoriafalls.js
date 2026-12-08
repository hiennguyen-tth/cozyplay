import { kit, P } from './kit.js';

// Victoria Falls: a wide curtain of water plunging into a narrow gorge, rising spray with a rainbow,
// rainforest on the facing cliff and an arched steel bridge
export default function build(T) {
  const K = kit(T), RK = '#8a6f5e', RK2 = '#6f5a4e', RIV = '#58b6cf', FOAM = '#f4fbff';
  K.plinth(6.2, '#4fa8c4', '#7a5a46');
  K.cyl(6.1, 6.1, 0.04, 30, '#4fa8c4', [0, 0.02, 0], 0, 1, 'w');
  const TOPY = 2.6, LIP = -0.7;
  // upper plateau with the Zambezi flowing to the lip
  // circle segment of the island beyond the line z = ze (side -1 = behind it, +1 = in front of it)
  const seg = (ze, side, r = 6.15) => {
    const sh = new T.Shape(), a0 = Math.acos(ze / r), pts = [], rr = (a) => r * (0.9 + 0.05 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 7));
    if (side < 0) for (let a = a0; a <= Math.PI * 2 - a0 + 1e-6; a += (Math.PI * 2 - 2 * a0) / 16) pts.push([rr(a) * Math.sin(a), rr(a) * Math.cos(a)]);
    else for (let a = -a0; a <= a0 + 1e-6; a += (2 * a0) / 12) pts.push([rr(a) * Math.sin(a), rr(a) * Math.cos(a)]);
    pts.unshift([pts[0][0], ze]); pts.push([pts[pts.length - 1][0], ze]);
    pts.forEach(([x, z], i) => sh[i ? 'lineTo' : 'moveTo'](x, -z)); sh.closePath();
    return sh;
  };
  const CLIFF = (x, y, z, n) => (n.y > 0.5 ? P.green : Math.floor(y * 2.4) % 2 ? RK : RK2);
  K.ext(seg(LIP, -1), TOPY, CLIFF, [0, 0, 0], [-Math.PI / 2, 0, 0]);
  K.box(9.4, 0.06, 3.4, RIV, [0, TOPY + 0.03, LIP - 1.75], 0, 0, 'w');
  // the falling curtain, broken by little islands on the lip
  for (let x = -4.9; x <= 4.9; x += 0.32) {
    if (Math.abs(x + 1.6) < 0.3 || Math.abs(x - 2.4) < 0.25) continue;
    const c = Math.floor(x * 3.1) % 2 ? FOAM : '#cdeefa';
    K.box(0.34, TOPY - 0.1, 0.1, c, [x, TOPY / 2 + 0.05, LIP + 0.08 + 0.05 * Math.sin(x * 5)], [0.05, 0, 0], 0, 's');
  }
  for (const [x, s] of [[-1.6, 0.6], [2.4, 0.5]]) { K.box(0.6, 0.3, 0.8, RK, [x, TOPY + 0.1, LIP - 0.3]); K.tree(x, LIP - 0.3, s, P.dgreen, TOPY + 0.2); }
  // churning foam at the bottom of the gorge
  for (let x = -5.0; x <= 5.0; x += 0.8) K.ico(0.38, FOAM, [x, 0.2, LIP + 0.45], [1.3, 0.5, 0.9], 0);
  // facing cliff with rainforest and a viewing path
  K.ext(seg(LIP + 1.4, 1), 1.0, CLIFF, [0, 0, 0], [-Math.PI / 2, 0, 0]);
  for (const [x, z, s] of [[-4.2, 2.0, 0.8], [-2.6, 2.6, 0.9], [-0.6, 3.4, 0.7], [1.4, 2.2, 0.85], [3.4, 3.0, 0.8], [4.4, 1.9, 0.7]]) K.tree(x, z + 0.4, s, Math.abs(x) > 3 ? P.dgreen : P.green, 1.0);
  K.box(6.0, 0.05, 0.4, '#d9b98a', [-0.8, 1.03, LIP + 1.75]);
  for (let x = -3.6; x <= 2.0; x += 0.6) K.box(0.05, 0.35, 0.05, P.wood, [x, 1.2, LIP + 1.6]);
  // rising spray clouds and a rainbow
  K.cloud(-3.2, 2.6, LIP + 0.9, 1.0); K.cloud(0.6, 3.2, LIP + 0.8, 1.1); K.cloud(3.8, 2.4, LIP + 0.9, 0.9);
  ['#ff6b6b', '#ffb347', '#ffe066', '#7ad67a', '#6fb6ff', '#b38cff'].forEach((c, i) => K.add(new T.TorusGeometry(3.2 - i * 0.12, 0.06, 4, 24, Math.PI), c, [0.2, 1.6, LIP + 1.0], [0, 0, 0], 1, 'g'));
  // arched steel bridge across the gorge at the east end
  const bx = 5.4;
  for (let i = 0; i < 8; i++) { const a0 = (i / 8) * Math.PI, a1 = ((i + 1) / 8) * Math.PI; K.beam([bx, 0.2 + Math.sin(a0) * 1.6, LIP - 0.2 + (1 - Math.cos(a0)) * 0.95], [bx, 0.2 + Math.sin(a1) * 1.6, LIP - 0.2 + (1 - Math.cos(a1)) * 0.95], 0.1, '#7a8292'); }
  K.box(0.5, 0.1, 2.6, '#7a8292', [bx, 1.95, LIP + 0.75]);
  return K.build('victoriafalls');
}
