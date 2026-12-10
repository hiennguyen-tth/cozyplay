# CozyPlay v2 — independent acceptance review (7 existing games + shared kit)

- Date: 2026-12-10/11 (UTC). Reviewer: independent acceptance agent (did not build v2; builders' reports not relied on).
- Scope: working-tree v2 of wash-3d, camo-critter, shout-hop, snow-globe, cat-cafe, lanternfall, postcard-planet,
  `src/games/_shared/{daily,nextgoal,metrics,cloudsave}.js`, `functions/api/ev.js`, `tools/portal/build_portal.py`.
  Baseline = commit `82bf7c7` (exported with `git archive` to `/tmp/acc/base`, no repo state changed).
  The 4 new games are out of scope. No game code edited, nothing committed, no zips copied into `src/static/dist`.
- Re-check after the session restart: mtimes of all in-scope `game.js` / `_shared` files predate this review, so the
  code reviewed before and after the restart is the same.
- Method: headless Chromium (Playwright, SwiftShader) at **1280x720 mouse/keyboard ("desk")** and **390x844 touch
  ("mob", is_mobile + has_touch; CDP multi-touch where two fingers are needed)**. My own harness
  `dist/qc/acceptance-v2/scripts/acc.py` serves the games locally, records **every request** (external hosts aborted,
  AdSense script stubbed, `/api/**` faked), every console message, and wraps `window.CozyAds` in place so each
  `interstitial()` / `reward()` call is logged together with the ad-labelled buttons that were on screen at the
  player's last tap/key. Debug helpers were used only to reach late states; every use is listed in the per-run
  `notes` of `dist/qc/acceptance-v2/logs/<slug>-<run>-<mode>.json` and below.
- Evidence: `dist/qc/acceptance-v2/` — `scripts/` (camo.py, shout.py, snow.py, cat.py, lantern.py, postcard.py,
  wash.py, extra.py), `logs/` (one JSON per run + build/test logs), `shots/<slug>/` (~200 screenshots; every one
  referenced below was opened and looked at). Note: `shots/camo-critter/fresh-desk-02-L1-seek.png` is a stale shot
  from an aborted first run (0 % camo, instantly caught); the valid sequence is `fresh-desk-02-L1-tutorial-step` →
  `03-L1-seek` → `04-L1-hold` → `05-L1-win`.
- Machine: shared 2-core box, SwiftShader at a few fps. Wall-clock pacing is not judged.

## 1. Verdict per game

| Game | Verdict | Checklist result (own evidence) | Open items |
|---|---|---|---|
| **wash-3d** | **FAIL** (ads) | Kit integration PASS: old `st` streak 4 migrated ("Play today to keep your 🔥4"), job finish → 🔥5, next-goal panel, 0 console errors, both sizes. **But** the rewarded "▶ Watch ad: turbo nozzle for this job" pill is on the HUD **during spraying** (desk+mob, `shots/wash-3d/oldsave-*-02-spraying.png`), and the result screen offers "▶ Watch ad: 2× coins" **and** "Next job" requests `interstitial('next-job')` from the same screen (logged with `screenAdBtns: ["#dAd …"]`, both sizes; "Menu" also requests one). No `docs/v2/wash-3d.md` exists, so there is no per-game acceptance checklist; roadmap #7 (X4) and W4 were not done for this game. | F1, F2 |
| **camo-critter** | **PASS** | L1 hide + seek: 0 ad buttons (real taps following the tutorial hand, 93 % camo, real win). Seek: Hold still works ("Holding…"); ×2 hidden on first run, shown + `aria-pressed=true` on L2. Win → Next → `next_level` with no ad button on screen. Old save `{stars:[3,2,3],streak:2,sday}` → "Play Level 4", 8★, streak 2 kept. L4 pause helpers labelled "Watch ad" (reward works, "✓ +10 s added"). L4 Spotted #1: Second chance offered, Retry → **no** interstitial; Spotted #2: no offer, Retry → `retry`; L2 Spotted: no offer. 0 errors, both sizes. | Sticker collection deferred (doc says so) |
| **shout-hop** | **PASS** (phone L1 finish PARTIAL) | Desk, real keyboard: L1 finished on life 2 after a deliberate walk-off past flag 1; "Continue from flag" is free (0 ad calls). Fail card: "BEST TRY 46 %" (no empty voice tile), no ad button. Win 1: no offer → Next requests `next-level`; win 2: "Watch ad: 2× coins" → Next requests nothing. Old-format save (`sk/sd`, 3 levels) → streak 🔥2, 120 coins, 4 levels unlocked. Phone (CDP two-finger touch): walk, charge, ledge-stop and jumps verified (`touch2` probe: Pip held at x=7.05 for edge 7.0 while charging, then jumped), free continue verified, but my touch bot died twice and never finished L1; samples show the press arriving after Pip passed the edge (~0.7 s per poll under SwiftShader), not a game fault — **not proven either way**. | U1 |
| **snow-globe** | **PASS** | Fresh (real taps on the tutorial hand, both sizes): 3 doors give Candy Cane / Gift Box / Snowball Pile, dropped into the globe, **0 ad calls on Collect** (baseline: `next:advent` on every Collect, same script). Action row = Shake, Build only; "Watch ad: 2× cheer" sits in Goals. Migration from a **real baseline save** (two LA days, streak 2, doors 1–3, local-date keys) at 17:00 LA = 01:00 UTC: toast "Your 3 advent gifts are now in your globe!", `v:2`, UTC day keys, streak 2 kept, catch-up doors 4–10 opened with no ad calls, then "Next door opens in 22h 57m (04:00 PM your time)" == Daily label "22h 57m left". 24-door save + 20 plots (helpers): 24/24 pieces shown, no overlap seen from front/orbit views (cottage-heavy layout only). | Ship-date owner decision; overlap only spot-checked |
| **cat-cafe** | **PASS** | Fresh, both sizes: no modal after Play; first guest bubble with hand; hand order → pet → keep brewing → Menu; phone reached and bought the highlighted coffee upgrade with real taps (58 s wall); desktop did not reach 8 coins within my 60-tap budget (slow frame rate; pacing not judged). HUD never had an ad button. Old-format save (`streak:3,vday`, tut 3, away 2 h): streak 🔥3 kept; away modal "Watch ad: double offline / Collect" → Collect, 0 ad calls; Menu shows "Watch ad: 2× earnings"; boost reward → expansion modal closed within 90 s → **no** interstitial; 5 min later → `expansion` interstitial. Rush (real taps, ended with `endRush()`) → result with next goal, Daily done, 🔥4, no ad button, Back → 0 ad calls. | Size (O2); away/instant-upgrade placement (O5) |
| **lanternfall** | **PASS** | New player: biggest button `#bLearn` (23.8k px² vs 19.4k Ranked), no 0-streak / unranked chips; Ranked shows the confirm; Learn starts practice, `daily` untouched. Low HP (set by helper) + real move → potion pulses, toast "Press E" / "Tap the potion"; E / tap heals 8→23. Summary 1: XP card + next goal + "Watch ad: revive once"; Play again → 0 ad calls. Summary 2: no revive; Home → `run-end`. Migration from **real baseline saves** (ranked on 9 and 10 Dec, baseline streak 2): veteran title (Ranked biggest, no Learn), "Play today to keep your 🔥2", "Bronze · 1,000", ranked starts **without** the prompt, ranked finish → 🔥3 + "Mint lantern unlocked!" gift. Jam package identical (§4). | Home needs scroll (§5); perk-reroll owner decision (O4) |
| **postcard-planet** | **PASS** (honesty PARTIAL) | Real input both sizes (desk: held WASD to the booth + E; phone: held keys + tap on the action button): arrival max **1** toast at a time (3 messages in sequence); prompt after stamp "Stamp booth ✓"; next-stop "Big Ben · 341 km" → Fly → London, 0 ad calls; passport "1/43 landmarks · 2 countries · Silver in 3 more stamps" matches HUD (1 / 2). Mystery: 1 clue, "×1.5", reveal → 2 clues "×1", no ad button (baseline showed 3 clues + "Watch ad: reveal one more mystery clue"), real globe tap + Lock in → "🔎 2 clues used · score ×1" + next goal, 0 ad calls. Baseline-made save with today's mystery played → v2 title "Done ✓", result re-opens unchanged (no clue line). | F4 (content.json claim) |

## 2. FAILs, by severity

1. **F1 (high, CrazyGames/AdSense placement) wash-3d: rewarded button on an active gameplay screen.** "▶ Watch ad: turbo
   nozzle for this job" stays on the HUD while spraying (both sizes). The roadmap guardrail ("rewarded buttons not on
   active gameplay screens"; Wash "no ads during spraying") and roadmap #7/W4 name exactly this; v2 did not change it.
   Evidence: `logs/wash-3d-oldsave-{desk,mob}.json` (`hud_ad_buttons_while_spraying`), `shots/wash-3d/oldsave-desk-02-spraying.png`.
2. **F2 (high, CrazyGames "not both") wash-3d: rewarded offer + interstitial from the same result screen.** The job
   result shows "▶ Watch ad: 2× coins"; "Next job ▶" calls `Ads.interstitial('next-job')` (and "Menu" calls
   `interstitial('menu')`) unconditionally. Logged: `{"t":"inter","n":"next-job","screenAdBtns":["#dAd ▶ Watch ad: 2× coins"]}`.
   Both issues pre-date v2 (not regressions) but v2 claims ad clean-up across the catalogue and wash-3d was skipped.
3. **F3 (low) jam/itch packages of the 5 non-frozen games ship an unused `_shared/cloudsave.js`.** It contains
   CrazyGames SDK Data-module code (`window.CrazyGames.SDK`), is never imported or requested (network logs), and has
   no ad code or "Watch ad" text. SHARED_KIT says cloudsave ships to "CrazyGames (when approved)" only. The frozen
   jam entries are not affected. Fix: skip `cloudsave.js` for `jam`/`itch` in `build_portal.py`.
4. **F4 (low, honesty) postcard-planet `content.json` FAQ/description still says "Optional rewarded ads can … reveal
   an extra mystery clue".** True for the frozen jam build only; the v2 website/CrazyGames builds removed that ad.
   `README.md` line 27–28 also still lists `mystery-clue` without saying it is jam-only (line 42 does say it).

## 3. UNVERIFIED (could not be shown here)
- U1 Shout Hop level 1 finished with real touch on a phone-sized viewport (see table; emulation latency).
- Real SDK behaviour (CrazyGames midgame mapping/frequency, AdSense fill), real devices/GPUs, real pacing
  (cat-café first upgrade time on desktop, Camo seek length, Wash job length), voice mode, live leaderboard API,
  `cloudsave.js` against the real CrazyGames SDK (not wired anyway).
- Snow Globe decoration overlap was only spot-checked (one cottage-heavy full layout + 24 doors; 24/24 shown).
- `metrics.js` "off": proven by the constant `METRICS_ENABLED = false`, the server kill switch in `functions/api/ev.js`
  (`env.METRICS !== 'on'` → 204), the portal stub, unit tests, and **0 requests to `/api/ev` or any CrazyGames host in
  all 33 game runs**. My local runs were over http, which the client also blocks, so the browser part alone would not
  prove the constant; the constant does.

## 4. Jam freeze (lanternfall, postcard-planet) — PASS
`python3 tools/portal/build_portal.py jam` (exit 0), then every file in `dist/jam-<g>.zip` compared by SHA-256 with
`src/static/dist/jam-<g>.zip`: lanternfall 12/12 files identical, postcard-planet 65/65 identical, no extra or missing
files (`logs/jam_freeze.json`). Frozen zips unchanged vs git (`git status` clean for `src/static/dist`); SHA-256
lanternfall `216d7c2a…ffa6`, postcard-planet `453063a6…92b0`. Zip-container hashes differ only because of zip
timestamps. Jam builds of all 7: no "Watch ad", no AdSense, no CrazyGames SDK script (grep of `dist/jam/*`, excluding
vendor; only F3's dead file mentions the SDK).

## 5. Regressions, layout and console
- Core loop works in every game at both sizes (see §1). **0 console errors and 0 console warnings in all 33 runs**
  (v2 and baseline). Separate SwiftShader notes: 4 × "GL Driver Message (OpenGL, Performance …)" per page load in
  every game, identical in the baseline runs.
- Result screens where a key button is below the fold (scroll needed):
  - lanternfall summary at 1280x720 with the revive offer: **Home** bottom 768 px; phone ranked summary: **Home** 873 px (of 844).
  - cat-cafe Rush result at 1280x720: **Back to café** (primary) 745 px (`shots/cat-cafe/oldsave-desk-06-rush-result.png`); phone fine.
  - snow-globe Catch result at 1280x720: Leaders / Share 731 px (Play again / Village visible); phone fine.
  - camo win, shout end card, wash result, postcard mystery result: all buttons in view at both sizes.
- Visual: nothing broken in the screenshots looked at. Cosmetic: shout-hop fail card shows BEST TRY and PROGRESS with
  the same % on a first attempt; wash next-goal shows "120 / 120" when coins exceed the cost (capped, by design).

## 6. Shared kit
- `node --test tests/shared/*.test.mjs`: **37/37 pass** (`logs/node-tests.tap`).
- Fake clock, game 1 **snow-globe** (`logs/snow-globe-clock-desk.json`; kit seeded at n=6, stated): 23:58:30 UTC label
  "Not played yet · 1m left" → door collected → 🔥7 + "❄️ Streak freeze earned" (freezes 1) → 00:00:05 UTC: label
  "Not played yet · 23h 59m left", day 20798 → play → 8 → skip 12 Dec → 13 Dec title "🔥8 · ❄️1", play → 9, freezes 0,
  `used:[20799]` → skip 14–15 Dec → play 16 Dec → n=1, **best 9 kept**, milestones 3/7 kept. All as specified.
- Fake clock, game 2 **cat-cafe** (live session, no reload): first order served 23:57 UTC → n=1; clock to 00:00:20 →
  label flips to "Not played yet · 23h 59m left", `playedToday:false`; one more served order → n=2 (both sizes).
- Old-save migration built from the **baseline commit** (real play in the old build, localStorage exported, loaded in
  v2): **snow-globe** (America/Los_Angeles, local-date keys → UTC, 3 doors credited, streak 2) and **lanternfall**
  (baseline ranked runs on two days → v2 streak 2, veteran title). Also postcard-planet (baseline mystery result
  re-opens). Constructed baseline-schema saves for camo, shout-hop, cat-cafe, wash-3d loaded with streaks kept.

## 7. Ad compliance summary (CrazyGames + AdSense H5)
| Rule | Result |
|---|---|
| No ad button during active gameplay | PASS for 6 games; **FAIL wash-3d (F1)**. Borderline, owner: lanternfall perk-reroll rewarded inside the mid-run level-up modal; postcard "first-class flight" on the destination card (globe screen); cat-cafe "instant upgrade" in the Menu sheet while the café keeps running. |
| Rewarded opt-in and labelled "Watch ad" | PASS: every `Ads.reward` call site has a "▶ Watch ad: …" button (grep, all 7); rewards only on tap. |
| Never rewarded offer + interstitial from the same screen | PASS camo, shout-hop, snow-globe, cat-cafe (+90 s guard), lanternfall, postcard (logged per screen). **FAIL wash-3d (F2)**. |
| Revive / second chance not on every death | PASS camo (once per level per session, L4+), lanternfall (once per session), shout-hop (no fail-screen ad). |
| Jam builds: no ad text / SDK | PASS (§4), with F3's unused file. |

## 8. Portal
`python3 tools/portal/build_portal.py` exit 0 (`logs/build_default.log`); `python3 tools/portal/test_portal.py jam,crazygames
postcard-planet,camo-critter,shout-hop,wash-3d,snow-globe,cat-cafe,lanternfall` exit 0, **14/14** title → playing
(postcard → globe), 0 errors; only external requests: CrazyGames SDK (crazygames target) and `api/pp/places`
(postcard, pre-existing) (`logs/test_portal.log`). Nothing copied to `src/static/dist`.

## 9. Honesty, privacy, network
- Privacy policy page, `LICENSES.md` / AI disclosures of the 7 games, `site.json` and `listings.json`: unchanged vs
  baseline (git diff empty for these paths). Leaderboard IP notice still shown next to nickname fields (seen on the
  shout, snow, cat, lanternfall and postcard result screens; camo's is behind its nickname button, not opened). Shout Hop's "never recorded or uploaded" untouched.
- READMEs updated for v2 and match what I saw, except F4. `content.json` claims checked by grep: only F4 is stale.
- Network: in all runs the only non-local requests were the three.js CDN (served locally) and the AdSense script tag
  (stubbed; pre-existing on the website build); `/api/**` calls were leaderboard/places only. No `/api/ev`, no
  CrazyGames host. `cloudsave.js` is imported by no game and not wired in `build_portal.py`.

## 10. Code size vs the 90 KB guideline (owner decides how to count)
| Game | JS base → v2 (bytes) | JS+CSS+HTML base → v2 | vs 92,160 B |
|---|---|---|---|
| wash-3d | 67,490 → 69,145 | 90,956 → 92,890 | JS under; all-in over by 730 B |
| camo-critter | 71,104 → 75,933 | 92,679 → 99,365 | JS under; all-in over |
| shout-hop | 66,078 → 72,161 | 93,200 → 99,938 | JS under; all-in over |
| snow-globe | 73,201 → 86,557 | 92,032 → 106,732 | JS 94 % of budget; all-in over |
| cat-cafe | 72,837 → 76,139 | 91,991 → 96,131 | JS under; all-in over |
| lanternfall (140 KB budget) | 106,754 → 113,307 | 128,682 → 136,366 | under 140 KB |
| postcard-planet | 162,606 → 170,444 (+158,581 landmarks) | 197,299 → 206,526 | over (was already over at baseline) |
Shared modules (not counted per game): daily.js 15,502, nextgoal.js 8,781, metrics.js 5,473, cloudsave.js 4,903 B.

## 11. Owner decisions
- O1 Fix wash-3d F1/F2 before any CrazyGames submission of v2 (move turbo to the job card per W4; one ad type on the result).
- O2 Size budget: how to count (JS only vs JS+CSS+HTML); five games are over 90 KiB if CSS+HTML count.
- O3 Snow Globe advent: ship before ~15 Dec or hold; Snow Globe JS is at 94 % of budget.
- O4 Lanternfall perk-reroll rewarded inside the mid-run level-up modal (pause modal, opt-in) — accept or move.
- O5 Borderline placements: postcard first-class flight card, cat-cafe instant upgrade/away double — accept or move.
- O6 Postcard v2 removed the rewarded 4th clue (deviation from the roadmap's "stays opt-in"); fix F4 text accordingly.
- O7 Streak meaning changes (camo: daily wins → any level win; snow/cat/postcard: visits → plays) need changelog lines.
- O8 Milestones left unclaimed (snow, cat, postcard, wash) until cosmetics exist; metrics/cloud save stay off pending privacy text.
