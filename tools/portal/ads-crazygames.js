// CrazyGames SDK v3 adapter. Same API as src/games/_shared/ads.js.
// index.html loads https://sdk.crazygames.com/crazygames-sdk-v3.js before the game.
// Rewards are always granted when no ad can be shown (Basic Launch has ads disabled),
// so nobody gets stuck. Gameplay start/stop events are sent to the SDK.
const sdk = () => (window.CrazyGames && window.CrazyGames.SDK) || null;
let hooks = {};
let ready = null;
let playing = false;
let lastMid = 0;

function init() {
  if (!ready) ready = (async () => {
    try {
      if (sdk()) { await sdk().init(); sdk().game.loadingStart(); }
    } catch (e) { /* offline / not on CrazyGames */ }
  })();
  return ready;
}
init(); // start the SDK as soon as the game's modules begin loading

function requestAd(type) {
  return new Promise((resolve) => {
    init().then(() => {
      const s = sdk();
      if (!s || !s.ad) return resolve(false);
      let done = false;
      const finish = (v) => { if (!done) { done = true; resolve(v); } };
      const wasPlaying = playing;
      try {
        s.ad.requestAd(type, {
          adStarted: () => { if (wasPlaying) Ads.gameplayStop(); hooks.onPause && hooks.onPause(); hooks.onMute && hooks.onMute(); },
          adFinished: () => { hooks.onResume && hooks.onResume(); hooks.onUnmute && hooks.onUnmute(); if (wasPlaying) Ads.gameplayStart(); finish(true); },
          adError: () => { hooks.onResume && hooks.onResume(); hooks.onUnmute && hooks.onUnmute(); finish(false); },
        });
      } catch (e) { finish(false); }
      setTimeout(() => finish(false), 60000);
    });
  });
}

export const Ads = {
  init(h = {}) {
    hooks = h;
    // games call Ads.init() once their scene and UI are built: that is the end of loading
    init().then(() => { try { sdk() && sdk().game.loadingStop(); } catch (e) {} });
    // The SDK needs a gameplay-start event; send one on the first interaction if the game doesn't.
    const first = () => { if (!playing) Ads.gameplayStart(); removeEventListener('pointerdown', first, true); removeEventListener('keydown', first, true); };
    addEventListener('pointerdown', first, true);
    addEventListener('keydown', first, true);
  },
  rewardReady() { return !!sdk(); },
  async interstitial() {
    const now = Date.now();
    if (now - lastMid < 60000) return;
    lastMid = now;
    await requestAd('midgame');
  },
  async reward() {
    const ok = await requestAd('rewarded');
    return ok || true; // never block the player when no ad is available
  },
  gameplayStart() { playing = true; init().then(() => { try { sdk() && sdk().game.gameplayStart(); } catch (e) {} }); },
  gameplayStop() { playing = false; init().then(() => { try { sdk() && sdk().game.gameplayStop(); } catch (e) {} }); },
};
window.CozyAds = Ads;
