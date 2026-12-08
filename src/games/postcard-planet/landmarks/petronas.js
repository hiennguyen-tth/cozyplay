import { kit, P } from './kit.js';

// Petronas Twin Towers: eight-pointed-star towers with setbacks, a skybridge and needle spires
export default function build(T) {
  const K = kit(T), AL = '#d5dbe4', GL = '#6f8fb8', DK = '#56627a';
  K.plinth();
  const star = (R) => {
    const s = new T.Shape();
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? R * 0.8 : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    return s;
  };
  const tower = (x) => {
    let y = 0.9;
    for (const [R, h] of [[1.25, 4.6], [1.08, 1.4], [0.92, 1.0], [0.74, 0.8], [0.56, 0.6]]) {
      const n = Math.max(1, Math.round(h / 0.62));
      for (let i = 0; i < n; i++) {
        const hh = h / n;
        K.ext(star(R), hh * 0.72, AL, [x, y, 0], [-Math.PI / 2, 0, 0]);
        K.ext(star(R * 0.95), hh * 0.28, GL, [x, y + hh * 0.72, 0], [-Math.PI / 2, 0, 0], 1, 'w');
        y += hh;
      }
      K.ext(star(R * 1.03), 0.08, AL, [x, y, 0], [-Math.PI / 2, 0, 0]);
    }
    // crown + pinnacle
    K.cyl(0.32, 0.45, 0.6, 12, AL, [x, y + 0.3, 0]);
    for (let i = 0; i < 3; i++) K.cyl(0.26 - i * 0.06, 0.3 - i * 0.06, 0.18, 10, i % 2 ? GL : AL, [x, y + 0.7 + i * 0.25, 0]);
    K.sph(0.13, 8, 6, AL, [x, y + 1.5, 0]);
    K.cyl(0.015, 0.06, 1.6, 6, AL, [x, y + 2.3, 0]);
    return y;
  };
  tower(-1.85); tower(1.85);
  // skybridge with its supporting legs
  K.box(1.4, 0.36, 0.42, GL, [0, 4.05, 0], 0, 0.06, 'w');
  K.box(1.5, 0.08, 0.48, AL, [0, 4.27, 0]); K.box(1.5, 0.08, 0.48, AL, [0, 3.84, 0]);
  for (const d of [-1, 1]) K.beam([d * 0.55, 3.84, 0], [d * 1.05, 2.0, 0], 0.07, DK);
  // podium, park and fountain pool
  K.box(7.6, 0.9, 3.4, '#ece4d6', [0, 0.45, -0.4], 0, 0.08);
  for (let x = -3.4; x <= 3.4; x += 0.6) K.box(0.36, 0.4, 0.04, GL, [x, 0.5, 1.33], 0, 0, 'w');
  K.box(5.0, 0.12, 1.6, P.stone, [0, 0.06, 3.0]);
  K.box(4.6, 0.14, 1.2, P.water, [0, 0.07, 3.0], 0, 0, 'w');
  for (const x of [-1.6, -0.5, 0.5, 1.6]) K.cyl(0.04, 0.09, 0.55, 5, '#e6f6ff', [x, 0.4, 3.0], 0, 1, 'w');
  for (const [x, z, s] of [[-4.6, 2.6, 0.9], [4.6, 2.8, 0.9], [-3.2, 4.6, 0.75], [3.2, 4.6, 0.75], [-5.0, -1.6, 0.8], [5.0, -1.8, 0.8]]) K.tree(x, z, s);
  return K.build('petronas');
}
