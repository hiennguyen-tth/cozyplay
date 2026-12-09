// Node validator: every level is solvable, nothing starts solved, every item/prop is reachable,
// exits open once all sigils latch. Run: node src/games/hushlight/tests/validate_levels.mjs
import { LEVELS } from '../levels.js';
import { parseLevel, initPuzzle, traceBeams, reachable, adjacentFloor, key } from '../logic.js';

let bad = 0;
const fail = (m) => { bad++; console.log('  FAIL', m); };
for (const def of LEVELS) {
  const L = parseLevel(def), P0 = initPuzzle(L);
  console.log(`${def.id}: ${L.w}x${L.h} mirrors=${Object.keys(L.mirrors).length} stands=${Object.keys(L.stands).length} sigils=${L.sigils.length} doors=${L.doors.length} items=${L.items.map(i=>i.kind).join('')}`);
  if (!L.start) fail('no start');
  const init = traceBeams(L, P0);
  if (init.hit.size) fail('a sigil is lit at start: ' + [...init.hit]);
  // enumerate configurations
  const mk = Object.keys(L.mirrors), sk = Object.keys(L.stands), loose = L.items.filter((i) => i.kind === 'm').length;
  const hitBy = new Map();
  for (let m = 0; m < 1 << mk.length; m++) {
    const placements = [[]];
    if (loose) for (const s of sk) for (const o of ['/', '\\']) placements.push([[s, o]]);
    for (const pl of placements) {
      const P = initPuzzle(L);
      mk.forEach((k, i) => (P.mirrors[k] = m >> i & 1 ? '\\' : '/'));
      for (const [s, o] of pl) P.mirrors[s] = o;
      const b = traceBeams(L, P);
      for (const id of b.hit) if (!hitBy.has(id)) hitBy.set(id, mk.map((k) => k + P.mirrors[k]).join(' ') + (pl.length ? ' +loose@' + pl[0].join('') : ''));
    }
  }
  for (const s of L.sigils) {
    if (!hitBy.has(s.id)) fail(`sigil ${s.id} at ${s.x},${s.z} unreachable by any beam config`);
    else console.log(`  sigil ${s.id} (${s.x},${s.z}) <- ${hitBy.get(s.id)}`);
  }
  // reachability before and after latching
  const before = reachable(L, P0, L.start.x, L.start.z);
  const P1 = initPuzzle(L); P1.latched = L.sigils.map((s) => s.id);
  const after = reachable(L, P1, L.start.x, L.start.z);
  const near = (R, x, z) => adjacentFloor(L, P1, x, z).some(([a, b]) => R.has(key(a, b)));
  for (const k of [...Object.keys(L.mirrors), ...Object.keys(L.stands)]) { const [x, z] = k.split(',').map(Number); if (!near(before, x, z)) fail('mirror/stand not reachable before doors: ' + k); }
  for (const it of L.items) if (!after.has(key(it.x, it.z))) fail(`item ${it.kind} ${it.x},${it.z} unreachable`);
  for (const ex of [...L.exits, ...L.specials]) if (!near(after, ex.x, ex.z)) fail(`exit/special ${ex.x},${ex.z} unreachable`);
  for (const d of L.dens) if (!after.has(key(d.x, d.z))) fail('den unreachable ' + d.x + ',' + d.z);
  if (L.exits.length && L.doors.length && L.exits.some((ex) => near(before, ex.x, ex.z))) fail('exit reachable before solving');
  if (def.pages.length !== L.items.filter((i) => i.kind === 'N').length) fail('page text count mismatch');
}
console.log(bad ? `${bad} problem(s)` : 'ALL LEVELS OK');
process.exit(bad ? 1 : 0);
