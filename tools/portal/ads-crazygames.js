// CrazyGames SDK v3 adapter. Same API as src/games/_shared/ads.js.
// index.html loads https://sdk.crazygames.com/crazygames-sdk-v3.js and an inline bootstrap (window.CZ_INIT, added by
// build_portal.py) that runs SDK init + loadingStart() before the game's modules load. loadingStop() is sent when the
// game calls Ads.init() (scene and UI built).
//
// Honest rewards (CrazyGames requirements/ads: "When our rewarded ad returns with an adError callback, do NOT reward the
// player"; "If no ad is available, encourage players to try again later"; never penalise adblock users):
// - SDK usable at boot (CZ_INIT ok, environment 'crazygames', no adblock): labels stay "▶ Watch ad: …" for the whole
//   session and a reward is granted ONLY from adFinished. An adError (no fill, cooldown, Basic Launch with ads off, an
//   ad that starts and then fails) grants nothing for that tap, shows "No ad available right now. Try again later." and
//   holds every "Watch ad" button disabled for 30 s; taps that still reach reward() during those 30 s get the same
//   message and nothing else. After the 30 s the next tap requests a real ad again. A failed ad never makes a later
//   reward free, and a failed midgame changes nothing at all (CrazyGames: "Continue the game as for any other adError").
// - No usable SDK from the very first frame (local file, SDK script blocked by an adblocker, CZ_INIT resolved false,
//   environment 'local'/'disabled', hasAdblock() true): no ad can ever be requested, so every "▶ Watch ad: …" label is
//   shown as "🎁 Bonus: …" from the start and the bonus is granted directly. Separate product decision: these players
//   never see an ad offer, and CrazyGames forbids penalising adblock users. It is decided once at init and never
//   entered later because of an ad error.
// Gameplay events are de-duplicated (never two starts or two stops in a row, never a stop before the first start).
// Midgames are rate-limited to one per 60 s; the games never call them from navigation buttons.
const sdk = () => (window.CrazyGames && window.CrazyGames.SDK) || null;
let hooks = {};
let ready = null;
let playing = false;   // last gameplay state sent to the SDK
let gameDriven = false; // the game itself has called gameplayStart/Stop
let lastMid = 0;
let adsOk = false;      // a rewarded ad can be requested (decided ONCE after init, never changed by an ad error)
const NOAD_MS = 30000;  // after a failed rewarded ad: no new request, Watch-ad buttons disabled for this long
let noAdUntil = 0;
const log = window.__czLog = window.__czLog || []; // QA: order of SDK calls made by this adapter

function call(name, fn) { log.push(name); try { fn(); } catch (e) { /* not on CrazyGames */ } }
function init() {
  if (!ready) ready = (async () => {
    try {
      const ok = await (window.CZ_INIT || (sdk() ? sdk().init().then(() => { sdk().game.loadingStart(); return true; }) : Promise.resolve(false)));
      const s = sdk();
      if (ok && s && s.ad) {
        const env = s.environment;
        let block = false;
        try { block = typeof s.ad.hasAdblock === 'function' ? await s.ad.hasAdblock() : false; } catch (e) { block = false; }
        adsOk = (env === undefined || env === 'crazygames') && !block;
      }
    } catch (e) { adsOk = false; }
    relabel();
  })();
  return ready;
}
init();

// "▶ Watch ad: x" -> "🎁 Bonus: x" when no rewarded ad can ever play in this session (text and aria-labels, also for buttons added later)
const WA = /(▶\s*)?Watch ad: /g;
function fixNode(n) {
  if (n.nodeType === 3) { if (n.data.indexOf('Watch ad: ') >= 0) n.data = n.data.replace(WA, '🎁 Bonus: '); return; }
  const al = n.getAttribute && n.getAttribute('aria-label');
  if (al && al.indexOf('Watch ad: ') >= 0) n.setAttribute('aria-label', al.replace(WA, 'Bonus: '));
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
    noteEl.id = 'czNoAd'; noteEl.setAttribute('role', 'status'); noteEl.setAttribute('aria-live', 'polite');
    noteEl.style.cssText = 'position:fixed;left:50%;bottom:12%;transform:translateX(-50%);z-index:2147483000;max-width:90vw;padding:10px 16px;border-radius:12px;background:rgba(20,20,30,.92);color:#fff;font:600 15px/1.3 system-ui,sans-serif;text-align:center;pointer-events:none;box-shadow:0 4px 16px rgba(0,0,0,.35);transition:opacity .3s;opacity:0';
  }
  if (!noteEl.isConnected) document.body.appendChild(noteEl);
  noteEl.textContent = 'No ad available right now. Try again later.';
  noteEl.style.opacity = '1';
  clearTimeout(noteT); noteT = setTimeout(() => { noteEl.style.opacity = '0'; }, 3000);
}
// the buttons that request the ad (visible "▶ Watch ad: …" text); entry buttons that only open an offer stay usable
const isWatch = (n) => n.nodeType === 1 && (n.tagName === 'BUTTON' || n.getAttribute('role') === 'button') && /Watch ad: /.test(n.textContent);
function holdIn(n) {
  const root = n && (n.nodeType === 1 ? n : n.parentElement);
  if (!root || Date.now() >= noAdUntil) return;
  const up = root.closest('button,[role=button]');
  const list = [up || root, ...root.querySelectorAll('button,[role=button]')];
  for (const b of list) if (isWatch(b) && !b.disabled) { b.disabled = true; b.dataset.czNoAd = '1'; }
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
    document.querySelectorAll('[data-cz-no-ad]').forEach((b) => { b.disabled = false; delete b.dataset.czNoAd; });
  }, Math.max(0, noAdUntil - Date.now()));
}

function requestAd(type) {
  return new Promise((resolve) => {
    init().then(() => {
      const s = sdk();
      if (!s || !s.ad) return resolve(false);
      let done = false;
      const finish = (v) => { if (!done) { done = true; resolve(v); } };
      const wasPlaying = playing;
      try {
        log.push('requestAd:' + type);
        s.ad.requestAd(type, {
          adStarted: () => { if (wasPlaying) stop(); hooks.onPause && hooks.onPause(); hooks.onMute && hooks.onMute(); },
          adFinished: () => { hooks.onResume && hooks.onResume(); hooks.onUnmute && hooks.onUnmute(); if (wasPlaying) start(); finish(true); },
          adError: () => { hooks.onResume && hooks.onResume(); hooks.onUnmute && hooks.onUnmute(); if (wasPlaying && !playing) start(); finish(false); },
        });
      } catch (e) { finish(false); }
      setTimeout(() => finish(false), 60000);
    });
  });
}
function start() { if (playing) return; playing = true; init().then(() => call('gameplayStart', () => sdk() && sdk().game.gameplayStart())); }
function stop() { if (!playing) return; playing = false; init().then(() => call('gameplayStop', () => sdk() && sdk().game.gameplayStop())); }

export const Ads = {
  init(h = {}) {
    hooks = h;
    // games call Ads.init() once their scene and UI are built: that is the end of loading
    init().then(() => call('loadingStop', () => sdk() && sdk().game.loadingStop()));
    // Fallback for games that never send gameplay events themselves: a start shortly after the first interaction,
    // unless the game has sent its own start/stop by then.
    const first = () => {
      removeEventListener('pointerdown', first, true); removeEventListener('keydown', first, true);
      setTimeout(() => { if (!gameDriven) start(); }, 1500);
    };
    addEventListener('pointerdown', first, true);
    addEventListener('keydown', first, true);
  },
  rewardReady() { return adsOk; },
  async interstitial() {
    await init();
    if (!adsOk) return;
    const now = Date.now();
    if (now - lastMid < 60000) return;
    lastMid = now;
    await requestAd('midgame'); // filled or not, the game just continues; rewards are not affected
  },
  async reward() {
    await init();
    if (!adsOk) { log.push('bonus:no-ad'); return true; } // no SDK from the start: labelled "🎁 Bonus" (see relabel)
    if (Date.now() < noAdUntil) { log.push('reward:no-ad-wait'); noAd(); return false; }
    const ok = await requestAd('rewarded');
    if (!ok) { noAdUntil = Date.now() + NOAD_MS; noAd(); setTimeout(holdButtons, 0); } // adError: no reward
    return ok;
  },
  gameplayStart() { gameDriven = true; start(); },
  gameplayStop() { gameDriven = true; stop(); },
};
window.CozyAds = Ads;
