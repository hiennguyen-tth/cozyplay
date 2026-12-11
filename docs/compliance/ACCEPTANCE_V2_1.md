# Independent acceptance review: CozyPlay v2.1 (branch `v2.1`, HEAD 085aace)

Reviewer: independent acceptance agent (did not write this code). Date: 2026-12-10/11.
Baseline: 23e112a (+ the snail-knight S3 hotfix `opts:[],busy:0,t:0`, which is part of the v2.1 diff).
Rule followed: builder logs in `dist/qc/v2.1/final2/` were NOT used as evidence. Every result below was produced by a
command I ran. My scripts and logs: `dist/qc/v2.1/acceptance/` (scripts/, logs/, suites/; screenshots and result JSON in feat/, cg/, web_ads/; 68 MB, gitignored, not committed). Status: complete.

Note on evidence continuity: a server restart wiped my first session's `/tmp` evidence after ~46 min. Everything listed
here was re-run after the restarts; nothing is pending. During session 1 my re-run of the builder's
v2.1 desk suites wrote into the builder's own evidence folders under `dist/qc/v2.1/<game>/` (overwriting some builder
screenshots/results there; `final2/` logs were not touched).

## Verdict

**Not accepted as-is: 1 FAIL (F1, Medium).** Every other item passes. Jam freeze: byte-identical. Builds: all exit 0.
Regressions: 0 failures in 40 suite runs plus my own checks. F1 is a deliberate design choice in the ad adapters (a
failed ad turns rewarded buttons into free "🎁 Bonus" rewards). It breaks the review rule "no reward unless adFinished"
and CrazyGames' "on adError do NOT reward". Fix it, or get the owner's and CrazyGames' explicit sign-off, before the
CrazyGames submission. O1/O2 are cheap to fix at the same time.

## Evidence table

| # | Item | Verdict | Severity | Evidence |
|---|---|---|---|---|
| 1 | Builds: `build.py`, `build_portal.py` default / itch / `crazygames jam --games` 4 new games / jam 2 | **PASS** | - | `logs/builds_exit.txt` (all exit 0) |
| 2 | Jam freeze (Lanternfall, Postcard Planet) | **PASS** | - | `logs/jam_freeze.json`, `scripts/jamcmp.py` |
| 3a | CG: reward granted only after `adFinished` (while the label says "▶ Watch ad") | **PASS** | - | `cg/*/result-rewards.json` (camo, wash, snail, postcard; real clicks; the mock samples the reward state AT the adFinished call: unchanged) |
| 3b | CG: `adError` grants nothing for that tap | **PASS** | - | same |
| 3c | CG: "no reward is ever granted unless adFinished fired" | **FAIL** | Medium (policy / revenue) | F1 below; 4/4 games + midgame path |
| 3d | CG: loadingStart before loadingStop; no doubled gameplayStart/Stop | **PASS** | - | every CG run (sequence check in `scripts/cgh.py`) |
| 3e | CG: no midgame on navigation (Home/Menu/Quit/Back/Levels) | **PASS** | - | `cg/*/result-nav.json` (Lanternfall, Inkfog, OYD, Snail, Shout Hop, real clicks) + static review of every `Ads.interstitial` call site |
| 3f | Website `_shared/ads.js` follows the same rule | **PASS (same rule)** / FAIL vs 3c | Medium | `web_ads/result.json`; same F1 pattern (no-fill / silent ad -> next tap free) |
| 4a | Camo: new player lands in Level 1; sticker album; Weekly Remix; pre-v2.1 save kept (title, stars, skin) | **PASS** | - | `feat/camo*/result-{desk,mob}.json` (website build, real clicks/taps, 0 console errors) |
| 4b | Wash: Clean shelf (pre-v2.1 save: 3/23, 3 real thumbnails, coins/upgrades kept) | **PASS** | - | `feat/wash-shelf/` |
| 4c | Postcard: Weekly Quest on title + passport; continent set turns gold in passport ("★ Set complete · Reef hat") | **PASS** | - | `feat/postcard/`. FAKED: stamps for all Oceania landmarks but Milford Sound written into the save; Milford reached by real search + Fly and stamped by a real booth click |
| 4d | Snail: S3 loot cards close by their own timer with no input; Weekly Pilgrimage started by real clicks, reload mid-trip -> "Pilgrimage in progress", resume = same log and treasure | **PASS** | - | `feat/snail/result-{desk,mob}.json` (2 unscripted loot cards per size closed in 3-7 s wall at timeScale 3; `?debug=1` used only for `timeScale`). Shrine reached for real: builder's `e2e_snail_pilgrim` re-run by me, desk + mob 13/13 each ("Sleeping Stone", paint earned) |
| 4e | Streak rewards (Snow Globe trims): 2 -> 3 days by a real Collect click unlocks Silver; picking it recolours; kept after reload | **PASS** | - | `feat/snow-streak/`. FAKED: Playwright clock 2026-12-09 10:45:30 UTC + daily-kit save seeded with n=2, last=8 Dec. Cat/Postcard/Wash streak rewards: builder suites re-run by me (item 5) |
| 4f | OYD AZERTY: browser-level key events with AZERTY key/code pairs: Q(KeyA)/D turn, Z(KeyW)/S aim; A(KeyQ)/W(KeyZ) ignored; arrows still work | **PASS** | - | `feat/oyd-azerty/` (CDP Input.dispatchKeyEvent) |
| 4g | OYD portrait size: 10 cm mug 23.8 px -> 30.9 px at 390x844 (+30 %), table top fully on screen; 1280x720 and 907x510 unchanged | **PASS** | - | `oyd/cam_result.json` (baseline 23e112a vs v2.1 `fitCamera`, computed in node with three.js) |
| 4h | Inkfog: HUD + tooltip "Island mapped", results first row "🗺 Island mapped: X%" equals HUD; reached by real sailing + Pause > End | **PASS** | - | `feat/inkfog/` |
| 4i | Snail: no duplicate forks (own generator check on REAL walked roads) | **PASS** | - | `forks/result.json`: 128,960 forks main+daily, 0 duplicates (baseline: 1,481 on the same roads); 3,000 roads identical to baseline up to the first baseline duplicate; 500 pilgrimage weeks, 1,977 forks, 0 duplicates, deterministic |
| 4j | Result layouts (no scroll for key buttons, 1280x720 + 390x844): Lanternfall quit + death summary (incl. revive), Cat Café Rush result, Snow Globe Catch result | **PASS** | - | `feat/layout-*/` (Rush 60 s and Catch 30 s timers ran out for real; Lanternfall death via the named helper `__game.debugDie()`). First desk try timed out in MY harness (round still running at SwiftShader speed, screenshots kept: `logs/f_layouts_desk_try1_harness_timeout.log`); re-run with a longer wait passed |
| 5a | Regression suites re-run by me on HEAD 085aace (40 runs, all exit 0, 0 FAIL lines) | **PASS** | - | `suites/summary.txt` + one log per run. Numbers below |
| 5b | Main loop of all 11 games on the website build (`public/`), real clicks/taps + keys, 1280x720 and 390x844 | **PASS** | - | `feat/smoke-*/result-{desk,mob}.json`: 22/22 reached a playing state, 22/22 with 0 console errors/warnings |
| 6 | Code review 23e112a..v2.1: storage migration, offline play, debug flags, navigation ads | **PASS** with observations O1-O5 | Low | see Code review section; F1 is the only blocking issue |

## Item 5: regression numbers (run by me, `dist/qc/v2.1/acceptance/suites/`)

| Suite | Result |
|---|---|
| `node --test tests/shared/daily.test.mjs tests/shared/metrics.test.mjs` | 37/37 pass |
| `tests/v2.1/snail_pilgrim_sim.mjs` / `snail_forks.mjs` | "all pilgrimage checks passed" / 30,000 forks, 0 duplicates |
| tests/v2.1 e2e, desk + mob (PASS lines each) | camo 31+31, wash 21+21, postcard 22+22, snow 12+12, cat 14+14, lanternfall layout 11+11, OYD portrait 3+3, inkfog map 6+6, snail pilgrimage 13+13 (shrine reached on both) |
| `e2e_snail_idle.py mob 420` | 4/4 |
| tests/shared e2e, desk + mob | snow 26+26, cat 30+30, postcard 29+29, camo 33+33, shout-hop 28+28, lanternfall 29+29, wash3d 35+35 |
| CrazyGames suites | cg_smoke 11/11, cg_camo 33/33, cg_shout 10/10, cg_oyd 13/13 |
| Total | 40 runs, all exit 0, 757 PASS lines, 0 FAIL lines, 0 console errors reported |

Caveats on the builder's tests (why I added my own checks): they serve `src/games` rather than the built site, and they
end some rounds with named helpers (`debugWin`, `debugDie`, `debugCleanAll`, `endRush`). The builder's `cg_camo` treats
the F1 behaviour ("second tap on the Bonus button grants +10 s without an ad request") as a PASS. Its fork test calls
`makeFork` on fresh states only; mine walks real roads.

## FAILs (with repro)

### F1 (Medium: CrazyGames policy risk + rewarded revenue): a failed ad turns every rewarded button into a free reward for the rest of the session
The spec for this review says "no reward is ever granted unless adFinished fired". v2.1 deliberately grants rewards without
an ad after any ad failure:
- `tools/portal/ads-crazygames.js`: `reward()` on `adError` sets `adsOk = false` and relabels every "▶ Watch ad: …" to
  "🎁 Bonus: …"; from then on `reward()` returns `true` with no `requestAd` at all (`log.push('bonus:no-ad'); return true`).
  `interstitial()` does the same on a midgame failure, so ONE unfilled midgame (common: no-fill, rate limit) makes every
  rewarded offer in the session free.
- `src/games/_shared/ads.js` (website): same pattern (`noFill = true` after a not-viewed / silent reward break, never reset).
- `src/games/inkfog-isles/game.js` lamp-out card even tells the player: "No ad could be shown. Tap again: the refill is
  now a free bonus."
CrazyGames' ad requirements say: "When our rewarded ad returns with an `adError` callback, do NOT reward the player"
(docs.crazygames.com/requirements/ads, fetched 2026-12-10). The honest relabel avoids a misleading "Watch ad" label, but
the effect is that an ad error is followed by the same reward for free one tap later. The "no SDK / local / adblock /
Basic Launch from the start" case (label "🎁 Bonus" from the first frame, never claims an ad) is a separate product
decision and is not counted as a failure here.
Repro (all with real clicks, reviewer mock SDK in `scripts/cgh.py`, `?m=error`):
1. `python3 tools/portal/build_portal.py crazygames`; `python3 dist/qc/v2.1/acceptance/scripts/cg_rewards.py camo`
   (also `wash`, `snail`, `postcard`).
2. Camo: returning save, Play, P, tap "▶ Watch ad: +10 s hiding time" -> mock answers adError -> time unchanged (correct);
   label is now "🎁 Bonus"; tap again -> +10 s with zero SDK calls.
3. Midgame path: lose a level twice, real Retry -> `requestAd:midgame` -> adError; pause -> the +10 s button is already
   "🎁 Bonus" and grants with no ad.
4. Website: `scripts/web_ads.py` (AdSense mock `nofill` / `silent`): same.
Evidence: `cg/{camo-critter,wash-3d,snail-knight,postcard-planet}/result-rewards.json`, `web_ads/result.json`.
Suggested fix (owner's call): keep "Watch ad" -> on adError grant nothing and show "No ad available right now"
(button disabled for a while, or hidden), do not flip `adsOk` on a midgame failure, and drop the Inkfog "free bonus" toast.
If the owner prefers the current "Bonus" behaviour, get written confirmation from CrazyGames first.

## Observations (not counted as FAIL)
- O1 (Low, code smell): `camo-critter/game.js` `stkUI()`: `show('stkPill',on);// hidden during the first-level tutorialif(!on)return;`
  the `if(!on)return;` guard was swallowed into the comment. Harmless today (the pill is hidden, the rest only sets its
  text/class), but it is dead code that looks live.
- O2 (Low, text): Snail Knight pause menu on the Weekly Pilgrimage says "Leave the Daily Road (progress is kept)"
  (`isTrip()` reuses the Daily label).
- O3 (Low): Camo's "new player lands in Level 1" condition (`!save.tut && !totalStars() && !save.stk.length`) also
  catches existing players who only ever played the Daily (tutorial never finished, no level stars). They now boot into
  Level 1 instead of the title; nothing is lost (Pause > Quit).
- O4 (Low): the S4 fork fix changes the signs of a fork only where the baseline offered a duplicate (verified: 3,000
  roads identical up to that point). A Daily/Pilgrimage run that is in progress at deploy time and has such a fork ahead
  would replay differently after reload. Edge case for the day of deploy.
- O5 (Info, pre-existing): pause menus do not send `gameplayStop` (it is sent when the run ends). Not required by the
  CrazyGames ad-requirements text I read; noted only. `__game.debug*` helpers ship in production builds; they already
  existed at 23e112a (no NEW debug helper or flag in this diff; Snail `DEBUG` is gated to localhost + `?debug=1` and off
  in CZ builds). The CG adapter keeps a QA call log in `window.__czLog` (harmless).

## Code review of 23e112a..v2.1 (src/, tools/, tests/)
- localStorage migration: every new field is added with a default via `Object.assign`/spread over the loaded save
  (camo `stk/coat/wk/rib/stHint`, wash `stars/sty/gift`, snow `trims/trim`, cat `acc/accs`, postcard `gift/wq/wqr`
  (+ `Array.isArray` guard), snail `pil/paints/paint`). No key renamed, no `removeItem`/`clear` added (the only
  `removeItem` in the diff is Wash's existing, confirmed Reset button). Verified in the browser with pre-v2.1 saves for
  Camo and Wash (my checks) and Cat/Snow/Postcard/Lanternfall/Shout Hop/Camo/Wash (builder suites re-run by me).
- Offline: no new `fetch`, URL, beacon, socket or dynamic import in the diff. With the CG SDK or AdSense unreachable the
  adapters resolve to "no ads" and the games keep running (CG `CZ_INIT` resolves false; website ad API never ready).
- Navigation midgames removed as claimed: Camo Levels, Lanternfall Home (v2 override), Inkfog Home, OYD Menu, Wash Menu,
  Snail Daily/Pilgrimage Home, Postcard "Back to globe" (jam build keeps its frozen behaviour). Remaining
  `interstitial` call sites are Next / Retry / Play again / level-up continue / Cat expansion celebration close.
- Jam gating: the Postcard `/*<jam>…</jam>*/` swap and Lanternfall v2 blocks leave the jam packages byte-identical (item 2).
- No leftover debug flags or console logging added.

## Re-review (c45aaf8)

Scope: the builder's fix commit c45aaf8 (F1, O1, O2; 9 files) on top of 53136a9, main tree, HEAD c45aaf8. My evidence:
`dist/qc/v2.1/acceptance/rereview/` (pre-fix results kept in `cg_085aace/`, `web_ads_085aace/`). Status: complete.

| # | Item | Verdict | Evidence |
|---|---|---|---|
| R1 | Builds (build.py; build_portal default / itch / new 4 / jam 2) | **PASS** (all exit 0) | `rereview/logs/builds_exit.txt` |
| R2 | Jam freeze (my `jamcmp.py`): Lanternfall 12/12, Postcard Planet 65/65 identical; frozen zips match AUDIT_REPORT SHA-256 | **PASS** | `rereview/logs/jam_freeze.json` |
| R3 | My UNCHANGED `cg_rewards.py` (camo, wash, snail, postcard): reward only after adFinished; adError grants nothing; the next tap after an adError grants nothing (label stays "▶ Watch ad", no SDK call); after a real unfilled midgame (Camo Retry) the rewarded tap makes a real ad request and grants nothing on its error | **PASS** (F1 closed on CrazyGames builds: 26/26 checks, previously 5 FAIL) | `rereview/cg_c45aaf8/*/result-rewards.json`, `rereview/logs/cg_rewards_*.log` |
| R4 | My UNCHANGED `web_ads.py` (website `_shared/ads.js`, AdSense mock): Bonus only when the API is never ready; viewed -> reward after adViewed + adBreakDone; dismissed / no-fill / silent -> nothing, and the next tap also nothing ("▶ Watch ad" kept) | **PASS** 7/7 (previously 2 FAIL) | `rereview/web_ads_c45aaf8/result.json` |
| R5 | 30 s hold, real clicks (new `scripts/cooldown.py` camo + wash, `web_cooldown.py` snail website): adError -> label unchanged, status line "No ad available right now. Try again later.", button disabled (also after the game re-renders it: Camo pause reopened, Wash else-branch re-enable, Snail offer reopened); tap on it = no SDK call, no reward; unfilled midgame changes nothing; after the hold the next tap makes a REAL ad request and rewards only from adFinished / adViewed | **PASS** | `rereview/logs/cooldown_*.log`, `web_cooldown.log`. The 3 "enabled after 30 s" FAIL lines in those logs are MY timing error (I waited 31.5 s from before the tap; the hold starts at adError). Measured with `scripts/hold_measure.py`: hold = 30.65 s after adError (`rereview/logs/hold_measure.log`); the following tap went through in all 3 runs |
| R6 | O1 (Camo sticker pill guard) and O2 (Snail pause label) with real input, both sizes | **PASS** | `feat/o1-camo/`, `feat/o2-snail/` ("Leave the Pilgrimage (progress is kept)" / "Leave the Daily Road (progress is kept)" / "Home"; pill shown while hiding, hidden in seek) |
| R7 | Builder's own fix tests (`cg_camo.py`, `web_ads.py`, `e2e_snail_pilgrim.py` diffs) | Reviewed: the edits make the checks stricter (old "second tap grants the bonus" assertion replaced by "grants nothing, then a real ad request after 30 s"); nothing was weakened | `git show c45aaf8 -- tests/` |
| R8 | `bash tests/v2.1/regress.sh` exactly as committed (16 runs) | 15/16 exit 0 (v21 camo/wash/cat x2, shared snow/cat/postcard/camo x2, wash3d x2). **`v21_snail_idle_mob` (240 s) exit 1**: precondition "at least one non-scripted loot card appeared while idle" FAILED (0 loot cards dropped in 240 s from a fresh random save); its behaviour checks passed (no card stuck, knight kept riding). Not a product defect: see R9 | `rereview/suites/regress_logs/`, `regress_sh.out` |
| R9 | All other suites on c45aaf8 (my chain2, 24 runs): node 37/37; snail sims pass (30,000 forks, 0 dup); v21 e2e desk+mob: postcard 22+22, snow 12+12, lantern layout 11+11, OYD portrait 3+3, inkfog map 6+6, snail pilgrimage 16+16 (now incl. the O2 pause label, shrine reached); shared shout-hop 28+28, lanternfall 29+29; cg_smoke 11, cg_camo 35, cg_shout 10, cg_oyd 13, web_ads 7 | **PASS** (24/24 exit 0, 0 FAIL lines) | `rereview/suites/summary.txt` |
| R10 | Snail idle (`e2e_snail_idle.py mob 420`, the duration used in the original final run) on c45aaf8 | **PASS** 4/4 (1 unscripted loot card, auto-closed in 4.1 s wall) | `rereview/logs/snail_idle_mob_420.log` |
| R11 | My `f_snail.py desk` re-run on c45aaf8 | 2 FAIL lines, **both investigated, not product defects**: (a) only 1 unscripted loot card dropped in the 900 s window (that one auto-closed in 7.2 s); (b) one resume check stayed on the title after the click on Weekly Pilgrimage. Focused repro with the same steps (600 s main ride, Home, Pilgrimage, 3 choices, reload, real click): resumed in 2 s with the same log 3 / treasure 47 (`rereview/logs/snail_resume_repro_desk_600.log`). Builder pilgrimage test (reload + resume) passes desk + mob on c45aaf8 (R9); c45aaf8 changes only the pause label in Snail. Classed as a harness timing flake; logs kept (`rereview/logs/f_snail_desk.log`, `rereview/snail_c45aaf8/`) | see cell |

### Is "no reward + 30 s disabled + then a real new ad request" compliant and honest?
Yes, in my judgement. CrazyGames requirements/ads (fetched 2026-12-10):
- "When our rewarded ad returns with an adError callback, do NOT reward the player." The fix grants nothing on adError
  (R3, R5). No later tap is free either: every reward after the hold comes only from adFinished.
- "When there is no ad available encourage the players to try again later." It shows "No ad available right now. Try again
  later.". This is a non-blocking status line (`pointer-events:none`), not a popup ("Do not use popups").
- "Do not keep the rewarded ads clickable but without effect." The buttons are disabled for the hold. Taps that still
  reach `reward()` get the message and no request. A Wash button re-enabled by the game for ~0.37 s still grants nothing
  (`reward()` checks the hold time itself).
- After 30 s a new tap makes a genuine new `requestAd`. That is a fresh opt-in ad request, not a retry loop. A failed midgame no longer affects rewards.
- Honest labels: "▶ Watch ad" stays only while ads can actually be requested. "🎁 Bonus" (granted without an ad) appears
  only when no usable SDK / ad API exists from the start (local, SDK blocked, adblock, API never ready). CrazyGames
  forbids penalising adblock users, so this is acceptable. It is a documented product decision, not reached through an ad error.
- Low suggestion (not a FAIL): after the 3 s status line fades, a disabled button shows no reason. CrazyGames suggests
  "a timer on the ad request button" for rate limits. A countdown or "try again soon" on the held button would be clearer.

### Re-review verdict (c45aaf8)
**F1: fixed and verified (PASS). O1: fixed (PASS). O2: fixed (PASS).** Jam freeze still byte-identical. Builds all exit 0.
Regression on c45aaf8: `regress.sh` 15/16 exit 0. The one exit-1 (`v21_snail_idle_mob`, 240 s) is a precondition
failure: no loot card dropped in 240 s. It passes 4/4 at 420 s (R10), and S3 auto-close is also covered by R11(a). The 24 other
suites run 24/24, 0 FAIL lines (R9). **v2.1 at c45aaf8 is accepted.** One Low suggestion remains (countdown on held
buttons). Observations O3-O5 from the first review are unchanged and not blocking.
