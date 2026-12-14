# Independent acceptance review: GameDistribution (gd) target

Reviewer: independent QC (did not write the gd target). Branch `gd-target` (f871d2a, e98822d on top of v2.1 362bb81).
Evidence: `dist/qc/gd/review/` (my own scripts in `dist/qc/gd/review/scripts/`, my own mock SDK in `scripts/rlib.py`,
my own logs/screenshots). The builder's tests and `tests/gd/gdlib.py` were NOT reused. All runtime tests run against
the files extracted from MY rebuilt zips (`dist/qc/gd/review/unz/<slug>/`), i.e. exactly what would be uploaded.

Status: first review NOT ACCEPTED (F1, F2); re-review of 8563be8 ACCEPTED - see "Re-review (8563be8)" at the end.

| # | Item | Result | Severity |
|---|---|---|---|
| 0 | Rebuild matches builder zips | PASS | - |
| 1 | Zip structure, gameId, SDK once, static scan | PASS (with notes) | notes LOW |
| 2 | Runtime: network, pre-roll, midgame, rewarded, pause/mute, Inkfog | FAIL (F1 pre-roll missing on 4 start paths); rest PASS | MEDIUM |
| 3 | Removed features unreachable, local bests | FAIL (F2 "global race" visible in Wash 3D; F2b LOW wording) | MEDIUM |
| 4 | Cross-origin iframe scaling, English | PASS | - |
| 5 | Thumbnails + meta.json | PASS | - |
| 6 | Other targets unchanged vs v2.1, jam_freeze | PASS | - |
| 7 | Code review v2.1..gd-target | FAIL (root causes of F1/F2; weak builder checks) | MEDIUM |

## 0. Rebuild - PASS
`python3 tools/portal/build_portal.py gd` (4 s, log `rebuild_gd.log`). Builder zips saved first to `builder_zips/`,
mine in `rebuilt_zips/`. All 11 zips: identical file lists and identical SHA-256 of every entry (`zip_compare.txt`).

## 1. Zip structure / gameId / SDK / static scan - PASS (notes)
`item1_structure.txt`: every zip has `index.html` at the root; `gameId` in `GD_OPTIONS` equals `tools/portal/gd_ids.json`
for all 11 slugs; exactly one reference to `main.min.js` in all text files of each zip; `GD_OPTIONS` is defined before the
SDK loader and before the game modules; no absolute `/` paths. At runtime exactly one `script[src*=main.min.js]` exists
(checked in every pre-roll run, item 2).

Own scanner (`scripts/scan.py`, results `scan/<slug>.txt|json`; patterns: any `scheme://`, protocol-relative hosts,
`www.`, bare domains, `fetch(`, XMLHttpRequest, sendBeacon, WebSocket, EventSource, window.open, location assignment,
top/parent.location, `<a href`, `href=`, mailto/tel, e-mail addresses, navigator.share/clipboard, workers, postMessage,
document.cookie/referrer, brand/ad/analytics/social tokens, getUserMedia, geolocation, device ids). Every hit explained:

| Hit | Where | Explanation |
|---|---|---|
| `https://html5.api.gamedistribution.com/main.min.js` | index.html (x1 per zip) | the GD SDK loader - required |
| `http://www.w3.org/1999/xhtml`, `/2000/svg` | three.core.js, style.css (cat-cafe, postcard), wrap game.js | XML namespace identifiers for createElementNS / SVG data-URIs; never requested |
| `fetch(` x3 | vendor/three/build/three.core.js | three.js FileLoader / ImageBitmapLoader; only used with relative/blob URLs by the games (runtime network log in item 2 shows no foreign request) |
| `location =` | three.module.js | GLSL `layout(location = 0)` shader text, not `window.location` |
| `navigator.userAgent` | three.js, GLTFLoader | browser feature detection (Safari/Firefox workarounds); nothing stored or sent |
| `href=` | all index.html `<link rel=stylesheet href=style.css>`; shout-hop `<use href="#i-...">` (SVG sprite fragments); inkfog/postcard `a.href=URL.createObjectURL(blob)` + `download` (local PNG save of the map/postcard image); postcard `<textPath href="#id">` | no outgoing links |
| `navigator.share` / `clipboard.writeText` | game.js of all 11 | share code left as dead code; buttons carry `data-share` (hidden by the gd CSS) and/or the function returns on `window.CZ_PORTAL`; share URL constants are `''`. Verified unreachable at runtime (item 3, `__bad` recorder stays empty) |
| `cozyplay.` | game.js / daily.js / leaderboard.js | localStorage key prefixes (`cozyplay.<slug>`), not visible |
| `CozyPlay` | daily.js default share-card title; snail-knight credits "Snail Knight by CozyPlay · Made with AI assistance (Claude)"; wrap credits "Gift-Wrap the Moon by CozyPlay · ..." | credit lines only (one line inside How-to/Settings) - not excessive branding |
| `privacy` | `privacyNote(){return""}` in the local leaderboard and its (dead) call sites | renders nothing |
| `getUserMedia` | shout-hop audio.js | microphone for the "Play with voice" mode; analysed locally, no network code exists in the package (see item 2 network log). Tap mode is offered next to it |
| `randomUUID` | postcard-planet game.js `S.pid` | **note N1 (LOW)**: the gd build still creates and stores a random per-device id (`S.pid`, localStorage `cozyplay.postcard-planet`). It is only passed to the API stub (no network), so nothing is collected, but README says "no device id"; harmless dead identifier |
| `t.co`, `e.ly`, `.xyz` | minified identifiers (`t.color`, `...e.ly`, `v.xyz`) | false positives of the domain pattern |

No `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `EventSource`, `window.open`, `<a href=http`, mailto, e-mail address, or
any ad/analytics/social SDK token in any file.

Static text notes (visible text verified at runtime in items 2-4):
* N2 (LOW): postcard-planet `index.html` meta description still says "... and share postcards of your own places" (the
  UGC feature is removed in gd). Not visible in the game; GD may read it.

## 2. Runtime (Playwright, own mock SDK, real input) - FAIL (F1)

Harness: `scripts/rlib.py` - serves `unz/` on 127.0.0.1:187x1, fulfils `https://html5.api.gamedistribution.com/main.min.js`
with my mock (written from the GD-HTML5 wiki: `GD_OPTIONS.onEvent({name,message,status})`, `SDK_READY`, `showAd()` /
`showAd('rewarded')` promises, `SDK_GAME_PAUSE` -> [`SDK_REWARDED_WATCH_COMPLETE`] -> `SDK_GAME_START`, `AD_ERROR` +
reject) with modes complete / skip / error / starterr / noevents / late (completion 300 ms after resolve) / hang,
switchable at runtime. Every request of every frame is recorded; anything that is not same-origin or the GD SDK host is
aborted and reported. Init script records `navigator.share`, `navigator.clipboard.writeText`, `window.open`,
`sendBeacon` (`window.__bad`), audio peak at the destination and AudioContext states.

**Network: PASS.** In every run of every script below (several hundred page loads, all 11 games, desktop + touch,
top-level and cross-origin iframe) the only requests were same-origin files and the GD SDK URL. 0 violations,
`__bad` always empty, 0 console errors (besides SwiftShader "GPU stall" warnings). Exactly 1 SDK script element.

**Pre-roll: FAIL - F1 (MEDIUM).** `scripts/preroll.py` (`preroll/preroll.json`, screenshots `preroll/*.png`, sheet
`preroll_sheet_mouse.png`): 24 start entry points (every start button on every title) with a completed ad, plus the main
start with an ad error (mouse) and complete+error on a 390x844 touch phone = 58 runs. 56 OK: exactly one `showAd()`,
the game is running afterwards (frames advancing, no pause menu left open, gameplay visible), for completed ads AND for
`AD_ERROR`. But the FIRST start fires **no pre-roll at all** on these real start paths (`scripts/preroll_miss.py`,
`preroll/preroll_missing.json`, mouse and touch both):

| Game | Start path (real clicks) | showAd calls |
|---|---|---|
| snail-knight | title "🏔 Weekly Pilgrimage" (`#bPil`) -> "Set off!" | 0 |
| snow-globe | title "Daily Challenge" (`#bDaily`) - Snowflake Catch starts | 0 |
| shout-hop | title "Levels" -> level 1 tile (`#lvGrid .lv`) | 0 |
| wash-3d | title "Jobs" -> "Rubber Duck" (`[data-j]`) | 0 |

Keyboard (`scripts/keyboard.py`, `preroll/keyboard.json`, `scripts/kb_pp.py`): Tab to the main start button + Enter
fires the pre-roll in 9 of 10 games with a title; **Postcard Planet** starts ("Start travelling" -> globe) with Enter or
Space but fires **no** pre-roll (the game handles the key itself, so the adapter's "click with detail 0" path never
runs) - part of F1. (Camo has no title for a new player.)

Cause: `GD_START` in `tools/portal/build_portal.py` lists only some start buttons (`snail-knight: #bRide,#bDaily`;
`snow-globe: #bPlay,#go`; `shout-hop: [data-a=voice],[data-a=tap],[data-a=daily]`; `wash-3d: #bPlay,#bSpeed,#bDaily`).
The pre-roll then only comes on a later start through a listed button. Repro: `RV_PORT=18811 python3
dist/qc/gd/review/scripts/preroll_miss.py`, or by hand: open `dist/gd/snow-globe/index.html` with the SDK, click
"Daily Challenge" -> no `showAd()`. The builder's `gd_preroll.py` only tried the buttons in `GD_START`, so it could not
see this.

**No showAd on navigation: PASS.** `scripts/nav.py` (`nav/*.json`, `nav/*.png`): every non-start title button
(help, settings, 🏆, levels, shop, atlas, jobs, shelf, class/lantern pickers) opened and closed with real clicks -> 0 ads;
first start -> 1; pause -> navigation buttons with real clicks ("Main menu", "Quit to menu", "Home", "End run",
"Back to title", "Levels", "Back") -> still 1; a second start from the title with another start button -> still 1
(pre-roll once per page). Camo Critter: a new player is already inside level 1 and its first in-level input is the
start by design, so the "before start" count there is the pre-roll itself (not a navigation ad).
Midgames after the 60 s spacing (`scripts/midgame.py`, `midgame/midgame.json`): Lanternfall summary "Home" -> 0,
"Play again" -> 0 (v2 summary has no midgame); Camo lose card "Levels" -> 0, "Retry" -> 1 interstitial. PASS.

**Rewarded: PASS.** `scripts/reward.py` (`reward/reward.json`, screenshots), real clicks on the shipped buttons:

| Game / button | complete | skip | error | starterr | noevents | late completion |
|---|---|---|---|---|---|---|
| Lanternfall "▶ Watch ad: revive once" | revived (hp 21) | not revived | not revived, notice, button disabled | not revived, notice | not revived, notice | revived |
| Wrap the Moon "▶ Watch ad: 2× wrapping" | boost on | no boost | no boost, notice | - | no boost, notice | - |

After an error: a real tap on the (disabled) button requests no ad; a synthetic click forced onto the re-enabled button
reaches `reward()` and gets only the notice - 0 showAd calls, nothing granted. After 31 s the button is enabled again,
the next tap requests a real ad, and a completed ad grants (Lanternfall revived). Later taps are never free.

**SDK_GAME_PAUSE / SDK_GAME_START: PASS.** `scripts/pause.py` + `scripts/pause2.py` (`pause/*.json|png`), fired in the
middle of real play: the WebGL canvas stops changing in 9 games (max diff 0-0.16 vs 0.7-18 before); Shout Hop walking
position frozen (3.38 -> 3.38) and advancing again after START; Wrap the Moon game time and wrapped area frozen (the Moon
model keeps its idle spin - cosmetic, behind the ad); Inkfog opens its pause menu (blurred background keeps animating)
and the gd-only resume hook closes it again on SDK_GAME_START (screenshot `pause/inkfog-isles_resumed.png`; also
after every pre-roll, `preroll/inkfog-isles__*`). Audio: where the game was making sound before the pause it went to
peak 0 during the pause and came back after (Cat Café 0.014 -> 0 -> 0.017, Inkfog 0.104 -> 0 -> 0.043); Camo's
AudioContext suspended -> running. The other games were silent at that moment (SFX only), so mute could only be
confirmed through their mute hooks (code). Wash 3D resumes and reacts: a real spray drag after START changes the object
(mean pixel change 19.95).

Notes:
* N3 (LOW): `__gdBoot` gives up after 10 s (`gd_head`): on a slow connection where the SDK script needs > 10 s, the
  session is decided as "no SDK" for good - no pre-roll, no midgames, and every rewarded button becomes a free
  "🎁 Bonus". Not a rule violation, but a monetisation / "SDK must be active" risk on slow mobiles.
* N4 (LOW): `show()` treats an ad still open after 60 s as an error (resumes the game behind the ad, rewarded gets
  nothing + 30 s hold). Long rewarded ads with end cards could hit this.

## 3. Removed features unreachable / local bests - FAIL (F2)

`scripts/texts.py` (`texts/*.json`, `texts/*.png`) crawls every game: title, every title panel and one level of
sub-buttons inside it (real clicks), gameplay, pause menu and its panels, the result screen (Lanternfall/Shout Hop via
their `window.__game` debug hooks, Camo by being spotted), the 🏆 panel; it collects all VISIBLE text, aria-labels,
titles, placeholders and inputs.
* Share UI: no visible share button anywhere; `navigator.share`/clipboard/`window.open`/beacon never called (`__bad`
  empty in every run). PASS.
* Nickname prompt: no nickname input in any screen (only inputs: Postcard place search + continent filter, Snow Globe
  "Name your village" (local plate name), Camo/Wrap settings checkboxes/sliders). PASS.
* Postcard community/upload: no "Add a place", "My postcards", likes or community postcards; help says "Offline -
  this version runs entirely on your device". PASS (meta description: N2).
* "worldwide" / "rank #" / "Global rank": never visible. PASS.
* **F2 (MEDIUM) - online-leaderboard text still visible:** Satisfying Wash 3D title screen, the "⏱ Speed Wash" button
  subtitle reads **"global race"** (`src/games/wash-3d/index.html:25`, not patched for gd; screenshot
  `explore/wash-3d.png`, `texts/wash-3d_title.png`). There is no global race in the gd build (the README even patched
  the help text "global leaderboards" but missed this). Repro: open the gd wash-3d package -> title screen.
* Lower-severity leftovers implying an online board (LOW, F2b): Snail Knight How to play "☀ Ride the Daily Road for
  the leaderboard." (visible); Snow Globe Settings -> How to play "climb the Snowflake Catch leaderboards"
  (game.js:427, reached via Settings > How to play); Lanternfall "Ranked Daily" / "One ranked attempt" (a local scored
  attempt; wording only) and its summary briefly shows "Submitting score…" before the local "Best: n". The 🏆 panel of
  Postcard Planet still lists a "Postcard likes" board that can never get a value in gd.
* Local bests: PASS. `scripts/localbest.py` (`localbest/localbest.json`): Lanternfall run -> "New best! 1,000"; after a
  reload the 🏆 panel shows "Your best scores - Best score 1,000 - Deepest Floor 1 - Best scores are saved on this device
  only." (no input, no network); Shout Hop level 1 -> panel "Total stars 2 ★".

## 5. Thumbnails and meta.json - PASS

* Sizes/format (`thumbs/`): all 11 x 5 files are real JPEG (FF D8 header, PIL format JPEG, RGB) at exactly 512x384,
  512x512, 200x120, 1280x720, 1280x550.
* No stretching (`scripts/stretch.py`, `thumbs/stretch.json`): ORB features + RANSAC affine between each thumbnail and
  its raw render (`renders/<size>-title|play.png`, rendered at the target aspect ratio at 1.5-4x size): x-scale = y-scale
  in all 55 (ratio 0.999-1.002; the 200x120 estimates with few features 0.98-1.02), no shear, offset ~0 = a uniform
  downscale, no crop, no upscale. Renders have exactly the target aspect ratios.
* Title readable at 200x120: `thumbs/sheet_200x120_native.png` (native size) - all 11 titles legible (Inkfog's
  background is pale but the outlined title reads).
* meta.json: English description written for the gd build, every one ends "Progress and best scores are saved in your
  browser on this device."; no online leaderboard / global daily claims ("daily ... generated from the date" is true);
  Shout Hop states the mic is measured locally and Tap mode needs no mic; controls spot-checked against the key
  handlers in game.js (camo, wrap, snow, postcard, cat, snail, wash) - consistent; `languages: ["English"]`.
  Wash's meta says "race your own best times" - true for gd, but the game itself still says "global race" (F2).

No SDK (`scripts/nosdk.py`, `reward/nosdk.json`): SDK script blocked, and SDK loaded but `SDK_ERROR` at boot ->
`init:no-sdk` once, no `showAd`, the pre-roll is skipped, "▶ Watch ad: revive once" reads "🎁 Bonus: revive once" and
grants directly; the game plays. Matches the README.

## 4. Cross-origin iframe / full screen / English - PASS

`scripts/iframe.py` (`iframe/iframe.json`, `iframe/iframe_run.txt`, screenshots + sheets `iframe_sheet_*.png`): host page
on another origin (port 187x2) with `<iframe allow="autoplay; fullscreen; ...">`; 11 games x {800x600, 1280x720,
full-window 1920x1080, full-window on a 390x844 touch phone} + `iframe.requestFullscreen()` at 1600x900 = 55 checks,
all OK: no scrollbars in the frame, the main canvas covers the whole frame, no visible button/heading/text box outside
the frame (scroll-container rows excluded), the start button works with a real click/tap inside the frame (pre-roll
fired once in the frame), and the HUD after the start is inside too. Visual review of the sheets: nothing cut off;
cosmetic only - Wash 3D's bottom row at 800x600 is tight ("Jobs | 0/23 | Upgrades" pills touch).
English: every collected visible string (`texts/*.json`, ~1,000 strings) is English; no non-Latin script found.
Keyboard: all games have keyboard controls (documented in meta.json); keyboard-only start works in all games with a
title (see F1 for Postcard's missing pre-roll on that path).

## 6. Other targets unchanged vs v2.1 - PASS
Two clean git worktrees (`/home/claude/cz-review-v21` @362bb81, `/home/claude/cz-review-gdt` @e98822d, so no untracked
`__pycache__` noise), each built with `python3 build.py` and `python3 tools/portal/build_portal.py crazygames jam itch`:
868 output files (public 199, dist/crazygames 212, dist/jam 234, dist/itch 223) all byte-identical, and all 34 zips have
identical entries (`targets_unchanged_review.txt`, logs `build_v21.log`, `build_gdt.log`). `git diff 362bb81..gd-target -- src/`
is empty. `python3 tests/v2.1/jam_freeze.py` -> exit 0, both frozen jam entries identical, frozen zips unchanged in git
(`jam_freeze.out`).

## 7. Code review v2.1..gd-target - FAIL (same root causes as F1/F2) + notes

Diff: 17 files, +1854/-9; nothing under `src/` changed. Reviewed `tools/portal/build_portal.py` (gd target),
`ads-gd.js`, `leaderboard-local.js`, `gd_scan.py`, `gd_meta.py`, `gd_thumbs.py`, `gd_ids.json`, `tests/gd/*`, README.

Good: game-ID validation (32 hex, build fails on empty unless `--allow-missing-id`); SDK loader per wiki (GD_OPTIONS
before `main.min.js`, `id=gamedistribution-jssdk`, loaded once, events queued until the adapter exists); every gd patch
asserts exactly one match; the scan runs inside the build; other targets provably unchanged; rewarded logic is honest
(grant only on WATCH_COMPLETE + resolved promise; error/no-start -> nothing + 30 s hold; never free after an error);
the local leaderboard has no network code and no nickname; vendor three.js minified to drop comment URLs.

Problems:
* C1 = F1 (MEDIUM): `GD_START` is a hand-written allow-list of start buttons and misses real start paths (Snail
  Pilgrimage, Snow Daily, Shout Hop level tiles, Wash job tiles) and Postcard's keyboard start. A pre-roll that hooks
  the games' actual start functions (or `Ads.gameplayStart`, which every game calls when play begins) would not depend
  on a selector list.
* C2 = F2 (MEDIUM): online-leaderboard wording is removed by individual text patches; `wash-3d/index.html`
  "global race" was missed. The builder's visible-text check (`tests/gd/gdlib.py` `__visibleBad`) only looks for
  `/global (board|leaderboard)/`, `/worldwide/`, `/nickname/` ..., so "global race" (and "Global rank", "for the
  leaderboard") could never be caught - the check is too narrow, and README's claim "no rank / worldwide / global rank
  text appears" is not fully true.
* C3 (LOW, test weakness): `tests/gd/gd_preroll.py` only presses the buttons listed in `GD_START`, i.e. it tests the
  list against itself, so F1 was invisible to it.
* N1-N4 (LOW): see items 1 and 2 (dead device id in Postcard; 10 s SDK boot timeout; 60 s ad timeout).
* C4 (LOW): pre-roll arming - a pointerdown on a start button arms it and a pointerup ANYWHERE fires it (drag off the
  button = ad without a start). Cosmetic.

No evidence of cheating in the builder's artefacts: my rebuild is byte-identical, my independent mock/harness agrees
with the README on everything except F1 and F2, and the README's "not verified" list (real SDK not loadable here) is
honest. Real-SDK behaviour (event order, ad domains it loads) remains unverified here too (sandbox) - check in the GD
dev-panel preview.

## Verdict: NOT ACCEPTED - 2 FAILs (MEDIUM), fix and re-review

| ID | Severity | Item | Finding | Repro |
|---|---|---|---|---|
| F1 | MEDIUM | 2, 7 | First start fires no pre-roll via: Snail Knight "Weekly Pilgrimage" -> "Set off!"; Snow Globe "Daily Challenge"; Shout Hop "Levels" -> level tile; Wash 3D "Jobs" -> job tile; Postcard Planet Tab+Enter/Space on "Start travelling" | `RV_PORT=18811 python3 dist/qc/gd/review/scripts/preroll_miss.py`; `scripts/kb_pp.py` |
| F2 | MEDIUM | 3 | Wash 3D title screen shows "Speed Wash - **global race**" in the gd build (no online race exists) | open `dist/gd/wash-3d/index.html` -> title; `explore/wash-3d.png` |
| F2b | LOW | 3 | "Ride the Daily Road for the leaderboard" (Snail How to play), "climb the Snowflake Catch leaderboards" (Snow How to play), Lanternfall "Ranked"/"Submitting score…", Postcard 🏆 "Postcard likes" board | `texts/*.json` |
| N1-N4, C3, C4 | LOW | 1, 2, 7 | dead Postcard device id; postcard meta description mentions sharing; 10 s boot / 60 s ad timeouts; narrow builder checks; pre-roll arming | see sections |

PASS: rebuild identical (0), zip structure/gameId/SDK-once/static scan (1), network/no other hosts, midgame and
navigation, rewarded honesty, pause/mute/resume and the Inkfog gd menu close (2), share/nickname/community removed
and local bests (3), iframe/fullscreen/English (4), thumbnails and meta.json (5), other targets + jam_freeze (6).

Status: COMPLETE (2026-12-14).

---

## Re-review (8563be8)

Reviewer: same independent QC. Scope: the builder's fix commit 8563be8 ("pre-roll when the game enters gameplay, late
SDK, F2 + LOW items"). Evidence: `dist/qc/gd/review/rr_8563be8/` (own root so nothing of the first review or the
builder's files is reused).

**Integrity of inputs.** The builder wrote into my evidence folder (`unz/` re-extracted, `unz_reviewed_bc3757d/`,
`texts_reviewed_bc3757d/`). I did not use any of it. My scripts in `dist/qc/gd/review/scripts/` have mtimes from before
my bc3757d commit; I copied them to `rr_8563be8/scripts/` and checked SHA-256 equality (`scripts_sha_orig.txt`, 0
mismatches), so every re-run script is unchanged. New probes are separate files prefixed `rr_`.
Rebuild: `python3 tools/portal/build_portal.py gd` -> all 11 zips identical entry-by-entry to the builder's
(`rr_8563be8/zip_compare.txt`); I extracted my own zips into `rr_8563be8/unz/` (it happens to equal the builder's
`unz/`, 0 diffs). zip structure: `index.html` at the root, gameId = `gd_ids.json`, one SDK reference, `GD_PREROLL` gone.

| # | Check | Result |
|---|---|---|
| R0 | Rebuild identical, own extraction, my scripts unchanged | PASS |
| R1 | F1: `preroll_miss.py`, `kb_pp.py` (unchanged) | PASS |
| R2 | Pre-roll on all start paths, `preroll.py` (unchanged) + new paths hunt + double-fire | PASS (notes) |
| R3 | Camo first-input rule vs navigation controls | PASS (notes) |
| R4 | Late SDK / no SDK from the start | PASS (note) |
| R5 | F2 / F2b / LOWs: `texts.py` (unchanged) + static scan | PASS |
| R6 | Network, rewarded, pause/mute, navigation, midgame (re-runs) | PASS |
| R7 | Other targets unchanged vs v2.1, jam_freeze | PASS |
| R8 | Code review bc3757d..8563be8 | PASS (LOW notes) |

**R1 - F1 fixed.** `preroll_miss.py` (`preroll/preroll_missing.json`): Snail "Weekly Pilgrimage" -> "Set off!", Snow
"Daily Challenge", Shout Hop "Levels" -> level tile, Wash "Jobs" -> job tile now each fire exactly one `showAd()`
(`preroll:gameplayStart`), mouse and touch. The one touch "Snow Globe" miss in that run was `pressed: False` (the
button was not on screen yet while 3 suites ran in parallel); re-run alone with the same script it passes (see R2).
`kb_pp.py`: Postcard Tab+Enter and Tab+Space -> globe + exactly one pre-roll (`preroll:state`).

**R2 - all start paths.** `preroll.py` (unchanged; `preroll/preroll.json`): 53/58 OK on the first run; the 5 FAILs were all
Snow Globe and came from load (the page was still `loading` when it was pressed while the other suites ran). Run again
alone (`preroll.py snow-globe`, `preroll/preroll_snow-globe.json`) all 5 pass: one `showAd`, playable after complete
and error. A separate probe (`rr_snow.py`) shows the same build and the bc3757d build behave the same when pressed in the
title's loading phase, so this is a harness timing problem, not a regression. New paths hunted (`rr_paths.py`,
`probe/paths.json`), one `showAd` each: Camo returning player Play / Daily / Weekly / Levels -> tile; title
navigation alone -> 0; Shout Hop voice mode with Chromium's fake microphone (pre-roll during the `calibrate` mic check;
`rr_calib.py`: the calibration still completes "All set! ... Let's hop!" exactly as with no SDK and as in bc3757d).
Title states at boot (`rr_states.py`): every game but Camo-new-player is in a non-gameplay state before input, so
nothing fires without a start. Double-fire: Play pressed twice fast, start -> pause -> End run -> start again, Cat
Play -> pause -> Rush: still exactly 1 per page load in every case; `prBusy`/`prDone` guard and the deferral while
another ad shows hold. No URL/deep-link start exists (the only `location.search` uses are dev-only `?debug=1`).
Note R2a (LOW, unchanged by this commit): Wrap the Moon's `?debug=1` helpers are not gated off in portal builds (Snail
Knight's are); GD controls the iframe URL, so this is not reachable for players.

**R3 - Camo first-input rule.** `rr_camo_nav.py` (`probe/camo_nav.json`), new player inside level 1, fresh page per
case: pause -> Resume, pause -> How to play -> close, pause -> Esc, pause -> ArrowDown + Enter, pause -> Space,
pause -> Reset -> Keep it, pause -> Quit to title -> Levels / Skins / Stickers / 🏆 / How / Settings (each closed with
Esc), Tab / Shift / F2 -> **0 ads** in all. First in-game action -> exactly 1: Copy tool, Ready, a tap in the room,
key R, Skip tutorial. Notes (LOW): (a) after Quit to title -> Play, the pre-roll comes on the next in-game action, not
when Play is pressed (Camo stays on the "input after gameplay began" rule for the whole page load); (b) pressing Ready
and releasing elsewhere over the game fires it (the browser sends the click to the common ancestor, which is not a
navigation control). Both are real gestures in the game; neither is an ad on a navigation control.

**R4 - SDK late / missing.** `rr_late_sdk.py` (`probe/late_sdk.json`): the SDK request is held 16 s, then answered with
my mock. While it is missing: `init:no-sdk` at about 10 s, the pre-roll is skipped (`preroll:no-sdk`), the revive
button reads "🎁 Bonus: revive once". When it arrives: `sdk-late:ads`, the same on-screen button switches back to
"▶ Watch ad: revive once" without a re-render, and a tap requests a real rewarded ad: completed -> revived, error ->
not revived, notice shown (no free bonus once the SDK exists). The missed pre-roll is not replayed (as documented).
No SDK from the start (`nosdk.py` unchanged, `reward/nosdk_run.txt`): blocked script and SDK_ERROR at boot both still
give `init:no-sdk`, no `showAd`, "🎁 Bonus" label, the bonus granted, the game plays.
Note R4a (LOW): a LATE script that then reports `SDK_ERROR` is still switched to ads (the `load` listener runs
`upgrade()` before the queued SDK_ERROR is handled). So that player gets "No ad available" notices where a boot-time
SDK_ERROR would give Bonus. Nothing is granted for free, so this is safe, but inconsistent.

**R5 - texts.** `texts.py` (unchanged, `texts/texts.json`, all 11 games): no share/open/beacon calls, no nickname
input. The only forbidden-pattern hits are the Shout Hop privacy reassurance ("never recorded or uploaded") and the
one-line "by CozyPlay · Made with AI assistance" credits, both seen in the first review too. Wash's title reads
"⏱ Speed Wash · beat your best time". There is no "global", "for the leaderboard", "climb ... leaderboards", "Ranked",
"Submitting score" or "Postcard likes" in any visible text, and static grep of the packages finds none either. The
only "leaderboard" strings left are the 🏆 button labels (local panel) and Inkfog's nickname input, which never renders
(guarded by `LB.name()`, always "You" in the local board). Static scan (`scan.py` unchanged, `scan/compare_vs_bc3757d.txt`):
only removals vs bc3757d (Postcard `randomUUID` device id and a `cozyplay` reference gone), nothing added.
`iframe.py wash-3d lanternfall` (changed title texts): 10/10 OK, nothing cut off.

**R6 - re-runs on the new build** (all unchanged scripts):
* Network: 121 recorded runs across every suite of this re-review: 0 requests outside same-origin + the GD SDK
  host, 0 share/clipboard/open/beacon calls.
* `reward.py`: Lanternfall complete -> revived; skip / error / starterr / noevents -> nothing; late completion -> revived;
  error -> disabled + notice, a tap during the hold makes 0 ad calls and grants nothing, and after 31 s a real ad grants.
  Wrap complete -> boost; skip / error / noevents -> nothing; during the hold -> 0 calls.
* `pause.py` + `pause2.py`: SDK_GAME_PAUSE freezes the canvas (0 change in 8 games, as before; Shout Hop x frozen
  3.38 -> 3.38 and advancing after START), audio peak goes to 0 where there was sound (Snow 0.030 -> 0 -> 0.031, Cat
  0.071 -> 0, Inkfog 0.081 -> 0 -> 0.046), Camo's AudioContext is suspended and then running. Inkfog's menu opens and
  closes. Wash reacts to a spray after START.
* `nav.py`: 0 ads from title buttons, 1 after the start, still 1 after navigation (Main menu / End run / Home / Quit to
  menu / Back to title) and a second start, for 9 games. Camo "FAIL" = its by-design first in-level action (Copy), as
  in the first review. Snow "FAIL" = the harness does not answer the "Name your village" dialog, so the game never
  enters gameplay and correctly no ad fires (screenshot `nav/snow-globe_2_end.png`; the pre-roll after that dialog is
  verified in R2).
* `midgame.py`: Lanternfall Home 0, Play again 0, Camo Levels 0, Retry 1.

**R7 - other targets.** Fresh worktrees at 362bb81 and 8563be8, `build.py` + `build_portal.py crazygames jam itch`:
834 output files and 34 zips all identical (`targets_unchanged.txt`). `git diff 362bb81..8563be8 -- src/` is empty.
`tests/v2.1/jam_freeze.py` exits 0 (`jam_freeze.out`).

**R8 - code review bc3757d..8563be8** (6 files, +226/-72).
* `ads-gd.js`: the selector list is replaced by "the game enters gameplay": `Ads.gameplayStart()`, or a 150 ms poll
  of `window.__game.state` against `PLAYING`. It needs a trusted pointer or key input first. Auto-start games use the
  first non-navigation activation. It fires once (`prDone`/`prBusy`), is deferred while another ad is open
  (`adPaused || rw`), and keeps the 60 s spacing. `upgrade()` handles a late SDK; `reward()`/`interstitial()` call
  `upgrade()` first, so a Bonus is never granted while `gdsdk` exists. The relabel keeps the original text in a
  `Map` and restores it. The logic is sound and every claim above was confirmed at runtime.
* LOW notes: `PLAYING` includes `calibrate` (Shout Hop mic check), so the pre-roll can coincide with the mic check
  (works, see R2). `NAV` is a text/id/class regex, a heuristic used only in Camo's auto mode; it held for every Camo
  control. `gpSeen` stays true for the page (harmless, the pre-roll is once per load). The poll interval keeps running
  in a session that never reaches gameplay (negligible). R3 (a)/(b) and R4a above.
* `build_portal.py`: `GD_START`/`GD_PREROLL` removed. New text patches for wash, snail, snow, postcard (incl. the
  `S.pid` creation and the "Postcard likes" board) and lanternfall. Patches assert exactly one match, or at least one
  for patterns marked `"+"`. These are text-only changes and the other targets are unchanged (R7).
* Tests: `gd_late_sdk.py` holds the SDK request and checks both sides (Bonus before, a real ad with no free grant
  after); `gd_preroll.py` now covers the five F1 paths and keyboard. I did not rely on them.
* No sign of gaming the review: the fixes are general (no per-test special cases), the builder's zips equal my rebuild,
  and my unchanged scripts pass on my own extraction.

### Re-review verdict: ACCEPTED

F1 and F2 are fixed. F2b and the LOW notes N1-N4 and C3/C4 from the first review are fixed or covered: N1 the device
id is gone, N2 the meta text is fixed, N3 a late SDK now switches to ads, C3 the preroll test covers the real paths,
C4 the pre-roll is no longer armed by pointerdown. N4 (60 s ad timeout) is unchanged and stays LOW. Remaining LOW,
non-blocking notes: R2a (Wrap `?debug=1` in portal builds, pre-existing), R3 (a)/(b) (Camo auto-mode timing), R4a
(late SDK that reports SDK_ERROR gives no-ad notices instead of Bonus). The real GD SDK is still unverified in this
sandbox: confirm event order and pre-roll in the GD dev-panel preview before release.
