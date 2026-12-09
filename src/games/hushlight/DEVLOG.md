# Hushlight: development log

All times UTC. Game made from scratch during OpenGame Game Jam #1 (8 Dec 2026) by the CozyPlay
game team (AI-assisted, Claude, under the developer's direction). Git history in this folder mirrors these entries.

## 2026-12-08T10:37:22Z: Kickoff and research
- Read the official OpenGame rules (opengame.io/rules): game must be new, desktop browser with mouse and keyboard, static files,
  index.html at the zip root, relative paths only, no ads/ad SDKs/payments/login, first frame must draw offline,
  complete games only, development history may be requested.
- Studied the repo conventions (SPEC.md, camo-critter, tools/portal/build_portal.py jam target which swaps in
  ads-none.js and vendors three.js 0.187).
- Constraint: must be clearly distinct from our "Lanternfall Daily" (top-down turn-based dungeon crawler).

## 2026-12-08T10:37:22Z: Ideation and GDD
- IDEATION.md: 10 concepts scored. Picked **Hushlight** (first-person moonbeam-routing puzzle-horror with a noisy
  wind-up torch and shadow creatures that move only in the dark).
- GDD.md: loop, controls, mechanics, 3 areas + finale, Hush AI, resources, fail/win, 3 endings, audio/visual
  direction, acceptance criteria.

## 2026-12-08T10:51:37Z: First playable build
- logic.js: pure rules (ASCII level parsing, grid moonbeam tracer with mirrors and prisms, latching sigils, doors,
  circle-vs-grid collision, line of sight, BFS). levels.js: Greenhouse (tutorial), Library, Star Dome, Finale.
- tests/validate_levels.mjs brute-forces every mirror/loose-mirror configuration: nothing starts solved, every
  sigil is reachable by some configuration, every item and prop is reachable, exits are locked until solved.
  It caught a real bug (dome sigils were in the wrong door group, so the dome door started open). Fixed.
- world.js (procedural meshes and canvas textures, merged walls), hush.js (monster AI state machine), audio.js
  (WebAudio ambience, lullaby music box, SFX), game.js (first-person controller, torch, interactions,
  save/continue, endings, menus). First headless render: title screen, no console errors.

## 2026-12-08T11:22:53Z: QA bot and the bugs it found
- tests/harness.py, bot.py, playthrough.py: a Playwright bot that plays with real keyboard input (arrow-key
  turning, WASD, E/Q/F/G/R/Space) and UI clicks, steering by reading window.__game.info().
- Bugs found and fixed so far:
  - How-to-play / settings cards overflowed short viewports (button off-screen): cards now scroll and compact.
  - The tutorial Hush kept re-forming after being banished. It now appears once, as intended.
  - Floor-item pickup range (2.2 m) was too tight: standing next to a jar but off-centre showed no prompt. Now 2.6 m.
  - PCFSoftShadowMap is deprecated in three r187 (console warning). Switched to PCFShadowMap.
  - Chrome pointer-lock sends occasional huge movementX spikes, which are now ignored.
- Performance: static props are merged per material after level build (greenhouse 27 to 23 draws, dome 159 to about 100),
  Hush eyes/ears merged, beam halo layer dropped, candle lights 3 to 2.
- Visual pass: round dust motes, less blown-out mirrors, brighter dome stone, constellation ceiling, no stray
  "rib" poles in the finale, smaller first-person torch.
- Build: tools/portal/build_portal.py now skips a game's .git/ and tests/ folders, only bundles _shared/ when a
  game imports it, and has a JAM_ONLY list (hushlight) so the game is never built for CrazyGames.

## 2026-12-08T13:01:07Z: Polish and the bugs the bot kept finding
- Design: the Great Hush's den sat right below the dome door, which made the last walk a gauntlet. Once all three dome
  sigils wake, it now pours itself into the dome (it waits by the telescope in the finale).
- Bug: the back door (Long Night ending) never showed a prompt. The interaction line-of-sight test ran into the
  door's own wall cell. It now checks sight to the near edge of the target cell.
- Bug: standing pressed against the prism filled the screen with glare and let the player centre sit inside the
  prop's cell. Wider prism collision, smaller glow.
- Bug (major): yaw grew without bound, and the angle helper used JS `%` (which keeps the sign). After about 1.5 turns
  in one direction every interaction prompt, and the torch-vs-Hush check, silently failed. Now there is a robust
  atan2 wrap and yaw is wrapped every frame. Added a "spin two full turns" regression step to the playthrough.
- Bug: Hush.update re-applied scale and eye blink every frame and overrode the ending cinematics (the Morning Moon
  dissolve never happened, and the Lullaby shadow-cat stayed giant). Added sizeMul/sleepy overrides.
- Endings: a dawn sky fades in for Morning Moon; the Lullaby shadow-cat pads to your feet with closed happy eyes,
  and glowing fireflies rise; Long Night goes dark and the moon disappears. The ending card sits at the side so the scene shows.
  The calm Great Hush in the finale is solid and no longer stands in the telescope's access cell.
- Visual: mirrors redesigned as oval brass vanity mirrors (they read as TV screens before). The torch spotlight origin
  moved in front of the lens (the model was over-lit by its own light). Smaller carried-mirror view model.
- Mouse look: headless Chromium's pointer-lock emulation reports absolute positions as movementX (+x/-x pairs),
  which the spike filter drops. tests/mouselook.py verifies look through the drag fallback in a sandboxed
  iframe without pointer lock. A 100 px drag gives +0.220 rad yaw, exactly as expected.
- Covers: dist/covers/hushlight-{land,port,sq}.jpg (tests/covers.py) in the CozyPlay cover style.

## 2026-12-08T13:39:19Z: Release candidate, QA results
- Definitive real-input playthrough on the built jam package (dist/jam/hushlight, 960x540, software WebGL) **PASSED** in 1502 s.
  It covered title, settings, how-to, new game, mouse look, a two-turn spin regression, the tutorial (wind, mirror, tutorial Hush, jar, page),
  pause/resume, reload + Continue, the library (2 sigils, carried mirror), the dome (glow jar placed, prism, 3 sigils, caught once and
  woke with the carried mirror kept), the finale, all 3 endings (Morning Moon, Lullaby, Long Night), the endings list and credits.
  It logged 0 console errors and 0 warnings.
- tests/validate_levels.mjs: ALL LEVELS OK. tests/mouselook.py: PASS (100 px drag = +0.220 rad). tools/portal/test_portal.py jam
  hushlight: no errors, no external requests, title -> playing.
- Screenshots at 1280x720 and 1920x1080 (title, greenhouse, pause, settings, library, dome, finale, Lullaby ending,
  credits) with no console errors. Contact sheets are in dist/qc/hushlight/.
- Covers: dist/covers/hushlight-land.jpg (1920x1080), -port.jpg (800x1200), -sq.jpg (800x800).
- Jam zip: dist/jam-hushlight.zip (index.html at root, vendored three.js, relative paths, no ads, no external URLs).
