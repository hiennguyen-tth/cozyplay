/* Lanternfall Daily — CozyPlay. Rendering/UI/audio; rules live in logic.js (pure, seeded, deterministic).
 * Debug API (window.__game):
 *   state            'loading'|'title'|'playing'|'perk'|'paused'|'lost'|'nogl'
 *   s                live logic state;  score() -> current score
 *   start()          adventure run with selected class (skips title)
 *   startDaily()     today's ranked attempt if still available, else practice on the same seed
 *   startRun(seed, cls)   adventure run with an explicit seed/class ('knight'|'ranger'|'mage')
 *   step(dir)        dir 0-3 or 'up'|'right'|'down'|'left' (move/bump attack); act(code) raw action ('w','k','p','s0','c1'…)
 *   autoplay(on, ms) simple bot;  pick(i) choose perk i;  debugFloor(n) jump to floor n;  debugXp(n);  debugDie()
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Ads } from '../_shared/ads.js';
import { LB } from '../_shared/leaderboard.js';/*<v2>*/
import { createDaily } from '../_shared/daily.js';
import { nextGoal } from '../_shared/nextgoal.js';/*</v2>*/
import * as L from './logic.js';

const SLUG = 'lanternfall', URL_ = 'https://cozyplay-games.pages.dev/lanternfall/', $ = (q) => document.querySelector(q);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CLS = { knight: [0x3d6fe0, '🛡️'], ranger: [0x2f9e58, '🏹'], mage: [0x7b45d6, '🔮'] };
const LANS = [['Amber', 0xffb35c, 0], ['Mint', 0x7dffc8, 4], ['Violet', 0xc59bff, 7], ['Rose', 0xff8fb5, 10], ['Frost', 0x9fe0ff, 14]];
const TIERS = [['Bronze', 0], ['Silver', 3000], ['Gold', 6000], ['Platinum', 10000], ['Diamond', 16000]];
const BIOMES = [[0x8b8299, 0x6c6380, 0x0d0916], [0x7f9a7a, 0x5e7660, 0x08110c], [0xa8826f, 0x7c5a4c, 0x140a08], [0x8aa3bd, 0x627a96, 0x080d16]];
const SCR_IC = { bolt: '⚡', blink: '🌀', map: '👁️' };

// ---------- save ----------
const KEY = 'cozyplay.' + SLUG;
const ld = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const sv = Object.assign({ xp: {}, sel: 'knight', lan: 0, sfx: 1, mus: 0, tut: 0, daily: {}, streak: { n: 0, last: 0 }, wk: { id: 0, best: 0 }, best: 0, deep: 0, prac: {} }, ld());
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch (e) { /* storage unavailable */ } };
const day = () => Math.floor(Date.now() / 864e5), week = () => Math.floor((day() + 3) / 7);
const clsLv = (c) => Math.min(20, 1 + Math.floor((sv.xp[c] || 0) / 800));
const totLv = () => Object.keys(L.CLASSES).reduce((a, c) => a + clsLv(c), 0);
const wkBest = () => (sv.wk.id === week() ? sv.wk.best : 0);
const tier = (v) => { let t = -1; TIERS.forEach(([, m], i) => { if (v > 0 && v >= m) t = i; }); return t; };
const streakN = () => (sv.streak.last >= day() - 1 ? sv.streak.n : 0);
const fmt = (v) => Number(v).toLocaleString('en-US');/*<v2>*/
// ---------- v2 (website / CrazyGames / itch builds). The OpenGame jam build strips these v2 blocks (tools/portal/build_portal.py). ----------
// sv.runs = finished runs (new field; old saves start at 0), sv.rkOk = the player confirmed the "one ranked try" prompt.
const isNew = () => !(sv.runs > 0) && !Object.values(sv.xp).some((x) => x > 0) && !sv.daily.seed;
let revOffered = false, potNudged = false;
// Shared daily kit (_shared/daily.js) = the ONE streak: ANY finished run counts (ranked or practice or adventure), UTC
// reset, freezes. It migrates sv.streak once; sv.streak is no longer written in v2 builds (the jam build still uses it).
// Streak milestones (3/7/14/30 days) gift the next locked lantern colour (cosmetic only: ranked stays fair), sv.lanG.
const DL = createDaily(SLUG); let NG = null;
const lanOk = (i) => totLv() >= LANS[i][2] || (sv.lanG || []).includes(i);
function grantLans() {
  let t = '';
  for (const m of DL.pendingMilestones()) {
    const i = LANS.findIndex((l, k) => !lanOk(k)); if (i < 0) break;
    sv.lanG = [...(sv.lanG || []), i]; persist(); DL.claim(m); t = ` ${LANS[i][0]} lantern unlocked!`;
  }
  return t;
}
function v2Cd() {
  const l = DL.label(), live = rankedState() === 'live';
  $('#cd').textContent = live ? `Ranked run in progress · ${DL.countdown()} left` : l.short; $('#cd').title = l.long;
}
function v2Title() {
  const nb = isNew(), rb = $('#bRanked'), n = DL.view().n;
  $('#bLearn').hidden = !nb;
  rb.classList.toggle('big', !nb); rb.classList.toggle('mid', nb); if (nb) rb.classList.remove('pulse');
  if (nb && rankedState() === 'open') { rb.textContent = '☀ Ranked Daily · your 1 try today'; $('#dStat').textContent = 'New here? Learn on today\'s dungeon first: practice is unlimited.'; }
  $('#streak').hidden = nb && !n; $('#streak').textContent = DL.streakLabel(); $('#streak').title = 'Finish a run (ranked, practice or adventure) on consecutive days';
  document.querySelectorAll('.lan').forEach((e) => { const i = +e.dataset.i; if (e.disabled && lanOk(i)) { e.disabled = false; e.title = LANS[i][0] + ' — streak gift'; e.setAttribute('aria-label', LANS[i][0] + ' lantern (streak gift)'); } });
  v2Cd();
  $('#badge').hidden = tier(wkBest()) < 0;
}
function rankedAsk() {
  audio();
  openModal('<h2>Your one ranked try today</h2><p>Everyone gets the same dungeon, and only your first ranked run counts. New here? Practice today\'s dungeon first: practice is unlimited and earns class XP.</p><button class="pbtn go" id="mPr">▶ Practice first</button><button class="pbtn" id="mRk">☀ Start my ranked run</button><button class="pbtn ghost" id="mNo">Back</button>', 'Ranked attempt');
  on('#mPr', () => startRun('practice')); on('#mRk', () => { sv.rkOk = 1; persist(); startRun('ranked'); }); on('#mNo', closeModal);
}
function v2Hud(s, p) {
  const low = p.hp > 0 && p.hp / s.mhp <= 0.3 && p.pots > 0 && !S.over;
  $('#bPot').classList.toggle('nudge', low);
  if (low && !potNudged && state === 'playing') { potNudged = true; toast(matchMedia('(pointer:coarse)').matches ? '🧪 Low light! Tap the potion to heal' : '🧪 Low light! Press E to drink a potion'); }
}
function v2Summary(cls, gain, lv0, lv1, ranked, sc, f, ds) {
  sv.runs = (sv.runs || 0) + 1; persist();
  const ev = ranked && ds === DL.seed() ? DL.dailyDone({ score: sc }) : DL.play(), gift = grantLans();
  const msg = [ev.milestones.length ? `🔥 ${ev.milestones[ev.milestones.length - 1]}-day streak!${gift}` : '', ev.earnedFreeze ? '❄️ Streak freeze earned: a missed day won\'t break your streak' : '', ev.usedFreezes ? '❄️ A streak freeze saved your streak!' : ''].filter(Boolean).join(' ');
  // class-XP bar + next lantern unlock, in place of the one-line "XP +n"
  const xp = sv.xp[cls] || 0, max = lv1 >= 20, p1 = max ? 100 : (xp % 800) / 8, p0 = lv1 > lv0 || max ? 0 : Math.max(0, (xp - gain) % 800) / 8;
  const nx = LANS.find((l, i) => !lanOk(i)), tt = tier(wkBest());
  const xl = [...panel.querySelectorAll('p')].find((e) => e.textContent.includes(' XP +'));
  if (xl) {
    const d = document.createElement('div'); d.className = 'xpw';
    d.innerHTML = `<div class="xpl"><b>${L.CLASSES[cls].n} · class Lv ${lv1}</b><span>+${gain} XP${lv1 > lv0 ? ' · level up!' : ''}</span></div><div class="xpb"><i style="width:${p0}%"></i></div><small>${max ? 'Max class level' : `${xp % 800} / 800 XP to Lv ${lv1 + 1}`}${tt >= 0 ? ` · Season: ${TIERS[tt][0]}` : ''}</small>`;
    xl.replaceWith(d); setTimeout(() => { const b = d.querySelector('.xpb i'); if (b) b.style.width = p1 + '%'; }, 350);
  }
  // CrazyGames: revive at most once per session, and never a revive offer plus an interstitial on the same screen
  const rv = panel.querySelector('#mRev');
  if (rv) { if (revOffered) rv.remove(); else revOffered = true; }
  if (panel.querySelector('#mRev')) on('#mAgain', () => { closeModal(); startRun(ranked ? 'practice' : mode === 'ranked' ? 'practice' : mode); });
  on('#mHome', () => { closeModal(); toTitle(); }); // v2.1: never a midgame ad on the Home (navigation) button
  // next goal: total class level to the next lantern colour + today's descent / streak chips
  if (NG) NG.destroy();
  NG = nextGoal({ goal: nx ? { label: 'Next lantern', name: nx[0], cur: totLv(), max: nx[2], unit: 'class levels', icon: '🏮', leftText: `${nx[2] - totLv()} more class level${nx[2] - totLv() === 1 ? '' : 's'} (any class)` } : null, daily: DL, compact: true, title: 'Next goal' });
  panel.querySelector('#mAgain').before(NG.el);
  if (msg) { const m = document.createElement('p'); m.className = 'msl'; m.textContent = msg; NG.el.before(m); }
  if (ranked) on('#mShare', () => share(sc, f, ranked, DL.share({ title: 'Lanternfall Daily', label: 'Descent', parts: [`🏮 F${f}`, `⚔️${S.kills}`, `💰${fmt(S.gold)}`, `${fmt(sc)} pts`] })));
  // v2.1 layout: every action button in view without scrolling at 1280x720 and 390x844. Play again + Home share a row
  // under the optional revive, Leaderboard + Share below; the optional nickname box moves to the end of the summary.
  panel.classList.add('sum2');
  const ag = panel.querySelector('#mAgain'), hm = panel.querySelector('#mHome'), pr = panel.querySelector('.prow'), nk = panel.querySelector('.nickw');
  if (ag && hm) { const row = document.createElement('div'); row.className = 'arow'; ag.before(row); row.append(hm, ag); if (pr) row.after(pr); }
  if (nk) panel.append(nk);
}
/*</v2>*/

// ---------- audio ----------
let AC, master, musG, muted = false, musT = null;
function audio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = 0.7; master.connect(AC.destination); musG = AC.createGain(); musG.gain.value = 0.0; musG.connect(master); if (sv.mus) music(true); } catch (e) { AC = null; }
}
function tone(f, d = 0.12, type = 'sine', v = 0.15, f2 = 0, dl = 0, out) {
  if (!AC || (!out && (!sv.sfx || muted))) return;
  const t = AC.currentTime + dl, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(0.02, d / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(out || master); o.start(t); o.stop(t + d + 0.05);
}
let nbuf;
function noise(d = 0.1, v = 0.2, fq = 900, dl = 0) {
  if (!AC || !sv.sfx || muted) return;
  if (!nbuf) { nbuf = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate); const a = nbuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const t = AC.currentTime + dl, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = nbuf; f.type = 'bandpass'; f.frequency.value = fq; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + d + 0.02);
}
const SFX = {
  step: () => noise(0.05, 0.08, 400), bonk: () => tone(120, 0.1, 'square', 0.06, 70),
  hit: () => { noise(0.09, 0.3, 1400); tone(220, 0.08, 'triangle', 0.1, 110); }, crit: () => { noise(0.14, 0.4, 2200); tone(660, 0.15, 'square', 0.08, 1320); },
  hurt: () => { tone(300, 0.18, 'sawtooth', 0.09, 120); noise(0.1, 0.2, 600); }, coin: () => { tone(988, 0.07, 'triangle', 0.1); tone(1319, 0.14, 'triangle', 0.1, 0, 0.06); },
  chest: () => { tone(392, 0.1, 'triangle', 0.12); tone(523, 0.1, 'triangle', 0.12, 0, 0.08); tone(784, 0.25, 'triangle', 0.12, 0, 0.16); },
  door: () => { tone(140, 0.25, 'sawtooth', 0.04, 90); noise(0.2, 0.08, 300); }, potion: () => { tone(500, 0.2, 'sine', 0.12, 900); tone(700, 0.2, 'sine', 0.08, 1200, 0.1); },
  lvl: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.12, 0, i * 0.09)),
  perk: () => { tone(784, 0.2, 'sine', 0.12, 1568); }, death: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, 0, i * 0.18)),
  stairs: () => { tone(600, 0.5, 'sine', 0.1, 150); noise(0.5, 0.1, 500); }, alert: () => tone(880, 0.08, 'square', 0.05, 1200),
  shoot: () => noise(0.12, 0.15, 3000), slam: () => { tone(80, 0.4, 'sawtooth', 0.2, 40); noise(0.4, 0.4, 200); },
  fire: () => { noise(0.4, 0.35, 700); tone(200, 0.3, 'sawtooth', 0.08, 500); }, bash: () => { noise(0.15, 0.4, 500); tone(160, 0.2, 'square', 0.1, 60); },
  zap: () => { tone(1500, 0.25, 'sawtooth', 0.07, 200); noise(0.2, 0.25, 4000); }, click: () => tone(660, 0.05, 'triangle', 0.08),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, 0, i * 0.1)),
};
function music(on) {
  clearInterval(musT); musT = null; if (!AC) return;
  musG.gain.setTargetAtTime(on && !muted ? 0.5 : 0, AC.currentTime, 0.5);
  if (!on) return;
  const ch = [[220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7], [164.8, 207.7, 246.9]]; let i = 0;
  const play = () => { ch[i++ % 4].forEach((f) => { tone(f, 3.6, 'sine', 0.05, 0, 0, musG); tone(f * 2, 3.2, 'triangle', 0.012, 0, 0.3, musG); }); if (i % 2) tone(ch[i % 4][2] * 4, 1.2, 'sine', 0.02, 0, 1.4, musG); };
  play(); musT = setInterval(play, 3400);
}

// ---------- three setup ----------
const cv = $('#c');
let ren;
try {
  ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  if (!ren.getContext()) throw new Error('no gl');
} catch (e) { ren = null; }
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
const world = new THREE.Group(); scene.add(world);
let hemi, moon, lantern, stairL; const torchL = [], LI = 24;
if (ren) {
  ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFShadowMap;
  ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05; ren.outputColorSpace = THREE.SRGBColorSpace;
  scene.background = new THREE.Color(0x0d0916); scene.fog = new THREE.Fog(0x0d0916, 10, 24);
  hemi = new THREE.HemisphereLight(0x7a6ab0, 0x1a0e20, 0.75); scene.add(hemi);
  moon = new THREE.DirectionalLight(0x9aa8ff, 0.55); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 }); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.03;
  scene.add(moon, moon.target);
  // hero lantern sits high and slightly in front, so it lights the room without blowing out the hero
  lantern = new THREE.PointLight(0xffb35c, LI, 15, 1.0); scene.add(lantern);
  stairL = new THREE.PointLight(0x6cc8ff, 0, 6, 1.5); scene.add(stairL);
  for (let k = 0; k < 3; k++) { const l = new THREE.PointLight(0xff8a3a, 0, 6, 1.6); torchL.push(l); scene.add(l); }
}
function ctex(n, draw) { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); draw(g, n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const rnd = Math.random; // visuals only
const texFloor = ctex(128, (g, n) => {
  g.fillStyle = '#c9c3d2'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 700; i++) { const v = (150 + rnd() * 90) | 0; g.fillStyle = `rgba(${v},${v - 6},${v + 10},.35)`; g.fillRect(rnd() * n, rnd() * n, 2 + rnd() * 5, 2 + rnd() * 5); }
  g.strokeStyle = 'rgba(60,45,70,.18)'; g.lineWidth = 1.5; for (let i = 0; i < 2; i++) { g.beginPath(); let x = rnd() * n, y = rnd() * n; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (rnd() - 0.5) * 40; y += (rnd() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
});
const texWall = ctex(128, (g, n) => {
  g.fillStyle = '#5a5068'; g.fillRect(0, 0, n, n);
  for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) { const v = (170 + rnd() * 50) | 0, x = c * 64 + (r % 2) * 32 + 3, y = r * 32 + 3; g.fillStyle = `rgb(${v},${v - 8},${v + 8})`; g.beginPath(); g.roundRect(x, y, 58, 26, 6); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 4, y + 3, 50, 4); }
});
const texGlow = ctex(64, (g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, n, n); });
texGlow.colorSpace = THREE.NoColorSpace;

const G = {
  tile: new RoundedBoxGeometry(0.97, 0.4, 0.97, 2, 0.08).translate(0, -0.2, 0), wall: new RoundedBoxGeometry(1, 1.15, 1, 2, 0.07).translate(0, 0.575, 0),
  sph: new THREE.SphereGeometry(0.5, 16, 12), box: new RoundedBoxGeometry(1, 1, 1, 2, 0.2), cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 14), cone: new THREE.ConeGeometry(0.5, 1, 12),
  ico: new THREE.IcosahedronGeometry(0.5, 0), oct: new THREE.OctahedronGeometry(0.5, 0), tor: new THREE.TorusGeometry(0.5, 0.07, 8, 24), plane: new THREE.PlaneGeometry(1, 1), shard: new THREE.ConeGeometry(0.12, 0.6, 5).translate(0, 0.3, 0),
  dec: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), dec2: new THREE.PlaneGeometry(0.46, 0.8), cap: new RoundedBoxGeometry(1.03, 0.09, 1.03, 1, 0.03),
  bone: mergeGeometries([new THREE.CylinderGeometry(0.03, 0.03, 0.34, 6), ...[[0.03, 0.17], [-0.03, 0.17], [0.03, -0.17], [-0.03, -0.17]].map(([x, y]) => new THREE.SphereGeometry(0.055, 6, 4).translate(x, y, 0))]),
  chain: mergeGeometries(Array.from({ length: 6 }, (_, k) => { const t = new THREE.TorusGeometry(0.045, 0.014, 4, 8); if (k % 2) t.rotateY(Math.PI / 2); return t.translate(0, -k * 0.075, 0); })),
  bracket: mergeGeometries([new THREE.CylinderGeometry(0.025, 0.025, 0.36, 5).rotateX(0.45).translate(0, 0.16, 0.07), new THREE.CylinderGeometry(0.085, 0.05, 0.1, 7).translate(0, 0.34, 0.14), new THREE.BoxGeometry(0.1, 0.12, 0.03).translate(0, 0, 0.01)]),
  flame: mergeGeometries([new THREE.ConeGeometry(0.075, 0.26, 6).translate(0, 0.13, 0), new THREE.SphereGeometry(0.07, 6, 4)]),
};
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65, flatShading: true, ...o });
const MB = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, ...o });
const eyeM = M(0x1a1020, { roughness: 0.3 }), whiteM = MB(0xffffff);
const mFloor = M(0xffffff, { map: texFloor, roughness: 0.92, flatShading: false }), mWall = M(0xffffff, { map: texWall, roughness: 0.85, flatShading: false }), mShard = MB(0xffffff);
const mCap = M(0xffffff, { map: texFloor, roughness: 0.95, flatShading: false });
// decoration textures (all canvas-generated)
const texCrack = ctex(128, (g, n) => {
  g.strokeStyle = 'rgba(30,18,36,.5)'; g.lineCap = g.lineJoin = 'round';
  const seg = (x, y, a, len, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < len; k++) { a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * 7; y += Math.sin(a) * 7; g.lineTo(x, y); if (w > 1 && rnd() < 0.3) { g.stroke(); seg(x, y, a + (rnd() < 0.5 ? 1 : -1), 3, w * 0.6); g.lineWidth = w; g.beginPath(); g.moveTo(x, y); } } g.stroke(); };
  seg(4, 30 + rnd() * 60, 0.2, 11, 2); seg(70 + rnd() * 40, 124, -1.7, 6, 1.4);
});
const texMoss = ctex(64, (g, n) => { for (let i = 0; i < 90; i++) { const r = 1 + rnd() * 3.5, a = rnd() * 6.3, d = rnd() * rnd() * 30; g.fillStyle = `hsla(${90 + rnd() * 50},45%,${22 + rnd() * 18}%,.45)`; g.beginPath(); g.arc(n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d, r, 0, 7); g.fill(); } });
const texPuddle = ctex(64, (g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 4, n / 2, n / 2, n / 2 - 2); r.addColorStop(0, 'rgba(120,150,200,.75)'); r.addColorStop(0.7, 'rgba(110,140,190,.6)'); r.addColorStop(0.88, 'rgba(190,210,240,.45)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, n, n); });
const texRug = ctex(128, (g, n) => {
  g.fillStyle = '#b9b0b8'; g.fillRect(6, 10, n - 12, n - 20); g.strokeStyle = '#f2e6d0'; g.lineWidth = 5; g.strokeRect(14, 18, n - 28, n - 36); g.lineWidth = 2; g.strokeRect(22, 26, n - 44, n - 52);
  g.fillStyle = '#efe0c4'; g.beginPath(); g.moveTo(n / 2, 34); g.lineTo(n - 40, n / 2); g.lineTo(n / 2, n - 34); g.lineTo(40, n / 2); g.closePath(); g.fill(); g.fillStyle = '#8e8494'; g.beginPath(); g.arc(n / 2, n / 2, 10, 0, 7); g.fill();
  g.fillStyle = '#e8dcc0'; for (let x = 8; x < n - 8; x += 5) { g.fillRect(x, 3, 2, 8); g.fillRect(x, n - 11, 2, 8); }
});
const texBanner = ctex(64, (g) => {
  g.fillStyle = '#ddd'; g.beginPath(); g.moveTo(8, 0); g.lineTo(56, 0); g.lineTo(56, 64); g.lineTo(32, 50); g.lineTo(8, 64); g.closePath(); g.fill();
  g.fillStyle = '#ffd36a'; g.fillRect(8, 2, 48, 4); g.fillRect(10, 6, 3, 52); g.fillRect(51, 6, 3, 52);
  g.beginPath(); g.arc(32, 26, 9, 0, 7); g.fill(); g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(32, 26, 4.5, 0, 7); g.fill(); g.fillStyle = '#ffd36a'; g.fillRect(29, 12, 6, 6);
});
const texSwirl = ctex(128, (g, n) => { g.translate(n / 2, n / 2); for (let a = 0; a < 3; a++) { g.rotate(2.094); g.lineWidth = 6; for (let t = 0; t < 1; t += 0.02) { g.strokeStyle = `rgba(255,255,255,${(1 - t) * 0.9})`; const r = 6 + t * 54, an = t * 5.5; g.beginPath(); g.arc(0, 0, r, an, an + 0.25); g.stroke(); } } });
const texCursor = ctex(64, (g, n) => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.shadowColor = '#fff'; g.shadowBlur = 8; g.beginPath(); g.roundRect(7, 7, n - 14, n - 14, 10); g.stroke(); });
texSwirl.colorSpace = texCursor.colorSpace = THREE.NoColorSpace;
const dm = (map, o = {}) => M(0xffffff, { map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, flatShading: false, ...o });
const PM = {
  crack: dm(texCrack), moss: dm(texMoss), puddle: dm(texPuddle, { color: 0x8fb0e0, roughness: 0.12, metalness: 0.05, opacity: 0.7, polygonOffsetFactor: -3 }), rug: dm(texRug, { roughness: 1, polygonOffsetFactor: -4 }),
  bone: M(0xe8dfc8), peb: M(0x6a6278), iron: M(0x3a3442, { metalness: 0.6, roughness: 0.4 }),
  banner: M(0xffffff, { map: texBanner, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, flatShading: false }), flame: MB(0xffb050),
};
function part(par, geo, mat, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); m.castShadow = true; par.add(m); return m;
}
function halo(par, col, s, y = 0.5, o = 0.6) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texGlow, color: col, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.set(s, s, 1); sp.position.y = y; par.add(sp); return sp; }

// ---------- characters & props ----------
function rigged() { const g = new THREE.Group(), rig = new THREE.Group(); g.add(rig); return { g, rig, mats: [] }; }
function eyes(rig, y, z, sp = 0.1, s = 1) { part(rig, G.sph, eyeM, -sp, y, z, 0.07 * s, 0.1 * s, 0.05 * s); part(rig, G.sph, eyeM, sp, y, z, 0.07 * s, 0.1 * s, 0.05 * s); part(rig, G.sph, whiteM, -sp + 0.02, y + 0.03, z + 0.02, 0.025 * s); part(rig, G.sph, whiteM, sp + 0.02, y + 0.03, z + 0.02, 0.025 * s); }
function mkHero(cls) {
  const v = rigged(), r = v.rig, body = M(CLS[cls][0]), skin = M(0xffd2b0, { flatShading: false, roughness: 0.75 }), dark = M(0x3a2a40), lc = LANS[sv.lan][1];
  v.mats.push(body, skin);
  part(r, G.box, body, 0, 0.42, 0, 0.54, 0.5, 0.44); part(r, G.sph, dark, -0.14, 0.12, 0.04, 0.18, 0.14, 0.24); part(r, G.sph, dark, 0.14, 0.12, 0.04, 0.18, 0.14, 0.24);
  part(r, G.sph, skin, 0, 0.92, 0, 0.52, 0.48, 0.48); eyes(r, 0.9, 0.22); part(r, G.sph, M(0xff9f9f), -0.17, 0.83, 0.2, 0.08, 0.05, 0.03); part(r, G.sph, M(0xff9f9f), 0.17, 0.83, 0.2, 0.08, 0.05, 0.03);
  if (cls === 'knight') {
    const steel = M(0x8d9dbd, { metalness: 0.45, roughness: 0.45 }); v.mats.push(steel);
    part(r, G.sph, steel, 0, 1.03, -0.02, 0.56, 0.4, 0.54); part(r, G.cone, M(0xff5f6d), 0, 1.3, -0.06, 0.12, 0.32, 0.12);
    part(r, G.box, steel, 0.38, 0.62, 0.14, 0.08, 0.62, 0.08); part(r, G.box, M(0xc7963d), 0.38, 0.34, 0.14, 0.2, 0.06, 0.1);
    part(r, G.cyl, M(0x3d5fae), -0.32, 0.45, 0.08, 0.42, 0.07, 0.42, 0, 0, Math.PI / 2); part(r, G.sph, M(0xffd34a), -0.37, 0.45, 0.08, 0.1);
  } else if (cls === 'ranger') {
    const hood = M(0x2f7a46); v.mats.push(hood);
    part(r, G.cone, hood, 0, 1.18, -0.04, 0.6, 0.56, 0.6); part(r, G.tor, M(0x8a5a2b), -0.34, 0.55, 0.06, 0.5, 0.6, 0.5, 0, Math.PI / 2, Math.PI / 2);
    part(r, G.cyl, M(0x8a5a2b), 0.2, 0.62, -0.26, 0.14, 0.4, 0.14, 0.4); part(r, G.cone, M(0xffffff), 0.2, 0.9, -0.36, 0.06, 0.14, 0.06, 0.4);
  } else {
    const hat = M(0x5b3ca8); v.mats.push(hat);
    part(r, G.cyl, hat, 0, 1.12, 0, 0.78, 0.05, 0.78); part(r, G.cone, hat, 0.02, 1.42, -0.02, 0.46, 0.66, 0.46, -0.15, 0, -0.12); part(r, G.sph, M(0xffd34a), 0.08, 1.2, 0.22, 0.08);
    part(r, G.cyl, M(0x8a5a2b), 0.38, 0.6, 0.1, 0.06, 1.0, 0.06); const orb = part(r, G.ico, MB(0x9be7ff), 0.38, 1.15, 0.1, 0.18); halo(orb, 0x7cd8ff, 4, 0, 0.5);
  }
  const lan = new THREE.Group(); lan.position.set(cls === 'mage' ? -0.36 : 0.36, 0.42, 0.3); if (cls === 'knight') lan.position.set(0.05, 0.42, 0.34); r.add(lan);
  part(lan, G.tor, M(0x4a3420), 0, 0.12, 0, 0.12, 0.12, 0.12); part(lan, G.box, M(0x4a3420), 0, 0.12, 0, 0.18, 0.03, 0.18);
  v.lamp = part(lan, G.box, MB(lc), 0, 0, 0, 0.16, 0.2, 0.16); v.lampH = halo(lan, lc, 0.7, 0, 0.55); v.lan = lan;
  v.g.scale.setScalar(1.15); v.hero = 1; return v;
}
function mkMon(k) {
  const v = rigged(), r = v.rig;
  if (k === 'slime' || k === 'wisp') {
    const c = k === 'slime' ? 0x6fe08a : 0x8fe9ff, b = M(c, { transparent: true, opacity: 0.88, emissive: c, emissiveIntensity: k === 'wisp' ? 0.9 : 0.15, roughness: 0.2, flatShading: false });
    v.mats.push(b);
    if (k === 'slime') { part(r, G.sph, b, 0, 0.3, 0, 0.78, 0.6, 0.72); eyes(r, 0.38, 0.33, 0.13, 1.1); part(r, G.sph, MB(0xffffff, { transparent: true, opacity: 0.5 }), -0.15, 0.48, 0.18, 0.12, 0.08, 0.08); }
    else { part(r, G.sph, b, 0, 0.6, 0, 0.42); eyes(r, 0.62, 0.18, 0.08, 0.8); part(r, G.cone, b, 0, 0.28, -0.05, 0.25, 0.4, 0.25, Math.PI + 0.3); halo(r, c, 1.6, 0.6, 0.55); v.float = 1; }
  } else if (k === 'archer') {
    const bone = M(0xeae2cf); v.mats.push(bone);
    part(r, G.box, bone, 0, 0.42, 0, 0.36, 0.46, 0.26); part(r, G.box, M(0x6b4b8c), 0, 0.28, 0, 0.42, 0.2, 0.3);
    part(r, G.sph, bone, 0, 0.86, 0, 0.46, 0.42, 0.42); part(r, G.sph, MB(0xff5040), -0.1, 0.86, 0.19, 0.08); part(r, G.sph, MB(0xff5040), 0.1, 0.86, 0.19, 0.08);
    part(r, G.tor, M(0x6b3e1e), 0.3, 0.5, 0.1, 0.5, 0.6, 0.5, 0, Math.PI / 2, -Math.PI / 2); part(r, G.sph, bone, -0.12, 0.1, 0, 0.12, 0.12, 0.18); part(r, G.sph, bone, 0.12, 0.1, 0, 0.12, 0.12, 0.18);
  } else if (k === 'golem') {
    const st = M(0x8a8f99), moss = M(0x5fae5a); v.mats.push(st);
    part(r, G.box, st, 0, 0.5, 0, 0.8, 0.7, 0.6); part(r, G.box, st, 0, 1.02, 0.04, 0.48, 0.36, 0.42); part(r, G.box, moss, 0, 1.22, 0.04, 0.5, 0.08, 0.44);
    part(r, G.box, st, -0.5, 0.45, 0.05, 0.26, 0.6, 0.3); part(r, G.box, st, 0.5, 0.45, 0.05, 0.26, 0.6, 0.3); part(r, G.box, moss, 0.2, 0.86, 0.1, 0.3, 0.06, 0.3);
    part(r, G.sph, MB(0xffc94a), -0.1, 1.04, 0.26, 0.07); part(r, G.sph, MB(0xffc94a), 0.1, 1.04, 0.26, 0.07); v.big = 1;
  } else if (k === 'shaman') {
    const robe = M(0x7a3fb0); v.mats.push(robe);
    part(r, G.cone, robe, 0, 0.42, 0, 0.66, 0.84, 0.66); part(r, G.sph, M(0xf1e4c8), 0, 0.92, 0, 0.42, 0.46, 0.4); part(r, G.sph, MB(0x6fffd2), -0.09, 0.94, 0.18, 0.06); part(r, G.sph, MB(0x6fffd2), 0.09, 0.94, 0.18, 0.06);
    part(r, G.cone, M(0xf1e4c8), -0.2, 1.2, 0, 0.08, 0.3, 0.08, 0, 0, 0.5); part(r, G.cone, M(0xf1e4c8), 0.2, 1.2, 0, 0.08, 0.3, 0.08, 0, 0, -0.5);
    const o = part(r, G.ico, MB(0x6fffd2), 0.42, 0.9, 0.1, 0.16); halo(o, 0x6fffd2, 3, 0, 0.5); v.orb = o;
  } else {
    const arm = M(0x5a4a86, { metalness: 0.35, roughness: 0.45, emissive: 0x2a1640, emissiveIntensity: 0.8 }); v.mats.push(arm);
    part(r, G.box, arm, 0, 0.55, 0, 0.9, 0.8, 0.7); part(r, G.sph, M(0x3a2c55, { emissive: 0x1c0f2c, emissiveIntensity: 0.8 }), 0, 1.15, 0, 0.66, 0.6, 0.6); part(r, G.box, MB(0xff9a3c), 0, 0.6, 0.36, 0.5, 0.06, 0.02); part(r, G.box, MB(0xff9a3c), 0, 0.42, 0.36, 0.3, 0.05, 0.02);
    part(r, G.sph, MB(0xff9a3c), -0.14, 1.16, 0.26, 0.11, 0.08, 0.05); part(r, G.sph, MB(0xff9a3c), 0.14, 1.16, 0.26, 0.11, 0.08, 0.05);
    for (let i = 0; i < 5; i++) part(r, G.cone, M(0xffcc4a, { metalness: 0.6, roughness: 0.3, emissive: 0x553300 }), Math.cos(i * 1.26) * 0.24, 1.5, Math.sin(i * 1.26) * 0.24, 0.1, 0.26, 0.1);
    part(r, G.box, arm, -0.6, 0.6, 0, 0.3, 0.7, 0.36); part(r, G.box, arm, 0.6, 0.6, 0, 0.3, 0.7, 0.36); halo(r, 0xff7a3c, 3, 1.1, 0.35);
    v.g.scale.setScalar(1.45); v.big = 1;
  }
  if (k !== 'boss') v.g.scale.setScalar(1.12);
  const hb = new THREE.Group(); hb.position.y = v.big ? 1.6 : 1.25; r.add(hb);
  const bg = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0x1a1020, depthTest: false })), fg = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xff5f6d, depthTest: false }));
  bg.scale.set(0.72, 0.1, 1); fg.center.set(0, 0.5); fg.position.x = -0.34; fg.scale.set(0.68, 0.06, 1); bg.renderOrder = 10; fg.renderOrder = 11; hb.add(bg, fg); hb.visible = false; v.hb = hb; v.hbf = fg;
  return v;
}
function mkItem(it) {
  const v = rigged(), r = v.rig;
  if (it.k === 'chest') {
    const wood = M(0x9a5b2e), gold = M(0xffc94a, { metalness: 0.6, roughness: 0.3 });
    part(r, G.box, wood, 0, 0.24, 0, 0.72, 0.44, 0.52); part(r, G.box, gold, 0, 0.24, 0, 0.76, 0.08, 0.56);
    const lid = new THREE.Group(); lid.position.set(0, 0.46, -0.26); r.add(lid); part(lid, G.box, wood, 0, 0.08, 0.26, 0.74, 0.2, 0.54); part(lid, G.box, gold, 0, 0.0, 0.53, 0.14, 0.16, 0.05);
    v.lid = lid; v.chest = 1; v.rot = (it.x * 7 + it.y) % 2 ? 0.3 : -0.3;
  } else {
    r.position.y = 0.3; v.spin = 1;
    if (it.k === 'gold') { const c = 0xffcf4a; part(r, G.oct, M(c, { emissive: c, emissiveIntensity: 0.5, metalness: 0.3, roughness: 0.2 }), 0, 0.1, 0, 0.32, 0.44, 0.32); halo(r, c, 1.4, 0.1, 0.5); }
    else if (it.k === 'potion') { const c = 0xff4f7a; part(r, G.sph, M(c, { emissive: c, emissiveIntensity: 0.4, transparent: true, opacity: 0.9, roughness: 0.1, flatShading: false }), 0, 0.05, 0, 0.36); part(r, G.cyl, M(0xdde8ff), 0, 0.3, 0, 0.12, 0.16, 0.12); part(r, G.cyl, M(0x9a5b2e), 0, 0.4, 0, 0.1, 0.08, 0.1); halo(r, c, 1.2, 0.05, 0.45); }
    else if (it.k === 'scroll') { part(r, G.cyl, M(0xf3e2b8), 0, 0.05, 0, 0.18, 0.5, 0.18, 0, 0, Math.PI / 2); part(r, G.cyl, M(0xd04a4a), 0, 0.05, 0, 0.2, 0.08, 0.2, 0, 0, Math.PI / 2); halo(r, 0xfff0b0, 1.1, 0.05, 0.4); }
    else {
      const gm = M(0xffd56a, { emissive: 0xffa630, emissiveIntensity: 0.45, metalness: 0.5, roughness: 0.3 });
      if (it.sl === 'w') { part(r, G.box, M(0xdfe8ff, { metalness: 0.6, roughness: 0.25 }), 0, 0.15, 0, 0.08, 0.5, 0.04); part(r, G.box, gm, 0, -0.1, 0, 0.26, 0.06, 0.08); }
      else if (it.sl === 'a') { part(r, G.box, gm, 0, 0.05, 0, 0.42, 0.4, 0.2); }
      else part(r, G.tor, gm, 0, 0.05, 0, 0.4, 0.4, 0.4);
      halo(r, 0xffc94a, 1.5, 0.05, 0.55);
    }
  }
  return v;
}
function mkDoor() {
  const g = new THREE.Group(), fr = M(0x4a3a52), wood = M(0x8a5530), iron = M(0x3a3340, { metalness: 0.5 });
  part(g, G.box, fr, -0.45, 0.55, 0, 0.14, 1.1, 0.3); part(g, G.box, fr, 0.45, 0.55, 0, 0.14, 1.1, 0.3); part(g, G.box, fr, 0, 1.12, 0, 1.04, 0.16, 0.32);
  const piv = new THREE.Group(); piv.position.set(-0.38, 0, 0); g.add(piv);
  part(piv, G.box, wood, 0.38, 0.52, 0, 0.74, 1.0, 0.12); part(piv, G.box, iron, 0.38, 0.8, 0.02, 0.76, 0.08, 0.14); part(piv, G.box, iron, 0.38, 0.28, 0.02, 0.76, 0.08, 0.14); part(piv, G.sph, M(0xffc94a, { metalness: 0.6 }), 0.62, 0.52, 0.08, 0.08);
  return { g, piv };
}
function mkStairs() {
  const g = new THREE.Group(), tips = [];
  part(g, G.cyl, MB(0x020106), 0, -0.02, 0, 0.94, 0.05, 0.94).castShadow = false;
  const swirl = new THREE.Mesh(G.dec, MB(0x7cd8ff, { map: texSwirl, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  swirl.position.y = 0.035; swirl.scale.setScalar(1.05); g.add(swirl);
  const ring = part(g, G.tor, MB(0x7cd8ff), 0, 0.05, 0, 1, 1, 1, Math.PI / 2); ring.castShadow = false;
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4, x = Math.cos(a) * 0.6, z = Math.sin(a) * 0.6;
    part(g, G.box, M(0x4a4060), x, 0.14, z, 0.13, 0.28, 0.13); tips.push(part(g, G.oct, MB(0x9fe6ff), x, 0.36, z, 0.1, 0.14, 0.1));
  }
  const h = halo(g, 0x7cd8ff, 3, 0.35, 0.7);
  const beam = part(g, G.cyl, MB(0x7cd8ff, { transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0, 1.4, 0, 0.75, 2.8, 0.75); beam.castShadow = false;
  const seal = part(g, G.ico, MB(0xff6fa8), 0, 0.7, 0, 0.3);
  return { g, ring, h, beam, seal, swirl, tips };
}

// ---------- world build ----------
let S = null, views = new Map(), hero = null, doors = new Map(), stairs = null, fIM, wIM, capIM, cIM, flameIM, fIdx = [], wIdx = [], cTiles = [], fBase = [], wBase = [], wH, revT, reveal = [], danger = null, dust, props = [], torches = [], cursor;
const tM = new THREE.Matrix4(), tC = new THREE.Color(), tQ = new THREE.Quaternion(), tV = new THREE.Vector3(), tS = new THREE.Vector3(), tE = new THREE.Euler();
const vrand = (i, k) => L.hash(i, k, S.floor) / 4294967296;
function setM(im, j, x, y, z, s, ry = 0, sy = s) { tQ.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, ry); im.setMatrixAt(j, tM.compose(tV.set(x, y, z), tQ, tS.set(s, sy, s))); }
const HIDE = new THREE.Matrix4().compose(new THREE.Vector3(0, -9, 0), new THREE.Quaternion(), new THREE.Vector3(1e-4, 1e-4, 1e-4));
const SHARED = new Set([mFloor, mWall, mCap, mShard, eyeM, whiteM, ...Object.values(PM)]);
function clearWorld() {
  world.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.isPoints) o.geometry.dispose(); if (o.material && !SHARED.has(o.material)) o.material.dispose(); });
  world.clear(); views.clear(); doors.clear(); danger = null; props = []; torches = []; cursor = null;
}
// Instanced decoration set: entries {i: tile that must be seen, w: wall index it hangs on (or -1), x,y,z, s,sy,sz, rx,ry,rz, col, glow}
function propIM(geo, mat, list, shadow) {
  if (!list.length) return null;
  const im = new THREE.InstancedMesh(geo, mat, list.length); im.frustumCulled = false; im.castShadow = !!shadow; im.receiveShadow = true;
  list.forEach((p, j) => {
    p.w ??= -1; p.c = new THREE.Color(p.col ?? 0xffffff);
    p.m = new THREE.Matrix4().compose(tV.set(p.x, p.y || 0, p.z), tQ.setFromEuler(tE.set(p.rx || 0, p.ry || 0, p.rz || 0)), tS.set(p.s ?? 1, p.sy ?? p.s ?? 1, p.sz ?? p.s ?? 1));
    im.setMatrixAt(j, HIDE); im.setColorAt(j, p.c);
  });
  props.push({ im, list }); world.add(im); return im;
}
function updateProps() {
  for (const { im, list } of props) {
    list.forEach((p, j) => {
      p.on = !!S.seen[p.i] && (p.w < 0 || wH[p.w] > 0.9);
      im.setMatrixAt(j, p.on ? p.m : HIDE);
      if (!p.glow) im.setColorAt(j, tC.copy(p.c).multiplyScalar(S.vis[p.i] ? 1 : 0.3));
    });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }
  torches.forEach((t) => (t.h.visible = t.p.on));
  // the 3 nearest visible torches get the pooled point lights
  const hx = S.p.x, hz = S.p.y, near = torches.filter((t) => t.p.on && Math.abs(t.x - hx) + Math.abs(t.z - hz) < 11).sort((a, b) => Math.abs(a.x - hx) + Math.abs(a.z - hz) - Math.abs(b.x - hx) - Math.abs(b.z - hz));
  torchL.forEach((l, k) => { const t = near[k]; l.userData.on = !!t; if (t) l.position.set(t.lx, 0.95, t.lz); else l.intensity = 0; });
}
function setWall(j) {
  const i = wIdx[j], x = i % L.W, y = (i / L.W) | 0, h = wH[j];
  setM(wIM, j, x, 0, y, 1, 0, h); setM(capIM, j, x, 1.15 * h, y, 1);
}
function buildFloor() {
  clearWorld();
  const m = S.map, bi = Math.floor((S.floor - 1) / 5) % 4, b = BIOMES[bi], W = L.W, isF = (x, y) => L.inb(x, y) && m[L.idx(x, y)] !== L.WALL;
  scene.fog.color.setHex(b[2]); scene.background.setHex(b[2]);
  fIdx = []; wIdx = []; cTiles = [];
  const wj = new Int32Array(m.length).fill(-1);
  for (let i = 0; i < m.length; i++) {
    const x = i % W, y = (i / W) | 0;
    if (m[i] !== L.WALL) { if (m[i] !== L.STAIRS) fIdx.push(i); continue; }
    let near = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (isF(x + dx, y + dy)) near = true;
    if (near) { wj[i] = wIdx.length; wIdx.push(i); }
  }
  fIM = new THREE.InstancedMesh(G.tile, mFloor, fIdx.length); fIM.receiveShadow = true;
  wIM = new THREE.InstancedMesh(G.wall, mWall, wIdx.length); wIM.castShadow = wIM.receiveShadow = true;
  capIM = new THREE.InstancedMesh(G.cap, mCap, wIdx.length); capIM.receiveShadow = true;
  fBase = fIdx.map((i) => new THREE.Color(b[0]).offsetHSL((vrand(i, 1) - 0.5) * 0.04, 0, (vrand(i, 2) - 0.5) * 0.14));
  wBase = wIdx.map((i) => new THREE.Color(b[1]).offsetHSL((vrand(i, 3) - 0.5) * 0.05, 0, (vrand(i, 4) - 0.5) * 0.1));
  wH = new Float32Array(wIdx.length).fill(1);
  // glowing crystal clusters on floor tiles hugging walls
  const shards = [];
  fIdx.forEach((i) => {
    const x = i % W, y = (i / W) | 0; if (m[i] !== L.FLOOR || vrand(i, 5) > 0.09) return;
    const wallN = [0, 1, 2, 3].filter((k) => m[L.idx(x + L.DX[k], y + L.DY[k])] === L.WALL); if (!wallN.length) return;
    const k = wallN[0], col = new THREE.Color().setHSL([0.52, 0.78, 0.9][Math.floor(vrand(i, 6) * 3)], 0.9, 0.62);
    cTiles.push({ i, x: x + L.DX[k] * 0.36, y: y + L.DY[k] * 0.36, col });
    for (let s = 0; s < 3; s++) shards.push({ i, x: x + L.DX[k] * 0.36 + (s - 1) * 0.16, y: y + L.DY[k] * 0.36 + (vrand(i, s + 9) - 0.5) * 0.2, s: 0.6 + vrand(i, s) * 0.7, r: (s - 1) * 0.35, col });
  });
  cIM = new THREE.InstancedMesh(G.shard, mShard, Math.max(1, shards.length)); cIM.userData.sh = shards; shards.forEach((s, j) => cIM.setColorAt(j, s.col));
  if (!shards.length) cIM.count = 0;
  cTiles.forEach((c) => { c.h = halo(world, c.col, 1.8, 0.35, 0.5); c.h.position.set(c.x, 0.35, c.y); });
  fIM.frustumCulled = wIM.frustumCulled = capIM.frustumCulled = cIM.frustumCulled = false;
  world.add(fIM, wIM, capIM, cIM);
  // ---- decorations (all instanced: one draw call per kind) ----
  const room = (x, y) => S.rooms.some((r) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h);
  const D = { crack: [], moss: [], puddle: [], bone: [], skull: [], pebble: [], rug: [] }, ban = [], chain = [], brk = [], flm = [];
  fIdx.forEach((i) => {
    if (m[i] !== L.FLOOR) return; const x = i % W, y = (i / W) | 0, r = (k) => vrand(i, k);
    if (r(11) < 0.13) D.crack.push({ i, x, z: y, y: 0.004, s: 0.8 + r(16) * 0.3, ry: r(17) * 6.3, col: b[0] });
    if (r(12) < (bi === 1 ? 0.3 : 0.16) && [0, 1, 2, 3].some((k) => !isF(x + L.DX[k], y + L.DY[k]))) D.moss.push({ i, x: x + (r(18) - 0.5) * 0.3, z: y + (r(19) - 0.5) * 0.3, y: 0.006, s: 0.7 + r(20) * 0.5, ry: r(21) * 6.3 });
    if (r(13) < 0.045) D.puddle.push({ i, x: x + (r(25) - 0.5) * 0.25, z: y + (r(26) - 0.5) * 0.25, y: 0.008, s: 0.45 + r(22) * 0.25, sz: 0.3 + r(23) * 0.2, ry: r(24) * 3 });
    if (r(14) < 0.04) { D.bone.push({ i, x: x + (r(25) - 0.5) * 0.5, z: y + (r(26) - 0.5) * 0.5, y: 0.04, ry: r(27) * 6.3, rz: Math.PI / 2, s: 1 }); if (r(28) < 0.5) D.skull.push({ i, x: x + 0.2, z: y - 0.15, y: 0.1, s: 0.2, sy: 0.17, ry: r(29) * 2 - 1 }); }
    if (r(15) < 0.22) for (let k = 0; k < 2 + (r(30) * 3 | 0); k++) D.pebble.push({ i, x: x + (r(31 + k) - 0.5) * 0.8, z: y + (r(41 + k) - 0.5) * 0.8, y: 0.02, s: 0.05 + r(51 + k) * 0.06, ry: r(61 + k) * 6 });
  });
  S.rooms.slice(1).forEach((rm, k) => {
    if (rm.w < 4 || rm.h < 4 || L.hash(S.seed, S.floor, 'rug', k) % 10 > 5) return;
    const cx = rm.x + (rm.w - 1) / 2, cy = rm.y + (rm.h - 1) / 2;
    D.rug.push({ i: L.idx(Math.round(cx), Math.round(cy)), x: cx, z: cy, y: 0.01, s: Math.min(rm.w - 1.6, 3.2), sz: Math.min(rm.h - 1.6, 2.2), col: [0xb0485a, 0x5a5ab8, 0x3f8f7a][k % 3] });
  });
  // wall-mounted: faces that look at a floor tile (south faces read best from the camera)
  let lastT = [];
  wIdx.forEach((i, j) => {
    const x = i % W, y = (i / W) | 0, r = (k) => vrand(i, k);
    const face = [[0, 1], [1, 0], [-1, 0]].find(([dx, dy]) => isF(x + dx, y + dy)); if (!face) return;
    const [dx, dy] = face, ry = Math.atan2(dx, dy), fx = x + dx * 0.53, fz = y + dy * 0.53, fi = L.idx(x + dx, y + dy);
    if (r(31) < 0.16 && lastT.every((t) => Math.abs(t[0] - x) + Math.abs(t[1] - y) > 3) && lastT.length < 14) {
      lastT.push([x, y]);
      const t = { i: fi, w: j, x: fx, z: fz, y: 0.62, ry }; brk.push(t);
      const f = { i: fi, w: j, x: x + dx * 0.67, z: y + dy * 0.67, y: 1.0, s: 1, glow: 1 }; flm.push(f);
      torches.push({ p: t, f, x: f.x, z: f.z, lx: x + dx * 0.9, lz: y + dy * 0.9, ph: r(32) * 6 });
    } else if (dy === 1 && r(33) < 0.07) ban.push({ i: fi, w: j, x: fx, z: y + 0.515, y: 0.62, ry, col: [0x8a2f4a, 0x3a4a9a, 0x2f7a5a, 0x8a5a1f][(r(34) * 4) | 0] });
    else if (dy === 1 && r(35) < 0.06) chain.push({ i: fi, w: j, x: fx + (r(36) - 0.5) * 0.4, z: y + 0.56, y: 1.12, ry: 0 });
  });
  propIM(G.dec, PM.crack, D.crack); propIM(G.dec, PM.moss, D.moss); propIM(G.dec, PM.puddle, D.puddle); propIM(G.dec, PM.rug, D.rug);
  propIM(G.bone, PM.bone, D.bone, 1); propIM(G.sph, PM.bone, D.skull, 1); propIM(G.ico, PM.peb, D.pebble);
  propIM(G.dec2, PM.banner, ban); propIM(G.chain, PM.iron, chain, 1); propIM(G.bracket, PM.iron, brk, 1);
  flameIM = propIM(G.flame, PM.flame, flm);
  torches.forEach((t) => { t.h = halo(world, 0xff9a40, 1.5, 1, 0.6); t.h.position.set(t.f.x, 1.06, t.f.z); });
  for (let i = 0; i < m.length; i++) if (m[i] === L.DOOR || m[i] === L.OPEN) {
    const d = mkDoor(), x = i % W, y = (i / W) | 0; d.g.position.set(x, 0, y); d.x = x; d.y = y; d.h = 1;
    if (m[L.idx(x - 1, y)] !== L.WALL) d.g.rotation.y = Math.PI / 2;
    if (m[i] === L.OPEN) d.piv.rotation.y = -1.5; world.add(d.g); doors.set(i, d);
  }
  stairs = mkStairs(); stairs.g.position.set(S.stairs.x, 0, S.stairs.y); world.add(stairs.g); stairL.position.set(S.stairs.x, 1.2, S.stairs.y);
  S.items.forEach(addItemView); S.mons.forEach(addMonView);
  hero = mkHero(S.cls); hero.x = S.p.x; hero.y = S.p.y; hero.g.position.set(S.p.x, 0, S.p.y); world.add(hero.g); views.set('p', hero);
  lantern.color.setHex(LANS[sv.lan][1]);
  danger = new THREE.Group(); world.add(danger);
  // dust motes drifting in the lantern light
  const dg = new THREE.BufferGeometry(), N = RM ? 30 : 90, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3] = (rnd() - 0.5) * 9; pos[i * 3 + 1] = rnd() * 3; pos[i * 3 + 2] = (rnd() - 0.5) * 9; }
  dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: texGlow, color: LANS[sv.lan][1], size: 0.08, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); world.add(dust);
  cursor = new THREE.Mesh(G.dec, MB(0xffd27a, { map: texCursor, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); cursor.position.y = 0.02; cursor.visible = false; world.add(cursor);
  revT = new Float32Array(m.length).fill(-1); reveal = [];
  refreshVis(true);
}
function addItemView(it) { const v = mkItem(it); v.x = it.x; v.y = it.y; v.g.position.set(it.x, 0, it.y); if (v.rot) v.g.rotation.y = v.rot; v.ph = rnd() * 6; world.add(v.g); views.set(it.id, v); v.item = 1; return v; }
function addMonView(m, pop) {
  const v = mkMon(m.k); v.x = m.x; v.y = m.y; v.m = m; v.ph = rnd() * 6; v.g.position.set(m.x, 0, m.y); v.g.rotation.y = rnd() * 0.6 - 0.3; world.add(v.g); views.set(m.id, v);
  if (pop) { const s0 = v.g.scale.x; v.g.scale.setScalar(0.01); tw(0.35, (k) => v.g.scale.setScalar(s0 * k), null, eback); }
  return v;
}
function refreshVis(all) {
  if (!S || !fIM) return;
  const now = clk;
  fIdx.forEach((i, j) => {
    const seen = S.seen[i];
    if (seen && revT[i] < 0) { revT[i] = all ? now - 1 : now; if (!all) reveal.push([fIM, j, i, 1]); }
    if (!seen) fIM.setMatrixAt(j, HIDE); else if (all || revT[i] < now - 0.45) setM(fIM, j, i % L.W, 0, (i / L.W) | 0, 1, ((i * 7) % 4) * 1.5708);
    fIM.setColorAt(j, tC.copy(fBase[j]).multiplyScalar(S.vis[i] ? 1 : 0.3));
  });
  wIdx.forEach((i, j) => {
    const seen = S.seen[i];
    if (seen && revT[i] < 0) { revT[i] = all ? now - 1 : now; if (!all) { reveal.push([wIM, j, i, 0]); capIM.setMatrixAt(j, HIDE); } }
    if (!seen) { wIM.setMatrixAt(j, HIDE); capIM.setMatrixAt(j, HIDE); } else if (all || revT[i] < now - 0.45) setWall(j);
    const v = S.vis[i] ? 1 : 0.3; wIM.setColorAt(j, tC.copy(wBase[j]).multiplyScalar(v)); capIM.setColorAt(j, tC.copy(wBase[j]).multiplyScalar(0.48 * v));
  });
  for (const im of [fIM, wIM, capIM]) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
  const sh = cIM.userData.sh; sh.forEach((s, j) => setM(cIM, j, s.x, 0, s.y, S.seen[s.i] ? s.s : 0.001, s.r)); cIM.instanceMatrix.needsUpdate = true;
  cTiles.forEach((c) => (c.h.visible = !!S.seen[c.i]));
  doors.forEach((d, i) => (d.g.visible = !!S.seen[i]));
  const si = L.idx(S.stairs.x, S.stairs.y); stairs.g.visible = !!S.seen[si]; stairL.userData.on = !!S.seen[si];
  const lock = S.boss && !S.bossDead, sc = lock ? 0xff5f8f : 0x7cd8ff;
  stairs.seal.visible = lock; stairs.beam.visible = !lock; [stairs.ring, stairs.h, stairs.swirl, ...stairs.tips].forEach((o) => o.material.color.setHex(sc)); stairL.color.setHex(sc);
  updateProps();
}
// Lower walls (and doors) standing between the camera and the hero so the hero is never hidden.
function cutaway(dt) {
  if (!wIM || !hero) return;
  const hx = hero.g.position.x, hz = hero.g.position.z, far = state === 'title' ? 8 : 3.2, k = Math.min(1, dt * 9);
  let ch = false, flip = false;
  const tgt = (x, y) => { const dy = y - hz; return dy > 0.2 && dy < far && Math.abs(x - hx) < 1.5 + dy * 0.5 ? 0.3 : 1; };
  for (let j = 0; j < wIdx.length; j++) {
    const i = wIdx[j]; if (!S.seen[i] || revT[i] > clk - 0.45) continue;
    const t = tgt(i % L.W, (i / L.W) | 0), h = wH[j]; if (h === t) continue;
    let nh = h + (t - h) * k; if (Math.abs(nh - t) < 0.004) nh = t;
    if ((h > 0.9) !== (nh > 0.9)) flip = true;
    wH[j] = nh; setWall(j); ch = true;
  }
  if (ch) { wIM.instanceMatrix.needsUpdate = capIM.instanceMatrix.needsUpdate = true; }
  if (flip) updateProps();
  doors.forEach((d) => { const t = tgt(d.x, d.y); if (d.h !== t) { d.h += (t - d.h) * k; if (Math.abs(d.h - t) < 0.004) d.h = t; d.g.scale.y = d.h; } });
}

// ---------- tweens, fx ----------
let clk = 0, tws = [];
const eout = (k) => 1 - (1 - k) ** 3, eback = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, lin = (k) => k;
function tw(d, fn, done, ease = eout) { tws.push({ t: 0, d, fn, done, ease }); }
const later = (d, fn) => (d <= 0 ? fn() : tw(d, () => {}, fn, lin));
let shakeA = 0; const shake = (a) => { if (!RM) shakeA = Math.max(shakeA, a); };
const PN = RM ? 60 : 220, parts = [], pIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), MB(0xffffff), PN);
pIM.frustumCulled = false; for (let i = 0; i < PN; i++) { parts.push({ l: 0 }); setM(pIM, i, 0, -9, 0, 0.001); pIM.setColorAt(i, tC.set(0xffffff)); } scene.add(pIM);
let pHead = 0;
function burst(x, y, z, col, n = 12, sp = 2.5, up = 2) {
  if (RM) n = Math.ceil(n / 3);
  for (let k = 0; k < n; k++) {
    const p = parts[pHead]; pIM.setColorAt(pHead, tC.set(col)); pHead = (pHead + 1) % PN;
    const a = rnd() * 6.28, s = sp * (0.4 + rnd() * 0.6);
    Object.assign(p, { x, y, z, vx: Math.cos(a) * s, vy: up * (0.5 + rnd()), vz: Math.sin(a) * s, l: 0.5 + rnd() * 0.4, m: 0.9, s: 0.8 + rnd() * 1.2 });
  }
  pIM.instanceColor.needsUpdate = true;
}
function ring(x, y, col, R = 2.5, d = 0.45) {
  const m = new THREE.Mesh(G.tor, MB(col, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.x = Math.PI / 2; m.position.set(x, 0.15, y); world.add(m);
  tw(d, (k) => { m.scale.setScalar(0.2 + k * R * 2); m.material.opacity = 1 - k; }, () => { world.remove(m); m.material.dispose(); });
}
function proj(fx, fy, tx, ty, col, d = 0.16, h = 0.6) {
  const m = new THREE.Mesh(G.box, MB(col)); m.scale.set(0.08, 0.08, 0.5); world.add(m); const sp = halo(m, col, 6, 0, 0.8);
  m.position.set(fx, h, fy); m.lookAt(tx, h, ty);
  tw(d, (k) => m.position.set(fx + (tx - fx) * k, h + Math.sin(k * Math.PI) * 0.3, fy + (ty - fy) * k), () => { world.remove(m); sp.material.dispose(); }, lin);
}
const dnL = $('#dn'), dns = [];
function pop(x, y, txt, cls = '', h = 1.3) {
  const el = document.createElement('div'); el.className = 'dn ' + cls; el.textContent = txt; dnL.appendChild(el);
  dns.push({ el, p: new THREE.Vector3(x + (rnd() - 0.5) * 0.3, h, y), t: 0, d: cls.includes('lv') ? 1.4 : 0.9 });
}
function toScreen(v) { tV.copy(v).project(cam); return [(tV.x * 0.5 + 0.5) * innerWidth, (-tV.y * 0.5 + 0.5) * innerHeight]; }
function flyCoin(x, y) {
  const [sx, sy] = toScreen(tV.set(x, 0.6, y)), t = $('#gdT').getBoundingClientRect(), el = document.createElement('div'); el.className = 'fc';
  el.style.cssText = `left:${sx}px;top:${sy}px`; document.body.appendChild(el);
  requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transform = `translate(${t.left - sx}px,${t.top - sy}px) scale(.7)`; }));
  setTimeout(() => { el.remove(); bumpEl('#gdT'); }, 620);
}
const bumpEl = (q) => { const e = $(q)?.parentElement; if (!e) return; e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); };
function flash(v, col = 0xffffff) {
  if (!v) return; v.mats.forEach((m) => { m.userData.e0 ??= m.emissive.getHex(); m.userData.i0 ??= m.emissiveIntensity; m.emissive.setHex(col); m.emissiveIntensity = 1; });
  tw(0.22, (k) => v.mats.forEach((m) => { m.emissiveIntensity = (1 - k) + k * m.userData.i0; if (k >= 1) m.emissive.setHex(m.userData.e0); }));
}
function squash(v, a = 0.25, d = 0.3) { tw(d, (k) => { const s = Math.sin(k * Math.PI) * a; v.rig.scale.set(1 + s, 1 - s, 1 + s); }, () => v.rig.scale.set(1, 1, 1), lin); }
function hop(v, fx, fy, tx, ty, d = 0.15) {
  v.x = tx; v.y = ty; v.g.rotation.y = Math.atan2(tx - fx, ty - fy);
  tw(d, (k) => { v.g.position.set(fx + (tx - fx) * k, Math.sin(k * Math.PI) * 0.22, fy + (ty - fy) * k); }, () => { v.g.position.set(tx, 0, ty); squash(v, 0.15, 0.18); });
}
function lunge(v, tx, ty) {
  if (!v) return; const fx = v.x, fy = v.y; v.g.rotation.y = Math.atan2(tx - fx, ty - fy);
  tw(0.16, (k) => { const s = Math.sin(k * Math.PI) * 0.38; v.g.position.set(fx + (tx - fx) * s, Math.sin(k * Math.PI) * 0.1, fy + (ty - fy) * s); }, () => v.g.position.set(v.x, 0, v.y), lin);
}
function killView(id, col) {
  const v = views.get(id); if (!v) return; views.delete(id);
  const p = v.g.position, s0 = v.g.scale.x; burst(p.x, 0.5, p.z, col, 18, 3, 3); burst(p.x, 0.5, p.z, 0xffffff, 6, 2, 2);
  tw(0.35, (k) => { v.g.scale.setScalar(s0 * (1 + k * 0.3) * (1 - k)); v.g.rotation.y += 0.3; }, () => world.remove(v.g), lin);
}
function hpBar(v) { if (!v?.m) return; const r = Math.max(0, v.m.hp / v.m.mhp); v.hb.visible = r < 1 && r > 0; v.hbf.scale.x = 0.68 * r; v.hbf.material.color.setHex(r < 0.35 ? 0xffb03a : 0xff5f6d); }
const MCOL = { slime: 0x6fe08a, wisp: 0x8fe9ff, archer: 0xeae2cf, golem: 0x8a8f99, shaman: 0xb86fff, boss: 0xff9a3c };

// ---------- event playback ----------
const ENEMY = new Set(['mmove', 'hit', 'shot', 'smash', 'summon', 'tele', 'slam', 'alert']);
function play(ev) {
  let d = 0, en = false; const fl = ev.some((e) => e.t === 'floor');
  if (!fl) refreshVis();
  for (const e of ev) {
    if (!en && ENEMY.has(e.t)) { en = true; d += 0.13; }
    if (e.t === 'floor') { const dd = d + 0.2; later(dd, () => floorTrans(e.f)); continue; }
    later(d, () => handle(e));
  }
  if (!fl) later(d + 0.02, () => { hud(); S.mons.forEach((m) => { if (!views.has(m.id)) addMonView(m, true); }); });
}
function handle(e) {
  const hv = hero, tv = views.get(e.b), p = S.p;
  switch (e.t) {
    case 'move': hop(hv, e.fx, e.fy, e.x, e.y); SFX.step(); burst(e.fx, 0.05, e.fy, 0x8a7f99, 3, 0.8, 0.6); tut(); break;
    case 'atk': case 'arrow':
      if (e.t === 'atk') lunge(hv, e.x, e.y); else proj(hv.x, hv.y, e.x, e.y, 0xfff0b0);
      later(e.t === 'arrow' ? 0.15 : 0.07, () => { flash(tv); if (tv) squash(tv, 0.3, 0.25); hpBar(tv); pop(e.x, e.y, e.dmg + (e.crit ? '!' : ''), e.crit ? 'c' : ''); burst(e.x, 0.6, e.y, e.crit ? 0xffd23f : 0xffffff, e.crit ? 14 : 7, 2.2, 1.5); e.crit ? (SFX.crit(), shake(0.25)) : (SFX.hit(), shake(0.08)); });
      break;
    case 'zap': { const b = new THREE.Mesh(G.cyl, MB(0xfff27a, { transparent: true, blending: THREE.AdditiveBlending })); b.scale.set(0.12, 8, 0.12); b.position.set(e.x, 4, e.y); world.add(b); tw(0.3, (k) => (b.material.opacity = 1 - k), () => world.remove(b)); flash(tv, 0xfff27a); hpBar(tv); pop(e.x, e.y, e.dmg, 'c'); burst(e.x, 0.4, e.y, 0xfff27a, 12, 3, 2); break; }
    case 'thorn': flash(tv, 0x6fe08a); hpBar(tv); pop(e.x, e.y, e.dmg, 'x'); break;
    case 'die': killView(e.id, MCOL[e.k]); if (e.k === 'boss') { shake(0.6); ring(e.x, e.y, 0xff9a3c, 4, 0.8); SFX.win(); } break;
    case 'gold': pop(e.x, e.y, '+' + e.v, 'g', 1); flyCoin(e.x, e.y); SFX.coin(); break;
    case 'take': { const v = views.get(e.id); if (v && !v.chest) { views.delete(e.id); tw(0.3, (k) => { v.g.position.y = k * 1.2; v.g.scale.setScalar(1 - k); }, () => world.remove(v.g)); burst(e.x, 0.5, e.y, 0xfff0b0, 8, 1.5, 2); } break; }
    case 'chest': { const v = views.get(e.id); views.delete(e.id); if (v) { tw(0.35, (k) => (v.lid.rotation.x = -1.9 * k), null, eback); later(1.2, () => tw(0.3, (k) => v.g.scale.setScalar(1 - k), () => world.remove(v.g))); } burst(e.x, 0.6, e.y, 0xffd23f, 22, 2, 3.5); SFX.chest(); break; }
    case 'door': { const d = doors.get(L.idx(e.x, e.y)); if (d) tw(0.35, (k) => (d.piv.rotation.y = -1.5 * k), null, eback); lunge(hv, e.x, e.y); SFX.door(); break; }
    case 'bonk': lunge(hv, hv.x + L.DX[e.d] * 0.3, hv.y + L.DY[e.d] * 0.3); SFX.bonk(); break;
    case 'heal': pop(p.x, p.y, '+' + e.v, 'h'); burst(hv.x, 0.6, hv.y, 0x7dffa8, 10, 1.2, 2.5); break;
    case 'drink': SFX.potion(); squash(hv, 0.2); break;
    case 'skill':
      squash(hv, 0.3);
      if (e.k === 'bash') { ring(hv.x, hv.y, 0xcfe0ff, 1.6); shake(0.3); SFX.bash(); }
      else if (e.k === 'fire') { ring(hv.x, hv.y, 0xff7a3c, 2.8, 0.5); ring(hv.x, hv.y, 0xffd23f, 2, 0.4); burst(hv.x, 0.4, hv.y, 0xff7a3c, 40, 5, 1.5); shake(0.3); SFX.fire(); }
      else { SFX.shoot(); later(0.06, SFX.shoot); }
      break;
    case 'scroll': log(e.m + '!'); if (e.v === 'bolt') SFX.zap(); else { SFX.perk(); if (e.v === 'map') ring(hv.x, hv.y, 0x9be7ff, 6, 0.8); } refreshVis(); break;
    case 'blink': burst(e.fx, 0.5, e.fy, 0xc59bff, 20, 2, 2); hv.x = e.x; hv.y = e.y; hv.g.position.set(e.x, 0, e.y); squash(hv, 0.4); burst(e.x, 0.5, e.y, 0xc59bff, 20, 2, 2); break;
    case 'equip': log(`Equipped ${e.n} (${e.m})`); toast('✨ ' + e.n + ' · ' + e.m); SFX.perk(); break;
    case 'msg': log(e.m); break;
    case 'levelup': pop(p.x, p.y, 'LEVEL UP!', 'c lv', 1.8); ring(hv.x, hv.y, 0xffd23f, 2, 0.6); burst(hv.x, 0.6, hv.y, 0xffd23f, 26, 2.5, 4); SFX.lvl(); break;
    case 'mmove': { const v = views.get(e.id); if (v) hop(v, e.fx, e.fy, e.x, e.y, 0.16); break; }
    case 'hit': case 'shot': case 'smash': {
      const v = views.get(e.a);
      const land = () => { if (e.miss) { pop(p.x, p.y, 'miss', 'x'); return; } flash(hv, 0xff3030); squash(hv, 0.2, 0.2); pop(p.x, p.y, '-' + e.dmg, 'p'); shake(e.t === 'smash' ? 0.5 : 0.16); SFX.hurt(); hurtFx(); };
      if (e.t === 'shot') { if (v) { lunge(v, v.x + Math.sign(p.x - v.x) * 0.3, v.y + Math.sign(p.y - v.y) * 0.3); proj(v.x, v.y, p.x, p.y, v.m?.k === 'shaman' ? 0x6fffd2 : 0xff8060); } SFX.shoot(); later(0.15, land); }
      else { if (v && e.t === 'hit') lunge(v, p.x, p.y); later(0.07, land); }
      break;
    }
    case 'alert': { const v = views.get(e.id); if (v) { pop(v.x, v.y, '!', 'c', 1.7); squash(v, 0.35); } SFX.alert(); break; }
    case 'summon': { const v = views.get(e.id); if (v) squash(v, 0.3); burst(e.x, 0.4, e.y, 0x8fe9ff, 14, 1.5, 2); break; }
    case 'tele': {
      danger.clear();
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const t = new THREE.Mesh(G.plane, MB(0xff3b5c, { transparent: true, opacity: 0.5, depthWrite: false })); t.rotation.x = -Math.PI / 2; t.position.set(e.x + dx, 0.03, e.y + dy); t.scale.setScalar(0.9); danger.add(t); }
      const v = views.get(e.id); if (v) squash(v, -0.25, 0.6); log('The Warden raises its fists — step away!'); SFX.alert(); break;
    }
    case 'slam': danger.children.forEach((t) => t.material.dispose()); danger.clear(); ring(e.x, e.y, 0xff3b5c, 2, 0.5); burst(e.x, 0.2, e.y, 0x9a8fb0, 30, 4, 2); shake(0.5); SFX.slam(); break;
    case 'unlock': refreshVis(); later(0.3, () => { ring(S.stairs.x, S.stairs.y, 0x7cd8ff, 2.5, 0.8); }); break;
    case 'death':
      SFX.death(); shake(0.4);
      tw(0.7, (k) => { hv.g.rotation.z = k * 1.4; hv.g.position.y = -k * 0.15; lantern.intensity = LI * (1 - k * 0.7); }, null);
      break;
  }
}
function hurtFx() { const v = $('#vig'); v.style.background = 'radial-gradient(ellipse at 50% 50%,transparent 35%,rgba(160,10,40,.55) 100%)'; setTimeout(() => (v.style.background = ''), 180); }
function floorTrans(f) {
  $('#fade').classList.add('on'); SFX.stairs(); busy = clk + 1;
  setTimeout(() => {
    buildFloor(); hud();
    $('#fade').classList.remove('on');
    toast(S.boss ? `⚠ Floor ${f} — the Hollow Warden awaits` : `Floor ${f}`);
    squash(hero, 0.4); burst(S.p.x, 0.3, S.p.y, LANS[sv.lan][1], 20, 2, 2);
    if (S.ranked) saveRanked();
  }, 380);
}

// ---------- HUD & UI ----------
let state = 'loading', mode = 'adv', busy = 0, queue = [], walk = [], auto = false, autoMs = 140, autoT = 0, tutN = 0;
const logEl = $('#log'); let logT;
function log(m) { logEl.textContent = m; logEl.classList.add('on'); clearTimeout(logT); logT = setTimeout(() => logEl.classList.remove('on'), 2600); }
let toastT; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }
let lastScr = '';
function hud() {
  if (!S) return;
  const s = L.st(S), p = S.p;
  $('#hpB').style.width = Math.max(0, (p.hp / s.mhp) * 100) + '%'; $('#hpT').textContent = p.hp + '/' + s.mhp; $('.pill.hp').classList.toggle('low', p.hp / s.mhp < 0.3);
  $('#flT').textContent = S.floor; $('#gdT').textContent = fmt(S.gold); $('#klT').textContent = S.kills; $('#lvT').textContent = p.lv;
  $('#xpB').style.width = (p.xp / L.need(p.lv)) * 100 + '%'; $('#scT').textContent = fmt(L.score(S));
  const c = L.CLASSES[S.cls]; $('#skN').textContent = c.skill;
  const max = Math.max(2, c.cd - (p.perks.focus || 0)) + 1, sk = $('#bSkill'); $('#skC').style.height = (p.cd / max) * 100 + '%'; sk.classList.toggle('ready', !p.cd);
  let cb = sk.querySelector('b'); if (p.cd) { if (!cb) { cb = document.createElement('b'); sk.appendChild(cb); } cb.textContent = p.cd; } else cb?.remove();
  sk.setAttribute('aria-label', c.skill + (p.cd ? ', ready in ' + p.cd + ' turns' : ', ready'));
  $('#potN').textContent = p.pots; $('#bPot').disabled = !p.pots;
  const key = p.scrolls.join();
  if (key !== lastScr) { lastScr = key; $('#scrolls').innerHTML = p.scrolls.map((k, i) => `<button class="act scr" data-i="${i}" aria-label="${L.SCROLLS[k]}"><span class="ic">${SCR_IC[k]}</span><small>${k === 'bolt' ? 'Sparks' : k === 'blink' ? 'Blink' : 'Seeing'}</small></button>`).join(''); }
  const md = $('#mode'); md.textContent = S.ranked ? '☀ RANKED DAILY' : S.daily ? '☀ PRACTICE' : '⚔ ADVENTURE'; md.className = 'tag' + (S.ranked ? ' r' : '');/*<v2>*/ v2Hud(s, p);/*</v2>*/
}
const modal = $('#modal'), panel = modal.querySelector('.panel');
function openModal(html, label) { panel.innerHTML = html; panel.setAttribute('aria-label', label || 'Dialog'); modal.hidden = false; setTimeout(() => (panel.querySelector('.perk') || panel.querySelector('.go') || panel.querySelector('button'))?.focus({ preventScroll: true }), 50); }
function closeModal() { modal.hidden = true; panel.innerHTML = ''; }
const on = (sel, fn) => { const e = panel.querySelector(sel); if (e) e.onclick = (ev) => { audio(); SFX.click(); fn(ev); }; };

function showPerk() {
  state = 'perk'; walk = [];
  const ps = S.perk.map((id) => L.PERKS.find((k) => k.id === id));
  openModal(`<h2>Level ${S.p.lv - S.perkQ + 1}!</h2><p>Choose a blessing for this run</p><div class="perks">${ps.map((k, i) => `<button class="perk" data-i="${i}"><span class="pi">${k.ic}</span><span><b>${k.n}</b><span>${k.d}</span>${S.p.perks[k.id] ? `<i> · owned ×${S.p.perks[k.id]}</i>` : ''}</span></button>`).join('')}</div>${!S.ranked && !S.rr ? '<button class="pbtn ad" id="mRe">▶ Watch ad: reroll perk choices</button>' : ''}`, 'Choose a perk');
  panel.querySelectorAll('.perk').forEach((b) => (b.onclick = () => pickPerk(+b.dataset.i)));
  on('#mRe', async () => { const ok = await Ads.reward('reroll-perks'); if (ok && S.perk) { L.act(S, 'r'); showPerk(); } });
}
function pickPerk(i) {
  if (state !== 'perk' || !S.perk) return;
  const ev = L.act(S, 'c' + i); closeModal(); state = 'playing'; SFX.perk();
  const id = ev.find((e) => e.t === 'perk')?.id, k = L.PERKS.find((q) => q.id === id);
  if (k) { toast(k.ic + ' ' + k.n); burst(hero.x, 0.6, hero.y, 0xffd23f, 16, 2, 3); }
  play(ev.filter((e) => e.t !== 'perk')); hud();
  if (S.ranked) saveRanked();
  if (S.perk) setTimeout(showPerk, 250);
}

// ---------- flow ----------
const today = () => LB.dailySeed();
function rankedState() { const d = sv.daily; return d.seed !== today() ? 'open' : d.done ? 'done' : 'live'; }
function saveRanked() { if (!S?.ranked) return; sv.daily.log = S.log; persist(); }
function startRun(m, seed, cls) {
  audio(); closeModal(); $('#hint').hidden = $('#tip').hidden = true;
  mode = m; cls = cls || sv.sel; const ds = today();
  if (m === 'ranked') {
    const rs = rankedState();
    if (rs === 'done') return startRun('practice');
    if (rs === 'live') { S = L.replay(ds, sv.daily.cls, { daily: true, ranked: true }, sv.daily.log || ''); }
    else {
      /*<jam>const d = day(); sv.streak.n = sv.streak.last === d - 1 ? sv.streak.n + 1 : sv.streak.last === d ? sv.streak.n : 1; sv.streak.last = d;</jam>*/
      sv.daily = { seed: ds, cls, log: '', done: 0, score: 0 }; persist();
      S = L.newRun(ds, cls, { daily: true, ranked: true });
    }
  } else if (m === 'practice') S = L.newRun(ds, cls, { daily: true });
  else S = L.newRun(seed ?? L.hash(Date.now(), performance.now()), cls, { meta: clsLv(cls) });
  S.xpGiven = 0;/*<v2>*/ potNudged = false;/*</v2>*/
  queue = []; walk = []; busy = 0; lastScr = '-';
  $('#title').hidden = true; $('#hud').hidden = false; state = 'playing';
  buildFloor(); hud(); Ads.gameplayStart();
  toast(S.ranked ? '☀ Ranked descent — make it count!' : S.daily ? '☀ Practice on today\'s dungeon' : '⚔ Adventure — Floor 1');
  if (!sv.tut) showTut();
  if (S.perk) showPerk();
}
function run(a) {
  if (!S || state !== 'playing' || S.over) return [];
  const hp0 = S.p.hp, nv = S.mons.filter((m) => S.vis[L.idx(m.x, m.y)]).length;
  const l0 = S.log.length, ev = L.act(S, a); if (!ev.length && S.log.length === l0) return ev;
  const fl = ev.some((e) => e.t === 'floor'), en = ev.some((e) => ENEMY.has(e.t));
  busy = clk + (fl ? 0.9 : en ? 0.27 : 0.15);
  play(ev);
  if (S.ranked) saveRanked();
  if (walk.length && (S.p.hp < hp0 || ev.some((e) => e.t === 'alert' || e.t === 'atk') || S.mons.filter((m) => S.vis[L.idx(m.x, m.y)]).length > nv || fl)) walk = [];
  if (S.over) { state = 'lost'; walk = []; queue = []; later(1.1, endRun); }
  else if (S.perk) later(0.45, () => { if (S.perk && state === 'playing') showPerk(); });
  return ev;
}
function act(a) { if (state !== 'playing') return; audio(); if (clk < busy) { if (queue.length < 1) queue.push(a); return; } run(a); }

async function endRun() {
  Ads.gameplayStop();
  const sc = L.score(S), f = S.floor, ranked = S.ranked, daily = S.daily, cls = S.cls, ds = today();
  let newBest = false, boardId = null;
  if (ranked) { sv.daily.done = 1; sv.daily.score = sc; sv.daily.log = S.log; boardId = 'daily-' + ds; newBest = true; }
  else if (daily) { const k = String(ds); newBest = sc > (sv.prac[k] || 0); sv.prac = { [k]: Math.max(sc, sv.prac[k] || 0) }; }
  else { newBest = sc > sv.best; sv.best = Math.max(sv.best, sc); sv.deep = Math.max(sv.deep, f); boardId = 'best'; }
  if (!daily || ranked) { if (sv.wk.id !== week()) sv.wk = { id: week(), best: 0 }; sv.wk.best = Math.max(sv.wk.best, sc); }
  const lv0 = clsLv(cls), gain = Math.max(0, Math.round(sc / (daily && !ranked ? 20 : 10)) - S.xpGiven); S.xpGiven += gain;
  sv.xp[cls] = (sv.xp[cls] || 0) + gain; const lv1 = clsLv(cls); persist();
  state = 'lost';
  const nameless = !LB.name();
  const t = TIERS[tier(wkBest())];
  openModal(`<h2>${S.over === 'quit' ? 'Run ended' : 'Your lantern fades…'}</h2><p>${ranked ? 'Ranked daily descent' : daily ? 'Practice descent' : 'Adventure'} · ${L.CLASSES[cls].n} · Floor ${f}</p>
    <div class="score">${fmt(sc)}</div>${newBest ? `<span class="nb">${ranked ? 'Ranked score locked in!' : 'New best!'}</span>` : ''}
    <div class="stats"><div class="stat"><b>${f}</b><small>Floor</small></div><div class="stat"><b>${S.kills}</b><small>Kills</small></div><div class="stat"><b>${fmt(S.gold)}</b><small>Gold</small></div><div class="stat"><b>${S.p.lv}</b><small>Level</small></div></div>
    <p id="rk">${boardId ? 'Submitting score…' : 'Practice runs are unranked — your ranked attempt is on the title screen.'}</p>
    <p>${L.CLASSES[cls].n} XP +${gain}${lv1 > lv0 ? ` · <b style="color:#ffd28a">Class level ${lv1}!</b>` : ''}${t ? ` · Season: <b>${t[0]}</b>` : ''}</p>
    ${nameless && boardId ? '<div class="nickw"><div class="nick"><input id="nkI" maxlength="16" placeholder="Your nickname" aria-label="Nickname"><button id="nkB">Save</button></div>' + LB.privacyNote() + '</div>' : ''}
    ${!ranked && !S.revived && S.over === 'dead' ? '<button class="pbtn ad" id="mRev">▶ Watch ad: revive once</button>' : ''}
    <button class="pbtn go" id="mAgain">${ranked ? 'Practice today\'s dungeon' : 'Play again'}</button>
    <div class="prow"><button class="pbtn" id="mLB">🏆 Leaderboard</button><button class="pbtn" id="mShare" data-share>Share</button></div>
    <button class="pbtn ghost" id="mHome">Home</button>`, 'Run summary');
  if (newBest || lv1 > lv0) SFX.win();
  if (!RM) for (let i = 0; i < 4; i++) setTimeout(() => burst(hero.x + (rnd() - 0.5) * 3, 1.5, hero.y + (rnd() - 0.5) * 2, [0xffd23f, 0xff7aa2, 0x7cd8ff, 0x7dffa8][i], 20, 3, 4), i * 150);
  const submit = async () => {
    if (!boardId) return;
    const r = await LB.submit(SLUG, boardId, sc); if (!ranked) LB.submit(SLUG, 'deepest', f);
    const el = $('#rk'); if (!el) return;
    el.textContent = r.rank ? `🏆 Rank #${r.rank} on the ${ranked ? 'daily' : 'all-time'} board!` : LB.name() ? `Best: ${fmt(r.best)}` : 'Set a nickname to join the global board.';
  };
  submit();
  on('#nkB', () => { const n = LB.setName($('#nkI').value); if (n.length >= 2) { panel.querySelector('.nickw').remove(); toast('Hi, ' + n + '!'); submit(); } });
  on('#mRev', async () => { const ok = await Ads.reward('revive'); if (ok && L.revive(S)) { closeModal(); state = 'playing'; hero.g.rotation.z = 0; hero.g.position.y = 0; lantern.intensity = LI; squash(hero, 0.4); burst(hero.x, 0.5, hero.y, 0xffd23f, 30, 3, 4); ring(hero.x, hero.y, 0xffd23f, 2.5); hud(); toast('🕯 Your lantern flares back to life!'); Ads.gameplayStart(); } });
  on('#mAgain', async () => { closeModal(); await Ads.interstitial('run-end'); startRun(ranked ? 'practice' : mode === 'ranked' ? 'practice' : mode); });
  on('#mLB', () => openLB());
  on('#mShare', () => share(sc, f, ranked));
  on('#mHome', async () => { closeModal(); await Ads.interstitial('run-end'); toTitle(); });/*<v2>*/
  v2Summary(cls, gain, lv0, lv1, ranked, sc, f, ds);/*</v2>*/
}
function openLB() { const ds = today(); LB.openPanel(SLUG, [{ id: 'daily-' + ds, label: 'Daily run' }, { id: 'best', label: 'Best score' }, { id: 'deepest', label: 'Deepest', format: (v) => 'Floor ' + v }], { onName: () => toast('Nickname saved') }); }
async function share(sc, f, ranked/*<v2>*/, line/*</v2>*/) {
  if (window.CZ_PORTAL) return; // portal builds: no off-site links
  const text = /*<v2>*/line || /*</v2>*/`🏮 Lanternfall Daily — I reached floor ${f} with ${fmt(sc)} points${ranked ? ' on today\'s ranked descent' : ''}! Can you go deeper?`;
  try { if (navigator.share) { await navigator.share({ title: 'Lanternfall Daily', text, url: URL_ }); return; } } catch (e) { return; }
  try { await navigator.clipboard.writeText(text + ' ' + URL_); toast('Copied to clipboard!'); } catch (e) { toast('Share: ' + URL_); }
}
function showTut() {
  tutN = 0; const tip = $('#tip'); tip.hidden = false;
  tip.textContent = matchMedia('(pointer:coarse)').matches ? 'Tap a tile next to your hero (or swipe) to move. Bump into monsters to attack!' : 'Click a tile, or use WASD / arrow keys to move. Bump into monsters to attack!';
  $('#hint').hidden = false;
}
function tut() { if (sv.tut) return; if (++tutN >= 4) { sv.tut = 1; persist(); $('#hint').hidden = $('#tip').hidden = true; } }
function pause() {
  if (state !== 'playing') return; state = 'paused';
  openModal(`<h2>Paused</h2>${settingsHtml()}<button class="pbtn go" id="mRes">Resume</button><button class="pbtn" id="mHow">How to play</button><button class="pbtn ghost" id="mQuit">${S.ranked ? 'End ranked run (score counts)' : 'End run'}</button>`, 'Paused');
  bindSettings(); on('#mRes', resume); on('#mHow', () => howTo(pause0)); on('#mQuit', () => { closeModal(); S.over = 'quit'; state = 'lost'; endRun(); });
}
const pause0 = () => { state = 'playing'; pause(); };
function resume() { closeModal(); state = 'playing'; }
function settingsHtml() { return `<div class="tog">Sound effects <button id="tS" aria-pressed="${!!sv.sfx}">${sv.sfx ? 'On' : 'Off'}</button></div><div class="tog">Music <button id="tM" aria-pressed="${!!sv.mus}">${sv.mus ? 'On' : 'Off'}</button></div>`; }
function bindSettings() {
  on('#tS', (e) => { sv.sfx = sv.sfx ? 0 : 1; persist(); e.target.setAttribute('aria-pressed', !!sv.sfx); e.target.textContent = sv.sfx ? 'On' : 'Off'; });
  on('#tM', (e) => { sv.mus = sv.mus ? 0 : 1; persist(); music(!!sv.mus); e.target.setAttribute('aria-pressed', !!sv.mus); e.target.textContent = sv.mus ? 'On' : 'Off'; });
}
function howTo(back) {
  openModal(`<h2>How to play</h2><ol class="how"><li><b>Move</b> one tile per turn: tap/click a tile, swipe, or use WASD / arrows. Tap a far tile to auto-walk.</li><li><b>Bump</b> monsters to attack. Enemies act after you — think one step ahead.</li><li>Use your <b>class skill</b> (Q), <b>potions</b> (E) and <b>scrolls</b> (1–3). Space waits a turn.</li><li>Level up to pick <b>1 of 3 perks</b>. Gear auto-equips when it's better.</li><li>Find the glowing <b>stairs</b>. Every 5th floor the <b>Hollow Warden</b> guards them — dodge its red slam zone!</li><li><b>Daily:</b> everyone gets the same dungeon. One <b>ranked</b> attempt per day, unlimited practice. Score = floors × 1000 + kills × 50 + gold.</li></ol><button class="pbtn go" id="mOk">Got it</button>`, 'How to play');
  on('#mOk', () => (back ? back() : closeModal()));
}
function settings() {
  openModal(`<h2>Settings</h2>${settingsHtml()}<button class="pbtn ghost" id="mReset">Reset progress</button><button class="pbtn go" id="mOk">Done</button>`, 'Settings');
  bindSettings(); on('#mOk', closeModal);
  on('#mReset', () => { openModal('<h2>Reset progress?</h2><p>Class levels, lanterns, streak and bests on this device will be erased.</p><button class="pbtn" id="mY" style="background:#c0394f">Yes, reset</button><button class="pbtn ghost" id="mN">Cancel</button>', 'Confirm reset'); on('#mN', settings); on('#mY', () => { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }/*<v2>*/ DL.reset();/*</v2>*/ location.reload(); }); });
}

// ---------- title ----------
function toTitle() {
  state = 'title'; closeModal(); $('#hud').hidden = true; $('#hint').hidden = $('#tip').hidden = true; $('#title').hidden = false;
  S = L.newRun(today(), sv.sel, { daily: true }); buildFloor(); renderTitle();
}
function renderTitle() {
  const ds = today(), rs = rankedState();
  $('#dTitle').textContent = `Today's Descent · #${String(ds).slice(4)}`;
  $('#streak').textContent = `🔥 ${streakN()}-day streak`;
  const ti = tier(wkBest()), b = $('#badge'); b.textContent = ti < 0 ? 'Season: unranked' : `${TIERS[ti][0]} · ${fmt(wkBest())}`; b.className = 'chip badge t' + Math.max(0, ti);
  $('#dStat').textContent = rs === 'done' ? `✓ Ranked run done: ${fmt(sv.daily.score)} pts — practice is unlimited` : rs === 'live' ? 'A ranked run is in progress — resume it!' : 'One ranked attempt today · unlimited practice';
  const rb = $('#bRanked'); rb.disabled = rs === 'done'; rb.classList.toggle('pulse', rs !== 'done');
  rb.textContent = rs === 'done' ? `✓ Ranked done · ${fmt(sv.daily.score)}` : rs === 'live' ? '☀ Resume Ranked Run' : '☀ Ranked Daily · 1 attempt';
  $('.classes').innerHTML = Object.entries(L.CLASSES).map(([k, c]) => `<button class="cls" role="radio" aria-checked="${sv.sel === k}" data-c="${k}" style="--c:#${CLS[k][0].toString(16)}"><span class="av">${CLS[k][1]}</span><b>${c.n}</b><small>Lv ${clsLv(k)}</small></button>`).join('');
  let cd = $('.cdesc'); if (!cd) { cd = document.createElement('p'); cd.className = 'cdesc'; $('.classes').after(cd); } cd.textContent = L.CLASSES[sv.sel].d;
  $('.lans').innerHTML = 'Lantern ' + LANS.map(([n, c, req], i) => `<button class="lan" role="radio" aria-checked="${sv.lan === i}" aria-label="${n} lantern${totLv() < req ? ', unlocks at total class level ' + req : ''}" title="${n}${totLv() < req ? ' — total class Lv ' + req : ''}" data-i="${i}" style="--c:#${c.toString(16)}" ${totLv() < req ? 'disabled' : ''}></button>`).join('');
  document.querySelectorAll('.cls').forEach((e) => (e.onclick = () => { audio(); SFX.click(); sv.sel = e.dataset.c; persist(); S.cls = sv.sel; const v = mkHero(sv.sel); world.remove(hero.g); v.x = hero.x; v.y = hero.y; v.g.position.copy(hero.g.position); hero = v; world.add(v.g); views.set('p', v); squash(v, 0.4); renderTitle(); }));
  document.querySelectorAll('.lan').forEach((e) => (e.onclick = () => { audio(); SFX.click(); sv.lan = +e.dataset.i; persist(); toTitle(); }));
  tickCd();/*<v2>*/ v2Title();/*</v2>*/
}
function tickCd() {
  const n = new Date(), ms = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + 1) - n.getTime(), h = (ms / 36e5) | 0, m = ((ms / 6e4) | 0) % 60, s = ((ms / 1e3) | 0) % 60;
  $('#cd').textContent = `New dungeon in ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
setInterval(() => { if (state === 'title') { tickCd();/*<v2>*/ v2Cd();/*</v2>*/ if (S && S.seed !== today()) toTitle(); } }, 1000);
$('#bRanked').onclick = () => { SFX.click(); startRun('ranked'); };/*<v2>*/
$('#bRanked').onclick = () => { SFX.click(); if (rankedState() === 'open' && !sv.daily.seed && !sv.rkOk) return rankedAsk(); startRun('ranked'); };
$('#bLearn').onclick = () => { startRun('practice'); SFX.click(); };/*</v2>*/
$('#bPractice').onclick = () => { startRun('practice'); SFX.click(); };
$('#bAdv').onclick = () => { startRun('adv'); SFX.click(); };
$('#bLB').onclick = () => { audio(); SFX.click(); openLB(); };
$('#bHow').onclick = () => { audio(); SFX.click(); howTo(); };
$('#bSet').onclick = () => { audio(); SFX.click(); settings(); };
$('#bPause').onclick = () => { SFX.click(); pause(); };
$('#bSkill').onclick = () => act('k'); $('#bPot').onclick = () => act('p'); $('#bWait').onclick = () => act('w');
$('#scrolls').onclick = (e) => { const b = e.target.closest('button'); if (b) act('s' + b.dataset.i); };

// ---------- input ----------
const KEYS = { ArrowUp: 'm0', KeyW: 'm0', ArrowRight: 'm1', KeyD: 'm1', ArrowDown: 'm2', KeyS: 'm2', ArrowLeft: 'm3', KeyA: 'm3', Space: 'w', Period: 'w', KeyQ: 'k', KeyE: 'p', Digit1: 's0', Digit2: 's1', Digit3: 's2' };
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (state === 'perk' && /^Digit[123]$/.test(e.code)) { pickPerk(+e.code[5] - 1); return; }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (state === 'playing') pause(); else if (state === 'paused') resume(); return; }
  const a = KEYS[e.code]; if (a && state === 'playing') { e.preventDefault(); walk = []; act(a); }
});
let pd = null; const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ndc = new THREE.Vector2();
cv.addEventListener('pointerdown', (e) => { pd = { x: e.clientX, y: e.clientY }; audio(); });
cv.addEventListener('pointerup', (e) => {
  if (!pd || state !== 'playing') return; const dx = e.clientX - pd.x, dy = e.clientY - pd.y; pd = null;
  if (Math.hypot(dx, dy) > 30) { walk = []; act(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'm1' : 'm3') : (dy > 0 ? 'm2' : 'm0')); return; }
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam);
  if (!ray.ray.intersectPlane(plane, tV)) return;
  const tx = Math.round(tV.x), ty = Math.round(tV.z), p = S.p, md = Math.abs(tx - p.x) + Math.abs(ty - p.y);
  if (md === 0) { walk = []; act('w'); return; }
  if (md === 1) { walk = []; act('m' + (ty < p.y ? 0 : tx > p.x ? 1 : ty > p.y ? 2 : 3)); return; }
  walk = path(tx, ty);
});
// desktop: highlight the tile under the mouse (red = attack, gold = one step, blue = auto-walk)
cv.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || !cursor) return;
  if (state !== 'playing') { cursor.visible = false; return; }
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam);
  if (!ray.ray.intersectPlane(plane, tV)) return;
  const tx = Math.round(tV.x), ty = Math.round(tV.z), i = L.idx(tx, ty);
  if (!L.inb(tx, ty) || !S.seen[i] || S.map[i] === L.WALL || (tx === S.p.x && ty === S.p.y)) { cursor.visible = false; cv.style.cursor = ''; return; }
  const md = Math.abs(tx - S.p.x) + Math.abs(ty - S.p.y), mon = L.monAt(S, tx, ty) && S.vis[i];
  cursor.visible = true; cursor.position.set(tx, 0.025, ty); cursor.material.color.setHex(mon ? 0xff5f6d : md === 1 ? 0xffd27a : 0x9fd0ff); cv.style.cursor = 'pointer';
});
cv.addEventListener('pointerleave', () => { if (cursor) cursor.visible = false; });
function path(tx, ty) {
  if (!L.inb(tx, ty) || !S.seen[L.idx(tx, ty)]) return [];
  const W = L.W, from = new Int16Array(W * W).fill(-1), st = L.idx(S.p.x, S.p.y), q = [st], goal = L.idx(tx, ty); from[st] = st;
  for (let h = 0; h < q.length; h++) {
    const i = q[h]; if (i === goal) break; const x = i % W, y = (i / W) | 0;
    for (let k = 0; k < 4; k++) { const nx = x + L.DX[k], ny = y + L.DY[k], j = L.idx(nx, ny); if (!L.inb(nx, ny) || from[j] >= 0 || !S.seen[j] || S.map[j] === L.WALL) continue; if (j !== goal && L.monAt(S, nx, ny)) continue; from[j] = i; q.push(j); }
  }
  if (from[goal] < 0) return []; const out = []; let i = goal;
  while (i !== st) { const pi = from[i], d = i - pi; out.unshift(d === -W ? 'm0' : d === 1 ? 'm1' : d === W ? 'm2' : 'm3'); i = pi; }
  return out.slice(0, 30);
}
addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- loop ----------
let last = performance.now(), adPaused = false, raf = 0, tScale = 1;
function resize() {
  if (!ren) return; const w = innerWidth, h = innerHeight, port = w / h < 0.8;
  ren.setSize(w, h, false); cam.aspect = w / h; cam.fov = port ? 50 : 40; cam.userData.D = port ? 14 : 11.5; cam.userData.port = port;
  // title screen: shift the projection so the hero is showcased beside (desktop) or above (portrait) the menu
  if (state === 'title' || state === 'loading') { if (w / h <= 1.1) cam.setViewOffset(w, h, 0, h * 0.31, w, h); else if (w / h > 1.1) cam.setViewOffset(w, h, -w * 0.2, h * 0.04, w, h); else cam.clearViewOffset(); }
  else cam.clearViewOffset();
  cam.updateProjectionMatrix();
  const td = state === 'title' || state === 'loading';
  scene.fog.near = td ? 4 : cam.userData.D - 2; scene.fog.far = td ? 17 : cam.userData.D + 11;
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));
const camT = new THREE.Vector3(); let orbit = 0;
function frame(now) {
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000) * tScale; last = now; if (adPaused) return; clk += dt;
  for (let i = tws.length - 1; i >= 0; i--) { const t = tws[i]; t.t += dt; const k = Math.min(1, t.t / t.d); t.fn(t.ease(k), k); if (k >= 1) { tws.splice(i, 1); t.done && t.done(); } }
  if (state === 'playing' && clk >= busy) {
    if (queue.length) run(queue.shift());
    else if (walk.length) run(walk.shift());
    else if (auto && clk > autoT && !S.perk) { autoT = clk + autoMs / 1000; run(L.bot(S)); }
  }
  if (auto && state === 'perk' && clk > autoT) { autoT = clk + 0.3; pickPerk(+L.bot(S)[1]); }
  if (hero && S) {
    const hp = hero.g.position, D = cam.userData.D || 13;
    const tit = state === 'title' || state === 'loading';
    if (tit !== cam.userData.tit) { cam.userData.tit = tit; resize(); }
    if (tit) {
      // showcase: close, low camera in front of the hero, gently swaying
      orbit = Math.sin(clk * 0.25) * 0.38; const Dt = innerWidth / innerHeight <= 1.1 ? 6.6 : 5;
      camT.set(hp.x, 0.72, hp.z); cam.position.set(hp.x + Math.sin(orbit) * Dt, 2.1, hp.z + Math.cos(orbit) * Dt);
      hero.g.rotation.y += (orbit * 0.7 - hero.g.rotation.y) * Math.min(1, dt * 3);
    } else {
      camT.lerp(tV.set(hp.x, 0, hp.z + 0.6), 1 - Math.exp(-dt * 7));
      cam.position.set(camT.x, D * 0.79, camT.z + D * 0.61);
    }
    if (shakeA > 0.001) { cam.position.x += (rnd() - 0.5) * shakeA; cam.position.y += (rnd() - 0.5) * shakeA; shakeA *= Math.exp(-dt * 10); }
    cam.lookAt(camT);
    const fl = 1 + Math.sin(clk * 9) * 0.04 + Math.sin(clk * 23.7) * 0.03;
    if (state !== 'lost') lantern.intensity = LI * fl;
    lantern.position.set(hp.x + 0.15, 3.3, hp.z + 1.1);
    cutaway(dt);
    torchL.forEach((l, k) => { if (l.userData.on) l.intensity = 4.2 * (1 + Math.sin(clk * 11 + k * 2) * 0.12 + Math.sin(clk * 27 + k) * 0.08); });
    if (flameIM) { torches.forEach((t, j) => { if (!t.f.on) return; const q = 1 + Math.sin(clk * 13 + t.ph) * 0.13 + Math.sin(clk * 31 + t.ph * 3) * 0.07; setM(flameIM, j, t.f.x, t.f.y, t.f.z, 1, clk * 2 + t.ph, q * 1.1); t.h.material.opacity = 0.45 + q * 0.15; }); flameIM.instanceMatrix.needsUpdate = true; }
    if (cursor?.visible) cursor.material.opacity = 0.55 + Math.sin(clk * 6) * 0.25; moon.position.set(hp.x - 5, 12, hp.z + 4); moon.target.position.set(hp.x, 0, hp.z);
    hero.rig.position.y = Math.abs(Math.sin(clk * 3)) * 0.03; if (hero.lan) hero.lan.rotation.z = Math.sin(clk * 2.4) * 0.25; if (hero.lampH) hero.lampH.material.opacity = 0.65 * fl;
    views.forEach((v) => {
      if (v.hero) return; const t = clk + v.ph;
      if (v.m) { v.g.visible = !!S.vis[L.idx(v.x, v.y)]; if (v.float) v.rig.position.y = 0.15 + Math.sin(t * 3) * 0.1; else if (v.m.k === 'slime') v.rig.scale.y = 1 + Math.sin(t * 4) * 0.06; else v.rig.position.y = Math.abs(Math.sin(t * 2)) * 0.04; if (v.orb) v.orb.position.y = 0.9 + Math.sin(t * 3) * 0.08; }
      else if (v.item) { v.g.visible = !!S.seen[L.idx(v.x, v.y)]; if (v.spin) { v.rig.rotation.y = t * 1.5; v.rig.position.y = 0.3 + Math.sin(t * 2.5) * 0.08; } }
    });
    if (stairs) {
      stairs.ring.rotation.z = clk; stairs.ring.position.y = 0.05 + Math.sin(clk * 2) * 0.05; stairs.seal.rotation.y = clk * 2; stairs.seal.position.y = 0.7 + Math.sin(clk * 2) * 0.1;
      stairs.swirl.rotation.y = -clk * 1.6; stairs.h.scale.setScalar(2.8 + Math.sin(clk * 3) * 0.3); stairs.tips.forEach((t, k) => (t.position.y = 0.38 + Math.sin(clk * 2.5 + k) * 0.05));
      stairL.intensity = stairL.userData.on ? 9 + Math.sin(clk * 3) * 2.5 : 0;
      if (stairs.g.visible && S.vis[L.idx(S.stairs.x, S.stairs.y)] && rnd() < dt * 6) burst(S.stairs.x + (rnd() - 0.5) * 0.7, 0.1, S.stairs.y + (rnd() - 0.5) * 0.7, stairs.ring.material.color.getHex(), 1, 0.15, 1.6);
    }
    if (danger && danger.children.length) danger.children.forEach((c) => (c.material.opacity = 0.35 + Math.sin(clk * 12) * 0.2));
    if (dust) { dust.position.set(hp.x, 0, hp.z); const a = dust.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) + dt * 0.12; if (y > 3) y = 0; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(clk * 0.7 + i) * dt * 0.08); a.setZ(i, a.getZ(i) + Math.cos(clk * 0.5 + i * 1.3) * dt * 0.06); } a.needsUpdate = true; dust.material.opacity = 0.4 + Math.sin(clk * 1.3) * 0.12; }
    if (!$('#hint').hidden) { const [sx, sy] = toScreen(tV.set(hp.x + hintDir().x, 0.3, hp.z + hintDir().y)); $('#hint').style.transform = `translate(${sx}px,${sy}px)`; }
  }
  // reveal animation
  if (reveal.length) {
    reveal = reveal.filter(([im, j, i, isF]) => {
      const k = Math.min(1, (clk - revT[i]) / 0.45), e = eback(k);
      if (k >= 1 && !isF && im === wIM) { setWall(j); capIM.instanceMatrix.needsUpdate = true; } else setM(im, j, i % L.W, (isF ? -0.5 : -1.1) * (1 - e), (i / L.W) | 0, 0.6 + 0.4 * e, isF ? ((i * 7) % 4) * 1.5708 : 0);
      im.instanceMatrix.needsUpdate = true; return k < 1;
    });
  }
  // particles
  for (let i = 0; i < PN; i++) {
    const p = parts[i]; if (p.l <= 0) continue; p.l -= dt; p.vy -= 9 * dt; p.x += p.vx * dt; p.y = Math.max(0.03, p.y + p.vy * dt); p.z += p.vz * dt;
    setM(pIM, i, p.x, p.y, p.z, p.l > 0 ? Math.min(1, p.l * 2) * p.s : 0.001);
  }
  pIM.instanceMatrix.needsUpdate = true;
  for (let i = dns.length - 1; i >= 0; i--) {
    const d = dns[i]; d.t += dt; const k = d.t / d.d; if (k >= 1) { d.el.remove(); dns.splice(i, 1); continue; }
    const [sx, sy] = toScreen(tS.copy(d.p).setY(d.p.y + k * 0.8)); d.el.style.transform = `translate(${sx}px,${sy}px) translate(-50%,-50%) scale(${k < 0.15 ? 0.6 + k * 3 : 1})`; d.el.style.opacity = k > 0.7 ? (1 - k) / 0.3 : 1;
  }
  ren.render(scene, cam);
}
function hintDir() { const p = S.p; for (const k of [2, 1, 3, 0]) { const x = p.x + L.DX[k], y = p.y + L.DY[k]; if (L.inb(x, y) && S.map[L.idx(x, y)] !== L.WALL) return { x: L.DX[k], y: L.DY[k] }; } return { x: 0, y: 0 }; }
document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; AC?.suspend(); } else if (ren && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); if (!muted) AC?.resume(); } });

// ---------- boot ----------
Ads.init({ onPause: () => { adPaused = true; }, onResume: () => { adPaused = false; last = performance.now(); }, onMute: () => { muted = true; if (master) master.gain.value = 0; }, onUnmute: () => { muted = false; if (master) master.gain.value = 0.7; } });
window.__game = {/*<v2>*/
  daily: DL,/*</v2>*/
  get state() { return state; }, get s() { return S; }, score: () => (S ? L.score(S) : 0),
  start: () => startRun('adv'), startDaily: () => startRun(rankedState() === 'done' ? 'practice' : 'ranked'), startRun: (seed, cls) => startRun('adv', seed >>> 0, cls),
  step(d) { const k = typeof d === 'string' ? ['up', 'right', 'down', 'left'].indexOf(d) : d; return run('m' + k).length; }, act: (a) => run(a).length,
  set timeScale(v) { tScale = v; },
  autoplay(v = true, ms = 140) { auto = !!v; autoMs = ms; }, pick: (i) => pickPerk(i), title: toTitle, summary: () => S?.over,
  debugFloor(n) { if (!S) return; S.floor = Math.max(1, n | 0) - 1; S.floor++; L.genFloor(S); buildFloor(); hud(); }, debugXp(n = 20) { if (!S || S.over) return; const ev = []; L.gainXp(S, n, ev); play(ev); if (S.perk) later(0.4, showPerk); return S.p.lv; },
  debugDie() { if (!S || S.over) return; S.p.hp = 0; S.over = 'dead'; state = 'lost'; handle({ t: 'death' }); later(1, endRun); },
};
if (!ren) { $('#load').hidden = true; $('#nogl').hidden = false; state = 'nogl'; }
else {
  resize(); $('.lbar b').style.width = '60%';
  try {/*<v2>*/ const g = grantLans(); if (g) setTimeout(() => toast('🔥 Streak reward!' + g), 1600);/*</v2>*/ toTitle(); } catch (e) { console.warn(e); }
  $('#title').hidden = true; state = 'loading';
  raf = requestAnimationFrame(frame);
  setTimeout(() => { $('.lbar b').style.width = '100%'; }, 250);
  setTimeout(() => { $('#load').classList.add('out'); $('#title').hidden = false; state = 'title'; setTimeout(() => ($('#load').hidden = true), 500); }, 900);
}
