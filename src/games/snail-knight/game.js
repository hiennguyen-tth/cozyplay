/* Snail Knight: The Long Way. CozyPlay. Rendering/UI/input/save; rules live in logic.js (pure, seeded).
 * QA hook (window.__game). Always present: state, start(), startDaily(), info() (read-only).
 * Only with ?debug=1 on localhost/127.0.0.1 and never in portal builds: timeScale (otherwise fixed at 1), choose(i),
 * tap(), debugDist(m), debugCoins(n). Using debugDist/debugCoins marks the save (sv.dbg) and stops all leaderboard
 * submits for it. The tests drive the game with real clicks/keys:
 *   state    'loading'|'title'|'playing'|'event'|'paused'|'won'|'lost'   (won/lost = Daily Road finished/fainted)
 *   start()  skip title, ride the main road;  startDaily()  start/resume today's Daily Road
 *   info()   {mode, dist, stop, lv, coins, hp, gear, card options, ...}
 *   choose(i) press option i of the open card (same code path as a click);  tap() timing-ring tap
 *   debugDist(m) teleport the main road to distance m (new leg);  debugCoins(n);  timeScale (speed-up for tests)
 */
import * as THREE from 'three';
import { Ads } from '../_shared/ads.js';
import { LB } from '../_shared/leaderboard.js';
import * as L from './logic.js';
import { createWorld, buildFoe, buildFriend, buildMark, roadX, roadY } from './world.js';
import { buildHero } from './hero.js';
import { A, unlock, SFX, music, setMuted } from './audio.js';

const SLUG = 'snail-knight', URL_ = 'https://cozyplay-games.pages.dev/snail-knight/', KEY = 'cozyplay.' + SLUG;
const $ = (q) => document.querySelector(q);
const AUTO_T = 9, AUTO_FAST = 1.6;
const SLOT_E = { lance: '🗡️', shell: '🐚', helm: '⛑️', lantern: '🏮', bags: '👜' };
const RANKS = [['Squire', 0], ['Knight-Errant', 1000], ['Banneret', 3000], ['Paladin', 10000], ['Legend of the Long Way', 30000]];
const TIERS = [['Bronze', 1], ['Silver', 220], ['Gold', 360], ['Platinum', 520], ['Diamond', 700]];
const fmtD = (m) => (m < 1000 ? Math.floor(m) + ' m' : (m / 1000).toFixed(m < 1e4 ? 2 : 1) + ' km');
const fmtN = (v) => Math.floor(v).toLocaleString('en-US');
const fmtT = (s) => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h} h ${m} min` : m ? `${m} min` : `${s} s`; };
const day = () => Math.floor(Date.now() / 864e5);
// Debug helpers exist only on a local dev server with ?debug=1, never in portal builds (CZ_PORTAL) or on the website.
const DEBUG = !window.CZ_PORTAL && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]debug=1(&|$)/.test(location.search);
let dbgUsed = false; // once a cheat helper (debugDist/debugCoins) is used, nothing is sent to the leaderboards
const submit = (b, v) => (dbgUsed || sv.dbg ? Promise.resolve({ ok: false }) : LB.submit(SLUG, b, v));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- save ----------
const ld = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const sv = Object.assign({ st: null, t: 0, set: { sfx: 1, mus: 0, auto: 0, rm: 0 }, daily: {}, pil: {}, paints: [], paint: -1, streak: { n: 0, last: 0 }, tut: 0, esp: 0, best: 0 }, ld());
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch (e) { /* storage unavailable */ } };
if (!sv.st) sv.st = L.newGame((Math.random() * 4294967296) >>> 0);
let st = sv.st;
A.sfx = !!sv.set.sfx; A.music = !!sv.set.mus;
const RM = () => !!sv.set.rm || matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- world ----------
const canvas = $('#c');
const W = createWorld(canvas);
let state = 'loading';
if (!W) { $('#load').hidden = true; $('#nogl').hidden = false; state = 'nogl'; throw new Error('WebGL unavailable'); }
const hero = buildHero();
W.scene.add(hero.root);
W.setBiomeFn((d) => L.biomeAt(cur(), d));
let mode = 'main', dst = null;
const isTrip = () => mode === 'daily' || mode === 'pil';
const cur = () => (isTrip() && dst ? dst : st);
hero.setGear(st.gear);

// ---------- UI helpers ----------
let tok = 0; // invalidates scheduled callbacks when the flow is interrupted
// Interstitials: only right after an explicit player action, never after an auto-pick, and at most one per 3 min
// from this game (the CrazyGames adapter also enforces its own minimum gap).
let lastBreak = 0;
async function breakAd(name, byPlayer) { if (!byPlayer || Date.now() - lastBreak < 180000) return; lastBreak = Date.now(); await Ads.interstitial(name); }
const later = (ms, fn) => { const k = tok; setTimeout(() => { if (k === tok) fn(); }, ms / (G.timeScale || 1)); };
function toast(t) { const d = document.createElement('div'); d.className = 'tst'; d.textContent = t; $('#toast').appendChild(d); setTimeout(() => d.remove(), 3000); }
function banner(big, small) { const b = $('#banner'); b.hidden = true; void b.offsetWidth; b.innerHTML = `<b>${esc(big)}</b>${small ? `<small>${esc(small)}</small>` : ''}`; b.hidden = false; clearTimeout(banner.t); banner.t = setTimeout(() => (b.hidden = true), 2600); }
const v3 = new THREE.Vector3();
function scr(p) { v3.copy(p).project(W.camera); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight, v3.z < 1]; }
function float(text, cls = '', p = null, dy = 0) {
  const [x, y] = scr(p || v3.copy(hero.root.position).setY(hero.root.position.y + 2.4));
  const d = document.createElement('div'); d.className = 'fl ' + cls; d.textContent = text;
  d.style.left = x + 'px'; d.style.top = (y + dy) + 'px'; $('#floats').appendChild(d); setTimeout(() => d.remove(), 1400);
}
function coinsFly(n) {
  const [x, y] = scr(v3.copy(hero.root.position).setY(hero.root.position.y + 1.5)), r = $('#coinPill').getBoundingClientRect();
  for (let i = 0; i < Math.min(8, 2 + n / 6); i++) {
    const c = document.createElement('div'); c.className = 'fc'; c.style.left = (x + (Math.random() - 0.5) * 50) + 'px'; c.style.top = (y + (Math.random() - 0.5) * 30) + 'px';
    $('#floats').appendChild(c);
    setTimeout(() => { c.style.transform = `translate(${r.left + 14 - parseFloat(c.style.left)}px,${r.top + 12 - parseFloat(c.style.top)}px) scale(.7)`; c.style.opacity = 0.3; }, 30 + i * 50);
    setTimeout(() => { c.remove(); $('#coinPill').classList.remove('bump'); void $('#coinPill').offsetWidth; $('#coinPill').classList.add('bump'); }, 760 + i * 50);
  }
}
let bubbleAt = null;
function bubble(text, obj, ms = 2600) { const b = $('#bubble'); b.textContent = text; b.hidden = false; bubbleAt = obj; clearTimeout(bubble.t); bubble.t = setTimeout(() => { b.hidden = true; bubbleAt = null; }, ms); }
let hintEl = null;
function hint(el) { hintEl = el; $('#hint').hidden = !el; }
function modal(html, onClose) {
  const m = $('#modal'), p = m.querySelector('.panel'); p.innerHTML = html; m.hidden = false; m._onClose = onClose;
  const x = p.querySelector('.x'); if (x) x.onclick = closeModal;
  const f = p.querySelector('button'); if (f) f.focus({ preventScroll: true });
  return p;
}
function closeModal() { const m = $('#modal'); if (m.hidden) return; m.hidden = true; const f = m._onClose; m._onClose = null; if (f) f(); }
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' && !$('#modal')._sticky) closeModal(); });

// ---------- HUD ----------
const gearBar = $('#gearBar');
gearBar.innerHTML = L.SLOTS.map((s) => `<button class="gs" data-slot="${s}" aria-label="${L.SLOT_N[s]}"></button>`).join('');
gearBar.querySelectorAll('.gs').forEach((b) => (b.onclick = () => { SFX.click(); gearInfo(b.dataset.slot); }));
function hud() {
  const c = cur(), S = L.stats(c);
  $('#hpB').style.width = Math.max(0, (c.hp / S.hp) * 100) + '%';
  $('#hpT').textContent = Math.max(0, Math.ceil(c.hp));
  $('#coinT').textContent = fmtN(isTrip() ? c.score : c.coins);
  $('#distT').textContent = isTrip() ? `Stop ${Math.min(L.seqLen(c), L.dailyStopNo(c))}/${L.seqLen(c)}` : fmtD(c.dist);
  const B = L.BIOMES[L.biomeAt(c, c.dist)];
  $('#biomeT').textContent = `${B.e} ${B.n} · Zone ${L.zone(c)}`;
  $('#lvT').textContent = c.lv; $('#xpB').style.width = (isTrip() ? 100 : (c.xp / L.xpNeed(c.lv)) * 100) + '%';
  const bf = [];
  if (c.buff.bless > 0) bf.push('✨ Blessed ' + c.buff.bless); if (c.buff.stew > 0) bf.push('🍲 Stew ' + c.buff.stew); if (c.buff.bard > 0) bf.push('🎵 Song ' + c.buff.bard);
  if (mode === 'main' && espLeft() > 0) bf.push('☕ 2× ' + Math.ceil(espLeft() / 60) + ' min');
  $('#buffT').hidden = !bf.length; $('#buffT').textContent = bf.join(' · ');
  gearBar.querySelectorAll('.gs').forEach((b) => {
    const it = c.gear[b.dataset.slot];
    b.textContent = it && it.k < 0 ? '🌿' : SLOT_E[b.dataset.slot];
    b.classList.toggle('empty', !it); b.style.setProperty('--rc', it ? L.RAR[it.r][1] : '#d8cfc0');
  });
  $('#bEsp').hidden = isTrip();
  $('#bCamp').hidden = isTrip();
  const e = espLeft(); $('#bEsp').classList.toggle('on', e > 0);
  $('#bEsp').querySelector('small').textContent = e > 0 ? Math.ceil(e / 60) + ' min' : '▶ 2× speed';
}
const espLeft = () => Math.max(0, (sv.esp - Date.now()) / 1000);
function gearInfo(slot) {
  const it = cur().gear[slot];
  modal(`<h2>${SLOT_E[slot]} ${L.SLOT_N[slot]}<button class="x" aria-label="Close">✕</button></h2>` + (it ? `<p style="color:${L.RAR[it.r][1]};-webkit-text-stroke:.4px #3b2a1e;font-size:20px">${esc(it.n)}</p><p>${L.RAR[it.r][0]} · item level ${it.l}</p><p>+${it.v} ${L.STAT_N[slot]}</p>` : `<p>Nothing equipped yet. Win fights and open chests to find ${L.SLOT_N[slot].toLowerCase()}.</p>`) +
    `<p class="sm">Every piece of gear shows on Sir Shelby or his snail.</p>`, () => resumeFromModal());
  pauseForModal();
}

// ---------- flow ----------
let ev = null, evAuto = 0, paused = false, adPause = false, napT = 0;
function setState(s) { state = s; }
function showHud(on) { $('#hud').hidden = !on; }
function startMain() {
  unlock(); tok++; playT = 0; closeModal(); $('#title').hidden = true; mode = 'main'; dst = null;
  W.setBiomeFn((d) => L.biomeAt(st, d)); W.refreshAll(); W.clearActors(); actorOf.clear(); markOf.clear();
  hero.setGear(st.gear); showHud(true); setState('playing'); Ads.gameplayStart();
  applyAway(true);
  if (!sv.tut) { later(700, () => bubble('Onward! …slowly.', hero.root, 2400)); }
  hud();
}
// v2.1 Weekly Pilgrimage: same trip machinery as the Daily Road (loaner kit, treasure score, choice log + replay on
// reload), 16 stops to the week's shrine. Reaching the shrine the first time in a week earns that week's shell paint
// (cosmetic only: never affects stats; trips use the loaner kit). Board pilgrim-<week>. No streak (the streak is daily).
const week = () => Math.floor((day() + 3) / 7);
const PAINTS = [['Meadow', 0x8fd16b, 0x3f8a3a], ['Sunset', 0xffa25a, 0xc8453c], ['Lilac', 0xc9a7ff, 0x6d4fb3], ['Sea glass', 0x86e0d3, 0x2f8f8a], ['Honey', 0xffd36a, 0xb07a1e], ['Rosebud', 0xff9ec7, 0xb0406f], ['Moonstone', 0xdfe6f0, 0x6a7a90], ['Ember', 0xff7a4d, 0x5a2a2a]];
const paintOf = (w) => w % PAINTS.length, shrineOf = (w) => L.SHRINES[w % L.SHRINES.length];
const trip = () => (mode === 'pil' ? sv.pil : sv.daily);
const applyPaint = () => hero.setPaint && hero.setPaint(sv.paint >= 0 && sv.paints.includes(sv.paint) ? PAINTS[sv.paint].slice(1) : null);
function startPilgrim() { startDaily(true); }
function startDaily(pil) {
  unlock(); tok++; playT = 0; closeModal(); $('#title').hidden = true;
  const seed = pil ? week() : LB.dailySeed(), key = pil ? 'pil' : 'daily';
  if (sv[key].seed !== seed) sv[key] = { seed, best: 0, runs: 0, log: null };
  const T = sv[key];
  if (T.log && T.log.length && !T.fin) dst = pil ? L.replayPilgrim(seed, T.log) : L.replayDaily(seed, T.log);
  else { dst = pil ? L.newPilgrim(seed) : L.newDaily(seed); T.log = []; T.fin = 0; T.runs++; }
  persist();
  mode = pil ? 'pil' : 'daily'; W.setBiomeFn((d) => L.biomeAt(dst, d)); W.refreshAll(); W.clearActors(); actorOf.clear(); markOf.clear();
  if (pil) {
    hero.setGear(dst.gear); showHud(true); hud(); Ads.gameplayStart();
    if (!T.seen) {
      T.seen = 1; persist(); setState('paused');
      modal(`<h2>🏔 Weekly Pilgrimage</h2><p>This week everyone rides the same 16 stops to the <b>Shrine of the ${shrineOf(seed)}</b>.</p><ul class="how"><li>Same loaner kit and rules as the Daily Road: your treasure is your score, fainting ends the trip.</li><li>Reach the shrine to earn this week's shell paint: <b>${PAINTS[paintOf(seed)][0]}</b> (looks only).</li><li>Ride as often as you like this week. A new road every Monday (UTC).</li></ul><button class="pbtn" id="dGo">Set off!</button>`, () => setState('playing'));
      $('#dGo').onclick = closeModal;
    } else setState('playing');
    return;
  }
  hero.setGear(dst.gear); showHud(true); hud(); Ads.gameplayStart();
  if (!sv.daily.seen) {
    sv.daily.seen = 1; persist(); setState('paused');
    modal(`<h2>☀ Daily Road</h2><p>Everyone in the world rides the same 12 stops today.</p><ul class="how"><li>Sir Shelby gets a fixed loaner kit, so upgrades from your main road don't count.</li><li>Your score is the treasure you carry to the end. Bribes and offerings are paid from it.</li><li>Perfect timing taps give +25% treasure. Fainting ends the run.</li><li>Ride as often as you like: your best run counts. New road at 00:00 UTC.</li></ul><button class="pbtn" id="dGo">Let's ride!</button>`, () => setState('playing'));
    $('#dGo').onclick = closeModal;
  } else setState('playing');
}
function toTitle() {
  tok++; closeModal(); closeCard(); hint(null); $('#ring').hidden = true;
  if (mode === 'main') { sv.t = Date.now(); submit('distance', Math.floor(st.dist)); }
  mode = 'main'; dst = null; W.setBiomeFn((d) => L.biomeAt(st, d)); W.refreshAll(); W.clearActors(); actorOf.clear(); markOf.clear(); hero.setGear(st.gear); hero.play(null);
  showHud(false); setState('title'); Ads.gameplayStop(); titleS = st.dist; persist(); refreshTitle(); $('#title').hidden = false;
}
function pauseForModal() { if (state === 'playing' || state === 'event') { paused = true; } }
function resumeFromModal() { paused = false; if (ev) ev.t = 0; } // a fresh auto-pick timer after Camp/Atlas/etc.

// offline / away progress for the main road
function applyAway(atStart) {
  if (!sv.t) { sv.t = Date.now(); return null; }
  const el = (Date.now() - sv.t) / 1000;
  sv.t = Date.now();
  if (el < 60) return null;
  tok++; closeCard(); hint(null); $('#ring').hidden = true;
  if (st.pend) { const it = st.pend; st.pend = null; if (L.better(st, it)) L.equip(st, it); else L.sell(st, it); }
  const sum = L.offline(st, el);
  persist(); hero.setGear(st.gear); W.refreshAll(); W.clearActors(); actorOf.clear(); markOf.clear();
  if (state === 'playing' || state === 'event' || atStart) setState('playing');
  showAway(sum);
  return sum;
}
function showAway(sum) {
  const items = sum.items.slice(-4).map((it) => `<span style="color:${L.RAR[it.r][1]};-webkit-text-stroke:.3px #3b2a1e">${SLOT_E[it.s]} ${esc(it.n)}</span>`).join('<br>');
  const disc = [...sum.biomes.map((b) => L.BIOMES.find((x) => x.id === b).e + ' ' + L.BIOMES.find((x) => x.id === b).n), ...sum.marks.map((m) => '🗺️ ' + L.MARKS[m])];
  const capNote = sum.elapsed > sum.capped ? `<p class="sm">Away ${fmtT(sum.elapsed)}, capped at ${fmtT(sum.capped)}. A bigger Campfire raises the cap.</p>` : '';
  pauseForModal();
  const p = modal(`<h2>📜 While you were away…</h2><p>Sir Shelby kept riding for ${fmtT(sum.capped)} at ${Math.round(sum.eff * 100)}% pace.</p>${capNote}
    <div class="stats"><div class="st">Road<b>+${fmtD(sum.dist)}</b></div><div class="st">Coins<b id="awC">+${fmtN(sum.coins)}</b></div><div class="st">XP<b id="awX">+${fmtN(sum.xp)}</b></div><div class="st">Fights<b>${sum.wins} won · ${sum.loss} lost</b></div></div>
    ${sum.lv ? `<p>⭐ ${sum.lv} level${sum.lv > 1 ? 's' : ''} gained!</p>` : ''}${sum.faint ? `<p>💤 Fainted ${sum.faint}× and napped it off.</p>` : ''}
    ${items ? `<p>New gear equipped:<br>${items}</p>` : ''}${disc.length ? `<p>New in the Atlas: ${disc.map(esc).join(', ')}</p>` : ''}
    ${sum.coins + sum.xp > 0 ? '<button class="pbtn ad" id="awAd">▶ Watch ad: double coins &amp; XP</button>' : ''}<button class="pbtn" id="awOk">Collect</button>`, () => { resumeFromModal(); hud(); refreshTitle(); });
  const ad = p.querySelector('#awAd');
  if (ad) ad.onclick = async () => {
    ad.disabled = true;
    const ok = await Ads.reward('offline-double');
    if (ok) { st.coins += sum.coins; const n = sum.xp; st.xp += n; while (st.xp >= L.xpNeed(st.lv)) { st.xp -= L.xpNeed(st.lv); st.lv++; } $('#awC').textContent = '+' + fmtN(sum.coins * 2); $('#awX').textContent = '+' + fmtN(sum.xp * 2); SFX.coin(); persist(); ad.textContent = 'Doubled!'; }
    else ad.disabled = false;
  };
  p.querySelector('#awOk').onclick = () => { SFX.coin(); closeModal(); };
}

// ---------- actors ----------
const actorOf = new Map(), markOf = new Map();
function syncActors() {
  const c = cur();
  for (let i = c.si; i < c.stops.length; i++) {
    const s = c.stops[i];
    if (s.d - c.dist > 85) break;
    if (actorOf.has(s)) continue;
    let o, side = 0, ds = 2.7;
    if (s.t === 'foe') o = buildFoe(s.id);
    else if (s.t === 'fork') { o = buildFriend('fork', s.routes); side = 2.3; ds = 1.2; }
    else { o = buildFriend(s.t); side = s.t === 'inn' ? -7.5 : s.t === 'chest' ? 0 : s.t === 'bard' ? 1.9 : 2.6; ds = s.t === 'inn' ? 6 : s.t === 'chest' ? 2.3 : 2.2; }
    W.addActor(o, s.d + ds, side, s.t === 'foe' ? 'foe' : 'friend');
    actorOf.set(s, o);
  }
  for (const m of c.marks || []) {
    if (markOf.has(m) || m.d - c.dist > 130 || m.d < c.dist - 40) continue;
    const o = buildMark(m.id); W.addActor(o, m.d, m.side * 15, 'mark'); markOf.set(m, o);
  }
  for (const [s, o] of actorOf) if (s.d < c.dist - 40) { actorOf.delete(s); W.removeActor(o); }
  for (const [m, o] of markOf) if (m.d < c.dist - 45) markOf.delete(m);
}

// ---------- cards ----------
const card = $('#card'), cin = card.querySelector('.cin');
function closeCard() { card.hidden = true; ev = null; }
function optBtn(o) { return `<button class="opt ${o.cls || ''}" data-i="${o.i}" ${o.dis ? 'disabled' : ''} aria-label="${esc(o.aria || o.b)}"><span class="i">${o.e}</span><b>${esc(o.b)}</b>${o.s ? `<small>${o.s}</small>` : ''}</button>`; }
function pct(v) { const p = Math.round(v * 100); return `<span class="odds ${p < 50 ? 'lo' : ''}">${p}% win</span>`; }
function openStop(s) {
  const c = cur(); tok++;
  setState('event'); ev = { s, opts: [], t: 0 };
  const scripted = !!s.script && mode === 'main';
  evAuto = scripted ? Infinity : sv.set.auto ? AUTO_FAST : AUTO_T;
  let head = '', opts = [], body = '';
  const rec = L.autoPick(c, s);
  const pool = isTrip() ? c.score : c.coins, cn = isTrip() ? 'treasure' : '🪙';
  if (s.t === 'foe') {
    const f = L.FOES[s.id], o = L.odds(c, s), P = Math.round(L.foePow(c, s));
    head = `<div class="ch"><span class="em">${f.e}</span><div><h3>${esc(f.n)}${s.boss ? ' (boss)' : ''}</h3><p>Power ${P} · you: ATK ${L.stats(c).atk} / DEF ${L.stats(c).def}</p></div></div>`;
    body = f.tr ? `<div class="trs"><span class="tr"><b>${L.TRAITS[f.tr][0]}</b> ${L.TRAITS[f.tr][1]}</span></div>` : '';
    opts = [
      { k: 'charge', e: '⚔️', b: 'Charge', s: pct(o.charge) + '<br>full loot' },
      { k: 'shell', e: '🛡️', b: 'Shell-up', s: pct(o.shell) + '<br>60% loot, half hurt' },
      { k: 'bribe', e: '🪙', b: 'Bribe', s: o.cost < 0 ? 'refuses!' : `${o.cost} ${cn}<br>safe, no loot`, dis: o.cost < 0 || pool < o.cost },
    ];
    const a = actorOf.get(s); if (a) bubble(f.l, a, 3200);
  } else if (s.t === 'fork') {
    head = `<div class="ch"><span class="em">🪧</span><div><h3>A fork in the road</h3><p>Pick the next leg. Each sign shows where it leads.</p></div></div>`;
    opts = s.routes.map((r, i) => { const B = L.BIOMES[r.b]; const nw = !st.atlas.b[B.id] && mode === 'main'; return { k: i, e: B.e, b: B.n, cls: 'sp', s: `<span class="dg">${'💀'.repeat(r.d + 1)}</span> ${L.ROUTE_D[r.d][2]}<br>${L.LOOTS[r.loot][0]} ${L.LOOTS[r.loot][1]}${nw ? '<span class="new">NEW</span>' : ''}`, aria: `${B.n}, ${L.ROUTE_D[r.d][2]} road, ${L.LOOTS[r.loot][1]}` }; });
  } else if (s.t === 'chest') {
    head = `<div class="ch"><span class="em">🎁</span><div><h3>Roadside chest</h3><p>Tap when the rings meet for a bigger haul.</p></div></div>`;
    opts = [{ k: 'open', e: '🗝️', b: 'Open it', s: 'coins + maybe gear' }];
  } else if (s.t === 'shrine') {
    head = `<div class="ch"><span class="em">⛩️</span><div><h3>Wayside shrine</h3><p>A quiet spot to rest your shell.</p></div></div>`;
    opts = [{ k: 'pray', e: '🙏', b: 'Pray', s: 'heal 50%<br>+ a little XP' }, { k: 'offer', e: '🪙', b: 'Offering', s: `${s.cost} ${cn}<br>full heal + blessing (3 fights)`, dis: pool < s.cost }];
  } else if (s.t === 'merchant') {
    const it = s.item, old = c.gear[it.s];
    head = `<div class="ch"><span class="em">🧺</span><div><h3>Lost merchant</h3><p>"Found this on the road. Yours for a price!"</p></div></div>`;
    body = `<div class="trs"><span class="tr" style="box-shadow:inset 0 0 0 2px ${L.RAR[it.r][1]}">${SLOT_E[it.s]} <b>${esc(it.n)}</b> +${it.v} ${L.STAT_N[it.s]} (now ${old ? old.v : 0})</span></div>`;
    opts = [{ k: 'buy', e: '🛒', b: 'Buy', s: `${s.price} 🪙`, dis: c.coins < s.price }, { k: 'haggle', e: '🤝', b: 'Haggle', s: `tap timing<br>${Math.round(s.price * 0.6)}–${Math.round(s.price * 0.85)} 🪙`, dis: c.coins < Math.round(s.price * 0.85) }, { k: 'pass', e: '👋', b: 'No thanks', s: 'ride on' }];
  } else if (s.t === 'bard') {
    head = `<div class="ch"><span class="em">🎻</span><div><h3>Wandering bard</h3><p>"A ballad for the slowest knight!"</p></div></div>`;
    opts = [{ k: 'listen', e: '🎵', b: 'Listen', s: '+30% speed<br>for 4 stops' }, { k: 'tip', e: '🪙', b: 'Tip 5', s: '+ song and XP', dis: pool < 5 }];
  } else if (s.t === 'inn') {
    head = `<div class="ch"><span class="em">🏠</span><div><h3>The Cozy Shell Inn</h3><p>A warm bed, a full heal, and a chance to upgrade camp.</p></div></div>`;
    opts = [{ k: 'rest', e: '🛏️', b: 'Rest', s: 'full heal' }, { k: 'stew', e: '🍲', b: 'Stew', s: `${s.cost} 🪙 full heal<br>+12% ATK, 6 fights`, dis: c.coins < s.cost }, { k: 'camp', e: '⛺', b: 'Camp', s: 'upgrades' }];
  }
  opts.forEach((o, i) => { o.i = i; if (o.k === rec && !o.dis && s.t !== 'fork' ? true : s.t === 'fork' && o.k === rec) o.cls = (o.cls || '') + ' rec'; });
  if (scripted && s.t === 'foe') opts[0].cls = 'go';
  ev.opts = opts;
  const autoTxt = evAuto === Infinity ? '' : sv.set.auto ? 'Auto-ride is on (★ = auto choice)' : 'If you do nothing, Sir Shelby picks ★ himself';
  cin.innerHTML = head + body + `<div class="opts">${opts.map(optBtn).join('')}</div>` + (autoTxt ? `<div class="auto"><b id="autoB"></b></div><div class="autol">${autoTxt}</div>` : '');
  cin.querySelectorAll('.opt').forEach((b) => (b.onclick = () => pickOpt(+b.dataset.i, true)));
  card.hidden = false; SFX.pop();
  if (scripted && s.t === 'foe') later(500, () => hint(cin.querySelector('.opt')));
  if (scripted && s.t === 'fork') later(500, () => hint(cin.querySelectorAll('.opt')[1]));
}
function pickOpt(i, byPlayer) {
  if (!ev || ev.busy) return;
  const o = ev.opts[i]; if (!o || o.dis) return;
  const s = ev.s;
  if (o.k === 'camp') { SFX.click(); openCamp(); return; }
  ev.busy = 1; ev.byPlayer = !!byPlayer; SFX.click(); hint(null); card.hidden = true;
  const timing = byPlayer && !sv.set.auto && ((s.t === 'foe' && (o.k === 'charge' || o.k === 'shell')) || s.t === 'chest' || o.k === 'haggle');
  if (timing) ring((perfect) => act(o.k, perfect));
  else act(o.k, false);
}
// timing ring: shrinking ring, tap when it meets the target
let ringCb = null, ringT = 0;
function ring(cb) {
  ringCb = cb; ringT = 0; $('#ring').hidden = false; setState('event');
  if (cur().stat.perfect < 1 && mode === 'main') $('#ring p').textContent = 'Tap when the rings meet!'; else $('#ring p').textContent = 'Tap!';
  hero.play('windup');
}
function ringTap() {
  if (!ringCb) return;
  const sc = ringScale(), perfect = Math.abs(sc - 1) < 0.17, cb = ringCb; ringCb = null; $('#ring').hidden = true;
  if (perfect) { SFX.perfect(); float('Perfect!', 'p', null, -30); } else float(sc > 1 ? 'Too early' : 'Too late', 'x', null, -30);
  cb(perfect);
}
const RING_T = 1.25;
const ringScale = () => 2.5 - (ringT / RING_T) * 2.2;
$('#ring').addEventListener('pointerdown', (e) => { e.preventDefault(); ringTap(); });

function act(k, perfect) {
  const c = cur(), s = ev.s;
  if (s.t === 'foe' && k !== 'bribe') { hero.play(k === 'shell' ? 'shell' : 'charge'); k === 'shell' ? SFX.shell() : SFX.whoosh(); }
  later(s.t === 'foe' ? 420 : 150, () => {
    const out = L.resolve(c, s.t === 'fork' ? k : k, perfect);
    if (isTrip()) { trip().log.push([s.t === 'fork' ? k : out.choice, perfect ? 1 : 0]); }
    persist();
    result(out, s, ev && ev.byPlayer);
  });
}
function result(out, s, byPlayer) {
  const c = cur(), a = actorOf.get(s);
  const hp = v3.copy(hero.root.position).setY(hero.root.position.y + 2.2).clone();
  let wait = 900;
  if (s.t === 'foe') {
    if (out.bribed) { float(`-${out.bribed} 🪙`, 'g'); SFX.coin(); if (a) W.removeActor(a, true); bubble('Pleasure doing business!', a || hero.root, 1500); }
    else if (out.win) { SFX.hit(); W.burst(a ? a.position.clone().setY(a.position.y + 0.8) : hp, RM() ? 8 : 22, 0xffd36a, 4, 3); if (a) W.removeActor(a, true); hero.play('win'); setTimeout(() => SFX.win(), 150); }
    else { SFX.hurt(); hero.play('hurt'); float(`-${out.dmg} ❤`, 'r', null, 10); if (a) later(700, () => W.removeActor(a, true)); bubble(['Ha! Too slow!', 'Better luck next snail.', 'Hmph. Pass, then.'][c.stat.loss % 3], a || hero.root, 1600); wait = 1300; }
  } else if (s.t === 'chest') { SFX.coin(); if (a) { a.userData.lid && (a.userData.lid.rotation.x = -1.2); W.burst(a.position.clone().setY(a.position.y + 0.6), RM() ? 8 : 24, 0xffd36a, 3, 4); later(900, () => W.removeActor(a, true)); } }
  else if (s.t === 'fork') {
    const B = L.BIOMES[out.route.b]; W.rebuild(s.d); SFX.sign();
    const nw = mode === 'main' && st.atlas.b[B.id] === 1;
    banner(`${B.e} ${B.n}`, nw ? 'New in your Atlas!' : L.ROUTE_D[out.route.d][2] + ' road · ' + L.LOOTS[out.route.loot][1]);
    if (mode === 'main' && !sv.tut) { sv.tut = 1; persist(); }
  } else if (s.t === 'shrine') { SFX.bell(); W.burst(hp, 16, 0x9fe0ff, 2, 2); if (out.bless) float('Blessed!', 'p'); }
  else if (s.t === 'bard') { SFX.win(); float('🎵 +30% speed', 'x'); }
  else if (s.t === 'inn') { SFX.bell(); }
  else if (s.t === 'merchant') { if (out.none) bubble('Safe travels, sir!', a || hero.root, 1400); else { SFX.coin(); float(`-${out.paid} 🪙`, 'g'); } }
  if (out.heal) float('❤ healed', 'p', null, -24);
  if (out.coins) { later(250, () => { float(`+${out.coins} ${isTrip() ? '💰' : '🪙'}`, 'g', null, -6); coinsFly(out.coins); SFX.coin(); }); }
  if (out.xp && mode === 'main') later(450, () => float(`+${out.xp} XP`, 'x', null, 26));
  if (out.lvUp) later(700, () => { banner(`Level ${c.lv}!`, 'Stronger, tougher, still slow'); SFX.lvl(); W.burst(hp, RM() ? 10 : 30, 0x8bf06a, 3, 4); });
  if (out.finishBonus) later(400, () => float(`Finish bonus +${out.finishBonus}`, 'g', null, -50));
  hud();
  if (out.faint) { later(wait, () => nap(out)); return; }
  if (s.t === 'inn') { submit('distance', Math.floor(st.dist)); later(wait, async () => { await breakAd('inn', byPlayer); resumeRide(); }); return; }
  if (out.item) { later(wait - 200, () => lootCard(out.item, s)); return; }
  later(wait, () => resumeRide());
}
function resumeRide() {
  closeCard(); hint(null);
  const c = cur();
  if (isTrip() && c.over) return dailyEnd();
  setState('playing'); hud();
}
function lootCard(it, s) {
  const c = cur(), old = c.gear[it.s], better = L.better(c, it), scripted = s && s.script && mode === 'main';
  st.pend = mode === 'main' ? it : null;
  tok++; setState('event'); ev = { s: null, opts: [], busy: 0, t: 0 };
  evAuto = scripted ? Infinity : sv.set.auto ? AUTO_FAST : AUTO_T;
  const diff = it.v - (old ? old.v : 0);
  cin.innerHTML = `<div class="loot" style="--rc:${L.RAR[it.r][1]}"><span class="em">${SLOT_E[it.s]}</span><div><p class="sm" style="margin:0">${L.RAR[it.r][0]} ${L.SLOT_N[it.s].toLowerCase()} · item level ${it.l}</p><h3>${esc(it.n)}</h3>
    <div class="cmp">${L.STAT_N[it.s]} ${old ? old.v : 0} → <b>${it.v}</b> <span class="${diff >= 0 ? 'up' : 'dn'}">${diff >= 0 ? '▲' : '▼'}${Math.abs(diff)}</span></div></div></div>
    <div class="opts"><button class="opt ${better ? 'go' : ''}" data-k="eq"><span class="i">✨</span><b>Equip</b><small>${better ? 'an upgrade!' : 'weaker than yours'}</small></button>
    <button class="opt ${better ? '' : 'go'}" data-k="sell"><span class="i">🪙</span><b>Sell</b><small>+${L.sellVal(it)} coins</small></button></div>` +
    (evAuto === Infinity ? '' : `<div class="auto"><b id="autoB"></b></div><div class="autol">Auto: ${better ? 'equip' : 'sell'}</div>`);
  ev.loot = it; ev.lootBetter = better;
  cin.querySelector('[data-k=eq]').onclick = () => doLoot(true);
  cin.querySelector('[data-k=sell]').onclick = () => doLoot(false);
  card.hidden = false; SFX.pop();
  if (scripted) later(400, () => hint(cin.querySelector('[data-k=eq]')));
}
function doLoot(eq) {
  if (!ev || !ev.loot || ev.busy) return;
  const it = ev.loot, c = cur(); ev.busy = 1; hint(null); st.pend = null;
  if (eq) {
    L.equip(c, it); hero.setGear(c.gear, it.s); hero.play('equip'); SFX.equip();
    W.burst(v3.copy(hero.root.position).setY(hero.root.position.y + 1.4).clone(), RM() ? 12 : 36, new THREE.Color(L.RAR[it.r][1]).getHex(), 2.5, 3);
    float(`${L.STAT_N[it.s]} ${it.v}!`, 'p', null, -20);
    const b = gearBar.querySelector(`[data-slot=${it.s}]`); b.classList.remove('new'); void b.offsetWidth; b.classList.add('new');
    if (it.s === 'lance' && c.stat.items === 1) banner('New lance!', 'Look at that pennant');
  } else { const v = L.sell(c, it); float(`+${v} 🪙`, 'g'); SFX.coin(); }
  persist(); hud(); card.hidden = true; closeT = 1.8;
  later(900, () => resumeRide());
}
function nap(out) {
  const c = cur();
  if (isTrip()) { SFX.fail(); hero.play('nap'); return later(900, () => dailyEnd()); }
  tok++; setState('event'); ev = { s: null, opts: [], nap: 1 }; napT = L.NAP_T; hero.play('nap'); SFX.fail();
  cin.innerHTML = `<div class="ch"><span class="em">💤</span><div><h3>Sir Shelby fainted!</h3><p>He naps it off at half health${out.lostCoins ? ` and dropped ${out.lostCoins} coins` : ''}. Better gear or Camp upgrades help.</p></div></div>
    <div class="opts"><button class="opt" id="napAd"><span class="i">▶</span><b>Watch ad: wake up now</b></button></div><div class="auto"><b id="autoB"></b></div><div class="autol" id="napL">Back on the road in ${napT} s</div>`;
  card.hidden = false;
  $('#napAd').onclick = async () => { $('#napAd').disabled = true; const ok = await Ads.reward('wake-up'); if (ok && ev && ev.nap) wake(); else if ($('#napAd')) $('#napAd').disabled = false; };
}
function wake() { hero.play(null); closeCard(); setState('playing'); bubble('I was merely resting my eyes.', hero.root, 2000); hud(); }

// ---------- daily end ----------
function dailyEnd() {
  if (mode === 'pil') return pilgrimEnd();
  const c = dst, sc = Math.round(c.score), seed = sv.daily.seed, prev = sv.daily.best || 0;
  sv.daily.fin = 1; sv.daily.best = Math.max(prev, sc);
  const today = day();
  if (sv.streak.last !== today) { sv.streak.n = sv.streak.last === today - 1 ? sv.streak.n + 1 : 1; sv.streak.last = today; }
  for (const k in c.atlas.f) st.atlas.f[k] = (st.atlas.f[k] || 0) + c.atlas.f[k];
  persist();
  const best = sc > prev && sc > 0;
  setState(c.finished ? 'won' : 'lost'); Ads.gameplayStop();
  submit('daily-' + seed, sc);
  const t = tier(sv.daily.best);
  const p = modal(`<h2>${c.finished ? '🏁 Road complete!' : '💤 Fainted on the road'}</h2>
    <p>${c.finished ? 'Sir Shelby reached the end of today\'s Daily Road.' : `Sir Shelby fainted at stop ${L.dailyStopNo(c)} of ${L.DAILY_LEN}.`}</p>
    <div class="stats"><div class="st">Treasure<b>${fmtN(sc)}</b></div><div class="st">Today's best<b>${fmtN(sv.daily.best)}</b></div><div class="st">Streak<b>🔥 ${sv.streak.n}</b></div><div class="st">Badge<b>${t >= 0 ? TIERS[t][0] : '–'}</b></div></div>
    ${best ? '<p class="newbest">New best!</p>' : ''}
    ${!LB.name() ? `<p>Add a nickname to appear on the leaderboard:</p><div class="nick"><input id="nick" maxlength="16" placeholder="Your nickname" aria-label="Nickname"><button id="nickOk">Save</button></div>${LB.privacyNote()}` : ''}
    <button class="pbtn alt" id="dLB">🏆 Leaderboard</button><button class="pbtn ghost" id="dShare" data-share>📣 Share</button>
    <button class="pbtn" id="dAgain">Ride today's road again</button><button class="pbtn ghost" id="dHome">Home</button>`, null);
  $('#modal')._sticky = 1;
  if (c.finished) { SFX.win(); W.burst(v3.copy(hero.root.position).setY(2).clone(), 40, 0xffd36a, 4, 5); }
  const nk = p.querySelector('#nickOk'); if (nk) nk.onclick = () => { const n = LB.setName($('#nick').value); if (n.length >= 2) { submit('daily-' + seed, sc); nk.textContent = '✓'; toast('Saved as ' + n); } };
  p.querySelector('#dLB').onclick = () => openLB();
  p.querySelector('#dShare').onclick = () => share(`🐌⚔️ Sir Shelby carried ${fmtN(sc)} treasure ${c.finished ? 'to the end of' : 'along'} today's Daily Road in Snail Knight!`);
  p.querySelector('#dAgain').onclick = async () => { $('#modal')._sticky = 0; closeModal(); await breakAd('daily-again', true); sv.daily.log = []; sv.daily.fin = 1; startDaily(); };
  p.querySelector('#dHome').onclick = () => { $('#modal')._sticky = 0; closeModal(); toTitle(); }; // no midgame ad on a navigation button
}
function pilgrimEnd() {
  const c = dst, sc = Math.round(c.score), T = sv.pil, w = T.seed, prev = T.best || 0, pi = paintOf(w);
  T.fin = 1; T.best = Math.max(prev, sc);
  const got = c.finished && !sv.paints.includes(pi);
  if (got) { sv.paints.push(pi); sv.paint = pi; applyPaint(); }
  for (const k in c.atlas.f) st.atlas.f[k] = (st.atlas.f[k] || 0) + c.atlas.f[k];
  persist();
  setState(c.finished ? 'won' : 'lost'); Ads.gameplayStop();
  submit('pilgrim-' + w, sc);
  const p = modal(`<h2>${c.finished ? '🏔 Pilgrimage complete!' : '💤 Fainted on the way'}</h2>
    <p>${c.finished ? `Sir Shelby reached the Shrine of the ${shrineOf(w)}.` : `Sir Shelby fainted at stop ${L.dailyStopNo(c)} of ${L.seqLen(c)}.`}</p>
    <div class="stats"><div class="st">Treasure<b>${fmtN(sc)}</b></div><div class="st">Week's best<b>${fmtN(T.best)}</b></div><div class="st">Shell paints<b>${sv.paints.length}/${PAINTS.length}</b></div></div>
    <p class="pil-rw">${got ? `🎨 New shell paint: <b>${PAINTS[pi][0]}</b>! Your snail wears it now (change it in Camp).` : sv.paints.includes(pi) ? `🎨 ${PAINTS[pi][0]} paint already earned this week.` : `🎨 Reach the shrine to earn the <b>${PAINTS[pi][0]}</b> paint.`}</p>
    <button class="pbtn" id="dAgain">Ride the pilgrimage again</button><button class="pbtn ghost" id="dHome">Home</button>
    ${!LB.name() ? `<p>Add a nickname to appear on the leaderboard:</p><div class="nick"><input id="nick" maxlength="16" placeholder="Your nickname" aria-label="Nickname"><button id="nickOk">Save</button></div>${LB.privacyNote()}` : ''}`, null);
  $('#modal')._sticky = 1;
  if (c.finished) { SFX.win(); W.burst(v3.copy(hero.root.position).setY(2).clone(), 40, 0xffd36a, 4, 5); }
  const nk = p.querySelector('#nickOk'); if (nk) nk.onclick = () => { const n = LB.setName($('#nick').value); if (n.length >= 2) { submit('pilgrim-' + w, sc); nk.textContent = '✓'; toast('Saved as ' + n); } };
  p.querySelector('#dAgain').onclick = async () => { $('#modal')._sticky = 0; closeModal(); await breakAd('pilgrim-again', true); T.log = []; T.fin = 1; startPilgrim(); };
  p.querySelector('#dHome').onclick = () => { $('#modal')._sticky = 0; closeModal(); toTitle(); };
}
const tier = (v) => { let t = -1; TIERS.forEach(([, m], i) => { if (v >= m) t = i; }); return t; };
async function share(text) {
  try { if (navigator.share) { await navigator.share({ title: 'Snail Knight', text, url: URL_ }); return; } } catch (e) { return; }
  try { await navigator.clipboard.writeText(text + ' ' + URL_); toast('Copied to clipboard!'); } catch (e) { toast('Could not share'); }
}
function openLB() {
  SFX.click();
  LB.openPanel(SLUG, [{ id: 'daily-' + LB.dailySeed(), label: "Today's Daily Road" }, { id: 'pilgrim-' + week(), label: "This week's Pilgrimage" }, { id: 'distance', label: 'Longest road', format: (v) => fmtD(v) }], { period: 'day' });
}

// ---------- panels ----------
function openCamp() {
  pauseForModal();
  const S = L.stats(st);
  const rows = L.UPS.map((u) => { const l = st.up[u.id] || 0, c = L.upCost(u, l), mx = l >= u.max; return `<div class="upr"><span class="e">${u.e}</span><div class="t">${u.n} <small>Lv ${l}${mx ? ' (max)' : ''} · ${u.d}</small></div><button data-u="${u.id}" ${mx || st.coins < c ? 'disabled' : ''} aria-label="Buy ${u.n} for ${c} coins">${mx ? 'MAX' : '🪙 ' + fmtN(c)}</button></div>`; }).join('');
  const prefs = [['balanced', '⚖️ Balanced'], ['safe', '🛡️ Safe'], ['treasure', '💰 Treasure'], ['explore', '🧭 Explore']];
  const p = modal(`<h2>⛺ Camp <button class="x" aria-label="Close">✕</button></h2><p>🪙 ${fmtN(st.coins)} · ATK ${S.atk} · DEF ${S.def} · HP ${S.hp} · Luck ${S.luck} · Speed ${S.speed.toFixed(2)} m/s</p>
    <div class="ups">${rows}</div>
    <p style="margin-top:12px">Standing orders at forks (used when you are away or let the timer run out):</p>
    <div class="seg" id="prefs">${prefs.map(([k, n]) => `<button data-p="${k}" aria-pressed="${st.pref === k}">${n}</button>`).join('')}</div>
    <p class="sm">Offline: up to ${L.offCap(st) / 3600} h at ${Math.round(L.offEff(st) * 100)}% pace.</p>
    <p style="margin-top:12px">🎨 Shell paints (from Weekly Pilgrimages, looks only):</p>
    <div class="seg paints" id="paints"><button data-pt="-1" aria-pressed="${sv.paint < 0}">Gear colours</button>${PAINTS.map((q, i) => sv.paints.includes(i) ? `<button data-pt="${i}" aria-pressed="${sv.paint === i}"><i style="background:#${q[1].toString(16).padStart(6, '0')}"></i>${q[0]}</button>` : '').join('')}${sv.paints.length ? '' : '<span class="sm"> none yet</span>'}</div>`, () => { resumeFromModal(); hud(); });
  p.querySelectorAll('[data-u]').forEach((b) => (b.onclick = () => { if (L.buyUp(st, b.dataset.u)) { SFX.coin(); persist(); hero.setGear(st.gear); openCamp(); } }));
  p.querySelectorAll('[data-pt]').forEach((b) => (b.onclick = () => { sv.paint = +b.dataset.pt; persist(); applyPaint(); SFX.click(); p.querySelectorAll('[data-pt]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
  p.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { st.pref = b.dataset.p; persist(); SFX.click(); p.querySelectorAll('[data-p]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
}
function atlasPct() {
  const tot = L.BIOMES.length + Object.keys(L.FOES).length + Object.keys(L.FRIENDS).length + 1 + Object.keys(L.MARKS).length;
  const got = Object.keys(st.atlas.b).length + Object.keys(st.atlas.f).length + Object.keys(st.atlas.m).length;
  return [got, tot];
}
function openAtlas(tab = 'b') {
  pauseForModal(); SFX.click();
  const [got, tot] = atlasPct();
  let cells = '';
  if (tab === 'b') cells = L.BIOMES.map((b) => { const n = st.atlas.b[b.id]; return `<div class="ac ${n ? '' : 'un'}"><span class="e">${n ? b.e : '❔'}</span>${n ? esc(b.n) : '???'}<small>${n ? `visited ${n}×` : `from zone ${b.z}`}</small></div>`; }).join('');
  if (tab === 'f') cells = [...Object.entries(L.FOES), ...Object.entries(L.FRIENDS), ['inn', { n: 'Cozy Shell Inn', e: '🏠' }]].map(([k, f]) => { const n = st.atlas.f[k]; return `<div class="ac ${n ? '' : 'un'}"><span class="e">${n ? f.e : '❔'}</span>${n ? esc(f.n) : '???'}<small>${n ? `met ${n}×` : k === 'king' ? 'Daily Road boss' : ''}</small></div>`; }).join('');
  if (tab === 'm') cells = Object.entries(L.MARKS).map(([k, n]) => { const c = st.atlas.m[k], B = L.BIOMES.find((b) => b.marks.includes(k)); return `<div class="ac ${c ? '' : 'un'}"><span class="e">${c ? '🗺️' : '❔'}</span>${c ? esc(n) : '???'}<small>${B.e} ${c ? esc(B.n) : ''}</small></div>`; }).join('');
  const p = modal(`<h2>📖 Atlas of Biomes <button class="x" aria-label="Close">✕</button></h2><div class="meter"><b style="width:${(got / tot) * 100}%"></b></div><p class="sm">${got} / ${tot} discovered (${Math.round((got / tot) * 100)}%)</p>
    <div class="tabs"><button data-t="b" aria-pressed="${tab === 'b'}">Biomes</button><button data-t="f" aria-pressed="${tab === 'f'}">Encounters</button><button data-t="m" aria-pressed="${tab === 'm'}">Landmarks</button></div><div class="atl">${cells}</div>`, () => resumeFromModal());
  p.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => openAtlas(b.dataset.t)));
}
function openSettings() {
  pauseForModal(); SFX.click();
  const t = (id, label, on) => `<button class="tgl" id="${id}" aria-pressed="${!!on}"><span>${label}</span><span>${on ? 'On' : 'Off'}</span></button>`;
  const p = modal(`<h2>⚙ Settings <button class="x" aria-label="Close">✕</button></h2>${t('sSfx', '🔊 Sound effects', sv.set.sfx)}${t('sMus', '🎵 Music', sv.set.mus)}${t('sAuto', '🐌 Auto-ride (skip timing taps)', sv.set.auto)}${t('sRm', '🌙 Reduced motion', sv.set.rm)}
    <button class="pbtn ghost" id="sReset">Reset progress</button><p class="sm" style="text-align:center">Snail Knight by CozyPlay · Made with AI assistance (Claude)</p>`, () => { resumeFromModal(); hud(); });
  const tg = (id, k, f) => (p.querySelector('#' + id).onclick = () => { sv.set[k] = sv.set[k] ? 0 : 1; persist(); f && f(); SFX.click(); openSettings(); });
  tg('sSfx', 'sfx', () => (A.sfx = !!sv.set.sfx)); tg('sMus', 'mus', () => { unlock(); music(!!sv.set.mus); }); tg('sAuto', 'auto'); tg('sRm', 'rm');
  p.querySelector('#sReset').onclick = () => {
    const q = modal(`<h2>Reset progress?</h2><p>This erases Sir Shelby's road, level, gear, coins, Atlas and streak on this device. It cannot be undone.</p><button class="pbtn alt" id="rYes">Yes, start over</button><button class="pbtn ghost" id="rNo">Keep my progress</button>`, () => resumeFromModal());
    q.querySelector('#rNo').onclick = closeModal;
    q.querySelector('#rYes').onclick = () => { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } location.reload(); };
  };
}
function openHow() {
  pauseForModal(); SFX.click();
  modal(`<h2>How to play <button class="x" aria-label="Close">✕</button></h2><ul class="how">
    <li>🐌 Sir Shelby rides on his own, even while you are away (up to 4–8 hours).</li>
    <li>⚔️ Foes block the road: pick <b>Charge</b>, <b>Shell-up</b> or <b>Bribe</b>. The odds are shown on each button.</li>
    <li>🎯 After you choose, tap when the shrinking ring meets the green one for a Perfect bonus (or press Space).</li>
    <li>🪧 At forks, choose the next biome, how dangerous it is, and what loot it favours.</li>
    <li>✨ Equip upgrades from fights and chests: every piece shows on the knight or snail.</li>
    <li>⛺ Spend coins at Camp on speed, health, coins, luck and a bigger Campfire for offline travel.</li>
    <li>📖 Fill the Atlas with biomes, encounters and landmarks. ☀ Ride the Daily Road for the leaderboard.</li>
    <li>⌨️ Keys: 1–3 choose, Space taps, Esc pauses.</li></ul><p class="sm">Made with AI assistance (Claude) by CozyPlay.</p>`, () => resumeFromModal());
}
function openPause() {
  if (state !== 'playing' && state !== 'event') return;
  pauseForModal(); SFX.click();
  const p = modal(`<h2>Paused <button class="x" aria-label="Close">✕</button></h2><button class="pbtn" id="pRes">Resume</button><button class="pbtn alt" id="pHow">How to play</button><button class="pbtn ghost" id="pSet">Settings</button><button class="pbtn ghost" id="pHome">${mode === 'pil' ? 'Leave the Pilgrimage (progress is kept)' : mode === 'daily' ? 'Leave the Daily Road (progress is kept)' : 'Home'}</button>`, () => resumeFromModal());
  p.querySelector('#pRes').onclick = closeModal; p.querySelector('#pHow').onclick = openHow; p.querySelector('#pSet').onclick = openSettings;
  p.querySelector('#pHome').onclick = () => toTitle();
}

// ---------- title ----------
let titleS = st.dist;
function refreshTitle() {
  let r = RANKS[0][0]; for (const [n, m] of RANKS) if (st.dist >= m) r = n;
  $('#tRank').textContent = '🛡️ ' + r; $('#tDist').textContent = fmtD(st.dist);
  $('#tLv').textContent = `Level ${st.lv} · 🪙 ${fmtN(st.coins)}`;
  const [g, t] = atlasPct(); $('#tAtlas').textContent = `📖 Atlas ${Math.round((g / t) * 100)}%`;
  const seed = LB.dailySeed(), d = sv.daily.seed === seed ? sv.daily : {};
  const n = sv.streak.last >= day() - 1 ? sv.streak.n : 0;
  $('#tStreak').textContent = '🔥 ' + n;
  const tb = $('#tBest'), ti = tier(d.best || 0);
  tb.textContent = d.best ? `Best ${fmtN(d.best)} · ${TIERS[ti][0]}` : d.log && d.log.length && !d.fin ? 'Run in progress' : 'Not ridden today';
  tb.className = 'chip badge' + (ti > 0 ? ' t' + ti : '');
  $('#bRide').textContent = st.dist > 40 ? '🐌 Ride on!' : '🐌 Start the Long Way';
  const P = sv.pil.seed === week() ? sv.pil : {}, pw = paintOf(week());
  $('#tPil').textContent = sv.paints.includes(pw) ? `🎨 ${PAINTS[pw][0]} earned · best ${fmtN(P.best || 0)}` : P.log && P.log.length && !P.fin ? 'Pilgrimage in progress' : `To the ${shrineOf(week())} · 🎨 ${PAINTS[pw][0]}`;
}
function countdown() {
  const now = new Date(), nx = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1), s = Math.floor((nx - now) / 1000);
  $('#tCd').textContent = `New road in ${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
setInterval(countdown, 1000); countdown();

// ---------- buttons & keys ----------
$('#bRide').onclick = () => { SFX.click(); fadeTo(startMain); };
$('#bDaily').onclick = () => { SFX.click(); fadeTo(() => startDaily()); };
$('#bPil').onclick = () => { SFX.click(); fadeTo(startPilgrim); };
$('#bAtlas').onclick = () => openAtlas(); $('#bAtlas2').onclick = () => openAtlas();
$('#bLB').onclick = openLB; $('#bHow').onclick = openHow; $('#bSet').onclick = openSettings;
$('#bPause').onclick = openPause; $('#bCamp').onclick = () => { SFX.click(); openCamp(); };
$('#bEsp').onclick = async () => {
  if (espLeft() > 0) { toast(`Snail espresso: ${Math.ceil(espLeft() / 60)} min left`); return; }
  pauseForModal();
  const p = modal(`<h2>☕ Snail espresso <button class="x" aria-label="Close">✕</button></h2><p>Double riding speed on the main road for 10 minutes. Never used on the Daily Road.</p><button class="pbtn ad" id="eAd">▶ Watch ad: 2× speed for 10 min</button>`, () => resumeFromModal());
  p.querySelector('#eAd').onclick = async () => { p.querySelector('#eAd').disabled = true; const ok = await Ads.reward('espresso'); if (ok) { sv.esp = Date.now() + 600000; persist(); SFX.perfect(); toast('☕ Zoom! 2× speed for 10 minutes'); } closeModal(); hud(); };
};
function fadeTo(fn) { $('#fade').classList.add('on'); setTimeout(() => { fn(); $('#fade').classList.remove('on'); }, 330); }
addEventListener('keydown', (e) => {
  unlock();
  if (e.code === 'Escape') { if (!$('#modal').hidden && !$('#modal')._sticky) { e.preventDefault(); closeModal(); } else if (state === 'playing' || state === 'event') openPause(); return; }
  if (!$('#modal').hidden) return;
  if (e.code === 'Space' && ringCb) { e.preventDefault(); ringTap(); return; }
  const n = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[e.code];
  if (n != null && ev && !card.hidden) {
    if (ev.loot) doLoot(n === 0); else if (ev.opts.length) pickOpt(n, true);
  }
});
addEventListener('pointerdown', unlock, { once: true });

// ---------- visibility / away ----------
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { persist(); return; }
  last = performance.now();
  if (mode === 'main' && (state === 'playing' || state === 'event') && $('#modal').hidden) applyAway(false);
});
addEventListener('pagehide', () => { if (mode === 'main' && state !== 'title') sv.t = Date.now(); persist(); });
setInterval(() => { if (mode === 'main' && (state === 'playing' || state === 'event') && !document.hidden) { sv.t = Date.now(); persist(); } }, 5000);

Ads.init({ onPause: () => (adPause = true), onResume: () => (adPause = false), onMute: () => setMuted(true), onUnmute: () => setMuted(false) });

// ---------- camera & loop ----------
const camPos = new THREE.Vector3(0, 5, 10), camLook = new THREE.Vector3(), tgtPos = new THREE.Vector3(), tgtLook = new THREE.Vector3();
let tScale = 1, viewOff = 0, viewX = 0, last = performance.now(), titleT = 0, firstFrame = true, playT = 0, closeT = 0;
function placeHero(s) {
  const x = roadX(s), y = roadY(s), dx = (roadX(s + 1) - roadX(s - 1)) / 2;
  hero.root.position.set(x, y, -s); hero.root.rotation.y = Math.atan2(dx, -1);
}
function camera(dt) {
  const p = hero.root.position, yaw = hero.root.rotation.y, f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), r = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const portrait = innerWidth / innerHeight < 0.8;
  const a = ev && ev.s ? actorOf.get(ev.s) : null;
  if (state === 'title' || state === 'loading') {
    titleT += dt * 0.12;
    const ang = titleT + 0.9;
    tgtPos.set(p.x + Math.sin(yaw + ang) * (portrait ? 7.5 : 6.5), p.y + (portrait ? 2.4 : 1.8), p.z + Math.cos(yaw + ang) * (portrait ? 7.5 : 6.5));
    tgtLook.set(p.x, p.y + (portrait ? 0.15 : 1.2), p.z);
  } else if ((ev && (ev.loot || ev.nap)) || closeT > 0) { // close-up so equips and naps read on screen
    closeT = Math.max(0, closeT - dt);
    tgtPos.copy(p).addScaledVector(r, portrait ? 7.4 : 4.8).addScaledVector(f, portrait ? 1.6 : 1.2); tgtPos.y += portrait ? 3.2 : 2.0;
    tgtLook.copy(p).addScaledVector(f, 0.5); tgtLook.y += portrait ? 0.5 : 1.0;
  } else if (a && state === 'event' && !a.userData.die && (ev.s.t === 'fork' || ev.s.t === 'inn')) { // wide shot: knight + signpost/inn
    // camera on the side of the road away from the object (r points to world -x while riding), looking across at it
    const away = ev.s.t === 'inn' ? -1 : 1, inn = ev.s.t === 'inn';
    tgtPos.copy(p).addScaledVector(f, portrait ? -5.5 : -4.5).addScaledVector(r, away * (inn ? (portrait ? 7 : 6) : portrait ? 5 : 5.5)); tgtPos.y += inn ? (portrait ? 5 : 4) : portrait ? 4.2 : 3.4;
    tgtLook.copy(p).lerp(a.position, inn ? 0.3 : 0.6); tgtLook.y += inn ? 0.2 : 1.1;
  } else if (a && state === 'event' && !a.userData.die) {
    const mid = p.clone().add(a.position).multiplyScalar(0.5);
    tgtPos.copy(mid).addScaledVector(r, portrait ? 7.6 : 5).addScaledVector(f, portrait ? -3 : -1.8); tgtPos.y += portrait ? 3.8 : 2.4;
    tgtLook.copy(mid); tgtLook.y += portrait ? 0.4 : 0.9;
  } else {
    tgtPos.copy(p).addScaledVector(f, portrait ? -10 : -8.2).addScaledVector(r, portrait ? 1.6 : 2.4); tgtPos.y += portrait ? 5.4 : 4.2;
    tgtLook.copy(p).addScaledVector(f, 4.5); tgtLook.y += portrait ? 0.2 : 0.8;
  }
  const k = firstFrame ? 1 : 1 - Math.exp(-dt * 2.6);
  camPos.lerp(tgtPos, k); camLook.lerp(tgtLook, k);
  W.camera.position.copy(camPos); W.camera.lookAt(camLook);
  const fov = portrait ? 60 : 48;
  if (W.camera.fov !== fov) { W.camera.fov = fov; W.camera.updateProjectionMatrix(); }
  const wantOff = portrait && !card.hidden ? 0.15 : 0, wantX = !portrait && (state === 'title' || state === 'loading') && innerWidth > 900 ? -0.27 : 0;
  viewOff += (wantOff - viewOff) * Math.min(1, dt * 4); viewX += (wantX - viewX) * Math.min(1, dt * 4);
  if (Math.abs(viewOff) > 0.002 || Math.abs(viewX) > 0.002) W.camera.setViewOffset(innerWidth, innerHeight, innerWidth * viewX, innerHeight * viewOff, innerWidth, innerHeight); else W.camera.clearViewOffset();
  firstFrame = false;
}
function resize() { W.resize(innerWidth, innerHeight); }
addEventListener('resize', resize); resize();

function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) { last = now; return; }
  let dt = Math.min(0.05, (now - last) / 1000); G._fps = G._fps ? G._fps * 0.95 + 0.05 / Math.max(0.001, (now - last) / 1000) : 1; last = now;
  if (adPause) return;
  const ts = G.timeScale || 1;
  const c = cur();
  let moving = false;
  if (state === 'title' || state === 'loading') { titleS += dt * 1.3; placeHero(titleS); moving = true; }
  else if (!paused && $('#modal').hidden) {
    if (state === 'playing' || state === 'event') playT += dt * ts;
    if (state === 'playing') {
      const mult = isTrip() ? 2.6 : espLeft() > 0 ? 2 : 1;
      const s = L.travel(c, dt * ts, mult);
      moving = !s;
      if (c.newMark) { const id = c.newMark; c.newMark = null; if (mode === 'main') { banner('🗺️ ' + L.MARKS[id], st.atlas.m[id] === 1 ? 'Landmark added to your Atlas!' : 'A familiar landmark'); SFX.bell(); persist(); } }
      if (s) openStop(s);
    } else if (state === 'event' && ev) {
      if (ringCb) { ringT += dt * ts; const sc = ringScale(); $('#ring .shr').style.transform = `scale(${Math.max(0.05, sc)})`; if (ringT >= RING_T) { const cb = ringCb; ringCb = null; $('#ring').hidden = true; float('Missed', 'x', null, -30); cb(false); } }
      else if (ev.nap) { napT -= dt * ts; $('#autoB') && ($('#autoB').style.transform = `scaleX(${Math.max(0, napT / L.NAP_T)})`); $('#napL') && ($('#napL').textContent = `Back on the road in ${Math.ceil(Math.max(0, napT))} s`); if (Math.random() < dt * 1.5) zz(); if (napT <= 0) wake(); }
      else if (!ev.busy && !card.hidden && evAuto < Infinity) {
        ev.t += dt * ts; const b = $('#autoB'); if (b) b.style.transform = `scaleX(${Math.max(0, 1 - ev.t / evAuto)})`;
        if (ev.t >= evAuto) { if (ev.loot) doLoot(ev.lootBetter); else { const rk = L.autoPick(c, ev.s); const i = ev.opts.findIndex((o) => o.k === rk && !o.dis); pickOpt(i >= 0 ? i : ev.opts.findIndex((o) => !o.dis), false); } }
      }
    }
    placeHero(c.dist);
    syncActors();
  } else placeHero(c.dist);
  hero.update(dt, moving && state !== 'paused', W.night);
  camera(Math.min(0.25, dt * ts));
  W.update(dt, state === 'title' || state === 'loading' ? titleS : c.dist, hero.root.position, { reduced: RM() });
  if (bubbleAt && !$('#bubble').hidden) { const [x, y, vis] = scr(v3.copy(bubbleAt.position).setY(bubbleAt.position.y + (bubbleAt === hero.root ? 3.1 : 2.4))); const b = $('#bubble'); b.style.left = Math.max(110, Math.min(innerWidth - 110, x)) + 'px'; b.style.top = Math.max(120, y) + 'px'; b.style.opacity = vis ? 1 : 0; }
  if (hintEl) { const r = hintEl.getBoundingClientRect(); $('#hint').style.left = r.left + r.width / 2 - 10 + 'px'; $('#hint').style.top = r.top + r.height / 2 + 'px'; }
  if (state !== 'title' && state !== 'loading' && Math.random() < dt * 4) hud();
  W.render();
}
function zz() { const [x, y] = scr(v3.copy(hero.root.position).setY(hero.root.position.y + 2.4)); const d = document.createElement('div'); d.className = 'zz'; d.textContent = 'z'; d.style.left = x + 'px'; d.style.top = y + 'px'; $('#floats').appendChild(d); setTimeout(() => d.remove(), 2000); }

// ---------- QA hook ----------
const G = {
  get state() { return state; }, get timeScale() { return DEBUG ? tScale : 1; }, set timeScale(v) { if (DEBUG) tScale = +v || 1; },
  start() { startMain(); }, startDaily() { startDaily(); }, startPilgrim() { startPilgrim(); },
  pilgrim() { return { week: week(), shrine: shrineOf(week()), paint: PAINTS[paintOf(week())][0], paints: sv.paints.slice(), worn: sv.paint, heroPaint: hero.paint, run: { ...sv.pil, log: (sv.pil.log || []).length } }; },

  info() {
    const c = cur(), s = L.stop(c);
    return { state, mode, dist: c.dist, si: c.si, stop: s ? { t: s.t, id: s.id, d: s.d } : null, lv: c.lv, xp: c.xp, coins: c.coins, score: c.score, hp: c.hp, gear: Object.fromEntries(L.SLOTS.map((k) => [k, c.gear[k] && c.gear[k].n])),
      card: card.hidden ? null : (ev && ev.loot ? ['equip', 'sell'] : ev && ev.opts.map((o) => o.k)), ring: !!ringCb, modal: !$('#modal').hidden, atlas: atlasPct(), biome: L.BIOMES[L.biomeAt(c, c.dist)].id, legs: c.legs, stat: c.stat, up: c.up, over: !!c.over, savedT: sv.t, playT, ringScale: ringCb ? ringScale() : null, fps: G._fps };
  },
};
if (DEBUG) Object.assign(G, {
  choose(i) { if (ev && ev.loot) doLoot(i === 0); else pickOpt(i, true); }, tap() { ringTap(); },
  debugDist(m) { dbgUsed = true; sv.dbg = 1; st.dist = m; const f = L.makeFork(st, m + 5); st.stops = [f]; st.si = 0; W.refreshAll(); W.clearActors(); actorOf.clear(); },
  debugCoins(n) { dbgUsed = true; sv.dbg = 1; st.coins += n; hud(); },
});
window.__game = G;

// ---------- boot ----------
(async function boot() {
  applyPaint();
  const lb = $('#load .lbar b');
  lb.style.width = '40%';
  placeHero(titleS); W.update(0.016, titleS, hero.root.position, {}); camera(0.016); W.render();
  lb.style.width = '100%';
  requestAnimationFrame(frame);
  await new Promise((r) => setTimeout(r, 450));
  $('#load').classList.add('out'); setTimeout(() => ($('#load').hidden = true), 500);
  state = 'title'; refreshTitle(); $('#title').hidden = false;
  if (st.dist > 0 && sv.t) { const sum = applyAway(true); if (sum) setState('title'); }
})();
