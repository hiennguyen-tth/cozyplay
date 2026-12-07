import { kit, P } from './kit.js';

export default function build(T) {
  const K = kit(T), M = '#f7f1e3', M2 = '#e0d6c4', SH = '#cfc4b4';
  K.plinth();
  K.box(4.2, 0.04, 4.2, '#eee4cf', [0, 0.02, 0], [0, Math.PI / 4, 0]);
  K.box(1.2, 0.04, 6, '#eee4cf', [0, 0.02, 3.2]);
  const m = K.mark(), R = 1.3;
  const ring = (y, h, r, n, cr) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      K.cyl(cr, cr, h, 5, M, [Math.sin(a) * r, y + h / 2, Math.cos(a) * r]);
    }
  };
  // base storey with blind arcade
  K.cyl(R + 0.05, R + 0.12, 1.5, 18, M, [0, 0.75, 0]);
  ring(0.15, 1.15, R + 0.13, 16, 0.06);
  K.cyl(R + 0.2, R + 0.2, 0.18, 18, M2, [0, 1.55, 0]);
  // six open galleries
  for (let i = 0; i < 6; i++) {
    const y = 1.64 + i * 1.05;
    K.cyl(R - 0.22, R - 0.22, 1.05, 16, SH, [0, y + 0.52, 0]);
    ring(y, 0.86, R, 16, 0.065);
    K.cyl(R + 0.08, R + 0.08, 0.1, 18, M, [0, y + 0.9, 0]);
    K.cyl(R + 0.16, R + 0.12, 0.12, 18, M2, [0, y + 1.0, 0]);
  }
  // belfry
  const by = 1.64 + 6 * 1.05;
  K.cyl(0.8, 0.8, 1.05, 14, SH, [0, by + 0.52, 0]);
  ring(by, 0.85, 0.92, 12, 0.06);
  K.cyl(1.02, 0.98, 0.14, 14, M2, [0, by + 0.95, 0]);
  K.cyl(0.6, 0.9, 0.25, 14, M, [0, by + 1.15, 0]);
  K.cyl(0.05, 0.05, 0.5, 5, P.gold, [0, by + 1.5, 0]);
  K.since(m, (g) => g.rotateZ(-0.085)); // the famous lean
  // cathedral apse peeking in + cypresses
  K.cyl(1.6, 1.6, 1.8, 12, M, [-3.6, 0.9, -3.2], [0, 0, 0], [1, 1, 1]);
  K.cyl(0, 1.75, 0.6, 12, '#d9774b', [-3.6, 2.1, -3.2]);
  for (let i = 0; i < 6; i++) K.box(0.08, 1.4, 0.08, M2, [-3.6 + Math.sin(i + 0.3) * 1.62, 0.8, -3.2 + Math.cos(i + 0.3) * 1.62]);
  for (const [x, z] of [[3.6, -2.4], [4.4, -0.8], [-4.4, 1.6], [3.8, 3.0], [-3.2, 3.8]]) K.cyl(0, 0.32, 1.7, 6, P.dgreen, [x, 0.85, z]);
  return K.build('pisa');
}
