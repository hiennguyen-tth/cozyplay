// One Yank Dinner — CozyPlay (slug one-yank-dinner)
// Debug / QA API on window.__game:
//   state ('loading'|'title'|'playing'|'paused'|'over'), phase ('set'|'ready'|'yank'|'result'), mode ('party'|'daily')
//   start()            skip title -> playing (Dinner Party)
//   startDaily()       start today's Daily Feast
//   yank(dir, speed)   programmatic yank when phase==='ready' (dir radians, 0 = toward the player / physics −y,
//                      positive turns toward physics +x; speed m/s, capped at 4.5) -> true if accepted
//   info()             {state, phase, mode, score, spare, table, mu, clothOn, bodies:[{kind,state,x,y}]}
//   physStats()        cumulative physics stats of this session (steps, nan, maxPen, deep, eGain, maxSpeed)
//   debugLose()        end the run now (game-over card)
//   fast(n)            physics/animation speed multiplier for automated tests (1 = normal, 0 = freeze frame for covers)
import * as THREE from 'three';
import { Ads } from '../_shared/ads.js';
import { LB } from '../_shared/leaderboard.js';
import { Audio as SFX } from './audio.js';
import { Run, World, makeTable, KINDS, DT, VCAP, SPARE_MAX, clothName } from './physics.js';
import { TOP, initScene, buildRoom, Cloth, makeItem, FX, fitCamera, SHARD_COLORS } from './world.js';

const SLUG = 'one-yank-dinner', PAGE = 'https://cozyplay-games.pages.dev/one-yank-dinner/';
const $ = (s) => document.getElementById(s);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const S = { best: 0, cleans: 0, runs: 0, dBest: {}, st: { d: '', n: 0 }, snd: 1, mus: 0, tut: 0 };
try { const o = JSON.parse(localStorage.getItem('cozyplay.' + SLUG)); if (o) Object.assign(S, o); } catch (e) { /* storage unavailable */ }
const save = () => { try { localStorage.setItem('cozyplay.' + SLUG, JSON.stringify(S)); } catch (e) { /* ignore */ } };
const RANKS = [['🥉 Bronze', 0], ['🥈 Silver', 200], ['🥇 Gold', 600], ['💠 Platinum', 1200], ['💎 Diamond', 2000]];
const rankOf = (s) => RANKS.filter((r) => s >= r[1]).pop()[0];
const fmt = (n) => Math.round(n).toLocaleString('en-US');

const cv = $('c');
let R = null;
try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); } catch (e) { R = null; }
if (!R) { $('load').classList.add('hidden'); $('nogl').classList.remove('hidden'); throw new Error('no webgl'); }
const { scene, cam, fire } = initScene(R);
const room = buildRoom(scene, fire);
const cloth = new Cloth(scene);
const fx = new FX(scene);
$('lbar').style.width = '60%';

// ---------- game state ----------
let state = 'loading', phase = 'set', mode = 'party', run = null, world = null, vis = [], prevState = 'title';
let T = 0, setT = 0, resT = 0, acc = 0, speedMul = 1, adPause = false, shake = 0, falling = [], decals = [];
let drag = null, relV = null, keyDir = Math.PI / 2, kb = false, charging = false, chargeT = 0, lastHit = 0;
const agg = { steps: 0, nan: 0, maxPen: 0, deep: 0, eGain: 0, maxSpeed: 0, yanks: 0 };
let camBase = null, orbit = 0, lastYank = null;

function resize() {
  const w = innerWidth, h = innerHeight;
  room.chairs[0].visible = w / h >= 0.8; // portrait views from that end
  R.setSize(w, h, false); camBase = fitCamera(cam, w / h, state === 'title' ? orbit : 0, state === 'title' ? 1.08 : 1);
}
addEventListener('resize', resize);

// ---------- table visuals ----------
function clearVisuals() { for (const v of vis) scene.remove(v.root); vis = []; for (const d of decals) scene.remove(d); decals = []; falling = []; }
function buildVisuals(w) {
  clearVisuals();
  w.bodies.forEach((b, i) => {
    const v = makeItem(b.kind, i + w.T.t);
    v.b = b; v.drop = 0.5 + Math.random() * 0.2; v.delay = 0.08 * i; v.landed = false; v.lieT = 0; v.yaw = (i * 2.39) % 6.28;
    v.g.rotation.y = v.yaw;
    scene.add(v.root); vis.push(v);
  });
  cloth.reset();
}
const up = new THREE.Vector3(0, 1, 0), tmpA = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
function placeItem(v, dt) {
  const b = v.b;
  if (b.state === 'fall') return;
  let y = TOP + 0.003, s = 1;
  if (phase === 'set' && !v.landed) {
    const t = (setT - v.delay) / 0.45;
    if (t <= 0) { v.root.visible = false; return; }
    v.root.visible = true;
    if (t >= 1) { v.landed = true; SFX.drop(0.8 + Math.random() * 0.4); v.sq = 1; }
    else y += v.drop * (1 - t * t);
  }
  if (v.sq > 0) { v.sq = Math.max(0, v.sq - dt * 4); s = 1 - Math.sin(v.sq * Math.PI) * 0.18; }
  v.root.visible = true;
  v.root.position.set(b.x, y, -b.y);
  v.g.scale.set(1 + (1 - s) * 0.6, s, 1 + (1 - s) * 0.6);
  let th = b.th;
  if (b.state === 'down') { v.lieT = Math.min(1, v.lieT + dt * 3.2); const e = 1 - Math.pow(1 - v.lieT, 3); th = (Math.PI / 2 - 0.04) * e + Math.sin(v.lieT * 9) * (1 - v.lieT) * 0.15; }
  const dx = b.dx, dz = -b.dy;
  v.pivot.position.set(dx * b.r, 0, dz * b.r); v.g.position.set(-dx * b.r, 0, -dz * b.r);
  tmpA.set(dx, 0, dz).cross(up).multiplyScalar(-1).normalize();
  v.pivot.quaternion.setFromAxisAngle(tmpA, th);
  if (v.flame) { v.flame.visible = b.state === 'ok'; v.flame.scale.set(1, 1 + Math.sin(T * 20 + v.yaw) * 0.15, 1); }
}

// ---------- falling items: tumble to the floor and shatter (visual only) ----------
function startFall(ev) {
  const v = vis.find((q) => q.b === ev.b); if (!v) return;
  const sp = Math.hypot(ev.vx, ev.vy) + 0.3, ax = new THREE.Vector3(-ev.vy, 0, -ev.vx).normalize();
  if (!Number.isFinite(ax.x)) ax.set(1, 0, 0);
  falling.push({ v, p: new THREE.Vector3(ev.b.x, TOP, -ev.b.y), vel: new THREE.Vector3(ev.vx, 0.4, -ev.vy), ax, w: 4 + sp * 6, a: 0 });
}
function updateFalls(dt) {
  for (let i = falling.length - 1; i >= 0; i--) {
    const f = falling[i]; f.vel.y -= 9.81 * dt; f.p.addScaledVector(f.vel, dt); f.a += f.w * dt;
    f.v.root.position.copy(f.p); f.v.pivot.position.set(0, 0, 0); f.v.g.position.set(0, 0, 0);
    f.v.root.quaternion.setFromAxisAngle(f.ax, f.a);
    if (f.p.y < 0.05) {
      falling.splice(i, 1); f.v.root.visible = false; f.v.gone = true;
      const k = f.v.b.kind, soft = k === 'cake' || k === 'roast';
      fx.burst('sh', f.p.clone().setY(0.05), soft ? 14 : 24, SHARD_COLORS[k], soft ? 0.8 : 1.6, soft ? 0.9 : 1.5);
      soft ? SFX.thud() : SFX.crash();
      if (!RM) shake = Math.max(shake, 0.6);
      floatAt(f.p, 'Smash!', 'bad');
    }
  }
}
function spill(b) {
  if (!['glass', 'bottle', 'mug', 'vase'].includes(b.kind)) return;
  const col = { glass: 0x8e1b3a, bottle: 0xe5a33a, mug: 0x5a2e1c, vase: 0x9fd3ff }[b.kind];
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.06, 18).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: col, roughness: 0.15, transparent: true, opacity: 0.75 }));
  m.position.set(b.x + b.dx * 0.12, TOP + 0.004, -(b.y + b.dy * 0.12)); m.scale.setScalar(0.1); m.userData.grow = 0;
  scene.add(m); decals.push(m);
}

// ---------- floating texts ----------
const pv = new THREE.Vector3();
function floatAt(p3, text, cls = '') {
  pv.copy(p3).project(cam);
  if (pv.z > 1) return;
  const el = document.createElement('div'); el.className = 'ft ' + cls; el.textContent = text;
  el.style.left = ((pv.x + 1) / 2 * innerWidth) + 'px'; el.style.top = ((1 - pv.y) / 2 * innerHeight) + 'px';
  $('fx').appendChild(el); setTimeout(() => el.remove(), 1500);
}
let toastT = 0;
function toast(t, ms = 2200) { const el = $('toast'); el.textContent = t; el.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.add('hidden'), ms); }
function banner(h, p, bad) {
  const el = $('banner'); el.innerHTML = `<h2 class="${bad ? 'bad' : ''}"></h2><p></p>`; el.querySelector('h2').textContent = h; el.querySelector('p').textContent = p;
  el.classList.remove('hidden'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
}

// ---------- HUD ----------
let shownScore = 0;
function hud() {
  if (!run) return;
  $('hSpare').innerHTML = run.mode === 'daily' ? '<span>Table ' + Math.min(5, run.ti + 1) + '/5</span>' : Array.from({ length: SPARE_MAX }, (_, i) => `<i class="${i < run.spare ? '' : 'gone'}"></i>`).join('');
  $('hSpareL').textContent = run.mode === 'daily' ? 'Daily Feast' : 'spare dishes';
  $('hSpare').setAttribute('aria-label', run.mode === 'daily' ? 'Daily Feast table' : `${run.spare} spare dishes`);
  $('hTable').textContent = `${run.mode === 'daily' ? '📅 Daily · ' : ''}Table ${run.ti + (phase === 'result' ? 0 : 1)} · ${clothName(run.table.mu)} cloth`;
  const m = run.mult(); $('hStreak').textContent = `🔥 Clean streak ×${m}`; $('hStreak').classList.toggle('hidden', run.streak === 0);
}

// ---------- flow ----------
function show(id, on) { $(id).classList.toggle('hidden', !on); }
function startRun(m) {
  SFX.init(); mode = m; closeModal();
  run = new Run(m, m === 'daily' ? LB.dailySeed() : (Math.random() * 1e9) >>> 0);
  state = 'playing'; show('title', false); show('hud', true); resize();
  newTable(); Ads.gameplayStart(); shownScore = 0; $('hScore').textContent = '0';
}
function newTable() {
  world = run.world; buildVisuals(world); phase = 'set'; setT = 0; relV = null; drag = null; charging = false;
  hud(); show('banner', false);
  if (run.ti > 0 || run.mode === 'daily') toast(`${clothName(run.table.mu)} tablecloth${run.table.mu >= 0.28 ? ', grippy!' : ''}`, 1500);
}
function accumulate(w) { const s = w.stats; agg.steps += s.steps; agg.nan += s.nan; agg.deep += s.deep; agg.maxPen = Math.max(agg.maxPen, s.maxPen); agg.eGain = Math.max(agg.eGain, s.eGain); agg.maxSpeed = Math.max(agg.maxSpeed, s.maxSpeed); }
function finishTable() {
  phase = 'result'; resT = 0; accumulate(world);
  const r = run.finish();
  for (const v of vis) {
    const b = v.b; if (b.state !== 'ok') continue;
    const p = new THREE.Vector3(b.x, TOP + b.h + 0.05, -b.y);
    floatAt(p, b.touched ? `+${b.v}` : `+${Math.round(b.v * 1.5)} Untouched!`, b.touched ? '' : 'gold');
  }
  if (r.clean) {
    banner('CLEAN!', `+${fmt(r.pts)}${r.untouched ? ` · ${r.untouched} untouched` : ''}${r.spareBack ? ' · +1 spare dish' : ''}`);
    SFX.win(); fx.burst('cf', new THREE.Vector3(0, TOP + 0.4, 0), RM ? 30 : 90, [0xffd25a, 0xff6b6b, 0x7ee0a1, 0x7ab8ff, 0xffffff], 1.4, 2.4);
    $('hStreak').classList.remove('bump'); void $('hStreak').offsetWidth; $('hStreak').classList.add('bump');
  } else {
    banner(`${r.broken} broken`, `+${fmt(r.pts)} · ${r.saved}/${r.total} saved`, true); SFX.fail();
  }
  if (!S.tut) { S.tut = 1; save(); }
  hud();
}
function afterResult() {
  show('banner', false);
  if (run.over) return gameOver();
  run.newTable(); newTable();
}
function toTitle() {
  state = 'title'; run = null; closeModal(); show('hud', false); show('banner', false); show('hand', false); show('title', true);
  demoTable(); resize(); titleInfo(); Ads.gameplayStop();
}
function demoTable() { world = new World(makeTable(5, 4242)); buildVisuals(world); phase = 'set'; setT = 0; }

function today() { return new Date().toISOString().slice(0, 10); }
function gameOver() {
  state = 'over'; Ads.gameplayStop(); show('hand', false);
  const score = run.score, daily = run.mode === 'daily', seed = LB.dailySeed();
  let newBest = false;
  if (daily) { if (score > (S.dBest[seed] || 0)) { S.dBest[seed] = score; newBest = true; } }
  else if (score > S.best) { S.best = score; newBest = score > 0; }
  S.cleans += run.cleans - (run.cleansSubmitted || 0); run.cleansSubmitted = run.cleans; S.runs++;
  const d = today(), y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  if (S.st.d !== d) { S.st.n = S.st.d === y ? S.st.n + 1 : 1; S.st.d = d; }
  save();
  const board = daily ? 'daily-' + seed : 'best';
  LB.submit(SLUG, board, score).then((r) => { if (r.rank && $('oRank')) $('oRank').textContent = `Global rank #${r.rank}`; });
  LB.submit(SLUG, 'cleans', S.cleans);
  const canRevive = !daily && !run.continued;
  openModal(`<h2>${daily ? 'Daily Feast served!' : "Dinner's over!"}</h2>
<div class="sbig">${fmt(score)}</div>
${newBest ? '<p><span class="newbest">New best!</span></p>' : `<p class="small">Best: ${fmt(daily ? (S.dBest[seed] || 0) : S.best)}</p>`}
<p><b>${daily ? 'Today' : rankOf(S.best)}</b> <span id="oRank" class="small"></span></p>
<div class="stats"><span>🍽 ${run.ti} table${run.ti === 1 ? "" : "s"}</span><span>✨ ${run.cleans} clean</span><span>🛡 ${run.saved} saved</span><span>💥 ${run.broken} broken</span></div>
<div class="acts">
<button id="oAgain" class="btn big green">${daily ? 'Try again' : 'Play again'}</button>
${canRevive ? '<button id="oAd" class="btn ad">▶ Watch ad: +2 spare dishes, keep going</button>' : ''}
<div class="row"><button id="oMenu" class="btn sm">Menu</button><button id="oLB" class="btn sm" aria-label="Leaderboards">🏆</button><button id="oShare" data-share class="btn sm">Share</button></div>
</div>
${!LB.name() ? '<p class="small">Pick a nickname to join the global board:</p><div class="nick"><input id="nick" maxlength="16" placeholder="Nickname" aria-label="Nickname"><button id="nickOk">Save</button></div>' + LB.privacyNote('margin:0 0 6px') : ''}`);
  if (newBest) { SFX.win(); fx.burst('cf', new THREE.Vector3(0, TOP + 0.5, 0), RM ? 30 : 120, [0xffd25a, 0xff6b6b, 0x7ee0a1, 0x7ab8ff], 1.6, 2.6); }
  $('oAgain').onclick = async () => { SFX.click(); closeModal(); if (!canRevive) await Ads.interstitial('retry'); startRun(mode); }; // one ad type per screen: no midgame when the rewarded continue is offered
  $('oMenu').onclick = () => { SFX.click(); closeModal(); toTitle(); }; // no midgame ad on a navigation button (CrazyGames ad rules)
  $('oLB').onclick = () => LB.openPanel(SLUG, boards(), { period: daily ? 'day' : 'week' });
  $('oShare').onclick = () => share(score, daily);
  if ($('oAd')) $('oAd').onclick = async () => {
    $('oAd').disabled = true; const ok = await Ads.reward('extra-spares');
    if (ok && run.revive()) { closeModal(); state = 'playing'; run.newTable(); newTable(); toast('+2 spare dishes. Keep going!'); Ads.gameplayStart(); }
    else $('oAd').disabled = false;
  };
  if ($('nickOk')) $('nickOk').onclick = () => {
    const n = LB.setName($('nick').value); if (n.length < 2) return;
    const nk = $('nickOk').parentElement, q = document.createElement('p'); q.className = 'small'; q.textContent = `Saved as ${n}!`;
    if (nk.previousElementSibling && nk.previousElementSibling.matches('p.small')) nk.previousElementSibling.remove();
    if (nk.nextElementSibling && nk.nextElementSibling.matches('.cz-pv')) nk.nextElementSibling.remove();
    nk.replaceWith(q); LB.submit(SLUG, board, score); LB.submit(SLUG, 'cleans', S.cleans);
  };
}
const boards = () => [{ id: 'best', label: 'Best dinner' }, { id: 'daily-' + LB.dailySeed(), label: 'Daily Feast' }, { id: 'cleans', label: 'Clean tables', format: (v) => fmt(v) + ' clean' }];
async function share(score, daily) {
  if (window.CZ_PORTAL) return;
  const text = `I scored ${fmt(score)} in One Yank Dinner${daily ? " (today's Daily Feast)" : ''}! 🍽️ Can you pull the tablecloth without breaking anything?`;
  try { if (navigator.share) { await navigator.share({ title: 'One Yank Dinner', text, url: PAGE }); return; } } catch (e) { return; }
  try { await navigator.clipboard.writeText(text + ' ' + PAGE); toast('Copied to clipboard!'); } catch (e) { toast('Could not copy. Share your score manually!'); }
}

// ---------- modals ----------
function openModal(html) { $('card').innerHTML = html; show('modal', true); const b = $('card').querySelector('button,input'); if (b) setTimeout(() => b.focus({ preventScroll: true }), 50); }
function closeModal() { show('modal', false); }
function how() {
  openModal(`<h2>How to play</h2><ul class="how">
<li><b>1</b><span>The dinner is set on a tablecloth that hangs over every edge.</span></li>
<li><b>2</b><span><b style="all:unset;font-weight:900">Swipe fast</b> in any direction to whip the cloth away. Keyboard: arrows aim, hold Space and release on the green.</span></li>
<li><b>3</b><span>Things near the side you pull toward slide the most, and tall candles and bottles tip. Pick your direction!</span></li>
<li><b>4</b><span>Everything still standing scores. A Clean table builds your streak and earns back a spare dish. Run out of spares and dinner's over.</span></li></ul>
<button id="hOk" class="btn green">Got it</button>`);
  $('hOk').onclick = () => { SFX.click(); closeModal(); if (state === 'paused') resume(); };
}
function settings(inGame) {
  let armed = false;
  const draw = () => {
    openModal(`<h2>${inGame ? 'Paused' : 'Settings'}</h2><div class="set">
<button id="sSnd"><span>🔊 Sound</span><span>${S.snd ? 'On' : 'Off'}</span></button>
<button id="sMus"><span>🎵 Music</span><span>${S.mus ? 'On' : 'Off'}</span></button>
${inGame ? '<button id="sHow"><span>❓ How to play</span><span>›</span></button>' : `<button id="sReset"><span>🗑 Reset progress</span><span>${armed ? 'Tap again to confirm' : '›'}</span></button>`}
</div><div class="acts">${inGame ? '<button id="sRes" class="btn green">Resume</button><button id="sMenu" class="btn sm">Quit to menu</button>' : '<button id="sRes" class="btn green">Done</button>'}</div>`);
    $('sSnd').onclick = () => { S.snd ^= 1; save(); SFX.set(!!S.snd, !!S.mus); SFX.click(); draw(); };
    $('sMus').onclick = () => { S.mus ^= 1; save(); SFX.init(); SFX.set(!!S.snd, !!S.mus); SFX.click(); draw(); };
    if ($('sHow')) $('sHow').onclick = () => how();
    if ($('sReset')) $('sReset').onclick = () => {
      if (!armed) { armed = true; draw(); return; }
      try { localStorage.removeItem('cozyplay.' + SLUG); } catch (e) { /* ignore */ }
      Object.assign(S, { best: 0, cleans: 0, runs: 0, dBest: {}, st: { d: '', n: 0 }, tut: 0 }); save(); titleInfo(); closeModal(); toast('Progress reset.');
    };
    $('sRes').onclick = () => { SFX.click(); closeModal(); if (inGame) resume(); };
    if ($('sMenu')) $('sMenu').onclick = () => { SFX.click(); toTitle(); };
  };
  draw();
}
function pause() { if (state !== 'playing') return; prevState = state; state = 'paused'; settings(true); }
function resume() { if (state === 'paused') state = 'playing'; }

function titleInfo() {
  $('tRank').textContent = rankOf(S.best);
  $('tBest').textContent = `Best ${fmt(S.best)}`;
  $('tStreak').textContent = S.st.n > 0 ? `🔥 ${S.st.n}-day streak` : '🔥 Start a streak today';
  dailyInfo();
}
function dailyInfo() {
  const n = new Date(), ms = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + 1) - n;
  const h = Math.floor(ms / 36e5), m = Math.floor(ms / 6e4) % 60, b = S.dBest[LB.dailySeed()];
  $('tDaily').textContent = `${b ? 'Your best ' + fmt(b) + ' · ' : ''}new in ${h}h ${m}m`;
}
setInterval(() => { if (state === 'title') dailyInfo(); }, 15000);

// ---------- input: swipe the cloth ----------
let basis = null;
function makeBasis() {
  const p = (x, y) => { pv.set(x, TOP, -y).project(cam); return [(pv.x + 1) / 2 * innerWidth, (1 - pv.y) / 2 * innerHeight]; };
  const c = p(0, 0), ex = p(1, 0), ey = p(0, 1);
  const a = ex[0] - c[0], b = ey[0] - c[0], cc = ex[1] - c[1], d = ey[1] - c[1], det = a * d - b * cc;
  basis = { a, b, c: cc, d, det };
}
const GAIN = 1.25;
function scr2world(dx, dy) { const B = basis; return [(B.d * dx - B.b * dy) / B.det * GAIN, (-B.c * dx + B.a * dy) / B.det * GAIN]; }
const canGrab = () => state === 'playing' && (phase === 'ready') && !charging && !relV && !drag;
cv.addEventListener('pointerdown', (e) => {
  SFX.init();
  if (!canGrab() || drag) return;
  cv.setPointerCapture(e.pointerId); makeBasis();
  drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, cx0: world.cx, cy0: world.cy, s: [[e.timeStamp, e.clientX, e.clientY]], q: [], last: e.timeStamp, moved: false, ended: false };
  show('hand', false);
});
cv.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (drag.ended) return;
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  for (const q of (evs.length ? evs : [e])) {
    drag.s.push([q.timeStamp, q.clientX, q.clientY]);
    const [wx, wy] = scr2world(q.clientX - drag.x0, q.clientY - drag.y0);
    drag.q.push([q.timeStamp, drag.cx0 + wx, drag.cy0 + wy]); // cloth path in pointer-event time
    if (Math.hypot(wx, wy) > 0.01 && !drag.moved) { drag.moved = true; phase = 'yank'; }
  }
  while (drag.s.length > 2 && drag.s[drag.s.length - 1][0] - drag.s[0][0] > 120) drag.s.shift();
});
function release(e) {
  if (!drag || drag.ended || (e && e.pointerId !== drag.id)) return;
  const s = drag.s, now = s[s.length - 1];
  let i = 0; while (i < s.length - 2 && now[0] - s[i][0] > 80) i++;
  const dt = (now[0] - s[i][0]) / 1000;
  let vx = 0, vy = 0;
  if (dt > 0.004) { const [wx, wy] = scr2world(now[1] - s[i][1], now[2] - s[i][2]); vx = wx / dt; vy = wy / dt; }
  let sp = Math.hypot(vx, vy);
  if (e && e.type === 'pointerup' && e.timeStamp - now[0] > 60) { vx = vy = 0; sp = 0; } // finger stopped before lifting
  if (sp > VCAP) { vx *= VCAP / sp; vy *= VCAP / sp; }
  drag.ended = true; drag.endTs = e ? e.timeStamp : now[0];
  if (sp < 0.35) { drag.relV = { vx: 0, vy: 0, stop: true }; }
  else { drag.relV = { vx, vy }; SFX.whoosh(Math.min(1, sp / VCAP)); agg.yanks++; }
  lastYank = { src: 'pointer', speed: +Math.min(sp, VCAP).toFixed(3), rawSpeed: +sp.toFixed(3), samples: s.length };
  if (phase === 'ready') phase = 'yank';
}
cv.addEventListener('pointerup', release);
cv.addEventListener('pointercancel', release);
cv.addEventListener('contextmenu', (e) => e.preventDefault());

// keyboard: arrows choose a screen direction, hold Space/Enter to wind up, release to yank
const arrow = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[-0.035, 0], [0.035, 0], [0.035, 0.24], [0.09, 0.24], [0, 0.36], [-0.09, 0.24], [-0.035, 0.24]].map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd25a, transparent: true, opacity: 0.85, depthTest: false }));
arrow.renderOrder = 5; arrow.visible = false; scene.add(arrow);
function keyWorldDir() { makeBasis(); const [x, y] = scr2world(Math.cos(keyDir), Math.sin(keyDir)); const l = Math.hypot(x, y) || 1; return [x / l, y / l]; }
addEventListener('keydown', (e) => {
  if (e.target && e.target.tagName === 'INPUT') return;
  const k = e.key;
  if (k === 'Escape' || k === 'p' || k === 'P') { if (document.getElementById('cozy-lb')) return; if (state === 'playing') { e.preventDefault(); pause(); } else if (state === 'paused') { closeModal(); resume(); } return; }
  if (state !== 'playing') return;
  // WASD by key position (e.code), so AZERTY players use ZQSD and other layouts work too; arrows as before
  const c = e.code;
  const turn = k === 'ArrowLeft' || c === 'KeyA' ? 1 : k === 'ArrowRight' || c === 'KeyD' ? -1 : 0;
  if (turn) { kb = true; keyDir += turn * Math.PI / 12; e.preventDefault(); return; }
  if (k === 'ArrowDown' || c === 'KeyS') { kb = true; keyDir = Math.PI / 2; e.preventDefault(); return; }
  if (k === 'ArrowUp' || c === 'KeyW') { kb = true; keyDir = -Math.PI / 2; e.preventDefault(); return; }
  if ((k === ' ' || k === 'Enter') && !e.repeat) {
    if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
    e.preventDefault(); SFX.init();
    if (canGrab() && !drag) { kb = true; charging = true; chargeT = 0; show('meter', true); show('hand', false); }
  }
});
addEventListener('keyup', (e) => {
  if ((e.key === ' ' || e.key === 'Enter') && charging) {
    e.preventDefault(); charging = false; show('meter', false);
    const m = meterVal(), [dx, dy] = keyWorldDir(), sp = m * VCAP;
    relV = { vx: dx * sp, vy: dy * sp }; if (sp < 0.35) relV.stop = true; else { SFX.whoosh(m); agg.yanks++; }
    lastYank = { src: 'key', speed: +sp.toFixed(3), meter: +m.toFixed(3) };
    phase = 'yank';
  }
});
const meterVal = () => { const u = (chargeT / 0.9) % 2; return u < 1 ? u : 2 - u; };

// ---------- main loop ----------
let last = performance.now();
function step(dtReal) {
  const dt = dtReal * speedMul;
  T += dtReal; room.update(T, dtReal);
  if (state === 'title') {
    orbit = Math.sin(T * 0.12) * 0.35; camBase = fitCamera(cam, innerWidth / innerHeight, orbit, 1.08);
    setT += dtReal; vis.forEach((v) => placeItem(v, dtReal)); cloth.update(T, 0);
  }
  if (state === 'playing') {
    if (phase === 'set') {
      setT += dt; vis.forEach((v) => placeItem(v, dt));
      if (setT > 0.6 + vis.length * 0.08) { phase = 'ready'; vis.forEach((v) => { v.landed = true; }); if (!S.tut) show('hand', true); }
    } else if (phase === 'ready' || phase === 'yank') {
      if (charging) { chargeT += dt; $('meter').firstElementChild.style.width = (meterVal() * 100).toFixed(1) + '%'; }
      simulate(dt);
    } else if (phase === 'result') {
      resT += dt; if (resT > 2.0) afterResult();
    }
    if (phase !== 'set') vis.forEach((v) => placeItem(v, dt));
    updateFalls(dt);
    const showArrow = kb && phase === 'ready' && !drag;
    arrow.visible = showArrow;
    if (showArrow) { const [dx, dy] = keyWorldDir(); arrow.position.set(0, TOP + 0.02, 0); arrow.rotation.y = Math.atan2(-dx, dy); arrow.material.opacity = 0.55 + Math.sin(T * 6) * 0.3; }
    // score counter tween
    if (run && shownScore !== run.score) { shownScore += Math.max(1, (run.score - shownScore) * Math.min(1, dt * 6)); if (shownScore > run.score) shownScore = run.score; $('hScore').textContent = fmt(shownScore); }
  }
  for (const d of decals) { if (d.userData.grow < 1) { d.userData.grow = Math.min(1, d.userData.grow + dt * 2); d.scale.setScalar(0.1 + d.userData.grow * 0.9); } }
  fx.update(dt);
  if (camBase && state !== 'title') {
    cam.position.copy(camBase.pos);
    if (shake > 0) { shake = Math.max(0, shake - dtReal * 2.5); cam.position.x += (Math.random() - 0.5) * shake * 0.03; cam.position.y += (Math.random() - 0.5) * shake * 0.03; }
    cam.lookAt(camBase.tgt);
  }
}
function stepFor(t, cvx, cvy) {
  world.cvx = cvx; world.cvy = cvy; acc += t; let n = 0;
  while (acc >= DT && n < 4000) { world.step(); acc -= DT; n++; }
}
function simulate(dt) {
  if (!world) return;
  // While dragging, the cloth follows the finger path in pointer-event time (frame-rate independent): physics advances
  // by each event's time delta. Otherwise the cloth keeps the release velocity (or rests).
  let cvx = 0, cvy = 0;
  if (drag) {
    let any = false;
    for (const [ts, tx, ty] of drag.q) {
      const et = clamp((ts - drag.last) / 1000, 0, 0.1) * speedMul; drag.last = ts;
      if (et <= 0) continue;
      let vx = (tx - world.cx) / et, vy = (ty - world.cy) / et; const s = Math.hypot(vx, vy);
      if (s > VCAP) { vx *= VCAP / s; vy *= VCAP / s; }
      stepFor(et, vx, vy); cvx = vx; cvy = vy; any = true;
    }
    drag.q.length = 0;
    if (drag.ended) {
      const et = clamp((drag.endTs - drag.last) / 1000, 0, 0.1) * speedMul;
      if (et > 0) stepFor(et, 0, 0);
      relV = drag.relV; drag = null; if (phase === 'ready') phase = 'yank';
    } else if (!any) stepFor(dt, 0, 0); // finger resting: the cloth rests too
  } else {
    if (relV && !relV.stop) { cvx = relV.vx; cvy = relV.vy; }
    const active = (relV && !relV.stop && world.clothOn) || !world.atRest();
    if (active) stepFor(dt, cvx, cvy); else acc = 0;
  }
  for (const ev of world.events) {
    if (ev.type === 'fall') startFall(ev);
    else if (ev.type === 'topple') { SFX.clatter(); spill(ev.b); const v = vis.find((q) => q.b === ev.b); if (v) floatAt(new THREE.Vector3(ev.b.x, TOP + 0.2, -ev.b.y), 'Toppled!', 'bad'); }
    else if (ev.type === 'hit' && T - lastHit > 0.05) { lastHit = T; SFX.clink(0.8 + Math.random() * 0.5, Math.min(0.35, ev.j * 0.4)); }
    else if (ev.type === 'wobble') SFX.ring(1 + (ev.b.id % 4) * 0.12);
  }
  world.events.length = 0;
  // cloth visuals
  cloth.cx = world.cx; cloth.cy = world.cy;
  if (!world.clothOn) { cloth.off += dt; cloth.cx += cvx * cloth.off * 0.4; cloth.cy += cvy * cloth.off * 0.4; }
  cloth.update(T, Math.hypot(cvx, cvy));
  if (cloth.off > 0.6) { cloth.mesh.material.opacity = Math.max(0, 1 - (cloth.off - 0.6) * 2.5); cloth.mesh.visible = cloth.mesh.material.opacity > 0; }
  // end of a yank
  if (!drag && relV && world.atRest()) {
    if (world.clothOn && (relV.stop || !world.clothOn)) { relV = null; phase = 'ready'; }
    else if (!world.clothOn && !falling.length) finishTable();
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (document.hidden || adPause) return;
  if (state === 'paused') { R.render(scene, cam); return; }
  step(dt);
  R.render(scene, cam);
}

// ---------- boot ----------
SFX.set(!!S.snd, !!S.mus);
Ads.init({ onPause: () => { adPause = true; }, onResume: () => { adPause = false; last = performance.now(); }, onMute: () => SFX.mute(true), onUnmute: () => SFX.mute(false) });
$('bPlay').onclick = () => { SFX.init(); SFX.click(); startRun('party'); };
$('bDaily').onclick = () => { SFX.init(); SFX.click(); startRun('daily'); toast("Today's Daily Feast: same 5 tables for everyone!"); };
$('bLB1').onclick = () => { SFX.init(); SFX.click(); LB.openPanel(SLUG, boards()); };
$('bHow1').onclick = () => { SFX.init(); SFX.click(); how(); };
$('bSet1').onclick = () => { SFX.init(); SFX.click(); settings(false); };
$('bPause').onclick = () => { SFX.click(); pause(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'playing') pause(); });

demoTable(); resize();
$('lbar').style.width = '100%';
setTimeout(() => { show('load', false); state = 'title'; show('title', true); titleInfo(); resize(); }, 500);
requestAnimationFrame(frame);

window.__game = {
  get state() { return state; }, get phase() { return phase; }, get mode() { return mode; }, get keyDir() { return +keyDir.toFixed(4); },
  start() { startRun('party'); }, startDaily() { startRun('daily'); },
  yank(dir, speed) {
    if (state !== 'playing' || phase !== 'ready') return false;
    const s = Math.min(VCAP, speed);
    relV = { vx: Math.sin(dir) * s, vy: -Math.cos(dir) * s }; if (s < 0.35) relV.stop = true; else agg.yanks++;
    phase = 'yank'; SFX.whoosh(s / VCAP); return true;
  },
  info() {
    return { state, phase, mode, score: run ? run.score : 0, spare: run ? run.spare : null, table: run ? run.ti : null, t: run ? run.table.t : null, mu: run ? run.table.mu : null,
      clothOn: world ? world.clothOn : null, lastYank, cloth: world ? [world.cx, world.cy] : null, falling: falling.length,
      bodies: world ? world.bodies.map((b) => ({ kind: b.kind, state: b.state, x: +b.x.toFixed(4), y: +b.y.toFixed(4), touched: b.touched })) : [], best: S.best, dBest: S.dBest[LB.dailySeed()] || 0, over: run ? run.over : null, log: run ? run.log : [] };
  },
  physStats() { const w = world ? world.stats : {}; return { yanks: agg.yanks, steps: agg.steps + (w.steps || 0), nan: agg.nan + (w.nan || 0), deep: agg.deep + (w.deep || 0), maxPen: Math.max(agg.maxPen, w.maxPen || 0), eGain: Math.max(agg.eGain, w.eGain || 0), maxSpeed: Math.max(agg.maxSpeed, w.maxSpeed || 0) }; },
  debugLose() { if (!run) return; run.over = true; if (state === 'paused') closeModal(); gameOver(); },
  fast(n) { speedMul = n == null ? 1 : Math.max(0, n); },
};
