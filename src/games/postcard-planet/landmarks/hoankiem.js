import { kit, P } from './kit.js';

// Hoàn Kiếm Lake, Hà Nội: Turtle Tower on its islet, red Thê Húc bridge to Ngọc Sơn temple on Jade Island
export default function build(T) {
  const K = kit(T), RED = '#d93a2f', RED2 = '#a82a24', TOWER = '#e6dbb8', MOSS = '#b9b08a', WALL = '#f0c95a', TILE = '#8a4a3a';
  K.plinth();
  // the lake with a stone rim
  K.cyl(5.25, 5.25, 0.14, 30, P.stone, [0, 0.07, -0.3]);
  K.cyl(5.05, 5.05, 0.18, 30, '#56b9cf', [0, 0.06, -0.3], 0, 1, 'w');
  const roof = (x, y, z, len, w, h, col = TILE, ry = 0) =>
    K.add(new T.CylinderGeometry(0.5, 0.5, len, 3), col, [x, y + h * 0.25, z], [-Math.PI / 2, ry, Math.PI / 2], [w * 1.16, 1, h * 1.33]);
  // Turtle Tower islet
  const tx = -1.9, tz = -1.0;
  K.hill([[1.25, -0.05], [1.1, 0.25], [0.6, 0.42], [0, 0.45]], 10, 0.08, (x, y) => (y > 0.3 ? P.grass : '#9a8f7a'), [tx, 0, tz], 1, 3);
  const tw = (w, h, y, col = TOWER) => K.box(w, h, w * 0.85, col, [tx, y + h / 2, tz], 0, 0.04);
  tw(1.35, 1.25, 0.4); tw(1.12, 0.9, 1.65); tw(0.86, 0.7, 2.55);
  for (const [w, y] of [[1.5, 1.65], [1.25, 2.55], [1.0, 3.25]]) K.box(w, 0.1, w * 0.88, MOSS, [tx, y, tz]);
  // arched openings: big on the ground floor, small upstairs, on all four sides
  for (let f = 0; f < 4; f++) {
    const r = (f * Math.PI) / 2, s = Math.sin(r), c = Math.cos(r);
    const face = (w, y, n, ow, oh, d) => {
      for (let i = 0; i < n; i++) {
        const k = (i - (n - 1) / 2) * (w / n);
        K.box(ow, oh, 0.06, '#5a4c46', [tx + s * d + c * k, y, tz + c * d * 0.85 - s * k], [0, r, 0]);
        K.cyl(ow / 2, ow / 2, 0.06, 8, '#5a4c46', [tx + s * d + c * k, y + oh / 2, tz + c * d * 0.85 - s * k], [Math.PI / 2, 0, -r]);
      }
    };
    face(1.35, 0.85, 1, 0.42, 0.55, 0.69);
    face(1.12, 1.95, 3, 0.16, 0.32, 0.57);
    face(0.86, 2.8, 2, 0.14, 0.26, 0.44);
  }
  // little pavilion top with curled roof
  K.box(0.5, 0.35, 0.5, TOWER, [tx, 3.47, tz]);
  K.cyl(0, 0.55, 0.45, 4, TILE, [tx, 3.85, tz], [0, Math.PI / 4, 0]);
  K.sph(0.08, 6, 4, P.gold, [tx, 4.12, tz]);
  K.tree(tx + 0.75, tz - 0.55, 0.5, P.dgreen, 0.25);
  // Jade Island with Ngọc Sơn temple
  const jx = 2.7, jz = -2.6;
  K.hill([[1.9, -0.05], [1.75, 0.3], [1.0, 0.45], [0, 0.48]], 12, 0.08, (x, y) => (y > 0.3 ? P.green : '#9a8f7a'), [jx, 0, jz], [1.1, 1, 1], 7);
  K.box(2.0, 0.9, 1.3, WALL, [jx, 0.9, jz + 0.1], 0, 0.04);
  for (const k of [-0.6, 0, 0.6]) K.box(0.36, 0.55, 0.05, RED2, [jx + k, 0.78, jz + 0.77]);
  roof(jx, 1.35, jz + 0.1, 2.5, 1.7, 0.75);
  K.box(1.2, 0.4, 0.9, WALL, [jx, 1.95, jz + 0.1]);
  roof(jx, 2.15, jz + 0.1, 1.6, 1.2, 0.55);
  for (const d of [-1, 1]) K.cyl(0, 0.08, 0.3, 4, P.gold, [jx + d * 1.25, 1.75, jz + 0.1]);
  K.tree(jx - 1.3, jz - 0.7, 0.75, P.dgreen, 0.3); K.tree(jx + 1.3, jz - 0.6, 0.65, P.green, 0.3);
  // Thê Húc bridge: a humped red wooden bridge from the shore to the island
  const A = new T.Vector3(0.2, 0, 4.9), B = new T.Vector3(2.4, 0, -1.35), N = 12;
  const at = (t) => { const p = A.clone().lerp(B, t); p.x += Math.sin(t * Math.PI) * -0.9; p.y = 0.3 + Math.sin(t * Math.PI) * 0.75; return p; };
  const side = new T.Vector3();
  for (let i = 0; i < N; i++) {
    const p0 = at(i / N), p1 = at((i + 1) / N), mid = p0.clone().add(p1).multiplyScalar(0.5), d = p1.clone().sub(p0);
    side.set(-d.z, 0, d.x).normalize();
    K.beam([p0.x, p0.y, p0.z], [p1.x, p1.y, p1.z], 0.22, RED2);
    for (const k of [-0.32, -0.11, 0.11, 0.32]) K.beam([p0.x + side.x * k, p0.y + 0.13, p0.z + side.z * k], [p1.x + side.x * k, p1.y + 0.13, p1.z + side.z * k], 0.2, RED);
    for (const k of [-0.42, 0.42]) {
      K.beam([p0.x + side.x * k, p0.y + 0.62, p0.z + side.z * k], [p1.x + side.x * k, p1.y + 0.62, p1.z + side.z * k], 0.07, RED);
      K.box(0.08, 0.5, 0.08, RED, [p0.x + side.x * k, p0.y + 0.4, p0.z + side.z * k]);
    }
    if (i % 3 === 1) for (const k of [-0.3, 0.3]) K.box(0.1, mid.y, 0.1, RED2, [mid.x + side.x * k, mid.y / 2, mid.z + side.z * k]);
  }
  // red gate at the shore end
  for (const k of [-0.62, 0.62]) K.box(0.16, 1.6, 0.16, RED, [0.2 + k, 0.8, 5.3]);
  K.box(1.6, 0.14, 0.22, RED, [0.2, 1.5, 5.3]); K.box(1.9, 0.1, 0.3, TILE, [0.2, 1.65, 5.3]);
  // Pen Tower (Tháp Bút) on the shore and old banyan trees
  K.box(0.7, 0.3, 0.7, P.stone, [-1.6, 0.15, 5.0]);
  K.cyl(0.12, 0.3, 2.4, 6, '#e8dcc0', [-1.6, 1.5, 5.0]);
  K.cyl(0, 0.12, 0.35, 6, '#3d3550', [-1.6, 2.87, 5.0]);
  for (const [x, z, s] of [[-4.4, 2.6, 0.9], [4.6, 2.2, 0.85], [-4.9, -1.6, 0.8], [-2.8, -4.6, 0.9], [0.6, -5.4, 0.75], [4.8, -1.0, 0.7], [3.4, 4.6, 0.7]]) {
    const a = Math.atan2(x, z), r = 5.55;
    K.tree(Math.sin(a) * r, Math.cos(a) * r - 0.3, s, P.green);
  }
  // a tiny swan pedal boat
  K.box(0.5, 0.18, 0.3, P.white, [-0.6, 0.2, 1.6], [0, 0.6, 0], 0.06);
  K.box(0.07, 0.3, 0.07, P.white, [-0.45, 0.38, 1.5]);
  return K.build('hoankiem');
}
