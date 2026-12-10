# Gift-Wrap the Moon: development log

All times UTC, 9 Dec 2026. Made from scratch by the CozyPlay game team (AI-assisted, Claude, under the developer's
direction). The repo has no git history, so these entries and file times are the record.

## 10:19: Kickoff and research
- Read SPEC.md, RESEARCH-competitive.md, build.py, site.json, tools/portal/*.py, cat-cafe (conventions) and hushlight
  (documented pipeline). Market input: the absurd-scale incremental trend on itch.io "New & popular" (Web).
- Checked the leaderboard backend. `functions/api/_lib.js` whitelists game slugs and ranks higher-is-better only.

## 10:19–10:23: Ideation (IDEATION.md)
- 9 concepts scored, plus a 10th added on request. The top 3 went to the owner: Gift-Wrap the Moon, The Great
  Untangle, Gingerbread Skyline.
- Before the owner's "stop and wait for approval" message arrived, a draft GDD.md, econ.js and tests/sim.mjs had already
  been written. They were reported and kept as drafts.

## 10:31: Owner approved #1 "Gift-Wrap the Moon"
- Decision recorded in IDEATION.md. GDD.md finalised with the economy table, pacing targets, juice list, UI,
  accessibility and the acceptance checklist.

## 10:19–10:20: Economy and first pacing simulation (draft, confirmed after approval)
- econ.js: pure rules. tests/sim.mjs runs the real module with a greedy buyer.
- First tuning had the ending at 14 min (active). Helper rates were scaled to about 0.35×, and two early milestones
  (0.001%, 0.01%) were added so something happens in the first minutes. Result: about 31 / 41 / 56 min for
  active / casual / mostly idle players.

## 10:31–10:38: First playable
- audio.js (WebAudio swish, chimes, bells, fanfare, optional music-box loop), world.js (Moon with craters on a
  canvas texture, ribbon painter that draws great circles in equirectangular space with a 256×128 coverage mask,
  animated 3D ribbon laps, six instanced helper types in orbit, bows, finale bow, Earth, stars, particles),
  game.js (input, shop, milestones, offline card, ad hooks, settings, stats, save), index.html, style.css.
- First headless screenshot: no console errors. Bug: the counter used the class `.big`, which collided with the Play
  button style. Renamed.

## 10:43: Real-input playtest v1 (tests/playtest.py)
- Desktop passed all checks. Seen in the screenshots and fixed:
  - early Moon coverage was barely visible, so the display curve became `0.5 × (f^0.3 + f)`;
  - helpers were far too big;
  - the milestone banner covered the Moon top, so it moved to the bottom on desktop;
  - the finale bow was cut off and the gold rings stuck out (the scale ended at 1.15), so the scale now settles at 1
    and the camera pulls back.
- Warnings: `PCFSoftShadowMap` is deprecated in r187, so we switched to `PCFShadowMap` with `shadow.radius`.
  "GPU stall due to ReadPixels" driver notices were investigated. They show up on some runs, including cat-cafe, and
  not on others, so they are headless SwiftShader noise. They are logged separately.

## 10:50: Phone (390×844) playtest
- All checks passed. Seen and fixed: the counter wrapped to 3 lines (the word "wrapped" is hidden on phones), the
  "key N" labels were useless on touch (hidden), the banner was oversized, and the ad button moved to just above the
  Workshop sheet.

## 10:58: Covers, content, packages
- tests/covers.py renders the real game (`?debug=1` to reach about 40% wrapped, helpers bought with keys 1–9),
  hides the HUD and composes the CozyPlay title style. Output: dist/covers/wrap-the-moon-{itch 630×500, land 1920×1080,
  port 800×1200, sq 800×800}.jpg and thumb.webp (480×300).
- content.json, README.md, LICENSES.md written.
- `build_portal.py crazygames jam --games wrap-the-moon`, then `test_portal.py jam,crazygames wrap-the-moon`: both
  passed with no errors. Jam has no external requests. CrazyGames only requests its own SDK.

## 11:10: Listing
- Added `wrap-the-moon` to src/static/promo/listings.json after re-reading the file. The other 7 entries are unchanged.

## 11:03 / 11:13: Interrupted runs
- Two playtest runs died with `TargetClosedError` and slowed down. The cause was another team running
  `pkill -f chrome` on the shared machine at about 11:03 and 11:13. All results below come from runs started at
  11:53 or later.
- The playtest now uses the game's own play clock for the "first upgrade < 30 s" and "hold Space" checks. Under
  software WebGL on a loaded 2-CPU machine, frames are slow, so wall-clock time runs 3–4× ahead of game time.

## 11:20: Small fixes after reviewing the screenshots
- On phones the milestone banner hides its flavour line. The sparkle pill shows whole numbers.
- Comet tails were flipped to point backwards. Milestone bows were made smaller.
- tests/extras.py added: shooting-star catch, the rewarded 2× boost button, and the offline card, all with real clicks.

## QA results, first pass (11:53–12:23, superseded by the second pass below)
| What | Result |
|---|---|
| `tests/playtest.py desk` (1280×720, mouse + keyboard) | 13/13 checks pass, 0 console errors or warnings |
| `tests/playtest.py mob` (390×844, touch taps and CDP touch swipes) | 12/12 checks pass, 0 console errors or warnings |
| First upgrade with real input (Elf Helper) | desk 11.3 s of play time (32.5 s wall clock), phone 13.6 s (59.0 s wall clock) |
| First milestone (Tranquility Base) by playing | desk 141.9 s of play time, phone 131.0 s; bot taps plus greedy cheapest buys; about 383 km², 10 elves + Wider Ribbon |
| Save → reload → Continue | g / tu / ms identical, W within offline rounding |
| Ending | reached only with the documented `?debug=1` → `debugEarn()`; the end card says "Debug tools were used" |
| Next Moon | Moon #2 starts at 0 km² with a ×1.5 tap |
| Debug API without the flag | absent |
| `tests/extras.py` (desktop) | 2× boost pill appears after clicking the ▶ button (ad stub = reward granted); a shooting star was clicked (+213 km²); the offline card after a simulated 30-minute gap paid +2,331 km² on Collect; 0 errors |
| Portal | `build_portal.py crazygames jam --games wrap-the-moon`: 457 KB / 459 KB zip. `test_portal.py jam,crazygames wrap-the-moon`: both OK, no errors. Jam has no external requests; CrazyGames only requests its SDK |
| Driver notices | 8 "GPU stall due to ReadPixels" per viewport run (SwiftShader). They also appear with cat-cafe, are not game errors, and are listed separately |

(First-pass screenshots were in /tmp and are not kept. The current evidence is in dist/qc/wrap-the-moon/.)

### First-pass pacing simulation (superseded)
```
== active (5 taps/s, catches 80% of stars)
first upgrade: 8.0 s   ending: 31:35   purchases: 132   final rate: 88,526 km²/s
milestones: 0.001% 0:39 | 0.01% 2:27 | 0.1% 6:21 | 1% 12:46 | 5% 19:10 | 10% 21:50 | 25% 25:30 | 50% 28:47 | 75% 30:39 | 90% 31:11 | 100% 31:35
owned helpers 34/32/22/19/9/4, helper ×2 ups 2/2/1/1/0/0, ribbon 3, fingers 3
first buys: 8.0s Wider Ribbon, 9.6s Elf Helper, 11.4s Elf Helper, 13.2s Elf Helper, 15.4s Elf Helper, 67.6s Double-Sided Tape, 70.1s Reindeer Team, 77.2s Reindeer Team, 78.2s Elf Helper, 86.0s Reindeer Team, 87.2s Elf Helper, 95.6s Reindeer Team

== casual (2 taps/s, catches 50% of stars)
first upgrade: 20.0 s   ending: 41:07   purchases: 132   final rate: 88,526 km²/s
milestones: 0.001% 1:18 | 0.01% 4:50 | 0.1% 9:39 | 1% 18:29 | 5% 25:30 | 10% 28:44 | 25% 33:08 | 50% 37:59 | 75% 39:47 | 90% 40:36 | 100% 41:07
owned helpers 34/32/22/19/9/4, helper ×2 ups 2/2/1/1/0/0, ribbon 3, fingers 3

== mostly idle (0.5 taps/s, catches 20% of stars)
first upgrade: 30.0 s   ending: 55:30   purchases: 131   final rate: 88,526 km²/s
milestones: 0.001% 4:04 | 0.01% 8:29 | 0.1% 15:23 | 1% 25:21 | 5% 34:34 | 10% 39:09 | 25% 45:30 | 50% 50:42 | 75% 54:01 | 90% 54:44 | 100% 55:30
owned helpers 34/32/22/19/9/4, helper ×2 ups 2/2/1/1/0/0, ribbon 2, fingers 3

== casual, 2nd Moon (prestige ×1.5)
first upgrade: 13.5 s   ending: 28:05   purchases: 132   final rate: 132,789 km²/s
milestones: 0.001% 0:58 | 0.01% 3:00 | 0.1% 6:43 | 1% 12:11 | 5% 17:36 | 10% 19:22 | 25% 22:58 | 50% 25:28 | 75% 26:50 | 90% 27:38 | 100% 28:05
owned helpers 34/32/22/19/9/4, helper ×2 ups 2/2/1/1/0/0, ribbon 3, fingers 3

== casual + one 2× ad every 10 min
first upgrade: 20.0 s   ending: 33:09   purchases: 132   final rate: 88,526 km²/s
milestones: 0.001% 1:18 | 0.01% 4:50 | 0.1% 9:39 | 1% 16:26 | 5% 22:05 | 10% 24:22 | 25% 28:44 | 50% 31:10 | 75% 32:28 | 90% 32:44 | 100% 33:09
owned helpers 34/32/22/19/9/4, helper ×2 ups 2/2/1/1/0/0, ribbon 3, fingers 3

== casual, naive buyer (always buys the cheapest thing)
first upgrade: 7.5 s   ending: 68:58   purchases: 241   final rate: 41,624 km²/s
milestones: 0.001% 1:33 | 0.01% 5:43 | 0.1% 13:14 | 1% 25:26 | 5% 37:13 | 10% 44:03 | 25% 53:49 | 50% 60:07 | 75% 65:27 | 90% 67:31 | 100% 68:58
owned helpers 80/64/45/27/9/0, helper ×2 ups 3/3/2/1/0/0, ribbon 4, fingers 3
```
Times are mm:ss of play time.

Notes:
- The "active" profile assumes 5 taps/s for 30 minutes, which is an upper bound.
- The naive buyer, who always buys the cheapest thing, takes 69 minutes. That is over the 60-minute target.

## 12:25: Second pass after the review (polish requests)
1. **Nothing new for 6–7 minutes between 1% and 5%.** Added 9 waypoint milestones (×1.03 each): Crater Aristarchus 0.025%,
   Surveyor Crater 0.05%, Crater Plato 0.3%, Sea of Moisture 0.6%, Sea of Nectar 2%, Sea of Clouds 3.5%,
   Apennine Mountains 7.5%, Sea of Rains 16%, Crater Clavius 36%. Every milestone (now 20) also unlocks a new ribbon colour
   (`EXTRA` in world.js). The newest colour is favoured for the next laps, and the banner says "new ribbon colour".
   The sim now reports the longest stretch with nothing new, counting milestones and first appearances of Workshop rows.
2. **The naive buyer took 69 minutes.** Helper ×2 upgrades are cheaper (base × 5 / 30 / 200, was 10 / 80 / 900), so
   they become the cheapest row sooner. All helper rates were cut by 10% to keep the fast tapper near 30 minutes.
3. **Bows read as chain links.** New bow mesh: a rosette of four flat ribbon loops tilted up, a knot and two tails.
   It reads as a gift bow from the side and from above (dist/qc/wrap-the-moon/bows-normal.png). The finale bow
   uses the same mesh.
4. **Busy itch cover.** For the 630×500 render, covers.py shows only the small helpers (no spools or comets), so
   nothing large crosses the Moon or the title.
5. **Share link.** It stays `https://cozyplay-games.pages.dev/wrap-the-moon/`. That page is created by build.py once
   the slug is in site.json, which is planned for release. README now says this.
- Fixed: milestone percentages showed float noise ("3.5000000000000004%"). Now formatted with `msPct()`.
- QA output now goes to dist/qc/wrap-the-moon/ in the repo.

## QA results, second pass (current; full run 12:29–12:47, all files in dist/qc/wrap-the-moon/)
| What | Result |
|---|---|
| `playtest.py desk` (1280×720, real mouse + keyboard) | 13/13 pass, 0 console errors or warnings (playtest-desk.log/.json, desk-*.png) |
| `playtest.py mob` (390×844, real touch) | 12/12 pass, 0 console errors or warnings (playtest-mob.log/.json, mob-*.png) |
| First upgrade with real input | desk 11.6 s of play time (28.4 s wall clock), phone 13.8 s (22.3 s) |
| First milestone by playing | desk 132.2 s of play time, phone 133.4 s |
| `extras.py` | boost pill shown after the ▶ click; star caught (+193 km²); offline card after a simulated 30 min paid +2,093 km²; 0 errors (extras.log/.json, extra-*.png) |
| Portal | build_portal 458 / 460 KB zip; `test_portal.py jam,crazygames wrap-the-moon`: both OK, no errors (test_portal.log, shot-*.png) |
| Covers | dist/covers/wrap-the-moon-{itch,land,port,sq}.jpg and thumb.webp re-rendered (covers.log) |
| Driver notices | 8 SwiftShader "GPU stall due to ReadPixels" per viewport run, counted separately (see the first pass) |

### Pacing simulation, second pass (`node tests/sim.mjs`; sim-output.txt and sim-events.txt in dist/qc)
```
== active (5 taps/s, catches 80% of stars)
first upgrade: 8.0 s   ending: 29:44   purchases: 131   final rate: 104,499 km²/s
milestones: 0.001% 0:40 | 0.01% 2:31 | 0.025% 3:52 | 0.05% 5:14 | 0.1% 6:22 | 0.3% 9:27 | 0.6% 11:46 | 1% 12:59 | 2% 15:42 | 3.5% 17:40 | 5% 19:02 | 7.5% 20:17 | 10% 21:18 | 16% 22:58 | 25% 24:32 | 36% 26:03 | 50% 27:22 | 75% 28:52 | 90% 29:41 | 100% 29:44
longest stretch with nothing new (after the first minute): 2:43 starting at 12:59; new things: 38
owned helpers 34/31/22/19/9/4, helper ×2 ups 2/2/1/1/0/0, ribbon 3, fingers 3
first buys: 8.0s Wider Ribbon, 9.6s Elf Helper, 11.4s Elf Helper, 13.3s Elf Helper, 15.4s Elf Helper, 68.0s Double-Sided Tape, 70.2s Reindeer Team, 77.6s Reindeer Team, 78.6s Elf Helper, 86.6s Reindeer Team, 87.8s Elf Helper, 96.4s Reindeer Team

== casual (2 taps/s, catches 50% of stars)
first upgrade: 20.0 s   ending: 39:27   purchases: 132   final rate: 104,523 km²/s
milestones: 0.001% 1:19 | 0.01% 5:04 | 0.025% 6:58 | 0.05% 8:34 | 0.1% 10:16 | 0.3% 14:55 | 0.6% 17:21 | 1% 18:41 | 2% 21:42 | 3.5% 24:29 | 5% 25:57 | 7.5% 27:39 | 10% 28:44 | 16% 30:30 | 25% 32:28 | 36% 34:18 | 50% 36:23 | 75% 38:17 | 90% 39:18 | 100% 39:27
longest stretch with nothing new (after the first minute): 2:27 starting at 12:28; new things: 37
owned helpers 34/32/22/19/9/4, helper ×2 ups 2/2/1/1/0/0, ribbon 3, fingers 3

== mostly idle (0.5 taps/s, catches 20% of stars)
first upgrade: 30.0 s   ending: 53:44   purchases: 131   final rate: 104,523 km²/s
milestones: 0.001% 4:15 | 0.01% 8:53 | 0.025% 11:46 | 0.05% 13:59 | 0.1% 16:23 | 0.3% 21:20 | 0.6% 24:29 | 1% 25:53 | 2% 29:10 | 3.5% 32:53 | 5% 35:14 | 7.5% 37:43 | 10% 39:19 | 16% 42:02 | 25% 45:12 | 36% 47:18 | 50% 49:10 | 75% 51:57 | 90% 53:05 | 100% 53:44
longest stretch with nothing new (after the first minute): 3:16 starting at 25:53; new things: 37
owned helpers 34/32/22/19/9/4, helper ×2 ups 2/2/1/1/0/0, ribbon 2, fingers 3

== casual, 2nd Moon (prestige ×1.5)
first upgrade: 13.5 s   ending: 26:42   purchases: 132   final rate: 156,785 km²/s
milestones: 0.001% 0:59 | 0.01% 3:10 | 0.025% 4:46 | 0.05% 6:08 | 0.1% 7:06 | 0.3% 9:37 | 0.6% 11:20 | 1% 12:51 | 2% 15:23 | 3.5% 17:05 | 5% 17:57 | 7.5% 18:56 | 10% 19:20 | 16% 21:00 | 25% 22:44 | 36% 24:06 | 50% 25:00 | 75% 26:07 | 90% 26:42 | 100% 26:42
longest stretch with nothing new (after the first minute): 1:45 starting at 13:38; new things: 38
owned helpers 34/32/22/19/9/4, helper ×2 ups 2/2/1/1/0/0, ribbon 3, fingers 3

== casual + one 2× ad every 10 min
first upgrade: 20.0 s   ending: 32:19   purchases: 132   final rate: 209,047 km²/s
milestones: 0.001% 1:19 | 0.01% 5:04 | 0.025% 6:58 | 0.05% 8:34 | 0.1% 10:08 | 0.3% 12:27 | 0.6% 15:06 | 1% 16:47 | 2% 19:20 | 3.5% 21:07 | 5% 22:12 | 7.5% 22:53 | 10% 24:24 | 16% 25:44 | 25% 28:08 | 36% 29:44 | 50% 30:40 | 75% 31:31 | 90% 32:02 | 100% 32:19
longest stretch with nothing new (after the first minute): 2:38 starting at 12:27; new things: 38
owned helpers 34/32/22/19/9/4, helper ×2 ups 2/2/1/1/0/0, ribbon 3, fingers 3

== casual, naive buyer (always buys the cheapest thing)
first upgrade: 7.5 s   ending: 54:29   purchases: 242   final rate: 66,730 km²/s
milestones: 0.001% 1:37 | 0.01% 5:37 | 0.025% 7:42 | 0.05% 9:24 | 0.1% 11:41 | 0.3% 16:49 | 0.6% 19:20 | 1% 22:21 | 2% 25:47 | 3.5% 29:43 | 5% 31:54 | 7.5% 34:12 | 10% 37:01 | 16% 39:43 | 25% 43:11 | 36% 45:58 | 50% 48:48 | 75% 52:54 | 90% 54:00 | 100% 54:29
longest stretch with nothing new (after the first minute): 3:55 starting at 25:47; new things: 39
owned helpers 80/64/45/27/9/0, helper ×2 ups 3/3/2/2/0/0, ribbon 4, fingers 3
```

## 18:30–19:02 UTC: Acceptance fixes (docs/compliance/ACCEPTANCE_NEW_GAMES.md)
- **W1 (High):** the title "How to play" and "Settings" panels opened under the title screen. Both were `.screen` with
  z-index 10, and the title comes later in the DOM. Fix: `#panel{z-index:12}`. `start()` also closes any open panel,
  so a panel can never carry over into play.
- **W2 (Medium):** after a title panel had been opened, the in-game Pause panel lost Resume / How to play / Back to
  title. Cause: `setHTML()` read `stateBefore` before `openPanel()` updated it. Fix: `openSettings()` works out
  "in game" from the current state first and passes it to `setHTML(inGame)`.
- **A1:** the Settings panel now shows "Made with AI assistance (Claude) · 3D by three.js (MIT)" (LICENSES.md is not
  shipped).
- **N5:** shooting stars now stay left of the desktop Workshop column.
- New regression steps in tests/playtest.py, with real input at both sizes:
  - open title How to play and Settings, and check that ✕ is the topmost element at its centre (`elementFromPoint`);
  - check the AI credit;
  - close each panel with ✕;
  - Play, and check that no panel is left open;
  - in-game Pause, and check that Resume, How to play and Back to title are visible.
- Re-run (18:47–19:02, evidence in dist/qc/wrap-the-moon/):
  - playtest desk: 20/20 pass, 0 console errors or warnings;
  - playtest mob: 19/19 pass, 0 console errors or warnings;
  - extras: pass;
  - build_portal and `test_portal.py jam,crazygames wrap-the-moon`: both OK, no errors.
