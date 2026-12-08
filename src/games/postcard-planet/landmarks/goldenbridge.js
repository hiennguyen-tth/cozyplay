import { kit, P, noise } from './kit.js';

// Golden Bridge (Cầu Vàng), Bà Nà Hills: a curving golden walkway held up by two giant weathered stone hands
export default function build(T) {
  const K = kit(T), GOLD = '#f2c14e', GOLD2 = '#c98f2a';
  K.plinth(6.2, P.green, P.dirt);
  // forested mountainside rising behind
  K.terrain(6.2, 6, 30, (x, z) => Math.max(0, -z - 1) * 0.35 + 0.12 * noise(x, 0, z), (x, y) => (y > 1.2 ? P.dgreen : P.green), 0.01);
  // mountain shoulders that the bridge ends rest on
  const MT = (x, y, z, n) => (n.y < 0.22 ? '#8a8a80' : noise(x * 2, y, z * 2) > 0.3 ? '#4f9a5a' : P.dgreen);
  K.hill([[2.8, -0.05], [2.5, 1.4], [1.9, 3.2], [1.0, 4.4], [0, 4.6]], 10, 0.18, MT, [-5.3, 0, 0.0], [1, 1, 1.2], 3);
  K.hill([[2.8, -0.05], [2.5, 1.4], [1.9, 3.2], [1.0, 4.4], [0, 4.6]], 10, 0.18, MT, [5.3, 0, -0.2], [1, 1, 1.2], 9);
  // the walkway: an arc in plan at deck height DY
  const HS = 1.6, DY = 4.6, R = 4.6, CZ = 1.3, A0 = -1.3, A1 = 1.3, NS = 16;
  const pt = (a, r = R) => [Math.sin(a) * r, CZ - Math.cos(a) * r];
  for (let i = 0; i < NS; i++) {
    const a0 = A0 + (A1 - A0) * (i / NS), a1 = A0 + (A1 - A0) * ((i + 1) / NS), am = (a0 + a1) / 2;
    const [x, z] = pt(am), L = R * (a1 - a0) + 0.04;
    K.box(L, 0.28, 1.15, GOLD, [x, DY, z], [0, -am, 0]);
    K.box(L, 0.06, 0.95, '#f7d77a', [x, DY + 0.16, z], [0, -am, 0]);
    for (const rr of [R - 0.56, R + 0.56]) {
      const [rx, rz] = pt(am, rr), [px, pz] = pt(a0, rr);
      K.box(L, 0.06, 0.06, GOLD2, [rx, DY + 0.75, rz], [0, -am, 0]);
      K.box(0.07, 0.6, 0.07, GOLD2, [px, DY + 0.45, pz]);
      // flower boxes along the rail
      if (i % 2 === 0) K.box(L * 0.7, 0.14, 0.14, '#b77bd6', [rx + (rr < R ? 0.1 : -0.1) * Math.sin(am), DY + 0.25, rz - (rr < R ? 0.1 : -0.1) * Math.cos(am)], [0, -am, 0]);
    }
  }
  // the two hands: forearm from the slope, palm under the deck, fingers curling up the outer edge
  const STONE = (x, y, z) => { const v = noise(x * 2.4, y * 2.0, z * 2.4); return v > 0.5 ? '#86a56e' : v < -0.45 ? '#7f7a74' : '#a19a90'; };
  for (const [a, lean] of [[-0.5, 1], [0.5, -1]]) {
    const m = K.mark();
    // local hand: palm up at y=0, fingers along +x side (outer = -z local), built then rotated onto the arc
    K.box(1.9, 0.5, 1.5, STONE, [0, -0.25, 0], 0, 0.18);
    for (let f = 0; f < 4; f++) {
      const fx = -0.66 + f * 0.44, len = [0.5, 0.62, 0.58, 0.46][f];
      K.cyl(0.17, 0.2, 0.45, 7, STONE, [fx, -0.08, -0.72], [Math.PI / 2 - 0.3, 0, 0]);
      K.cyl(0.15, 0.17, len, 7, STONE, [fx, 0.1 + len / 2, -0.86], [-0.12, 0, 0]);
      K.sph(0.15, 7, 5, STONE, [fx, 0.1 + len, -0.82]);
    }
    K.cyl(0.18, 0.22, 0.9, 7, STONE, [0.95, 0.15, 0.55], [0.5, 0, -0.9]);
    // wrist + forearm going down and back into the hillside
    K.cyl(0.62, 0.75, 1.0, 9, STONE, [0, -0.85, 0.35], [0.35, 0, 0]);
    const L = (DY - 0.15) / HS - 0.9;
    K.cyl(0.66, 0.95, L, 9, STONE, [0, -L / 2 - 1.1, 0.75], [0.18, 0, 0.06 * lean]);
    const [x, z] = pt(a);
    K.since(m, (g) => { g.scale(HS, HS, HS); g.rotateY(Math.PI - a); g.translate(x, DY - 0.15, z); });
  }
  for (const [x, z] of [[-3.4, 3.4], [3.6, 3.0], [-2.6, -4.6], [2.8, -4.4], [-0.2, -5.4], [1.6, 4.6], [-1.4, 4.9], [-4.4, -3.6]]) K.pine(x, z, 1.0, P.dgreen, Math.max(0, -z - 1) * 0.35 - 0.05);
  K.cloud(-3.8, 2.4, 3.2, 0.9); K.cloud(3.0, 1.8, 3.6, 0.8); K.cloud(0.4, 2.6, -1.6, 0.7);
  return K.build('goldenbridge');
}
