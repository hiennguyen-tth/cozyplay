import { kit, P } from './kit.js';

// Chichén Itzá: El Castillo, a nine-terrace Maya pyramid with four staircases, a temple on top and serpent heads
export default function build(T) {
  const K = kit(T), LS = '#ddd3ba', LS2 = '#bdb196', LS3 = '#9e937a', DK = '#4a3f3a';
  K.plinth(6.2, '#9fcf6a', P.dirt);
  K.pad(5.8, '#e3d7b6');
  const N = 9, H = 0.6, S0 = 7.4, DS = 0.6;
  for (let i = 0; i < N; i++) {
    const s = S0 - i * DS, y = i * H;
    K.box(s, H, s, LS, [0, y + H / 2, 0], 0, 0.04);
    K.box(s + 0.04, 0.12, s + 0.04, LS2, [0, y + H * 0.35, 0]);
  }
  const top = N * H, stairW = 1.5;
  // four staircases with balustrades
  for (let f = 0; f < 4; f++) {
    const r = (f * Math.PI) / 2, sn = Math.sin(r), cs = Math.cos(r), m = K.mark();
    const steps = 18;
    for (let k = 0; k < steps; k++) {
      const t = k / steps, z = S0 / 2 + 0.2 - t * (S0 / 2 - (S0 - (N - 1) * DS) / 2 + 0.2), y = t * top;
      K.box(stairW, top / steps + 0.02, 0.36, k % 2 ? LS : '#e8dfc8', [0, y + top / steps / 2, z - 0.1]);
    }
    for (const x of [-stairW / 2 - 0.12, stairW / 2 + 0.12]) K.beam([x, 0.3, S0 / 2 + 0.15], [x, top + 0.2, (S0 - (N - 1) * DS) / 2 - 0.1], 0.24, LS2);
    if (f === 0) for (const x of [-stairW / 2 - 0.12, stairW / 2 + 0.12]) {
      K.box(0.42, 0.36, 0.6, LS2, [x, 0.25, S0 / 2 + 0.45], 0, 0.06);
      K.box(0.36, 0.1, 0.3, '#c9503e', [x, 0.12, S0 / 2 + 0.72]);
    }
    K.since(m, (g) => g.rotateY(r));
    void sn; void cs;
  }
  // temple of Kukulcán on top
  K.box(2.6, 1.4, 2.6, LS, [0, top + 0.7, 0], 0, 0.04);
  K.box(2.8, 0.25, 2.8, LS2, [0, top + 1.45, 0]);
  K.box(2.2, 0.3, 2.2, LS, [0, top + 1.7, 0]);
  for (let f = 0; f < 4; f++) { const r = (f * Math.PI) / 2, s = Math.sin(r), c = Math.cos(r); K.box(0.55, 0.85, 0.05, DK, [s * 1.31, top + 0.45, c * 1.31], [0, r, 0]); }
  for (const x of [-0.75, 0.75]) K.box(0.4, 0.85, 0.05, DK, [x, top + 0.45, 1.31]);
  K.box(2.6, 0.12, 0.08, LS3, [0, top + 1.1, 1.32]);
  // jungle edge
  for (const [x, z, s] of [[-5.2, 2.6, 1.0], [5.2, 2.4, 0.95], [-5.0, -2.6, 1.0], [5.1, -2.8, 0.9], [-2.6, -5.3, 0.9], [2.8, -5.2, 0.95], [-3.4, 4.8, 0.8], [3.6, 4.6, 0.8]]) K.tree(x, z, s, P.dgreen);
  return K.build('chichenitza');
}
