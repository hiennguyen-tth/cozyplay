// CozyPlay ads adapter — Google AdSense "Ad Placement API" (H5 games ads).
// Policy-safe: gameplay is always free; rewarded ads are opt-in ("Watch ad → bonus");
// never ask players to CLICK ads. If no ad is available (not approved yet, ad blocker,
// no fill, offline), rewards are still granted so nobody gets stuck.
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
      adConfig({ preloadAdBreaks: 'on', sound: 'on', onReady: () => { ready = true; } });
    } catch (e) { /* ads optional */ }
  },
  rewardReady() { return ready; },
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
      const t = setTimeout(() => { if (!shown) finish(true); }, 3000); // no ad → grant anyway
      adBreak({
        type: 'reward', name,
        beforeAd: () => { hooks.onPause && hooks.onPause(); hooks.onMute && hooks.onMute(); },
        afterAd: () => { hooks.onResume && hooks.onResume(); hooks.onUnmute && hooks.onUnmute(); },
        beforeReward: (showAdFn) => { shown = true; clearTimeout(t); showAdFn(); },
        adDismissed: () => { viewed = false; },
        adViewed: () => { viewed = true; },
        adBreakDone: (info) => {
          clearTimeout(t);
          if (!shown || (info && info.breakStatus !== 'viewed' && info.breakStatus !== 'dismissed')) return finish(true);
          finish(viewed);
        },
      });
    });
  },
  gameplayStart() {},
  gameplayStop() {},
};
window.CozyAds = Ads;
