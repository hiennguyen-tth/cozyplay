// Postcard Planet — CozyPlay (slug: postcard-planet)
// QA / debug API on window.__game:
//   state            'loading'|'title'|'globe'|'flight'|'scene'|'mystery'|'pick'|'photo' or an open panel:
//                    'passport'|'contribute'|'result'|'settings'|'help'|'place'
//   start()          skip title -> globe            flyTo(id, firstClass?)  fly to a landmark / place id (firstClass = no animation)
//   openPassport(tab) tab: 'stamps'|'countries'|'ach'|'look'           mystery(practice?)  start today's Mystery Destination
//   guess(lat, lon)  drop the mystery flag          lockGuess()  score it -> result panel
//   contributeMock() open "Add a place" with a generated photo + pin filled in (submit with submitContribution())
//   interact(type)   in a scene: walk-free interact with 'sign'|'booth'|'photo'|'gallery'   walkTo(x, z)
//   photo(on)        photo mode    back()  return to the globe    closeModal()    landmarks  ids    debugStampAll()
import * as THREE from 'three';
import { Ads } from '../_shared/ads.js';
import { LB } from '../_shared/leaderboard.js';/*<v2>*/
import { createDaily, dayKey } from '../_shared/daily.js';
import { nextGoal } from '../_shared/nextgoal.js';/*</v2>*/
import { createGlobe, distKm, biomeAt, ll2v, v2ll, lmGroup } from './globe.js';
import { createWorld, LOOK } from './world.js';
import { MYSTERY, CODES, countryName, flag, codeFor, continentOf, ACH, RANKS } from './data.js';
import { API } from './api.js';
import { sfx, unlock, Au, setMusic } from './audio.js';

const SLUG = 'postcard-planet', KEY = 'cozyplay.' + SLUG, SHARE = 'https://cozyplay-games.pages.dev/' + SLUG + '/';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const coarse = matchMedia('(pointer:coarse)').matches;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dkey = (d = new Date()) => d.toISOString().slice(0, 10);
const hashN = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };

// ---------- save ----------
const DEF = () => ({ look: { ...LOOK }, stamps: {}, countries: {}, conts: [], bonus: 0, bonusFor: {}, flights: 0, facts: [], photos: 0, mystBest: 0, myst: null, mine: [], liked: [], streak: { d: '', n: 0 }, sound: true, music: false, tut: {}, loc: null, ach: [], pid: '' });
let S;
try { S = Object.assign(DEF(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { S = DEF(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage unavailable */ } };
/*<jam>(() => { const t = dkey(), y = dkey(new Date(Date.now() - 864e5)); if (S.streak.d !== t) { S.streak = { d: t, n: S.streak.d === y ? S.streak.n + 1 : 1 }; save(); } })();</jam>*//*<v2>*/
// Shared daily kit (_shared/daily.js) = the ONE streak (UTC, forgiving: freezes). It migrates S.streak once. A day counts
// when the player lands somewhere (any completed flight) or locks in a Mystery guess (no longer on a mere visit).
// S.streak is kept as a mirror of the kit's streak, so the jam-era UI lines and the "On a Roll" achievement stay right.
// Milestones (3/7/14/30): toast only, left unclaimed (no streak cosmetic exists yet).
const DL = createDaily(SLUG); let NG = null;
const mirror = () => { const l = DL.state.last; S.streak = { d: l == null ? '' : dayKey(l), n: DL.view().n }; };
mirror(); save();
function played(ev) {
  ev = ev || DL.play(); mirror(); save(); if (!ev.counted) return;
  const t = [ev.milestones.length ? `🔥 ${ev.milestones[ev.milestones.length - 1]}-day streak!` : '', ev.earnedFreeze ? '❄️ Streak freeze earned' : '', ev.usedFreezes ? '❄️ A freeze saved your streak!' : ''].filter(Boolean).join(' ');
  if (t) { G.streakShown = 1; setTimeout(() => toast(t), 900); }
  grantStreak();
}/*</v2>*/
if (!S.pid) { try { S.pid = (JSON.parse(localStorage.getItem('cozyplay.lb')) || {}).id || ''; } catch (e) { /* */ } if (!S.pid) S.pid = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)); save(); }
Au.sound = S.sound; Au.music = S.music;

const G = { mode: 'loading', modal: null };
const game = window.__game = { get state() { return G.modal || G.mode; } };/*<v2>*/ game.daily = DL;/*</v2>*/

// ---------- renderer ----------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  $('load').innerHTML = '<p style="max-width:320px;text-align:center">Your browser could not start 3D graphics (WebGL). Try another browser or enable hardware acceleration to visit Postcard Planet. ✈</p>';
  throw new Error('no webgl');
}
let PR = Math.min(devicePixelRatio || 1, 2);
renderer.setPixelRatio(PR);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const globe = createGlobe();
const W = createWorld();
let view = 'globe';
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false);
  globe.camera.aspect = W.camera.aspect = w / h;
  globe.camera.fov = w >= h ? 40 : Math.min(70, 2 * Math.atan(Math.tan(20 * Math.PI / 180) * 0.85 / (w / h)) * 180 / Math.PI);
  W.camera.fov = w >= h ? 48 : 62; globe.camera.updateProjectionMatrix(); W.camera.updateProjectionMatrix();
  globe.setViewport(w, h);
  queueMicrotask(() => { if (LMS.length) renderFilter(); }); // option labels are shorter on narrow screens
}
addEventListener('resize', resize); resize();
const fitDist = () => (innerWidth / innerHeight < 0.8 ? 3.5 : 3.3);
globe.cam.dist = fitDist() + 0.8;

// ---------- landmarks & community ----------
let LMS = [];
let PLACES = [];
// the registry is metadata only; each model module is fetched on demand (globe mini on screen, card opened, flight)
const valid = (l) => l && typeof l.id === 'string' && (typeof l.build === 'function' || typeof l.load === 'function') && isFinite(l.lat) && isFinite(l.lon);
function ensureBuild(l) {
  if (typeof l.build === 'function') return Promise.resolve(l);
  if (!l._ld) l._ld = l.load().then((m) => { l.build = m.default; if (typeof l.build !== 'function') throw new Error('bad landmark ' + l.id); return l; })
    .catch((e) => { l._ld = null; throw e; });
  return l._ld;
}
// continents in travel order (eastward from Europe); chips, N-cycling and the passport follow this order
const CONTS = [['Europe', 'Europe', 50, 12], ['Africa', 'Africa', 0, 22], ['Asia', 'Asia', 28, 98], ['Oceania', 'Oceania', -30, 145], ['North America', 'N. America', 36, -95], ['South America', 'S. America', -18, -62]];
const contIdx = (c) => { const i = CONTS.findIndex((x) => x[0] === c); return i < 0 ? 99 : i; };
async function loadLandmarks() {
  let list = [];
  try { list = ((await import('./landmarks/index.js')).LANDMARKS || []).filter(valid); } catch (e) { list = []; }
  if (!list.length) list = (await import('./placeholder-landmarks.js')).LANDMARKS;
  LMS = list.map((l) => ({ ...l, kind: 'lm', facts: Array.isArray(l.facts) ? l.facts : [], color: l.color || '#ff7a59', code: l.countryCode || codeFor(l.country), city: l.city || '', country: l.country || '', cont: continentOf(l.lat, l.lon) }))
    .sort((a, b) => contIdx(a.cont) - contIdx(b.cont) || a.lon - b.lon);
  globe.setLoader(ensureBuild);
  globe.setLandmarks(LMS); globe.queueMinis(LMS); globe.setVisited(new Set(Object.keys(S.stamps)));
  renderFilter(); renderDests(); updateHud();/*<v2>*/ questUi(); grantStreak();/*</v2>*/
}
const imgCache = new Map();
function loadImg(src) {
  if (imgCache.has(src)) return imgCache.get(src);
  const p = new Promise((res) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.decoding = 'async'; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  imgCache.set(src, p); return p;
}
function cover(x, img, dx, dy, dw, dh) { const s = Math.max(dw / img.width, dh / img.height), w = dw / s, h = dh / s; x.drawImage(img, (img.width - w) / 2, (img.height - h) / 2, w, h, dx, dy, dw, dh); }
async function placeTextures(pl) {
  const img = await loadImg(pl.photo); if (!img) return;
  const c = document.createElement('canvas'); c.width = 160; c.height = 186; const x = c.getContext('2d');
  x.fillStyle = '#fff8ee'; x.beginPath(); x.roundRect ? x.roundRect(0, 0, 160, 186, 10) : x.rect(0, 0, 160, 186); x.fill();
  cover(x, img, 9, 9, 142, 140);
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#3f7de0' : '#ff6f61'; x.fillRect(9 + i * 18, 160, 14, 6); }
  x.fillStyle = '#7a6c98'; x.font = 'bold 13px sans-serif'; x.textAlign = 'center'; x.fillText(String(pl.name).slice(0, 18), 80, 182);
  pl.tex = new THREE.CanvasTexture(c); pl.tex.colorSpace = THREE.SRGBColorSpace;
  const c2 = document.createElement('canvas'); c2.width = 512; c2.height = 376; cover(c2.getContext('2d'), img, 0, 0, 512, 376);
  pl.big = new THREE.CanvasTexture(c2); pl.big.colorSpace = THREE.SRGBColorSpace;
}
function allPlaces() {
  const mine = S.mine.filter((m) => m.thumb && m.status !== 'rejected' && !PLACES.some((p) => p.id === m.cid)).map((m) => ({ id: m.cid || 'local-' + m.ts, name: m.name, city: m.city, country: m.country, lat: m.lat, lon: m.lon, photo: m.thumb, model: null, author: LB.name() || 'You', likes: 0, mine: true, status: m.status }));
  return [...PLACES, ...mine];
}
async function refreshPlaces() {
  const list = API.available === false ? [] : allPlaces();
  await Promise.all(list.map((p) => (p.tex ? null : placeTextures(p))));
  globe.setPlaces(list); renderDests();
}
async function loadCommunity() {
  PLACES = await API.places();
  if (!API.available) { refreshPlaces(); return; }
  refreshPlaces();
  if (S.mine.length) {
    const r = await API.mine(S.pid);
    if (r) { r.forEach((x) => { const m = S.mine.find((y) => y.cid === x.cid); if (m) { m.status = x.status === 'approved' && x.model === 'generating' ? 'generating' : x.status || m.status; m.likes = x.likes; } }); save(); refreshPlaces();
      const likes = r.reduce((a, x) => a + (x.likes || 0), 0); if (likes) LB.submit(SLUG, 'likes', likes); }
  }
}

// ---------- counts, ranks, achievements ----------
const N = () => {
  const lm = LMS.filter((l) => S.stamps[l.id]).length, c = Object.keys(S.countries).length;
  return { lm, lmTotal: LMS.length, c, cont: S.conts.length, total: lm + c + S.bonus };
};
const rankOf = (t) => RANKS.reduce((a, r) => (t >= r[1] ? r : a), RANKS[0]);
const ACH_IC = { first: '✈️', stamp5: '📮', stampAll: '🌟', c5: '🧭', cont: '🗺️', facts: '💡', photo: '📷', myst: '🔎', share: '🏞️', 'first-class': '🥂', streak: '🔥' };
function checkAch() {
  const n = N();
  ACH.forEach(([id, name, , test]) => { if (!S.ach.includes(id) && test(S, n)) { S.ach.push(id); setTimeout(() => { toast(`${ACH_IC[id]} Achievement: ${name}!`); sfx.chime(); }, 900); } });
  save();
}
function updateHud(bump) {
  const n = N(), r = rankOf(n.total);
/*<jam>  $('hStamps').textContent = n.lm + S.bonus + n.c; $('hCountries').textContent = n.c;</jam>*//*<v2>*/  $('hStamps').textContent = n.lm; $('hStamps').parentNode.title = 'Landmark stamps'; $('hCountries').textContent = n.c;/*</v2>*/
  $('hRank').textContent = '🎖 ' + r[0]; $('hRank').style.setProperty('--rc', r[2]);
  $('tRank').textContent = '🎖 ' + r[0] + ' traveller'; $('tRank').style.setProperty('--rc', r[2]);
  $('tStreak').textContent = S.streak.n > 1 ? `🔥 ${S.streak.n}-day streak` : '';/*<v2>*/ $('tStreak').textContent = DL.streakLabel();/*</v2>*/
  if (bump) document.querySelectorAll('.pill').forEach((p) => { p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); });
}

// ---------- UI helpers ----------
/*<jam>function toast(t, ms = 2600) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; $('toasts').appendChild(d); setTimeout(() => d.remove(), ms); }</jam>*//*<v2>*/
// ---------- v2 (website / CrazyGames / itch builds). The OpenGame jam build strips these blocks and restores the
// original lines (tools/portal/build_portal.py), so the frozen jam entry is unchanged. ----------
// toasts: one at a time (arrival used to stack 3 over the landmark); duplicates dropped; shorter when others wait
const TQ = [];
function toast(t, ms = 2600) { if (TQ.some((q) => q[0] === t)) return; TQ.push([t, ms]); if (TQ.length === 1) showToast(); }
function showToast() {
  const q = TQ[0]; if (!q) return;
  const d = document.createElement('div'); d.className = 'toast'; d.textContent = q[0]; $('toasts').appendChild(d);
  setTimeout(() => { d.remove(); TQ.shift(); showToast(); }, TQ.length > 1 ? Math.min(q[1], 2200) : q[1]);
}
// Daily Mystery: clues are revealed one at a time; fewer clues = more points. Separate board from the jam build's
// 'daily-<seed>' (different scoring), so the two never mix.
const MULT = [0, 1.5, 1, 0.6], MBOARD = 'mystery-';
function mysteryClueUi() {
  const n = M.place.clues.length, more = M.clues < Math.min(3, n) && !M.done;
  $('mMore').hidden = true;
  $('mNext').hidden = !more;
  if (more) $('mNext').innerHTML = `🔎 Reveal clue ${M.clues + 1} <small>score ×${MULT[M.clues]} → ×${MULT[M.clues + 1]}</small>`;
  $('mMul').textContent = `Clue ${M.clues}/${Math.min(3, n)} · score ×${MULT[M.clues]}`;
}
function passHead(b, n, r, nx) {
  const p = b.querySelector('p'); if (!p) return;
  const k = nx ? nx[1] - n.total : 0;
  p.innerHTML = `<span class="rankp" style="--rc:${r[2]}">🎖 ${r[0]}</span> &nbsp;${n.lm}/${n.lmTotal} landmarks · ${n.c} countr${n.c === 1 ? 'y' : 'ies'}${S.bonus ? ` · ${S.bonus} bonus` : ''}${nx ? ` · <span title="Landmark, country and bonus stamps all count">${esc(nx[0])} in ${k} more stamp${k === 1 ? '' : 's'}</span>` : ''}${S.streak.n > 1 ? ` · 🔥 ${S.streak.n} days` : ''}`;
}
// "Next stop" after a stamp: nearest unstamped landmark (inside the continent filter if one is set)
function nextStop(from) {
  const un = LMS.filter((l) => !S.stamps[l.id] && l.id !== from.id), inF = un.filter((l) => !DF.cont || l.cont === DF.cont);
  const pool = inF.length ? inF : un; if (!pool.length) return;
  const nx = pool.reduce((a, l) => (distKm(from, l) < distKm(from, a) ? l : a));
  const el = $('nextStop'), km = Math.round(distKm(from, nx));
  el.innerHTML = `<span>✈ Next stop: <b>${esc(nx.name)}</b> <small>${flag(nx.code)} ${km.toLocaleString('en-US')} km</small></span><button class="cta sm" id="nsGo">Fly</button><button class="x" id="nsX" aria-label="Close">✕</button>`;
  setTimeout(() => { if (G.mode === 'scene' && G.dest && G.dest.id === from.id) el.hidden = false; }, 1800);
  el.querySelector('#nsGo').onclick = () => { sfx.click(); el.hidden = true; back(() => fly(nx, false)); };
  el.querySelector('#nsX').onclick = () => { sfx.click(); el.hidden = true; };
}
// v2.1 (#8) continent sets: stamping every landmark of a continent completes its set (gold heading in the passport) and
// unlocks a traveller colour. (#2) streak milestones 3/7/14/30 unlock traveller colours too (granted once, DL.claim).
// (#10) Weekly Postcard Quest: 3 landmarks seeded by the UTC week (Monday 00:00 UTC); landing at all 3 in that week
// earns a quest ribbon. Website / CrazyGames / itch builds only (v2 blocks).
const CSET = { 'Europe': ['hatColor', '#c79a1b', 'Gold hat'], 'Africa': ['shirt', '#e07a2e', 'Savanna shirt'], 'Asia': ['pack', '#c8102e', 'Lacquer backpack'],
  'Oceania': ['hatColor', '#00a6c8', 'Reef hat'], 'North America': ['pack', '#2d6a4f', 'Forest backpack'], 'South America': ['shirt', '#06b38a', 'Rainforest shirt'] };
const SREW = { 3: ['hatColor', '#ff6b35', 'Ember hat'], 7: ['pack', '#ffb400', 'Sunbeam backpack'], 14: ['shirt', '#9b5de5', 'Twilight shirt'], 30: ['pants', '#22223b', 'Midnight shorts'] };
const contLms = (c) => LMS.filter((l) => l.cont === c);
const setDone = (c) => { const l = contLms(c); return l.length > 0 && l.every((x) => S.stamps[x.id]); };
if (!Array.isArray(S.gift)) S.gift = [];
function rewards() {
  return [...Object.entries(CSET).filter(([c]) => contLms(c).length).map(([c, r]) => ({ k: r[0], v: r[1], name: r[2], ok: setDone(c), how: `Stamp every ${c} landmark` })),
    ...Object.entries(SREW).map(([m, r]) => ({ k: r[0], v: r[1], name: r[2], ok: S.gift.includes(+m), how: `${m}-day streak` }))];
}
function grantStreak() {
  const t = []; for (const m of DL.pendingMilestones()) { const r = SREW[m]; if (!r) continue; if (!S.gift.includes(m)) S.gift.push(m); DL.claim(m); t.push(`🎁 ${r[2]} unlocked! (Passport → Traveller)`); }
  if (t.length) { save(); setTimeout(() => toast(t.join(' ')), 1400); }
}
function rewardHTML() {
  const rs = rewards(), lab = { hatColor: 'Hat', shirt: 'Shirt', pack: 'Backpack', pants: 'Shorts' };
  return `<div class="rew"><b>Rewards</b> <small>${rs.filter((r) => r.ok).length}/${rs.length}</small><div class="sw">${rs.filter((r) => r.ok).map((r) => `<button data-k="${r.k}" data-v="${r.v}" class="${S.look[r.k] === r.v ? 'on' : ''}" style="background:${r.v}" title="${esc(r.name)}" aria-label="${esc(r.name)} (${lab[r.k]})"></button>`).join('') || '<i>none yet</i>'}</div>
  <div class="swl">${rs.filter((r) => !r.ok).map((r) => `<button data-n="${esc(r.name)}" data-h="${esc(r.how)}" style="--c:${r.v}" aria-label="${esc(r.name)}, locked: ${esc(r.how)}">🔒<small>${esc(r.name)}</small></button>`).join('')}</div></div>`;
}
function setsUi(b) {
  b.querySelectorAll('.conth').forEach((h) => { const c = Object.keys(CSET).find((k) => h.firstChild && h.firstChild.textContent.trim() === k); if (!c) return;
    const ok = setDone(c); h.classList.toggle('set', ok); h.insertAdjacentHTML('beforeend', `<em>${ok ? '★ Set complete · ' : '🎁 '}${esc(CSET[c][2])}</em>`); });
  b.querySelectorAll('.swl button').forEach((x) => { x.onclick = () => { sfx.click(); toast(`🔒 ${x.dataset.n}: ${x.dataset.h}`); }; });
  const q = quest(), pp = b.querySelector('.pprog');
  if (pp && q.ids.length) pp.insertAdjacentHTML('afterend', `<p class="pquest">🗺 <b>Weekly quest</b> ${q.got.length}/3 · ${q.ids.map((id) => { const l = LMS.find((x) => x.id === id); return `<span class="${q.got.includes(id) ? 'ok' : ''}">${q.got.includes(id) ? '✓ ' : ''}${esc(l.name)}</span>`; }).join(' · ')} · ${q.done ? '🎀 done!' : weekLeft() + ' left'} · ribbons ${S.wqr || 0}</p>`);
}
// weekly quest: 3 landmarks from 3 different continents when possible (seeded, same for everyone)
const weekNo = () => Math.floor((DL.view().day + 3) / 7);
function weekLeft() { const ms = ((weekNo() + 1) * 7 - 3) * 864e5 - Date.now(), h = Math.max(0, ms / 36e5 | 0); return h >= 24 ? `${h / 24 | 0}d ${h % 24}h` : `${h}h`; }
function quest() {
  const w = weekNo(); if (!S.wq || S.wq.w !== w) S.wq = { w, got: [], done: false };
  if (!LMS.length) return { ...S.wq, ids: [] };
  let a = (w * 2654435761) >>> 0; const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pool = [...LMS].sort((x, y) => (x.id < y.id ? -1 : 1)), ids = [], used = new Set();
  for (let k = 0; k < 40 && ids.length < 3; k++) { const l = pool[rnd() * pool.length | 0]; if (ids.includes(l.id) || (used.has(l.cont) && k < 30)) continue; ids.push(l.id); used.add(l.cont); }
  return { ...S.wq, ids };
}
function questLand(d) {
  const q = quest(); if (!q.ids.includes(d.id) || S.wq.got.includes(d.id)) return;
  S.wq.got.push(d.id); if (S.wq.got.length >= 3 && !S.wq.done) { S.wq.done = true; S.wqr = (S.wqr || 0) + 1; setTimeout(() => { toast('🎀 Weekly quest complete! Ribbon earned'); confetti(); }, 3200); }
  else setTimeout(() => toast(`🗺 Weekly quest ${S.wq.got.length}/3: ${d.name} ✓`), 3200);
  save(); questUi();
}
function questUi() { const el = $('tQuest'); if (!el) return; const q = quest(); if (!q.ids.length) { el.textContent = ''; return; }
  el.innerHTML = `🗺 <b>Weekly quest</b> ${q.got.length}/3: ${q.ids.map((id) => esc((LMS.find((x) => x.id === id) || {}).name || id)).join(' · ')} <small>${q.done ? '🎀 done · new in ' + weekLeft() : weekLeft() + ' left'}</small>`; }
function setStampToast(d) { const c = d.cont; if (CSET[c] && setDone(c)) setTimeout(() => { toast(`🏅 ${c} set complete! ${CSET[c][2]} unlocked (Passport → Traveller)`); confetti(); }, 2600); }
/*</v2>*/
function confetti(x = innerWidth / 2, y = innerHeight * 0.45, n = 36) {
  if (reduce) n = 8;
  const cs = ['#ff7a6b', '#ffd166', '#3fb8a8', '#7a8cff', '#ff9ec7'];
  for (let i = 0; i < n; i++) { const d = document.createElement('i'); d.className = 'conf'; const a = Math.random() * 6.28, r = 80 + Math.random() * 220;
    d.style.cssText = `left:${x}px;top:${y}px;background:${cs[i % 5]};--x:${Math.cos(a) * r}px;--y:${Math.sin(a) * r + 120}px;--r:${Math.random() * 720}deg;z-index:41`;
    $('app').appendChild(d); setTimeout(() => d.remove(), 1300); }
}
const stampDate = (ts) => new Date(ts || Date.now()).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();
let sid = 0;
function stampSVG(title, mid, bottom, color, done = true) {
  const id = 'sa' + (sid++), t = String(title).toUpperCase().slice(0, 24), fs = Math.min(12.5, 200 / Math.max(1, t.length));
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><path id="${id}" d="M21,74 A40,40 0 1,1 99,74"/></defs>
<g fill="none" stroke="${color}"><circle cx="60" cy="60" r="55" stroke-width="3" stroke-dasharray="4 3"/><circle cx="60" cy="60" r="47" stroke-width="2.5"/><circle cx="60" cy="60" r="30" stroke-width="1.5" opacity=".6"/></g>
<text fill="${color}" font-size="${fs}" font-weight="900" letter-spacing="1" font-family="ui-rounded,system-ui,sans-serif"><textPath href="#${id}" startOffset="50%" text-anchor="middle">${esc(t)}</textPath></text>
<text x="60" y="68" font-size="26" text-anchor="middle">${mid}</text>
<text x="60" y="95" font-size="8" font-weight="900" fill="${color}" text-anchor="middle" font-family="ui-rounded,system-ui,sans-serif">${done ? esc(bottom) : '— — —'}</text>
<g fill="${color}">${[0, 1].map((i) => `<path d="M${i ? 99 : 21} 84l1.5 3h3l-2.4 2 1 3-3.1-2-3 2 1-3-2.4-2h3z" opacity=".8"/>`).join('')}</g></svg>`;
}
function countrySVG(name, code, ts) {
  const c = ['#3f7de0', '#2f9f80', '#c0305f', '#8a5cd6', '#d9822b'][hashN(name) % 5];
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><rect x="8" y="22" width="104" height="76" rx="10" fill="none" stroke="${c}" stroke-width="3"/><rect x="14" y="28" width="92" height="64" rx="6" fill="none" stroke="${c}" stroke-width="1.5" stroke-dasharray="3 2"/>
<text x="60" y="48" font-size="${name.length > 13 ? 8.5 : 11}" font-weight="900" fill="${c}" text-anchor="middle" font-family="ui-rounded,system-ui,sans-serif">${esc(name.toUpperCase().slice(0, 20))}</text>
<text x="60" y="73" font-size="22" text-anchor="middle">${flag(code)}</text><text x="60" y="87" font-size="7.5" font-weight="900" fill="${c}" text-anchor="middle" font-family="ui-rounded,system-ui,sans-serif">ARRIVED · ${esc(stampDate(ts))}</text></svg>`;
}
function stampFx(svg) {
  const el = $('stampFx'); el.innerHTML = `<div class="big">${svg}</div>`; sfx.stamp();
  setTimeout(() => confetti(innerWidth / 2, innerHeight * 0.45), 300);
  setTimeout(() => { el.innerHTML = ''; }, 1900);
}

// ---------- modal ----------
let modalClose = null;
function openModal(name, html, onClose) {
  if (G.modal && modalClose) { const f = modalClose; modalClose = null; f(true); }
  G.modal = name; $('mBody').innerHTML = html; $('modal').classList.remove('off'); modalClose = onClose || null;
  const mb = $('modal').querySelector('.mbox'); mb.style.animation = 'none'; void mb.offsetWidth; mb.style.animation = '';
  setTimeout(() => { const f = $('mBody').querySelector('button,input'); if (f && !coarse) f.focus({ preventScroll: true }); }, 50);
  return $('mBody');
}
function closeModal() {
  if (!G.modal) return; G.modal = null; $('modal').classList.add('off');
  const f = modalClose; modalClose = null; f && f(false);
}
$('modalX').onclick = () => { sfx.click(); closeModal(); };
$('modal').addEventListener('pointerdown', (e) => { if (e.target === $('modal')) closeModal(); });

// ---------- title / modes ----------
function setMode(m) {
  G.mode = m;
  const g = m === 'globe', sc = m === 'scene';
  $('title').classList.toggle('off', m !== 'title');
  $('hud').classList.toggle('off', !(g || sc));
  $('gside').hidden = !g; $('dbar').hidden = !g;
  if (!g) $('glabels').textContent = '';
  $('bBack').hidden = !sc; $('bPhoto').hidden = !(g || sc);
  $('mh').classList.toggle('off', m !== 'mystery');
  $('pick').classList.toggle('off', m !== 'pick');
  $('photo').classList.toggle('off', m !== 'photo');
  $('act').hidden = !sc || !W.near;/*<v2>*/ if (!sc) $('nextStop').hidden = true;/*</v2>*/
  if (!g) cardOff();
  $('hint').textContent = g ? (coarse ? 'Drag to spin · Pinch to zoom · Tap a pin' : 'Drag to spin · Scroll to zoom · Click a pin  (N = next, Enter = fly)') : sc ? (coarse ? 'Tap to walk · Drag to look around' : 'WASD / arrows or click to walk · Drag to look · E interact · P photo · Esc globe') : '';
  if (g && LMS.length) tutorialHand();
  else $('hand').classList.add('off');
}
function start() {
  if (G.mode !== 'title' && G.mode !== 'loading') return;
  unlock(); sfx.pop(); setMode('globe');
  const l = S.loc || { lat: 30, lon: 15 };
  globe.focus(l.lat, l.lon, fitDist(), 1.4);
  if (S.streak.n > 1 && !G.streakShown) { G.streakShown = 1; setTimeout(() => toast(`🔥 ${S.streak.n}-day travel streak!`), 1200); }
}
game.start = start;
$('bPlay').onclick = start;
$('bDaily').onclick = () => { start(); mystery(); };
$('tLB').onclick = $('bLB').onclick = () => { sfx.click(); openLB(); };
$('tHelp').onclick = () => { sfx.click(); help(); };
$('tSet').onclick = $('bSet').onclick = () => { sfx.click(); settings(); };
function openLB() {
  const seed = LB.dailySeed();
/*<jam>  LB.openPanel(SLUG, [{ id: 'countries', label: 'Countries' }, { id: 'stamps', label: 'Stamps' }, { id: 'likes', label: 'Postcard likes' }, { id: 'daily-' + seed, label: "Today's Mystery" }], { onClose: () => { G.lbOpen = false; } });</jam>*//*<v2>*/  LB.openPanel(SLUG, [{ id: 'countries', label: 'Countries' }, { id: 'stamps', label: 'Stamps' }, { id: 'likes', label: 'Postcard likes' }, { id: MBOARD + seed, label: "Today's Mystery" }], { onClose: () => { G.lbOpen = false; } });/*</v2>*/
}
function countdown() { const now = new Date(), nx = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1), s = Math.max(0, (nx - now) / 1000 | 0); return `${s / 3600 | 0}h ${String((s % 3600) / 60 | 0).padStart(2, '0')}m`; }
/*<jam>setInterval(() => { const d = S.myst && S.myst.seed === LB.dailySeed(); $('tDaily').textContent = d ? `done ✓ · next in ${countdown()}` : `new today · ${countdown()} left`; const c = document.querySelector('#mBody .cd'); if (c) c.textContent = countdown(); }, 1000);</jam>*//*<v2>*/
setInterval(() => { const l = DL.label(); $('tDaily').textContent = l.short; $('bDaily').setAttribute('aria-label', 'Daily Mystery: ' + l.long); $('bDaily').classList.toggle('dn', l.done); if (G.mode === 'title') $('tStreak').textContent = DL.streakLabel(); const c = document.querySelector('#mBody .cd'); if (c) c.textContent = countdown(); }, 1000);/*</v2>*/

// ---------- destination chips + card ----------
let sel = null;
// destination filter: continent select + search box (both narrow the chips and the N / Tab cycle)
const DF = { cont: '', q: '' };
const fold = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd');
const matches = (d) => (!DF.cont || (d.cont || continentOf(d.lat, d.lon)) === DF.cont) &&
  (!DF.q || [d.name, d.city, d.country].some((t) => fold(t).includes(DF.q)));
const destList = () => [...LMS, ...(API.available === false ? [] : allPlaces().map((p) => ({ ...p, kind: 'place' })))].filter(matches);
function renderFilter() {
  const el = $('dCont'); if (!el) return;
  const cnt = (c) => { const l = LMS.filter((x) => !c || x.cont === c); return `${l.filter((x) => S.stamps[x.id]).length}/${l.length}`; };
  el.innerHTML = `<option value="">🌍 ${innerWidth > 700 ? 'All places' : 'All'} · ${cnt('')}</option>` + CONTS.filter(([c]) => LMS.some((l) => l.cont === c)).map(([c, short]) => `<option value="${esc(c)}"${DF.cont === c ? ' selected' : ''}>${esc(short)} · ${cnt(c)}</option>`).join('');
  el.value = DF.cont;
}
function renderDests() {
  const box = $('dests'); box.innerHTML = '';
  const list = destList();
  if (!list.length) { const e = document.createElement('div'); e.className = 'chip none'; e.textContent = DF.q ? 'No place matches — try another name' : 'No places here yet'; box.appendChild(e); }
  list.forEach((d) => {
    const b = document.createElement('button'); b.className = 'chip' + (d.kind === 'place' ? ' place' : '') + (sel && sel.id === d.id ? ' sel' : ''); b.setAttribute('role', 'listitem');
    b.style.setProperty('--c', d.kind === 'place' ? '#6fb6ff' : d.color);
    b.innerHTML = `<span class="d">${S.stamps[d.id] ? '✓' : d.kind === 'place' ? '📷' : ''}</span>${esc(d.name)}`;
    b.onclick = () => { sfx.click(); select(d); }; box.appendChild(b);
  });
  const sb = box.querySelector('.chip.sel'); if (sb) { const l = sb.offsetLeft, r = l + sb.offsetWidth; if (l < box.scrollLeft || r > box.scrollLeft + box.clientWidth) box.scrollLeft = l - (box.clientWidth - sb.offsetWidth) / 2; }
}
$('dCont').onchange = (e) => {
  DF.cont = e.target.value; sfx.click(); renderDests(); $('dests').scrollLeft = 0;
  const c = CONTS.find((x) => x[0] === DF.cont);
  if (c && G.mode === 'globe') { if (sel && !matches(sel)) cardOff(); globe.focus(c[2], c[3], Math.max(2.5, fitDist() - 0.5), 1.2); }
  e.target.blur();
};
$('dSearch').oninput = (e) => { DF.q = fold(e.target.value.trim()); renderDests(); $('dests').scrollLeft = 0; };
$('dSearch').onkeydown = (e) => {
  if (e.key === 'Enter') { const d = destList()[0]; if (d) { sfx.click(); select(d); } e.preventDefault(); }
  if (e.key === 'Escape') { e.target.value = ''; DF.q = ''; renderDests(); e.target.blur(); }
  e.stopPropagation();
};
function cycleDest(dir) {
  const list = destList().filter((d) => d.kind === 'lm'), pool = list.length ? list : LMS;
  if (!pool.length) return;
  const i = sel ? pool.findIndex((l) => l.id === sel.id) : -1;
  select(pool[i < 0 ? (dir > 0 ? 0 : pool.length - 1) : (i + dir + pool.length) % pool.length]);
}
$('dests').addEventListener('wheel', (e) => { const b = e.currentTarget; if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && b.scrollWidth > b.clientWidth) { b.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
function findDest(id) { return LMS.find((l) => l.id === id) || allPlaces().map((p) => ({ ...p, kind: 'place' })).find((p) => p.id === id) || null; }
function select(d) {
  sel = d; globe.select(d.id);
  if (d.kind === 'lm') ensureBuild(d).catch(() => { /* offline: retried on flight */ }); S.tut.g = 1; $('hand').classList.add('off');
  const wide = innerWidth > 700; globe.focus(d.lat - (wide ? 0 : 16), d.lon - (wide ? 9 : 0), Math.min(globe.cam.dist, wide ? 2.4 : 2.7), 1.1);
  const lm = d.kind === 'lm', code = lm ? d.code : codeFor(d.country);
  $('cFlag').textContent = flag(code);
  $('cName').textContent = d.name;
  $('cSub').textContent = [d.city, d.country].filter(Boolean).join(', ') + (lm ? '' : ' · by ' + d.author);
  const ci = $('cImg');
  if (lm) { ci.style.setProperty('--cg', `linear-gradient(135deg,${d.color},#ffd9a8)`); ci.innerHTML = `<div style="width:96px;height:96px;transform:rotate(-8deg);opacity:${S.stamps[d.id] ? 1 : 0.55}">${stampSVG(d.name, flag(code), stampDate(S.stamps[d.id]), '#fff', true)}</div>`; }
  else { ci.style.setProperty('--cg', 'linear-gradient(135deg,#6fb6ff,#c7a6ff)'); ci.innerHTML = `<img alt="" src="${esc(d.photo)}">`; }
  $('cFact').textContent = lm ? (d.facts[hashN(d.id + dkey()) % Math.max(1, d.facts.length)] || 'A famous place waiting for your visit.') : `A postcard shared by ${d.author}.`;
  $('cFact').hidden = !$('cFact').textContent;
  const meta = [];
  if (lm) meta.push(S.stamps[d.id] ? '<span class="ok">✓ Stamped</span>' : '<span>Stamp to collect</span>', `<span>${esc(continentOf(d.lat, d.lon))}</span>`);
  else { meta.push(d.mine && d.status !== 'approved' && d.status !== 'live' ? `<span>${statusTxt(d.status)}</span>` : ''); if (!d.mine) meta.push(`<button id="cLike" class="${S.liked.includes(d.id) ? 'on' : ''}" aria-label="Like this postcard">❤ ${d.likes || 0}</button>`); }
  if (S.countries[d.country]) meta.push('<span class="ok">Country visited</span>');/*<v2>*/
  if (lm && quest().ids.includes(d.id)) meta.push(`<span class="${S.wq.got.includes(d.id) ? 'ok' : 'q'}">🗺 Weekly quest${S.wq.got.includes(d.id) ? ' ✓' : ''}</span>`);/*</v2>*/
  $('cMeta').innerHTML = meta.join('');
  const lk = $('cLike'); if (lk) lk.onclick = () => like(d, lk);
  $('cFirst').hidden = false;
  $('card').classList.remove('off'); sfx.pop(); renderDests();
}
function cardOff() { $('card').classList.add('off'); sel = null; globe.select(null); }
$('cardX').onclick = () => { sfx.click(); cardOff(); renderDests(); };
$('cFly').onclick = () => { if (sel) fly(sel, false); };
$('cFirst').onclick = async () => { if (!sel) return; const d = sel; sfx.click(); const ok = await Ads.reward('first-class-flight'); if (ok) fly(d, true); };
async function like(d, btn) {
  if (S.liked.includes(d.id)) { toast('You already liked this postcard ❤'); return; }
  S.liked.push(d.id); d.likes = (d.likes || 0) + 1; save(); sfx.pop();
  const p = PLACES.find((x) => x.id === d.id); if (p) p.likes = d.likes;
  if (btn) { btn.classList.add('on'); btn.textContent = '❤ ' + d.likes; }
  confetti(innerWidth / 2, innerHeight / 2, 12);
  const r = await API.like(d.id, S.pid);
  if (r.ok && r.likes != null) { d.likes = r.likes; if (p) p.likes = r.likes; if (btn) btn.textContent = '❤ ' + r.likes; }
  else if (r.error === 'own-place') toast('That is your own postcard 😊');
  else if (!r.ok && !r.status) toast('Saved your like — it will count when you are online.');
}
const statusTxt = (s) => ({ pending: '⏳ Pending review', generating: '🛠 Generating 3D', approved: '✅ Live', live: '✅ Live', rejected: '✖ Not approved' }[s] || '⏳ Pending review');

function tutorialHand() {
  if (S.tut.g || !LMS.length) return;
  const h = $('hand'); h.classList.remove('off');
  const tick = () => {
    if (S.tut.g || G.mode !== 'globe') { h.classList.add('off'); return; }
    const w = innerWidth, hh = innerHeight; let best = null;
    LMS.forEach((l) => { const p = globe.screenOf(l.id, w, hh); if (p && p.front && p.x > 60 && p.x < w - 60 && p.y > 120 && p.y < hh - 140 && (!best || Math.abs(p.x - w / 2) < Math.abs(best.x - w / 2))) best = p; });
    if (best) { h.style.left = best.x - 12 + 'px'; h.style.top = best.y + 4 + 'px'; h.classList.remove('off'); } else h.classList.add('off');
    setTimeout(tick, 500);
  };
  tick();
}

// ---------- name labels on the globe (only when zoomed in; decluttered like the minis) ----------
const labelPool = [];
let labelsOn = false;
function drawLabels() {
  const box = $('glabels');
  const on = G.mode === 'globe' && !G.modal && !globe.flying && globe.cam.dist < 2.75;
  if (!on) { if (labelsOn) { labelPool.forEach((e) => { e.hidden = true; }); labelsOn = false; } return; }
  labelsOn = true;
  const taken = [], out = [], top = 64, bottom = innerHeight - 96;
  for (const p of globe.shownPins()) {
    const d = LMS.find((l) => l.id === p.id); if (!d || p.y < top || p.y > bottom || p.x < 8 || p.x > innerWidth - 8) continue;
    const w = d.name.length * 6.4 + 16, x = Math.min(innerWidth - w / 2 - 4, Math.max(w / 2 + 4, p.x)), r = { x0: x - w / 2, x1: x + w / 2, y0: p.y + 4, y1: p.y + 24 };
    p.x = x;
    if (taken.some((t) => r.x0 < t.x1 + 4 && r.x1 > t.x0 - 4 && r.y0 < t.y1 + 2 && r.y1 > t.y0 - 2)) continue;
    taken.push(r); out.push([d, p]);
  }
  while (labelPool.length < out.length) {
    const e = document.createElement('button'); e.className = 'glab'; e.tabIndex = -1;
    e.onclick = () => { const d = LMS.find((l) => l.id === e.dataset.id); if (d) { sfx.click(); select(d); } };
    box.appendChild(e); labelPool.push(e);
  }
  labelPool.forEach((e, i) => {
    const o = out[i]; if (!o) { e.hidden = true; return; }
    const [d, p] = o; e.hidden = false;
    if (e.dataset.id !== d.id) { e.dataset.id = d.id; e.textContent = (S.stamps[d.id] ? '✓ ' : '') + d.name; e.style.setProperty('--c', d.color); }
    e.classList.toggle('sel', !!(sel && sel.id === d.id));
    e.style.transform = `translate(${Math.round(p.x)}px,${Math.round(p.y + 6)}px) translateX(-50%)`;
  });
}

// ---------- flight & scenes ----------
function fly(d, first) {
  if (G.mode !== 'globe') return;
  cardOff(); sfx.whoosh(); S.tut.g = 1;
  const from = S.loc || v2ll(globe.camera.position);
  const ready = d.kind === 'lm' ? ensureBuild(d).catch(() => null) : Promise.resolve();
  const arrive = () => { $('fade').classList.add('on'); Promise.all([ready, new Promise((r) => setTimeout(r, 480))]).then(() => enterDest(d, first)); };
  if (first) { G.mode = 'flight'; setMode('flight'); arrive(); return; }
  setMode('flight'); globe.fly(from, d, arrive);
}
function enterDest(d, first) {
  const lm = d.kind === 'lm';
  const dest = { ...d, biome: biomeAt(d.lat, d.lon), photoTex: d.big || null,
    facts: lm ? d.facts : [`This postcard was shared by ${d.author}.`, d.city ? `It shows a place in ${d.city}${d.country ? ', ' + d.country : ''}.` : ''].filter(Boolean),
    gallery: API.available === false ? [] : allPlaces().filter((p) => p.id !== d.id && distKm(p, d) < 1500).map((p) => ({ ...p, tex: p.big || null })) };
  dest.group = null; if (lm && typeof d.build === 'function') { try { dest.group = lmGroup(d); } catch (e) { /* broken landmark: empty island */ } }
  W.enter(dest, S.look);
  view = 'world'; setMode('scene'); G.dest = d;
  S.loc = { lat: d.lat, lon: d.lon }; S.flights++;/*<v2>*/ played(); if (lm) questLand(d);/*</v2>*/
  const cont = continentOf(d.lat, d.lon); if (!S.conts.includes(cont)) S.conts.push(cont);
  setTimeout(() => $('fade').classList.remove('on'), 80);
  const ban = $('banner'); ban.innerHTML = `<small>GREETINGS FROM</small><b>${esc(d.city || d.name)}</b>`; ban.classList.remove('off');
  setTimeout(() => ban.classList.add('off'), 2600);
  let delay = 2300;
  if (d.country && !S.countries[d.country]) {
    S.countries[d.country] = { code: lm ? d.code : codeFor(d.country), ts: Date.now() };
    setTimeout(() => { stampFx(countrySVG(d.country, S.countries[d.country].code, Date.now())); toast(`${flag(S.countries[d.country].code)} New country: ${d.country}!`); updateHud(true); }, delay); delay += 2000;
    LB.submit(SLUG, 'countries', Object.keys(S.countries).length);
  }
  if (first && !S.bonusFor[d.id]) { S.bonusFor[d.id] = 1; S.bonus++; setTimeout(() => { stampFx(stampSVG('First Class', '✈️', stampDate(), '#c79a1b')); toast('🥂 Bonus first-class stamp!'); updateHud(true); }, delay); LB.submit(SLUG, 'stamps', N().total); }
  if (!S.tut.s) setTimeout(() => { if (G.mode === 'scene') toast(lm ? 'Find the striped stamp booth to stamp your passport! 📮' : 'Walk around and enjoy this postcard place! 📷', 3800); }, 2800);
  save(); updateHud(); checkAch();
}
W.onLand = () => sfx.land();
W.onNear = (h) => {
  const a = $('act'); if (!h || G.mode !== 'scene') { a.hidden = true; return; }
  const t = { sign: 'Read sign', booth: S.stamps[W.dest?.id] ? 'Stamp booth ✓' : 'Stamp passport', photo: 'Take a photo', gallery: 'View postcard', postcard: 'View postcard' }[h.type];
  a.innerHTML = (coarse ? '' : '<kbd>E</kbd>') + t; a.hidden = false; a.style.animation = 'none'; void a.offsetWidth; a.style.animation = '';
};
$('act').onclick = () => { if (W.near) interact(W.near); };
W.onInteract = (h) => interact(h);
let factT = 0;
function interact(h) {
  if (G.mode !== 'scene' || G.modal) return;
  const d = G.dest;
  if (h.type === 'sign') {
    const f = $('fact'); f.textContent = h.text; f.classList.remove('off'); sfx.pop();
    clearTimeout(factT); factT = setTimeout(() => f.classList.add('off'), 14000); G.factAt = h;
    const k = d.id + ':' + h.i; if (!S.facts.includes(k)) { S.facts.push(k); save(); checkAch(); }
  } else if (h.type === 'booth') {
    if (S.stamps[d.id]) { toast('Already stamped here — try another landmark! ✈'); sfx.click(); return; }
    S.stamps[d.id] = Date.now(); S.tut.s = 1; save();
    stampFx(stampSVG(d.name, flag(d.code), stampDate(), d.color)); W.pose = 'wave';
    setTimeout(() => { toast(`📮 ${d.name} stamp collected!`); updateHud(true); }, 700);
    globe.setVisited(new Set(Object.keys(S.stamps))); renderFilter();
    const n = N(); LB.submit(SLUG, 'stamps', n.total).then((r) => { if (r && r.best === n.total && !LB.name() && !G.nickAsked) { G.nickAsked = 1; setTimeout(() => toast('🏆 Set a nickname in 🏆 Leaderboards to appear on the boards!', 4200), 2500); } });
    checkAch(); renderDests();/*<v2>*/ W.onNear(W.near); nextStop(d); setStampToast(d);/*</v2>*/
  } else if (h.type === 'photo') { W.facePhoto(); photo(true); }
  else if (h.type === 'gallery' || h.type === 'postcard') placeModal(h.place || d);
}
function placeModal(p) {
  const mine = p.mine;
  const b = openModal('place', `<h2>📷 ${esc(p.name)}</h2><p style="margin:0 0 8px;color:#7a6c98;font-weight:800">${esc([p.city, p.country].filter(Boolean).join(', '))} · shared by ${esc(p.author)}</p>
  <img alt="" src="${esc(p.photo)}" style="width:100%;max-height:46vh;object-fit:cover;border-radius:14px;border:8px solid #fff;box-shadow:0 6px 18px rgba(0,0,0,.15)">
  <div class="bt">${mine ? `<span class="crow"><span>${statusTxt(p.status)}</span></span>` : `<button class="cta sm" id="pLike">${S.liked.includes(p.id) ? '❤ Liked' : '❤ Like'} · ${p.likes || 0}</button>`}${G.mode === 'scene' && G.dest.id !== p.id ? '<button class="cta alt sm" id="pVisit">✈ Visit</button>' : ''}</div>`);
  const l = b.querySelector('#pLike'); if (l) l.onclick = () => { like(p, null); l.textContent = '❤ Liked · ' + p.likes; };
  const v = b.querySelector('#pVisit'); if (v) v.onclick = () => { closeModal(); back(() => { const d = findDest(p.id); if (d) fly(d, false); }); };
}
function back(then) {
  if (G.mode === 'photo') photo(false);
  if (G.mode !== 'scene') return;
  $('fade').classList.add('on'); $('fact').classList.add('off'); sfx.whoosh();
  setTimeout(() => {
    W.exit(); view = 'globe'; setMode('globe');
    const l = S.loc; globe.cam.tw = null; if (l) { globe.cam.lat = l.lat; globe.cam.lon = l.lon; globe.cam.dist = 1.7; globe.focus(l.lat, l.lon, fitDist() - 0.4, 1.6); }
    $('fade').classList.remove('on'); then && setTimeout(then, 300);
  }, 450);
}
$('bBack').onclick = () => { sfx.click(); back(); };

// ---------- photo mode ----------
const FILTERS = [['Natural', 'none'], ['Warm', 'sepia(.25) saturate(1.3) brightness(1.05)'], ['Vintage', 'sepia(.55) contrast(.9) brightness(1.08) saturate(.9)'], ['Mono', 'grayscale(1) contrast(1.1)'], ['Dreamy', 'saturate(1.25) brightness(1.1) contrast(.88) hue-rotate(-8deg)'], ['Pop', 'saturate(1.7) contrast(1.08)']];
let filt = 0, frameOn = true, photoFrom = null;
function photo(on) {
  if (on) {
    if (G.mode !== 'scene' && G.mode !== 'globe') return;
    photoFrom = G.mode; cardOff(); setMode('photo'); W.photoMode = true;
    $('pcap').textContent = 'Greetings from ' + (photoFrom === 'scene' ? (G.dest.city || G.dest.name) : 'Postcard Planet') + '!';
    renderFilters();
  } else if (G.mode === 'photo') { W.photoMode = false; $('c').style.filter = ''; W.pose = null; setMode(photoFrom || 'globe'); }
}
function renderFilters() {
  $('filters').innerHTML = FILTERS.map((f, i) => `<button class="${i === filt ? 'on' : ''}" data-i="${i}">${f[0]}</button>`).join('');
  $('filters').querySelectorAll('button').forEach((b) => { b.onclick = () => { filt = +b.dataset.i; sfx.click(); renderFilters(); }; });
  $('c').style.filter = FILTERS[filt][1] === 'none' ? '' : FILTERS[filt][1];
  $('pframe').classList.toggle('hide', !frameOn);
}
$('bPhoto').onclick = () => { sfx.click(); if (G.mode === 'scene') W.facePhoto(); photo(true); };
$('phX').onclick = () => { sfx.click(); photo(false); };
$('phFrame').onclick = () => { frameOn = !frameOn; sfx.click(); renderFilters(); };
$('phSnap').onclick = () => savePhoto();
function savePhoto() {
  const cv = renderer.domElement;
  render();
  const out = document.createElement('canvas'); out.width = cv.width; out.height = cv.height; const x = out.getContext('2d');
  if (FILTERS[filt][1] !== 'none') x.filter = FILTERS[filt][1];
  x.drawImage(cv, 0, 0); x.filter = 'none';
  if (frameOn) {
    const b = Math.round(Math.min(out.width, out.height) * 0.035), s = out.width / innerWidth;
    x.fillStyle = '#fff8ee'; x.fillRect(0, 0, out.width, b); x.fillRect(0, out.height - b * 2.6, out.width, b * 2.6); x.fillRect(0, 0, b, out.height); x.fillRect(out.width - b, 0, b, out.height);
    x.fillStyle = '#e64d6b'; x.font = `900 ${Math.round(b * 1.3)}px ui-rounded,system-ui,sans-serif`; x.textBaseline = 'middle';
    x.fillText($('pcap').textContent, b * 1.2, out.height - b * 1.3);
    x.fillStyle = '#7a6c98'; x.font = `800 ${Math.round(b * 0.7)}px ui-rounded,system-ui,sans-serif`; x.textAlign = 'right'; x.fillText('Postcard Planet · ' + stampDate(), out.width - b * 1.2, out.height - b * 1.3);
    for (let i = 0; i * 18 * s < out.width; i++) { x.fillStyle = i % 2 ? '#3f7de0' : '#ff6f61'; x.fillRect(i * 18 * s, 0, 10 * s, b * 0.35); }
  }
  const fl = document.createElement('div'); fl.style.cssText = 'position:absolute;inset:0;background:#fff;z-index:50;transition:opacity .5s;pointer-events:none'; $('app').appendChild(fl); requestAnimationFrame(() => { fl.style.opacity = 0; }); setTimeout(() => fl.remove(), 600);
  sfx.shutter();
  try {
    out.toBlob((blob) => { if (!blob) return; const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `postcard-${(G.dest && G.dest.id) || 'planet'}.png`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');
  } catch (e) { toast('Could not save the photo here.'); return; }
  S.photos++; save(); checkAch(); toast('📸 Postcard saved!');
}

// ---------- passport ----------
let ppTab = 'stamps';
function openPassport(tab = ppTab) {
  ppTab = tab; const n = N(), r = rankOf(n.total), nx = RANKS.find((x) => x[1] > n.total);
  const tabs = [['stamps', '📮 Landmarks'], ['countries', '🌍 Countries'], ['ach', '🏅 Achievements'], ['look', '🎒 Traveller']];
  let body = '';
  const stampEl = (l) => `<div class="st ${S.stamps[l.id] ? '' : 'no'}" style="--r:${(hashN(l.id) % 20) - 10}deg">${stampSVG(l.name, flag(l.code), stampDate(S.stamps[l.id]), l.color, !!S.stamps[l.id])}${esc(l.city || l.name)}</div>`;
  if (tab === 'stamps') body = `<p class="pprog"><b>${n.lm}</b> / ${n.lmTotal} landmark stamps<i style="--p:${n.lmTotal ? (n.lm / n.lmTotal * 100).toFixed(1) : 0}%"></i></p><div class="book">${[...CONTS.map((c) => c[0]), ''].map((c) => {
    const ls = LMS.filter((l) => (c ? l.cont === c : contIdx(l.cont) === 99)); if (!ls.length) return '';
    return `<h4 class="conth">${esc(c || 'Elsewhere')} <span>${ls.filter((l) => S.stamps[l.id]).length}/${ls.length}</span></h4><div class="stamps">${ls.map(stampEl).join('')}</div>`;
  }).join('')}${S.bonus ? `<h4 class="conth">Bonus</h4><div class="stamps"><div class="st" style="--r:6deg">${stampSVG('First Class', '✈️', '× ' + S.bonus, '#c79a1b')}Bonus stamps</div></div>` : ''}</div>`;
  if (tab === 'countries') { const cs = Object.entries(S.countries); body = `<div class="book">${cs.length ? `<div class="stamps">${cs.map(([nm, v]) => `<div class="st" style="--r:${(hashN(nm) % 16) - 8}deg">${countrySVG(nm, v.code, v.ts)}</div>`).join('')}</div>` : '<p style="text-align:center;font-weight:800;color:#8a7ca8">No countries yet — fly somewhere to get your first entry stamp! ✈</p>'}</div><p style="font-weight:800;color:#7a6c98">Continents: ${S.conts.length ? esc(S.conts.join(' · ')) : '—'}</p>`; }
  if (tab === 'ach') body = `<div class="ach">${ACH.map(([id, nm, ds]) => `<div class="${S.ach.includes(id) ? 'on' : ''}"${id === 'share' ? ' data-ugc' : ''}><i>${ACH_IC[id]}</i><span>${esc(nm)}<small>${esc(ds)}</small></span></div>`).join('')}</div>`;
  if (tab === 'look') body = lookHTML();/*<v2>*/
  if (tab === 'look') body = body.replace(/<\/div><\/div>$/, rewardHTML() + '</div></div>');/*</v2>*/
  const b = openModal('passport', `<h2>📘 Passport</h2><p style="margin:-4px 0 10px;font-weight:800"><span class="rankp" style="--rc:${r[2]}">🎖 ${r[0]}</span> &nbsp;${n.total} stamps${nx ? ` · ${nx[1] - n.total} more for ${nx[0]}` : ''}${S.streak.n > 1 ? ` · 🔥 ${S.streak.n} days` : ''}</p>
  <div class="tabs">${tabs.map(([k, t]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${t}</button>`).join('')}</div>${body}`);
  b.querySelectorAll('.tabs button').forEach((x) => { x.onclick = () => { sfx.click(); openPassport(x.dataset.t); }; });/*<v2>*/ passHead(b, n, r, nx); setsUi(b);/*</v2>*/
  if (tab === 'look') bindLook(b);
}
game.openPassport = (t) => openPassport(t);
$('bPass').onclick = () => { sfx.click(); openPassport(); };
const SW = { hatColor: ['#ffd166', '#ff7a6b', '#3fb8a8', '#7a8cff', '#ff9ec7', '#fff7ea', '#4b4462'], shirt: ['#ff7a6b', '#ffd166', '#5fd39a', '#54c6eb', '#b99cff', '#ff9ec7', '#ffffff'], pack: ['#3fa7a0', '#ff9f43', '#7a8cff', '#e64d6b', '#8f6240', '#4b4462'], skin: ['#f7d9c4', '#f2c7a5', '#d9a17c', '#a8714f', '#7a4f36'], pants: ['#4a5f9c', '#2f9f80', '#8a6a4f', '#4b4462', '#c0305f'] };
function lookHTML() {
  const L = S.look, row = (k, label) => `<div>${label}<div class="sw">${SW[k].map((c) => `<button data-k="${k}" data-v="${c}" class="${L[k] === c ? 'on' : ''}" style="background:${c}" aria-label="${label} ${c}"></button>`).join('')}</div></div>`;
  return `<div class="trav"><div class="av ${L.hat}" style="--skin:${L.skin};--shirt:${L.shirt};--hat:${L.hatColor};--pack:${L.pack}"><div class="pk"></div><div class="bd"></div><div class="hd"></div><div class="ht"></div></div>
  <div class="opts"><div>Hat<div class="sw">${['sun', 'cap', 'beanie', 'beret', 'none'].map((h) => `<button class="t ${L.hat === h ? 'on' : ''}" data-k="hat" data-v="${h}">${h === 'sun' ? 'Sun hat' : h[0].toUpperCase() + h.slice(1)}</button>`).join('')}</div></div>
  ${row('hatColor', 'Hat colour')}${row('shirt', 'Shirt')}${row('pants', 'Shorts')}${row('pack', 'Backpack')}${row('skin', 'Skin tone')}</div></div>`;
}
function bindLook(b) { b.querySelectorAll('.sw button').forEach((x) => { x.onclick = () => { S.look[x.dataset.k] = x.dataset.v; save(); sfx.pop(); W.setLook(S.look); openPassport('look'); }; }); }

// ---------- settings / help ----------
function settings() {
  const b = openModal('settings', `<h2>⚙ Settings</h2>
  <div class="setr">Sound effects <button class="tg ${S.sound ? 'on' : ''}" id="sS" aria-label="Sound effects"></button></div>
  <div class="setr">Music <button class="tg ${S.music ? 'on' : ''}" id="sM" aria-label="Music"></button></div>
  <div class="setr" style="flex-wrap:wrap">Nickname <span style="display:flex;gap:6px"><input id="sN" maxlength="16" value="${esc(LB.name())}" placeholder="Traveller" style="width:130px;border:2px solid #e3d9ff;border-radius:10px;padding:6px 8px;font:inherit"><button class="cta sm" id="sNs" style="padding:6px 12px">Save</button></span>${LB.privacyNote('flex:1 1 100%;margin:6px 0 0;text-align:left;font-weight:600')}</div>
  <div class="setr">How to play <button class="cta ghost sm" id="sH">Open</button></div>
  <div class="setr">Reset all progress <button class="cta ghost sm" id="sR">Reset…</button></div>`);
  b.querySelector('#sS').onclick = (e) => { S.sound = Au.sound = !S.sound; e.target.classList.toggle('on', S.sound); save(); sfx.click(); };
  b.querySelector('#sM').onclick = (e) => { S.music = !S.music; setMusic(S.music); unlock(); e.target.classList.toggle('on', S.music); save(); };
  b.querySelector('#sNs').onclick = () => { b.querySelector('#sN').value = LB.setName(b.querySelector('#sN').value); toast('Nickname saved ✓'); };
  b.querySelector('#sH').onclick = () => help();
  b.querySelector('#sR').onclick = (e) => { if (e.target.dataset.c) { try { localStorage.removeItem(KEY); } catch (x) { /* */ }/*<v2>*/ DL.reset();/*</v2>*/ location.reload(); } else { e.target.dataset.c = 1; e.target.textContent = 'Tap again to confirm'; } };
}
function help() {
  openModal('help', `<h2>🧳 How to play</h2><ul class="help">
  <li><b>Spin the globe</b> — drag (or arrow keys), zoom with the wheel or a pinch, then pick a landmark pin or a chip at the bottom. Narrow the chips by continent or search by name (<kbd>/</kbd>); <kbd>N</kbd> cycles through them.</li>
  <li><b>Fly there ✈</b> and explore the island with your traveller: <kbd>WASD</kbd>/arrows or click/tap the ground to walk, drag to look around.</li>
  <li><b>Hotspots</b> float above signs (fun facts), the striped <b>stamp booth</b> (passport stamp!) and the 📷 photo spot. Press <kbd>E</kbd> or the button.</li>
  <li><b>Passport 📘</b> — landmark &amp; country stamps, achievements and your traveller's look. More stamps = higher rank (Bronze → Diamond).</li>
  <li><b>Mystery Destination 🔎</b> — one secret place a day for everyone. Read the clues, drop your flag on the globe; closer and faster = more points.</li>
  <li data-ugc><b>Add a place ＋</b> — share a photo of somewhere you love. After a quick review it appears on everyone's globe as a postcard.</li>
  <li><b>Photo mode 📷</b> — filters, postcard frame, save a PNG. <kbd>P</kbd> on desktop.</li>
  <li><b>Online</b> — community postcards and leaderboards load from the CozyPlay server, which receives your IP address. Everything else works offline. <a href="https://cozyplay-games.pages.dev/privacy-policy/" target="_blank" rel="noopener" style="color:inherit">Privacy Policy</a></li></ul>`);/*<v2>*/
  { const li = [...document.querySelectorAll('#mBody .help li')].find((e) => e.textContent.includes('Mystery Destination')); if (li) li.innerHTML = '<b>Mystery Destination 🔎</b> — one secret place a day for everyone. Clues appear one at a time: guess after 1 clue for ×1.5 points, reveal more if you need them (2 clues ×1, 3 clues ×0.6). Closer and faster = more points.'; }/*</v2>*/
}

// ---------- mystery destination ----------
const M = { place: null, guess: null, t0: 0, clues: 3, ranked: true, done: false };
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function mystery(practice) {
  if (G.mode === 'scene') { back(() => mystery(practice)); return; }
  if (G.mode !== 'globe') { if (G.mode === 'title') start(); else return; }
  const seed = LB.dailySeed();
  if (!practice && S.myst && S.myst.seed === seed) { mysteryResult(S.myst, true); return; }
  const r = mulberry(practice ? Date.now() : seed);
  const p = MYSTERY[Math.floor(r() * MYSTERY.length)];
  Object.assign(M, { place: { name: p[0], country: p[1], lat: p[2], lon: p[3], clues: p.slice(4) }, guess: null, t0: performance.now(), clues: 3, ranked: !practice, done: false });
  cardOff(); setMode('mystery'); globe.setPinsVisible(false); globe.marker('guess', null); globe.marker('answer', null); globe.arc(null);
  globe.focus(20, 10, fitDist() + 0.3, 1.2);
  renderClues(); $('mMore').hidden = false; $('mGo').disabled = true; $('mTip').textContent = (coarse ? 'Tap' : 'Click') + ' the globe to drop your guess flag.';/*<v2>*/ M.clues = 1; renderClues(); mysteryClueUi();/*</v2>*/
  sfx.chime();
}
function renderClues() { $('mClues').innerHTML = M.place.clues.slice(0, M.clues).map((c, i) => `<li class="${i === M.clues - 1 && M.clues > 3 ? 'new' : ''}">${esc(c)}</li>`).join(''); }
$('bMyst').onclick = () => { sfx.click(); mystery(); };
$('mMore').onclick = async () => { sfx.click(); const ok = await Ads.reward('mystery-clue'); if (ok && G.mode === 'mystery') { M.clues = 4; renderClues(); $('mMore').hidden = true; sfx.pop(); } };
$('mQuit').onclick = () => { sfx.click(); endMystery(); };
$('mGo').onclick = () => lockGuess();/*<v2>*/
$('mNext').onclick = () => { if (G.mode !== 'mystery' || M.done || M.clues >= 3) return; sfx.pop(); M.clues++; renderClues(); mysteryClueUi(); };/*</v2>*/
function setGuess(ll) { if (G.mode !== 'mystery' || M.done) return; M.guess = ll; globe.marker('guess', ll, '#ff5d8f'); $('mGo').disabled = false; $('mTip').textContent = 'Happy with your flag? Lock it in!'; sfx.pop(); }
function lockGuess() {
  if (G.mode !== 'mystery' || !M.guess || M.done) return;
  M.done = true; const secs = (performance.now() - M.t0) / 1000, d = distKm(M.guess, M.place);
/*<jam>  const score = Math.round(5000 * Math.exp(-d / 1800) + (d < 2500 ? 1000 * Math.max(0, 1 - secs / 120) * (1 - d / 2500) : 0));</jam>*//*<v2>*/  const score = Math.round((5000 * Math.exp(-d / 1800) + (d < 2500 ? 1000 * Math.max(0, 1 - secs / 120) * (1 - d / 2500) : 0)) * MULT[Math.min(3, M.clues)]); M.done = true; mysteryClueUi();/*</v2>*/
  globe.marker('answer', M.place, '#2fbf9f'); globe.arc(M.guess, M.place);
  const mid = v2ll(ll2v(M.guess.lat, M.guess.lon).add(ll2v(M.place.lat, M.place.lon)));
  globe.focus(mid.lat, mid.lon, Math.min(5.5, 2.4 + d / 4000), 1.4); sfx.whoosh();
  const res = { seed: LB.dailySeed(), score, d: Math.round(d), secs: Math.round(secs), name: M.place.name, country: M.place.country, ranked: M.ranked, best: false };/*<v2>*/ res.clues = M.clues;/*</v2>*/
  if (M.ranked) {
    const prev = S.mystBest; S.myst = res; res.best = score > prev && prev > 0; S.mystBest = Math.max(S.mystBest, score); save();
/*<jam>    LB.submit(SLUG, 'daily-' + res.seed, score);</jam>*//*<v2>*/    LB.submit(SLUG, MBOARD + res.seed, score);/*</v2>*/
  } else { S.mystBest = Math.max(S.mystBest, score); save(); }/*<v2>*/
  played(M.ranked && res.seed === DL.seed() ? DL.dailyDone({ score }) : null);/*</v2>*/
  checkAch();
  setTimeout(() => { if (G.mode === 'mystery') mysteryResult(res, false); }, 1600);
}
function mysteryResult(res, again) {
  const stars = res.score >= 4500 ? 3 : res.score >= 3000 ? 2 : res.score >= 1000 ? 1 : 0;
  if (!again) { stars ? (sfx.win(), confetti()) : sfx.fail(); }
  const b = openModal('result', `<div class="res"><h2 style="margin-right:0">${res.ranked ? "Today's Mystery" : 'Practice round'}</h2>
  <p style="margin:0;font-weight:800">It was <b>${esc(res.name)}</b>, ${esc(res.country)}!</p>
  <div class="stars">${[0, 1, 2].map((i) => `<i class="${i < stars ? 'on' : ''}" style="animation-delay:${0.2 + i * 0.15}s">⭐</i>`).join('')}</div>
  <div class="big">${res.score.toLocaleString('en-US')}</div><p style="margin:0;font-weight:800;color:#7a6c98">${res.d.toLocaleString('en-US')} km away · ${res.secs}s</p>
  ${res.best ? '<p><span class="best">New best!</span></p>' : ''}
  ${res.ranked && !LB.name() ? `<p style="font-weight:800">Add a nickname to join the leaderboard:</p><div style="display:flex;gap:6px;justify-content:center"><input id="rN" maxlength="16" placeholder="Your nickname" style="border:2px solid #e3d9ff;border-radius:10px;padding:8px;font:inherit"><button class="cta sm" id="rNs">Save</button></div>${LB.privacyNote('margin:6px auto 0;max-width:340px')}` : ''}
  <p style="font-weight:800;color:#7a6c98;margin-bottom:0">Next mystery in <span class="cd">${countdown()}</span>${S.streak.n > 1 ? ` · 🔥 ${S.streak.n}-day streak` : ''}</p>
  <div class="bt"><button class="cta alt sm" id="rShare" data-share>Share</button><button class="cta ghost sm" id="rLB">🏆 Board</button><button class="cta ghost sm" id="rPr">Practice</button><button class="cta sm" id="rOk">Back to globe</button></div></div>`, () => { if (G.mode === 'mystery') endMystery(true); });
/*<jam>  const nb = b.querySelector('#rNs'); if (nb) nb.onclick = () => { const v = LB.setName(b.querySelector('#rN').value); if (v) { toast('Nickname saved ✓'); LB.submit(SLUG, 'daily-' + res.seed, res.score); } };</jam>*//*<v2>*/  const nb = b.querySelector('#rNs'); if (nb) nb.onclick = () => { const v = LB.setName(b.querySelector('#rN').value); if (v) { toast('Nickname saved ✓'); LB.submit(SLUG, (res.clues ? MBOARD : 'daily-') + res.seed, res.score); } };/*</v2>*/
/*<jam>  b.querySelector('#rShare').onclick = () => share(`I scored ${res.score} in today's Postcard Planet Mystery Destination (${res.d} km away)! 🔎✈`);</jam>*//*<v2>*/  b.querySelector('#rShare').onclick = () => share(res.clues ? DL.share({ title: 'Postcard Planet', label: res.ranked ? 'Mystery' : 'Mystery practice', num: res.ranked ? undefined : '', parts: [`🔎 ${res.clues} clue${res.clues === 1 ? '' : 's'}`, `${res.d.toLocaleString('en-US')} km`, `${'⭐'.repeat(stars) || '✈'} ${res.score}`] }) : `I scored ${res.score} in today's Postcard Planet Mystery Destination (${res.d} km away)! 🔎✈`);/*</v2>*/
  b.querySelector('#rLB').onclick = () => openLB();
  b.querySelector('#rPr').onclick = () => { closeModal(); setTimeout(() => mystery(true), 400); };
  b.querySelector('#rOk').onclick = () => closeModal();/*<v2>*/
  if (res.clues) b.querySelector('.res .big').insertAdjacentHTML('afterend', `<p class="mclu">🔎 ${res.clues} clue${res.clues === 1 ? '' : 's'} used · score ×${MULT[res.clues]}</p>`);
  // next goal: stamps to the next passport rank + the shared daily / streak chips (they replace the old countdown line)
  const n = N(), nx = RANKS.find((x) => x[1] > n.total), cd = b.querySelector('.res .cd'); if (cd) cd.closest('p').remove();
  if (NG) NG.destroy();
  NG = nextGoal({ goal: nx ? { label: 'Next passport rank', name: nx[0], cur: n.total, max: nx[1], unit: 'stamps', icon: '🎖', leftText: `${nx[1] - n.total} more stamp${nx[1] - n.total === 1 ? '' : 's'} (landmarks, countries and bonus stamps all count)` } : null, daily: DL, compact: innerHeight < 760 || innerWidth < 500 });
  b.querySelector('.res .bt').before(NG.el);/*</v2>*/
}
async function endMystery(fromResult) {
  globe.marker('guess', null); globe.marker('answer', null); globe.arc(null); globe.setPinsVisible(true);
  setMode('globe');
/*<jam>  if (fromResult) await Ads.interstitial('mystery-result');</jam>*//*<v2>*/  // v2.1: "Back to globe" is a navigation button: no midgame ad on it (CrazyGames ad rules)
  void fromResult;/*</v2>*/
}
async function share(text) {
  if (window.CZ_PORTAL) return; // portal builds: no off-site links
  try { if (navigator.share) { await navigator.share({ title: 'Postcard Planet', text, url: SHARE }); return; } } catch (e) { return; }
  try { await navigator.clipboard.writeText(text + ' ' + SHARE); toast('Copied to clipboard ✓'); } catch (e) { toast(SHARE); }
}

// ---------- contributions ----------
const draft = { photo: null, name: '', city: '', country: '', lat: null, lon: null, ok: false };
let countryOpts = null;
function openContribute() {
  if (window.CZ_PORTAL) return; // portal builds: no photo uploads
  cardOff();
  const mineList = S.mine.length ? `<h3 style="margin:16px 0 4px">My postcards</h3><div class="mine">${S.mine.slice().reverse().map((m) => `<div><img alt="" src="${esc(m.thumb || '')}"><span>${esc(m.name)}</span><em>${statusTxt(m.status)}</em></div>`).join('')}</div>` : '';
  if (API.available === false) {
    openModal('contribute', `<h2>＋ Add a place</h2><div class="note">📡 Sharing places needs a connection to the CozyPlay server, and it's unavailable right now (you seem to be offline). All the landmarks, stamps and the Mystery Destination still work — try sharing again later!</div>${mineList}`);
    return;
  }
  if (API.available === null) { openModal('contribute', '<h2>＋ Add a place</h2><p>Checking the connection…</p>'); API.places().then((p) => { PLACES = p; if (G.modal === 'contribute') openContribute(); refreshPlaces(); }); return; }
  if (!countryOpts) countryOpts = CODES.map((c) => [c, countryName(c)]).sort((a, b) => a[1].localeCompare(b[1]));
  const b = openModal('contribute', `<h2>＋ Add a place</h2><p style="margin:-4px 0 12px;font-weight:700;color:#7a6c98">Share a photo of a place you love. It shows up as a postcard on the globe after a quick review.</p>
  <form class="cf" novalidate>
   <label class="ph" id="fPh" tabindex="0">${draft.photo ? `<img alt="" src="${draft.photo}">` : '📷 Choose a photo'}<input type="file" accept="image/*" id="fFile" hidden></label>
   <label>Place name<input type="text" id="fName" maxlength="60" value="${esc(draft.name)}" placeholder="e.g. Sunset Pier"></label>
   <div class="row"><label>City / area<input type="text" id="fCity" maxlength="60" value="${esc(draft.city)}" placeholder="e.g. Lisbon"></label>
   <label>Country<select id="fCountry"><option value="">Choose…</option>${countryOpts.map(([c, n]) => `<option value="${esc(n)}" ${draft.country === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>
   <div class="pinr"><button type="button" class="cta ghost sm" id="fPin">📍 ${draft.lat != null ? 'Move pin' : 'Drop a pin on the globe'}</button><span>${draft.lat != null ? `${draft.lat.toFixed(2)}, ${draft.lon.toFixed(2)}` : ''}</span></div>
   <label class="chk"><input type="checkbox" id="fOk" ${draft.ok ? 'checked' : ''}>I took this photo or have the right to share it, and it has no people's faces as the main subject.</label>
   <p class="err" id="fErr"></p>
   <p style="margin:0 0 10px;font-size:12px;line-height:1.4;color:#7a6c98">Your photo and place details are sent to the CozyPlay server (which also receives your IP address), reviewed, and shown publicly to other players if approved. <a href="https://cozyplay-games.pages.dev/privacy-policy/" target="_blank" rel="noopener" style="color:inherit">Privacy Policy</a> · <a href="https://cozyplay-games.pages.dev/terms/" target="_blank" rel="noopener" style="color:inherit">Terms</a></p>
   <button class="cta" id="fGo" type="submit">Send postcard ✉</button>
  </form>${mineList}`);
  const keep = () => { draft.name = b.querySelector('#fName').value; draft.city = b.querySelector('#fCity').value; draft.country = b.querySelector('#fCountry').value; draft.ok = b.querySelector('#fOk').checked; };
  b.querySelector('#fFile').onchange = async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return; keep();
    b.querySelector('#fPh').firstChild.textContent = 'Preparing…';
    const d = await prepPhoto(f); if (!d) { b.querySelector('#fErr').textContent = 'That image could not be read — try a JPG or PNG.'; return; }
    draft.photo = d; openContribute();
  };
  b.querySelector('#fPh').onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.querySelector('#fFile').click(); } };
  b.querySelector('#fPin').onclick = () => { keep(); pickMode(); };
  b.querySelector('form').onsubmit = (e) => { e.preventDefault(); keep(); submitContribution(); };
}
game.submitContribution = () => submitContribution();
async function prepPhoto(file, max = 1024, limit = 350 * 1024) {
  try {
    const url = URL.createObjectURL(file), img = await loadImg(url); imgCache.delete(url); URL.revokeObjectURL(url); if (!img) return null;
    return shrink(img, max, limit);
  } catch (e) { return null; }
}
function shrink(img, max, limit, q0 = 0.85) {
  let s = Math.min(1, max / Math.max(img.width, img.height)), d = '';
  for (let tries = 0; tries < 6; tries++) {
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    for (let q = q0; q >= 0.4; q -= 0.12) {
      d = c.toDataURL('image/webp', q); if (!d.startsWith('data:image/webp')) d = c.toDataURL('image/jpeg', q);
      if ((d.length - d.indexOf(',') - 1) * 0.75 <= limit) return d;
    }
    s *= 0.75;
  }
  return d;
}
function pickMode() {
  closeModal(); setMode('pick'); globe.setPinsVisible(false);
  $('pickOk').disabled = draft.lat == null; $('pickTxt').textContent = (coarse ? 'Tap' : 'Click') + ' the globe to drop your pin';
  if (draft.lat != null) { globe.marker('pin', draft, '#ff7a6b'); globe.focus(draft.lat, draft.lon, 2.2); }
}
function pickAt(ll) { draft.lat = ll.lat; draft.lon = ll.lon; globe.marker('pin', ll, '#ff7a6b'); $('pickOk').disabled = false; $('pickTxt').textContent = `📍 ${ll.lat.toFixed(2)}, ${ll.lon.toFixed(2)}`; sfx.pop(); }
const endPick = () => { globe.marker('pin', null); globe.setPinsVisible(true); setMode('globe'); openContribute(); };
$('pickOk').onclick = () => { sfx.click(); endPick(); };
$('pickNo').onclick = () => { sfx.click(); endPick(); };
$('bAdd').onclick = () => { sfx.click(); openContribute(); };
let sending = false;
async function submitContribution() {
  const err = (t) => { const e = document.querySelector('#fErr'); if (e) e.textContent = t; sfx.fail(); return false; };
  if (sending) return false;
  if (!draft.photo) return err('Please choose a photo first.');
  if (draft.name.trim().length < 2) return err('Give your place a name.');
  if (!draft.city.trim()) return err('Add the city or area.');
  if (/[^\p{L}\p{N} '’.,&()-]/u.test(draft.name + draft.city)) return err("Please use only letters, numbers, spaces and ' . , & ( ) -");
  if (!draft.country) return err('Choose the country.');
  if (draft.lat == null) return err('Drop a pin on the globe so travellers can find it.');
  if (!draft.ok) return err('Please tick the box to confirm you can share this photo.');
  sending = true; const go = document.querySelector('#fGo'); if (go) { go.disabled = true; go.textContent = 'Sending…'; }
  const r = await API.contribute({ name: draft.name.trim(), city: draft.city.trim(), country: draft.country, lat: +draft.lat.toFixed(5), lon: +draft.lon.toFixed(5), photo: draft.photo, id: S.pid, nick: LB.name() || 'Traveller' });
  sending = false;
  if (!r.ok) { if (go) { go.disabled = false; go.textContent = 'Send postcard ✉'; } return err(r.error || 'Could not send right now — please try again later.'); }
  const img = await loadImg(draft.photo), thumb = img ? shrink(img, 220, 24 * 1024, 0.7) : '';
  S.mine.push({ cid: r.cid || 'local-' + Date.now(), name: draft.name.trim(), city: draft.city.trim(), country: draft.country, lat: draft.lat, lon: draft.lon, thumb, status: r.status || 'pending', ts: Date.now() });
  while (S.mine.length > 12) S.mine.shift();
  save(); checkAch();
  const at = { lat: draft.lat, lon: draft.lon };
  Object.assign(draft, { photo: null, name: '', city: '', country: '', lat: null, lon: null, ok: false });
  closeModal(); sfx.win(); confetti(); toast('✉ Postcard sent! It is pending review — only you can see it for now.', 4200);
  await refreshPlaces(); globe.focus(at.lat, at.lon, 2.2, 1.2);
  return true;
}
game.contributeMock = () => {
  if (G.mode === 'title') start();
  if (G.mode === 'scene') { W.exit(); view = 'globe'; setMode('globe'); }
  const c = document.createElement('canvas'); c.width = 640; c.height = 480; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 480); g.addColorStop(0, '#7fc8f8'); g.addColorStop(0.6, '#ffe3c4'); g.addColorStop(0.61, '#3fb8a8'); g.addColorStop(1, '#2f7bd6'); x.fillStyle = g; x.fillRect(0, 0, 640, 480);
  x.fillStyle = '#ffd166'; x.beginPath(); x.arc(470, 250, 60, 0, 7); x.fill(); x.fillStyle = '#5a4a5f'; x.fillRect(80, 200, 30, 100); x.fillRect(60, 180, 70, 24);
  Object.assign(draft, { photo: c.toDataURL('image/jpeg', 0.8), name: 'Sunset Pier', city: 'Lisbon', country: countryName('PT'), lat: 38.69, lon: -9.21, ok: true });
  if (API.available === null) API.available = true;
  openContribute();
};

// ---------- input ----------
const cv = $('c'), ptrs = new Map();
let drag = null, pinch = 0;
cv.addEventListener('pointerdown', (e) => {
  unlock(); cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: 0, t: performance.now() };
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); drag && (drag.moved = 99); }
});
cv.addEventListener('pointermove', (e) => {
  if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoom(pinch / d); pinch = d; return; }
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  drag.moved += Math.abs(dx) + Math.abs(dy);
  if (drag.moved < 6) return;
  if (view === 'globe' && !globe.flying && G.mode !== 'loading') {
    const k = (globe.cam.dist - 0.95) * 0.11; globe.cam.tw = null;
    globe.cam.lon -= dx * k; globe.cam.lat += dy * k;
    globe.cam.vlon = -dx * k * 50; globe.cam.vlat = dy * k * 50;
  } else if (view === 'world') { W.cam.yaw -= dx * 0.008; W.cam.pitch = THREE.MathUtils.clamp(W.cam.pitch + dy * 0.005, 0.08, 1.25); }
});
const up = (e) => {
  if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId);
  if (ptrs.size) return; pinch = 0;
  if (drag && drag.moved < 8) tap(e.clientX, e.clientY);
  drag = null;
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); drag = null; });
cv.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.1 : 1 / 1.1); }, { passive: false });
function zoom(f) {
  if (view === 'globe') { if (globe.flying) return; globe.cam.tw = null; globe.cam.dist = THREE.MathUtils.clamp(globe.cam.dist * f, 1.3, 6); }
  else W.cam.goal = THREE.MathUtils.clamp(W.cam.goal * f, 7, 36);
}
function tap(x, y) {
  if (G.modal) return;
  const w = innerWidth, h = innerHeight;
  if (G.mode === 'title') return;
  if (G.mode === 'mystery') { const ll = globe.pickSurface(x, y, w, h); if (ll) setGuess(ll); return; }
  if (G.mode === 'pick') { const ll = globe.pickSurface(x, y, w, h); if (ll) pickAt(ll); return; }
  if (G.mode === 'globe') { const it = globe.pick(x, y, w, h, coarse ? 40 : 28); if (it) select(it.kind === 'lm' ? it.data : { ...it.data, kind: 'place' }); else if (sel) { cardOff(); renderDests(); } return; }
  if (G.mode === 'scene') { const r = W.click(x, y, w, h); if (r === 'walk') sfx.step(); }
}
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
addEventListener('keydown', (e) => {
  if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (document.getElementById('cozy-lb')) return;
  unlock();
  if (e.key === 'Escape') { if (G.modal) closeModal(); else if (G.mode === 'photo') photo(false); else if (G.mode === 'scene') back(); else if (G.mode === 'mystery') endMystery(); else if (G.mode === 'pick') endPick(); else if (sel) { cardOff(); renderDests(); } return; }
  if (G.modal) return;
  if (G.mode === 'title' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); start(); return; }
  if (G.mode === 'scene') {
    if (KEYS[e.code]) { W.keys[KEYS[e.code]] = true; e.preventDefault(); }
    if (e.code === 'KeyE' || ((e.key === 'Enter' || e.key === ' ') && e.target === document.body)) { if (W.near) { e.preventDefault(); interact(W.near); } }
    if (e.code === 'KeyP') { W.facePhoto(); photo(true); }
    if (e.code === 'KeyQ') W.cam.yaw += 0.3;
    if (e.code === 'KeyR') W.cam.yaw -= 0.3;
  } else if (G.mode === 'globe' || G.mode === 'mystery' || G.mode === 'pick') {
    const c = globe.cam, st = (c.dist - 0.95) * 6;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { c.tw = null; c.vlon = -st * 4; }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { c.tw = null; c.vlon = st * 4; }
    if (e.code === 'ArrowUp' || e.code === 'KeyW') { c.tw = null; c.vlat = st * 4; }
    if (e.code === 'ArrowDown' || e.code === 'KeyS') { c.tw = null; c.vlat = -st * 4; }
    if (e.key === '+' || e.key === '=') zoom(1 / 1.15);
    if (e.key === '-') zoom(1.15);
    if (G.mode === 'globe') {
      if (e.code === 'KeyN' || e.code === 'Tab') { e.preventDefault(); cycleDest(e.shiftKey ? -1 : 1); }
      if (e.key === '/' || (e.code === 'KeyF' && !e.ctrlKey && !e.metaKey)) { e.preventDefault(); $('dSearch').focus(); }
      if (e.key === 'Enter' && sel && e.target === document.body) fly(sel, false);
      if (e.code === 'KeyP') photo(true);
      if (e.code === 'KeyM') mystery();
    }
    if (G.mode === 'mystery' && e.key === 'Enter' && M.guess) lockGuess();
  } else if (G.mode === 'photo' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); savePhoto(); }
});
addEventListener('keyup', (e) => { if (KEYS[e.code]) W.keys[KEYS[e.code]] = false; });
addEventListener('blur', () => { W.keys = {}; });

// ---------- ads ----------
let paused = false;
Ads.init({ onPause: () => { paused = true; }, onResume: () => { paused = false; last = performance.now(); }, onMute: () => { Au.muted = true; }, onUnmute: () => { Au.muted = false; } });

// ---------- loop ----------
let last = performance.now(), ft = 0, fn = 0, adaptT = 0;
function render() { renderer.render(view === 'world' ? W.scene : globe.scene, view === 'world' ? W.camera : globe.camera); }
function loop(now) {
  requestAnimationFrame(loop);
  if (document.hidden || paused) { last = now; return; }
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (view === 'globe') globe.update(dt, G.mode === 'title'); else W.update(dt);
  if (G.factAt && W.player && Math.hypot(W.player.position.x - G.factAt.x, W.player.position.z - G.factAt.z) > 5) { G.factAt = null; $('fact').classList.add('off'); }
  if (G.mode === 'mystery' && !M.done) { const s = (now - M.t0) / 1000 | 0, t = `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; if ($('mTime').textContent !== t) $('mTime').textContent = t; }
  render();
  if (view === 'globe' && (fn & 1) === 0) drawLabels();
  // adaptive resolution for slower devices
  adaptT += dt; ft += dt; fn++;
  if (adaptT > 3 && fn > 30) { const avg = ft / fn; if (avg > 0.034 && PR > 1) { PR = Math.max(1, PR - 0.25); renderer.setPixelRatio(PR); resize(); } ft = 0; fn = 0; adaptT = 0; }
}
document.addEventListener('visibilitychange', () => { last = performance.now(); });

// ---------- boot ----------
setMode('loading');
requestAnimationFrame((t) => {
  last = t; loop(t);
  setTimeout(() => { $('load').classList.add('off'); setMode('title'); }, 250);
});
updateHud();
loadLandmarks();
loadCommunity();

// ---------- debug API ----------
Object.defineProperties(game, { landmarks: { get: () => LMS.map((l) => l.id) }, places: { get: () => allPlaces().length }, community: { get: () => API.available },
  // QA: globe stats (minis built, minis on screen, labels) and the selected destination
  globeInfo: { get: () => ({ minis: globe.minis, shown: globe.shownPins().length, dist: +globe.cam.dist.toFixed(2), labels: labelPool.filter((e) => !e.hidden).length }) },
  selected: { get: () => (sel ? sel.id : null) } });
Object.assign(game, {
  flyTo(id, first = false) { if (G.mode === 'title') start(); if (G.modal) closeModal(); if (G.mode === 'scene') { W.exit(); view = 'globe'; setMode('globe'); } const d = findDest(id) || LMS[0]; if (d) { select(d); fly(d, first); } return !!d; },
  mystery(practice) { if (G.modal) closeModal(); mystery(practice); },
  guess(lat, lon) { setGuess({ lat, lon }); }, lockGuess,
  interact(type) { const h = W.hotspots.find((x) => x.type === type); if (h) { W.player.position.set(h.x, 0, h.z + 1.2); interact(h); } return !!h; },
  walkTo(x, z) { W.target = { x, z }; }, photo, back: () => back(), closeModal, openContribute,
  debugStampAll() { LMS.forEach((l) => { S.stamps[l.id] = S.stamps[l.id] || Date.now(); if (l.country) S.countries[l.country] = S.countries[l.country] || { code: l.code, ts: Date.now() }; }); save(); updateHud(true); checkAch(); globe.setVisited(new Set(Object.keys(S.stamps))); },
  select(id) { const d = findDest(id); if (d) select(d); },
  // QA: camera control + globe stats (minis built, pins shown) and the destination filter
  view(lat, lon, dist) { globe.focus(lat, lon, dist ?? globe.cam.dist, 0.01); },
  filter(cont = '', q = '') { DF.cont = cont; DF.q = fold(q); $('dCont').value = cont; $('dSearch').value = q; renderDests(); return destList().map((d) => d.id); },
});/*<v2>*/
// v2.1 QA (read-only): screen point of a scene hotspot (to click it like a player), weekly quest, traveller rewards
Object.assign(game, { hotspotScreen(t) { const h = W.hotspots.find((x) => x.type === t); if (!h) return null; const v = new THREE.Vector3(h.x, 1.6, h.z).project(W.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; },
  quest: () => quest(), rewards: () => rewards().map((r) => ({ name: r.name, ok: r.ok })), look: () => ({ ...S.look }), sets: () => Object.keys(CSET).filter(setDone) });/*</v2>*/
