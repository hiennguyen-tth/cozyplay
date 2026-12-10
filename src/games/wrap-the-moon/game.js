/* Gift-Wrap the Moon: CozyPlay absurd-scale incremental.
window.__game (always): state ('loading'|'title'|'playing'|'paused'|'won'), start() (= press Play/Continue),
  info() (read-only snapshot: W, sp, rps, tap, ms, g, coverage, ...), shop() (visible shop rows).
Debug helpers ONLY when the page URL has ?debug=1 (they mark the save as "debug used" in Stats):
  debugEarn(n) adds n km² (and sparkles); debugWarp(sec) runs the economy for sec seconds with current helpers.
Rewarded ads: 'boost2x' (HUD button after the first milestone), 'double_away' (offline card).
Interstitial: 'next_moon' when starting the next Moon after the finale. */
import { Ads } from '../_shared/ads.js';
import * as E from './econ.js';
import { createWorld } from './world.js';
import { Sfx } from './audio.js';

const SLUG = 'wrap-the-moon', KEY = 'cozyplay.' + SLUG, SHARE_URL = 'https://cozyplay-games.pages.dev/' + SLUG + '/';
const DEBUG = /[?&]debug=1/.test(location.search);
const $ = (id) => document.getElementById(id);
const { min, max, floor, random, hypot, PI } = Math;
const RMQ = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- icons (inline SVG) ----------
const P = (d, f = 'none', s = '#2b2340', w = 1.6) => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const C = (x, y, r, f, s = 'none', w = 1.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const svg = (b) => `<svg viewBox="0 0 24 24" aria-hidden="true">${b}</svg>`;
const IC = {
  spark: svg(P('M12 2l2.2 6.6L21 11l-6.8 2.3L12 20l-2.2-6.7L3 11l6.8-2.4z', '#ffd75a', '#d69a12', 1.4) + C(19, 4, 1.6, '#ffd75a')),
  clock: svg(C(12, 12, 9, '#fff', '#8b5cf6', 2) + P('M12 7v5l3.5 2', 'none', '#e8304a', 2)),
  gear: svg(`<circle cx="12" cy="12" r="7.5" fill="none" stroke="#2b2340" stroke-width="3.6" stroke-dasharray="3 2.4"/>` + C(12, 12, 5, '#ffd75a', '#2b2340') + C(12, 12, 1.8, '#2b2340')),
  chart: svg(P('M4 20h16', 'none') + `<rect x="5" y="11" width="3.5" height="8" rx="1" fill="#e8304a"/><rect x="10.3" y="6" width="3.5" height="13" rx="1" fill="#8b5cf6"/><rect x="15.6" y="9" width="3.5" height="10" rx="1" fill="#f3c33c"/>`),
  chev: svg(P('M6 9l6 6 6-6', 'none', '#4b3a7a', 2.4)),
  tap: svg(P('M4 8c4-3 12-3 16 0', 'none', '#e8304a', 3.2) + P('M4 8c4-3 12-3 16 0', 'none', '#fff', 1) + P('M9 21v-8a1.6 1.6 0 013.2 0v3.5l3.8.7a2 2 0 011.6 2.3L17 21', '#ffd2b0')),
  fin: svg(P('M7 21v-6l-2-4a2 2 0 013.4-2l1.6 2V5a1.5 1.5 0 013 0v4.5h.5a1.5 1.5 0 013 0V11a1.5 1.5 0 013 0v5a5 5 0 01-5 5z', '#e8304a', '#8f1028', 1.4) + P('M7 17h10', 'none', '#fff', 2)),
  up: svg(P('M12 3l7 8h-4v9H9v-9H5z', '#22b35e', '#157a3e', 1.4)),
  lock: svg(`<rect x="5" y="10" width="14" height="10" rx="2" fill="#c9c1dc"/>` + P('M8 10V7a4 4 0 018 0v3', 'none', '#9a8fb5', 2.2)),
  elf: svg(P('M7 20l5-11 5 11z', '#2fa35a', '#1d6b3a', 1.2) + C(12, 9, 3.4, '#ffd2b0', '#c98a5e', 1) + P('M8.5 7.5L12 1.5l4 6z', '#e8304a', '#a3122a', 1.2) + C(12, 1.8, 1.3, '#fff')),
  deer: svg(`<rect x="4" y="10" width="12" height="6" rx="3" fill="#8a5a3c"/>` + P('M6 16v5M14 16v5', 'none', '#4a3226', 2) + `<rect x="14" y="6" width="6" height="5" rx="2.5" fill="#8a5a3c"/>` + P('M16 6l-2-4M18 6l2-4M15 3.5l-2 .5M19 3.5l2 .5', 'none', '#4a3226', 1.3) + C(20.5, 9, 1.4, '#e8304a')),
  cannon: svg(P('M5 15l11-8 3 4-11 7z', '#5a6b8a', '#2b2340', 1.3) + C(8, 18, 3, '#4a3226') + P('M17 4c1-2 4-2 4 0s-3 2-4 0zM17 4c-1-2-4-2-4 0s3 2 4 0z', '#e8304a', '#a3122a', 1)),
  sleigh: svg(P('M3 12h13l2-5h2l-2 8H5z', '#e23b4e', '#8f1028', 1.3) + P('M2 18h17a2 2 0 002-2', 'none', '#d69a12', 2) + `<rect x="7" y="6" width="6" height="6" rx="1" fill="#2fa35a"/>` + P('M10 6v6M7 9h6', 'none', '#f3c33c', 1.4)),
  spool: svg(`<rect x="7" y="5" width="10" height="14" fill="#e8304a"/>` + P('M7 9h10M7 13h10', 'none', '#fff', 1.4) + `<rect x="4" y="3" width="16" height="3" rx="1.5" fill="#c98a4a"/><rect x="4" y="18" width="16" height="3" rx="1.5" fill="#c98a4a"/>`),
  comet: svg(P('M3 21L14 10', 'none', '#ff8fd0', 3) + P('M5 15l7-7M9 19l7-7', 'none', '#f3c33c', 1.4) + C(16, 8, 4.5, '#dff6ff', '#9fdcff', 1.5)),
};
const GICON = ['elf', 'deer', 'cannon', 'sleigh', 'spool', 'comet'];
const BOW_COLORS = ['#e8304a', '#f3c33c', '#2fa35a', '#4a7cf0', '#e05aa8', '#8b5cf6', '#ffffff', '#1fb3c9', '#ff9f43', '#e8304a', '#f3c33c'];
document.querySelectorAll('i.ic').forEach((e) => { const k = [...e.classList].find((c) => IC[c]); if (k) e.innerHTML = IC[k]; });
$('hand').querySelector('i').style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M9 22v-9a1.8 1.8 0 013.6 0v4l4.3.8a2.2 2.2 0 011.8 2.6L18.2 22z" fill="#fff" stroke="#2b2340" stroke-width="1.3" stroke-linejoin="round"/><path d="M7.5 9.5a3.5 3.5 0 016.5 0" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/></svg>')}")`;
document.querySelector('.bowl').innerHTML = `<svg viewBox="0 0 64 48">${P('M32 22C20 4 4 6 8 20s18 8 24 2zM32 22C44 4 60 6 56 20s-18 8-24 2z', '#e8304a', '#8f1028', 2.5)}${P('M30 24l-10 22 7-3 4 5 3-22zM34 24l10 22-7-3-4 5-3-22z', '#e8304a', '#8f1028', 2.5)}${C(32, 23, 6, '#ff5a70', '#8f1028', 2.5)}</svg>`;

// ---------- number formatting ----------
const SU = ['', 'K', 'M', 'B', 'T'];
const full = (n) => floor(n).toLocaleString('en-US');
const short = (n) => {
  if (n < 10000) return n < 10 && n % 1 ? n.toFixed(1) : full(n);
  const e = min(4, floor(Math.log10(n) / 3)), v = n / 1000 ** e;
  return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : floor(v)) + SU[e];
};
const fmt = (n) => (SET.full ? (n < 10 && n % 1 ? n.toFixed(1) : full(n)) : short(n));
const pct = (w) => { const p = w / E.GOAL * 100; return (p >= 100 ? '100' : p < 0.01 ? p.toFixed(4) : p < 1 ? p.toFixed(3) : p < 10 ? p.toFixed(2) : p.toFixed(1)) + '%'; };
const mmss = (s) => { s = floor(s); const h = floor(s / 3600), m = floor(s / 60) % 60, x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };

// ---------- save ----------
let S = E.newState();
let SAVE = { tut: 0, stars: 0, last: 0, won: false, dbg: false, adAt: 0, started: false, bestDbg: false };
let SET = { vol: 0.8, music: false, mvol: 0.5, rm: RMQ, full: false };
try {
  const j = JSON.parse(localStorage.getItem(KEY));
  if (j && j.S) { S = { ...S, ...j.S }; SAVE = { ...SAVE, ...j.SAVE }; SET = { ...SET, ...j.SET }; }
} catch (e) { /* storage unavailable */ }
function save() {
  SAVE.last = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify({ v: 1, S, SAVE, SET })); } catch (e) { /* ignore */ }
}
const reduced = () => SET.rm;

// ---------- world ----------
let W;
try { W = createWorld($('c'), { reduced }); } catch (e) { $('load').hidden = true; $('nogl').hidden = false; throw e; }
let state = 'loading', t = 0, prev = performance.now(), adPaused = false;
W.setPalette(S.moons, S.ms); W.setHelpers(S.g);
for (let i = 0; i < S.ms; i++) W.addBow(BOW_COLORS[i % BOW_COLORS.length]);
Sfx.set({ vol: SET.vol, music: SET.music, mvol: SET.mvol });
document.documentElement.classList.toggle('rm', SET.rm);
Ads.init({
  onPause: () => { adPaused = true; }, onResume: () => { adPaused = false; prev = performance.now(); },
  onMute: () => Sfx.set({ muted: true }), onUnmute: () => Sfx.set({ muted: false }),
});

// ---------- layout: keep the Moon in the free area ----------
function layout() {
  const w = innerWidth, h = innerHeight;
  let rect = { x: 0, y: 0, w, h };
  if (state !== 'loading' && state !== 'title') {
    const top = $('top').getBoundingClientRect(), shop = $('shop').getBoundingClientRect();
    const mobile = shop.left < w * 0.3;
    const y0 = top.bottom + 8, y1 = mobile ? shop.top - 8 : h - 10, x1 = mobile ? w : shop.left - 8;
    rect = { x: 0, y: y0, w: x1, h: max(120, y1 - y0) };
    document.documentElement.style.setProperty('--adTop', top.bottom + 8 + 'px');
    document.documentElement.style.setProperty('--adBot', h - shop.top + 10 + 'px');
  } else rect = { x: 0, y: h * 0.32, w, h: h * 0.68 };
  if (DEBUG && document.documentElement.classList.contains('cover')) rect = { x: 0, y: h * 0.02, w, h: h * 0.78 }; // cover renders only
  W.layout(w, h, rect);
  const [mx, my] = W.moonScreen(); $('hand').style.left = mx + 'px'; $('hand').style.top = my + 'px';
}
addEventListener('resize', () => setTimeout(layout, 50));
addEventListener('orientationchange', () => setTimeout(layout, 250));

// ---------- floating texts & sparkles ----------
const fx = $('fx');
function floatText(x, y, s, cls = '') {
  if (fx.childElementCount > 24) fx.firstChild.remove();
  const e = document.createElement('div'); e.className = 'ft ' + cls; e.textContent = s;
  e.style.left = x + 'px'; e.style.top = y + 'px'; fx.appendChild(e); setTimeout(() => e.remove(), 950);
}
let lastFly = 0;
function flyTo(x, y, n = 2) {
  if (SET.rm || performance.now() - lastFly < 120) return; lastFly = performance.now();
  const r = $('pSp').getBoundingClientRect(), tx = r.left + 20, ty = r.top + r.height / 2;
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i'); e.className = 'fly';
    e.style.transform = `translate(${x + (random() - 0.5) * 40}px,${y + (random() - 0.5) * 40}px)`; fx.appendChild(e);
    requestAnimationFrame(() => requestAnimationFrame(() => { e.style.transform = `translate(${tx}px,${ty}px) scale(.6)`; e.style.opacity = '.3'; }));
    setTimeout(() => { e.remove(); $('pSp').classList.remove('pop'); void $('pSp').offsetWidth; $('pSp').classList.add('pop'); }, 620 + i * 40);
  }
}
let toastT;
function toast(s) { const e = $('toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }
let bannerT;
function banner(title, sub, fl = '') { const e = $('banner'); e.innerHTML = `<b></b><small class="fl"></small><small></small>`; e.children[0].textContent = title; e.children[1].textContent = fl ? fl + ' · ' : ''; e.children[2].textContent = sub; e.classList.add('on'); clearTimeout(bannerT); bannerT = setTimeout(() => e.classList.remove('on'), 3200); }

// ---------- the core verb ----------
let lastWrap = 0, combo = 0, lastComboT = 0;
const MIN_GAP = 125; // ms between wraps: at most 8 per second, however fast you tap or swipe
function wrap(local, dir, sx, sy) {
  if (state !== 'playing' && state !== 'won') return false;
  const now = performance.now(); if (now - lastWrap < MIN_GAP) return false; lastWrap = now;
  Sfx.init();
  combo = now - lastComboT < 600 ? min(combo + 1, 30) : 0; lastComboT = now;
  const u = local.clone().normalize();
  let v = dir ? dir.clone().addScaledVector(u, -dir.dot(u)) : null;
  if (!v || v.lengthSq() < 1e-6) v = u.clone().cross(new u.constructor(random() - 0.5, random() - 0.5, random() - 0.5)).normalize();
  v.normalize();
  const pal = W.painter.pal, col = pal[floor(random() * pal.length)][1];
  W.playLap(u, v, col); W.painter.queueDir(u, v); W.squash();
  W.burst(W.worldOf(u), 10, [col, '#ffffff', '#ffd75a'], 1);
  Sfx.swish(combo / 30);
  if (state === 'playing') {
    const b = S.W, hit = E.tap(S);
    floatText(sx, sy, '+' + fmt(S.W - b) + ' km²');
    flyTo(sx, sy);
    milestones(hit);
    if (SAVE.tut === 0 && S.taps >= 3) { SAVE.tut = 1; $('hand').hidden = true; }
  }
  return true;
}
// pointer input: tap = one wrap; swipe = a wrap along your swipe, and another every 90 px of dragging
const ptrs = new Map();
const cv = $('c');
cv.addEventListener('pointerdown', (e) => {
  Sfx.init(); cv.setPointerCapture?.(e.pointerId);
  ptrs.set(e.pointerId, { x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, moved: false });
});
cv.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.lx, dy = e.clientY - p.ly;
  if (hypot(e.clientX - p.x0, e.clientY - p.y0) > 14) p.moved = true;
  if (hypot(dx, dy) > 90) {
    const mx = (e.clientX + p.lx) / 2, my = (e.clientY + p.ly) / 2;
    if (wrap(W.pick(mx, my) || W.front(), W.toLocalDir(dx, dy), e.clientX, e.clientY)) { p.lx = e.clientX; p.ly = e.clientY; }
  }
});
function endPtr(e) {
  const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId);
  if (e.type === 'pointercancel') return;
  const dx = e.clientX - p.lx, dy = e.clientY - p.ly;
  if (!p.moved) wrap(W.pick(e.clientX, e.clientY) || W.front(), null, e.clientX, e.clientY);
  else if (hypot(dx, dy) > 30) wrap(W.pick(e.clientX, e.clientY) || W.front(), W.toLocalDir(dx, dy), e.clientX, e.clientY);
}
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
let holdSpace = false, holdAcc = 0;
function keyWrap() { const [x, y] = W.moonScreen(), r = W.moonRadiusPx(); wrap(W.front(), null, x + (random() - 0.5) * r, y + (random() - 0.5) * r * 0.6); }

// ---------- milestones & finale ----------
function milestones(hit) {
  for (const i of hit) {
    const m = E.MILESTONES[i];
    W.addBow(BOW_COLORS[i % BOW_COLORS.length]); W.setPalette(S.moons, i + 1);
    if (i === E.MILESTONES.length - 1) { finale(); continue; }
    banner(`🎀 ${m.n} wrapped!`, `${E.msPct(i)} of the Moon · +${Math.round((E.msBonus(i) - 1) * 100)}% speed · new ribbon colour`, m.d);
    Sfx.bells(); W.burst(W.worldOf(W.front()), 60, ['#e8304a', '#ffd75a', '#2fa35a', '#ffffff', '#8b5cf6'], 2.2);
    save();
  }
}
function finale() {
  state = 'won'; SAVE.won = true; Ads.gameplayStop();
  if (!S.best || S.t < S.best) { S.best = S.t; SAVE.bestDbg = SAVE.dbg; }
  save();
  W.finale(true); W.setZoom(1.5); Sfx.fanfare(); $('hand').hidden = true;
  for (let i = 0; i < 4; i++) setTimeout(() => W.burst(W.worldOf(W.front()), 90, ['#e8304a', '#ffd75a', '#2fa35a', '#ffffff', '#4a7cf0', '#e05aa8'], 2.8), i * 450);
  setTimeout(showEnd, 2600);
}
function showEnd() {
  const dbg = SAVE.dbg ? '<p><small>Debug tools were used on this save, so this time is not a real run.</small></p>' : '';
  openPanel('The Moon is wrapped!', `<div class="hero" aria-hidden="true">🎁🌕</div>
  <p>All <b>37,936,000 km²</b> of the Moon are wrapped, and the bow is tied. Earth says thank you.</p>
  <div class="stats"><span>Wrap time (play time)</span><span>${mmss(S.t)}</span><span>Taps and swipes</span><span>${full(S.taps)}</span><span>Shooting stars caught</span><span>${full(SAVE.stars)}</span><span>Moons wrapped so far</span><span>${S.moons + 1}</span></div>${dbg}
  <div class="acts"><button class="btn go" id="eNext">Wrap the next Moon (+50% speed forever)</button><button class="btn" id="eStay">Keep admiring it</button><button class="btn" id="eShare" data-share>Share</button></div>`, 'end');
  $('eNext').onclick = nextMoon; $('eStay').onclick = closePanel; $('eShare').onclick = share;
}
async function nextMoon() {
  closePanel(true);
  await Ads.interstitial('next_moon');
  const s = E.prestige(S); S = s; SAVE.won = false; SAVE.stars = 0;
  W.painter.reset(); W.clearBows(); W.finale(false); W.setZoom(1); W.setPalette(S.moons, 0); W.setHelpers(S.g);
  state = 'playing'; Ads.gameplayStart(); save(); renderShop(true);
  banner(`Moon #${S.moons + 1}`, `Everything wraps ${Math.round((E.prestigeMul(S) - 1) * 100)}% faster this time`);
}

// ---------- shop ----------
let shopSig = '', rows = [];
const ORDER = { tap: 0, fin: 1, gup: 2, gen: 3 };
function itemsNow() { return E.shop(S).filter((x) => x.show).sort((a, b) => ORDER[a.k] - ORDER[b.k] || a.cost - b.cost); }
function desc(it) {
  const m = E.mult(S);
  if (it.k === 'gen') { const g = E.GENS[it.i]; return `${g.d}. +${fmt(g.r * 2 ** S.gu[it.i] * m)} km²/s each`; }
  if (it.k === 'tap') return `Every tap and swipe wraps 2× more (now ${fmt(E.tapVal(S))} km²)`;
  if (it.k === 'fin') return `Each tap also wraps ${Math.round(E.FINGERS[it.i].p * 100)}% of your km²/s`;
  return `All ${E.GENS[it.i].n}s wrap twice as fast`;
}
function renderShop(force) {
  const its = itemsNow(), sig = its.map((x) => x.k + x.i + ':' + x.cost + (x.can ? 1 : 0)).join('|') + S.g.join() + SET.full;
  const nCan = its.filter((x) => x.can).length;
  $('shopN').textContent = nCan ? nCan + ' ready' : '';
  if (!force && sig === shopSig) return; shopSig = sig; rows = its;
  const L = $('shopList'); L.textContent = '';
  its.forEach((it, n) => {
    const b = document.createElement('button'); b.className = 'row ' + (it.can ? 'can' : 'no');
    const icon = it.k === 'gen' ? IC[GICON[it.i]] : it.k === 'gup' ? IC[GICON[it.i]] : IC[it.k];
    const owned = it.k === 'gen' ? `<em>×${S.g[it.i]}</em>` : it.k === 'gup' ? '<em>upgrade</em>' : '';
    b.innerHTML = `<span class="ri">${icon}</span><span class="rt"><b></b><small></small></span><span class="rc"><span><i class="ic">${IC.spark}</i>${fmt(it.cost)}</span><span class="buy">Buy</span>${n < 9 ? `<i class="k">key ${n + 1}</i>` : ''}</span>`;
    b.querySelector('b').innerHTML = owned; b.querySelector('b').prepend(it.n);
    b.querySelector('small').textContent = desc(it);
    b.setAttribute('aria-label', `${it.n}, costs ${full(it.cost)} sparkles${it.can ? '' : ', not enough sparkles yet'}. ${desc(it)}`);
    b.onclick = () => buyRow(n, b);
    if (SAVE.tut >= 1 && SAVE.tut < 2 && it.can && !L.querySelector('.hint')) {
      b.classList.add('hint');
      if (SAVE.tut === 1) { SAVE.tut = 1.5; toast('You can afford a Workshop upgrade! Spend your ✨ sparkles.'); }
    }
    L.appendChild(b);
  });
  const nxt = E.GENS.findIndex((g, i) => !its.some((x) => x.k === 'gen' && x.i === i));
  if (nxt >= 0) {
    const d = document.createElement('div'); d.className = 'row tease';
    d.innerHTML = `<span class="ri">${IC.lock}</span><span class="rt"><b>A new helper</b><small>Appears when you have wrapped ${fmt(E.GENS[nxt].c * 0.4)} km²</small></span>`;
    L.appendChild(d);
  }
}
function buyRow(n, el) {
  if (state !== 'playing') return;
  const it = rows[n]; if (!it) return;
  const fresh = E.shop(S).find((x) => x.k === it.k && x.i === it.i);
  Sfx.init();
  if (!fresh || !E.buy(S, fresh)) { Sfx.nope(); if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); } return; }
  Sfx.coin();
  if (SAVE.tut < 2) { SAVE.tut = 2; toast('Nice! Helpers keep wrapping even when you stop tapping.'); }
  if (it.k === 'gen' || it.k === 'gup') { W.setHelpers(S.g); W.burst(W.worldOf(W.front()), 16, ['#ffd75a', '#ffffff'], 1.4); }
  save(); renderShop(true);
  const r = (el || $('shopList')).getBoundingClientRect(); floatText(r.left + r.width / 2, r.top, it.n + '!', 'gold');
}
$('bShop').onclick = () => { const s = $('shop'), c = s.classList.toggle('col'); $('bShop').setAttribute('aria-expanded', !c); $('bShop').setAttribute('aria-label', c ? 'Expand workshop' : 'Collapse workshop'); setTimeout(layout, 30); };

// ---------- shooting stars ----------
let nextStar = 30, star = null;
function spawnStar() {
  const sh = $('shop').getBoundingClientRect(), h = innerHeight, b = $('star'), fromL = random() < 0.5;
  const w = sh.left > innerWidth * 0.3 ? sh.left - 10 : innerWidth; // desktop: stay left of the Workshop
  const y0 = h * (0.2 + random() * 0.35), y1 = y0 + h * (0.05 + random() * 0.15);
  const x0 = fromL ? -40 : w + 40, x1 = fromL ? w * 0.85 : w * 0.15;
  star = { b, x0, y0, x1, y1, t: 0 }; b.hidden = false; b.style.setProperty('--ang', (fromL ? 0 : 180) + Math.atan2(y1 - y0, x1 - x0) * 180 / PI * (fromL ? 1 : -1) + 'deg');
}
function catchStar() {
  if (!star || state !== 'playing') return;
  const r = star.b.getBoundingClientRect(); star.b.hidden = true; star = null;
  const b = S.W, hit = E.earn(S, max(E.STAR.secs * E.rps(S), E.STAR.tapMul * E.tapVal(S)));
  SAVE.stars++; Sfx.star(); floatText(r.left + 32, r.top + 32, '★ +' + fmt(S.W - b) + ' km²', 'gold'); flyTo(r.left + 32, r.top + 32, 4);
  milestones(hit);
}
$('star').addEventListener('pointerdown', (e) => { e.preventDefault(); Sfx.init(); catchStar(); });
$('star').addEventListener('click', catchStar);

// ---------- ad boost ----------
$('bBoost').onclick = async () => {
  if (state !== 'playing') return;
  Ads.gameplayStop();
  const ok = await Ads.reward('boost2x');
  Ads.gameplayStart();
  if (ok) { S.boostLeft = E.AD_BOOST.secs; SAVE.adAt = Date.now() + (E.AD_BOOST.secs + 300) * 1000; Sfx.star(); toast('2× wrapping for 3 minutes!'); save(); }
};

// ---------- panels ----------
let panelKind = '', stateBefore = 'playing';
function openPanel(title, html, kind) {
  if (state === 'playing') { stateBefore = 'playing'; state = 'paused'; Ads.gameplayStop(); }
  else if (kind !== 'end' && state !== 'paused') stateBefore = state;
  panelKind = kind; $('pT').textContent = title; $('pB').innerHTML = html; $('panel').hidden = false;
  setTimeout(() => $('pX').focus(), 30);
}
function closePanel(silent) {
  $('panel').hidden = true;
  if (panelKind === 'away' && awayGain) collectAway(1);
  if (state === 'paused') { state = stateBefore === 'title' ? 'title' : 'playing'; if (state === 'playing') Ads.gameplayStart(); prev = performance.now(); }
  panelKind = ''; if (!silent) Sfx.click();
}
$('pX').onclick = () => closePanel();
$('panel').addEventListener('click', (e) => { if (e.target === $('panel')) closePanel(); });
function howHTML() {
  return `<ul><li><b>Tap or swipe across the Moon</b> to wrap a ribbon around it. A swipe lays the ribbon along your swipe. On a keyboard, press or hold <b>Space</b>.</li>
<li>Every km² you wrap also gives you a ✨ sparkle. Spend sparkles in the <b>Workshop</b>.</li>
<li><b>Helpers</b> (elves, reindeer, bow cannons…) wrap on their own and fly around the Moon. Upgrades make taps and helpers stronger.</li>
<li>Catch <b>shooting stars</b> (tap them or press <b>S</b>) for a big bonus.</li>
<li>Reach <b>20 milestones</b>, real places on the Moon. Each one speeds you up and unlocks a new ribbon colour. Wrap all <b>37,936,000 km²</b> to tie the bow.</li>
<li>Keys: <b>1–9</b> buy Workshop rows, <b>Esc</b>/<b>P</b> pause. Progress saves automatically.</li></ul>`;
}
function setHTML(inGame) {
  return `<div class="set"><label for="sVol">Sound volume</label><input type="range" id="sVol" min="0" max="1" step="0.05" value="${SET.vol}"></div>
<div class="set"><span>Music (music box)</span><button class="tg" id="sMus" aria-pressed="${SET.music}">${SET.music ? 'On' : 'Off'}</button></div>
<div class="set"><label for="sMv">Music volume</label><input type="range" id="sMv" min="0" max="1" step="0.05" value="${SET.mvol}"></div>
<div class="set"><span>Reduced motion</span><button class="tg" id="sRm" aria-pressed="${SET.rm}">${SET.rm ? 'On' : 'Off'}</button></div>
<div class="set"><span>Full numbers (1,234,567)</span><button class="tg" id="sFull" aria-pressed="${SET.full}">${SET.full ? 'On' : 'Off'}</button></div>
<div class="acts">${inGame ? '<button class="btn go" id="sRes">Resume</button><button class="btn" id="sHow">How to play</button><button class="btn" id="sTitle">Back to title</button>' : ''}<button class="btn warn" id="sReset">Reset progress</button></div>
<p class="cr">Gift-Wrap the Moon by CozyPlay · Made with AI assistance (Claude) · 3D by three.js (MIT)</p>`;
}
function bindSet() {
  const tg = (id, k, after) => { $(id).onclick = () => { SET[k] = !SET[k]; $(id).setAttribute('aria-pressed', SET[k]); $(id).textContent = SET[k] ? 'On' : 'Off'; after && after(); save(); }; };
  $('sVol').oninput = (e) => { SET.vol = +e.target.value; Sfx.set({ vol: SET.vol }); }; $('sVol').onchange = () => { Sfx.init(); Sfx.click(); save(); };
  $('sMv').oninput = (e) => { SET.mvol = +e.target.value; Sfx.set({ mvol: SET.mvol }); }; $('sMv').onchange = save;
  tg('sMus', 'music', () => { Sfx.init(); Sfx.set({ music: SET.music }); });
  tg('sRm', 'rm', () => document.documentElement.classList.toggle('rm', SET.rm));
  tg('sFull', 'full', () => { shopSig = ''; });
  if ($('sRes')) { $('sRes').onclick = () => closePanel(); $('sHow').onclick = () => { $('pT').textContent = 'How to play'; $('pB').innerHTML = howHTML(); }; $('sTitle').onclick = toTitle; }
  let armed = 0;
  $('sReset').onclick = () => {
    if (Date.now() - armed > 4000) { armed = Date.now(); $('sReset').textContent = 'Tap again to erase everything'; return; }
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    location.reload();
  };
}
function openSettings() {
  const inGame = state === 'playing' || state === 'paused' || state === 'won'; // decided before openPanel changes state
  openPanel(inGame ? 'Paused' : 'Settings', setHTML(inGame), 'set'); bindSet();
}
function statsHTML() {
  const best = S.best ? mmss(S.best) + (SAVE.bestDbg ? ' (debug)' : '') : '—';
  return `<div class="stats"><span>Moon number</span><span>#${S.moons + 1}</span><span>Wrapped</span><span>${full(S.W)} km²</span><span>Progress</span><span>${pct(S.W)}</span>
<span>Helpers wrap</span><span>${fmt(E.rps(S))} km²/s</span><span>One tap wraps</span><span>${fmt(E.tapVal(S))} km²</span><span>Speed multiplier</span><span>×${E.mult(S).toFixed(2)}</span>
<span>Taps and swipes</span><span>${full(S.taps)}</span><span>Shooting stars caught</span><span>${full(SAVE.stars)}</span><span>Play time (this Moon)</span><span>${mmss(S.t)}</span>
<span>Milestones</span><span>${S.ms} / ${E.MILESTONES.length}</span><span>Best wrap time</span><span>${best}</span></div>
<p>${E.MILESTONES.map((m, i) => (i < S.ms ? '🎀 ' : '◻️ ') + m.n + ' (' + E.msPct(i) + ')').join('<br>')}</p>${SAVE.dbg ? '<p><small>Debug tools were used on this save.</small></p>' : ''}`;
}
$('bPause').onclick = () => { Sfx.init(); Sfx.click(); openSettings(); };
$('bStats').onclick = () => { Sfx.init(); Sfx.click(); openPanel('Stats', statsHTML(), 'stats'); };
$('tHow').onclick = () => { Sfx.init(); Sfx.click(); openPanel('How to play', howHTML(), 'how'); };
$('tSet').onclick = () => { Sfx.init(); Sfx.click(); openSettings(); };
$('tShare').onclick = share;
async function share() {
  const text = S.W >= E.GOAL || SAVE.won ? `I gift-wrapped the entire Moon in ${mmss(S.best || S.t)}! 🎁🌕` : `I've gift-wrapped ${pct(S.W)} of the Moon so far 🎁🌕`;
  try {
    if (navigator.share) await navigator.share({ title: 'Gift-Wrap the Moon', text, url: SHARE_URL });
    else { await navigator.clipboard.writeText(text + ' ' + SHARE_URL); toast('Copied to clipboard!'); }
  } catch (e) { /* share cancelled */ }
}

// ---------- offline progress ----------
let awayGain = 0;
function checkAway() {
  if (!SAVE.started || !SAVE.last || SAVE.won) return;
  const secs = min(E.OFFLINE.cap, (Date.now() - SAVE.last) / 1000);
  if (secs < 60) return;
  const bl = S.boostLeft; S.boostLeft = 0; const r = E.rps(S); S.boostLeft = bl;
  awayGain = min(E.GOAL - S.W, r * secs * E.OFFLINE.share);
  if (awayGain < 1) { awayGain = 0; return; }
  openPanel('While you were away…', `<div class="hero" aria-hidden="true">🦌🎀</div><p>Your helpers kept going for ${mmss(secs)} and wrapped <b>${full(awayGain)} km²</b> of Moon (at half speed while you were gone).</p>
<div class="acts"><button class="btn go" id="aGet">Collect</button><button class="btn ad" id="aAd">▶ Watch ad: double it</button></div>`, 'away');
  $('aGet').onclick = () => closePanel();
  $('aAd').onclick = async () => { const ok = await Ads.reward('double_away'); collectAway(ok ? 2 : 1); closePanel(); };
}
function collectAway(m) {
  if (!awayGain) return;
  const g = awayGain * m; awayGain = 0;
  milestones(E.earn(S, g)); toast('+' + fmt(g) + ' km² wrapped while you were away'); save();
}

// ---------- title / start ----------
function titleInfo() {
  $('bPlay').textContent = SAVE.started ? 'Continue' : 'Play';
  $('tInfo').textContent = SAVE.started ? `Moon #${S.moons + 1} · ${pct(S.W)} wrapped${SAVE.won ? ' · finished!' : ''}` : '';
}
function toTitle() {
  $('panel').hidden = true; panelKind = ''; save(); state = 'title'; Ads.gameplayStop();
  $('hud').hidden = true; $('title').hidden = false; titleInfo(); layout();
}
function start() {
  if (state !== 'title') return;
  if (!$('panel').hidden) { $('panel').hidden = true; panelKind = ''; }
  Sfx.init(); $('title').hidden = true; $('hud').hidden = false;
  state = SAVE.won ? 'won' : 'playing';
  if (!SAVE.started) { SAVE.started = true; save(); }
  if (SAVE.won) { W.finale(true); W.setZoom(1.5); }
  else Ads.gameplayStart();
  $('hand').hidden = SAVE.tut !== 0;
  layout(); renderShop(true); hud(true); prev = performance.now();
  if (state === 'playing') checkAway();
  if (state === 'won') setTimeout(showEnd, 400);
}
$('bPlay').onclick = start;

// ---------- keyboard ----------
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
    if (!$('panel').hidden) { e.preventDefault(); closePanel(); } else if (state === 'playing' || state === 'won') { e.preventDefault(); openSettings(); }
    return;
  }
  if (!$('panel').hidden || state === 'title') { if (state === 'title' && e.key === 'Enter' && document.activeElement === document.body) start(); return; }
  if (e.code === 'Space' || (e.key === 'Enter' && document.activeElement === document.body)) {
    e.preventDefault(); if (!e.repeat) { holdSpace = true; holdAcc = 0; keyWrap(); }
  } else if (/^[1-9]$/.test(e.key)) { const n = +e.key - 1; buyRow(n, $('shopList').children[n]); }
  else if (e.key === 's' || e.key === 'S') catchStar();
});
addEventListener('keyup', (e) => { if (e.code === 'Space' || e.key === 'Enter') holdSpace = false; });
addEventListener('blur', () => { holdSpace = false; });

// ---------- HUD ----------
let hudT = 0;
function hud(force) {
  $('vW').textContent = full(S.W);
  $('vPct').textContent = pct(S.W);
  $('vBar').style.width = min(100, S.W / E.GOAL * 100) + '%';
  $('vSp').textContent = fmt(floor(S.sp));
  $('vRate').textContent = fmt(E.rps(S));
  $('pBoost').hidden = !(S.boostLeft > 0);
  if (S.boostLeft > 0) $('vBoost').textContent = mmss(S.boostLeft);
  const offer = state === 'playing' && S.ms >= 1 && S.boostLeft <= 0 && Date.now() >= SAVE.adAt;
  if ($('bBoost').hidden === offer) { $('bBoost').hidden = !offer; }
  renderShop(force);
}

// ---------- main loop ----------
let saveT = 0, lastActive = Date.now();
function frame(ts) {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  const dt = min(0.1, max(0, (ts - prev) / 1000)); prev = ts; t += dt; lastActive = Date.now();
  if (state === 'playing' && !adPaused) {
    milestones(E.tick(S, dt));
    if (holdSpace) { holdAcc += dt; if (holdAcc >= 0.125) { holdAcc = 0; keyWrap(); } }
    nextStar -= dt;
    if (nextStar <= 0 && !star) { spawnStar(); nextStar = E.STAR.min + random() * (E.STAR.max - E.STAR.min); }
    saveT += dt; if (saveT > 5) { saveT = 0; save(); }
  }
  if (star) {
    star.t += dt / E.STAR.life;
    if (star.t >= 1 || state !== 'playing') { star.b.hidden = true; star = null; }
    else { const k = star.t, x = star.x0 + (star.x1 - star.x0) * k, y = star.y0 + (star.y1 - star.y0) * k - Math.sin(k * PI) * 40; star.b.style.transform = `translate(${x}px,${y}px)`; }
  }
  const f = S.W / E.GOAL, target = state === 'won' || SAVE.won ? 1 : f > 0 ? 0.5 * (f ** 0.3 + f) : 0;
  const P_ = W.painter, behind = target - P_.M;
  P_.step(target, behind > 0.05 ? 3000 : 400);
  if (target >= 1 && P_.M < 1 && behind < 0.004) P_.fillAll();
  W.update(dt, t);
  hudT += dt; if (hudT > 0.1 && state !== 'title' && state !== 'loading') { hudT = 0; hud(); }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { save(); holdSpace = false; }
  else { prev = performance.now(); if (state === 'playing' && Date.now() - lastActive > 60000) checkAway(); }
});
addEventListener('pagehide', save);

// ---------- boot ----------
let lp = 0;
const lt = setInterval(() => { lp = min(100, lp + 25); $('lBar').style.width = lp + '%'; if (lp >= 100) { clearInterval(lt); boot(); } }, 120);
function boot() {
  $('load').hidden = true; state = 'title'; $('title').hidden = false; titleInfo(); layout();
}
layout(); requestAnimationFrame(frame);

// ---------- QA hook ----------
window.__game = {
  get state() { return state; },
  start,
  info: () => ({ state, W: S.W, sp: S.sp, rps: E.rps(S), tap: E.tapVal(S), ms: S.ms, g: S.g.slice(), gu: S.gu.slice(), tu: S.tu, fu: S.fu, taps: S.taps, moons: S.moons, t: S.t, coverage: W.painter.M, won: SAVE.won, tut: SAVE.tut, star: !!star, boostOffered: !$('bBoost').hidden, dbg: SAVE.dbg }),
  shop: () => rows.map((r) => ({ n: r.n, cost: r.cost, can: r.can })),
  ...(DEBUG ? { W,
    debugEarn(n) { SAVE.dbg = true; milestones(E.earn(S, n)); hud(); },
    debugWarp(sec) { SAVE.dbg = true; for (let i = 0; i < sec; i++) milestones(E.tick(S, 1)); hud(); },
  } : {}),
};
