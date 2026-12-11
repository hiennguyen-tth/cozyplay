/* Snail Knight: pure game rules. No DOM, no three.js: runs in node (tests/sim.mjs) and in the browser.
 * Deterministic: every random number comes from st.r (a saved uint32 PRNG state), so the same save plus
 * the same choices always gives the same result. The Daily Road is a pure function of (seed, choices, taps). */

export const SPEED = 1.6;        // m/s base snail speed
export const EV_T = 5;           // seconds an auto-resolved event takes (offline accounting)
export const NAP_T = 20, NAP_OFF = 90; // faint nap online / offline (s)
export const REGEN = 0.0015;      // fraction of max HP regained per metre travelled
export const SLOTS = ['lance', 'shell', 'helm', 'lantern', 'bags'];
export const SLOT_N = { lance: 'Lance', shell: 'Shell armour', helm: 'Helm', lantern: 'Lantern', bags: 'Saddlebags' };
export const STAT_N = { lance: 'ATK', shell: 'DEF', helm: 'HP', lantern: 'Luck', bags: 'Coins %' };
export const RAR = [['Common', '#d8cfc0', 1], ['Fine', '#6fdc6a', 1.3], ['Rare', '#5cb0ff', 1.7], ['Epic', '#c784ff', 2.2], ['Legendary', '#ffc14a', 3]];

export const BIOMES = [
  { id: 'meadow', n: 'Clover Meadow', e: '🍀', z: 1, dg: 1, foes: ['frog', 'beetle', 'goose'], marks: ['windmill', 'arch'], adj: ['Clover', 'Daisy'],
    pal: [0x86cf5c, 0x5fae43, 0xe2c08c, 0x7ec8ff, 0xdff4ff], props: [['tree', 7], ['bush', 8], ['flower', 34], ['rock', 4], ['grass', 30]], wx: 'petal' },
  { id: 'shroom', n: 'Mushroom Wood', e: '🍄', z: 1, dg: 1.08, foes: ['imp', 'moth', 'slug'], marks: ['ring', 'log'], adj: ['Mossy', 'Spore'],
    pal: [0x6aa65a, 0x3f7f4f, 0xc9a27a, 0x9fb7ff, 0xf3dcff], props: [['shroom', 12], ['shroomS', 22], ['tree', 4], ['grass', 26], ['rock', 3]], wx: 'spore' },
  { id: 'salt', n: 'Salt Flats', e: '🧂', z: 3, dg: 1.12, foes: ['crab', 'devil', 'lizard'], marks: ['bones', 'mirror'], adj: ['Salty', 'Glass'],
    pal: [0xf2ece2, 0xd9cfc2, 0xc7a98a, 0x8fd3ff, 0xfff6e6], props: [['crystal', 16], ['cactus', 6], ['rock', 8]], wx: 'dust' },
  { id: 'orchard', n: 'Amber Orchard', e: '🍎', z: 5, dg: 1.18, foes: ['crow', 'scare', 'hog'], marks: ['mill', 'pumpkin'], adj: ['Amber', 'Acorn'],
    pal: [0xb8c45a, 0x8fa646, 0xe8c79a, 0xffb98a, 0xffe9c9], props: [['atree', 9], ['pumpkin', 8], ['bush', 6], ['grass', 20]], wx: 'leaf' },
  { id: 'marsh', n: 'Lantern Marsh', e: '🏮', z: 9, dg: 1.25, foes: ['wisp', 'heron', 'toad'], marks: ['bell', 'lily'], adj: ['Glowing', 'Bog'],
    pal: [0x4f8a78, 0x2f5f56, 0x9c8a6a, 0x4a5a9a, 0x9fb8c9], props: [['reed', 30], ['lamp', 5], ['lily', 12], ['tree', 3]], wx: 'fly', dark: 1 },
  { id: 'frost', n: 'Frost Pass', e: '❄️', z: 13, dg: 1.32, foes: ['yeti', 'owl', 'troll'], marks: ['falls', 'castle'], adj: ['Frosted', 'Icy'],
    pal: [0xf4f8ff, 0xcfdcf0, 0xb9c4d6, 0x9cc4f0, 0xf0f6ff], props: [['pine', 12], ['rock', 7], ['crystal', 4]], wx: 'snow' },
];
// look: [shape, color, accent, size, ...parts]  shapes: blob tall flat wisp
export const FOES = {
  frog: { n: 'Bandit Frog', e: '🐸', p: 0.9, tr: '', look: ['blob', 0x5fbf4a, 0x2b2b38, 1, 'mask', 'eyesTop'], l: 'Your purse or your... no, just your purse.' },
  beetle: { n: 'Grumpy Beetle', e: '🪲', p: 1, tr: 'armored', look: ['flat', 0x3d5fa8, 0x1e2a44, 1, 'shell', 'horns'], l: 'This is MY dandelion.' },
  goose: { n: 'Honk Goose', e: '🪿', p: 1.05, tr: 'proud', look: ['tall', 0xf6f3ea, 0xff9a3a, 1.1, 'beak', 'neck'], l: 'HONK. (It will not be bought.)' },
  imp: { n: 'Spore Imp', e: '🍄', p: 0.95, tr: 'sneaky', look: ['blob', 0xe8d8c0, 0xd8463e, 0.9, 'cap', 'eyesBig'], l: 'Achoo! Gotcha!' },
  moth: { n: 'Moth Duchess', e: '🦋', p: 1.05, tr: 'greedy', look: ['tall', 0xc9b6ff, 0xfff0a0, 1, 'wings', 'crown'], l: 'A toll for my lamp, darling.' },
  slug: { n: 'Rival Slug Knight', e: '🐌', p: 1.15, tr: 'proud', look: ['flat', 0xa8d070, 0x8a8f9a, 1.1, 'helm', 'stalks'], l: 'Only one of us is the slowest knight!' },
  crab: { n: 'Crab Brigand', e: '🦀', p: 1.05, tr: 'armored', look: ['flat', 0xe0573e, 0x2b2b38, 1, 'claws', 'eyesTop'], l: 'Sideways is the only way.' },
  devil: { n: 'Dust Devil', e: '🌪️', p: 1, tr: 'sneaky', look: ['wisp', 0xe7d2a8, 0xb08a5a, 1.2, 'swirl'], l: 'Whooosh!' },
  lizard: { n: 'Salt Lizard', e: '🦎', p: 1, tr: 'greedy', look: ['flat', 0x9fd6c9, 0x3a6f68, 1, 'tail', 'eyesBig'], l: 'Spare a pinch of coin?' },
  crow: { n: 'Crow Duke', e: '🐦', p: 1.05, tr: 'greedy', look: ['tall', 0x2e2c3a, 0xffc94a, 1, 'beak', 'crown'], l: 'Shiny things, please.' },
  scare: { n: 'Scarecrow', e: '🎃', p: 1.1, tr: 'armored', look: ['tall', 0xd9b46a, 0xff8a2a, 1.25, 'pumpkin', 'hat'], l: 'Boo. Mostly straw, all heart.' },
  hog: { n: 'Hedgehog Brute', e: '🦔', p: 1.15, tr: 'brute', look: ['blob', 0x9a7350, 0x4a3628, 1.05, 'spikes', 'eyesBig'], l: 'Rrrrroll!' },
  wisp: { n: 'Bog Wisp', e: '👻', p: 1, tr: 'sneaky', look: ['wisp', 0x8af0ff, 0xffffff, 1, 'glow'], l: 'Follow meee...' },
  heron: { n: 'Heron Knight', e: '🦩', p: 1.2, tr: 'proud', look: ['tall', 0xdfe6f0, 0x5a6a8a, 1.3, 'beak', 'neck', 'helm'], l: 'En garde, mollusc.' },
  toad: { n: 'Toll Toad', e: '🐸', p: 1.1, tr: 'greedy', look: ['blob', 0x6f7d3a, 0xffd84a, 1.3, 'crown', 'eyesTop'], l: 'Bridge toll. There is no bridge.' },
  yeti: { n: 'Yeti Cub', e: '❄️', p: 1.2, tr: 'brute', look: ['blob', 0xf2f6ff, 0x6fa0d8, 1.25, 'horns', 'eyesBig'], l: 'Hug? HUG!' },
  owl: { n: 'Snow Owl', e: '🦉', p: 1.05, tr: 'sneaky', look: ['tall', 0xeef2f7, 0xffb43a, 1, 'ears', 'eyesBig'], l: 'Whooo goes there?' },
  troll: { n: 'Toll Troll', e: '🧌', p: 1.3, tr: 'greedy', look: ['blob', 0x8fa7b8, 0x4a5a6a, 1.5, 'horns', 'eyesTop'], l: 'Pay troll toll.' },
  king: { n: 'Troll King of the Road', e: '👑', p: 1.7, tr: 'proud', look: ['blob', 0x8a8fd0, 0xffc94a, 1.8, 'crown', 'horns', 'eyesTop'], l: 'None shall pass. Slowly or otherwise.' },
};
export const FRIENDS = {
  chest: { n: 'Roadside Chest', e: '🎁' }, shrine: { n: 'Wayside Shrine', e: '⛩️' },
  merchant: { n: 'Lost Merchant', e: '🧺' }, bard: { n: 'Wandering Bard', e: '🎻' },
};
export const MARKS = {
  windmill: 'Old Windmill', arch: 'Giant Stone Arch', ring: 'Fairy Ring', log: 'Hollow Log Gate', bones: 'Whale Bones', mirror: 'Mirror Pool',
  mill: 'Cider Mill', pumpkin: 'Prize Pumpkin', bell: 'Sunken Bell Tower', lily: 'Glowlily Pond', falls: 'Frozen Falls', castle: 'Ice Castle',
};
export const TRAITS = {
  armored: ['🛡️ Armored', 'Charge is weak'], sneaky: ['🌀 Sneaky', 'Shell-up is weak'], greedy: ['🪙 Greedy', 'Bribes are cheap'],
  proud: ['👃 Proud', 'Refuses bribes'], brute: ['💪 Brute', 'Hits hard, drops more'],
};
const NOUNS = { lance: ['Lance', 'Pike', 'Jouster', 'Spear'], shell: ['Plating', 'Shell Guard', 'Carapace', 'Bulwark'], helm: ['Helm', 'Sallet', 'Bascinet', 'Great Helm'],
  lantern: ['Lantern', 'Lamp', 'Glowjar', 'Beacon'], bags: ['Saddlebags', 'Satchels', 'Panniers', 'Packs'] };
export const UPS = [
  { id: 'speed', n: 'Snail Snacks', e: '🥬', d: '+8% riding speed', b: 25, g: 1.45, max: 25 },
  { id: 'hp', n: 'Shell Polish', e: '✨', d: '+8% max HP', b: 30, g: 1.5, max: 25 },
  { id: 'coin', n: 'Deeper Saddlebags', e: '👜', d: '+10% coins from the road', b: 40, g: 1.5, max: 25 },
  { id: 'luck', n: 'Lantern Oil', e: '🪔', d: '+5 luck (better and more loot)', b: 45, g: 1.55, max: 25 },
  { id: 'camp', n: 'Campfire', e: '🔥', d: '+1 h offline cap, +10% offline pace', b: 200, g: 2.6, max: 4 },
];
export const ROUTE_D = [[0.88, 0.9, 'Calm'], [1.08, 1.45, 'Bumpy'], [1.32, 2.6, 'Perilous']]; // [enemy power, reward, label]
export const LOOTS = { coin: ['🪙', 'Coins'], gear: ['🗡️', 'Gear'], xp: ['⭐', 'Wisdom'] };

// ---------- rng ----------
export function rnd(st) {
  let t = (st.r = (st.r + 0x6D2B79F5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (st, a, b) => a + Math.floor(rnd(st) * (b - a + 1));
const pick = (st, a) => a[Math.floor(rnd(st) * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- numbers ----------
export const zoneAt = (d) => 1 + Math.floor(Math.sqrt(Math.max(0, d) / 110));
export const xpNeed = (lv) => Math.round(25 * Math.pow(lv, 1.7));
export const upCost = (u, l) => Math.round(u.b * Math.pow(u.g, l));
export const offCap = (st) => (4 + (st.up.camp || 0)) * 3600;
export const offEff = (st) => 0.5 + 0.1 * (st.up.camp || 0);
const statBase = { lance: [3, 2.4], shell: [2.5, 1.9], helm: [5, 3], lantern: [2, 0.8], bags: [4, 1.6] };
export const itemVal = (slot, l, r) => Math.round((statBase[slot][0] + statBase[slot][1] * l) * RAR[r][2]);
export const sellVal = (it) => Math.round((3 + it.l * 2) * (1 + it.r * 0.8));

export function makeItem(st, slot, l, r, bi) {
  const b = BIOMES[bi] || BIOMES[0];
  const nouns = NOUNS[slot];
  const ni = Math.min(3, Math.floor(r * 0.8 + rnd(st) * 1.5));
  const adj = r === 4 ? 'Gilded' : pick(st, b.adj);
  return { s: slot, l, r, b: bi, v: itemVal(slot, l, r), n: adj + ' ' + nouns[ni], k: ni };
}
export function rollRarity(st, luck) {
  const x = 1 - (1 - rnd(st)) / (1 + luck / 300);
  return x > 0.993 ? 4 : x > 0.95 ? 3 : x > 0.83 ? 2 : x > 0.55 ? 1 : 0;
}

export function stats(st) {
  const g = st.gear, lv = st.lv, u = st.up, v = (s) => (g[s] ? g[s].v : 0);
  return {
    atk: Math.round(8 + 2 * (lv - 1) + v('lance')),
    def: Math.round(6 + 1.6 * (lv - 1) + v('shell')),
    hp: Math.round((30 + 4 * (lv - 1) + v('helm')) * (1 + 0.08 * (u.hp || 0))),
    luck: v('lantern') + 5 * (u.luck || 0),
    carry: v('bags') + 10 * (u.coin || 0),
    speed: SPEED * (1 + 0.08 * (u.speed || 0)),
  };
}

// ---------- state ----------
export function newGame(seed) {
  const st = {
    v: 1, r: seed >>> 0, dist: 0, lv: 1, xp: 0, hp: 30, coins: 0, legs: 0, si: 0, pref: 'balanced',
    gear: { lance: { s: 'lance', l: 0, r: 0, b: 0, v: 2, n: 'Garden Stick', k: -1 }, shell: null, helm: null, lantern: null, bags: null },
    up: { speed: 0, hp: 0, coin: 0, luck: 0, camp: 0 },
    leg: { b: 0, d: 0, loot: 'coin' }, segs: [{ d: -400, b: 0 }], marks: [],
    stops: [{ d: 9, t: 'foe', id: 'frog', script: 1 }, { d: 34, t: 'fork', script: 1, routes: [{ b: 0, d: 0, loot: 'coin' }, { b: 1, d: 1, loot: 'gear' }] }],
    atlas: { b: { meadow: 1 }, f: {}, m: {} },
    buff: { bless: 0, stew: 0, bard: 0 },
    stat: { wins: 0, loss: 0, faint: 0, perfect: 0, items: 0, inns: 0, played: 0 },
  };
  st.hp = stats(st).hp;
  return st;
}
export const stop = (st) => st.stops[st.si];
export const biomeAt = (st, d) => { let b = st.segs[0].b; for (const s of st.segs) if (s.d <= d) b = s.b; return b; };
export const zone = (st) => (st.daily ? st.dzone + Math.floor(((stop(st) || {}).n || seqLen(st)) / 4) : zoneAt(st.dist));

// Moves the snail forward. Returns the stop when it is reached (the snail then waits for resolve()).
export function travel(st, dt, mult = 1) {
  const s = stop(st);
  if (!s) return null;
  const sp = stats(st).speed * (st.buff.bard > 0 ? 1.3 : 1) * mult;
  const nd = Math.min(s.d, st.dist + sp * dt);
  const moved = nd - st.dist;
  st.dist = nd;
  const mh = stats(st).hp;
  st.hp = Math.min(mh, st.hp + mh * REGEN * moved * (st.daily ? 0 : 1));
  for (const m of st.marks) if (!m.seen && m.d <= st.dist) { m.seen = 1; st.atlas.m[m.id] = (st.atlas.m[m.id] || 0) + 1; st.newMark = m.id; }
  return st.dist >= s.d ? s : null;
}

export function foePow(st, s) {
  const f = FOES[s.id], b = BIOMES[biomeAt(st, s.d)], z = zone(st);
  return (8 + 3.3 * (z - 1) + 0.07 * (z - 1) * (z - 1)) * b.dg * f.p * ROUTE_D[st.leg.d][0] * (s.script ? 0.8 : 1);
}
export function bribeCost(st, s) {
  const f = FOES[s.id];
  if (f.tr === 'proud') return -1;
  return Math.max(3, Math.round(foePow(st, s) * (f.tr === 'greedy' ? 0.6 : 1.4)));
}
// win chances for each option (perfect timing adds a bonus at resolve time)
export function odds(st, s) {
  const f = FOES[s.id], S = stats(st), P = foePow(st, s);
  const bl = st.buff.bless > 0 ? 0.15 : 0, sw = st.buff.stew > 0 ? 1.12 : 1;
  const c = (S.atk * sw * (f.tr === 'armored' ? 0.72 : 1)) / P;
  const sh = ((S.def * 1.15 + S.hp * 0.08) * (f.tr === 'sneaky' ? 0.72 : 1)) / P;
  const ch = (q) => clamp(0.5 + (q - 1) * 1.15 + bl, 0.06, 0.97);
  if (s.script) return { charge: 1, shell: 0.95, bribe: 1, cost: bribeCost(st, s) };
  return { charge: ch(c), shell: clamp(ch(sh) + 0.05, 0.06, 0.98), bribe: 1, cost: bribeCost(st, s) };
}
export const PERFECT = 0.15;

function grantXp(st, n, out) {
  st.xp += n; out.xp = (out.xp || 0) + n;
  while (st.xp >= xpNeed(st.lv)) { st.xp -= xpNeed(st.lv); st.lv++; out.lvUp = (out.lvUp || 0) + 1; st.hp = stats(st).hp; }
}
function grantCoins(st, n, out) {
  const v = Math.max(1, Math.round(n));
  if (st.daily) st.score += v; else st.coins += v;
  out.coins = (out.coins || 0) + v;
}
const rewardMul = (st) => ROUTE_D[st.leg.d][1];
function dropItem(st, out, chance, minR = 0) {
  const luck = stats(st).luck;
  if (st.daily || rnd(st) > chance + luck * 0.0008) return;
  const slot = pick(st, SLOTS), z = zone(st);
  const r = Math.max(minR, rollRarity(st, luck));
  out.item = makeItem(st, slot, Math.max(1, z + ri(st, -1, 1)), r, biomeAt(st, st.dist));
}

// Resolve the current stop. choice: foe 'charge'|'shell'|'bribe'; chest 'open'; shrine 'pray'|'offer'|'pass';
// merchant 'buy'|'haggle'|'pass'; bard 'listen'|'tip'; inn 'rest'|'stew'; fork: route index.
export function resolve(st, choice, perfect = false) {
  const s = stop(st), out = { t: s.t, choice, perfect: !!perfect };
  const S = stats(st), z = zone(st), rm = rewardMul(st);
  const lootM = (k) => (st.leg.loot === k ? 1.5 : 1);
  if (perfect) st.stat.perfect++;
  if (s.t === 'foe') {
    const f = FOES[s.id], o = odds(st, s), P = foePow(st, s);
    st.atlas.f[s.id] = (st.atlas.f[s.id] || 0) + 1;
    if (choice === 'bribe' && o.cost >= 0 && (st.daily ? st.score : st.coins) >= o.cost) {
      if (st.daily) st.score -= o.cost; else st.coins -= o.cost;
      out.win = true; out.bribed = o.cost; grantXp(st, Math.round(2 * z), out);
    } else {
      if (choice === 'bribe') choice = out.choice = 'charge';
      const ch = Math.min(0.99, o[choice] + (perfect ? PERFECT : 0));
      out.chance = ch;
      out.win = rnd(st) < ch;
      const br = f.tr === 'brute' ? 1.35 : 1, part = choice === 'shell' ? 0.6 : 1;
      if (out.win) {
        st.stat.wins++;
        grantCoins(st, (4 + 2.2 * z) * rm * lootM('coin') * br * part * (1 + S.carry / 100) * (0.85 + rnd(st) * 0.3) * (st.daily && perfect ? 1.25 : 1), out);
        grantXp(st, Math.round(6 * Math.pow(z, 1.1) * f.p * part * lootM('xp')), out);
        if (s.script) out.item = { s: 'lance', l: 1, r: 1, b: 0, v: 9, n: 'Twig Lance', k: 0 };
        else dropItem(st, out, (0.13 + (st.leg.loot === 'gear' ? 0.17 : 0)) * part * br);
      } else {
        st.stat.loss++;
        const dmg = Math.max(2, Math.round((P * 1.5 * br - S.def * 0.4) * (choice === 'shell' ? 0.5 : 1) * (0.8 + rnd(st) * 0.4)));
        st.hp -= dmg; out.dmg = dmg;
        grantXp(st, Math.round(2 * z), out);
      }
    }
    if (st.buff.bless > 0) st.buff.bless--;
    if (st.buff.stew > 0) st.buff.stew--;
  } else if (s.t === 'chest') {
    grantCoins(st, (10 + 4 * z) * rm * lootM('coin') * (perfect ? 1.5 : 1) * (1 + S.carry / 100), out);
    if (s.script) out.item = makeItem(st, 'helm', 1, 1, biomeAt(st, s.d));
    else dropItem(st, out, 0.55 + (st.leg.loot === 'gear' ? 0.2 : 0), perfect ? 1 : 0);
    if (st.daily) { st.hp = Math.min(S.hp, st.hp + S.hp * 0.15); out.heal = 1; }
  } else if (s.t === 'shrine') {
    if (choice === 'offer' && (st.daily ? st.score : st.coins) >= s.cost) {
      if (st.daily) st.score -= s.cost; else st.coins -= s.cost;
      st.buff.bless = 3; st.hp = S.hp; out.bless = 1; out.heal = 1;
    } else if (choice !== 'pass') { st.hp = Math.min(S.hp, st.hp + S.hp * 0.5); out.heal = 1; grantXp(st, Math.round(3 * z * lootM('xp')), out); }
  } else if (s.t === 'merchant') {
    const price = Math.round(s.price * (choice === 'haggle' ? (perfect ? 0.6 : 0.85) : 1));
    if (choice !== 'pass' && st.coins >= price) { st.coins -= price; out.item = s.item; out.paid = price; }
    else out.none = 1;
  } else if (s.t === 'bard') {
    st.buff.bard = 4; out.bard = 1;
    if (choice === 'tip' && (st.daily ? st.score : st.coins) >= 5) { if (st.daily) st.score -= 5; else st.coins -= 5; grantXp(st, Math.round(8 * z * lootM('xp')), out); }
  } else if (s.t === 'inn') {
    st.hp = S.hp; st.stat.inns++; out.heal = 1;
    if (choice === 'stew' && st.coins >= s.cost) { st.coins -= s.cost; st.buff.stew = 6; out.stew = 1; }
  } else if (s.t === 'fork') {
    chooseRoute(st, s.routes[choice] || s.routes[0]);
    out.route = s.routes[choice] || s.routes[0];
  } else if (s.t === 'end') {
    out.end = 1;
  }
  if (s.t !== 'foe' && s.t !== 'fork') st.atlas.f[s.t] = (st.atlas.f[s.t] || 0) + 1;
  if (st.hp <= 0) {
    out.faint = 1; st.stat.faint++;
    if (st.daily) { st.hp = 0; st.over = 1; }
    else { const lost = Math.min(Math.floor(st.coins * 0.1), 20 + 8 * z); st.coins -= lost; out.lostCoins = lost; st.hp = Math.round(S.hp * 0.5); }
  }
  if (st.buff.bard > 0 && s.t !== 'bard') st.buff.bard--;
  if (s.t !== 'fork') st.si++;
  if (st.daily && !st.over && !stop(st)) { st.over = 1; st.finished = 1; const b = Math.round(st.score * 0.3); st.score += b; out.finishBonus = b; }
  return out;
}

// ---------- road generation ----------
export function makeFork(st, d) {
  const z = st.daily ? 9 : zoneAt(d), n = st.daily ? 3 : z >= 3 ? 3 : 2;
  const avail = BIOMES.map((b, i) => i).filter((i) => BIOMES[i].z <= z);
  const routes = [];
  const used = new Set();
  for (let k = 0; k < n; k++) {
    let b = pick(st, avail);
    for (let t = 0; t < 4 && used.has(b) && avail.length > n; t++) b = pick(st, avail);
    used.add(b);
    routes.push({ b, d: k === 0 ? ri(st, 0, 1) : k === 1 ? ri(st, 1, 2) : ri(st, 0, 2), loot: pick(st, ['coin', 'gear', 'xp']) });
  }
  if (st.daily) routes.forEach((r) => { if (r.loot === 'gear') r.loot = 'coin'; });
  // v2.1 (S4): never offer two identical signs (same biome, danger and loot). Fixed without extra RNG draws, so every
  // road that had no duplicate is unchanged; a duplicate gets the next loot type, then the next danger level.
  const key = (r) => r.b + ':' + r.d + ':' + r.loot, loots = st.daily ? ['coin', 'xp'] : ['coin', 'gear', 'xp'];
  routes.forEach((r, k) => {
    for (let t = 0; t < 6 && routes.slice(0, k).some((q) => key(q) === key(r)); t++) {
      if (t < loots.length - 1) r.loot = loots[(loots.indexOf(r.loot) + 1) % loots.length]; else r.d = (r.d + 1) % 3;
    }
  });
  return { d, t: 'fork', routes };
}
function friendStop(st, d) {
  const z = zoneAt(d), t = pick(st, st.daily ? ['chest', 'shrine', 'chest', 'bard'] : ['chest', 'chest', 'shrine', 'merchant', 'bard']);
  const s = { d, t };
  if (t === 'shrine') s.cost = 8 + 3 * z;
  if (t === 'merchant') { const r = Math.max(1, rollRarity(st, stats(st).luck + 20)); s.item = makeItem(st, pick(st, SLOTS), z + 1, r, biomeAt(st, d)); s.price = Math.round((20 + 9 * z) * (1 + r * 0.7)); }
  return s;
}
export function chooseRoute(st, rt) {
  const f = stop(st), d0 = f.d;
  st.leg = { b: rt.b, d: rt.d, loot: rt.loot };
  st.segs.push({ d: d0 + 3, b: rt.b });
  if (st.segs.length > 4) st.segs.shift();
  st.atlas.b[BIOMES[rt.b].id] = (st.atlas.b[BIOMES[rt.b].id] || 0) + 1;
  st.legs++;
  st.stops = [];
  st.si = 0;
  if (st.daily) { buildDaily(st, d0); return; }
  const B = BIOMES[rt.b], first = st.legs === 1;
  let d = d0;
  const n = 3 + ri(st, 0, 1);
  for (let k = 0; k < n; k++) {
    d += first ? ri(st, 20, 26) : ri(st, 30, 46);
    if (first && k === 0) st.stops.push({ d, t: 'chest', script: 1 });
    else if (k > 0 && rnd(st) < 0.32) st.stops.push(friendStop(st, d));
    else st.stops.push({ d, t: 'foe', id: pick(st, B.foes) });
  }
  if (st.legs % 3 === 0) { d += ri(st, 30, 40); st.stops.push({ d, t: 'inn', cost: 15 + 6 * zoneAt(d) }); }
  d += ri(st, 30, 42);
  st.stops.push(makeFork(st, d));
  // landmark somewhere in the middle of the leg
  st.marks = st.marks.filter((m) => m.d > d0 - 150);
  if (rnd(st) < 0.22 + stats(st).luck * 0.0005) {
    const unseen = B.marks.filter((m) => !st.atlas.m[m]);
    st.marks.push({ d: d0 + (d - d0) * (0.3 + rnd(st) * 0.4), id: unseen.length && rnd(st) < 0.4 ? unseen[0] : pick(st, B.marks), side: rnd(st) < 0.5 ? -1 : 1 });
  }
}

// ---------- auto play (idle, offline, sim) ----------
export function autoPick(st, s) {
  if (s.t === 'foe') {
    const o = odds(st, s), mh = stats(st).hp, P = foePow(st, s);
    const dmgF = Math.min(1.5, (P * 0.9) / Math.max(1, st.hp));
    const evC = o.charge - (1 - o.charge) * dmgF * 1.2, evS = o.shell * 0.6 - (1 - o.shell) * dmgF * 0.6;
    const pool = st.daily ? st.score : st.coins;
    if (o.cost >= 0 && pool >= o.cost && Math.max(o.charge, o.shell) < 0.5 && st.hp < mh * 0.6) return 'bribe';
    return evC >= evS ? 'charge' : 'shell';
  }
  if (s.t === 'fork') return autoRoute(st, s);
  if (s.t === 'shrine') return 'pray';
  if (s.t === 'merchant') return s.item && better(st, s.item) && st.coins >= s.price * 2 ? 'buy' : 'pass';
  if (s.t === 'bard') return 'listen';
  if (s.t === 'inn') return 'rest';
  return 'open';
}
export function autoRoute(st, s) {
  const p = st.pref, R = s.routes;
  let best = 0, bv = -1e9;
  R.forEach((r, i) => {
    let v;
    if (p === 'safe') v = -r.d * 10 + (r.loot === 'coin' ? 1 : 0);
    else if (p === 'treasure') v = r.d * 10 + (r.loot === 'coin' ? 5 : r.loot === 'gear' ? 4 : 0);
    else if (p === 'explore') v = (st.atlas.b[BIOMES[r.b].id] ? 0 : 20) + (BIOMES[r.b].marks.some((m) => !st.atlas.m[m]) ? 5 : 0) - r.d;
    else { // balanced: riskier when healthy and strong
      const hpF = st.hp / stats(st).hp;
      v = (hpF > 0.7 ? r.d : -r.d) * 3 + (r.loot === 'gear' ? 2 : 1);
    }
    if (v > bv) { bv = v; best = i; }
  });
  return best;
}
export const better = (st, it) => { const c = st.gear[it.s]; return !c || it.v > c.v; };
export function equip(st, it) { const old = st.gear[it.s]; st.gear[it.s] = it; st.stat.items++; if (old && old.k >= 0) st.coins += sellVal(old); const mh = stats(st).hp; st.hp = Math.min(st.hp, mh); return old; }
export function sell(st, it) { const v = sellVal(it); st.coins += v; return v; }
export function buyUp(st, id) {
  const u = UPS.find((x) => x.id === id), l = st.up[id] || 0;
  if (!u || l >= u.max) return false;
  const c = upCost(u, l);
  if (st.coins < c) return false;
  st.coins -= c; st.up[id] = l + 1;
  if (id === 'hp') st.hp += stats(st).hp * 0.08;
  return true;
}
// Advance the world with auto choices for `secs` of game time (used for offline progress and the sim).
export function simulate(st, secs, opts = {}) {
  const sum = { secs, dist0: st.dist, coins: 0, xp: 0, lv0: st.lv, wins: 0, loss: 0, faint: 0, items: [], sold: 0, biomes: [], marks: [], foes: {}, events: 0 };
  let t = secs;
  while (t > 0) {
    const s = stop(st);
    if (!s) break;
    const sp = stats(st).speed * (st.buff.bard > 0 ? 1.3 : 1);
    const need = (s.d - st.dist) / sp;
    if (need > t) { travel(st, t); st.newMark = null; break; }
    travel(st, need + 1e-6);
    t -= need + EV_T;
    const c0 = st.coins, b0 = Object.keys(st.atlas.b).length, m0 = { ...st.atlas.m };
    const o = resolve(st, autoPick(st, s), opts.perfectRate ? rnd({ r: (st.r ^ 0x9e3779b9) >>> 0 }) < opts.perfectRate : false);
    sum.events++;
    if (o.win != null) { if (o.win) sum.wins++; else sum.loss++; sum.foes[s.id] = 1; }
    if (o.xp) sum.xp += o.xp;
    if (o.item) { if (better(st, o.item)) { equip(st, o.item); sum.items.push(o.item); } else sum.sold += sell(st, o.item); }
    if (o.faint) { sum.faint++; t -= opts.nap || NAP_OFF; }
    if (Object.keys(st.atlas.b).length > b0) sum.biomes.push(BIOMES[st.leg.b].id);
    for (const k in st.atlas.m) if (!m0[k]) sum.marks.push(k);
    if (opts.spend) opts.spend(st);
    sum.coins += st.coins - c0 + (o.lostCoins || 0);
    st.newMark = null;
  }
  sum.dist = st.dist - sum.dist0;
  sum.lv = st.lv - sum.lv0;
  return sum;
}
export function offline(st, elapsedSec) {
  const capped = Math.min(Math.max(0, elapsedSec), offCap(st));
  const sum = simulate(st, capped * offEff(st));
  sum.elapsed = elapsedSec; sum.capped = capped; sum.eff = offEff(st);
  return sum;
}

// ---------- Daily Road: 12 seeded stops, fixed loaner kit, score = treasure ----------
const DAILY = ['foe', 'foe', 'fork', 'foe', 'x', 'foe', 'fork', 'foe', 'x', 'foe', 'fork', 'boss'];
export function newDaily(seed, seq) {
  const st = newGame(seed * 7919 + 13);
  st.daily = 1; st.seed = seed; st.lv = 6; st.score = 0; st.dzone = 4; st.pos = 0;
  if (seq) st.seq = seq;
  st.r = (seed * 2654435761) >>> 0;
  const b0 = seed % 3;
  for (const s of SLOTS) st.gear[s] = makeItem(st, s, 4, 1, b0);
  st.hp = stats(st).hp;
  st.leg = { b: b0, d: 0, loot: 'coin' }; st.segs = [{ d: -400, b: b0 }];
  st.atlas = { b: {}, f: {}, m: {} };
  buildDaily(st, 0);
  return st;
}
function buildDaily(st, d0) {
  // build stops from the current daily position up to and including the next fork (or the end)
  let d = d0;
  st.stops = []; st.si = 0;
  const Q = st.seq || DAILY;
  while (st.pos < Q.length) {
    const k = Q[st.pos++];
    d += ri(st, 26, 34);
    const B = BIOMES[st.leg.b];
    if (k === 'foe') st.stops.push({ d, t: 'foe', id: pick(st, B.foes), n: st.pos });
    else if (k === 'x') st.stops.push({ ...friendStop(st, d), n: st.pos });
    else if (k === 'boss') st.stops.push({ d, t: 'foe', id: 'king', n: st.pos, boss: 1 });
    else { st.stops.push({ ...makeFork(st, d), n: st.pos }); break; }
  }
}
export const DAILY_LEN = DAILY.length;
export const seqLen = (st) => (st.seq || DAILY).length;
export const dailyStopNo = (st) => { const s = stop(st); return s ? s.n : seqLen(st); };
// ---------- v2.1 Weekly Pilgrimage: a longer seeded road (16 stops) to the week's shrine, same loaner kit and rules as
// the Daily Road (deterministic, replayable from the choice log, fully offline). Seed = UTC week number (Monday start).
// Zone starts one lower (3) so the guardian at the shrine gate (stop 16) has the Daily boss's zone (7).
const PILGRIM = ['foe', 'fork', 'foe', 'x', 'foe', 'fork', 'x', 'foe', 'foe', 'fork', 'foe', 'x', 'foe', 'fork', 'foe', 'boss'];
export const PIL_LEN = PILGRIM.length;
export const SHRINES = ['Mossy Bell', 'Dewdrop Spire', 'Old Lantern Oak', 'Sleeping Stone', 'Pebble Abbey', 'Clover Gate', 'Thistle Peak', 'Fern Hollow'];
export const pilSeed = (week) => 900000 + week;
export function newPilgrim(week) { const st = newDaily(pilSeed(week), PILGRIM); st.pil = 1; st.dzone = 3; return st; }
export function replayPilgrim(week, log) {
  const st = newPilgrim(week);
  for (const [c, p] of log) { const s = stop(st); if (!s || st.over) break; st.dist = s.d; resolve(st, s.t === 'fork' ? +c : c, !!p); }
  return st;
}
// Replays a daily run from its recorded choices (used to verify a score and to resume after reload).
export function replayDaily(seed, log) {
  const st = newDaily(seed);
  for (const [c, p] of log) { const s = stop(st); if (!s || st.over) break; st.dist = s.d; resolve(st, s.t === 'fork' ? +c : c, !!p); }
  return st;
}
