# Inkfog Isles (slug `inkfog-isles`)

Cozy exploration and map-making. Sail into fog around a procedural, invented island; your lamp lifts the fog and a
parchment map inks itself. The map is the score. Lamp oil is the clock: dock at the lighthouse before it runs out.
Design: `GDD.md`. Decisions vs. the research pitch: `IDEATION.md`. History and test evidence: `DEVLOG.md`.

**Files:** `index.html`, `style.css`, `game.js` (loop, input, HUD, UI, save, LB/ads), `island.js` (pure deterministic
rules: PRNG, noise, island, wonders, casks, commissions, scoring; runs in node), `world.js` (three.js meshes, fog
shader), `map.js` (parchment, marching-squares ink, export card), `audio.js` (WebAudio). About 104 KB of source
(over SPEC's 90 KB guideline, like most CozyPlay games). No asset files.

**Controls:** hold mouse/finger on the sea to steer, tap/click to set a course, WASD/arrows, Space spyglass,
M map, Enter dock, Esc/P pause, wheel/pinch zoom.

**Competitive:** boards `daily-<LB.dailySeed()>` (today's isle) and `best`, via `LB.openPanel`. Nickname prompt
with `LB.privacyNote()` on the results screen. Daily streak, fame ranks, share button (`data-share`, hidden on portals).
Server: `inkfog-isles` was added to `GAMES` in `functions/api/_lib.js` (verified with `wrangler pages dev` + local D1).

**Ads:** rewarded `Ads.reward('refill-oil')` when the lamp goes out (voyages only, once per run) and
`Ads.reward('double-fame')` on voyage results. Interstitial `Ads.interstitial('run-end')` only from the results
screen's "again"/"Home" buttons. The daily isle never offers ads.

**Debug API** `window.__game`: `state`, `info()`, `start()` (today's isle), `startVoyage(seed)`, `timeScale`,
`height(x,z)`, `debugOil(v)`, `debugTeleport(x,z)`, `debugEnd(returned)`, `debugLayers({fog,shadows,pr})`, `perf()`
(pixel ratio, draw calls, triangles, frame ms, ms per phase).

**Save:** `localStorage['cozyplay.inkfog-isles']`: fame, best, today's best, streak, sound, music, ink, tutorial, atlas.

**Tests** (`tests/`, need Playwright + the repo's node_modules/three):
- `node tests/sim.mjs`: determinism and island sanity over 120 seeds.
- `python3 tests/m1_slice.py`, `m1_ink.py`: milestone 1 (first minute, inking sequence).
- `python3 tests/playtest.py desktop|mobile`: full loop with real keyboard/mouse or CDP touch input.
- `python3 tests/screens.py`: every UI panel at 1280x720, 390x844, 844x390.
- `python3 tests/balance.py touch|mouse seed,seed tag`: full voyages with the pointer-only bot (`tests/bot.py`), reports
  coast %, docking and stuck events. `python3 tests/tapcourse.py`: real taps on land and water.
- `python3 tests/covers.py`: store covers to `dist/covers/inkfog-isles-*.jpg`.
Screenshots and JSON results land in `dist/qc/inkfog-isles/`. Tests set `__game.timeScale` to 2 or 3 because headless software WebGL renders only a few frames per second here.
- v2.1 (`docs/v2.1/inkfog-isles.md`): headline "Island mapped %" (share of the island's map points: coast, land, wonders) instead of coastline %, so spyglass use and detours count; scoring unchanged. Lamp-refill: if no ad could be shown the card stays open. No midgame on Home.
