// GameDistribution (GD) HTML5 SDK adapter. Same API as src/games/_shared/ads.js.
// index.html (gd build, added by build_portal.py) sets window.GD_OPTIONS = { gameId, onEvent } BEFORE loading
// https://html5.api.gamedistribution.com/main.min.js (SDK-Implementation wiki: "Only load the SDK once!").
// onEvent queues every SDK event in window.__gdQ and forwards it to window.__gdOn (this module) once it is loaded,
// so a pause sent while the game is still loading (pre-roll) is applied as soon as the game registers its hooks.
// window.__gdBoot resolves true when the SDK script loaded, false when it failed / was blocked / timed out.
//
// GD events (wiki SDK-Implementation): SDK_GAME_PAUSE -> pause the game AND mute audio; SDK_GAME_START -> resume
// and unmute. Only a SDK_GAME_START that follows a SDK_GAME_PAUSE resumes (a stray start never un-pauses a game
// the player paused).
//
// Honest rewards (GD wiki Rewarded-Ads: reward on SDK_REWARDED_WATCH_COMPLETE; a rejected showAd('rewarded')
// promise = "do not give a reward"). Same behaviour as our CrazyGames adapter:
// - SDK usable at boot (script loaded, gdsdk.showAd present, no SDK_ERROR before the decision): labels stay
//   "▶ Watch ad: …" for the whole session and a reward is granted ONLY when SDK_REWARDED_WATCH_COMPLETE arrived for
//   that request and showAd('rewarded') resolved. A rejected promise (no fill, ad error, rewarded ads not enabled,
//   timeout) grants nothing, shows "No ad available right now. Try again later." and holds every "Watch ad" button
//   disabled for 30 s; taps that still reach reward() during those 30 s get the same message and nothing else. A
//   promise that resolves although no ad ever started (no SDK_GAME_PAUSE) is treated the same way. An ad that
//   started and was closed/skipped before completion grants nothing (no notice: the player chose to skip).
//   A failed ad never makes a later reward free; a failed midgame changes nothing at all.
// - No usable SDK (script failed/blocked, e.g. local testing or an ad blocker, or SDK_ERROR at boot): every "▶ Watch ad: …"
//   label is shown as "🎁 Bonus: …" and the bonus is granted directly. Never entered because of an ad error. If the
//   SDK script arrives LATE (after the 10 s boot wait: slow connection), the session switches to real ads as soon as
//   gdsdk exists (labels restored to "▶ Watch ad"): no free bonus is ever granted while a usable SDK exists.
// Pre-roll: see preroll() below. Midgames (gdsdk.showAd()) are rate-limited to one per 60 s here (GD also regulates the
// interval itself); the games never call them from navigation buttons.
const gd = () => (window.gdsdk && typeof window.gdsdk.showAd === 'function' ? window.gdsdk : null);
const log = window.__gdLog = window.__gdLog || []; // QA: what this adapter did, in order
let hooks = {};
let ready = null;
let adsOk = false;      // a rewarded ad can be requested (never changed by an ad error; only no-sdk -> ads when the SDK arrives late)
let sdkError = false, sdkReady = false;
let adPaused = false;   // the SDK paused the game (SDK_GAME_PAUSE) and has not resumed it yet
let lastMid = 0;
let rw = null;          // the rewarded request in flight: {started, watched}
const NOAD_MS = 30000;
let noAdUntil = 0;
let wake = null;

function pauseNow() { if (adPaused) return; adPaused = true; log.push('pause'); hooks.onPause && hooks.onPause(); hooks.onMute && hooks.onMute(); }
// unmute BEFORE resume: a game whose resume hook only restarts audio when not muted (camo-critter's Sfx.suspend(false))
// would otherwise stay silent until the next tap
function resumeNow() { if (!adPaused) return; adPaused = false; log.push('resume'); hooks.onUnmute && hooks.onUnmute(); hooks.onResume && hooks.onResume(); }
function onEvent(e) {
  const n = e && e.name;
  if (!n) return;
  if (n === 'SDK_READY') { sdkReady = true; setTimeout(upgrade, 0); }
  else if (n === 'SDK_ERROR') sdkError = true;
  else if (n === 'SDK_GAME_PAUSE') { if (rw) rw.started = true; pauseNow(); }
  else if (n === 'SDK_GAME_START') resumeNow();
  else if (n === 'SDK_REWARDED_WATCH_COMPLETE') { if (rw) { rw.watched = true; log.push('watch-complete'); } }
  if (wake) wake();
}
(window.__gdQ || []).slice().forEach(onEvent); // events sent before this module loaded (e.g. a pre-roll)
window.__gdOn = onEvent;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function init() {
  if (!ready) ready = (async () => {
    let loaded = false;
    try { loaded = await (window.__gdBoot || Promise.resolve(false)); } catch (e) { loaded = false; }
    if (loaded && gd() && !sdkError && !sdkReady) {
      // give the SDK a moment to report SDK_READY / SDK_ERROR; with neither, a loaded SDK counts as usable
      const t0 = Date.now();
      while (!sdkReady && !sdkError && Date.now() - t0 < 3000) await new Promise((r) => { wake = r; setTimeout(r, 100); });
      wake = null;
    }
    adsOk = !!(loaded && gd() && !sdkError);
    log.push('init:' + (adsOk ? 'ads' : 'no-sdk'));
    relabel();
  })();
  return ready;
}
init();
// the SDK script arrived after the boot decision (or SDK_READY came late): switch to real ads, restore the labels
function upgrade() {
  if (adsOk || sdkError || !gd() || !ready) return false;
  adsOk = true; log.push('sdk-late:ads');
  if (mo) { mo.disconnect(); mo = null; }
  swapped.forEach((v, n) => { if (!n.isConnected) return; if (n.nodeType === 3) n.data = v; else n.setAttribute('aria-label', v); });
  swapped.clear();
  return true;
}
{
  const el = typeof document !== 'undefined' && document.getElementById('gamedistribution-jssdk');
  if (el) el.addEventListener('load', () => setTimeout(upgrade, 0));
}

// "▶ Watch ad: x" -> "🎁 Bonus: x" when no rewarded ad can ever play in this session (text and aria-labels)
const WA = /(▶\s*)?Watch ad: /g, swapped = new Map();
function fixNode(n) {
  if (n.nodeType === 3) { if (n.data.indexOf('Watch ad: ') >= 0) { swapped.set(n, n.data); n.data = n.data.replace(WA, '🎁 Bonus: '); } return; }
  const al = n.getAttribute && n.getAttribute('aria-label');
  if (al && al.indexOf('Watch ad: ') >= 0) { swapped.set(n, al); n.setAttribute('aria-label', al.replace(WA, 'Bonus: ')); }
}
function fix(n) {
  if (adsOk || !n) return;
  fixNode(n);
  if (n.nodeType !== 1) return;
  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let c = w.nextNode(); c; c = w.nextNode()) fixNode(c);
}
let mo = null;
function relabel() {
  if (adsOk || typeof document === 'undefined') return;
  const go = () => { fix(document.body); if (!mo) { mo = new MutationObserver((ms) => ms.forEach((m) => { if (m.type === 'characterData') fix(m.target); else m.addedNodes.forEach(fix); if (m.type === 'attributes') fix(m.target); })); mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label'] }); } };
  if (document.body) go(); else addEventListener('DOMContentLoaded', go);
}

// "No ad available right now" notice (a small status line, not a popup) + Watch-ad buttons held disabled while waiting
let noteEl = null, noteT = 0;
function noAd() {
  if (typeof document === 'undefined' || !document.body) return;
  if (!noteEl) {
    noteEl = document.createElement('div');
    noteEl.id = 'gdNoAd'; noteEl.setAttribute('role', 'status'); noteEl.setAttribute('aria-live', 'polite');
    noteEl.style.cssText = 'position:fixed;left:50%;bottom:12%;transform:translateX(-50%);z-index:2147483000;max-width:90vw;padding:10px 16px;border-radius:12px;background:rgba(20,20,30,.92);color:#fff;font:600 15px/1.3 system-ui,sans-serif;text-align:center;pointer-events:none;box-shadow:0 4px 16px rgba(0,0,0,.35);transition:opacity .3s;opacity:0';
  }
  if (!noteEl.isConnected) document.body.appendChild(noteEl);
  noteEl.textContent = 'No ad available right now. Try again later.';
  noteEl.style.opacity = '1';
  clearTimeout(noteT); noteT = setTimeout(() => { noteEl.style.opacity = '0'; }, 3000);
}
const isWatch = (n) => n.nodeType === 1 && (n.tagName === 'BUTTON' || n.getAttribute('role') === 'button') && /Watch ad: /.test(n.textContent);
function holdIn(n) {
  const root = n && (n.nodeType === 1 ? n : n.parentElement);
  if (!root || Date.now() >= noAdUntil) return;
  const up = root.closest('button,[role=button]');
  const list = [up || root, ...root.querySelectorAll('button,[role=button]')];
  for (const b of list) if (isWatch(b) && !b.disabled) { b.disabled = true; b.dataset.gdNoAd = '1'; }
}
let holdMo = null, holdT = 0;
function holdButtons() {
  if (typeof document === 'undefined' || !document.body || Date.now() >= noAdUntil) return;
  holdIn(document.body);
  if (!holdMo) {
    holdMo = new MutationObserver((ms) => ms.forEach((m) => { holdIn(m.target); m.addedNodes.forEach(holdIn); }));
    holdMo.observe(document.body, { childList: true, subtree: true });
  }
  clearTimeout(holdT);
  holdT = setTimeout(() => {
    if (holdMo) { holdMo.disconnect(); holdMo = null; }
    document.querySelectorAll('[data-gd-no-ad]').forEach((b) => { b.disabled = false; delete b.dataset.gdNoAd; });
  }, Math.max(0, noAdUntil - Date.now()));
}

// showAd with a safety timeout; resolves 'ok' | 'error'. Never leaves the game paused by an ad that failed.
async function show(type) {
  const s = gd();
  if (!s) return 'error';
  let res;
  try {
    log.push('showAd:' + (type || 'interstitial'));
    const p = type ? s.showAd(type) : s.showAd();
    res = await Promise.race([Promise.resolve(p).then(() => 'ok', () => 'error'), sleep(60000).then(() => 'error')]);
  } catch (e) { res = 'error'; }
  log.push('showAd-' + res);
  if (res === 'error') resumeNow();
  return res;
}

// ---- pre-roll (GD SDK-Implementation: showAd() when the player starts the game; needed for SDK activation).
// ONCE per page load, when the game ACTUALLY ENTERS GAMEPLAY - whatever button, menu path or key got it there:
//   * the game calls Ads.gameplayStart() (the hook the CrazyGames adapter uses), or
//   * window.__game.state becomes a gameplay state (PLAYING below; for the games that do not send gameplayStart
//     on every path: Postcard 'globe'/'flight', Cat Café, Snow Globe's Catch, ...), polled every 150 ms.
// The player must have caused it: a real (isTrusted) pointer/key input happened before gameplay began. A game that is
// already in gameplay before any input (Camo Critter drops a new player into level 1) fires on the first real
// activation inside the game (a click - press AND release on the same element - or a key), but never on a navigation
// control (pause / settings / help / menus / levels / dialogs). Deferred while another ad is showing. An error or no
// fill just continues (no notice, no reward, no penalty). It counts as the latest ad for the 60 s midgame spacing.
const PLAYING = new Set(['playing', 'ready', 'rush', 'catch', 'globe', 'flight', 'mystery', 'scene', 'event', 'perk', 'calibrate']);
const NAV = /pause|setting|how ?to|help|menu|level|quit|home|back|close|sound|music|leader|best|stat|skin|sticker|full ?screen|option|✕/i;
let prDone = false, prBusy = false, userInput = false, bootPlay = null, gpSeen = false;
async function preroll(how) {
  if (prDone || prBusy) return;
  prBusy = true;
  await init();
  upgrade();
  if (adPaused || rw) { prBusy = false; return; } // another ad is on screen: try again on the next check
  prDone = true;
  log.push('preroll:' + how);
  if (!adsOk) { log.push('preroll:no-sdk'); return; }
  lastMid = Date.now();
  const r = await show();
  log.push('preroll-' + r);
}
const inGame = () => { if (gpSeen) return true; try { const g = window.__game; return !!g && PLAYING.has(g.state); } catch (e) { return false; } };
function check(how) {
  if (prDone || prBusy || !inGame()) return;
  if (bootPlay === null) bootPlay = !userInput; // gameplay began before any real input (auto-start)
  if (!bootPlay) preroll(how);
}
function isNav(t) {
  if (!t || !t.closest) return false;
  if (t.closest('.modal,[role=dialog],#cozy-lb,#modal')) return true;
  const b = t.closest('button,[role=button],a,input,select,label');
  if (!b) return false;
  return NAV.test((b.id || '') + ' ' + (b.getAttribute('aria-label') || '') + ' ' + (b.className || '') + ' ' + (b.textContent || '').slice(0, 40));
}
if (typeof document !== 'undefined') {
  const mark = (e) => { if (e.isTrusted) userInput = true; };
  addEventListener('pointerdown', mark, true); addEventListener('keydown', mark, true);
  // auto-start games: the first real activation in the game that is not a navigation control
  addEventListener('click', (e) => { if (!prDone && bootPlay && e.isTrusted && inGame() && !isNav(e.target)) preroll('auto-click'); }, true);
  addEventListener('keydown', (e) => {
    if (prDone || !bootPlay || !e.isTrusted || e.ctrlKey || e.metaKey || e.altKey || /^(Escape|Tab|p|P|F\d+|Shift|Control|Alt|Meta)$/.test(e.key)) return;
    if (inGame() && !isNav(document.activeElement)) preroll('auto-key');
  }, true);
  const iv = setInterval(() => { if (prDone) clearInterval(iv); else check('state'); }, 150);
}

export const Ads = {
  init(h = {}) {
    hooks = h;
    if (adPaused) { log.push('pause(late)'); hooks.onPause && hooks.onPause(); hooks.onMute && hooks.onMute(); } // pre-roll still running
  },
  rewardReady() { return adsOk; },
  async interstitial() {
    await init();
    upgrade();
    if (!adsOk) return;
    const now = Date.now();
    if (now - lastMid < 60000) { log.push('midgame:rate-limited'); return; }
    lastMid = now;
    await show(); // filled or not, the game just continues; rewards are not affected
  },
  async reward() {
    await init();
    upgrade(); // the SDK may have arrived late: then this is a real ad request, never a free bonus
    if (!adsOk) { log.push('bonus:no-ad'); return true; } // no usable SDK: labelled "🎁 Bonus" (see relabel)
    if (rw) { log.push('reward:busy'); return false; } // one rewarded request at a time
    if (Date.now() < noAdUntil) { log.push('reward:no-ad-wait'); noAd(); return false; }
    rw = { started: false, watched: false };
    const cur = rw;
    const res = await show('rewarded');
    if (res === 'ok' && cur.started && !cur.watched) { // completion event may trail the resolved promise slightly
      for (let i = 0; i < 10 && !cur.watched; i++) await sleep(50);
    }
    rw = null;
    const ok = res === 'ok' && cur.watched;
    if (!ok && (res === 'error' || !cur.started)) { noAdUntil = Date.now() + NOAD_MS; noAd(); setTimeout(holdButtons, 0); }
    log.push(ok ? 'reward:granted' : res === 'error' || !cur.started ? 'reward:no-ad' : 'reward:skipped');
    return ok;
  },
  gameplayStart() { gpSeen = true; check('gameplayStart'); },
  gameplayStop() {},
};
window.CozyAds = Ads;
