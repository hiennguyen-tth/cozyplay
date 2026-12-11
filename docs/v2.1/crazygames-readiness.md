# CrazyGames readiness fixes (coordinator top priority for v2.1)

Source: `docs/compliance/CRAZYGAMES_READINESS.md` (audit of the v2.1 working tree, 2026-12-10). Evidence:
`dist/qc/v2.1/crazygames/` (screenshots, `result-*.json`, SDK call logs `sdk-*.json`, `cg_smoke.json`).

## 1. Review (audit findings, re-read in code)
| Finding | Where | Confirmed |
|---|---|---|
| `loadingStart` and `loadingStop` in the same ms, after loading | `tools/portal/ads-crazygames.js` called `loadingStart()` only after `await sdk.init()` inside the game's module graph | yes (code) |
| `gameplayStart` sent twice; stray `gameplayStop` at boot (Camo, Shout Hop) | adapter's first-interaction start + game start; `toTitle()` sends stop at boot | yes |
| Every "▶ Watch ad" grants its reward with no ad (`return ok \|\| true`) | adapter; website `_shared/ads.js` grants after a 3 s no-show too | yes |
| Midgame on navigation buttons | Lanternfall `#mHome`, Inkfog `#mHome`, OYD `oMenu`, Wash `dMenu`, Camo `winLv`/`loseLv`, Snail `#dHome`, Postcard Mystery "Back to globe" | yes |
| Camo: Next ▶ below the fold at small iframes; Esc-only pause; boot stop; title before play; 6 tools in level 1 | camo | yes |
| Shout Hop: no `gameplayStart` after checkpoint respawn | `respawn()` | yes |
| OYD: `e.key` WASD (AZERTY Z/Q dead); revive offer + midgame on the same game-over screen; Menu below the fold at 510 px | OYD | yes (and found in my own run) |

## 2. Design
- **Loading events.** `build_portal.py` (crazygames target) adds an inline bootstrap right after the SDK script:
  `window.CZ_INIT = SDK.init().then(loadingStart)`. It runs before the importmap/game modules load. The adapter reuses
  `CZ_INIT` and sends `loadingStop()` when the game calls `Ads.init()` (scene + UI built).
- **Gameplay events.** Adapter keeps the last state sent: never two starts/stops in a row, never a stop before the first
  start. The first-interaction fallback start now waits 1.5 s and is skipped if the game sent its own event (Camo,
  Shout Hop, Lanternfall… send their own; Cat Café and Postcard rely on the fallback).
- **Honest rewarded buttons** (CrazyGames adapter and website adapter; reworked in v2.1-fix after acceptance finding F1):
  - When NO rewarded ad can ever play in the session, decided once at start (CG: no SDK / local file / SDK script
    blocked / `CZ_INIT` false / environment not `crazygames` / `hasAdblock()`; website: AdSense API never ready), a
    MutationObserver shows every "▶ Watch ad: …" label as "🎁 Bonus: …" (text and aria-label, also for buttons added
    later) and `reward()` grants it without requesting an ad. Separate product decision: these players are never
    offered an ad, and CrazyGames forbids penalising adblock users ("never allowed to … penalize players").
  - When ads can play, the label stays "▶ Watch ad" for the whole session and the reward is granted **only** after
    `adFinished` / the ad was viewed. On `adError` / no fill (CrazyGames: "When our rewarded ad returns with an adError
    callback, do NOT reward the player"; "If no ad is available, encourage players to try again later") the tap grants
    nothing, a small status line says "No ad available right now. Try again later." and every Watch-ad button is
    disabled for 30 s (taps that still get through during the 30 s get the same message, no ad request, no reward).
    After 30 s the next tap requests a real ad again. A failed ad never turns later taps into free rewards, and a failed
    midgame changes nothing. Basic Launch (ads off, `adError` on every request) therefore shows "No ad available" on
    each Watch-ad tap instead of granting rewards.
  - Games whose failure path left the button disabled or ended the run were fixed (Wash 2× coins re-enables; Inkfog
    lamp refill keeps the card open; its old "Tap again: the refill is now a free bonus" toast was removed in v2.1-fix).
  Owner note: `_shared/ads.js` was edited (SPEC says "read it, don't edit it"); the coordinator asked for website
  honesty too. Jam/itch builds are unaffected (they use `ads-none.js`, "Bonus" labels).
- **Midgame on navigation:** removed from all listed buttons (Lanternfall/Postcard only inside `/*<v2>*/` blocks, jam
  unchanged). Natural-break midgames remain (Next / Retry / Play again, inn, expansion, next Moon), rate-limited.
- **Camo:** first-time player (no stars, tutorial not done) lands directly in Level 1 (title one Pause → Quit away);
  level 1 tutorial shows only **Copy + Ready** (Paint/Flat/Ball/Tall/Turn hidden) plus a **Skip tutorial** button
  (skipping opens all tools); **P** pauses/resumes (Esc still works); no `gameplayStop` at boot; win/lose action row is
  `position:sticky` at the bottom of the scrolling card, so Next ▶ / Retry are always visible; the sticker hint pill is
  hidden during the tutorial (less on screen).
- **Shout Hop:** `Ads.gameplayStart()` after `respawn()`; no stop at boot; end-card actions sticky + nickname prompt
  moved below them (found: "Continue from flag" was off-screen at 907x510).
- **OYD:** WASD read by `e.code` (KeyW/A/S/D) so AZERTY ZQSD aims, arrows unchanged; AZERTY "A" (code KeyQ) does nothing;
  game-over: nickname box moved below the actions, actions sticky; "Play again" requests no midgame when the rewarded
  continue is on screen (one ad type per screen).

### Acceptance checklist
- [x] loadingStart right after SDK init, ≥ 50 ms before loadingStop, both before any gameplayStart (11/11 games)
- [x] gameplay events never doubled, no stop before the first start (11/11 smoke + full Camo/Shout/OYD sessions)
- [x] Basic-Launch mock (ad requests fail): a "Watch ad" tap that fails grants nothing, label stays "▶ Watch ad", "No ad available right now. Try again later." is shown and Watch-ad buttons are held disabled for 30 s, a failed ad never makes a later reward free (v2.1-fix, review F1); a failed midgame changes nothing; `local` env: "Bonus" from the start, granted without an ad request; ads that finish: reward only after `adFinished`
- [x] Website adapter: blocked → "Bonus" + granted; no fill → no reward + "No ad available right now" (30 s), label stays "Watch ad", no free reward later; viewed → reward
- [x] No midgame request from Levels (Camo) / Menu (OYD) (logged); code removed for the other listed buttons
- [x] Camo: lands in Level 1; only Copy + Ready + Skip in level 1; P pauses/resumes; Next ▶ / Levels / Retry fully visible and clickable at 907x510, 821x462 and 390x844
- [x] Shout Hop: `gameplayStart` after "Continue from flag"; Continue/Restart visible at 907x510 and 821x462
- [x] OYD: AZERTY Z/S/Q/D aim (CDP key events with AZERTY key/code pairs), Space yank, Play again + Menu visible at 907x510
- [ ] Real CrazyGames SDK / QA tool (not available here: mocked)

## 3. Tests (real input; mock SDK logs every call with a timestamp)
| Script | Result |
|---|---|
| `tests/v2.1/cg_camo.py` (907x510, 821x462, 1280x720 ×3 ad modes, 390x844 touch) | 35/35 pass (v2.1-fix: error mode now checks no reward, 'No ad available', 30 s hold, real ad retry after 30 s), 0 console errors. Real hide + seek won level 1 (no helper); Spotted screen via `debugLose()` (named) |
| `tests/v2.1/cg_shout.py` (907x510, 821x462) | 10/10; flag reached with the game's `autoplay` bot (named), death by walking off a ledge |
| `tests/v2.1/cg_oyd.py` (907x510) | 13/13; game over via `debugLose()` (named) |
| `tests/v2.1/cg_smoke.py` (all 11 packages) | 11/11; known: Postcard's places API request is blocked in the harness (pre-existing, external host) |
| `tests/v2.1/web_ads.py` (website build, AdSense mock: blocked / nofill / viewed) | 7/7 pass (v2.1-fix), 0 console errors |
| `tools/portal/test_portal.py jam,crazygames` (11 games) | 22/22 reach play, 0 errors |

## 4. Not verified / owner decisions
- Real SDK behaviour (`environment`, `hasAdblock`, ad errors in Basic Launch) is assumed from the v3 docs; mocked here.
- Basic Launch: with the SDK present and ads off, Watch-ad taps show "No ad available right now" (nothing granted) for
  the whole Basic Launch. Owner may ask CrazyGames whether they prefer the buttons hidden there.
- `muteAudio`, `happytime`, SDK locale: not done (Full Launch items).
- Landing directly in Level 1 also applies to the website build (first visit only).
