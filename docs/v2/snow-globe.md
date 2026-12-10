# Snow Globe Village — v2 (advent exclusives, one UTC clock + migration, ad placement)

Status: implemented, **uncommitted**, not deployed. Owner review pending. Evidence: `dist/qc/v2-snow-globe/`.
Machine note: shared 2-core box (load 2–8 from other agents), headless SwiftShader. I judged layout, flow and
behaviour, not frame rate.

Time-critical: roadmap G1 is "only worth doing if it can ship by ~15 Dec". It is built and tested today (10 Dec);
shipping it is the owner's call.

## 1. Review / diagnosis (current build, real input)
Played the baseline with real taps (following the tutorial hand), at 1280x720 and 390x844. The browser clock was set to
**Wed 9 Dec 17:00 America/Los_Angeles (= 10 Dec 01:00 UTC)**, so the local and UTC dates differ.

| Roadmap finding | Confirmed? | Evidence |
|---|---|---|
| Advent gift is currency only (+26 cheer), nothing changes in the globe | **Yes** | `before/base-desk-fresh-03-gift-reveal.png` (gift icon, "+26") |
| Interstitial right after collecting an advent gift | **Yes**: Collect on door 1 requested `next:advent` (desktop and phone). Doors 2–3 requested none only because the adapter's 60 s rate limit applied | `before/result-base-*-fresh.json` → `opened` |
| X3: advent door uses local midnight, Daily Challenge uses UTC | **Yes**: with an old save that had used December catch-up (9 doors), the same screen said "Next door opens in **6h 59m**" while the title said Daily "new in **22h 59m**" | `before/n9/result-base-desk-migrate.json`, `before/n9/*02-advent-panel.png` |
| Save stores local-date keys | Yes: `adv.day: "2026-12-9"` and `streak.d: "2026-12-9"` while UTC was already 10 Dec | `before/save-base-desk-fresh.json` |
| X4: rewarded "2× Cheer" sits in the main action row next to Shake/Build | **Yes** | `before/base-desk-fresh-07-village-final.png` |
| Left rail is four unlabelled icons | Yes | same screenshot |

## 2. Ideas considered
- Advent decoration placement: (a) let players place them on build plots (rejected: plots are scarce, 20 total, and
  it adds UI); (b) fixed spots between plots (first version; **failed** my full-village test, with pieces on the rink
  and pond); (c) **dynamic layout**: each piece takes the nearest free candidate spot that clears all built items. Chosen.
- Thumbnails: rendered at boot like the build cards (simple, no runtime renderer juggling).
- Where the 2× Cheer offer goes: the Build drawer (rejected: that's active play), Settings (rejected: hidden),
  **the Goals panel** (a break screen about progress). Chosen.
- Clock: UTC everywhere (matches `LB.dailySeed()`), with times shown in local time.

## 3. Design
**Advent exclusives (G1).** 24 small parametric decorations (`models.js` `ADVENT`, ~5 KB): Candy Cane, Gift Box,
Snowball Pile, Letters-to-Santa Box, Little Penguin, **Twinkling Star** (golden, spins), Wooden Sled, Gingerbread Pal,
Holly Wreath, Park Bench, Ice Lantern, **Merry Carousel** (golden, turns), Reindeer, Silver Bell, Cozy Stocking,
Nutcracker, Ornament Fir, **Dancing Snowman** (golden, dances), Cocoa Stand, Birdhouse, Carolers, Candle Trio, Polar
Bear, **Wish Lantern** (golden, floats). Door *k* gives decoration *k* plus the same cheer as before. If the door has
already been collected (second cycle), it gives cheer only.
- Gift reveal: 120 px thumbnail, name, "New for your village · Advent n/24", cheer. **Collect** drops the piece into the
  globe with a sparkle and a toast. **No interstitial.**
- Calendar panel: "Advent collection n/24"; opened doors show their thumbnail (tooltip = name); golden frames on
  6/12/18/24.
- Layout: 96 candidate spots (r = 5.0 and 7.55, every 7.5°). In door order, each piece takes the free spot nearest its
  preferred spot, keeping ≥ item radius + 0.45 from built items (big 2.15, normal 1.2, small 0.85; the train ring is
  excluded by radius) and ≥ 0.95 from other pieces. Re-run on every build/store. A piece is hidden only when nothing
  fits; it stays in the collection.

**One clock (X3/G4).** `day() = floor(now / 86 400 000)` (UTC) for the advent door, the extra gift, the streak and
(already) the Daily Challenge. December catch-up uses the UTC month and date. The panel says "Next door opens in
22h 59m (04:00 PM your time)".

**Save migration v1 → v2** (runs once, sets `S.v = 2`): `adv.day`, `adv.extra` and `streak.d` local keys `"Y-M-D"`
become the UTC day number of the **same calendar date**; `adv.got = [1 … min(n, 24)]` credits doors that were already
opened, with a toast "Your N advent gifts are now in your globe!". Effect for players west of UTC: the day they last
played becomes "yesterday" a few hours early **once** (in the test, at 17:00 Los Angeles the streak went 1 → 2 and door
10 opened). Players east of UTC can lose at most that one day's door outside December. In December catch-up covers it.

**Ads (G3/X4).** The interstitial after advent gifts is removed. "Watch ad: 2× cheer for 5 min" moved from the main
action row into the Goals panel ("Optional boost"). The level-up interstitial is unchanged. The extra-gift rewarded
(advent panel) is unchanged; no interstitial now follows any gift.

**Rail labels (G4, partial).** On screens ≥ 700x560 the rail shows "Advent / Goals / Catch / Ranks" under the icons.
Phones keep the icons, which have aria-labels.

### Acceptance checklist
- [x] Every door 1–24 gives its own decoration, visible in the globe and in the calendar
- [x] Doors opened in an existing save are credited after loading the new build (tested with real baseline saves: 3, and constructed old-format saves: 9 and 24 doors)
- [x] Advent reset = Daily reset = UTC midnight, shown in local time; old local-date keys migrated
- [x] No interstitial after collecting an advent gift (0 ad breaks requested across 14 gift collects in v2 runs)
- [x] No rewarded button on the main action row
- [x] Decorations don't overlap built items (full 20-plot village: 22 of 24 shown, 2 hidden for lack of space)
- [x] 0 console errors at both sizes; JS stays under 90 KB (84.9 KB)
- [ ] Owner decision: ship before ~15 Dec or keep for Dec 2027

## 4. Implementation
`models.js`: `ADVENT` (24 builders), `ADV_SPOTS`, `makeAdvent`. `game.js`: UTC `day()`, `k2d` migration,
`advCan`, `advent()` panel, `openAdvent`, `giftReveal` (no interstitial), `layoutAdv`/`spawnAdv`, boot thumbnails and
spawns, goals boost, read-only `__game.advent`. `index.html`: removed `#bDbl`, rail labels. `style.css`: advent and
boost styles, rail labels. `README.md`. JS: 73.2 KB → 84.9 KB (budget 90 KB). That is tight, so any further Snow Globe
feature needs compaction first.

## 5. Tests and results (all real input unless noted)
| Test | Result |
|---|---|
| Fresh save, desktop + phone (`sg_play.py … fresh`): Play → name → tutorial by tapping the hand target → advent → open 3 doors → Goals | v2: Candy Cane / Gift Box / Snowball Pile revealed and dropped into the globe; **0 ad breaks** on Collect; save `{n:3, day:20797, got:[1,2,3]}`, `v:2`; Goals shows the boost; action row = Shake, Build. 0 console errors. Baseline: `next:advent` on first Collect |
| Real baseline save (3 doors, made by the baseline in the run above) → v2, desktop + phone (`… migrate`) | Toast "Your 3 advent gifts are now in your globe!", collection 3/24, doors 4–6 openable (Dec catch-up), golden door 6 = Twinkling Star; 0 ad breaks; 0 errors |
| Constructed old save, 9 doors (all catch-up used), both builds | Baseline: "Next door opens in 6h 59m" vs Daily 22h 59m. v2: credits 9 decorations, opens door 10 (UTC is 10 Dec), then "Next door opens in 22h 59m (04:00 PM your time)", the same as the Daily |
| Constructed old save, 24 doors | 24/24 credited; next door (25 → door 1) gives cheer only (no duplicate); calendar shows all 24 thumbnails (`after/n24/`) |
| Full village (debug-assisted: `debugUnlockAll` + `place` into all 20 plots) + 24 decorations, desktop + phone, real drag-orbit and wheel zoom | First version: overlaps on rink and pond (seen in my review; those screenshots were overwritten by the final run). Final: no overlaps seen; `__game.advent` = {owned 24, shown 22} |
| Screens looked at | title, village, advent panel (before/after), gift reveal, after-collect village, goals, full-village front/orbit/zoom, phone panel/reveal/goals |
| Builds | `build.py` exit 0; `build_portal.py` exit 0; `test_portal.py jam,crazygames …` exit 0 (snow-globe jam + crazygames: title → playing, 0 errors). Jam: 0 "Watch ad" (relabelled "Bonus:") |

## 6. Unverified / deferred
- Real-device performance of 24 extra small models (each baked to a few draw calls; I did not measure frame time on a GPU).
  Boot renders 24 more thumbnails, and boot time was not measured on a real device.
- Daily-Challenge label wording (X1 "new in 22h") and the streak reward (G4 calendar) wait for the shared
  `_shared/daily.js` kit; not integrated, as instructed.
- G2 seasons, G5 postcard share: not built.
- Cycle after 24 doors (December 25+ or a second cycle outside December) re-opens door 1 for cheer only, as the
  baseline did. A post-advent "winter" track could replace it in January (G2).

## 7. Shared daily kit integration (roadmap #1 / #2 / G4 streak part) — 2026-12-10, uncommitted

- **One clock**: `day()` and `untilReset()` now come from `_shared/daily.js` (`dayIndex`, `msToReset`), the same UTC
  clock as the streak, the Daily Challenge and `LB.dailySeed()`. Advent door day == kit day was checked in the browser.
- **One streak**: the boot-time visit streak is removed; the kit streak counts a day when cheer is collected, an
  advent gift is collected or a Snowflake Catch ends (daily catch = `DL.dailyDone`). `daily.js`'s Snow Globe reader
  now also accepts the UTC day number this team's v1→v2 save migration writes (`S.v = 2`), with the same one-day
  benefit of the doubt as the local-date key (new unit test). `S.streak` is kept, no longer written.
- **Title**: Daily sub-label = kit label (was "new in 22h 59m"), aria-label = long label; streak chip =
  `DL.streakLabel()`; both refresh every second on the title.
- **Result**: Snowflake Catch result gets the next-goal panel (XP to the next village level + the first decoration it
  unlocks) + daily/streak chips; milestone/freeze text is a line in the result (a toast covered the heading on the
  phone). Elsewhere a short toast ("🔥 7-day streak! ❄️ Streak freeze earned").
- **Milestones**: toast only, **left unclaimed** (no streak cosmetic exists; G4's "day 7 = special item" needs new
  content and JS budget — Snow Globe is at its limit). Owner decision.
- **Share**: daily catch = `Snow Globe Village · Daily Catch #1209 · ❄️ 1,240 · 31 flakes · 🔥7` + URL.

Test: `tests/shared/e2e_daily_snow_globe.py desk|mob` (harness `tests/shared/e2e_daily_lib.py`), 1280x720 mouse and
390x844 touch, Playwright fake clock from 2026-12-09 10:45:30 UTC, old-format save written before the first load.
Evidence: `dist/qc/v2-daily/snow-globe/` (`desk|mob-result.json`, `*-e2e.log`, numbered screenshots). Pass/fail of every
check is in the result JSONs; all of them were observed in the run (helpers used are named in the script docstring).
