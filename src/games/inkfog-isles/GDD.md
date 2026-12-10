# Inkfog Isles: Game Design Document

**One line:** sail a little boat into fog around an invented island; wherever your lamp shines the fog lifts and a
parchment map inks itself. The map is your score. Get home before the lamp oil runs out.

Platform: browser, desktop + phone (portrait and landscape). Session: 3 to 6 minutes per voyage. Engine: three.js
0.187, procedural only. Slug `inkfog-isles`, save key `cozyplay.inkfog-isles`.

## Core loop
1. Title: today's isle (name, countdown, streak, rank). Choose **Chart today's isle** (ranked daily) or
   **Uncharted voyage** (random seed, your upgrades apply).
2. Leave the harbour. The lamp lifts fog around the boat; the map inks the newly charted cells, nearest first.
3. Follow the coast, sketch wonders, pick up oil casks, use the spyglass to chart inland.
4. Watch the oil. Turn back in time; dock inside the buoy ring at the lighthouse.
5. Results: the finished map, a score tally, commissions paid, fame, leaderboard, **Export map image**.

## Controls
| Input | Action |
|---|---|
| Hold mouse / finger on the sea | Boat steers toward the pointer and sails while held; if land is in the way it steers around it along the coast |
| Tap / click and release | Set a course; a course on land is moved to the nearest water toward the boat. The boat sails there and stops; if it makes no headway for 5 s it stops cleanly ("Course blocked by land") |
| W/S or Up/Down | Throttle forward / brake-reverse |
| A/D or Left/Right | Turn (the boat creeps forward at half throttle while turning) |
| Space / Spyglass button | Spyglass burst |
| M / minimap | Full map |
| Enter / Dock button | Dock (only inside the harbour ring, after you have sailed 28 m+ away) |
| Esc / P / pause button | Pause + settings |
| Wheel / pinch | Zoom 0.7x to 1.45x |

The camera is north-up and never rotates, so the 3D view and the map always share orientation.

## Sailing
- Speed 7.2 m/s base, eased acceleration; turn rate 1.75 rad/s scaled by speed (a stopped boat turns slowly).
- Land is solid (height > -0.75 m at the hull, the bow or either bow shoulder). The boat slides along coasts when it hits at an angle,
  bounces back with a thud and a small screen shake (off with reduced motion) when it hits head-on.
- **Pointer steering around land:** look-ahead rays (from 1.2 m out, hull width checked) test the heading to the target; if
  blocked, the boat picks the nearest free heading to one side and keeps that side for 1.5 s (coast following). On
  contact the hull slides along the coastline tangent (velocity projected onto it). A watchdog reverses for 0.9 s and
  flips sides if the hull makes no headway for 1 s. Moving into deeper water is always allowed. Physics runs in
  substeps of at most 0.1 s, so collision is identical at any frame rate.
- The world edge (112 m from the centre) is soft: "The fog is too thick out there".

## Fog and reveal
- Lamp radius 15 m (voyages: +5% per rank). Revealed area is painted into one 256x256 alpha mask that drives both the
  3D fog (3 cloud layers) and the map's watercolour. A map cell counts as charted when its centre is within
  80% of the radius.
- Low oil shrinks the lamp: below 25 oil the radius falls linearly to 55% at 0. The fog darkens, the screen edge
  pulses red, the harbour pointer turns red.
- **Spyglass**: costs 5 oil, 8 s cooldown; the reveal radius grows to 38 m over 1.1 s around where you used it.
  It is the only way to chart deep inland and to spot hill-top wonders far from the shore.

## Map scoring (the map is the score)
Grid: 80x80 cells of 3 m. Cell types from the heights at its corners.
| Charted item | Points |
|---|---|
| Coast cell (corner heights straddle sea level) | 15 |
| Land cell | 4 |
| Shallows cell (sea, shallower than 3.5 m) | 1 |
| Deep sea | 0 |
| Wonder sketched | 250 to 400 each (6 per island) |
| Each commission done (paid **only if you dock**) | 300 |
| Oil left when you dock | 10 per unit |

- Docked safely: total = map + commissions + oil bonus.
- Lamp out or abandoned: towed home, the map is soaked: **total = map x 0.5**, no commissions, no oil bonus.
- HUD shows coastline charted % (the headline number), wonders n/6 and the live map score.

## Oil and the return-to-harbour tension
- 100 oil (voyages: +8% per rank). Burn = 0.12/s idling or drifting + up to 0.72/s more at full speed (0.84/s), so
  about 120 s of full sailing. A full lap of a typical island is about 640 to 670 m (about 90 s).
- Spyglass 5 oil. 5 floating oil casks (+12 each), placed 6 to 15 m off the coast (2 to 5 cells from land), where you
  chart anyway. The Hermit's Hut wonder gives +25.
- **Tuning history.** Pointer-only bot (real CDP touch at 390x844 or real mouse hold at 1280x720), fresh profile = base
  boat, game time x3. "Cautious bot" counted spyglass oil in its burn-per-metre estimate; "bold bot" (final) counts
  sailing burn only. Coast = coastline charted %. JSON for each row is in `dist/qc/inkfog-isles/`.
  | Version | Oil | Idle/full burn | Spy | Casks | Bot | Runs | Coast % | Docked | Stuck events |
  |---|---|---|---|---|---|---|---|---|---|
  | RC1 (before) | 100 | 0.20 / 0.92 | 6 | 7 x 18, open sea | old keyboard (desktop) + touch (phone) bots | 4 | 27, 18 (keys) / 16, 23 (touch) | 2 of 4 (both touch runs towed) | touch 20 and 9, keys 0 and 1 |
  | steering fix v1 + coastal casks | 100 | 0.20 / 0.92 | 6 | 8 x 18 | cautious, touch | 2 | 39, 78 | 2 of 2 | 0 |
  | cheaper spyglass, idle 0.12 | 100 | 0.12 / 0.84 | 4 | 8 x 18 | cautious, touch | 4 | 99, 100, 100, 99 | 4 of 4 | 0 |
  | 5 x 12 casks (steering v1) | 100 | 0.12 / 0.84 | 5 | 5 x 12 | cautious, touch | 4 | 30, 48, 31, wedged | 3 of 4 | 5, 0, 0, 69 |
  | 5 x 12 casks (steering v2) | 100 | 0.12 / 0.84 | 5 | 5 x 12 | cautious, touch | 4 | 42, 48, 39, 68 | 4 of 4 | 0 |
  | tank 110 | 110 | 0.12 / 0.84 | 5 | 5 x 12 | cautious, touch / mouse | 5 / 3 | 40,78,99,90,47 / 40,35,40 | 8 of 8 | 0 / 1 (open water) |
  | tank 110 | 110 | 0.12 / 0.84 | 5 | 5 x 12 | bold, touch / mouse | 5 / 3 | 97,93,100,88,81 / 76,80,lamp out | 7 of 8 | 0 |
  | tank 100 | 100 | 0.12 / 0.84 | 5 | 5 x 12 | bold, touch / mouse | 3 / 2 | 83,86,73 / 72,72 | 5 of 5 | 0 |
  | full burn 0.85 | 100 | 0.12 / 0.97 | 5 | 5 x 12 | bold, touch / mouse | 3 / 2 | 75,83,lamp out / lamp out x2 | 2 of 5 | 0 |
  | full burn 0.85 + bot margin 1.25x + 10 (after restart) | 100 | 0.12 / 0.97 | 5 | 5 x 12 | careful, touch / mouse | 5 / 2 | 75, 72, 87, dry, dry / dry (43% charted), dry | 3 of 7 | 0 |
  | **release** (land-tap routing) | **100** | **0.12 / 0.84** | **5** | **5 x 12** | bold, touch / mouse | 3 / 2 | **90, 86, 77 / 74, 71** | **5 of 5** | **0** |
  | release, re-run after restart (3x game time) | 100 | 0.12 / 0.84 | 5 | 5 x 12 | bold, touch / mouse | 5 / 2 | dry x4 + 40% towed / 68% (towed), 76% | 1 of 7 | 0 |
  | release, **1x game time** | 100 | 0.12 / 0.84 | 5 | 5 x 12 | bold, touch | 2 | 90, 84 (full laps, docked with 36 oil) | 2 of 2 | 0 |
  Findings:
  - Steering: 0 stuck events in every run since steering v2 (touch and mouse, many seeds).
  - The bot-measured balance depends on the bot's reaction time in game time. At 3x on this shared 2-core machine
    it decides only every 2 to 2.6 s of game time (logged as `game_s_per_decision`); identical code and seeds docked
    5/5 in one session and 1/7 in another. At 1x it decides every ~0.75 s and laps the island in about 120 s.
    A responsive human is closer to the 1x bot, so the release values are generous: about 85 to 90% coast, docking
    with oil to spare.
  - The requested 45 to 65% band (for a competent player who docks) was **not** reached, and oil tuning alone is
    unlikely to reach it. Out-and-back over half the coast costs about as much as a full lap, so a player who can
    afford one can afford the other: coverage is near all-or-nothing. Reaching a middle band needs a design change,
    e.g. a smaller lamp radius, larger islands, a harbour that is not on the lap, or scoring that rewards efficiency.
    Real players were not tested.
- The harbour pointer (top-left) shows direction and distance home at all times.
- Lamp out: daily isle ends immediately (towed home, x0.5). In a voyage, one optional rewarded ad can refill 40 oil.

## Discoveries (wonders)
Nine invented wonder types, 6 per island, placed by terrain rules: Stone Arch (just off the coast), Old Shipwreck,
Sunken Bell, Glowing Kelp (shallows), Sleeping Turtle (open water), Whale Bones (beach), Hermit's Hut (+25 oil,
low ground by the shore), Standing Stones (hills near the shore), Old Watchtower (high ground, often needs the
spyglass). The first wonder is always placed within 30 to 52 m of the harbour (onboarding: something to find in the
first minute; verified on 120 seeds by `tests/sim.mjs`). Sketching a wonder: chime, toast, map star + label, points.

## Commissions
Three per island, seeded (same for everyone on the daily isle), drawn from: chart N% of the coastline (40/50/60),
sketch a named wonder, sketch N wonders (3/4), dock with N+ oil (10/20), recover N casks (2/3), survey N% of the land
(20/30). Ticked live in the HUD; paid only when you dock.

## Daily seeded island
- Seed = `LB.dailySeed()` (UTC date as YYYYMMDD). Same island, wonders, casks, commissions and name for every player.
- Daily runs use the base boat (no rank upgrades) and never offer ads, so the daily board is fair.
- Unlimited attempts; the server keeps each player's best of the day (`daily-<seed>` board). Countdown to 00:00 UTC.
- Streak: consecutive UTC days with at least one docked daily run.

## Map export image
"Export map" renders a 1200x1560 PNG card: parchment, island name, mode and date, the full-resolution map
(re-inked from the charted cells at 1060 px), route, wonders, compass, score line, and the site URL on the CozyPlay
build (omitted in portal builds). Downloads as `inkfog-<island>-<date>.png`; on phones with file sharing, the
share sheet is offered instead (site build only).

## Progression between runs
- **Fame** = sum of all run totals (voyage fame can be doubled once per run with an optional rewarded ad).
- Ranks: Apprentice 0, Deckhand Mapper 2,500, Surveyor 8,000, Chartmaster 20,000, Fogwalker 45,000,
  Grand Cartographer 90,000. Each rank: voyages get +8% oil, +5% lamp radius, +3% speed.
- **Ink colours** (cosmetic, also on the daily map): Sepia, Indigo (rank 1), Verdigris (2), Crimson (3), Gilded (4).
- **Atlas**: the last 12 finished maps as thumbnails with name, score and date (saved locally).
- Leaderboards: `daily-<seed>` (today's isle) and `best` (best single run, any mode).

## Ads (optional only)
- Rewarded `refill-oil` ("▶ Watch ad: refill the lamp (+40 oil)") when the lamp goes out, voyages only, once per run.
- Rewarded `double-fame` on the voyage results screen (fame only; leaderboard score unchanged).
- Interstitial `run-end` only when leaving the results screen (Sail again / Home). Never during play.

## Save / settings
`localStorage['cozyplay.inkfog-isles']`: fame, best, per-day best, streak, sound, music, ink colour, tutorial done,
atlas. All access wrapped in try/catch. Settings: sound effects, music, ink colour, reset progress (with confirm).

## Visual and audio direction
Cozy watercolour-and-ink: turquoise shallows, sand, flat-shaded greens, a warm lantern, cool white cloud fog;
parchment UI with serif titles. WebAudio: sea noise bed that follows speed, quill scratches while inking, chimes for
wonders, glug for casks, harbour bell, low-oil warning, lamp-out fizz, optional soft pentatonic music.

## Acceptance criteria
- First 60 s: moving the boat by mouse, keys and touch; fog lifts; map visibly inks; at least one wonder reachable.
- Full loop at 1280x720 and 390x844 with real input: title, sail, reveal, wonders, low oil, return/end, score,
  export image downloads, daily island identical across reloads, settings persist across reloads.
- 0 console errors in normal play; draw calls under 60 in play.
