// Lanternfall — pure deterministic rules (no DOM / Three.js, no Math.random).
// Same (seed, class, options, action log) => identical run. Used by game.js and node tests.
export const W = 25, H = 25, DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
export const WALL = 0, FLOOR = 1, DOOR = 2, OPEN = 3, STAIRS = 4;
export const idx = (x, y) => y * W + x;
export const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const pass = (t) => t === FLOOR || t === OPEN || t === STAIRS;
const opaque = (t) => t === WALL || t === DOOR;
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const man = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function hash(...a) {
  let h = 2166136261 >>> 0;
  for (const v of a) { const s = String(v) + '|'; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0;
}
export function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.i = (n) => Math.floor(f() * n); f.r = (lo, hi) => lo + f.i(hi - lo + 1); f.pick = (arr) => arr[f.i(arr.length)];
  return f;
}

export const CLASSES = {
  knight: { n: 'Knight', hp: 34, atk: 5, def: 2, crit: 0.05, skill: 'Shield Bash', cd: 6, d: 'Tough and steady. Shield Bash hits and stuns every adjacent foe.' },
  ranger: { n: 'Ranger', hp: 26, atk: 5, def: 1, crit: 0.15, skill: 'Volley', cd: 5, d: 'Keen-eyed crits. Volley shoots the 3 nearest foes in sight.' },
  mage: { n: 'Mage', hp: 25, atk: 4, def: 0, crit: 0.08, skill: 'Fireburst', cd: 6, d: 'Fragile but fiery. Fireburst blasts all foes within 2 tiles.' },
};
export const MON = {
  slime: { n: 'Gloop', hp: 7, atk: 3, def: 0, xp: 3, ai: 'chase' },
  archer: { n: 'Bone Archer', hp: 6, atk: 3, def: 0, xp: 4, ai: 'ranged' },
  golem: { n: 'Moss Golem', hp: 17, atk: 6, def: 2, xp: 7, ai: 'tank' },
  shaman: { n: 'Hex Shaman', hp: 9, atk: 2, def: 0, xp: 6, ai: 'summon' },
  wisp: { n: 'Wisp', hp: 3, atk: 2, def: 0, xp: 1, ai: 'chase' },
  boss: { n: 'Hollow Warden', hp: 44, atk: 6, def: 1, xp: 30, ai: 'boss' },
};
export const PERKS = [
  { id: 'vit', n: 'Hearty', d: '+10 max HP and heal 10', ic: '❤️' },
  { id: 'str', n: 'Sharpened', d: '+2 attack', ic: '⚔️' },
  { id: 'arm', n: 'Ironhide', d: '+1 defense', ic: '🛡️' },
  { id: 'crit', n: 'Keen Eye', d: '+10% critical chance', ic: '🎯' },
  { id: 'vamp', n: 'Leech', d: 'Heal 2 HP on every kill', ic: '🩸' },
  { id: 'thorn', n: 'Bramble', d: 'Melee attackers take 2 damage', ic: '🌵' },
  { id: 'focus', n: 'Focus', d: 'Skill cooldown −1 and ready now', ic: '✨' },
  { id: 'greed', n: 'Magpie', d: '+50% gold found', ic: '🪙' },
  { id: 'wind', n: 'Second Wind', d: 'Heal 30% on every staircase', ic: '🍃' },
  { id: 'cleave', n: 'Cleave', d: 'Attacks also hit another adjacent foe', ic: '🌀' },
  { id: 'belt', n: 'Potion Belt', d: '+2 potions right now', ic: '🧪' },
  { id: 'exec', n: 'Executioner', d: '+60% damage to foes under 40% HP', ic: '💀' },
  { id: 'lan', n: 'Bright Wick', d: '+1 lantern sight radius', ic: '🏮' },
  // Meta unlocks (class level) — never offered in Daily runs.
  { id: 'mend', n: 'Mending', d: 'Regenerate 1 HP every 4 turns', ic: '🌿', lv: 2 },
  { id: 'lucky', n: 'Lucky Find', d: 'Chests also hold a potion', ic: '🍀', lv: 3 },
  { id: 'dodge', n: 'Nimble', d: '12% chance to dodge attacks', ic: '💨', lv: 4 },
  { id: 'glass', n: 'Glass Cannon', d: '+4 attack, −8 max HP', ic: '🔮', lv: 6 },
];
export const SCROLLS = { bolt: 'Scroll of Sparks', blink: 'Scroll of Blink', map: 'Scroll of Seeing' };

export function st(s) {
  const p = s.p, P = p.perks, g = p.gear, c = CLASSES[s.cls], sum = (k) => (g.w?.[k] || 0) + (g.a?.[k] || 0) + (g.c?.[k] || 0);
  return {
    mhp: c.hp + s.bonusHp + (P.vit || 0) * 10 - (P.glass || 0) * 8 + sum('hp'),
    atk: c.atk + (P.str || 0) * 2 + (P.glass || 0) * 4 + sum('atk'),
    def: c.def + (P.arm || 0) + sum('def'),
    crit: c.crit + (P.crit || 0) * 0.1 + sum('crit'),
  };
}
export const gearVal = (g) => (g ? (g.atk || 0) * 3 + (g.def || 0) * 4 + (g.hp || 0) * 0.5 + (g.crit || 0) * 40 : 0);
export const score = (s) => s.floor * 1000 + s.kills * 50 + s.gold;
export const need = (lv) => 6 + lv * 6;

export function newRun(seed, cls = 'knight', o = {}) {
  const c = CLASSES[cls] ? cls : 'knight';
  const s = { seed: seed >>> 0, cls: c, daily: !!o.daily, ranked: !!o.ranked, meta: o.daily ? 0 : o.meta || 0,
    bonusHp: o.daily ? 0 : Math.min(10, o.meta || 0), floor: 0, turn: 0, kills: 0, gold: 0, nid: 1, log: '', over: null,
    perk: null, perkQ: 0, rr: 0, revived: 0,
    p: { x: 0, y: 0, hp: 0, lv: 1, xp: 0, cd: 0, pots: 2, scrolls: [], gear: { w: null, a: null, c: null }, perks: {} } };
  s.p.hp = st(s).mhp;
  descend(s, []);
  return s;
}

function gear(R, f) {
  const sl = R.i(3), p = f + R.i(3), pre = ['Rusty', 'Iron', 'Ember', 'Moonlit', 'Runed', 'Starforged'][Math.min(5, p >> 1)];
  if (sl === 0) return { k: 'gear', sl: 'w', n: pre + ' ' + R.pick(['Blade', 'Axe', 'Mace', 'Spear']), atk: 1 + (p >> 1), crit: R() < 0.3 ? 0.05 : 0 };
  if (sl === 1) return { k: 'gear', sl: 'a', n: pre + ' ' + R.pick(['Mail', 'Plate', 'Cloak', 'Vest']), def: 1 + ((p / 3) | 0), hp: R() < 0.3 ? 4 : 0 };
  return { k: 'gear', sl: 'c', n: pre + ' ' + R.pick(['Charm', 'Ring', 'Amulet']), hp: 4 + p * 2, atk: R() < 0.25 ? 1 : 0 };
}
function loot(R, f) {
  const r = R();
  if (r < 0.45) return gear(R, f);
  if (r < 0.72) return { k: 'scroll', v: R.pick(['bolt', 'blink', 'map']) };
  return { k: 'potion' };
}

function mk(s, k, x, y) {
  const D = MON[k], f = s.floor - 1, hp = Math.round(D.hp * (1 + 0.24 * f) * (k === 'boss' ? 1 + 0.25 * (s.floor / 5 - 1) : 1));
  const m = { id: s.nid++, k, x, y, hp, mhp: hp, atk: D.atk + Math.floor(f * 0.6), def: D.def + Math.floor(f / 4), awake: 0, stun: 0, cd: 2, sum: 0, tk: 0, slam: 0 };
  s.mons.push(m); return m;
}

export function genFloor(s) {
  const f = s.floor, R = rng(hash(s.seed, f, 'map')), g = new Uint8Array(W * H), rooms = [], boss = f % 5 === 0;
  const carve = (r) => { for (let j = r.y; j < r.y + r.h; j++) for (let i = r.x; i < r.x + r.w; i++) g[idx(i, j)] = FLOOR; };
  if (boss) rooms.push({ x: 10, y: 19, w: 5, h: 4 }, { x: 6, y: 2, w: 13, h: 11 });
  else {
    for (let t = 0; t < 200 && rooms.length < 8; t++) {
      const w = R.r(4, 7), h = R.r(4, 6), x = R.r(1, W - w - 1), y = R.r(1, H - h - 1);
      if (rooms.every((r) => x + w + 1 < r.x || r.x + r.w + 1 < x || y + h + 1 < r.y || r.y + r.h + 1 < y)) rooms.push({ x, y, w, h });
    }
    rooms.sort((a, b) => a.x + a.y * 0.5 - (b.x + b.y * 0.5));
  }
  rooms.forEach(carve);
  const cx = (r) => r.x + (r.w >> 1), cy = (r) => r.y + (r.h >> 1);
  const tunnel = (a, b) => {
    let x = cx(a), y = cy(a); const X = cx(b), Y = cy(b);
    const sx = () => { while (x !== X) { x += Math.sign(X - x); g[idx(x, y)] = FLOOR; } };
    const sy = () => { while (y !== Y) { y += Math.sign(Y - y); g[idx(x, y)] = FLOOR; } };
    if (R() < 0.5) { sx(); sy(); } else { sy(); sx(); }
  };
  for (let i = 1; i < rooms.length; i++) tunnel(rooms[i - 1], rooms[i]);
  if (rooms.length > 4) tunnel(rooms[0], rooms[2 + R.i(rooms.length - 2)]);
  const inRoom = (x, y) => rooms.some((r) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (g[idx(x, y)] !== FLOOR || inRoom(x, y)) continue;
    const l = g[idx(x - 1, y)], r = g[idx(x + 1, y)], u = g[idx(x, y - 1)], d = g[idx(x, y + 1)];
    const hz = !l && !r && u && d, vt = !u && !d && l && r;
    const nearRoom = inRoom(x - 1, y) || inRoom(x + 1, y) || inRoom(x, y - 1) || inRoom(x, y + 1);
    if ((hz || vt) && nearRoom && R() < 0.5) g[idx(x, y)] = DOOR;
  }
  s.map = g; s.rooms = rooms; s.seen = new Uint8Array(W * H); s.vis = new Uint8Array(W * H);
  s.mons = []; s.items = []; s.boss = boss; s.bossDead = 0; s.cr = rng(hash(s.seed, f, 'combat'));
  const st0 = rooms[0]; s.p.x = cx(st0); s.p.y = boss ? st0.y + st0.h - 1 : cy(st0);
  // stairs: farthest reachable room tile
  const d = dist(s, s.p.x, s.p.y, true);
  let best = -1, si = 0;
  if (boss) si = idx(12, 3);
  else for (let i = 0; i < W * H; i++) if (d[i] < 999 && inRoom(i % W, (i / W) | 0) && d[i] > best) { best = d[i]; si = i; }
  g[si] = STAIRS; s.stairs = { x: si % W, y: (si / W) | 0 };
  const used = new Set([idx(s.p.x, s.p.y), si]);
  const free = (any) => {
    for (let t = 0; t < 400; t++) {
      const r = any ? R.pick(rooms) : rooms[1 + R.i(rooms.length - 1)], x = R.r(r.x, r.x + r.w - 1), y = R.r(r.y, r.y + r.h - 1), i = idx(x, y);
      if (g[i] === FLOOR && !used.has(i) && Math.abs(x - s.p.x) + Math.abs(y - s.p.y) > 3) { used.add(i); return { x, y }; }
    }
    return null;
  };
  const item = (o, at) => { if (at) s.items.push({ id: s.nid++, x: at.x, y: at.y, ...o }); };
  if (boss) {
    const b = mk(s, 'boss', 12, 6); used.add(idx(12, 6)); b.cd = 0;
    for (let i = 0; i < 2 + (f >> 3); i++) { const q = free(); if (q) mk(s, f >= 10 && i % 2 ? 'archer' : 'slime', q.x, q.y); }
    item({ k: 'potion' }, { x: 11, y: 20 }); used.add(idx(11, 20));
  } else {
    const pool = ['slime', 'slime', 'archer'];
    if (f >= 2) pool.push('shaman', 'slime');
    if (f >= 3) pool.push('golem', 'archer');
    if (f >= 6) pool.push('golem', 'shaman', 'archer');
    const n = Math.min(4 + Math.floor(f * 1.3), 15);
    for (let i = 0; i < n; i++) { const q = free(); if (q) mk(s, R.pick(pool), q.x, q.y); }
    for (let i = R.r(4, 7); i > 0; i--) item({ k: 'gold', v: R.r(3, 6) + f * 2 }, free(true));
    for (let i = R.r(1, 2); i > 0; i--) item({ k: 'chest', v: R.r(5, 12) + f * 3, c: loot(R, f) }, free());
    if (R() < 0.6) item({ k: 'potion' }, free(true));
    if (R() < 0.35) item({ k: 'scroll', v: R.pick(['bolt', 'blink', 'map']) }, free(true));
    if (R() < 0.3) item(gear(R, f), free());
  }
  fov(s);
}

function dist(s, x0, y0, doors) {
  const d = new Int16Array(W * H).fill(999), q = [idx(x0, y0)]; d[q[0]] = 0;
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % W, y = (i / W) | 0;
    for (let k = 0; k < 4; k++) {
      const nx = x + DX[k], ny = y + DY[k]; if (!inb(nx, ny)) continue;
      const j = idx(nx, ny), t = s.map[j];
      if (d[j] < 999 || !(pass(t) || (doors && t === DOOR))) continue;
      d[j] = d[i] + 1; q.push(j);
    }
  }
  return d;
}
export function los(s, x0, y0, x1, y1) {
  let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), e = dx + dy, x = x0, y = y0;
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  while (x !== x1 || y !== y1) {
    if ((x !== x0 || y !== y0) && opaque(s.map[idx(x, y)])) return false;
    const e2 = 2 * e; if (e2 >= dy) { e += dy; x += sx; } if (e2 <= dx) { e += dx; y += sy; }
  }
  return true;
}
export function fov(s) {
  const p = s.p, r = 5 + (p.perks.lan || 0); s.vis.fill(0);
  for (let y = p.y - r; y <= p.y + r; y++) for (let x = p.x - r; x <= p.x + r; x++) {
    if (!inb(x, y) || (x - p.x) ** 2 + (y - p.y) ** 2 > r * r + r) continue;
    if (los(s, p.x, p.y, x, y)) { const i = idx(x, y); s.vis[i] = 1; s.seen[i] = 1; }
  }
}
export const monAt = (s, x, y) => s.mons.find((m) => m.x === x && m.y === y && m.hp > 0);
const itemAt = (s, x, y) => s.items.find((i) => i.x === x && i.y === y);
const blocked = (s, x, y) => !pass(s.map[idx(x, y)]) || monAt(s, x, y) || (s.p.x === x && s.p.y === y) || s.items.some((i) => i.k === 'chest' && i.x === x && i.y === y);

const roll = (atk, def, R) => Math.max(1, Math.round(atk) - def + R.i(3) - 1);

export function gainXp(s, n, ev) {
  const p = s.p; p.xp += n;
  while (p.xp >= need(p.lv)) { p.xp -= need(p.lv); p.lv++; s.perkQ++; ev.push({ t: 'levelup', lv: p.lv }); }
  if (s.perkQ && !s.perk) offer(s);
}
export function offer(s) {
  const pool = PERKS.filter((k) => !k.lv || s.meta >= k.lv), R = rng(hash(s.seed, 'perk', s.p.lv - s.perkQ + 1, s.rr)), out = [];
  while (out.length < 3) { const k = R.pick(pool).id; if (!out.includes(k)) out.push(k); }
  s.perk = out;
}
function addGold(s, v, ev, x, y) { v = Math.round(v * (1 + 0.5 * (s.p.perks.greed || 0))); s.gold += v; ev.push({ t: 'gold', v, x, y }); }

function kill(s, m, ev) {
  m.hp = 0; s.mons = s.mons.filter((o) => o !== m); s.kills++;
  ev.push({ t: 'die', id: m.id, k: m.k, x: m.x, y: m.y });
  const v = s.p.perks.vamp; if (v) heal(s, 2 * v, ev);
  if (m.k === 'boss') { s.bossDead = 1; ev.push({ t: 'unlock' }); addGold(s, 40 + s.floor * 4, ev, m.x, m.y); s.p.pots++; ev.push({ t: 'msg', m: 'The Warden falls! The stairs are open.' }); }
  else if (s.cr() < 0.35) addGold(s, 2 + s.floor, ev, m.x, m.y);
  gainXp(s, MON[m.k].xp, ev);
}
function heal(s, n, ev) { const mh = st(s).mhp, h = Math.min(n, mh - s.p.hp); if (h > 0) { s.p.hp += h; ev.push({ t: 'heal', v: h }); } }

function strike(s, m, ev, mult = 1, kind = 'atk') {
  const S = st(s), crit = s.cr() < S.crit;
  let d = roll(S.atk * mult, m.def, s.cr);
  if (s.p.perks.exec && m.hp < m.mhp * 0.4) d = Math.round(d * (1 + 0.6 * s.p.perks.exec));
  if (crit) d = Math.round(d * 1.8);
  m.hp -= d; m.awake = 1;
  ev.push({ t: kind, a: 'p', b: m.id, dmg: d, crit, x: m.x, y: m.y });
  if (m.hp <= 0) kill(s, m, ev);
}
function hurt(s, m, ev, mult = 1, kind = 'hit') {
  const p = s.p;
  if (p.perks.dodge && s.cr() < 0.12 * p.perks.dodge) { ev.push({ t: kind, a: m.id, b: 'p', dmg: 0, miss: 1, x: p.x, y: p.y }); return; }
  const d = roll(m.atk * mult, st(s).def, s.cr); p.hp -= d;
  ev.push({ t: kind, a: m.id, b: 'p', dmg: d, x: p.x, y: p.y });
  if (kind === 'hit' && p.perks.thorn && m.hp > 0) { m.hp -= 2 * p.perks.thorn; ev.push({ t: 'thorn', b: m.id, dmg: 2 * p.perks.thorn, x: m.x, y: m.y }); if (m.hp <= 0) kill(s, m, ev); }
  if (p.hp <= 0 && !s.over) { p.hp = 0; s.over = 'dead'; ev.push({ t: 'death' }); }
}
function stepM(s, m, d, dir, ev) {
  const cur = d[idx(m.x, m.y)]; let bx = -1, by = -1, bv = cur;
  for (let k = 0; k < 4; k++) {
    const nx = m.x + DX[k], ny = m.y + DY[k]; if (!inb(nx, ny) || blocked(s, nx, ny)) continue;
    const v = d[idx(nx, ny)]; if (v >= 999) continue;
    if (dir > 0 ? v < bv : v > bv) { bv = v; bx = nx; by = ny; }
  }
  if (bx >= 0) { ev.push({ t: 'mmove', id: m.id, fx: m.x, fy: m.y, x: bx, y: by }); m.x = bx; m.y = by; }
}
function summon(s, m, ev) {
  for (let k = 0; k < 4; k++) {
    const nx = m.x + DX[(k + s.turn) % 4], ny = m.y + DY[(k + s.turn) % 4];
    if (inb(nx, ny) && !blocked(s, nx, ny)) { const w = mk(s, 'wisp', nx, ny); w.awake = 1; ev.push({ t: 'summon', id: m.id, n: w.id, x: nx, y: ny }); return true; }
  }
  return false;
}
function monsTurn(s, ev) {
  const d = dist(s, s.p.x, s.p.y, false), p = s.p;
  for (const m of s.mons.slice()) {
    if (m.hp <= 0 || s.over) continue;
    if (!m.awake) { if (s.vis[idx(m.x, m.y)]) { m.awake = 1; ev.push({ t: 'alert', id: m.id }); } continue; }
    if (m.stun > 0) { m.stun--; continue; }
    const md = man(m, p), ai = MON[m.k].ai, see = s.vis[idx(m.x, m.y)];
    if (ai === 'tank' && (m.tk ^= 1)) continue;
    if (ai === 'ranged') {
      if (md === 1) hurt(s, m, ev);
      else if (see && cheb(m, p) <= 4 && los(s, m.x, m.y, p.x, p.y)) hurt(s, m, ev, 0.85, 'shot');
      else stepM(s, m, d, 1, ev);
    } else if (ai === 'summon') {
      m.cd--;
      if (m.cd <= 0 && m.sum < 3 && see && summon(s, m, ev)) { m.cd = 6; m.sum++; }
      else if (md === 1) hurt(s, m, ev);
      else if (d[idx(m.x, m.y)] <= 3) stepM(s, m, d, -1, ev);
      else stepM(s, m, d, 1, ev);
    } else if (ai === 'boss') {
      if (m.slam) { m.slam = 0; ev.push({ t: 'slam', id: m.id, x: m.x, y: m.y }); if (cheb(m, p) <= 1) hurt(s, m, ev, 1.7, 'smash'); continue; }
      m.cd++;
      if (!m.sum && m.hp < m.mhp / 2) { m.sum = 1; summon(s, m, ev); summon(s, m, ev); ev.push({ t: 'msg', m: 'The Warden calls its wisps!' }); continue; }
      if (m.cd >= 4 && cheb(m, p) <= 2) { m.cd = 0; m.slam = 1; ev.push({ t: 'tele', id: m.id, x: m.x, y: m.y }); continue; }
      if (md === 1) hurt(s, m, ev); else stepM(s, m, d, 1, ev);
    } else if (md === 1) hurt(s, m, ev);
    else stepM(s, m, d, 1, ev);
  }
}

function descend(s, ev) {
  s.floor++; if (s.floor > 1 && s.p.perks.wind) heal(s, Math.round(st(s).mhp * 0.3 * s.p.perks.wind), ev);
  genFloor(s); ev.push({ t: 'floor', f: s.floor });
}

function pickup(s, ev) {
  const p = s.p;
  for (const it of s.items.filter((i) => i.x === p.x && i.y === p.y && i.k !== 'chest')) { s.items = s.items.filter((o) => o !== it); give(s, it, ev, it.id); }
}
function give(s, it, ev, id) {
  const p = s.p;
  ev.push({ t: 'take', id, k: it.k, x: p.x, y: p.y });
  if (it.k === 'gold') addGold(s, it.v, ev, p.x, p.y);
  else if (it.k === 'potion') { p.pots++; ev.push({ t: 'msg', m: '+1 Healing Potion' }); }
  else if (it.k === 'scroll') { if (p.scrolls.length < 3) { p.scrolls.push(it.v); ev.push({ t: 'msg', m: 'Found ' + SCROLLS[it.v] }); } else addGold(s, 8, ev, p.x, p.y); }
  else if (it.k === 'gear') {
    const cur = p.gear[it.sl];
    if (gearVal(it) > gearVal(cur)) {
      const before = st(s).mhp; p.gear[it.sl] = { ...it }; const after = st(s).mhp;
      p.hp = Math.max(1, Math.min(after, p.hp + Math.max(0, after - before)));
      const bits = [it.atk && '+' + it.atk + ' ATK', it.def && '+' + it.def + ' DEF', it.hp && '+' + it.hp + ' HP', it.crit && '+5% crit'].filter(Boolean).join(' ');
      ev.push({ t: 'equip', n: it.n, m: bits, sl: it.sl });
    } else addGold(s, 4 + Math.round(gearVal(it)), ev, p.x, p.y);
  }
}

// Actions: m0..m3 move/attack, w wait, k skill, p potion, s0..s2 scroll, c0..c2 perk choice.
const CODE = 'urdl';
export function act(s, a) {
  const ev = [];
  if (s.over) return ev;
  const p = s.p;
  if (a[0] === 'c') {
    if (!s.perk) return ev;
    const id = s.perk[+a[1]]; if (!id) return ev;
    s.log += 'ABC'[+a[1]]; p.perks[id] = (p.perks[id] || 0) + 1; s.perk = null; s.perkQ--; s.rr = 0;
    if (id === 'vit') heal(s, 10, ev);
    if (id === 'belt') p.pots += 2;
    if (id === 'focus') p.cd = 0;
    p.hp = Math.min(p.hp, st(s).mhp);
    ev.push({ t: 'perk', id });
    if (s.perkQ) offer(s);
    return ev;
  }
  if (a === 'r') { if (!s.perk || s.ranked) return ev; s.rr++; s.log += 'R'; offer(s); ev.push({ t: 'reroll' }); return ev; }
  if (s.perk) return ev;
  let took = true;
  if (a[0] === 'm') {
    const k = +a[1], nx = p.x + DX[k], ny = p.y + DY[k];
    if (!inb(nx, ny)) return ev;
    const m = monAt(s, nx, ny), t = s.map[idx(nx, ny)], ch = s.items.find((i) => i.k === 'chest' && i.x === nx && i.y === ny);
    if (m) {
      strike(s, m, ev);
      if (p.perks.cleave) { const o = s.mons.find((q) => q !== m && man(q, p) === 1); if (o) strike(s, o, ev, 0.6 * p.perks.cleave); }
    } else if (ch) {
      s.items = s.items.filter((o) => o !== ch);
      ev.push({ t: 'chest', id: ch.id, x: nx, y: ny });
      addGold(s, ch.v, ev, nx, ny); give(s, ch.c, ev, ch.id);
      if (p.perks.lucky) { p.pots++; ev.push({ t: 'msg', m: 'Lucky! +1 potion' }); }
    } else if (t === WALL) { ev.push({ t: 'bonk', d: k }); return ev; }
    else if (t === DOOR) { s.map[idx(nx, ny)] = OPEN; ev.push({ t: 'door', x: nx, y: ny }); }
    else {
      ev.push({ t: 'move', fx: p.x, fy: p.y, x: nx, y: ny }); p.x = nx; p.y = ny; pickup(s, ev);
      if (t === STAIRS) {
        if (s.boss && !s.bossDead) ev.push({ t: 'msg', m: 'A ghostly seal holds the stairs. Defeat the Warden!' });
        else { s.log += CODE[k]; descend(s, ev); return ev; }
      }
    }
    s.log += CODE[k];
  } else if (a === 'w') s.log += 'w';
  else if (a === 'p') {
    if (!p.pots || p.hp >= st(s).mhp) { ev.push({ t: 'msg', m: p.pots ? 'Already at full health' : 'No potions left' }); return ev; }
    p.pots--; heal(s, Math.max(10, Math.round(st(s).mhp * 0.45)), ev); ev.push({ t: 'drink' }); s.log += 'p';
  } else if (a === 'k') {
    if (p.cd > 0) { ev.push({ t: 'msg', m: 'Skill recharging…' }); return ev; }
    if (!skill(s, ev)) { ev.push({ t: 'msg', m: 'No foes in reach' }); return ev; }
    p.cd = Math.max(2, CLASSES[s.cls].cd - (p.perks.focus || 0)) + 1; s.log += 'k';
  } else if (a[0] === 's') {
    const i = +a[1], sc = p.scrolls[i]; if (!sc) return ev;
    p.scrolls.splice(i, 1); s.log += 'xyz'[i]; scroll(s, sc, ev);
  } else took = false;
  if (!took) return ev;
  fov(s);
  monsTurn(s, ev);
  if (p.cd > 0) p.cd--;
  s.turn++;
  if (p.perks.mend && s.turn % 4 === 0 && !s.over) heal(s, p.perks.mend, ev);
  fov(s);
  return ev;
}

function skill(s, ev) {
  const p = s.p, vis = s.mons.filter((m) => s.vis[idx(m.x, m.y)]);
  let t;
  if (s.cls === 'knight') { t = vis.filter((m) => cheb(m, p) <= 1); if (!t.length) return false; ev.push({ t: 'skill', k: 'bash' }); t.forEach((m) => { m.stun = 2; strike(s, m, ev, 1.2); }); }
  else if (s.cls === 'ranger') { t = vis.filter((m) => cheb(m, p) <= 6 && los(s, p.x, p.y, m.x, m.y)).sort((a, b) => man(a, p) - man(b, p) || a.id - b.id).slice(0, 3); if (!t.length) return false; ev.push({ t: 'skill', k: 'volley', to: t.map((m) => m.id) }); t.forEach((m) => strike(s, m, ev, 1, 'arrow')); }
  else { t = vis.filter((m) => cheb(m, p) <= 2); if (!t.length) return false; ev.push({ t: 'skill', k: 'fire' }); t.forEach((m) => strike(s, m, ev, 2)); }
  return true;
}
function scroll(s, sc, ev) {
  const p = s.p;
  ev.push({ t: 'scroll', v: sc, m: SCROLLS[sc] });
  if (sc === 'bolt') s.mons.filter((m) => s.vis[idx(m.x, m.y)]).forEach((m) => { const d = 6 + s.floor * 2; m.hp -= d; m.awake = 1; ev.push({ t: 'zap', b: m.id, dmg: d, x: m.x, y: m.y }); if (m.hp <= 0) kill(s, m, ev); });
  else if (sc === 'map') { for (let i = 0; i < W * H; i++) if (s.map[i]) { s.seen[i] = 1; const x = i % W, y = (i / W) | 0; for (let k = 0; k < 4; k++) if (inb(x + DX[k], y + DY[k])) s.seen[idx(x + DX[k], y + DY[k])] = 1; } }
  else {
    let best = null, bv = -1;
    for (let i = 0; i < W * H; i++) {
      const x = i % W, y = (i / W) | 0; if (!s.seen[i] || blocked(s, x, y) || s.map[i] === STAIRS) continue;
      const v = Math.min(99, ...s.mons.map((m) => man(m, { x, y }))) * 10 + ((i * 7 + s.turn) % 7);
      if (v > bv) { bv = v; best = { x, y }; }
    }
    if (best) { ev.push({ t: 'blink', fx: p.x, fy: p.y, x: best.x, y: best.y }); p.x = best.x; p.y = best.y; pickup(s, ev); }
  }
}

export function revive(s) {
  if (s.over !== 'dead' || s.ranked) return false;
  s.over = null; s.revived = 1; s.p.hp = Math.ceil(st(s).mhp * 0.6); s.log += '!';
  s.mons.forEach((m) => { if (cheb(m, s.p) <= 2) m.stun = 2; });
  return true;
}

// Replay a recorded log (used for validation / determinism tests).
export function replay(seed, cls, o, log) {
  const s = newRun(seed, cls, o);
  for (const ch of log) {
    const i = CODE.indexOf(ch);
    if (i >= 0) act(s, 'm' + i); else if ('ABC'.includes(ch)) act(s, 'c' + 'ABC'.indexOf(ch));
    else if ('xyz'.includes(ch)) act(s, 's' + 'xyz'.indexOf(ch)); else if (ch === 'R') act(s, 'r'); else if (ch === '!') revive(s); else act(s, ch);
  }
  return s;
}

// Simple bot used by autoplay(): returns the next action string.
export function bot(s) {
  if (s.perk) { const pr = ['str', 'vit', 'arm', 'vamp', 'cleave', 'crit']; let b = 0, bv = 99; s.perk.forEach((id, i) => { const v = pr.indexOf(id) < 0 ? 50 : pr.indexOf(id); if (v < bv) { bv = v; b = i; } }); return 'c' + b; }
  const p = s.p, S = st(s);
  if (p.hp < S.mhp * 0.4 && p.pots) return 'p';
  const adj = s.mons.filter((m) => man(m, p) === 1).sort((a, b) => a.hp - b.hp);
  if (p.cd === 0 && (adj.length >= 2 || (s.cls !== 'knight' && s.mons.some((m) => s.vis[idx(m.x, m.y)] && cheb(m, p) <= (s.cls === 'mage' ? 2 : 5))))) return 'k';
  if (p.hp < S.mhp * 0.3 && p.scrolls.includes('blink')) return 's' + p.scrolls.indexOf('blink');
  if (adj.length) return 'm' + dirTo(p, adj[0]);
  const boss = s.mons.find((m) => m.k === 'boss' && m.slam);
  if (boss && cheb(boss, p) <= 1) { for (let k = 0; k < 4; k++) { const nx = p.x + DX[k], ny = p.y + DY[k]; if (!blocked(s, nx, ny) && cheb(boss, { x: nx, y: ny }) > 1) return 'm' + k; } }
  // BFS to nearest goal: visible monster > item/chest > stairs > unexplored
  const d = new Int16Array(W * H).fill(-1), q = [idx(p.x, p.y)]; d[q[0]] = 0; const from = new Int16Array(W * H).fill(-1);
  const goal = (i) => {
    const x = i % W, y = (i / W) | 0;
    if (s.mons.some((m) => m.x === x && m.y === y && s.vis[i])) return 1;
    if (s.items.some((it) => it.x === x && it.y === y && s.seen[i])) return 1;
    if (s.map[i] === STAIRS && s.seen[i] && (!s.boss || s.bossDead)) return s.mons.some((m) => m.awake) ? 0 : 1;
    for (let k = 0; k < 4; k++) if (inb(x + DX[k], y + DY[k]) && !s.seen[idx(x + DX[k], y + DY[k])]) return 1;
    return 0;
  };
  let tgt = -1, stair = -1;
  for (let h = 0; h < q.length && tgt < 0; h++) {
    const i = q[h], x = i % W, y = (i / W) | 0;
    if (h && goal(i)) { tgt = i; break; }
    if (h && s.map[i] === STAIRS) stair = i;
    if (h && monAt(s, x, y)) continue;
    for (let k = 0; k < 4; k++) {
      const nx = x + DX[k], ny = y + DY[k]; if (!inb(nx, ny)) continue; const j = idx(nx, ny);
      if (d[j] >= 0 || s.map[j] === WALL) continue; d[j] = d[i] + 1; from[j] = i; q.push(j);
    }
  }
  if (tgt < 0) tgt = stair;
  if (tgt < 0) return 'w';
  let i = tgt; while (from[i] !== idx(p.x, p.y) && from[i] >= 0) i = from[i];
  return 'm' + dirTo(p, { x: i % W, y: (i / W) | 0 });
}
const dirTo = (a, b) => (b.y < a.y ? 0 : b.x > a.x ? 1 : b.y > a.y ? 2 : 3);
