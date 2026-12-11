# Snail Knight: The Long Way (slug `snail-knight`)

Idle exploration RPG. Sir Shelby rides a giant snail along an endless procedural 3D road, even while you are away.
You choose fights (Charge / Shell-up / Bribe with shown odds and a timing tap), forks (biome, danger, loot type) and
gear (every slot is visible on the model). Concept: docs/research/RPG_EXPLORATION_RESEARCH.md #1. Design: GDD.md.

**Files:** `index.html`, `style.css`, `game.js` (state machine, cards, HUD, save/offline, daily, camera), `logic.js`
(pure deterministic rules and data; runs in node), `world.js` (road, chunked terrain, instanced props, sky, weather,
particles, foes/friends/landmark builders), `hero.js` (snail + knight + gear visuals), `audio.js` (WebAudio).
Docs: `IDEATION.md`, `GDD.md`, `DEVLOG.md`, `LICENSES.md`. QA: `tests/` (not shipped).

**Controls:** click/tap the card buttons; tap anywhere (or Space) when the timing ring meets the target; 1-3 pick card
options; Esc pauses. Settings: sound, music, Auto-ride (skips timing taps, fast auto-picks), reduced motion, reset.

**Features:** 6 biomes, 19 foes + 4 friendly stops + inn, 12 landmarks, Atlas (42 entries), 5 gear slots with 5
rarities, knight levels, 5 camp upgrades, standing orders for forks, day-night, weather, offline progress
(4 h cap +1 h per Campfire level up to 8 h, 50-90% pace), Daily Road (12 seeded stops, loaner kit, score = treasure),
streak, badges, ranks, share button.

**Leaderboards:** `daily-<LB.dailySeed()>` (Daily Road treasure, submitted at the end of each run) and `distance`
(main road metres, submitted at inns and when leaving to the title). `LB.openPanel` from the title 🏆 and the run-end
screen; nickname prompt with `LB.privacyNote()`. Server: `snail-knight` was added to the `GAMES` allow-list in
`functions/api/_lib.js` (verified locally with `wrangler pages dev` + local D1; not deployed).

**Ads:** rewarded `Ads.reward('offline-double')` (away scroll), `Ads.reward('espresso')` (2× speed 10 min, main road
only), `Ads.reward('wake-up')` (after fainting). Interstitials (`'inn'`, `'daily-again'`, `'daily-home'`) go through
`breakAd()`: only right after an explicit player click (never when the auto-pick timer chose), at most one per 3 min.

**QA hook** `window.__game`: `state`, `start()`, `startDaily()`, `info()`. Only with `?debug=1` on localhost/127.0.0.1
and never in portal builds: `timeScale`, `choose(i)`, `tap()`, `debugDist(m)`, `debugCoins(n)` (the last two mark the
save and block leaderboard submits). **Save:** `localStorage['cozyplay.snail-knight']`.

**Tests:** `node tests/sim.mjs` (pacing, offline, daily distribution, daily replay check), `python3 tests/slice.py`
(first 60 s, real input), `python3 tests/playtest.py` (full flow, both viewports), `python3 tests/covers.py`.
- v2.1 (`docs/v2.1/snail-knight.md`): unattended loot cards resolve by their timer again (S3), forks never offer two identical routes (S4), no midgame on the Daily result's Home.
- v2.1 Weekly Pilgrimage: a 16-stop seeded road per UTC week to the week's shrine (Daily Road rules and loaner kit, board `pilgrim-<week>`); reaching the shrine earns the week's shell paint (looks only, switch in Camp). Debug: `startPilgrim()`, `pilgrim()`.
