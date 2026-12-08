import { kit, P, noise } from './kit.js';

// The Parthenon on the Acropolis, Athens: a roofless marble temple of columns on a flat-topped rock
export default function build(T) {
  const K = kit(T), MB = '#f1e8d4', MB2 = '#ddd0b2', RK = '#c9b48e', RK2 = '#ad9a78';
  K.plinth(6.2, '#b5c27a', P.dirt);
  K.hill([[6.0, -0.05], [5.6, 0.9], [4.9, 1.9], [4.6, 2.2], [0, 2.25]], 16, 0.12,
    (x, y, z, n) => (n.y > 0.8 && y > 2.0 ? '#e3d6b8' : n.y < 0.55 ? (noise(x, y * 2, z) > 0 ? RK : RK2) : '#b5c27a'), [0, 0, -0.4], [1, 1, 0.82], 3);
  const B = 2.2, L = 7.0, W = 3.2;
  // three-step stylobate
  for (let i = 0; i < 3; i++) K.box(L + 0.8 - i * 0.3, 0.16, W + 0.8 - i * 0.3, i % 2 ? MB2 : MB, [0, B + 0.08 + i * 0.16, -0.6]);
  const y0 = B + 0.48, CH = 2.6;
  // peristyle: 8 columns on the ends, 12 along the sides (a couple broken)
  const col = (x, z, h = CH) => { K.cyl(0.2, 0.24, h, 8, MB, [x, y0 + h / 2, z]); if (h === CH) K.box(0.52, 0.14, 0.52, MB2, [x, y0 + h + 0.07, z]); };
  for (let i = 0; i < 8; i++) { const z = -0.6 - W / 2 + 0.25 + (i / 7) * (W - 0.5); col(-L / 2 + 0.25, z); col(L / 2 - 0.25, z); }
  for (let i = 1; i < 11; i++) {
    const x = -L / 2 + 0.25 + (i / 11) * (L - 0.5);
    col(x, -0.6 - W / 2 + 0.25, i === 5 ? 1.3 : i === 6 ? 0.8 : CH);
    col(x, -0.6 + W / 2 - 0.25);
  }
  // entablature: only partly complete, like today
  const ey = y0 + CH + 0.14;
  K.box(L, 0.42, 0.55, MB2, [0, ey + 0.21, -0.6 + W / 2 - 0.25]);
  K.box(L * 0.42, 0.42, 0.55, MB2, [-L * 0.29, ey + 0.21, -0.6 - W / 2 + 0.25]);
  K.box(L * 0.25, 0.42, 0.55, MB2, [L * 0.375, ey + 0.21, -0.6 - W / 2 + 0.25]);
  for (let x = -L / 2 + 0.2; x < L / 2; x += 0.42) K.box(0.14, 0.3, 0.04, '#cbbd9c', [x, ey + 0.22, -0.6 + W / 2 + 0.03]);
  for (const s of [-1, 1]) {
    K.box(0.55, 0.42, W, MB2, [s * (L / 2 - 0.25), ey + 0.21, -0.6]);
    // pediments on both ends
    K.add(new T.CylinderGeometry(0.5, 0.5, 0.6, 3), MB, [s * (L / 2 - 0.25), ey + 0.42 + 0.2, -0.6], [-Math.PI / 2, 0, Math.PI / 2], [W * 1.16, 1, 0.8 * 1.33]);
  }
  // inner cella walls (ruined)
  K.box(L * 0.6, 1.2, 0.3, MB2, [0, y0 + 0.6, -0.6 - 0.75]); K.box(L * 0.35, 0.7, 0.3, MB2, [-L * 0.12, y0 + 0.35, -0.6 + 0.75]);
  // fallen column drums and the Propylaea steps in front
  for (const [x, z, r] of [[1.6, 1.8, 0.2], [2.3, 2.0, 1.1], [-2.0, 2.0, 0.6]]) K.cyl(0.24, 0.24, 0.42, 8, MB, [x, B + 0.24, z], [Math.PI / 2, r, 0]);
  for (let i = 0; i < 4; i++) K.box(2.2, 0.2, 0.4, MB2, [0, B - 0.1 - i * 0.25, 2.5 + i * 0.4]);
  // olive trees on the slopes
  for (const [x, z, s] of [[-4.6, 3.4, 0.7], [4.4, 3.2, 0.75], [-5.2, 0.8, 0.6], [5.3, 0.6, 0.65], [-3.0, 4.6, 0.6], [3.0, 4.6, 0.6]]) K.tree(x, z, s, '#8fae6a');
  return K.build('acropolis');
}
