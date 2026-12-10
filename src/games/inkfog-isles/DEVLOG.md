# Inkfog Isles: development log

All times UTC (from `date -u` in the build container). Built by the CozyPlay game team (AI-assisted, Claude, under the
developer's direction). Concept approved by the owner from `docs/research/RPG_EXPLORATION_RESEARCH.md` (concept #2).

## 2026-12-09T10:44:22Z: Kickoff
- Read the research doc (concept, risks, Postcard Planet overlap note), SPEC.md, RESEARCH-competitive.md, build.py,
  site.json, tools/portal/*.py, functions/api/*, the shared ads/leaderboard modules and Hushlight's documented pipeline.
- Guard rails from the research: fictional islands only, discovery-first, resource tension (lamp oil); no real
  landmarks, no globe, no passports/stamps (Postcard Planet's territory).
- Found that `functions/api/_lib.js` has an allow-list (`GAMES`) without `inkfog-isles`: daily-board submissions
  would be rejected with HTTP 400 until it is registered (done later, see below).

## 2026-12-09T10:50Z to 11:12Z: Milestone 1 (vertical slice: first 60 seconds)
- `island.js`: pure deterministic rules (mulberry32 PRNG, integer-hash value noise, no Math.random, no trig in the
  height function). Radial island with noise-warped coast, 1-3 peaks, 2-4 islets, harbour lane forced to stay open.
  80x80 scoring grid (deep / shallow / coast / land), BFS distance-to-sea/land, 6 wonders placed by terrain rules
  (the first one always within a short sail of the harbour so every run has a discovery in its first minute),
  7 oil casks, 3 commissions, procedural island name. `tests/sim.mjs` checks 120 seeds.
- `world.js`: flat-shaded vertex-coloured terrain, animated sea with depth colours, instanced trees/palms/rocks,
  harbour islet with lighthouse, 9 wonder dioramas, casks, boat (extruded hull, curved sail, bow lantern + point
  light), 3 stacked fog layers reading a shared reveal mask.
- `map.js`: parchment generator, watercolour wash masked by the same reveal mask, marching-squares ink (coastline,
  offshore line, dashed shallows line, contours), tree/mountain/wave glyphs, wonder stars + labels, route, harbour anchor.
  Cells are queued nearest-first and inked at a fixed rate with a quill marker, so the map visibly draws itself.
- `game.js` slice: keyboard (WASD/arrows), mouse/touch hold-to-steer, tap-to-waypoint, pinch/wheel zoom,
  collision with land, oil burn, fog reveal, spyglass, wonder discovery toast, minimap + full map.
- Tests (`tests/m1_slice.py`, `tests/m1_ink.py`, `tests/quick.py`), real input only:
  - Desktop: clicked Play, held the mouse on the sea (boat sailed 24 m north), then W+A / W+D, then a keyboard bot
    steered to the first wonder: Sunken Bell sketched at game-time 30 s (another wonder was sketched at 6 s).
  - Phone 390x844: CDP touch hold moved the boat 23 m; a tap set a waypoint and the boat went there.
  - 0 console errors/page errors. SwiftShader prints 4 "GL Driver Message ... ReadPixels" performance warnings at
    load; lanternfall and camo-critter print the same 4 in the same harness, so it is the driver, not this game.
- Bugs found by looking at the screenshots and fixed:
  - The minimap showed the whole island's watercolour (spoiler): the mask canvas was opaque black, so
    `destination-in` masked nothing. The mask now uses alpha (transparent = fog) for both the map and the fog shader.
  - Fog looked like flat sand. New cool white/lavender cloud shading with two noise scales.
  - Vertical fog columns hid the sea between the camera and the boat. Each fog layer now samples the mask where the
    view ray meets the sea (85%), so the clear hole lines up on screen while the layers keep a little parallax.
  - The lighthouse beam cone looked like a glass cylinder up close: smaller and fainter.
  - Ink rate slowed (40 cells/s, faster when the queue is long) so a spyglass burst inks for ~3 s, visibly.
- Headless reality check: this container has 2 CPU cores and software WebGL. Frames take 150-900 ms here, so the game
  adapts its pixel ratio down to 0.5 and tests set `__game.timeScale = 2` (game-time acceleration; all input stays
  real). Draw calls in play: 39; triangles about 67k. Real-device frame rate is not measured (see README).

## 2026-12-09T11:15Z: GDD and server registration
- GDD.md (sailing, fog/reveal, map scoring, oil/return tension, wonders, commissions, daily seed, export image,
  progression, ads, save) and IDEATION.md (what was kept/cut from the research pitch; Postcard Planet overlap guard).
- `functions/api/_lib.js`: added `'inkfog-isles'` to `GAMES` (one-line change, same as other games). Verified with
  `npx wrangler pages dev` + local D1 in /tmp: POST /api/score for inkfog-isles -> `{"ok":true,"rank":1}`;
  unknown game -> 400 `invalid`; GET /api/top returns the row. Not deployed.

## 2026-12-09T11:20Z to 12:16Z: Full build, playtests, packaging
- Added: results screen (animated tally, crop-to-charted map, fame/rank bar, new-best badge, nickname prompt with
  `LB.privacyNote()`), `LB.submit` to `daily-<seed>` and `best`, streak, atlas (12 thumbnails), Export map image
  (1200x1560 PNG card; share sheet only on touch devices on the site build), share text, how-to, settings with ink
  colours (rank-locked) and reset-with-confirm, pause, lamp-out flow with one optional rewarded refill (voyages only),
  rewarded fame doubler, interstitial only when leaving results.
- Bugs/UX found in screenshots and fixed: Dock button showed while leaving the harbour (now only after sailing 28 m
  away); lighthouse beam cones looked like blue tubes (removed); minimap too small to read inking (now a zoomed crop
  around the boat; full map on tap); results/export showed a tiny map on a big sheet (now cropped to the charted
  area); results modal cut off the total at 720 px (two columns on wide screens); boat could visibly sit on the sand
  (collision now samples bow + bow shoulders at -0.75 m); landscape phone title clipped (compact layout); touch hint
  said "Space"; cover script errors came from compositing on the live game page (now a fresh page).
- Earlier "Target page closed" failures in the first M1 runs coincided with another team's `pkill -f chrome`
  (~11:03/11:13 UTC, per the coordinator). All results reported here come from later reruns.
- Final evidence (all real input, timeScale 2):
  - `playtest.py desktop`: daily isle, 2 wonders, spyglass, low-oil warning at oil 23.9, bot sailed home and clicked
    Dock at oil 12.6, total 1,890; nickname typed; 2 score POSTs (daily + best); export PNG 1200x1560 downloaded;
    same island after reload and in a fresh context (hash -1641235401, "Junipercairn"); music-off and fame persisted;
    atlas 1 entry; voyage lamp-out (oil lowered with `debugOil(9)` to save time) -> modal -> towed, x0.5. 0 errors.
  - `playtest.py mobile` (CDP touch + taps): same checks pass, except the touch bot got stuck on the coast 9 times and
    the lamp ran out before it reached home on the daily run (towed, 2,511 -> 1,255). 0 errors.
  - `screens.py`: every panel at 1280x720, 390x844, 844x390; 0 errors.
  - `build_portal.py jam crazygames` + `test_portal.py jam,crazygames inkfog-isles`: both pass offline (0 errors;
    the CrazyGames SDK is the only external request). No site URL left in portal game.js.
  - Covers: dist/covers/inkfog-isles-{itch 630x500, land 1920x1080, port 800x1200, sq 800x800}.jpg and thumb.webp
    (480x300), staged with debug helpers on seed 20261209. Listing added to src/static/promo/listings.json.
- Perf (headless SwiftShader on a shared 2-core machine used by 4 teams, so pessimistic): 29-39 draw calls,
  59k-67k triangles in play; JS per frame about 0.2 ms update + 2-12 ms map + 3-14 ms render submit; frames take
  80-450 ms here at pixel ratio 0.5. No real-GPU or phone measurement.

## 2026-12-09T12:30Z to 16:58Z: Review fixes (steering, oil balance) and re-test
Reviewer asked for: no pinning against land with pointer/tap steering (0 stuck events, touch-only bot, several seeds),
and an oil balance where a competent bot charts about 45 to 65% and docks.
- Steering (game.js): look-ahead rays from 1.2 m with hull width, sticky side choice (coast following), velocity
  projected onto the coastline tangent on contact, a stall watchdog (reverse 0.9 s and flip side after 1 s with no
  headway), moving into deeper water always allowed, physics substeps of max 0.1 s. A held finger on land keeps its
  real target and is routed around; a tap on land follows the coast toward it and stops once it stops getting closer;
  a tap on water that makes no progress for 5 s stops with "Course blocked by land".
- Bugs found on the way: v1 left the boat wedged (69 stuck events on seed 90210) because rays started at 2.5 m and
  ignored the hull width, and because a held pointer on land was clamped to water right beside the boat (throttle 0).
- Oil (game.js/island.js): idle/drift burn 0.20 -> 0.12/s, spyglass 6 -> 5, casks 7 x 18 anywhere at sea ->
  5 x 12 placed 2 to 5 cells off the coast. Full tuning table with every run in GDD.md ("Oil and the
  return-to-harbour tension"); raw JSON per run in dist/qc/inkfog-isles/*.json.
- New tests: tests/bot.py (pointer-only competent bot; counts stuck = <2 m moved in 3 s of game time while steering;
  no escape manoeuvres), tests/balance.py (one voyage per seed, fresh profile; `TS` env sets game-time speed),
  tests/tapcourse.py (real taps on land and water). QA screenshots now go to dist/qc/inkfog-isles/ (older ones in
  archive/).
- Final evidence on the release code (session restarted at ~15:00 UTC; everything below was re-run after it):
  - Stuck events: 0 in all 7 balance runs, both full playtests and the 1x runs. Since steering v2, the only stuck
    event recorded in any run was 1 in open water (seed 4242, mouse) that did not reproduce in 3 retries.
  - Tap test (phone, 6 real taps): every tap moved the boat (15 to 46 m); it came to rest afloat in 1.3 to 4.9 m of
    water. 0 errors.
  - Portal: build_portal.py jam crazygames + test_portal.py: both pass, 0 errors.
  - playtest.py desktop: docked (47% coast, 4,731 pts), export PNG 1200x1560, 2 score POSTs, same island after
    reload and in a fresh profile, settings/fame/atlas persisted, lamp-out path, 0 console errors. (First attempt
    timed out loading the fresh-profile page under load; the goto timeout was raised to 120 s and it passed.)
  - playtest.py mobile: all checks pass and 0 errors, but the bot did not dock (ran dry retracing; 41% coast, towed).
  - screens.py: 3 viewports, 0 errors.
  - Balance: NOT within the requested band; see GDD findings. At 3x game time the bot is too laggy (one decision
    every 2 to 2.6 s of game time) and mostly runs dry; at 1x it laps the island and docks with ~36 oil (84%, 90%).
