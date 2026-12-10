# Shout Hop — v2 (tap-mode rework, mode-aware result card, ad clean-up)

Status: implemented, **uncommitted**, not deployed. Owner review pending. Evidence: `dist/qc/v2-shout-hop/`.
Machine note: 2-core box shared with other agents' Playwright runs (load average 2–8 during my runs). Headless
SwiftShader frame rates are low, so game time runs slower than wall time. Wall-clock numbers below are pessimistic and
are not pacing data.

## 1. Review / diagnosis (current build, real input)

Played the baseline (`git HEAD`, exported to `/tmp/v2team/base`) in tap mode with real input: keyboard at 1280x720 and
CDP multi-touch on the WALK/JUMP buttons at 390x844. The player policy came straight from the on-screen instructions
("hold JUMP to charge, release"): hold WALK the whole time, press JUMP within 1.2 m of the platform end (plus measured
input latency on the phone), and let go at 50 % charge or when Pip stops.

| Roadmap finding | Confirmed? | Evidence |
|---|---|---|
| Charging a jump keeps walking at full speed (4.8 m/s), so a 0.75 s full charge walks you 3.6 m, often off the edge | **Yes** | `before/base-desk-log.txt`: 6 lives, all died at x≈20.5 of 59 (platform 3). `before/base-mob-log.txt`: 6 lives, best 58 %, never finished |
| Level 1: 8 gaps, one checkpoint | Yes: 8 gaps, 1 flag. The flag was only usable through a **rewarded ad** ("Watch ad: continue from checkpoint"); "Try again" restarts from the start | `before/base-desk-10-end-life*.png` |
| Empty "LOUDEST SHOUT – voice mode only" tile in tap mode | **Yes** | `before/base-desk-10-end-life2-lost.png` |
| (new) Win screen offers "▶ Watch ad: 2× coins" **and** Next level requests an interstitial on the same screen | **Yes** (`next:next-level` requested after the rewarded offer was shown) | `before/base-desk-ads-win*.png`, `scripts/sh_ads_base.out` |
| (new) The rewarded "continue" was offered on every death after a flag (CrazyGames: "Don't offer out-of-live ads each time a user dies") | Yes (code + screens) | `game.js` baseline `showEnd` |
| Built-in planner fails L16, L27, L32 and daily seed 20261219 | Yes. **L16 is still beatable**: a brute-force input search finishes it in both builds; the planner is just too greedy on moving platforms | `sim/planner-before.json`, `sim/l16-reachability-*.json` |

## 2. Ideas considered
- Slow walk while charging (roadmap); stop at the ledge while charging (my addition, to meet "charge must never walk
  you off"); auto-release at full charge (rejected: takes away control); ping-pong charge meter (rejected: confusing,
  and not needed once the ledge-stop exists).
- Free checkpoints vs ad-gated continue: free, because the brief requires a fair level 1, and CrazyGames forbids
  offering out-of-lives ads on every death.
- Ghost arrow vs glowing "charge zone" pad: the pad, because it is a 3D cue right where the action happens and costs
  one merged mesh.
- Mode-aware fail tile: "best try %" plus "+x m further" vs the last try (roadmap S2).

## 3. Design (numbers, placement)
Physics (`levels.js`, deterministic, same for everyone):
- `CHARGE_WALK = 0.3`: while JUMP is held on the ground, the walk target is 30 % (1.44 m/s).
- Ledge-stop: while charging on the ground Pip never moves past `max(platform right edge + 0.05 m, current x)`.
- Running start: a jump with WALK held leaves at ≥ 4.8 m/s (so a jump from a standstill at the ledge still carries).
- `COYOTE = 0.12 s` (was 0.10).
- `GRAB = 0.25 m` ledge-grab, **only after a jump or bounce**: falling with feet ≤ 0.45 m below a platform top and centre
  within 0.15 + 0.25 m of its near edge pops Pip onto it. (A first version also caught plain walk-offs, which let Pip walk
  across 1.3 m gaps without jumping. My real-input run showed this, so I restricted it.)
- Checkpoints: levels 1–6 get **2 flags** (at 1/3 and 2/3 of the candidate platforms); others unchanged. Flags are
  computed after all RNG calls, so level layouts are unchanged.

UI (`game.js`, `index.html`, `style.css`):
- Fail screen: if a flag was reached, the primary button is **"Continue from flag"** (free) and the secondary is
  **"Restart"**. Otherwise "Try again". **No ad on the fail screen.**
- Fail tile 1 (tap mode, no voice): "BEST TRY nn %" with "new best!" / "+x.x m further" / "your record". Win tile 1 (tap
  mode): "FEATHERS n/3". With voice: unchanged "LOUDEST SHOUT".
- Win screen ad rule: every 2nd win in a session offers "▶ Watch ad: 2× coins" and then Next does **not** request an
  interstitial. Other wins offer nothing and Next may request one (still rate-limited by the adapter).
- Charge-zone pads: golden, pulsing strips with chevrons on the last 1.1 m of each static platform. Shown in tap mode on
  levels 1–3 until that level is cleared once.
- Hint 2 (tap): "Hold JUMP — Pip waits at the edge. Let go to hop!" Wraps within the screen on phones.
- How-to text updated. Save: new `pb` map (best % per level; daily key `d<seed>`, pruned). Old saves load unchanged
  (defaults via `Object.assign`).

### Acceptance checklist
- [x] Charging never walks Pip off a ledge (sim: 0 walk-offs while charging; real input: Pip held at x=26.68 for edge 26.63, `sh_cpdbg2`)
- [x] A modelled reasonable tap player finishes level 1 (sim: 100 % on the first life for 4 player models; real input: desktop and phone both finished)
- [x] Level 1 has 2 checkpoints and continuing from one is free
- [x] No empty "voice mode only" tile in tap mode
- [x] All 36 levels and 90 daily seeds stay beatable (planner 35/36 + brute-force L16; dailies 90/90)
- [x] Later levels still ramp (sim: L21/L31 remain hard for non-adaptive players)
- [x] No result screen has both a rewarded offer and an interstitial
- [x] 0 console errors; old saves load (tested)
- [ ] Human playtest on a real phone/GPU (not possible here)

## 4. Implementation (files)
`src/games/shout-hop/levels.js` (constants, `step(..., hold)`, grab, flags), `game.js` (hold → physics, pads, end card,
ad rule, free continue), `index.html` (tile label id, how-to), `style.css` (hint wrap), `README.md`.
JS size 66.1 KB → 69.7 KB (budget 90 KB).

## 5. Tests and results
**Scripted tap-mode player: attempts and success, before → after**

| Run | Before (baseline) | After (v2) |
|---|---|---|
| Real input, desktop 1280x720, keyboard (`sh_play.py`) | 6 lives, **not finished** (all deaths at x≈20.5 of 59, i.e. 34 %) | Clean run: **finished on life 1** (8 jumps, `after/clean/cur-desk-*`). Run with a deliberate walk-off after flag 1: finished on life 2 via the free "Continue from flag" (`after/cur-desk-*`) |
| Real input, phone 390x844, CDP multi-touch (`sh_play.py`) | 6 lives, **not finished** (best 58 %) | Clean run: **finished on life 1** (7 jumps, `after/clean/cur-mob-*`). Deliberate-fall run: finished on life 2 |
| Node simulation, 400 attempts × 4 player models, game frame loop emulated (`sim/player-models.jsonl`) | Level 1: jump success 53–59 %; finishing within 20 lives **5–7 %** (casual/careful/eager). Only the "tapper" (learned the tap-at-edge trick) does well: 97 %, 83 % first-life | Level 1: jump success **100 %**, first-life finish **100 %** for all 4 models |
| Same, levels 2 / 3 / 6 / 12 / 21 / 31 (finish within 20 lives) | L2 0–5 %, L3 0–5 %, L6 0 % (tapper 96 %), L12 0 %, L21 0 %, L31 0 % | L2 100 %, L3 100 %, L6 0–100 % by model, L12 98–100 %, L21 0–52 %, L31 0–1 % |

Caveats: the player models are not adaptive (they don't learn per-gap power), so late-level numbers understate humans
in both builds. "careful"/"tapper" never charge above 60 %, which is why they fail L6 (it needs a big jump). Phone emulation under load had 0.3–0.4 s press latency (≈1.5–1.9 m of travel). The bot measures it and
presses earlier by the same amount in both builds.

Other tests:
- Planner over all levels + 90 daily seeds (Dec 2026–Feb 2027): before 33/36 + 89/90; after **35/36 + 90/90**; L16
  beatable by brute-force search in both (`sim/`).
- Ad-rule check (`sh_ads.py`, end screens reached with the declared `debugWin/debugFail` helpers, buttons clicked with
  real input). Before: win 1 offered 2× coins **and** Next requested `next-level`. After: win 1 no offer → Next requested
  `next-level`; win 2 offered 2× coins → Next requested nothing; fail screen has no ad button.
- Screens looked at: title, start (pads), charging, checkpoint, fail card (BEST TRY), win card (FEATHERS) at both sizes,
  phone hint bubble (`after/cur-mob-hint-02-jump-hint.png`).
- Console: 0 errors / 0 warnings in all v2 runs (the only baseline error was my own blocked AdSense request, later stubbed).
- Old-format save (no `pb`, levels 1–3 cleared, hat owned, streak 2) loaded in v2 (`after/desk-oldsave-*`): coins 120, rank 6★, streak 2, 4 levels unlocked, no pads on the already-cleared level 1, fail card works, `pb` added, 0 errors.
- `python3 build.py` exit 0; `python3 tools/portal/build_portal.py` exit 0; `test_portal.py jam,crazygames shout-hop,snow-globe,camo-critter` exit 0 (jam: title → playing, 0 errors, no external requests). Jam build: 0 "Watch ad" strings (relabelled "Bonus:"). Logs: `dist/qc/v2-portal/`.

## 6. Unverified / deferred
- Voice mode (no microphone in headless). Voice uses the same physics; a shout is instant, so `hold` is never set by
  voice.
- Real-device feel of 30 % walk + ledge-stop (could feel sticky to expert players). If so, tune `CHARGE_WALK` (0.3 → 0.5).
- Roadmap S3 Daily Shout, S4 streak hats (waits for the shared `_shared/daily.js` kit), S5 World 4: not built.
- X1 daily label ("new in 13h") left for the shared-kit integration pass.
- Revenue: the fail-screen rewarded continue is gone and 2× coins is offered on half the wins. Expect fewer rewarded
  views; this was a compliance and fairness trade-off.

## 7. Shared daily kit integration (roadmap #1 / #2 / S4) — 2026-12-10, uncommitted

- **Title**: Daily sub-label = kit label (was "new course in 13h 14m"), aria-label = long label; streak pill =
  `DL.streakLabel()` (always shown; refreshed on every return to the title and by the 30 s timer).
- **Streak**: `DL.play()` on any won level, `DL.dailyDone({score})` on a won daily course started the same UTC day
  (meaning unchanged: any level win). `sk`/`sd` migrated once, no longer written.
- **Milestones (S4)**: 3/7/14/30 days each gift the cheapest hat not owned (existing hats; cosmetic). Unclaimed if
  every hat is owned.
- **Result**: end card gets the next-goal panel (coins to the cheapest hat not owned, bar animates from the coins
  before this level; then stars to the next rank) on wins and fails, + daily/streak chips. Milestone/freeze text is a
  line in the card (a toast covered the heading in the first run).
- **Share**: daily win = `Shout Hop · Daily #1209 · ⭐⭐ · 3,235 pts · 🪶 0/3 · 🔥7` (voice: `🔊 nn dB-ish`) + URL.
- Reset progress also resets the kit.

Test: `tests/shared/e2e_daily_shout_hop.py desk|mob` (harness `tests/shared/e2e_daily_lib.py`), 1280x720 mouse and
390x844 touch, Playwright fake clock from 2026-12-09 10:45:30 UTC, old-format save written before the first load.
Evidence: `dist/qc/v2-daily/shout-hop/` (`desk|mob-result.json`, `*-e2e.log`, numbered screenshots). Pass/fail of every
check is in the result JSONs; all of them were observed in the run (helpers used are named in the script docstring).
