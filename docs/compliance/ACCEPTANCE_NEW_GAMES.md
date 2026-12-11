# Acceptance review: 4 new CozyPlay games

- Reviewer: independent acceptance agent. I did not build these games and I did not use the builders' reports as evidence. Every result below comes from my own run, my own scripts or my own reading of the code.
- Date: 2026-12-10 (UTC+7 machine clock; the games' UTC daily seed was 20261209).
- Games: `wrap-the-moon`, `one-yank-dinner`, `snail-knight`, `inkfog-isles`. The source is the baseline commit `82bf7c7`. Uncommitted edits by other agents touch only Inkfog's `DEVLOG.md`, `GDD.md` and `tests/` (no game code). I did not edit any game source and made no commits.
- Evidence: `dist/qc/acceptance-new/` (screenshots, JSON logs per session, console logs, scripts in `scripts/`). Paths below are relative to that folder.
- Method: headless Chromium (Playwright, SwiftShader WebGL). 1280x720 used mouse and keyboard; 390x844 (DPR 2, `is_mobile`, `has_touch`) used CDP touch events. `window.__game.info()` was only **read**, to log state and to time taps the way a player watching the screen would. Exceptions are named where they happen:
  - Wrap the Moon used `?debug=1` (`debugEarn`) in a separate session to reach 2%, 30% and 80% and the ending.
  - Snail Knight used `debugDist` (always exposed) in a separate session for late biomes.
  - Inkfog used `debugOil(6)` in a separate session for the lamp-out path.
  - Offline progress was tested by moving the save timestamp back with a localStorage edit before load (Wrap the Moon: 30 min; Snail Knight: 2 h).
- One Yank Dinner flicks were sent as CDP input events with explicit timestamps (`h.flick_cdp`). With Playwright's normal mouse/touch API, a flick was registered as "finger stopped" (speed 0) at 1.5 to 4 fps. That is a property of the test machine, not of the game: the timestamped flick is still a real pointer gesture, about 70 ms long.
- **Performance caveat (pessimistic):** a shared 2-core machine with other agents' browsers and node jobs running. Load average was 4 to 4.5. The games ran at **1.5 to 9 fps**, and game time ran at 0.25x to 0.7x of wall time. All frame-rate observations are meaningless for real devices. Game-time figures are reported where they matter.

## 1. Verdict

| Game | Verdict | Blocking items |
|---|---|---|
| Gift-Wrap the Moon | **NOT ACCEPTED until W1 is fixed.** Everything else passes. | W1: the title screen's How to play and Settings panels open *underneath* the title overlay, on desktop and phone. Their ✕ cannot be clicked, and the panel stays open over the HUD after Play. |
| One Yank Dinner | **ACCEPTED, with minor notes** | none |
| Snail Knight: The Long Way | **ACCEPTED, with notes** (owner decisions on size and inn interstitial) | none |
| Inkfog Isles | **ACCEPTED technically; balance PARTIAL (owner decision)** | none. Oil balance is confirmed all-or-nothing in my own runs. |

## 2. FAILs and PARTIALs, most severe first

| # | Sev. | Game | Item | Result | Evidence |
|---|---|---|---|---|---|
| W1 | **High** | Wrap the Moon | Title → "How to play" / "Settings" | **FAIL** | `#panel` and `#title` are both `.screen` with `z-index:10`, and `#title` comes later in the DOM, so the title paints over the panel. On desktop and phone the panel is visible but greyed under the logo and buttons. Its ✕ is covered: `elementFromPoint` at ✕ = `title`, and Playwright reports "`<div id="title">` intercepts pointer events". Pressing Play starts the game with the How-to panel still open over the HUD, and taps on the Moon do nothing until ✕ is pressed in game. Reset progress is therefore unreachable from the title. Screenshots: `wrap-the-moon/desk-main-03-howto.png`, `desk-main-04-play-start.png`, `mob-main-03-howto.png`, `mob-howrepro-after-x.png`, `mob-main-04-play-start.png`. Log: `wtm_mob.log` ("title How-to panel closes with its X: FAIL"). The builders' playtest never opened these title buttons, which is why they missed it. |
| W2 | Medium | Wrap the Moon | In-game Pause panel loses **Resume / How to play / Back to title** after any title panel was opened | **FAIL** | `setHTML()` runs before `openPanel()` updates `stateBefore`. Opening How-to or Settings on the title sets `stateBefore='title'`, so the next in-game pause shows only the sliders and "Reset progress". Without a title panel, Resume, How to play and Back to title are present (`desk-pause-repro-23-pause-fresh.png`). After title Settings, only Reset progress is shown (`desk-pause-repro-24-pause-after-title-settings.png`, `desk-main-12-settings.png`). The player can still close the panel with ✕ or Esc. |
| I1 | Medium (owner decision) | Inkfog | Oil balance | **PARTIAL, confirmed near all-or-nothing** | My own bot is not the builders' bot. It follows the coast with land on its left, probes terrain only inside the lamp radius, decides when to go home from its own measured oil per metre, and uses the spyglass every 25 s. Uncharted voyage, mouse hold: **95% coast, docked with 12 oil**, 5/6 wonders, 9 spyglass uses (`inkfog_desk.log`). Daily isle, base boat, touch: **96% coast, docked with 8 oil**, all 3 commissions (`inkfog_mob.log`). A competent player laps the whole island on one tank, so the "45 to 65% for a competent player" band is not met. This matches the GDD's own finding. Real players were not tested. |
| S1 | Low (owner decision) | Snail Knight | Source size 153,195 bytes vs SPEC "≤ 90 KB" | **PARTIAL** (documented exception) | `cat *.js *.css index.html \| wc -c` = 153,195. DEVLOG line 78 admits it ("exception allowed"). No owner approval is recorded. |
| I2 | Low | Inkfog | Source size 107,433 bytes vs SPEC "≤ 90 KB" | **FAIL** (not documented) | Same measurement. Wrap the Moon is 86,713 and One Yank Dinner is 82,828 (both pass). |
| S2 | Low | Snail Knight | Fork signpost not in frame | **CONFIRMED** | At the fork card the 3D signpost is not visible. The camera shows the snail and the road only (`snail-knight/desk-main-c-fork.png`, `mob` sheet `sheet-mob.jpg`). The card itself is clear. |
| O1 | Low | One Yank Dinner | Dishes small on portrait phones | **CONFIRMED (cosmetic)** | At 390x844 the table spans about 240 CSS px. Mugs are about 30 CSS px wide and candles about 10 CSS px. All are legible, but the bottom third of the screen is rug (`one-yank-dinner/mob-main-07-first-table.png`, `mob-main-10-after-play.png`). |
| W3 | Low | Wrap the Moon | Full-length play | **UNVERIFIED** (partly done) | See section 3.1. The real-input run reached 3.55% and 10/20 milestones in 21:00 of game time before my wall-clock cap. Its pace is between the sim's active and casual curves. The finale was reached only with `?debug=1`. |
| A1 | Low | all 4 | AI disclosure in what players see | **PARTIAL** | All four `LICENSES.md` disclose Claude assistance. The `.md` files are stripped from packages, and `listings.json` has no AI mention (`grep -il "claude\|AI assist" dist/jam/<slug>` and listings: none). This is the same open point as item 14 of `ACCEPTANCE_REVIEW.md`. |
| J1 | Low (owner decision) | OYD, Snail, Inkfog | "Jam builds: no external requests" | **PARTIAL** | At load: 0 external requests in all 4 jam packages. Opening the leaderboard panel requests `https://cozyplay-games.pages.dev/api/top` (`jam_network.json`). Setting a nickname POSTs scores. This follows the existing jam games' pattern, and the privacy note discloses it. Wrap the Moon jam makes no requests. |
| D1 | Low | One Yank Dinner | README says `one-yank-dinner` is **not** in `GAMES` | **FAIL (stale doc)** | `functions/api/_lib.js` line 11 includes it. README "Server" bullet is out of date. |
| D2 | Low | Snail Knight | GDD has no acceptance checklist | **PARTIAL (pipeline)** | Wrap the Moon, One Yank Dinner and Inkfog have one. I verified Snail Knight against GDD sections 2, 7 and 8 instead. |
| N1 | Note | Snail Knight | Interstitial `inn` fires automatically after the inn choice (also when the 9 s auto-pick timer chooses for an idle player) | **NOTE** | `game.js:328`. It is at a stop, not mid-ride, and the adapter/SDK rate-limits it. An AFK player can still get one interstitial per inn (every ~5 min). Owner/CrazyGames policy call. |
| N2 | Note | Snail Knight | `debugDist` / `debugCoins` are always on `window.__game`, including portal builds | **NOTE** | Wrap the Moon gates its debug helpers behind `?debug=1`. Here, anyone can inflate the `distance` leaderboard from the console. All boards are client-trusted anyway. |
| N3 | Note | all | New games are not in `site.json` `games` | **NOTE** | The default `build_portal.py` (no args) builds only the 7 old games (`build_portal.log`, first block). Share links and the Inkfog export footer (`cozyplay-games.pages.dev/inkfog-isles/`) point to pages that do not exist until release. Portal builds strip them (verified: no site URL in `dist/{jam,crazygames}/<new>/game.js`). |
| N4 | Note | One Yank Dinner | A drag that starts as the game-over card opens selects the card's text | **NOTE (cosmetic)** | `one-yank-dinner/desk-main-14-gameover-2.png`. It appeared after my slow-drag inputs. |
| N5 | Note | Snail Knight / WTM | Tutorial hand covers card text; the shooting star crosses the Workshop panel | **NOTE** | `snail-knight/sheet-mob.jpg` (fork loot type, "an upgrade!"); `wrap-the-moon/desk-main-07-star-visible.png`. |

Harness artefacts that are **not** game bugs:
- Snail Knight `pageerror: Cannot set properties of null (setting 't')` in `snail-knight/desk-away.json`: my init script edited an empty save in the Daily-only re-run.
- `wrap-the-moon/*-offline-SUPERSEDED-wrong-save-key.json`: my first offline test used the wrong save key. The corrected test passes.
- `desk-main.json` / `mob-main.json` "milestone reached by playing": FAIL only in the re-runs at 3.7 fps (78 to 120 s of game time). The first desk run reached Tranquility Base by real play (`desk-main-08-milestone-1.png`), and the long run reached 10 milestones.
- Snail Knight "settings persisted (music off…)": my expectation was wrong. Music defaults to off, so one toggle stores 1. The setting did persist.

## 3. Per-game tables

### 3.1 Gift-Wrap the Moon (`wrap-the-moon`)

| GDD checklist / requirement | Result | Evidence |
|---|---|---|
| Title → play → first upgrade with real input < 30 s | PASS: Elf Helper at 10.2 s (desk) and 14.5 s (phone) of game time | `wtm_desk.log`, `wtm_mob.log` |
| Several upgrades, a milestone (bow + banner) | PASS: 14 buys and Tranquility Base banner in the first desk run. Long run: 140 buys, 10 milestones, 19 stars caught | `desk-main-08-milestone-1.png`, `wtm_long.log` |
| Save → reload → Continue restores exactly | PASS (desk and phone; helpers, upgrades and milestones equal, W within 2 km²) | `desk-main-16-title-continue.png`, logs |
| Ending reachable; debug flag documented and only with `?debug=1` | PASS. 2%, 30% and 80% states, finale, end card ("Debug tools were used…"), Moon #2 at +50%. `debugEarn` is undefined without the flag. | `desk-debug-19-*`, `-21-end-card.png`, `-22-moon2.png`, `mob-debug-*` |
| Full-length real play | **UNVERIFIED** (partial). Real mouse clicks/swipes and greedy Workshop buying ran for 6,000 s wall, which was 1,260 s (21:00) of game time because of low fps and pauses. Progress (game time): 0.11% at 8:12, 0.37% at 12:05, 1.0% at 15:33, 2.1% at 18:25, **3.55% / 10 milestones at 21:00**. 140 buys, 19 stars, 3,524 taps, debug flag never set, 0 game errors. This sits between the sim's "active" (3.5% at 17:40) and "casual" (3.5% at 24:29) curves, so a 30 to 55 min finish is plausible. `node tests/sim.mjs` re-run reproduces the GDD numbers exactly (endings 29:44 / 39:27 / 53:44 / 54:29). | `wtm_long.log`, `desk-long-g*.png`, `wtm_sim.txt` |
| 1280x720 and 390x844 layouts | PASS in game: HUD, Workshop sheet, collapse, stats, settings and end card have no overlap or cut-off text (DOM overlap check empty). **FAIL on title panels (W1).** | `mob-main-09-midgame.png`, `mob-main-15-shop-collapsed.png`, `desk-main-14-stats.png` |
| Settings: volume, music, reduced motion, full numbers, reset with two-step confirm | PASS (reduced motion persisted after reload; "Tap again to erase everything"). W2 noted. | `desk-main-13-reset-armed.png` |
| Hold Space ≤ 8/s, key 1 buys | PASS (6 wraps in 1.2 s game time) | `wtm_desk.log` |
| Offline: 50% for ≤ 2 h, "While you were away", optional "▶ Watch ad: double it" | PASS. 30 min away paid 487 km² (= rate × 1,804 s × 0.5). Double → +975 km². | `wrap-the-moon/desk-offline-b-away-card.png`, `wtm_offline.log` |
| Rewarded boost "▶ Watch ad: 2× wrapping for 3 min" after the first milestone, optional | PASS. Shown only after milestone 1. Site build without ad fill grants it. 2× pill 2:59. | `desk-main-10-boost-offered.png`, `-11-boost-running.png` |
| Interstitial only at "Wrap the next Moon" | PASS (code: `game.js:208` only) | grep |
| Jam labels "🎁 Bonus", no ads/requests | PASS ("🎁 Bonus: 2× wrapping…", "🎁 Bonus: double it"; 0 external requests) | `jam_network.json`, grep |
| `build_portal` + `test_portal jam,crazygames` | PASS (jam 471 KB, cz 470 KB zip; 0 errors; cz external = SDK only) | `build_portal.log`, `test_portal.log` |
| Console | 0 game errors or warnings. Only the blocked AdSense script (`ERR_FAILED`, 16 times) and 52 SwiftShader "GPU stall due to ReadPixels" notices. | `*.json` |
| Listing and content.json claims (20 milestones, 6 helpers, 2 h half-speed offline, volume/music/reduced motion, Moon area) | PASS. `econ.js`: 20 milestones, 6 GENS, OFFLINE {share 0.5, cap 7200}, GOAL 37,936,000. | node import |
| LICENSES, originality, pipeline | PASS. Procedural only, three.js MIT. IDEATION (10 concepts scored, owner approval 2026-12-09) → GDD → DEVLOG → tests. No leaderboard, so no nickname and no privacy note needed. | docs |
| Covers | PASS. 4 sizes present and attractive. They are debug-state renders of the real game, and LICENSES says so. | `covers-wrap-the-moon.jpg` |

### 3.2 One Yank Dinner (`one-yank-dinner`)

| GDD checklist / requirement | Result | Evidence |
|---|---|---|
| Title → Play → real swipe yank → result at both sizes | PASS. Desk: 3 tables, CLEAN +82 / +118 (speed 4.5 m/s, 8 pointer samples). Phone: 6 tables, 4 clean, scores 86 → 1,038. | `oyd_desk.log`, `oyd_mob.log`, `*-08-yank-*.png`, `*-09-result-*.png` |
| Keyboard yank (arrows + hold Space) | PASS functionally. My first attempt released at meter 0.22 (low fps), and 5 dishes broke → 0 spares. A broken table costs one spare per item, so one bad yank can end a run. That is by design, but harsh. | `oyd_desk.log` |
| Spares used up, Clean returns a spare, game over at 0, Play again | PASS (spare 4 → 5 after a clean; game over; "Dinner's over!") | `desk-main-12-gameover.png` |
| Rewarded continue optional, once per run, "▶ Watch ad: +2 spare dishes" | PASS (spare = 2, resumed; absent at the second game over) | `desk-main-13-after-continue.png`, `-14-gameover-2.png` |
| Daily Feast: same 5 tables after reload, ends after 5 | PASS. Identical layout after reload, and the same on desk and phone. Ends at 5 tables ("Daily Feast served!"). | `oyd_*.log`, `desk-main-18-daily-t1.png`, `-19-daily-end.png` |
| Settings sound/music; reset asks to confirm | PASS ("Tap again to confirm") | `*-05-reset-armed.png` |
| Best survives reload | PASS (Best 240 desk, 1,038 phone; daily best kept) | `*-reload-20-title-after-reload.png` |
| Leaderboard panel from title and game over; nickname prompt shows privacy note | PASS (offline fallback "showing your local best"; note present in both) | `desk-main-06-lb-title.png`, `-16-lb-gameover.png`, `-12-gameover.png` |
| Physics: thousands of yanks, 0 NaN, no overlap, no energy gain, speed ≤ cap | PASS. My re-run of `sim.mjs 4 1500`: 1,500 yanks, 436k steps, nan 0, maxPen 5.6e-17, eGain 0, maxSpeed 2.92 m/s (cap 4.5), determinism true. In-browser `physStats` also clean. | `oyd_sim.txt`, `desk-main.json` |
| Source ≤ 90 KB, no assets, three 0.187 import map | PASS (82,828 bytes) | `wc -c` |
| Portal builds | PASS (jam 461 KB, cz 459 KB; 0 errors) | `test_portal.log` |
| Console | 0 game errors. Only the blocked AdSense script, `/api/top` 404 and `/api/score` 501 from my static server (no API offline), and 20 SwiftShader notices. | `*.json` |
| Listing/content claims (10 dish kinds, 5 spares, Daily 5 tables, IP disclosure) | PASS. `physics.js` KINDS = 10, SPARE_MAX 5, VCAP 4.5. Listing text matches the build. | node import |
| Leaderboard registration | PASS (`one-yank-dinner` in `GAMES`; boards `best`, `daily-<seed>`, `cleans` pass `cleanBoard`). Deployment status UNVERIFIED. README stale (D1). | `_lib.js` |
| Covers | PASS. Present; less striking than the others, and the itch cover's title touches a candle. | `covers-one-yank-dinner.jpg` |

### 3.3 Snail Knight: The Long Way (`snail-knight`)

| GDD requirement (no checklist; sections 2, 7, 8) | Result | Evidence |
|---|---|---|
| First 60 s script (desk / phone, game time) | PASS. Bandit Frog at 7.0 / 7.2 s, ring, Twig Lance equipped at 9.8 / 10.3 s, fork at 27.1 s, chest at 45 s with a helm drop. Matches the GDD table. | `snail_desk.log`, `snail_mob.log`, `*-c-*.png` |
| Core loop with real input | PASS. Desk main road: ~90 s of game time (foes, chest, loot, fork into Mushroom Wood). Full **Daily Road, 12 stops**, ended at the boss with "Road complete!", treasure 423, Gold. The phone run was mainly layout and touch (~30 s of game time at 2 to 3 fps). | `snail_desk_daily.log`, `desk-away-19-daily-end.png` |
| Camp upgrade, standing orders | PASS (Snail Snacks bought, 57 → 32 coins; "Safe" set) | `desk-main-09-camp.png`, `-10-camp-after.png` |
| Rewarded espresso "▶ Watch ad: 2× speed for 10 min" optional | PASS (granted with no fill; "☕ 2× 10 min" tag) | `desk-main-11/12*.png` |
| Save/reload | PASS (distance, level, gear, upgrades equal; Auto-ride and music persisted) | `snail-knight/desk-main.json` |
| Offline 2 h | PASS. Scroll: +5.24 km, +1,332 coins, 7 levels, 4 gear, 2 Atlas entries, at 50% pace. "Watch ad: double coins & XP" doubled the coins (1,364 → 2,696). | `desk-away-16-away-scroll.png` |
| Late biomes | PASS visually (Lantern Marsh at 9 km). Frost Pass was not reached because biomes follow forks. | `desk-late-21-*.png` |
| Daily nickname prompt + privacy note; LB panel | PASS | `desk-away-19-daily-end.png`, `desk-main-06-lb.png` |
| Reset confirm | PASS ("Reset progress?" dialog) | `desk-main-05-reset-confirm.png` |
| Portal builds | PASS (jam 491 KB, cz 489 KB; 0 errors) | `test_portal.log` |
| Console | 0 game errors (one harness pageerror, explained above). Only the blocked AdSense script, `/api` 404, and SwiftShader notices. | `*.json` |
| Listing claims (6 biomes; frogs, geese, toll trolls; up to 8 h; Daily 12 stops with loaner kit) | PASS. `logic.js`: 6 BIOMES, 19 FOES incl. Honk Goose and Toll Troll, 4 friends, 12 marks. "Up to 8 hours" needs a maxed Campfire (base 4 h), which "up to" covers. | node import |
| Leaderboard registration | PASS (`snail-knight` in `GAMES`; `daily-<seed>`, `distance`) | `_lib.js` |
| Size | PARTIAL (S1) | |
| Fork signpost in frame | CONFIRMED not in frame (S2) | |
| Covers | PASS. All 4 sizes show the same scene (scarecrow vs knight); readable. The portrait crop cuts the foe. | `covers-snail-knight.jpg` |

### 3.4 Inkfog Isles (`inkfog-isles`)

| GDD acceptance criteria | Result | Evidence |
|---|---|---|
| First 60 s: boat moves by mouse, keys and touch; fog lifts; map inks; a wonder reachable | PASS. Mouse hold, WASD (boat moved, v 6.3) and touch hold all steer. Fog lifts and the minimap inks. The first wonder was sketched within the first lap. | `inkfog_desk.log`, `desk-voyage-v-sail-*.png`, `mob-daily-v-sail-*.png` |
| Full loop at both sizes: sail, reveal, wonders, low oil, return, score, export PNG, daily identical after reload, settings persist | PASS. Desk voyage docked ("Home safe!", 7,812 pts). Phone daily docked (8,687 pts, 3/3 commissions). Export downloads a 1200x1560 PNG at both sizes. Daily island hash identical after reload. Fame and music setting persisted. Lamp-out path (via `debugOil`) offers "▶ Watch ad: refill the lamp (+40 oil)" or "Get towed home"; towed result shows "Soaked map ×0.5". | `*-09-results.png`, `desk-voyage-export.png`, `export-preview.jpg`, `desk-lampout-15-lamp-out.png`, `-16-towed-results.png` |
| 0 console errors; draw calls < 60 | PASS. 0 game errors. Draw calls 29 to 30 in play (`perf()`), with adaptive pixel ratio 0.5 under SwiftShader. | `*.json`, `inkfog-isles/desk-perf.json` |
| Oil balance | PARTIAL / owner decision (I1) | |
| Portal builds | PASS (jam 477 KB, cz 476 KB; 0 errors) | `test_portal.log` |
| Listing claims (export image, daily isle board, wonders such as Stone Arch / Sleeping Turtle, ranks, ink colours, atlas) | PASS. 9 wonder types, 6 per isle, 5 casks, 5 inks. Daily isle "Junipercairn" with the same commissions for everyone. | node import, screenshots |
| Leaderboard + privacy note | PASS (`inkfog-isles` in `GAMES`; `daily-<seed>`, `best`; note on the results card and panel) | `*-09-results.png` |
| Size | FAIL, low (I2) | |
| Covers | PASS, attractive | `covers-inkfog-isles.jpg` |

## 4. Cross-cutting checks

| Check | Result |
|---|---|
| `python3 tools/portal/build_portal.py` | Runs clean, but builds only the 7 `site.json` games. The 4 new games need `--games` (N3). With `crazygames jam --games …` all 8 packages build (`build_portal.log`). Zips stay in `dist/`, not copied to `src/static/dist`. |
| `test_portal.py jam,crazygames <4 slugs>` | **All 8 OK**, exit 0. Jam: 0 external requests at boot. CrazyGames: only `sdk.crazygames.com/crazygames-sdk-v3.js` (blocked offline, expected). |
| Jam zips: ad SDK / external URLs | No AdSense, no CrazyGames SDK, `ads.js` = no-op adapter. The only external URLs are the leaderboard API base (`_shared/leaderboard.js`) and two Google links inside the bundled `legal.html` text. Unused v2 shared files (`cloudsave.js`, `daily.js`, `metrics.js` stub, `nextgoal.js`) are copied into the jam packages but not imported by these games. |
| Rewarded labels | Site/CrazyGames: every rewarded button says "▶ Watch ad: …". Jam: "🎁 Bonus: …" (Snail nap: "Bonus: wake up now"). No interstitial during active play: WTM next Moon, OYD retry/menu, Inkfog run-end, Snail inn (N1) and daily end. |
| Privacy note where nicknames are used | PASS in OYD, Snail and Inkfog (game-over/results prompt and LB panel). WTM has no nicknames. |
| Originality / approval | All four IDEATION files record owner approval. WTM and OYD have scored concept tables. Snail and Inkfog cite `docs/research/RPG_EXPLORATION_RESEARCH.md`. A quick web search shows existing "Knights vs Snails" / "Knights & Snails" titles ([itch.io](https://weirdrikert.itch.io/knights-vs-snails), [moddb](https://www.moddb.com/games/knights-snails)). They are different games, but no name-collision check is recorded (low). |

## 5. UNVERIFIED
- Wrap the Moon full-length real-input wrap (W3): stopped at 3.55% after 21 min of game time.
- Real-device performance and feel on any phone or GPU. Everything here ran on SwiftShader at 1.5 to 9 fps.
- Whether the leaderboard API with the new `GAMES` entries is deployed. Global ranks were never reached; every LB call hit my offline static server.
- Real ad fill and CrazyGames SDK behaviour (SDK blocked offline). Rewards were granted through the no-fill fallback.
- Inkfog balance with real humans; One Yank Dinner difficulty past table 6 by hand.
- Snail Knight 4 h / 8 h offline caps and the Frost Pass biome in real play.

## 6. Re-review (2026-12-10, after the fixes to Wrap the Moon and Snail Knight)

I re-checked the fixes myself and did not rely on the builders' DEVLOG notes. What I ran:

- **Builds:** `python3 build.py` (minified website build in `public/play/`) and `build_portal.py crazygames jam --games wrap-the-moon,snail-knight`.
- **Tests:** real mouse and keyboard at 1280x720 and real CDP touch at 390x844, on the minified website build, plus the jam and CrazyGames packages where noted.
- **Evidence:** in `dist/qc/acceptance-new/`. Scripts are `scripts/rr_wtm.py`, `scripts/rr_snail.py` and `scripts/rr_loot.py`. Logs and screenshots are `wrap-the-moon/*rr-*` and `snail-knight/*rr-*`.
- **Code state:** uncommitted working-tree changes, checked by diff. I edited no game code.
- **Load:** the machine was still shared and slow, so game time is reported where it matters.

| Item | Result | Evidence |
|---|---|---|
| **W1** title How to play / Settings panels | **PASS** (desk + phone, site, jam and CrazyGames builds). `#panel` is now z 12. The ✕ is the topmost element (`elementFromPoint` = `pX`), and ✕ and Esc both close the panel. After Play nothing is left over the game, and the first taps wrap (W 0 → 6). | `wrap-the-moon/rr-sheet-desk.jpg`, `rr-sheet-mob.jpg`, `*-rr-site-*.png`, `*-rr-jam-*`, `*-rr-cz-*` |
| **W2** Pause after title panels | **PASS.** After opening both title panels, Pause shows Resume, How to play, Back to title and Reset progress. Title Settings shows no Resume. Resume, How to play, Back to title and Continue all work. | `*-rr-site-03-pause.png`, `-05-back-to-title.png`, `-06-continue.png` |
| WTM in-game AI credit | **PASS.** "Gift-Wrap the Moon by CozyPlay · Made with AI assistance (Claude) · 3D by three.js (MIT)" appears in the Settings and Paused panels, and is readable on the phone. | same |
| **N1** no interstitial after an auto-picked inn | **PASS.** I counted every ad-break push on the website build; this is test instrumentation only, the game code is unchanged. Inn 1 was left alone, the 9 s timer chose, and there were **0** interstitial calls. Inn 2 I clicked "Rest", and there was **1** call (`{type: next, name: inn}`). The 3-minute cap is per code only, because I saw one by-player inn. Run used `?debug=1` `timeScale=4` on localhost. | `rr_snail_inn.log`, `snail-knight/desk-rr-inn.json` |
| **N2** debug helpers gated | **PASS.** Without `?debug=1` on 127.0.0.1 (site) the helpers are absent, and `timeScale` stays at 1 when set. A website-like hostname (`cozytest.example` resolved to this machine) with `?debug=1` also has them absent. The CrazyGames and jam packages with `?debug=1` on 127.0.0.1 have them absent too (both set `CZ_PORTAL`). With `?debug=1` on localhost they are present. | `snail-knight/rr-gating.json` |
| N2 leaderboard blocked after cheating | **PASS.** Both runs used a nickname, rode, then Pause → Home. The control run sent 1 `POST /api/score`. After `debugCoins` there were **0** POSTs and the save was marked `dbg: 1`. | `snail-knight/desk-rr-lb-*.json` |
| **S2** fork signpost in frame | **PASS.** A taller two-armed signpost sits behind the knight at both forks, desk and phone. The arms show green dots, not biome icons, so the card still carries the information. | `snail-knight/desk-rr-fork-02-fork-*.png`, `rr-sheet-mob.jpg` |
| **D2** GDD acceptance checklist | **PASS.** GDD section 12 has 15 items (A1–A15), each naming a test. A3 (signpost), A10 (inn ads) and A11 (debug gating) agree with what I measured. | `src/games/snail-knight/GDD.md` |
| Snail in-game AI credit | **PASS.** "Snail Knight by CozyPlay · Made with AI assistance (Claude)" is in Settings, and "Made with AI assistance (Claude) by CozyPlay." is in How to play, on desk and phone. | `snail-knight/*-rr-fork-01-settings-credit.png` |
| Portal packages (minified) | **PASS.** `test_portal.py jam,crazygames wrap-the-moon,snail-knight` exits 0, with 0 errors. Jam makes no external requests; CrazyGames requests the SDK only. Zip sizes: WTM jam 456 KB / CrazyGames 449 KB; Snail jam 480 KB / CrazyGames 469 KB. | `rr_test_portal.log`, `rereview_build.log` |
| Console | **PASS.** 0 game errors or warnings in every re-review session. Separately listed: the blocked AdSense script (`ERR_FAILED`), the 501 from my static server on the control `POST /api/score`, and SwiftShader ReadPixels notices. | `*rr-*.json` |

### New finding in the re-review (not one of the fixes; pre-existing code)

| # | Sev. | Item | Result | Evidence |
|---|---|---|---|---|
| S3 | **High** (idle game) | Snail Knight: an unattended **loot card never auto-resolves**. The card says "Auto: equip" (or "Auto: sell"), but the timer bar stays full and the knight stops riding until the player clicks or opens and closes a modal. | **FAIL** | Root cause: `lootCard()` creates `ev = { s: null, opts: [], busy: 0 }` without `t: 0` (`game.js:352`), so `ev.t += dt` gives `NaN` and the auto-pick never fires. `resumeFromModal()` resets `ev.t = 0`, which is why opening Camp unsticks it. Observed 4 times on the current build: the first idle run was stuck from 816 m for more than 2 min, and my inn run hit it at 80 m, 100 m and 1,030 m. A dedicated check saw no change in 60 s of wall time while game time advanced (`snail-knight/desk-rr-loot-current*.png/json`). The same line exists at baseline `82bf7c7` (`game.js:341`), so this was present at my first review; I missed it because my bot always clicked loot cards. My baseline browser run timed out before reaching a timed loot card, so baseline is confirmed by code only. Reloading resolves the pending item through offline `st.pend`. |
| S4 | Low | Snail Knight fork can offer two identical routes | **NOTE** | Desk, second fork: "Mushroom Wood · Bumpy · Wisdom" twice (`desk-rr-fork-02-fork-2.png`). On the phone the second fork had the same biome and danger but different loot. |

### Re-review verdict
- **Gift-Wrap the Moon:** **ACCEPTED.** W1 and W2 are fixed and the AI credit is in game. The earlier notes remain: full-length real play is still UNVERIFIED, and the AI note is not in the store listing.
- **Snail Knight:** N1, N2, S2, D2 and the AI credit all **PASS**. However, the newly found **S3 is a High FAIL**: idle riding halts at the first unattended loot drop. **Not accepted until S3 is fixed.** A one-line fix (`t: 0` in the loot `ev`) plus an idle playtest that never clicks a loot card would close it.
