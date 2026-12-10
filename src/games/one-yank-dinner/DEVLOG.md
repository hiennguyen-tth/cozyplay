# One Yank Dinner: development log

All times are UTC on 2026-12-09. Built by the CozyPlay game team (AI-assisted, Claude, under the developer's direction).

## 10:18Z: Kickoff and research
- Read SPEC.md, RESEARCH-competitive.md, build.py, site.json, tools/portal/*, wash-3d (conventions) and hushlight (pipeline docs).
- Brief: a juicy physics one-more-try skill toy. No incremental/clicker (another team is building one). Itch.io web
  market snapshot for 9 Dec 2026 provided by the owner.

## 10:24Z: Ideation, first pass, and a freshness check
- IDEATION.md: 10 concepts scored. My first pick was "Cocoa Brink" (slide mugs to the counter edge). I drafted a GDD and the disc physics for it.
- The owner asked for concept approval before building. A web search showed the mug-slide verb already exists
  (WarioWare "Mug Shot", GamePix "Beer Slide", table shuffleboard), so I added fresher concepts. #11 Tablecloth Yank
  came out on top, and I returned the top 3 for approval.

## 10:31Z: Concept approved: Tablecloth Yank → One Yank Dinner
- The owner approved #11. Folder renamed to `src/games/one-yank-dinner/`, and the Cocoa Brink drafts (GDD, physics.js) were deleted.
- GDD.md written: core loop, controls, physics model, item table, scoring, difficulty curve, modes, ads, juice, acceptance checklist.

## 10:39Z: Physics + headless tests
- physics.js: cloth friction drag with sticking, wood friction, disc-disc impulses, inverted-pendulum tipping, falls,
  seeded tables, run rules. tests/sim.mjs: solvability, stability, determinism, bot runs.
- **Bug found by the sim:** toppled items kept their tilt values, so `atRest()` never became true and 2,353 of 6,000 random
  yanks timed out. Fixed by zeroing the tilt when an item topples. After the fix there were 0 timeouts.
- **Design problem found by the sim:** at a 6 m/s cap every table was trivially Clean (items moved under 2 cm), so the
  pull direction did not matter. A tuning sweep (speed cap × cloth μ) settled on **4.5 m/s** and **μ = 0.16 + 0.02·t**.
- **Design change:** "lose a heart for any breakage" ended every run around table 8, because the tables after t ≈ 8 are
  rarely clearable. It was replaced by **5 spare dishes** (each broken item costs one, and a Clean table gives one back).
  The GDD was updated to match.

## 10:44Z: First playable build
- world.js (cabin, table, draped cloth grid, 10 dinnerware models, instanced shards and confetti), audio.js, game.js
  (swipe → cloth follows the finger, release velocity from pointer timestamps, keyboard wind-up meter, result
  banners, game over, daily, leaderboard, share, settings, rewarded continue).
- First headless renders at 1280×720 and 390×844 had 0 console errors. Fixes after looking at them: the camera was too
  top-down (lowered it so the cabin shows), the title badges covered the table (grouped them with the logo), and the
  near chair blocked the view in portrait (it is hidden in portrait).

## 10:49Z: Real-input playtest harness
- tests/playtest.py drives the game with real mouse drags, CDP touch swipes, keyboard and button clicks. It only reads `__game`.
- Harness fix: Playwright treats the pulsing Play button as "not stable", so clicks use `force=True`. That is still a
  real click at the element's position.
- Headless software WebGL renders at only a few frames per second, so the playtest sets the documented `__game.fast(4)`
  game-time multiplier. Swipe speed is still measured from the pointer events' own timestamps.

## 11:10Z: Input fix found by the real-input test
- The first real-input flick registered at 0.175 m/s. In the ~3 fps headless renderer, Playwright's `mouse.move` stamps events
  hundreds of ms apart. The harness now sends real input through CDP `Input.dispatchMouseEvent`/`dispatchTouchEvent` with
  12 ms timestamps. A check confirmed the page sees exactly those `event.timeStamp`s.
- **Real bug exposed by that:** max-speed flicks still broke 3/3 dishes on table 1, because during the drag the cloth followed the
  finger using *frame* time. On slow devices a flick turned into a slow drag. Fixed: during a drag, physics now advances by the
  pointer events' own timestamps, so it no longer depends on frame rate. Table 1 flicks are now Clean on both viewports.
- **Real bug found while reasoning about release:** a finger that stops and then lifts still yanked at the old speed. If the finger
  rests for more than 60 ms before lifting, it now counts as a stop.
- The "GPU stall due to ReadPixels" console warnings come from SwiftShader in this harness. wash-3d produces the same warnings, so the
  playtest counts them separately (4 per session) and does not count them as game errors.

## 11:14–11:43Z: Full playtests (desktop 1280×720 mouse+keyboard, mobile 390×844 touch)
- Both passed. Each covered the title, how to play, settings, the leaderboard panel, several flick yanks, deliberate slow drags (the
  dinner rides the cloth off the table), game over, the nickname prompt with the privacy note, the rewarded continue (offered once), retry,
  pause/resume, keyboard yank (desktop), quit to menu, Daily Feast (5 tables), best kept after reload, the same daily table after
  reload, and reset with confirm. 0 console errors/warnings besides the SwiftShader notices.
- Fixes from looking at the screenshots: the "Play again" text was red on green (a CSS class clash), the fallen cloth showed sawtooth
  artefacts (it now fades sooner and has a smooth ripple), and "1 tables" now reads "1 table".

## 11:50–12:05Z: Covers, packages, listing
- tests/covers.py renders a real mid-yank freeze-frame (`__game.fast(0)`) from the jam package at each cover size.
- **Bug found by the covers:** the cloth ripple dipped below the tabletop during fast yanks, so the wood showed through as "tears".
  Fixed. While fixing it I briefly broke world.js (a `//` comment swallowed a `}`). The first cover retry caught it as a page error,
  and all modules are now syntax-checked as ES modules (`node --input-type=module --check`).
- Portal packages built (jam 449 KB zip, crazygames 447 KB zip), and `test_portal.py jam,crazygames` passed on the final build.
- Covers in dist/covers/, thumb.webp, and a listings.json entry (re-read and merged; no other keys touched).
- Not done on purpose: not added to site.json, not deployed. The `/api` allowlist (`GAMES` in functions/api/_lib.js) does
  not include this slug yet. That is documented in the README rather than changed.
