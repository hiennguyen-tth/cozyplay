import { kit, P, noise } from './kit.js';

// Table Mountain, Cape Town: a long flat-topped massif wearing its "tablecloth" cloud, Lion's Head, a cable car
// and the colourful houses of the city below
export default function build(T) {
  const K = kit(T), CL = '#8f93a6', CL2 = '#767a8e', GR = '#7fae6a';
  K.plinth(6.2, '#9fcf6a', P.dirt);
  // the massif: a segmented block, tapered and roughened on the sides, dead flat on top
  const g = new T.BoxGeometry(10.4, 5.2, 3.2, 14, 6, 4), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i) + 2.6, z = p.getZ(i), t = y / 5.2;
    const top = y > 5.19, k = top ? 0.06 : 0.28;
    p.setXYZ(i, x * (1 - 0.1 * t) + k * noise(x, y, z), y + (top ? 0 : 0.1 * noise(z, x, y)), z * (1 - 0.25 * t) + (z > 0 ? 1 : -1) * k * Math.abs(noise(x * 1.3, y * 1.7, 2)) + (z > 0 ? (1 - t) * 0.9 : 0));
  }
  K.add(g, (x, y, z, n) => (n.y > 0.75 ? (y > 5 ? '#9aa88a' : GR) : y < 1.6 ? GR : Math.floor(y * 2.2) % 3 === 0 ? CL2 : CL), [0, 0, -2.8]);
  // Devil's Peak and Lion's Head on either side
  K.hill([[2.2, -0.05], [1.8, 2.0], [1.0, 4.2], [0, 5.0]], 8, 0.2, (x, y, z, n) => (y < 1.4 ? GR : n.y < 0.5 ? CL2 : CL), [-5.0, 0, -2.4], [1, 1, 0.9], 4);
  K.hill([[1.9, -0.05], [1.6, 1.5], [1.1, 2.9], [0.5, 3.6], [0, 3.75]], 8, 0.15, (x, y, z, n) => (y < 1.2 ? GR : y > 2.8 ? '#a7a39a' : CL), [5.0, 0, -0.6], [1, 1, 1], 9);
  // the "tablecloth": a flat cloud lying on top and spilling over the front edge
  for (let x = -4.2; x <= 4.2; x += 1.05) {
    K.ico(0.75, '#ffffff', [x, 5.35, -2.9 + Math.sin(x * 2) * 0.2], [1.3, 0.45, 1.2], 1);
    K.ico(0.45, '#ffffff', [x + 0.4, 4.85, -1.3], [1.2, 0.9, 0.6], 1);
  }
  // cable car: line up the face with a round cabin
  K.beam([1.6, 0.6, 1.2], [2.4, 5.2, -1.6], 0.03, '#3d3550');
  K.cyl(0.25, 0.25, 0.3, 10, '#e4503f', [2.12, 3.3, -0.62]); K.cyl(0.26, 0.26, 0.1, 10, '#fbf6ec', [2.12, 3.48, -0.62]);
  K.box(0.5, 0.35, 0.4, P.white, [1.6, 0.4, 1.3]); K.box(0.6, 0.4, 0.5, '#dcd3c6', [2.4, 5.3, -1.7]);
  // Bo-Kaap style colourful houses at the foot
  const C = ['#f6a3bd', '#f5cf55', '#7fd0b8', '#8fd0f0', '#ef7f3a', '#b39ddb', '#e4503f'];
  let n = 0;
  for (let row = 0; row < 2; row++) for (let i = 0; i < 9; i++) {
    const x = -4.0 + i * 0.95 + row * 0.45, z = 2.4 + row * 1.0, h = 0.55 + ((i * 7 + row) % 3) * 0.15;
    if (Math.hypot(x, z) > 5.6) continue;
    K.box(0.8, h, 0.7, C[n++ % C.length], [x, h / 2, z], 0, 0.04);
    K.box(0.84, 0.06, 0.74, '#fbf6ec', [x, h + 0.03, z]);
    K.box(0.18, 0.3, 0.03, '#4a3f58', [x, 0.15, z + 0.36]);
  }
  // protea bushes
  for (const [x, z] of [[-3.0, 0.9], [-1.4, 1.2], [0.6, 0.9], [3.6, 1.6], [-4.6, 1.8], [4.6, 3.0]]) { K.ico(0.3, '#5f9a5a', [x, 0.2, z], [1, 0.7, 1]); K.ico(0.12, P.pink, [x + 0.1, 0.42, z + 0.1]); }
  return K.build('tablemountain');
}
