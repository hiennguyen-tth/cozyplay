// Hushlight: first-person puzzle-horror. Main module: renderer, input, player, torch, interactions,
// level flow, save/continue, endings, HUD and menus.
//
// QA hook (read-only state + start): window.__game
//   state            'loading'|'title'|'playing'|'paused'|'reading'|'caught'|'cinematic'|'ending'|'credits'
//   start()          start a new game immediately (used by portal smoke tests / cover shots)
//   info()           snapshot: level, player {x,z,yaw,pitch}, charge, stamina, torchOn, jars, pages, carried,
//                    mirrors, latched, taken, doors, hush [{x,z,state,big}], prompt, endings, map grid
//   draws            renderer draw calls of the last frame;  fps  smoothed frames per second
// The hook never changes game state except start(); tests must play with real keyboard/mouse input.
import * as THREE from 'three';
import { LEVELS, PAGE_TOTAL } from './levels.js';
import { CS, key, parseLevel, initPuzzle, traceBeams, latch, collide, los, doorOpen } from './logic.js';
import { World, WALL_H, BEAM_Y, glowTex } from './world.js';
import { Hush } from './hush.js';
import { Sound } from './audio.js';

const SAVE_KEY = 'cozyplay.hushlight';
const $ = (id) => document.getElementById(id);
const PAGE_OFFSET = LEVELS.map((_, i) => LEVELS.slice(0, i).reduce((n, l) => n + l.pages.length, 0));
const FACE = { greenhouse: Math.PI, library: -Math.PI * 0.75, dome: -Math.PI / 2, finale: 0 };
const ENDINGS = {
  morning: { n: 1, name: 'Morning Moon', how: 'Turn the telescope on the Great Hush.',
    text: 'You swing the great telescope down and pour the gathered moonlight over the Great Hush. It comes apart like smoke at sunrise. The moon blazes back over Wren Hill, and by dawn the observatory is bright, and very, very quiet. Somewhere far above, something small misses its home.' },
  lullaby: { n: 2, name: 'The Lullaby', how: 'Find all five pages, then play the music box.',
    text: 'You wind the music box and hum along, the way Grandma Wren did. The Great Hush tilts its head and shrinks, and shrinks, until a small shadow-cat is purring at your feet. The little Hush drift up as fireflies, and the moon, whole again, rises over the hill to fetch its shadow home.' },
  longnight: { n: 3, name: 'The Long Night', how: 'Leave through the back door.',
    text: 'You slip out of the back door and run all the way down the hill. Behind you the observatory stays dark and the moon stays quiet. Some nights, when the wind is low, you can still hear the Hush whispering at your window.' },
};
const DEFAULTS = { master: 80, music: 70, sfx: 90, sens: 100, fov: 72, inv: false, bob: true, hq: true };
const P_RADIUS = 0.3, EYE = 1.55, WALK = 3.0, SPRINT = 5.0, DRAIN = 1.1, WIND = 22, FLASH_COST = 20;
const TORCH_RANGE = 13, TORCH_HALF = 0.5, FLASH_HALF = 0.62, FLASH_RANGE = 11;

// ---------- save ----------
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.v === 1) return { v: 1, endings: s.endings || [], run: s.run || null, settings: { ...DEFAULTS, ...s.settings } };
  } catch (e) { /* storage unavailable */ }
  return { v: 1, endings: [], run: null, settings: { ...DEFAULTS } };
}
const save = loadSave();
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }
const S = save.settings;

// ---------- renderer ----------
const canvas = $('c');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  if (!renderer.getContext()) throw new Error('no ctx');
} catch (e) {
  $('loading').classList.add('hidden'); $('nogl').classList.remove('hidden'); window.__booted = true;
  throw e;
}
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(S.fov, innerWidth / innerHeight, 0.05, 140);
camera.rotation.order = 'YXZ';
scene.add(camera);
const world = new World(scene);
const sound = new Sound();

// torch light + first-person torch model
const torch = new THREE.SpotLight(0xffd29a, 0, 24, TORCH_HALF, 0.55, 1.25);
torch.position.set(0.17, -0.17, -0.7); camera.add(torch); camera.add(torch.target); torch.target.position.set(0, -0.35, -6);
torch.shadow.mapSize.set(1024, 1024); torch.shadow.camera.near = 0.3; torch.shadow.camera.far = 24; torch.shadow.bias = -0.0006;
const fill = new THREE.PointLight(0x9fb0ff, 1.1, 7, 1.4); fill.position.set(-0.4, 0.9, 1.0); camera.add(fill);
const hand = new THREE.Group(); hand.position.set(0.3, -0.28, -0.5); hand.scale.setScalar(0.62); camera.add(hand);
{
  const red = new THREE.MeshStandardMaterial({ color: 0x5a1c18, roughness: 0.55, metalness: 0.25, emissive: 0x3a0e0a, emissiveIntensity: 0.6 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a14a, roughness: 0.3, metalness: 0.8, emissive: 0x4a3410, emissiveIntensity: 0.5 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.3, 14), red); body.rotation.x = Math.PI / 2; hand.add(body);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.09, 16), brass); head.rotation.x = Math.PI / 2; head.position.z = -0.18; hand.add(head);
  const endcap = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.03, 16), brass); endcap.rotation.x = Math.PI / 2; endcap.position.z = 0.16; hand.add(endcap);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.07, 16), new THREE.MeshStandardMaterial({ color: 0x1a1214, roughness: 0.9 })); grip.rotation.x = Math.PI / 2; grip.position.z = 0.06; hand.add(grip);
  hand.userData.lens = new THREE.Mesh(new THREE.CircleGeometry(0.066, 20), new THREE.MeshBasicMaterial({ color: 0xffe2a8 }));
  hand.userData.lens.position.z = -0.226; hand.userData.lens.rotation.y = Math.PI; hand.add(hand.userData.lens);
  const crank = new THREE.Group(); crank.position.set(0.055, 0, 0.04); hand.add(crank);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.09, 0.016), brass); arm.position.y = 0.045; crank.add(arm);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.04, 8), red); knob.rotation.z = Math.PI / 2; knob.position.set(0.02, 0.09, 0); crank.add(knob);
  hand.userData.crank = crank;
  hand.traverse((o) => { o.castShadow = false; });
}
const carryModel = new THREE.Group(); carryModel.position.set(-0.4, -0.36, -0.72); carryModel.rotation.set(-0.2, 0.75, 0.15); carryModel.scale.setScalar(0.7); camera.add(carryModel);
{
  const fr = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 8, 28), new THREE.MeshStandardMaterial({ color: 0xc9a14a, roughness: 0.3, metalness: 0.8 })); fr.scale.y = 1.18;
  const gl = new THREE.Mesh(new THREE.CircleGeometry(0.135, 28), new THREE.MeshStandardMaterial({ color: 0xbfd8ff, metalness: 0.9, roughness: 0.08, emissive: 0x3a5a8a, emissiveIntensity: 0.7 })); gl.scale.y = 1.18;
  gl.position.z = 0.017; carryModel.add(fr, gl); carryModel.visible = false;
}

function applySettings() {
  sound.setVolumes({ master: S.master / 100, music: S.music / 100, sfx: S.sfx / 100 });
  camera.fov = S.fov; camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, S.hq ? 1.5 : 1));
  if (renderer.shadowMap.enabled !== S.hq) {
    renderer.shadowMap.enabled = S.hq; torch.castShadow = S.hq;
    scene.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => (m.needsUpdate = true)); });
  }
  resize();
}
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize);

// ---------- game state ----------
const G = {
  state: 'loading', level: 0, L: null, P: null, beams: null, hush: [], openDoors: new Set(), litCells: new Set(), safeCells: new Set(),
  player: { x: 0, z: 0, yaw: 0, pitch: 0, stamina: 4, bobT: 0, stepD: 0 }, charge: 60, torchOn: true, flashCd: 0, crankT: 0, noiseT: 0,
  target: null, confirm: null, saveT: 0, danger: 0, time: 0, hintT: 0, cine: null, fps: 60, draws: 0, rand: mulberry(9),
};
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const run = () => save.run;

function newRun() {
  save.run = { level: 0, puzzles: {}, jars: 0, pages: [], charge: LEVELS[0].startCharge, tut: {}, pos: null };
  persist();
}
function snapshot() {
  const r = run(); if (!r || G.state === 'title') return;
  r.level = G.level; r.puzzles[G.L.def.id] = G.P; r.charge = Math.round(G.charge);
  persist();
}

// ---------- level flow ----------
function loadLevel(i, opts = {}) {
  G.level = i;
  const def = LEVELS[i], L = (G.L = parseLevel(def));
  const r = opts.backdrop ? null : run();
  G.P = r && r.puzzles[def.id] ? r.puzzles[def.id] : initPuzzle(L);
  if (r) r.puzzles[def.id] = G.P;
  world.build(L, G.P);
  world.musicBoxPlaying = false; fireflies = null;
  renderer.toneMappingExposure = 1.15; $('flashfx').style.opacity = 0;
  G.openDoors = new Set();
  for (const d of L.doors) if (doorOpen(L, G.P, d)) { G.openDoors.add(d.id); world.setDoor(d.id, true); world.doorObjs[d.id].open = 1; }
  refreshBeams(true);
  if (!opts.backdrop) spawnHush();
  const p = G.player;
  if (opts.pos) { p.x = opts.pos[0]; p.z = opts.pos[1]; p.yaw = opts.pos[2]; }
  else { p.x = L.start.x * CS + CS / 2; p.z = L.start.z * CS + CS / 2; p.yaw = FACE[def.id] ?? 0; }
  p.pitch = 0; p.stamina = 4;
  G.confirm = null;
  carryModel.visible = !!G.P.carried;
  if (r) { r.level = i; persist(); }
}

function spawnHush() {
  for (const h of G.hush) h.dispose(world.root);
  G.hush = [];
  const L = G.L, r = run();
  if (L.def.id === 'finale') {
    const h = new Hush(world.root, { x: 5, z: 2 }, true, G.rand);
    h.state = 'calm'; h.x = 3 * CS + 1.2; h.z = 2 * CS + 0.6; h.g.position.set(h.x, 0, h.z); h.g.rotation.y = 0.5;
    G.hush.push(h); return;
  }
  for (const d of L.dens) {
    if (L.def.hush?.tutorial && !(r && r.tut.hushSpawn && !r.tut.hush)) continue; // tutorial Hush appears on cue
    if (d.big && L.def.id === 'dome' && G.P.latched.length === L.sigils.length) continue;
    const h = new Hush(world.root, d, d.big, G.rand);
    if (L.def.hush?.tutorial) h.once = true;
    G.hush.push(h);
  }
}

function refreshBeams(silent) {
  const L = G.L, P = G.P;
  for (let pass = 0; pass < 3; pass++) {
    G.beams = traceBeams(L, P);
    const fresh = latch(L, P, G.beams);
    fresh.forEach((id) => world.setSigil(id));
    if (fresh.length && !silent) { sound.chime(); toast(L.sigils.length > 1 ? `Sigil awake (${P.latched.length}/${L.sigils.length})` : 'The sigil is awake!'); }
    let opened = false;
    for (const d of L.doors) if (!G.openDoors.has(d.id) && doorOpen(L, P, d)) {
      G.openDoors.add(d.id); world.setDoor(d.id, true); opened = true;
      if (!silent) { setTimeout(() => sound.door(), 500); hint(L.def.id === 'dome' ? 'The dome door grinds open.' : 'Somewhere, a door swings open.', 4); }
    }
    if (!fresh.length && !opened) break;
  }
  // when the dome opens, the Great Hush withdraws into it (it waits at the telescope in the finale)
  if (L.def.id === 'dome' && P.latched.length === L.sigils.length) for (const h of G.hush) if (h.big && h.state !== 'banished') {
    h.once = true; h.state = 'banished';
    if (!silent) setTimeout(() => hint('The <b>Great Hush</b> pours itself into the open dome ahead of you…', 5), 2600);
  }
  world.setBeams(G.beams);
  G.litCells = G.beams.lit;
  if (!silent) snapshot();
}

function nextLevel() {
  if (G.state !== 'playing') return;
  G.state = 'transition';
  const r = run(); r.puzzles[G.L.def.id] = G.P; G.P.carried = null; r.pos = null;
  fadeTo(true, () => {
    loadLevel(G.level + 1);
    G.state = 'playing'; areaCard(); snapshot();
    fadeTo(false);
  });
}

function fadeTo(on, cb) { $('fade').classList.toggle('on', on); if (cb) setTimeout(cb, 650); }

// ---------- UI helpers ----------
function show(id, on = true) { $(id).classList.toggle('hidden', !on); }
let toastT = 0;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }
let hintId = null;
function hint(text, secs = 6, id = null) { const h = $('hint'); h.innerHTML = text; h.classList.remove('hidden'); h.style.animation = 'none'; void h.offsetWidth; h.style.animation = ''; G.hintT = secs; hintId = id; }
function clearHint(id) { if (id === undefined || hintId === id) { $('hint').classList.add('hidden'); G.hintT = 0; hintId = null; } }
function areaCard() {
  const c = $('card'), def = G.L.def;
  $('cardSmall').textContent = def.id === 'finale' ? 'Finale' : 'Area ' + (G.level + 1);
  $('cardBig').textContent = def.name;
  c.classList.remove('hidden'); c.style.animation = 'none'; void c.offsetWidth; c.style.animation = '';
  setTimeout(() => G.state === 'playing' && hint(def.intro, 5), 3400);
  if (def.id === 'library') setTimeout(() => G.state === 'playing' && hint('Two Hush roam the stacks. Wind your torch <b>only</b> when they are far away.', 6), 8000);
  if (def.id === 'dome') setTimeout(() => G.state === 'playing' && hint('The <b>Great Hush</b> only slows in torchlight. <kbd>Click</kbd>/<kbd>Space</kbd> to flash it, or keep a moonbeam between you.', 7), 8000);
  if (def.id === 'finale') setTimeout(() => G.state === 'playing' && hint(`Three ways this night can end. The telescope, the music box (pages ${run().pages.length}/${PAGE_TOTAL}), or the back door.`, 8), 6500);
}
function objective() {
  const L = G.L, P = G.P, n = P.latched.length, t = L.sigils.length;
  switch (L.def.id) {
    case 'greenhouse': return n < t ? 'Turn the mirror to wake the sigil' : 'Find the warm door into the house';
    case 'library': return n < t ? `Wake both sigils (${n}/${t})` : 'Go through the open door';
    case 'dome': return n < t ? `Wake the three sigils (${n}/${t})` : 'Enter the dome';
    default: return 'Choose how the night ends';
  }
}

// ---------- input ----------
const keys = new Set();
let locked = false, wasLocked = false, dragging = false;
addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
  sound.unlock();
  if (e.repeat) { keys.add(e.code); return; }
  keys.add(e.code);
  if (G.state === 'reading' && (e.code === 'KeyE' || e.code === 'Escape' || e.code === 'Space')) { closePage(); return; }
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (G.state === 'playing') pause(); else if (G.state === 'paused' && $('setM').classList.contains('hidden') && $('howM').classList.contains('hidden')) resume();
    else closeModals();
    return;
  }
  if (G.state !== 'playing') return;
  if (e.code === 'KeyE') interact();
  else if (e.code === 'KeyQ') takeBack();
  else if (e.code === 'KeyF') toggleTorch();
  else if (e.code === 'KeyG') placeJar();
  else if (e.code === 'Space') flash();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
canvas.addEventListener('mousedown', (e) => {
  sound.unlock();
  if (G.state === 'reading') { closePage(); return; }
  if (G.state !== 'playing') return;
  if (locked) { if (e.button === 0) flash(); return; }
  dragging = true;
  try { const pr = canvas.requestPointerLock(); if (pr && pr.catch) pr.catch(() => {}); } catch (err) { /* unsupported */ }
});
addEventListener('mouseup', () => (dragging = false));
addEventListener('mousemove', (e) => {
  if (G.state !== 'playing' || !(locked || dragging)) return;
  if (Math.abs(e.movementX) > 250 || Math.abs(e.movementY) > 250) return; // Chrome pointer-lock spike
  const k = 0.0022 * (S.sens / 100);
  G.player.yaw -= e.movementX * k;
  G.player.pitch = Math.max(-1.35, Math.min(1.35, G.player.pitch - e.movementY * k * (S.inv ? -1 : 1)));
});
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === canvas;
  if (locked) wasLocked = true;
  else if (wasLocked && G.state === 'playing') pause();
  show('lockHint', !locked && G.state === 'playing');
});
$('pageM').addEventListener('click', () => G.state === 'reading' && closePage());
document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'playing') pause(); sound.suspend(document.hidden); });

// ---------- actions ----------
function toggleTorch() {
  if (!G.torchOn && G.charge < 3) { sound.fizzle(); hint('The torch is flat. Hold <kbd>R</kbd> to wind it.', 3); return; }
  G.torchOn = !G.torchOn; sound.torch(G.torchOn);
}
function flash() {
  if (G.flashCd > 0) return;
  if (G.charge < FLASH_COST) { sound.fizzle(); hint('Not enough charge to flash. Wind the torch with <kbd>R</kbd>.', 3); return; }
  G.charge -= FLASH_COST; G.flashCd = 2.5; sound.flash();
  const f = $('flashfx'); f.style.transition = 'none'; f.style.opacity = 0.9; void f.offsetWidth; f.style.transition = 'opacity .7s'; f.style.opacity = 0;
  const p = G.player;
  for (const h of G.hush) {
    if (!h.active) continue;
    const dx = h.x - p.x, dz = h.z - p.z, d = Math.hypot(dx, dz);
    if (d > FLASH_RANGE || Math.abs(angleTo(dx, dz)) > FLASH_HALF || !los(G.L, G.P, p.x, p.z, h.x, h.z)) continue;
    if (h.banish()) sound.banish(panOf(h)); else toast('The Great Hush reels back!');
    onBanish(h);
  }
}
function placeJar() {
  const r = run();
  if (!r.jars) { sound.fizzle(); hint('No glow jars. Look for them glowing green.', 3); return; }
  r.jars--; sound.jar();
  const p = G.player, fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
  const pos = { x: p.x + fx * 0.6, z: p.z + fz * 0.6 }; collide(G.L, G.P, pos, 0.2);
  world.addJar(pos.x, pos.z);
  for (const h of G.hush) h.hear(p.x, p.z, 6);
  snapshot();
}
function takeBack() {
  const t = G.target;
  if (!t || t.type !== 'stand' || G.L.mirrors[t.k] || !G.P.mirrors[t.k]) return;
  if (G.P.carried) { toast('You can only carry one mirror'); return; }
  G.P.carried = G.P.mirrors[t.k]; G.P.mirrors[t.k] = null; world.setMirror(t.k, null); carryModel.visible = true;
  sound.pickup(); refreshBeams();
}
function interact() {
  const t = G.target, P = G.P, r = run();
  if (!t) return;
  if (t.type === 'stand') {
    const o = P.mirrors[t.k];
    if (o) { P.mirrors[t.k] = o === '/' ? '\\' : '/'; world.setMirror(t.k, P.mirrors[t.k]); sound.rotate(); refreshBeams(); }
    else if (P.carried) { P.mirrors[t.k] = P.carried; P.carried = null; carryModel.visible = false; world.setMirror(t.k, P.mirrors[t.k]); sound.click(); refreshBeams(); if (!r.tut.placed) { r.tut.placed = 1; hint('Mirror placed. <kbd>E</kbd> turns it, <kbd>Q</kbd> takes it back.', 5); } }
    else sound.fizzle();
    return;
  }
  if (t.type === 'item') {
    const it = t.it;
    if (it.kind === 'm') {
      if (P.carried) { toast('You can only carry one mirror'); return; }
      P.carried = '/'; carryModel.visible = true;
      if (!r.tut.mirror) { r.tut.mirror = 1; hint('A loose mirror! Carry it to an <b>empty stand</b> and press <kbd>E</kbd> to set it in place.', 6); }
    } else if (it.kind === 'J') {
      r.jars++;
      if (!r.tut.jar) { r.tut.jar = 1; hint('A glow jar. Press <kbd>G</kbd> to set it down: the Hush cannot enter its light (it lasts 50 s).', 7); }
    } else if (it.kind === 'N') {
      const gi = PAGE_OFFSET[G.level] + it.page;
      if (!r.pages.includes(gi)) r.pages.push(gi);
      openPage(G.L.def.pages[it.page], r.pages.length);
    }
    P.taken.push(it.id); world.removeItem(it.id); if (it.kind !== 'N') sound.pickup();
    snapshot();
    return;
  }
  if (t.type === 'special') {
    const k = t.kind, now = G.time;
    if (k === 'M' && r.pages.length < PAGE_TOTAL) { sound.fizzle(); hint(`The music box is missing pages of its song (${r.pages.length}/${PAGE_TOTAL}). They are hidden around the house.`, 5); return; }
    if (!G.confirm || G.confirm.k !== k || now - G.confirm.t > 4) {
      G.confirm = { k, t: now };
      hint({ O: 'Press <kbd>E</kbd> again to focus all the moonlight on the Great Hush.', M: 'Press <kbd>E</kbd> again to wind the music box and hum along.', L: 'Press <kbd>E</kbd> again to leave Wren Hill and go home.' }[k], 4);
      sound.ui(); return;
    }
    startEnding({ O: 'morning', M: 'lullaby', L: 'longnight' }[k]);
  }
}
function openPage(text, n) {
  G.state = 'reading'; $('pgH').textContent = `Lullaby page ${n}/${PAGE_TOTAL}`; $('pageText').textContent = text; show('pageM'); sound.page();
}
function closePage() { show('pageM', false); G.state = 'playing'; }
function onBanish(h) { const r = run(); if (G.L.def.hush?.tutorial && !r.tut.hush) { r.tut.hush = 1; setTimeout(() => hint('Well done! The Hush hate light. <kbd>Click</kbd> or <kbd>Space</kbd> to <b>flash</b>: it drives back every Hush in front of you, but costs 20% charge.', 7), 900); snapshot(); } }

// ---------- pause / menus ----------
function pause() { if (G.state !== 'playing') return; G.state = 'paused'; show('pauseM'); keys.clear(); if (document.pointerLockElement) document.exitPointerLock(); snapshot(); }
function resume() { closeModals(); show('pauseM', false); G.state = 'playing'; try { const pr = canvas.requestPointerLock(); if (pr && pr.catch) pr.catch(() => {}); } catch (e) { /* ignore */ } }
function closeModals() { ['setM', 'howM', 'endsM', 'confirmM'].forEach((m) => show(m, false)); }
function openSettings() {
  $('sMaster').value = S.master; $('sMusic').value = S.music; $('sSfx').value = S.sfx; $('sSens').value = S.sens; $('sFov').value = S.fov;
  $('sInv').checked = S.inv; $('sBob').checked = S.bob; $('sHq').checked = S.hq; show('setM');
}
for (const [id, k, num] of [['sMaster', 'master', 1], ['sMusic', 'music', 1], ['sSfx', 'sfx', 1], ['sSens', 'sens', 1], ['sFov', 'fov', 1], ['sInv', 'inv'], ['sBob', 'bob'], ['sHq', 'hq']]) {
  $(id).addEventListener('input', () => { S[k] = num ? +$(id).value : $(id).checked; applySettings(); persist(); });
}
$('setClose').onclick = () => { show('setM', false); sound.ui(); };
document.querySelectorAll('.close').forEach((b) => (b.onclick = () => { closeModals(); sound.ui(); }));
$('resumeBtn').onclick = resume;
$('pSetBtn').onclick = openSettings;
$('pHowBtn').onclick = () => show('howM');
$('quitBtn').onclick = () => { snapshot(); show('pauseM', false); toTitle(); };
$('setBtn').onclick = () => { sound.unlock(); openSettings(); };
$('howBtn').onclick = () => { sound.unlock(); show('howM'); };
$('endBtn').onclick = () => { renderEnds(); show('endsM'); };
$('credBtn').onclick = () => { show('title', false); show('credM'); G.state = 'credits'; };
$('credBack').onclick = () => { show('credM', false); toTitle(); };
$('newBtn').onclick = () => { sound.unlock(); if (run()) show('confirmM'); else startGame(true); };
$('cfYes').onclick = () => { show('confirmM', false); startGame(true); };
$('cfNo').onclick = () => show('confirmM', false);
$('contBtn').onclick = () => { sound.unlock(); startGame(false); };
$('pauseBtn').onclick = () => pause();
$('wakeBtn').onclick = () => wakeUp();
$('titleBtn2').onclick = () => { show('caughtM', false); toTitle(); };
$('endTitle').onclick = () => { show('endM', false); toTitle(); };
$('endCredits').onclick = () => { show('endM', false); show('credM'); G.state = 'credits'; };

function renderEnds() {
  $('endsList').innerHTML = Object.entries(ENDINGS).map(([id, e]) => save.endings.includes(id)
    ? `<li>${e.n}. ${e.name}<small>${e.how}</small></li>` : `<li class=lock>${e.n}. ???<small>Not found yet</small></li>`).join('');
}
function refreshTitle() {
  const r = run();
  show('contBtn', !!r); $('newBtn').classList.toggle('primary', !r);
  if (r) $('contInfo').textContent = `${LEVELS[r.level].name.replace('The ', '')} · pages ${r.pages.length}/${PAGE_TOTAL}`;
  $('endCount').textContent = `${save.endings.length}/3`;
}

function toTitle() {
  G.state = 'title'; show('hud', false); show('title'); refreshTitle();
  if (document.pointerLockElement) document.exitPointerLock();
  wasLocked = false;
  for (const h of G.hush) h.dispose(world.root);
  loadLevel(0, { backdrop: true }); // backdrop: the greenhouse
  const h = new Hush(world.root, { x: 2, z: 7 }, false, G.rand);
  h.state = 'calm'; h.g.rotation.y = Math.PI * 0.85; G.hush = [h];
  G.titleT = 0;
}

function startGame(fresh) {
  if (fresh) newRun();
  const r = run();
  show('title', false); show('endM', false); show('credM', false);
  fadeTo(true, () => {
    G.charge = r.charge ?? 60; G.torchOn = true; G.danger = 0;
    loadLevel(r.level, r.pos ? { pos: r.pos } : {});
    G.state = 'playing'; show('hud'); areaCard(); fadeTo(false);
    show('lockHint', !locked);
    if (G.L.def.id === 'greenhouse' && !r.tut.moved) setTimeout(() => hint('<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> to move · <kbd>Mouse</kbd> to look (click the view to capture it) · arrow keys also turn', 30, 'move'), 3500);
  });
}

function caught(h) {
  G.state = 'caught'; sound.caught(); keys.clear();
  if (document.pointerLockElement) document.exitPointerLock();
  const tips = ['Tip: the Hush hear you wind your torch. Wind it when they are far away.', 'Tip: hold your torch on a Hush. Look behind you now and then.',
    'Tip: a glow jar makes a safe circle the Hush cannot enter.', 'Tip: the Hush never cross moonbeams.', 'Tip: flash (Click/Space) drives back every Hush in front of you.'];
  $('caughtTip').textContent = (h.big ? 'The Great Hush swallowed the light. ' : '') + tips[(G.rand() * tips.length) | 0];
  fadeTo(true, () => { show('caughtM'); fadeTo(false); });
}
function wakeUp() {
  show('caughtM', false);
  fadeTo(true, () => {
    const r = run(); r.pos = null;
    G.charge = Math.max(G.charge, 55); G.torchOn = true;
    loadLevel(G.level);
    G.state = 'playing'; hint('You wake at the entrance. Everything you solved is still solved.', 4);
    fadeTo(false);
  });
}

// ---------- endings ----------
function startEnding(kind) {
  G.state = 'cinematic'; clearHint(); show('hud', false);
  if (document.pointerLockElement) document.exitPointerLock();
  G.cine = { kind, t: 0 };
  sound.endingMusic(kind);
  if (kind === 'lullaby') { world.musicBoxPlaying = true; spawnFireflies(); }
  if (kind === 'longnight') { sound.door(); fadeTo(true); setTimeout(() => { renderer.toneMappingExposure = 0.55; if (world.moon) world.moon.visible = false; if (world.moonHalo) world.moonHalo.visible = false; }, 700); }
}
let fireflies = null;
function spawnFireflies() {
  const n = 120, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = 2 + Math.random() * 18; pos[i * 3 + 1] = Math.random() * 2.5; pos[i * 3 + 2] = 2 + Math.random() * 11; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  fireflies = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex(), color: 0xe8ff9a, size: 0.35, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  world.root.add(fireflies);
}
function tickCinematic(dt) {
  const c = G.cine; c.t += dt;
  const gh = G.hush[0], p = G.player;
  if (gh) {
    const yaw = Math.atan2(gh.x - p.x, gh.z - p.z) + Math.PI - 0.3; p.yaw += wrap(yaw - p.yaw) * Math.min(1, dt * 2);
    const want = c.kind === 'lullaby' ? -0.22 : c.kind === 'morning' ? 0.42 : 0;
    p.pitch += (want - p.pitch) * Math.min(1, dt * 1.5);
  }
  if (c.kind === 'morning') {
    if (world.telescope) world.telescope.rotation.x = Math.min(0.9, c.t * 0.5);
    if (c.t > 1.6 && gh) { gh.flinch = 1; gh.sizeMul = Math.max(0.01, 1 - (c.t - 1.6) / 2.4); }
    const k = Math.min(1, Math.max(0, (c.t - 1.5) / 3));
    $('flashfx').style.opacity = c.t > 1.5 && c.t < 3.5 ? 0.7 * Math.sin(((c.t - 1.5) / 2) * Math.PI) : 0;
    scene.background.lerpColors(new THREE.Color(0x0f1a3a), new THREE.Color(0xf0a07a), k);
    scene.fog.color.copy(scene.background); renderer.toneMappingExposure = 1.15 + k * 0.35;
    if (world.sky && !c.dawn) { // fade a warm dawn sky over the stars
      const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256; const x = cv.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, '#5a6cb0'); gr.addColorStop(0.42, '#c89ac0'); gr.addColorStop(0.5, '#ffb48a'); gr.addColorStop(0.56, '#ffe0a8'); gr.addColorStop(1, '#ffd0a0');
      x.fillStyle = gr; x.fillRect(0, 0, 4, 256);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
      c.dawn = new THREE.Mesh(new THREE.SphereGeometry(78, 24, 12), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, transparent: true, opacity: 0, fog: false, depthWrite: false }));
      c.dawn.position.copy(world.sky.position); world.root.add(c.dawn);
    }
    if (c.dawn) c.dawn.material.opacity = k * 0.92;
    if (world.hemi) { world.hemi.intensity = 1.2 + k * 1.6; world.hemi.color.lerpColors(new THREE.Color(0x8aa0e0), new THREE.Color(0xffc8a0), k); }
  } else if (c.kind === 'lullaby') {
    if (gh) {
      gh.sizeMul = Math.max(0.36, 1 - c.t * 0.12); gh.sleepy = true; gh.flinch = 0.2;
      // the little shadow-cat pads over and curls up at Pip's feet
      const dx = p.x - gh.x, dz = p.z - gh.z, d = Math.hypot(dx, dz);
      if (c.t > 2 && d > 3.2) { gh.x += (dx / d) * dt * 1.1; gh.z += (dz / d) * dt * 1.1; }
      gh.g.position.set(gh.x, 0, gh.z); gh.g.rotation.y = Math.atan2(dx, dz);
    }
    if (fireflies) { const a = fireflies.geometry.attributes.position; for (let i = 0; i < a.count; i++) { a.array[i * 3 + 1] += dt * (0.3 + (i % 5) * 0.08); a.array[i * 3] += Math.sin(c.t * 2 + i) * dt * 0.3; } a.needsUpdate = true; }
    if (world.moonHalo) world.moonHalo.material.opacity = 0.6 + Math.min(0.4, c.t * 0.08);
  }
  if (c.t > (c.kind === 'longnight' ? 3 : c.kind === 'lullaby' ? 9 : 6) && G.state === 'cinematic') showEnding(c.kind);
}
function showEnding(kind) {
  G.state = 'ending';
  const e = ENDINGS[kind];
  if (!save.endings.includes(kind)) save.endings.push(kind);
  persist();
  $('endIdx').textContent = `${e.n} of 3`; $('endH').textContent = e.name; $('endText').textContent = e.text;
  const missing = Object.keys(ENDINGS).filter((k) => !save.endings.includes(k));
  $('endFound').textContent = `Endings found: ${save.endings.length}/3` + (missing.length ? ' · Continue from the title screen to try another choice.' : ' · You found every ending. Thank you for playing!');
  show('endM');
  if (kind === 'longnight') fadeTo(false);
}

// ---------- per-frame ----------
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)); // robust angle wrap to (-PI, PI]
function angleTo(dx, dz) { return wrap(Math.atan2(-dx, -dz) - G.player.yaw); }
function panOf(h) { const p = G.player, d = Math.hypot(h.x - p.x, h.z - p.z) || 1; return Math.max(-1, Math.min(1, ((h.x - p.x) * Math.cos(p.yaw) - (h.z - p.z) * Math.sin(p.yaw)) / d)); }

function findTarget() {
  const p = G.player, L = G.L, P = G.P, r = run();
  let best = null, bs = 1e9;
  const consider = (type, x, z, extra, solid = true) => {
    const wx = x * CS + CS / 2, wz = z * CS + CS / 2, dx = wx - p.x, dz = wz - p.z, d = Math.hypot(dx, dz);
    if (d > (solid ? 2.9 : 2.6)) return;
    const a = Math.abs(angleTo(dx, dz));
    if (a > (d < 1 ? Math.PI : 0.62)) return;
    const k = Math.max(0, (d - 0.95) / d); // check sight to the near edge of the target's cell (doors are wall cells)
    if (!los(L, P, p.x, p.z, p.x + dx * k, p.z + dz * k)) return;
    const s = d + a * 2.5;
    if (s < bs) { bs = s; best = { type, x, z, ...extra }; }
  };
  for (const k in P.mirrors) { const [x, z] = k.split(',').map(Number); consider('stand', x, z, { k }); }
  for (const it of L.items) if (!P.taken.includes(it.id)) consider('item', it.x, it.z, { it }, false);
  for (const s of L.specials) consider('special', s.x, s.z, { kind: s.kind });
  G.target = best;
  let txt = '';
  if (best) {
    if (best.type === 'stand') {
      const o = P.mirrors[best.k], fixed = !!L.mirrors[best.k];
      txt = o ? (fixed ? '<kbd>E</kbd> Turn mirror' : '<kbd>E</kbd> Turn mirror · <kbd>Q</kbd> Take it') : P.carried ? '<kbd>E</kbd> Place mirror' : 'Empty mirror stand';
    } else if (best.type === 'item') {
      txt = { m: P.carried ? 'Loose mirror (hands full)' : '<kbd>E</kbd> Pick up mirror', J: '<kbd>E</kbd> Take glow jar', N: '<kbd>E</kbd> Read lullaby page' }[best.it.kind];
    } else {
      txt = { O: '<kbd>E</kbd> Turn the telescope on the Great Hush', M: r.pages.length >= PAGE_TOTAL ? '<kbd>E</kbd> Play the music box' : `Music box (pages ${r.pages.length}/${PAGE_TOTAL})`, L: '<kbd>E</kbd> Leave through the back door' }[best.kind];
    }
  }
  const pr = $('prompt');
  if (pr.dataset.t !== txt) { pr.dataset.t = txt; pr.innerHTML = txt; pr.classList.toggle('hidden', !txt); }
}

function tickPlaying(dt) {
  const p = G.player, L = G.L, P = G.P, r = run();
  p.yaw = wrap(p.yaw); // keep yaw bounded
  // look with arrow keys
  const turn = (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0);
  p.yaw += turn * 2.2 * dt * Math.sqrt(S.sens / 100);
  const tilt = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0);
  p.pitch = Math.max(-1.35, Math.min(1.35, p.pitch + tilt * 1.5 * dt));
  // move
  const f = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0), s = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0);
  const moving = f || s;
  const wantSprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const sprint = moving && wantSprint && p.stamina > 0.05 && f > 0;
  p.stamina = Math.max(0, Math.min(4, p.stamina + (sprint ? -dt : dt * 0.6)));
  const cranking = keys.has('KeyR');
  const sp = (sprint ? SPRINT : WALK) * (cranking ? 0.55 : 1);
  if (moving) {
    const len = Math.hypot(f, s), fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
    const vx = ((fx * f + rx * s) / len) * sp * dt, vz = ((fz * f + rz * s) / len) * sp * dt;
    const ox = p.x, oz = p.z, pos = { x: p.x + vx, z: p.z + vz };
    collide(L, P, pos, P_RADIUS);
    for (const h of G.hush) if (h.state === 'calm') { // the curled-up Great Hush is solid
      const hx = pos.x - h.x, hz = pos.z - h.z, hd = Math.hypot(hx, hz), r = h.big ? 1.3 : 0.6;
      if (hd < r && hd > 1e-6) { pos.x = h.x + (hx / hd) * r; pos.z = h.z + (hz / hd) * r; }
    }
    p.x = pos.x; p.z = pos.z;
    const moved = Math.hypot(p.x - ox, p.z - oz);
    p.bobT += moved * 2.2; p.stepD += moved;
    if (p.stepD > (sprint ? 2.1 : 1.6)) { p.stepD = 0; sound.step(sprint); if (sprint) for (const h of G.hush) h.hear(p.x, p.z, 9); }
    if (!r.tut.moved) { r.tut.dist = (r.tut.dist || 0) + moved; if (r.tut.dist > 4) { r.tut.moved = 1; clearHint('move'); } }
  }
  // torch: winding / drain
  G.flashCd = Math.max(0, G.flashCd - dt);
  if (cranking) {
    G.charge = Math.min(100, G.charge + WIND * dt);
    G.crankT -= dt; G.noiseT -= dt;
    if (G.crankT <= 0) { G.crankT = 0.13; sound.crank(); }
    if (G.noiseT <= 0) { G.noiseT = 0.5; for (const h of G.hush) h.hear(p.x, p.z); }
    hand.userData.crank.rotation.x -= dt * 14;
  } else if (G.torchOn) G.charge = Math.max(0, G.charge - DRAIN * dt);
  if (G.torchOn && G.charge <= 0) { G.torchOn = false; sound.fizzle(); hint('Your torch ran down! Hold <kbd>R</kbd> to wind it, then <kbd>F</kbd> to switch it on.', 5); }
  const torchActive = G.torchOn && G.charge > 0;
  const flick = G.charge < 15 ? (Math.sin(G.time * 37) * Math.sin(G.time * 11) > 0.3 ? 0.35 : 1) : 1;
  const strength = torchActive ? (0.4 + 0.6 * Math.min(1, G.charge / 35)) * flick * (cranking ? 0.45 : 1) : 0;
  torch.intensity = 70 * strength;
  hand.userData.lens.material.color.setScalar(0.25 + strength * 0.75).multiply(new THREE.Color(0xffe2a8));

  // tutorial cues
  if (L.def.id === 'greenhouse') {
    if (r.tut.moved && !r.tut.wound && !hintId && G.hintT <= 0) hint('Your torch is nearly flat. <b>Hold <kbd>R</kbd></b> to wind it up, but winding is noisy.', 60, 'wind');
    if (!r.tut.wound && G.charge >= 70) { r.tut.wound = 1; clearHint('wind'); hint('Lovely and bright. Now look for the <b>moonbeam</b>: walk up to the mirror and press <kbd>E</kbd> to turn it onto the purple sigil.', 9, 'mirror'); }
    if (P.latched.length && !r.tut.door) { r.tut.door = 1; }
    if (!r.tut.hushSpawn && p.x > 8 * CS + 0.4) {
      r.tut.hushSpawn = 1;
      const d = L.dens[0]; const h = new Hush(world.root, d, false, G.rand); h.state = 'hunt'; h.memory = 5; h.once = true; G.hush.push(h);
      hint('<b>A Hush!</b> Turn and hold your torch on it until it fades away.', 7);
    }
  }
  // Hush
  const safe = new Set();
  for (const j of world.jars) for (let z = Math.floor((j.z - 3.2) / CS); z <= Math.floor((j.z + 3.2) / CS); z++) for (let x = Math.floor((j.x - 3.2) / CS); x <= Math.floor((j.x + 3.2) / CS); x++) {
    if (Math.hypot(x * CS + CS / 2 - j.x, z * CS + CS / 2 - j.z) < 3.4) safe.add(key(x, z));
  }
  G.safeCells = safe;
  let danger = 0;
  for (const h of G.hush) {
    let litAmount = 0;
    if (torchActive && h.active && h.state !== 'calm') {
      const dx = h.x - p.x, dz = h.z - p.z, d = Math.hypot(dx, dz), a = Math.abs(angleTo(dx, dz));
      if (d < TORCH_RANGE && a < TORCH_HALF && Math.abs(p.pitch) < 0.8 && los(L, P, p.x, p.z, h.x, h.z)) litAmount = (a < TORCH_HALF * 0.7 ? 1 : 0.6) * (0.5 + 0.5 * Math.min(1, G.charge / 25)) * (cranking ? 0.5 : 1);
    }
    const ev = h.update({ L, P, player: p, torchOn: torchActive, lit: G.litCells, safe, litAmount, dt });
    if (ev === 'caught') { caught(h); h.banish(); return; }
    if (ev === 'torch' || ev === 'beam' || ev === 'jar') { sound.banish(panOf(h)); onBanish(h); }
    if (h.active) {
      const d = Math.hypot(h.x - p.x, h.z - p.z);
      const dd = Math.max(0, 1 - d / (h.big ? 13 : 10)) * (h.state === 'hunt' ? 1.25 : 0.7);
      danger = Math.max(danger, Math.min(1, dd));
      if (ev === 'whisper') sound.whisper(panOf(h), Math.max(0, 1 - d / 16) * (h.big ? 1.4 : 1));
    }
  }
  G.danger += (danger - G.danger) * Math.min(1, dt * 3);
  $('vignette').style.opacity = (0.15 + G.danger * 0.85).toFixed(2);
  // exits
  for (const ex of L.exits) {
    const wx = ex.x * CS + CS / 2, wz = ex.z * CS + CS / 2;
    if (Math.max(Math.abs(p.x - wx), Math.abs(p.z - wz)) < CS / 2 + P_RADIUS + 0.15) { nextLevel(); return; }
  }
  findTarget();
  // autosave a safe position every 10 s
  G.saveT -= dt;
  if (G.saveT <= 0 && G.danger < 0.05) { G.saveT = 10; r.pos = [+p.x.toFixed(2), +p.z.toFixed(2), +p.yaw.toFixed(3)]; snapshot(); }
  if (G.hintT > 0) { G.hintT -= dt; if (G.hintT <= 0) clearHint(); }
  // camera
  const bob = S.bob ? Math.sin(p.bobT) * 0.045 : 0;
  camera.position.set(p.x, EYE + bob, p.z);
  camera.rotation.set(p.pitch, p.yaw, 0);
  hand.position.set(0.24 + (S.bob ? Math.cos(p.bobT * 0.5) * 0.01 : 0), -0.22 + bob * 0.3 + (cranking ? Math.sin(G.time * 14) * 0.006 : 0), -0.5);
  // HUD
  const ch = Math.round(G.charge);
  $('chargeBar').style.width = ch + '%'; $('chargeVal').textContent = (torchActive ? '' : 'off · ') + ch + '%';
  $('chargeBar').parentElement.parentElement.classList.toggle('low', ch < 20);
  $('stamBar').style.width = (p.stamina / 4) * 100 + '%';
  $('jarN').textContent = r.jars; $('pageN').textContent = `${r.pages.length}/${PAGE_TOTAL}`;
  show('carryChip', !!P.carried);
  $('areaName').textContent = L.def.name; $('objective').textContent = objective();
  sound.update(G.danger, G.danger < 0.1);
}

function tickTitle(dt) {
  G.titleT = (G.titleT || 0) + dt;
  const t = G.titleT * 0.06;
  camera.position.set(4.6 + Math.sin(t) * 0.5, 2.3 + Math.sin(t * 1.7) * 0.1, 4.2 + Math.cos(t) * 0.4);
  camera.lookAt(9.5 + Math.sin(t * 0.8) * 1.2, 1.1, 12);
  torch.intensity = 0;
  for (const h of G.hush) h.update({ L: G.L, P: G.P, player: { x: -99, z: -99 }, torchOn: false, lit: new Set(), safe: new Set(), litAmount: 0, dt });
  sound.update(0, true);
}

let last = performance.now(), fpsAcc = 0, fpsN = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (document.hidden) return;
  G.time += dt;
  fpsAcc += dt; fpsN++; if (fpsAcc > 1) { G.fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
  if (G.state === 'playing') tickPlaying(dt);
  else if (G.state === 'title' || G.state === 'credits') tickTitle(dt);
  else if (G.state === 'cinematic' || G.state === 'ending') { if (G.state === 'cinematic') tickCinematic(dt); camera.position.set(G.player.x, EYE, G.player.z); camera.rotation.set(G.player.pitch, G.player.yaw, 0); for (const h of G.hush) h.update({ L: G.L, P: G.P, player: G.player, torchOn: false, lit: new Set(), safe: new Set(), litAmount: 0, dt }); }
  hand.visible = G.state === 'playing' || G.state === 'paused' || G.state === 'reading';
  carryModel.visible = hand.visible && !!(G.P && G.P.carried);
  world.update(dt, G.time);
  renderer.render(scene, camera);
  G.draws = renderer.info.render.calls;
}

// ---------- QA hook ----------
window.__game = {
  get state() { return G.state; },
  start() { closeModals(); show('title', false); newRun(); G.charge = LEVELS[0].startCharge; G.torchOn = true; loadLevel(0); G.state = 'playing'; show('hud'); areaCard(); },
  info() {
    const p = G.player, P = G.P, L = G.L, r = run() || {};
    return {
      state: G.state, level: G.level, levelId: L && L.def.id, player: { x: p.x, z: p.z, yaw: p.yaw, pitch: p.pitch, cx: Math.floor(p.x / CS), cz: Math.floor(p.z / CS) },
      charge: G.charge, stamina: p.stamina, torchOn: G.torchOn, jars: r.jars, pages: (r.pages || []).length, carried: P && P.carried,
      mirrors: P && { ...P.mirrors }, latched: P && [...P.latched], taken: P && [...P.taken], doors: [...G.openDoors], sigils: L && L.sigils.length,
      hush: G.hush.map((h) => ({ x: h.x, z: h.z, state: h.state, big: h.big })), prompt: $('prompt').dataset.t || '', target: G.target && { type: G.target.type, x: G.target.x, z: G.target.z },
      endings: [...save.endings], grid: L && L.grid.map((row) => row.join('')), items: L && L.items.map((i) => ({ ...i })), exits: L && L.exits, specials: L && L.specials,
      litCells: [...G.litCells], tut: { ...(r.tut || {}) }, cs: CS, draws: G.draws, fps: G.fps,
    };
  },
  get draws() { return G.draws; }, get fps() { return G.fps; },
};

// ---------- boot ----------
applySettings();
toTitle();
requestAnimationFrame((t) => { last = t; frame(t); });
setTimeout(() => { show('loading', false); window.__booted = true; }, 300);
