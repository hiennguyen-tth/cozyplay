# Snow Globe Village (`snow-globe`)

Cozy winter-holiday builder inside a giant glass snow globe on a wooden stand with a named brass plate.
Decorate a circular village, collect cheer, shake the globe, open a daily advent door, and compete in
the Snowflake Catch mini-game (global + daily leaderboards).

**Controls:** drag to orbit, pinch / wheel to zoom, tap to build or collect. Shake: button, `S` key,
quick left-right wiggle drag, or shaking the phone (DeviceMotion, permission-guarded). `N` toggles night,
arrow keys orbit, `Esc` closes panels.

**Features**
- 16 procedural decorations (cottages x4, bakery, ice rink with skaters, holiday tree with twinkling
  lights, snowman, lamp post, gift pile, Snowfawn critter, toy train loop, lanterns, fir grove,
  pond + bridge, firework tower). Static parts are merged per material to keep draw calls low.
- 20 plots: centre, inner ring (6), outer ring (12, big items), rim (train track).
- Thousands of CPU-simulated snowflakes that rest as glitter, swirl when shaken and slowly settle.
- Cheer economy, village levels with unlocks, offline production (capped), 12 season goals,
  24-door advent calendar (catch-up allowed in December, one door per day otherwise, golden doors),
  night mode with aurora/stars and warm windows, fireworks shows (level 5/7/10, all goals, New Year,
  tapping the firework tower), photo mode (UI hidden, slow orbit, Share).
- Competitive: Snowflake Catch (30 s, combos, gold/pink/icy-blue flakes), Daily Challenge with seeded
  pattern (`LB.dailySeed()`), boards `catch`, `daily-<seed>`, `cheer`; streaks and Bronze-Diamond ranks.
- Save: `localStorage['cozyplay.snow-globe']`.

**Ads** (`../_shared/ads.js`)
- Rewarded (opt-in): `double_cheer` (HUD button "2x Cheer", after the tutorial) and `extra_gift`
  (advent panel, once a day after the daily door).
- Interstitial: `advent` (after collecting an advent gift) and `levelup` (after "Continue").

**Debug API** `window.__game`: `state`, `start()`, `place(type, slot)`, `shake()`, `debugCheer(n)`,
`debugUnlockAll()`, `debugLevelUp()`, `items`, `types`, `slots`, `save`, `setNight(b)`, `fireworks()`,
`collectAll()`, `openAdvent()`, `photo(b)`, `tutorialSkip()`, `startCatch(daily)`, `catchTap()`, `endCatch()`.

Source is whitespace-compacted (line structure kept) to fit the 90 KB budget.
