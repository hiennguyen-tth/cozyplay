// Inkfog Isles: the parchment map that inks itself (canvas 2D). Also renders the export card.
import { W, N, CELL, HARBOR, hash, fbm } from './island.js';

const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const INKS = [['Sepia', '#4a3220'], ['Indigo', '#2b3a6b'], ['Verdigris', '#24605a'], ['Crimson', '#7a2430'], ['Gilded', '#7a5a12']];
const RED = '#9a3b2a', SERIF = 'Georgia,"Iowan Old Style","Palatino Linotype",serif';

export function parchment(w, h, seed) {
  const c = cv(w, h), x = c.getContext('2d');
  x.fillStyle = '#f1e3c2'; x.fillRect(0, 0, w, h);
  let r = seed >>> 0;
  const rnd = () => ((r = (Math.imul(r ^ (r >>> 15), 2246822507) + 0x9e3779b9) >>> 0) / 4294967296);
  for (let i = 0; i < 40; i++) {
    const px = rnd() * w, py = rnd() * h, rr = (0.05 + rnd() * 0.2) * Math.max(w, h), g = x.createRadialGradient(px, py, 0, px, py, rr);
    g.addColorStop(0, `rgba(${150 + rnd() * 40},${110 + rnd() * 30},60,${0.03 + rnd() * 0.05})`); g.addColorStop(1, 'rgba(150,110,60,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  }
  const v = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
  v.addColorStop(0, 'rgba(120,80,40,0)'); v.addColorStop(1, 'rgba(110,70,30,.38)');
  x.fillStyle = v; x.fillRect(0, 0, w, h);
  return c;
}

function washLayer(isl, S) {
  const c = cv(S), x = c.getContext('2d'), img = x.createImageData(S, S), d = img.data, M = isl.M, H = isl.H;
  for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
    const gx = ((px + 0.5) / S) * N, gy = ((py + 0.5) / S) * N, i = Math.min(N - 1, gx | 0), j = Math.min(N - 1, gy | 0), fx = gx - i, fy = gy - j;
    const h = (H[j * M + i] * (1 - fx) + H[j * M + i + 1] * fx) * (1 - fy) + (H[(j + 1) * M + i] * (1 - fx) + H[(j + 1) * M + i + 1] * fx) * fy;
    let r, g, b, a;
    if (h >= 0) {
      if (h < 0.8) [r, g, b, a] = [226, 198, 136, 0.8];
      else if (h < 7) [r, g, b, a] = [150 - h * 4, 186 - h * 3, 104, 0.62];
      else if (h < 10.5) [r, g, b, a] = [168, 156, 130, 0.62];
      else[r, g, b, a] = [236, 232, 222, 0.8];
    } else if (h > -3.5) [r, g, b, a] = [110, 186, 186, 0.18 + 0.32 * (1 + h / 3.5)];
    else[r, g, b, a] = [100, 150, 182, 0.12];
    const k = (py * S + px) * 4; d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = a * 255;
  }
  x.putImageData(img, 0, 0);
  return c;
}

// marching-squares segments of one contour level inside cell (i,j); returns [x1,y1,x2,y2,...] in cell units
function iso(a, b, c, d, L) {
  const k = (a >= L ? 8 : 0) | (b >= L ? 4 : 0) | (c >= L ? 2 : 0) | (d >= L ? 1 : 0);
  if (k === 0 || k === 15) return null;
  const t = (p, q) => (L - p) / (q - p);
  const T = [t(a, b), 0], R = [1, t(b, c)], B = [t(d, c), 1], Lf = [0, t(a, d)];
  const S = { 1: [Lf, B], 2: [B, R], 3: [Lf, R], 4: [T, R], 5: [Lf, T, B, R], 6: [T, B], 7: [Lf, T], 8: [Lf, T], 9: [T, B], 10: [T, R, Lf, B], 11: [T, R], 12: [Lf, R], 13: [B, R], 14: [Lf, B] }[k];
  return S;
}

// draw all ink of cell k at scale sc (pixels per cell)
export function drawCell(x, isl, k, sc, ink) {
  const i = k % N, j = (k - i) / N, M = isl.M, H = isl.H;
  const a = H[j * M + i], b = H[j * M + i + 1], c = H[(j + 1) * M + i + 1], d = H[(j + 1) * M + i];
  const ox = i * sc, oy = j * sc, u = sc / 6.4;
  const jit = (p, q) => (hash(Math.round((ox + p * sc) * 4), Math.round((oy + q * sc) * 4), 7) - 0.5) * 0.7 * u;
  x.strokeStyle = ink; x.lineCap = 'round';
  const line = (L, w, al, dash) => {
    const S = iso(a, b, c, d, L); if (!S) return;
    x.globalAlpha = al; x.lineWidth = w * u; x.setLineDash(dash ? [2 * u, 2.5 * u] : []);
    x.beginPath();
    for (let s = 0; s < S.length; s += 2) {
      x.moveTo(ox + S[s][0] * sc + jit(S[s][0], S[s][1]), oy + S[s][1] * sc + jit(S[s][1], S[s][0]));
      x.lineTo(ox + S[s + 1][0] * sc + jit(S[s + 1][0], S[s + 1][1]), oy + S[s + 1][1] * sc + jit(S[s + 1][1], S[s + 1][0]));
    }
    x.stroke();
  };
  line(-3.2, 0.7, 0.35, true);
  line(-0.9, 0.6, 0.45);
  line(0, 2.1, 0.95);
  for (const L of [3, 6, 9, 12]) line(L, 0.6, 0.45);
  x.setLineDash([]);
  const avg = (a + b + c + d) / 4, hr = hash(i, j, isl.s), cx = ox + sc / 2, cy = oy + sc / 2;
  const wx = -W + (i + 0.5) * CELL, wz = -W + (j + 0.5) * CELL;
  x.globalAlpha = 0.85; x.lineWidth = 0.8 * u;
  if (isl.T[k] === 3 && avg > 1.6 && avg < 9 && fbm(wx / 14, wz / 14, isl.s + 33, 3) > 0.49 && hr < 0.55) {
    x.beginPath(); x.moveTo(cx, cy + 2.2 * u); x.lineTo(cx, cy + 0.4 * u); x.stroke();
    x.beginPath(); x.moveTo(cx - 1.6 * u, cy + 0.6 * u); x.lineTo(cx, cy - 2.4 * u); x.lineTo(cx + 1.6 * u, cy + 0.6 * u); x.closePath();
    x.globalAlpha = 0.25; x.fillStyle = ink; x.fill(); x.globalAlpha = 0.85; x.stroke();
  } else if (isl.T[k] === 3 && avg > 8.5 && hr < 0.4) {
    x.beginPath(); x.moveTo(cx - 3 * u, cy + 2 * u); x.lineTo(cx, cy - 2.6 * u); x.lineTo(cx + 3 * u, cy + 2 * u); x.stroke();
    x.beginPath(); x.moveTo(cx + 0.4 * u, cy - 1.6 * u); x.lineTo(cx + 1.6 * u, cy + 1.6 * u); x.globalAlpha = 0.4; x.stroke();
  } else if (isl.T[k] <= 1 && hr < (isl.T[k] === 1 ? 0.09 : 0.012)) {
    x.globalAlpha = 0.5; x.beginPath();
    x.arc(cx - 1.2 * u, cy, 1.2 * u, Math.PI * 1.1, Math.PI * 1.9); x.arc(cx + 1.2 * u, cy, 1.2 * u, Math.PI * 1.1, Math.PI * 1.9); x.stroke();
  }
  x.globalAlpha = 1;
}

export function drawWonder(x, d, sc, ink, label = true) {
  const px = ((d.x + W) / CELL) * sc, py = ((d.z + W) / CELL) * sc, u = sc / 6.4;
  x.save(); x.translate(px, py); x.strokeStyle = RED; x.fillStyle = RED; x.lineWidth = 1.2 * u;
  x.globalAlpha = 0.9;
  x.beginPath(); x.arc(0, 0, 5.5 * u, 0, 6.283); x.stroke();
  x.beginPath();
  for (let k = 0; k < 10; k++) { const r = k % 2 ? 1.6 * u : 4 * u, a = (k / 10) * 6.283 - Math.PI / 2; x[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  x.closePath(); x.fill();
  if (label) {
    x.font = `italic 700 ${Math.round(8.5 * u)}px ${SERIF}`; x.textAlign = 'center'; x.fillStyle = ink;
    x.lineWidth = 3 * u; x.strokeStyle = 'rgba(241,227,194,.85)'; x.strokeText(d.name, 0, -8 * u); x.fillText(d.name, 0, -8 * u);
  }
  x.restore();
}

function drawHarbor(x, sc, ink) {
  const px = ((HARBOR.x + W) / CELL) * sc, py = ((HARBOR.z + W) / CELL) * sc, u = sc / 6.4;
  x.save(); x.translate(px, py); x.strokeStyle = ink; x.lineWidth = 1.3 * u; x.globalAlpha = 0.9;
  x.beginPath(); x.moveTo(0, -4 * u); x.lineTo(0, 4 * u); x.moveTo(-2.5 * u, -2 * u); x.lineTo(2.5 * u, -2 * u);
  x.moveTo(-4 * u, 1 * u); x.quadraticCurveTo(0, 7 * u, 4 * u, 1 * u); x.stroke();
  x.beginPath(); x.arc(0, -5 * u, 1.2 * u, 0, 6.283); x.stroke();
  x.restore();
}

function drawRoute(x, route, sc) {
  if (route.length < 2) return;
  const u = sc / 6.4, f = sc / CELL;
  x.save(); x.strokeStyle = RED; x.globalAlpha = 0.75; x.lineWidth = 1.1 * u; x.setLineDash([2.5 * u, 2.5 * u]); x.lineJoin = 'round';
  x.beginPath();
  route.forEach((p, n) => x[n ? 'lineTo' : 'moveTo']((p[0] + W) * f, (p[1] + W) * f));
  x.stroke(); x.restore();
}

function compass(x, cx, cy, r, ink) {
  x.save(); x.translate(cx, cy); x.strokeStyle = ink; x.fillStyle = ink; x.globalAlpha = 0.7; x.lineWidth = r / 30;
  x.beginPath(); x.arc(0, 0, r * 0.62, 0, 6.283); x.stroke();
  for (let k = 0; k < 4; k++) {
    x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(0, -r); x.lineTo(r * 0.14, 0); x.lineTo(-r * 0.14, 0); x.closePath();
    if (k === 3) x.fill(); else x.stroke();
  }
  x.font = `700 ${r * 0.36}px ${SERIF}`; x.textAlign = 'center'; x.fillText('N', 0, -r * 1.08);
  x.restore();
}

export class InkMap {
  constructor(isl, mask, S = 512, ink = INKS[0][1]) {
    this.isl = isl; this.mask = mask; this.S = S; this.ink = ink; this.sc = S / N;
    this.base = parchment(S, S, isl.seed);
    const bx = this.base.getContext('2d');
    compass(bx, S * 0.9, S * 0.11, S * 0.055, ink);
    this.wash = washLayer(isl, S);
    this.inkC = cv(S); this.tmp = cv(S); this.view = cv(S);
    this.queue = []; this.inked = new Uint8Array(N * N); this.nib = null; this.rate = 40; this.acc = 0;
    drawHarbor(this.inkC.getContext('2d'), this.sc, ink);
    this.title();
  }
  title() {
    const x = this.base.getContext('2d'), S = this.S;
    x.fillStyle = this.ink; x.globalAlpha = 0.85; x.textAlign = 'left';
    x.font = `italic 700 ${S * 0.045}px ${SERIF}`; x.fillText('Isle of ' + this.isl.name, S * 0.04, S * 0.07);
    x.globalAlpha = 1;
  }
  push(k) { if (!this.inked[k]) { this.inked[k] = 1; this.queue.push(k); } }
  // ink queued cells at a fixed rate so the map visibly draws itself; returns #cells inked
  step(dt) {
    this.acc += dt * this.rate * (1 + this.queue.length / 160);
    let n = 0; const x = this.inkC.getContext('2d');
    while (this.acc >= 1 && this.queue.length) {
      const k = this.queue.shift(); drawCell(x, this.isl, k, this.sc, this.ink); this.acc--; n++;
      const i = k % N; this.nib = [(i + 0.5) * this.sc, ((k - i) / N + 0.5) * this.sc];
    }
    if (!this.queue.length) this.acc = 0;
    return n;
  }
  flush() { while (this.queue.length) this.step(1); }
  wonder(d) { drawWonder(this.inkC.getContext('2d'), d, this.sc, this.ink); }
  compose(route, boat) {
    const S = this.S, v = this.view.getContext('2d'), t = this.tmp.getContext('2d');
    v.drawImage(this.base, 0, 0);
    t.globalCompositeOperation = 'copy'; t.drawImage(this.wash, 0, 0);
    t.globalCompositeOperation = 'destination-in'; t.drawImage(this.mask, 0, 0, S, S);
    t.globalCompositeOperation = 'source-over';
    v.drawImage(this.tmp, 0, 0); v.drawImage(this.inkC, 0, 0);
    drawRoute(v, route, this.sc);
    if (boat) {
      const f = this.sc / CELL, u = this.sc / 6.4;
      v.save(); v.translate((boat.x + W) * f, (boat.z + W) * f); v.rotate(boat.heading);
      v.fillStyle = RED; v.strokeStyle = '#f1e3c2'; v.lineWidth = 1.2 * u;
      v.beginPath(); v.moveTo(0, -6 * u); v.lineTo(3.6 * u, 4 * u); v.lineTo(-3.6 * u, 4 * u); v.closePath(); v.fill(); v.stroke();
      v.restore();
    }
    return this.view;
  }
  // zoomed crop of the composed view around the boat for the HUD; returns the crop origin and scale
  mini(c, boat, zoom = 2.2) {
    const x = c.getContext('2d'), w = this.S / zoom, f = this.sc / CELL;
    const ox = Math.max(0, Math.min(this.S - w, (boat.x + W) * f - w / 2)), oy = Math.max(0, Math.min(this.S - w, (boat.z + W) * f - w / 2));
    x.drawImage(this.view, ox, oy, w, w, 0, 0, c.width, c.height);
    return { ox, oy, k: c.width / w };
  }
}

// square window (in cells) around everything charted, so small maps are not lost on a big sheet
export function viewOf(revealed, minN = 40) {
  let i0 = N, i1 = 0, j0 = N, j1 = 0;
  for (let k = 0; k < N * N; k++) if (revealed[k]) { const i = k % N, j = (k - i) / N; i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); }
  if (i0 > i1) return { i: 0, j: 0, n: N };
  const n = Math.min(N, Math.max(minN, i1 - i0 + 9, j1 - j0 + 9));
  const c = (a, b) => Math.max(0, Math.min(N - n, Math.round((a + b) / 2 - n / 2)));
  return { i: c(i0, i1), j: c(j0, j1), n };
}
// full redraw at any size (end screen + export), everything revealed so far, cropped to `view`
export function renderMap(isl, revealed, mask, found, route, S, ink, base = true, view = { i: 0, j: 0, n: N }) {
  const c = cv(S), x = c.getContext('2d'), sc = S / view.n, full = N * sc;
  if (base) { x.drawImage(parchment(S, S, isl.seed), 0, 0); compass(x, S * 0.9, S * 0.11, S * 0.055, ink); }
  const t = cv(S), tx = t.getContext('2d');
  tx.translate(-view.i * sc, -view.j * sc);
  tx.drawImage(washLayer(isl, 512), 0, 0, full, full); tx.globalCompositeOperation = 'destination-in'; tx.drawImage(mask, 0, 0, full, full);
  x.drawImage(t, 0, 0);
  x.save(); x.translate(-view.i * sc, -view.j * sc);
  for (let k = 0; k < N * N; k++) if (revealed[k]) drawCell(x, isl, k, sc, ink);
  drawHarbor(x, sc, ink);
  drawRoute(x, route, sc);
  for (const d of isl.disc) if (found.has(d.id)) drawWonder(x, d, sc, ink);
  x.restore();
  return c;
}

// shareable card: parchment, title, map, score line
export function renderCard(o) {
  const Wd = 1200, Hd = 1560, c = cv(Wd, Hd), x = c.getContext('2d');
  x.drawImage(parchment(Wd, Hd, o.isl.seed + 1), 0, 0);
  x.fillStyle = o.ink; x.textAlign = 'center';
  x.font = `700 30px ${SERIF}`; x.globalAlpha = 0.7; x.fillText('I N K F O G   I S L E S', Wd / 2, 70); x.globalAlpha = 1;
  x.font = `italic 700 78px ${SERIF}`; x.fillText('Isle of ' + o.isl.name, Wd / 2, 152);
  x.font = `600 30px ${SERIF}`; x.globalAlpha = 0.8; x.fillText(o.sub, Wd / 2, 198); x.globalAlpha = 1;
  const m = renderMap(o.isl, o.revealed, o.mask, o.found, o.route, 1060, o.ink, false, viewOf(o.revealed));
  x.save(); x.strokeStyle = o.ink; x.lineWidth = 3; x.globalAlpha = 0.8; x.strokeRect(62, 232, 1076, 1076); x.lineWidth = 1; x.strokeRect(54, 224, 1092, 1092); x.restore();
  x.drawImage(m, 70, 240);
  compass(x, 1060, 330, 52, o.ink);
  x.fillStyle = o.ink;
  x.font = `900 64px ${SERIF}`; x.fillText(o.score.toLocaleString('en-US') + ' pts', Wd / 2, 1396);
  x.font = `600 32px ${SERIF}`; x.fillText(o.line, Wd / 2, 1446);
  if (o.url) { x.globalAlpha = 0.6; x.font = `600 24px ${SERIF}`; x.fillText(o.url, Wd / 2, 1506); }
  return c;
}
