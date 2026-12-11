// CozyPlay ads adapter — Google AdSense "Ad Placement API" (H5 games ads).
// Policy-safe: gameplay is always free; rewarded ads are opt-in ("Watch ad → bonus");
// never ask players to CLICK ads.
// Honest rewards (v2.1-fix):
// - Ad API never ready (not approved yet, ad blocker, offline): every "▶ Watch ad: …" label on screen reads
//   "🎁 Bonus: …" and the bonus is granted directly, without an ad (these players are never offered an ad).
// - Ad API ready: the labels read "▶ Watch ad: …" and stay that way; the reward is granted ONLY after an ad was viewed.
//   If no ad could be shown (no fill, nothing answered, any status other than viewed/dismissed) the player gets nothing
//   for that tap, sees "No ad available right now. Try again later." and the Watch-ad buttons are disabled for 30 s;
//   afterwards the next tap asks for a real ad again. A failed ad never makes a later reward free, and an unfilled
//   interstitial changes nothing. A dismissed (skipped) ad grants nothing and is not treated as a failure.
//
// API (all promises resolve, never reject):
//   Ads.init({ onPause, onResume, onMute, onUnmute })
//   Ads.interstitial(name)        -> Promise<void>   call at natural breaks (level end, restart)
//   Ads.reward(name)              -> Promise<boolean> true = grant reward
//   Ads.rewardReady()             -> boolean          an ad is preloaded (UI may show "▶ Watch ad")
//   Ads.gameplayStart() / Ads.gameplayStop()  (no-ops for AdSense; kept for portal SDK swaps)

const CLIENT = 'ca-pub-2330743593269954';
const TEST = /[?&]adtest=1/.test(location.search);
let hooks = {};
let ready = false;
let lastInterstitial = 0;
const NOAD_MS = 30000; // after a failed rewarded ad: no new request, Watch-ad buttons disabled for this long
let noAdUntil = 0;
const avail = () => ready; // decides "Watch ad" vs "Bonus" labels; never changed by a failed ad

// "▶ Watch ad: x" <-> "🎁 Bonus: x" on screen (text and aria-labels, also for buttons added later)
const WA = /(▶\s*)?Watch ad: /g, swapped = new Map();
function fixNode(n) {
  if (n.nodeType === 3) { if (n.data.indexOf('Watch ad: ') >= 0) { swapped.set(n, n.data); n.data = n.data.replace(WA, '🎁 Bonus: '); } return; }
  const al = n.getAttribute && n.getAttribute('aria-label');
  if (al && al.indexOf('Watch ad: ') >= 0) { swapped.set(n, al); n.setAttribute('aria-label', al.replace(WA, 'Bonus: ')); }
}
function fix(n) {
  if (avail() || !n) return;
  fixNode(n);
  if (n.nodeType !== 1) return;
  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let c = w.nextNode(); c; c = w.nextNode()) fixNode(c);
}
let mo = null;
function relabel() {
  if (typeof document === 'undefined') return;
  if (avail()) { // ads ready again: restore the original labels that were swapped
    swapped.forEach((v, n) => { if (!n.isConnected) return; if (n.nodeType === 3) n.data = v; else n.setAttribute('aria-label', v); });
    swapped.clear(); return;
  }
  const go = () => { fix(document.body); if (!mo) { mo = new MutationObserver((ms) => ms.forEach((m) => { if (m.type === 'characterData' || m.type === 'attributes') fix(m.target); else m.addedNodes.forEach(fix); })); mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label'] }); } };
  if (document.body) go(); else addEventListener('DOMContentLoaded', go);
}

// "No ad available right now" notice (a small status line, not a popup) + Watch-ad buttons held disabled while waiting
let noteEl = null, noteT = 0;
function noAdNote() {
  if (typeof document === 'undefined' || !document.body) return;
  if (!noteEl) {
    noteEl = document.createElement('div');
    noteEl.id = 'cozyNoAd'; noteEl.setAttribute('role', 'status'); noteEl.setAttribute('aria-live', 'polite');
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
  for (const b of list) if (isWatch(b) && !b.disabled) { b.disabled = true; b.dataset.cozyNoAd = '1'; }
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
    document.querySelectorAll('[data-cozy-no-ad]').forEach((b) => { b.disabled = false; delete b.dataset.cozyNoAd; });
  }, Math.max(0, noAdUntil - Date.now()));
}

function inject() {
  if (document.querySelector('script[data-cozy-ads]')) return;
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CLIENT}`;
  s.crossOrigin = 'anonymous';
  s.dataset.adClient = CLIENT;
  s.dataset.cozyAds = '1';
  s.dataset.adFrequencyHint = '90s';
  if (TEST) s.dataset.adbreakTest = 'on';
  s.onerror = () => { ready = false; };
  document.head.appendChild(s);
}

window.adsbygoogle = window.adsbygoogle || [];
const adBreak = (o) => { try { window.adsbygoogle.push(o); } catch (e) { /* ignore */ } };
const adConfig = adBreak;

export const Ads = {
  init(h = {}) {
    hooks = h;
    try {
      inject();
      adConfig({ preloadAdBreaks: 'on', sound: 'on', onReady: () => { ready = true; relabel(); } });
    } catch (e) { /* ads optional */ }
    relabel();
  },
  rewardReady() { return avail(); },
  interstitial(name = 'break') {
    return new Promise((resolve) => {
      const now = Date.now();
      if (now - lastInterstitial < 60000) return resolve();
      lastInterstitial = now;
      let done = false;
      const finish = () => { if (!done) { done = true; resolve(); } };
      const t = setTimeout(finish, 2500); // never block the game if nothing happens
      adBreak({
        type: 'next', name,
        beforeAd: () => { clearTimeout(t); hooks.onPause && hooks.onPause(); hooks.onMute && hooks.onMute(); },
        afterAd: () => { hooks.onResume && hooks.onResume(); hooks.onUnmute && hooks.onUnmute(); },
        adBreakDone: finish,
      });
    });
  },
  reward(name = 'reward') {
    return new Promise((resolve) => {
      let done = false, shown = false, viewed = false;
      const finish = (v) => { if (!done) { done = true; resolve(v); } };
      if (!avail()) return resolve(true); // ad API never ready: labelled "🎁 Bonus" (see relabel), granted without an ad
      if (Date.now() < noAdUntil) { noAdNote(); return resolve(false); } // still waiting after a failed ad: no reward
      // label says "Watch ad" but no ad played: no reward for this tap, and none for free later either
      const noAd = () => { if (done) return; noAdUntil = Date.now() + NOAD_MS; noAdNote(); finish(false); setTimeout(holdButtons, 0); };
      const t = setTimeout(() => { if (!shown) noAd(); }, 3000);
      adBreak({
        type: 'reward', name,
        beforeAd: () => { hooks.onPause && hooks.onPause(); hooks.onMute && hooks.onMute(); },
        afterAd: () => { hooks.onResume && hooks.onResume(); hooks.onUnmute && hooks.onUnmute(); },
        beforeReward: (showAdFn) => { shown = true; clearTimeout(t); showAdFn(); },
        adDismissed: () => { viewed = false; },
        adViewed: () => { viewed = true; },
        adBreakDone: (info) => {
          clearTimeout(t);
          if (!shown || (info && info.breakStatus !== 'viewed' && info.breakStatus !== 'dismissed')) return noAd();
          finish(viewed);
        },
      });
    });
  },
  gameplayStart() {},
  gameplayStop() {},
};
window.CozyAds = Ads;
