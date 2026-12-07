import { kit, P } from './kit.js';

export default function build(T) {
  const K = kit(T), TRV = '#ecca94', TRV2 = '#d9b27a', SEAT = '#e3c08c';
  K.plinth();
  const A = 5.3, B = 4.4, N = 24, TH = 1.45; // ellipse radii, bays, tier height
  const pt = (t, k = 1) => [Math.cos(t) * A * k, Math.sin(t) * B * k];
  // a bay panel: rectangle with n arched openings stacked
  const panel = (w, tiers, attic) => {
    const s = new T.Shape(), H = tiers * TH + (attic ? 0.9 : 0);
    s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, H); s.lineTo(-w / 2, H); s.closePath();
    for (let i = 0; i < tiers; i++) {
      const hw = w * 0.3, y0 = i * TH + 0.22, y1 = y0 + TH * 0.5, hole = new T.Path();
      hole.moveTo(-hw, y0); hole.lineTo(hw, y0); hole.lineTo(hw, y1);
      hole.absarc(0, y1, hw, 0, Math.PI, false); hole.lineTo(-hw, y0);
      s.holes.push(hole);
    }
    const g = new T.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false, curveSegments: 3 });
    g.translate(0, 0, -0.25); return g;
  };
  const broken = (t) => { const d = Math.cos(t - 0.9); return d > 0.55 ? (d > 0.85 ? 1 : 2) : 0; };
  for (let i = 0; i < N; i++) {
    const t0 = (i / N) * Math.PI * 2, t1 = ((i + 1) / N) * Math.PI * 2, tm = (t0 + t1) / 2;
    for (const [k, inner] of broken(tm) ? [[1, false], [0.86, true]] : [[1, false]]) {
      const [x0, z0] = pt(t0, k), [x1, z1] = pt(t1, k), w = Math.hypot(x1 - x0, z1 - z0) + 0.02;
      const yaw = -Math.atan2(z1 - z0, x1 - x0), br = broken(tm);
      const tiers = inner ? 3 : 3 - br, attic = !inner && !br;
      K.add(panel(w, tiers, attic), (x, y, z, n) => (Math.abs(n.y) > 0.5 || y < 0.25 ? TRV2 : TRV), [(x0 + x1) / 2, 0, (z0 + z1) / 2], [0, yaw, 0]);
      if (!inner) for (let j = 1; j <= tiers; j++) K.box(w + 0.04, 0.1, 0.62, TRV2, [(x0 + x1) / 2, j * TH - 0.02, (z0 + z1) / 2], [0, yaw, 0]);
      if (!inner && br === 1) K.box(w * 0.5, 0.5, 0.5, TRV2, [(x0 + x1) / 2, TH + 0.2, (z0 + z1) / 2], [0, yaw, 0.3]);
    }
  }
  // stepped seating bowl
  const prof = [[2.55, 0.35], [2.6, 0.9]];
  for (let i = 0; i < 6; i++) prof.push([2.6 + i * 0.35, 0.9 + i * 0.42], [2.95 + i * 0.35, 0.9 + i * 0.42]);
  prof.push([4.65, 3.0]);
  K.add(new T.LatheGeometry(prof.map(([x, y]) => new T.Vector2(x, y)), N), SEAT, [0, 0, 0], [0, 0, 0], [A / 4.6, 1, B / 4.6]);
  // arena floor with the hypogeum peeking through
  K.cyl(2.75, 2.75, 0.3, N, '#f3dca8', [0, 0.15, 0], 0, [A / 4.6, 1, B / 4.6]);
  for (let i = -3; i <= 3; i++) K.box(0.08, 0.12, 2.0, TRV2, [i * 0.35 + 0.9, 0.34, 0]);
  K.box(1.6, 0.04, 1.4, '#a8714a', [-1.4, 0.32, 0]);
  for (const [x, z] of [[-5.2, 3.6], [5.0, 3.6], [-3.4, 5.1], [3.0, 5.2], [0, -5.6]]) K.tree(x, z, 0.8);
  return K.build('colosseum');
}
