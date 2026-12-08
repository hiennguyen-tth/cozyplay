import { kit, P } from './kit.js';

// Moai of Rapa Nui: a row of giant stone figures on their ahu platform, backs to the Pacific, a green crater behind
export default function build(T) {
  const K = kit(T), TF = '#76706a', TF2 = '#5f5a56', PU = '#b8583e', AHU = '#8f8a84';
  K.plinth(6.2, '#9fcf6a', '#8a7a62');
  // the ocean behind and surf on the rocks
  const sh = new T.Shape(), R = 6.15, ze = -3.4, a0 = Math.acos(ze / R);
  for (let i = 0; i <= 14; i++) { const a = a0 + (Math.PI * 2 - 2 * a0) * (i / 14); sh[i ? 'lineTo' : 'moveTo'](R * Math.sin(a), -R * Math.cos(a)); }
  sh.closePath();
  K.ext(sh, 0.08, '#3fa6d0', [0, 0, 0], [-Math.PI / 2, 0, 0], 1, 'w');
  for (let x = -4.6; x <= 4.6; x += 0.8) { K.ico(0.32, '#8a847c', [x, 0.12, ze + 0.1], [1.2, 0.6, 0.9]); K.ico(0.22, '#f4fbff', [x + 0.4, 0.12, ze - 0.2], [1.4, 0.4, 0.8]); }
  // Rano Raraku style crater hill
  K.hill([[2.4, -0.05], [2.1, 1.2], [1.6, 2.0], [1.2, 2.05], [0.8, 1.7], [0, 1.6]], 10, 0.15, (x, y, z, n) => (n.y < 0.55 ? '#a99f8a' : '#8fc062'), [-4.2, 0, 0.2], [0.9, 1, 1.2], 4);
  // ahu platform
  K.box(7.6, 0.7, 1.4, AHU, [0.3, 0.35, -1.8], 0, 0.08);
  for (let x = -3.3; x <= 3.9; x += 0.6) K.box(0.55, 0.32, 0.05, '#a49f98', [x, 0.3, -1.08]);
  K.box(7.0, 0.05, 1.2, '#9e9890', [0.3, 0.72, -1.8]);
  const moai = (x, z, s, rot, pukao) => {
    const m = K.mark();
    K.cyl(0.52, 0.62, 1.5, 4, TF, [0, 0.75, 0], [0, Math.PI / 4, 0], [1, 1, 0.68]);
    K.box(0.82, 1.75, 0.72, TF, [0, 2.3, 0.02], 0, 0.12);
    K.box(0.9, 0.22, 0.3, TF2, [0, 2.78, 0.3], 0, 0.05);
    for (const d of [-1, 1]) { K.box(0.2, 0.14, 0.06, '#45403d', [d * 0.2, 2.6, 0.36]); K.box(0.1, 0.8, 0.22, TF2, [d * 0.44, 2.3, 0.05], 0, 0.03); K.box(0.12, 1.0, 0.12, TF2, [d * 0.45, 0.9, 0.18]); }
    K.add(new T.CylinderGeometry(0.0, 0.16, 0.62, 3), TF2, [0, 2.3, 0.4], [0.18, 0, 0]);
    K.box(0.5, 0.1, 0.12, TF2, [0, 1.85, 0.38]);
    K.box(0.7, 0.3, 0.5, TF, [0, 1.48, 0.12], [0.3, 0, 0], 0.08);
    if (pukao) K.cyl(0.4, 0.42, 0.42, 9, PU, [0, 3.38, -0.02]);
    K.since(m, (g) => { g.scale(s, s, s); g.rotateY(rot); g.translate(x, 0.72, z); });
  };
  [[-3.0, 0.95, 0.04, 0], [-2.0, 1.05, -0.03, 1], [-1.0, 0.9, 0.02, 0], [0.0, 1.1, 0, 1], [1.05, 0.95, -0.02, 0], [2.1, 1.0, 0.03, 0], [3.1, 0.88, -0.04, 1]]
    .forEach(([x, s, r, p]) => moai(x + 0.3, -1.8, s, r, p));
  // a lone moai in the grass and one fallen face down
  const lm = K.mark(); moai(0, 0, 0.75, 0.5, 0); K.since(lm, (g) => g.translate(3.4, -0.72, 2.6));
  const fm = K.mark(); moai(0, 0, 0.7, 0, 0); K.since(fm, (g) => { g.translate(0, -0.72, 0); g.rotateX(Math.PI / 2); g.rotateY(-0.6); g.translate(-2.6, 0.3, 3.0); });
  for (const [x, z] of [[1.2, 3.9], [-0.6, 4.6], [4.6, 0.6]]) K.ico(0.25, '#c9b06a', [x, 0.15, z], [1, 0.6, 1]);
  return K.build('moai');
}
