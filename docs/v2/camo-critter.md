# Camo Critter — v2 (ad clean-up, active seek phase)

Status: implemented, **uncommitted**, not deployed. Owner review pending. Evidence: `dist/qc/v2-camo-critter/`.
Machine note: shared 2-core box (load 2–8 from other agents), headless SwiftShader. Wall-clock seek times are
pessimistic and vary with load; game-time numbers come from the level data.

## 1. Review / diagnosis (current build, real input)
Played the baseline with real taps/clicks (tutorial hand targets, Copy, critter, Ready, Next, Retry) at 1280x720 and
390x844, plus a level-4 "Spotted" flow from an old-format save with levels 1–3 cleared.

| Roadmap finding | Confirmed? | Evidence |
|---|---|---|
| X4: "▶ Watch ad: +10 s" and "▶ Watch ad: X-ray" visible during the **level-1** hide phase | **Yes** (both sizes) | `before/base-*-fresh-01-level1-hide.png`, `result-base-*-fresh.json` → `level1HideButtons` |
| X5: Spotted screen offers rewarded "Second chance" **and** Retry requests an interstitial | **Yes**: Retry requested `next:retry` with the offer on screen (desktop and phone) | `before/result-base-*-spotted.json` |
| Second chance offered on **every** death | Yes: offered again on the second death of the same level | same |
| After "Ready!" the player has nothing to do | **Yes**: no controls at all during seek (`level1SeekButtons` = Pause only) | `before/base-*-fresh-L1-seek.png` |
| Seek lasts ~100 s | **Not on a real device**: from level data, seek is **17–27 s of game time** (median 21 s; `seek-durations.txt`). The roadmap's ~100 s was headless slowness (my baseline runs: 30–130 s wall depending on load). It already meets the roadmap's 20–30 s target, so I did **not** retune routes |

## 2. Ideas considered
- Seek activity: "Hold still" charge (roadmap C1), fast-forward (C1), peek/shift-pose during seek (rejected: changes the
  scoring maths, which the roadmap says must not change), mini-tasks (rejected: scope).
- Where the hide helpers go: pre-level card (adds a click to every level), **pause menu** (a real break; the timer is
  stopped), Spotted screen (rejected: it would be a second ad offer on a fail screen).
- Spotted screen: one ad type per screen. Rewarded second chance only from level 4, at most once per level per
  session; when shown, Retry/Levels request no interstitial.

## 3. Design
- **No ad buttons on gameplay screens.** The `.adrow` is gone from the hide HUD.
- **Pause menu → "Optional helpers for this level"** (hide phase only, level ≥ 4 or Daily): "▶ Watch ad: +10 s hiding
  time", "▶ Watch ad: X-ray seeker paths". Each once per level; after the reward the button reads "✓ +10 s added" /
  "✓ Seeker paths shown".
- **Spotted screen.** If level ≥ 4 (or Daily), not used this level, and not yet offered for this level in this session:
  show "▶ Watch ad: Second chance", and Retry/Levels request **no** interstitial. Otherwise no ad button, and
  Retry → `retry` / Levels → `level_end` interstitial (adapter rate-limited). Levels 1–3: never a rewarded offer.
- **Hold still** (seek phase, bottom centre, green pill; Space or H): once per level, for 2.0 s (game time) suspicion
  **cannot rise** (it still decays when unseen). Blue while active with a draining bar, then "Used". It pulses, and a
  one-time toast "A light is close — tap Hold still!" appears, when suspicion first passes 25 %.
- **⏩ ×2** (next to Hold still): doubles game time during the seek phase only. Shown after the player's first win
  (any star) or in the Daily, so a first-time player sees one full seek. The choice is saved (`save.ff`).
- Camo scoring, seeker detection maths and daily seeds are unchanged.

### Acceptance checklist
- [x] No rewarded button during the level-1 hide phase or any active gameplay (hide or seek)
- [x] No screen offers a rewarded "keep playing" and an interstitial on Retry together
- [x] Second chance not offered on every death (once per level per session, level 4+)
- [x] Seek phase has a meaningful action (Hold still) and a skip-ahead (×2)
- [x] Old save (no `ff` field) loads: "Play Level 4", stars and streak intact
- [x] 0 console errors at both sizes
- [ ] Sticker collection (#8): deferred, see §6

## 4. Implementation
`game.js`: `seekUI`/`holdStill`, detect freeze, ×2 in the time step, pause helpers, Spotted offer logic (`offered`
set, `S.loseOffer`), keyboard. `index.html`: removed the hide-phase ad row; added `#seekCtl` (Hold still, ×2) and
`#helpRow` in the pause card. `style.css`: seek controls, helper row. `README.md`. JS 71.1 KB → 73.7 KB.

## 5. Tests and results (real input; `cc_play.py`, `cc_hold.py`)
| Flow | Before | After |
|---|---|---|
| L1 hide-phase buttons (desktop + phone) | Pause, **Watch ad: +10 s, Watch ad: X-ray**, tools, Ready | Pause, tools, Ready |
| L1 seek-phase buttons | Pause only | Pause, **Hold still** (×2 hidden for a first-time player) |
| L1 → win → Next | `next:next_level` | `next:next_level` (unchanged) |
| L2 seek (after first win) | Pause only | Pause, Hold still, **⏩ ×2** (pressed: `aria-pressed=true`). Wall time with ×2: desktop 45.5 s vs baseline 103 s; phone 15.8 s vs 33.2 s. Different runs under different load, so indicative only |
| Pause on level 4, hide phase | (ad buttons were in the HUD) | Helpers in the pause card |
| Level 4 Spotted #1 | Second chance **+** Retry → `next:retry` | Second chance; Retry → **no** ad break |
| Level 4 Spotted #2 (same level) | Second chance again; Retry → `next:retry` (desktop) | **No** ad button; Retry → `next:retry` |
| Hold still at 0 % camo (`cc_hold.py`, real click when suspicion > 0.12) | n/a | Suspicion 0.48 at the press, then never rose during the hold (0.48 → 0.35 as the light passed), then button "Used"; 0 errors |
| Old-format save (`{stars:[3,2,3], … no ff}`) | loads | loads, "Play Level 4", nothing lost |

Console: 0 errors / 0 warnings in all runs (both builds, both sizes). Screens looked at: title, L1 hide (both sizes),
ready tip, L1/L2 seek, ×2 toast, results, pause with helpers, Spotted #1/#2.
Builds: `build.py` exit 0, `build_portal.py` exit 0, `test_portal.py jam,crazygames …` exit 0 for camo-critter (jam
and CrazyGames: title → playing, 0 errors). Jam build: 0 "Watch ad" strings ("Bonus:" instead).

## 6. Unverified / deferred
- **C3 sticker collection (#8): deferred** (time; it also needs per-room spot design and a set reward). Proposed design:
  each of the 32 rooms hides one sticker on a surface chosen deterministically from the level seed. Hide within 0.55 m
  of it with ≥ 80 % camo and survive to peel it. The album (title button "Stickers n/32") is grouped by the 7 themes,
  and a full theme set unlocks a critter pattern. Not in the daily. Estimated M (3–5 days with testing).
- Hold-still balance on later levels (1 charge, 2 s) was not tuned with human players. If it trivialises levels
  25–32, shorten it to 1.5 s or disable it there.
- Revenue effect: no rewarded offers on levels 1–3 and fewer second-chance offers. Expect fewer rewarded views.
- X1 daily label and streak rewards: left for the shared-kit integration.
- C4 weekly remix, C5 streak kit: not built.

## 7. Shared daily kit integration (roadmap #1 / #2 / C5) — 2026-12-10, uncommitted

- **Title**: Daily button sub-label = `DL.label().short` ("Not played yet · 13h 14m left" / "Done ✓ · next in 13h 14m",
  was "new in 13h 14m"); `aria-label` = long label; the button turns green when done. Streak chip = `DL.streakLabel()`
  (desktop) or a short form on screens < 500 px ("🔥6 · play today · ❄️1") so the chip row stays on one line
  (first run showed the long label wrapping over the logo at 390 px).
- **Streak**: one kit streak. `DL.play()` on every level win, `DL.dailyDone({score})` on a daily win (only if the daily
  was started on the same UTC day). **Meaning changes from "daily wins" to "any level win" — changelog item.**
  Old `streak`/`sday` are migrated once (verified in the browser) and no longer written.
- **Milestones**: 3/7/14/30 days each gift the next critter still locked by stars (`save.gift`, cosmetic; the skins
  panel shows "🔥 Streak gift"). If every critter is already unlocked the milestone stays unclaimed.
- **Result**: win modal gets the next-goal panel (stars to the next critter not yet unlocked/gifted; when all are,
  rooms cleared x/32) + daily and streak chips; milestone/freeze text is a line in the card (a toast covered the
  nickname button in the first run).
- **Share**: daily share = `Camo Critter · Daily #1209 · 🟩🟩🟩🟩⬜ 86% camo · 🔥7 Can you blend in better?` + URL.
- Reset progress also resets the kit. Debug: `__game.dailyKit` (`__game.daily()` already starts the daily).
- Not done: daily *losses* do not count for the streak (only a won daily marks it done, as before).

Test: `tests/shared/e2e_daily_camo_critter.py desk|mob` (harness `tests/shared/e2e_daily_lib.py`), 1280x720 mouse and
390x844 touch, Playwright fake clock from 2026-12-09 10:45:30 UTC, old-format save written before the first load.
Evidence: `dist/qc/v2-daily/camo-critter/` (`desk|mob-result.json`, `*-e2e.log`, numbered screenshots). Pass/fail of every
check is in the result JSONs; all of them were observed in the run (helpers used are named in the script docstring).
