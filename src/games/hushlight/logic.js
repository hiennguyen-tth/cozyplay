// Hushlight pure rules: level parsing, moonbeam tracing, collision, line of sight and BFS pathing.
// No three.js, no DOM, so tests/validate_levels.mjs can run it in Node.
export const CS = 2;                       // cell size in metres
export const DIRS = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
const WALLS = new Set(['#', 'K', 'W', 'X', 'L']);
const PROPS = new Set(['g', 'T', '/', '\\', 'o', 'Y', 'a', 'b', 'c', 'O', 'M']);
const SIGIL_GROUP = { a: 1, b: 2, c: 3 };

export const key = (x, z) => x + ',' + z;

/** Parse a level definition into a mutable runtime description. */
export function parseLevel(def) {
  const rows = def.map.replace(/^\n/, '').split('\n');
  const h = rows.length, w = Math.max(...rows.map((r) => r.length));
  const L = { def, w, h, grid: [], start: null, mirrors: {}, stands: {}, prisms: [], sigils: [], doors: [],
    items: [], dens: [], exits: [], specials: [] };
  for (let z = 0; z < h; z++) {
    const row = [];
    for (let x = 0; x < w; x++) {
      let c = rows[z][x] || '#';
      if (c === 'P') { L.start = { x, z }; c = '.'; }
      else if (c === '/' || c === '\\') { L.mirrors[key(x, z)] = { x, z, o: c, fixed: true }; c = 's'; }
      else if (c === 'o') { L.stands[key(x, z)] = { x, z }; c = 's'; }
      else if (c === 'Y') { L.prisms.push({ x, z }); }
      else if (SIGIL_GROUP[c]) { L.sigils.push({ x, z, group: SIGIL_GROUP[c], id: L.sigils.length }); }
      else if (c >= '1' && c <= '3') { L.doors.push({ x, z, group: +c, id: L.doors.length }); c = 'D'; }
      else if (c === 'J' || c === 'N' || c === 'm') { L.items.push({ x, z, kind: c, id: L.items.length }); c = '.'; }
      else if (c === 'h' || c === 'H') { L.dens.push({ x, z, big: c === 'H' }); c = '.'; }
      else if (c === 'X') { L.exits.push({ x, z }); }
      else if (c === 'O' || c === 'M' || c === 'L') { L.specials.push({ x, z, kind: c }); }
      row.push(c);
    }
    L.grid.push(row);
  }
  // pages are numbered in reading order across the level
  let p = 0;
  for (const it of L.items) if (it.kind === 'N') it.page = p++;
  return L;
}

/** Fresh puzzle state for a level (what the save file stores). */
export function initPuzzle(L) {
  const mirrors = {};
  for (const k in L.mirrors) mirrors[k] = L.mirrors[k].o;
  for (const k in L.stands) mirrors[k] = null;        // empty stand
  return { mirrors, latched: [], taken: [], carried: null, loose: [] };
}

export const cellAt = (L, x, z) => (x < 0 || z < 0 || x >= L.w || z >= L.h ? '#' : L.grid[z][x]);
export const doorOpen = (L, P, d) => L.sigils.filter((s) => s.group === d.group).every((s) => P.latched.includes(s.id));
function doorAt(L, x, z) { return L.doors.find((d) => d.x === x && d.z === z); }

/** Full wall for movement/LOS (walls, shelves, closed doors). */
export function isWall(L, P, x, z) {
  const c = cellAt(L, x, z);
  if (WALLS.has(c)) return true;
  if (c === 'D') return !doorOpen(L, P, doorAt(L, x, z));
  return false;
}
/** Solid for movement: wall or prop. Returns half-extent of the blocking box (0 = free). */
export function solidExtent(L, P, x, z) {
  if (isWall(L, P, x, z)) return CS / 2;
  const c = cellAt(L, x, z);
  if (c === 'g' || c === 'O') return 0.85;
  if (c === 'Y') return 0.75;
  if (PROPS.has(c) || c === 's') return 0.55;
  return 0;
}
const beamStops = (L, P, x, z) => {
  const c = cellAt(L, x, z);
  return WALLS.has(c) || c === 'O' || c === 'M' || (c === 'D' && !doorOpen(L, P, doorAt(L, x, z)));
};

const reflect = (o, dx, dz) => (o === '/' ? [-dz, -dx] : [dz, dx]);

/** Trace every moonbeam. Returns segments (cell-centre coords), lit cell keys and sigils hit. */
export function traceBeams(L, P) {
  const segs = [], lit = new Set(), hit = new Set(), prismsLit = new Set(), mirrorsLit = new Set();
  const seen = new Set();
  const queue = L.def.src.map((s) => ({ x: s.x, z: s.z, d: DIRS[s.dir], from: [s.x + DIRS[s.dir][0] * 0.5, s.z + DIRS[s.dir][1] * 0.5] }));
  let guard = 0;
  while (queue.length && guard++ < 64) {
    const b = queue.shift();
    let [dx, dz] = b.d, x = b.x, z = b.z, from = b.from;
    for (let steps = 0; steps < 200; steps++) {
      x += dx; z += dz;
      const k = key(x, z), sk = k + ':' + dx + ',' + dz;
      if (seen.has(sk)) break;
      seen.add(sk);
      if (beamStops(L, P, x, z)) { segs.push([from, [x - dx * 0.5, z - dz * 0.5]]); break; }
      lit.add(k);
      const c = cellAt(L, x, z);
      const sig = L.sigils.find((s) => s.x === x && s.z === z);
      if (sig) { hit.add(sig.id); segs.push([from, [x, z]]); break; }
      const mo = P.mirrors[k];
      if (c === 's' && mo) {
        segs.push([from, [x, z]]); mirrorsLit.add(k);
        [dx, dz] = reflect(mo, dx, dz); from = [x, z];
        continue;
      }
      if (c === 'Y') {
        segs.push([from, [x, z]]); prismsLit.add(k);
        queue.push({ x, z, d: [dz, -dx], from: [x, z] }, { x, z, d: [-dz, dx], from: [x, z] });
        break;
      }
    }
  }
  return { segs, lit, hit, prismsLit, mirrorsLit };
}

/** Latch newly hit sigils; returns ids that latched this call. */
export function latch(L, P, beams) {
  const fresh = [];
  for (const id of beams.hit) if (!P.latched.includes(id)) { P.latched.push(id); fresh.push(id); }
  return fresh;
}

/** Push a circle (world coords) out of solid cells. Mutates pos. */
export function collide(L, P, pos, r) {
  const cx = Math.floor(pos.x / CS), cz = Math.floor(pos.z / CS);
  for (let iter = 0; iter < 2; iter++) {
    for (let z = cz - 1; z <= cz + 1; z++) for (let x = cx - 1; x <= cx + 1; x++) {
      const e = solidExtent(L, P, x, z);
      if (!e) continue;
      const mx = x * CS + CS / 2, mz = z * CS + CS / 2;
      const nx = Math.max(mx - e, Math.min(pos.x, mx + e)), nz = Math.max(mz - e, Math.min(pos.z, mz + e));
      let dx = pos.x - nx, dz = pos.z - nz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 < 1e-9) { // centre inside the box: push out along the shortest axis
        const px = e + r - Math.abs(pos.x - mx), pz = e + r - Math.abs(pos.z - mz);
        if (px < pz) pos.x += Math.sign(pos.x - mx || 1) * px; else pos.z += Math.sign(pos.z - mz || 1) * pz;
        continue;
      }
      const d = Math.sqrt(d2), push = r - d;
      pos.x += (dx / d) * push; pos.z += (dz / d) * push;
    }
  }
  return pos;
}

/** Grid line of sight between two world points (walls only). */
export function los(L, P, ax, az, bx, bz) {
  const dist = Math.hypot(bx - ax, bz - az), n = Math.ceil(dist / 0.35);
  for (let i = 1; i < n; i++) {
    const t = i / n, x = Math.floor((ax + (bx - ax) * t) / CS), z = Math.floor((az + (bz - az) * t) / CS);
    if (isWall(L, P, x, z)) return false;
  }
  return true;
}

/** BFS from (sx,sz) to (tx,tz) over walkable cells not in `avoid`. Returns path of cells (excl. start) or null. */
export function bfs(L, P, sx, sz, tx, tz, avoid, maxNodes = 900) {
  if (sx === tx && sz === tz) return [];
  const prev = new Map(), q = [[sx, sz]], sk = key(sx, sz);
  prev.set(sk, null);
  let head = 0;
  while (head < q.length && prev.size < maxNodes) {
    const [x, z] = q[head++];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz, nk = key(nx, nz);
      if (prev.has(nk) || solidExtent(L, P, nx, nz)) continue;
      if (avoid && avoid.has(nk) && !(nx === tx && nz === tz)) continue;
      prev.set(nk, key(x, z));
      if (nx === tx && nz === tz) {
        const path = [];
        let c = nk;
        while (c && c !== sk) { const [px, pz] = c.split(',').map(Number); path.unshift([px, pz]); c = prev.get(c); }
        return path;
      }
      q.push([nx, nz]);
    }
  }
  return null;
}

/** Walkable cells reachable from a cell (for validation and wandering). */
export function reachable(L, P, sx, sz) {
  const seen = new Set([key(sx, sz)]), q = [[sx, sz]];
  while (q.length) {
    const [x, z] = q.pop();
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz, nk = key(nx, nz);
      if (seen.has(nk) || solidExtent(L, P, nx, nz)) continue;
      seen.add(nk); q.push([nx, nz]);
    }
  }
  return seen;
}

/** Cells next to (x,z) from which a player could interact with a solid prop at (x,z). */
export function adjacentFloor(L, P, x, z) {
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => [x + dx, z + dz]).filter(([a, b]) => !solidExtent(L, P, a, b));
}
