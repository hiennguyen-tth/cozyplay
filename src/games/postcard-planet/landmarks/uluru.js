import { kit, P, noise } from './kit.js';

// Uluru: the great red sandstone monolith with its vertical gullies, Kata Tjuta domes beyond, spinifex and desert oaks
export default function build(T) {
  const K = kit(T), RD = '#d9663f', RD2 = '#b84f32', RD3 = '#e8875a';
  K.plinth(6.2, '#e39a62', '#b8673f');
  const col = (x, y, z, n) => (n.y > 0.85 ? RD3 : Math.sin(x * 4.2 + noise(x, y, z) * 1.5) > 0.55 ? RD2 : y < 0.6 ? '#c75a38' : RD);
  K.hill([[2.7, -0.05], [2.75, 0.9], [2.55, 2.4], [2.1, 3.4], [1.3, 3.95], [0.5, 4.1], [0, 4.12]], 16, 0.07, col, [0, 0, -1.0], [2.05, 1, 1.05], 2);
  // Kata Tjuta: a cluster of round domes in the distance
  for (const [x, z, r, h] of [[-4.4, -3.6, 0.9, 1.9], [-3.4, -4.2, 0.75, 1.5], [-5.0, -2.4, 0.6, 1.2], [-3.8, -2.9, 0.55, 1.1]])
    K.hill([[r, -0.05], [r, h * 0.5], [r * 0.7, h * 0.88], [0, h]], 10, 0.05, (x2, y2, z2, n) => (n.y > 0.7 ? RD3 : RD), [x, 0, z], 1, x);
  // spinifex tufts and desert oaks
  for (let i = 0; i < 22; i++) { const a = i * 2.39, r = 3.2 + (i % 5) * 0.55, x = Math.sin(a) * r, z = Math.cos(a) * r * 0.9; if (z < -1.4 && Math.abs(x) < 5) continue; K.ico(0.2 + (i % 3) * 0.06, i % 2 ? '#b8b85a' : '#9fae5a', [x, 0.1, z], [1, 0.6, 1]); }
  const oak = (x, z, s) => { K.cyl(0.05 * s, 0.08 * s, 1.6 * s, 5, '#5a4038', [x, 0.8 * s, z]); K.cyl(0.05, 0.32 * s, 1.2 * s, 6, '#4f7a4a', [x, 1.9 * s, z]); };
  oak(3.6, 3.0, 1); oak(4.4, 1.6, 0.8); oak(-3.8, 3.4, 0.9);
  // the viewing area and a little dirt path
  K.box(2.4, 0.06, 0.7, '#c98a5a', [1.0, 0.03, 4.0], [0, 0.2, 0]);
  K.box(1.4, 0.5, 0.06, '#7a5a46', [1.6, 0.3, 4.4], [0, 0.2, 0]);
  return K.build('uluru');
}
