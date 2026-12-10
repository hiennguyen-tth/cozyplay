# Lanternfall Daily — v2 work log (roadmap L1, L2 (XP bar part), L6, X5/#7)

- Date: 2026-12-09. Team: reviewer / designer / developer / QA (AI agents). **Not committed, not deployed.** Owner review pending.
- **Jam rule:** Lanternfall Daily is a live OpenGame Jam #1 entry, frozen until 18 Dec 2026 11:59 pm PT. All v2 code is
  gated so it ships only to the website, CrazyGames and itch builds. The OpenGame (`jam`) package is **byte-identical** to
  the submitted `src/static/dist/jam-lanternfall.zip` (proof below). Nothing was uploaded anywhere.
- Evidence: `dist/qc/v2-lanternfall/before/`, `after/`, scripts in `scripts/`. Jam proof: `dist/qc/v2-jam-unchanged-proof.txt`.
- Test machine: shared 2-core box, SwiftShader, very low fps; timings are pessimistic and not used as pacing data.

## How the gate works (tools/portal/build_portal.py)
- In the source, v2 code sits in `/*<v2>*/ … /*</v2>*/` (HTML: `<!--<v2>--> … <!--</v2>-->`). Where a line had to change,
  the original is kept as `/*<jam>original</jam>*/` (not needed in Lanternfall; used in Postcard Planet).
- `jam` target (`V2_OFF = {"jam"}`): removes v2 blocks, restores `<jam>` originals → identical to the frozen entry.
- `crazygames`, new opt-in `itch` target and the website (`build.py` copies the source as is): v2 on; in the website copy
  the markers are inert comments.
- New `itch` target = jam-style package (ad-free `ads-none.js`, "Bonus" labels, bundled `legal.html`, no share link) **with**
  v2. It is not in the default target list; run `python3 tools/portal/build_portal.py itch`.
- I also had to stop another team's new "copy every `_shared/*.js` into every package" step for the two frozen jam entries
  (it added 4 unused files to their jam zips). See the hand-back notes.

## 1. Review / diagnosis (baseline CrazyGames build, real input)
Script `lf_play.py`: a fresh "new player" presses the biggest button on the title; moves are chosen by the game's own
`logic.bot()` (read-only call) and sent as real key presses; the bot is stopped from drinking so a low-HP moment happens;
ad calls are counted by wrapping `window.CozyAds`.

| Roadmap finding | Confirmed? | Evidence |
|---|---|---|
| Biggest button for a brand-new player is "☀ Ranked Daily · 1 attempt" | **Yes** (25,110 px² vs 9,504 for Practice/Adventure), both sizes; pressing it **started the ranked run and stored today's attempt** | `before/desk-01-title.png`, `before/mob-01-title.png`, `before/*-result.json` (`mode.ranked: true`) |
| Zero-state chips "🔥 0-day streak", "Season: unranked" | **Yes** | `before/desk-01-title.png` |
| No low-HP prompt | **Yes**: at 10/34 HP with 2 potions, no nudge (only the HP pill turns red) | `before/desk-03-run1-lowhp.png` |
| Summary shows "Knight XP +65", no bar / next goal | **Yes** | `before/desk-06-summary2.png` |
| Revive (rewarded) **and** interstitial from the same summary (X5) | **Yes**: practice death summary offered "▶ Watch ad: revive once" and pressing Home fired `interstitial('run-end')` (+1) | `before/desk-result.json` (`revive2: true`, `inter_after_home2: 1`) |
| Revive offered on every practice death | **Yes** (per run, not per session) | code + run |

## 2. Ideas considered
1. Hide Ranked for new players (rejected: the daily is the identity of the game; just demote it).
2. Primary "Learn the ropes" (practice on today's seed) + demoted Ranked + one-time confirm (chosen).
3. Tutorial floor (rejected: new content, frozen-jam style change, too big).
4. Potion nudge: pulse + one toast per run (chosen); auto-drink (rejected: takes agency).
5. XP bar + next lantern unlock on the summary (chosen); full "next goal" block with tomorrow's countdown/streak is the
   shared next-goal component another team is building — not integrated, as instructed.
6. Ads: revive at most once per session; when revive is offered, Play again/Home skip the interstitial (chosen).

## 3. Design and acceptance checklist
- **New player** = no finished run (`sv.runs`, new), no class XP, never started a ranked run. Title for new players:
  "▶ Learn the ropes · practice" (big, pulsing; starts Practice on today's dungeon); Ranked becomes a `mid` button
  "☀ Ranked Daily · your 1 try today"; status line "New here? Learn on today's dungeon first: practice is unlimited.";
  streak chip hidden; season badge hidden until a tier exists. Returning players with no streak see "🔥 Start a streak".
- **Ranked confirm** (first ranked start ever, only if no ranked run was ever started and not confirmed before):
  "Your one ranked try today … Practice first / Start my ranked run / Back". `sv.rkOk = 1` after confirming.
- **Low-HP nudge:** HP ≤ 30 % with ≥ 1 potion → potion button pulses red (`.nudge`, re-uses the `lowhp` animation); once
  per run a toast "🧪 Low light! Press E to drink a potion" (touch: "Tap the potion to heal"). Ranked runs too (UI only,
  no effect on the deterministic log/replay).
- **Run summary:** the "XP +n" line becomes a card: "Knight · class Lv 1 … +63 XP", animated bar (800 XP per level),
  "63 / 800 XP to Lv 2 · next: Mint lantern at total class Lv 4 (now 3)", and the season tier if any.
- **Ads (CrazyGames rules):** revive offered at most once per page session; if the revive button is on the summary,
  Play again / Home start without an interstitial. Without a revive offer, the interstitial behaves as before
  (the adapter's own rate limit still applies). Ranked runs never had ads; unchanged.
- Checklist: [x] new player's biggest button is practice; [x] ranked needs a confirm the first time; [x] zero chips
  gone; [x] nudge at ≤ 30 %; [x] XP bar + next unlock; [x] no revive + interstitial on one screen; [x] revive ≤ 1/session;
  [x] old saves keep the old title; [x] jam package identical; [x] 0 console errors.

## 4. Implementation
- `src/games/lanternfall/game.js`: v2 block after `fmt` (`isNew`, `v2Title`, `rankedAsk`, `v2Hud`, `v2Summary`) and
  one-line hooks in `hud()`, `startRun()`, `endRun()`, `renderTitle()` and the Ranked/Learn button handlers.
- `index.html`: `#bLearn` button (v2 block). `style.css`: v2 block (`.nudge`, `.xpw`, `.xpb`).
- `tools/portal/build_portal.py`: v2 gate, `itch` target, frozen-entry exclusion for extra `_shared` files.
- No change to `logic.js` (seeds, ranked log/replay, scoring untouched). `game.js` 85 KB of the 140 KB budget.

## 5. Tests and results
| Test | Result | Evidence |
|---|---|---|
| New player, desktop, after | biggest button `#bLearn` → **practice** started, `daily` save untouched (`null`): ranked attempt kept | `after/desk-01-title.png`, `after/desk-result.json` |
| New player, phone (touch), after | same | `after/mob-01-title.png`, `after/mob-result.json` |
| Low HP (10/34, 2 potions), desktop / phone | potion button `.nudge` on + toast "🧪 Low light! Press E to drink a potion" / "Tap the potion to heal"; player then pressed E / tapped 🧪 | `after/desk-03-run1-lowhp.png`, `after/mob-03-run1-lowhp.png` |
| Summary 1 (practice death) | XP card "Knight · class Lv 1 +63 XP · 63 / 800 XP to Lv 2 · next: Mint lantern …", revive offered, **Play again → 0 interstitials** (before: n/a, ranked) | `after/desk-04-summary1.png` |
| Summary 2 (second death, same session) | **no revive offer**, Home → 1 interstitial (natural break, nothing rewarded on screen) | `after/desk-06-summary2.png`, `*-result.json` |
| Title after 2 runs | normal layout (Ranked big), chips "🔥 Start a streak", "One ranked attempt today · unlimited practice" | `after/desk-07-title-second-visit.png`, `after/mob-returning-zero-streak-01-title.png` |
| Ranked confirm (new player presses Ranked) | prompt shown; "Practice first" → practice, `daily` untouched; phone: "Start my ranked run" → ranked, `rkOk: 1` | `after/ranked-prompt-check.json`, `after/ask-*.png` |
| Old-save migration (baseline format: Knight 900 XP, ranked yesterday, 2-day streak) | title unchanged for veterans (Ranked big, no Learn button), chips "🔥 2-day streak", "Silver · 3,000", class Lv 2, Ranked starts **without** the prompt | `after/migrate-*.png`, `after/migrate-result.json` |
| Website build 1280x720 / 390x844 | title (v2 Learn button) → playing, 0 errors | `after/website-*.png`, `dist/qc/v2-website-smoke.json` |
| Jam unchanged | rebuilt `dist/jam-lanternfall.zip` contents == frozen zip contents (`diff -r` empty, 12/12 per-file sha256 equal); frozen zip sha256 `216d7c2a…` untouched | `dist/qc/v2-jam-unchanged-proof.txt` |
| `build.py`, `build_portal.py`, `test_portal.py jam,crazygames …`, itch build + test | all exit 0, 0 errors | `dist/qc/v2-test_portal.log` |

Honesty notes: both summaries were reached with the `debugDie()` debug helper after ~200 real moves (the bot did not die
within my time cap at this frame rate); the low-HP moment and the potion press were real play. All screenshots listed
were opened and checked.

## 6. Not verified / deferred
- Whether CrazyGames' adapter turns `run-end` into a midgame ad, and its frequency cap (the adapter rate-limits to 60 s;
  CrazyGames asks for ≤ 1 midgame per 3 min) — `tools/portal/ads-crazygames.js` is shared, not changed by me.
- The perk-reroll rewarded button inside the level-up modal (mid-run) is unchanged; it is opt-in on a pause modal, but a
  strict reading of "no request button on an active gameplay screen" could object. Owner decision.
- L3 forgiving streak, L4 share card, L5 codex, and the shared next-goal block: not built / not integrated.
- Real-device feel, and real players' choice rate between Learn and Ranked (needs the measurement plan).

## 7. Shared daily kit integration (roadmap #1 / #2 / L2 / L3 / L4) — 2026-12-10, uncommitted, v2 builds only

All changes are inside `/*<v2>*/…/*</v2>*/` blocks; the old streak update is kept only for the jam build as
`/*<jam>…</jam>*/`. Jam package re-proved byte-identical: `dist/qc/v2-daily/jam-unchanged-proof.txt`.
- **Title**: under "Today's Descent · #1209" the line is the kit label ("Not played yet · 13h 14m left" / "Done ✓ ·
  next in …" / "Ranked run in progress · … left"; was "New dungeon in 13:14:05"). Streak chip = `DL.streakLabel()`.
- **Streak (L3)**: any finished run counts (ranked, practice, adventure; was: ranked *starts*). Ranked finish =
  `DL.dailyDone({score})`. `sv.streak` migrated once, not written by v2 builds.
- **Milestones**: 3/7/14/30 days each gift the next lantern colour still locked by class level (`sv.lanG`); the title
  enables it ("streak gift"). Cosmetic only — ranked runs are unaffected. Unclaimed if all 5 lanterns are unlocked.
- **Summary (L2)**: next-goal panel (total class level to the next lantern) + daily/streak chips under the existing
  XP card; the XP card's "next: … lantern" text moved into the panel (no duplicate). Milestone/freeze text is a line
  in the summary (a toast covered the score in the first run). The summary is taller: at 1280x720 Home needs a scroll.
- **Share (L4)**: ranked = `Lanternfall Daily · Descent #1209 · 🏮 F6 · ⚔️14 · 💰212 · 4,100 pts · 🔥7` + URL (no
  "top x%": the API rank/count is not available offline).

Test: `tests/shared/e2e_daily_lanternfall.py desk|mob` (harness `tests/shared/e2e_daily_lib.py`), 1280x720 mouse and
390x844 touch, Playwright fake clock from 2026-12-09 10:45:30 UTC, old-format save written before the first load.
Evidence: `dist/qc/v2-daily/lanternfall/` (`desk|mob-result.json`, `*-e2e.log`, numbered screenshots). Pass/fail of every
check is in the result JSONs; all of them were observed in the run (helpers used are named in the script docstring).
