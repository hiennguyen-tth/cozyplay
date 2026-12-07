// Ad-free adapter (game-jam / itch.io builds). Same API as src/games/_shared/ads.js:
// bonuses are granted directly, breaks never pause the game.
export const Ads = {
  init() {},
  rewardReady() { return false; },
  interstitial() { return Promise.resolve(); },
  reward() { return Promise.resolve(true); },
  gameplayStart() {},
  gameplayStop() {},
};
window.CozyAds = Ads;
