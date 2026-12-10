# Postcard Planet — v2 work log (roadmap P2 fixes, P1 "next stop", P3 graded Mystery clues)

- Date: 2026-12-09. Team: reviewer / designer / developer / QA (AI agents). **Not committed, not deployed.** Owner review pending.
- **Jam rule:** Postcard Planet is a live OpenGame Jam #1 entry, frozen until 18 Dec 2026 11:59 pm PT. Every v2 change is
  gated (same mechanism as Lanternfall, see `docs/v2/lanternfall.md` "How the gate works"): the `jam` package is
  **byte-identical** to the submitted `src/static/dist/jam-postcard-planet.zip` (65/65 files, proof in
  `dist/qc/v2-jam-unchanged-proof.txt`). The jam build keeps its ad-free adapter, its IP notices and its OpenGame share link.
- Evidence: `dist/qc/v2-postcard-planet/before/`, `after/`, scripts in `scripts/`.
- Test machine: shared 2-core box, SwiftShader, low fps; timings are pessimistic.

## 1. Review / diagnosis (baseline CrazyGames build, real input)
Script `pp_play.py`: title → Start travelling → Eiffel Tower chip → Fly there → walk to the booth with held WASD keys
(desktop) / keys + a tap on the action button (phone) → stamp → globe → Passport → Daily Mystery → drop flag → lock in.

| Roadmap finding | Confirmed? | Evidence |
|---|---|---|
| Arrival toasts stack over the landmark | **Yes**: up to **3 at once** (achievement + new country + booth hint), both sizes | `before/desk-04-arrival-3s.png`, `before/mob-04-arrival-3s.png`, `before/*-result.json` |
| Prompt still says "E Stamp passport" after stamping | **Yes**: `'EStamp passport'` / `'Stamp passport'` after the stamp | `before/desk-07-stamped.png`, results |
| Passport header counts the country stamp as a stamp | **Yes**: "🎖 Bronze 2 stamps · 4 more for Silver" while the tab shows "1 / 43 landmark stamps" (the HUD stamp pill also showed 2) | `before/desk-09-passport.png` |
| No directed next step after a stamp | **Yes** | `before/desk-08-next-stop.png` |
| Daily Mystery shows all 3 clues at once | **Yes** (plus the rewarded 4th-clue button on the guessing screen) | `before/desk-10-mystery-start.png` |

## 2. Ideas considered
1. Toasts: queue vs. merge into one multi-line toast (queue chosen: each message keeps its moment; duplicates dropped,
   queued toasts shortened to 2.2 s).
2. Header: show landmarks first, countries separately, rank progress last with a tooltip that all stamps count.
   HUD stamp pill: landmark stamps only (it sat next to the countries pill, so countries were double-counted).
3. Next stop: nearest unstamped landmark (chosen); "random unstamped" or "same continent first" (rejected: nearest
   keeps flights short; the continent filter is respected when set).
4. Mystery: one clue at a time with a score multiplier (chosen; roadmap numbers 1 clue ×1.5, 3 clues ×0.6, 2 clues ×1).
   The rewarded 4th clue is **removed in v2 builds**: it is an ad request on an active, timed, ranked screen, which
   CrazyGames' rules disallow, and with graded clues it would also mix ads into scoring. (Roadmap said "stays opt-in";
   this is a deliberate deviation for the owner to confirm.)
5. Separate leaderboard for the new scoring (chosen: `mystery-<seed>`); same board with rescaled numbers (rejected:
   jam players see 3 clues at full score, so the two scores are not comparable).

## 3. Design and acceptance checklist
- Booth prompt: after a stamp, `W.onNear(W.near)` refreshes the label to "Stamp booth ✓".
- Toast queue: one toast visible at a time under the top bar, FIFO, duplicates ignored; when others wait, each shows
  ≤ 2.2 s.
- Passport header: "🎖 Bronze 1/43 landmarks · 1 country · Silver in 4 more stamps" (+ "· n bonus" if any, + streak);
  correct singular/plural; hover title "Landmark, country and bonus stamps all count". HUD stamp pill = landmark stamps.
- Next stop card: 1.8 s after the stamp, above the action button: "✈ Next stop: Big Ben · 🇬🇧 341 km [Fly] [✕]". Fly =
  back to globe and fly there (normal flight, no ad). Hidden when leaving the island.
- Daily Mystery: clue 1 shown; "🔎 Reveal clue 2 — score ×1.5 → ×1"; line "Clue 1/3 · score ×1.5". Score =
  old formula × {1: 1.5, 2: 1, 3: 0.6}. Result card adds "🔎 2 clues used · score ×1". Share text
  `Postcard Planet Mystery #1209 🔎 2 clues · 412 km · ⭐⭐ 3120`. Board `mystery-<seed>` (label "Today's Mystery").
  Practice rounds use the same clue rule. How to play text updated (DOM patch, v2 only).
- Old saves: a today's result stored by the old version re-opens unchanged (no clue line) and its nickname submit still
  goes to `daily-<seed>`.
- Checklist: [x] 1 toast at a time; [x] prompt refresh; [x] header/landmark counts agree; [x] next stop after a stamp,
  Fly works; [x] clues one at a time with visible multiplier; [x] no ad button on the Mystery screen; [x] old saves load;
  [x] jam package identical; [x] 0 console errors.

## 4. Implementation
- `src/games/postcard-planet/game.js`: v2 block replacing `toast()` (queue) plus `mysteryClueUi`, `passHead`, `nextStop`;
  one-line hooks in `setMode`, `updateHud`, booth `interact`, `openPassport`, `mystery`, `lockGuess`, `mysteryResult`,
  `openLB`, `help`. Changed original lines are kept as `/*<jam>…</jam>*/` for the jam build.
- `index.html`: `#nextStop`, `#mMul`, `#mNext` (v2 blocks). `style.css`: v2 block (`.nexts`, `.mmul`, `.mnext`, `.mclu`).
- `README.md`: v2 section. `LICENSES.md`, landmarks, `api.js`, privacy/IP texts: unchanged.

## 5. Tests and results
| Test | Before | After | Evidence |
|---|---|---|---|
| Max simultaneous arrival toasts (desktop / phone) | 3 / 3 | **1 / 1** (same 3 messages, in sequence) | `*/desk-04/05-arrival*.png`, `*/mob-04*.png`, results |
| Prompt after stamping | "Stamp passport" | **"Stamp booth ✓"** | `before/desk-07-stamped.png`, `after/desk-08-next-stop.png` |
| Passport header | "2 stamps · 4 more for Silver" vs 1/43 | **"1/43 landmarks · 2 countries · Silver in 3 more stamps"** (after Paris + London) | `*/desk-*passport.png`, `*/mob-10-passport.png` |
| Next stop | none | "✈ Next stop: Big Ben · 341 km"; Fly → arrived in London (desktop and phone) | `after/desk-08/09*.png`, `after/mob-08/09*.png`, `after/mob-nextstop-recheck-01-next-stop.png` (layout fix re-check) |
| Mystery start | 3 clues + "Watch ad" 4th clue | 1 clue, "Reveal clue 2 · ×1.5 → ×1", no ad button; after reveal: 2 clues, "×1 → ×0.6" | `*/desk-1*-mystery-*.png` |
| Mystery result | score only | "🔎 2 clues used · score ×1" | `after/desk-14-mystery-result.png`, `after/mob-14-mystery-result.png` |
| Old-save migration (baseline format; today's mystery already played with old scoring) | — | loads; HUD 1 landmark / 1 country; header "1/43 landmarks · 1 country · Silver in 4 more stamps · 🔥 3 days"; old result re-opens (4,100, no clue line) | `after/migrate-*.png`, `after/migrate-result.json` |
| Website build 1280x720 / 390x844 | — | title → globe, 0 errors | `dist/qc/v2-website-smoke.json` |
| Jam unchanged | — | `diff -r` empty, 65/65 per-file sha256 equal; frozen zip sha256 `453063a6…` untouched | `dist/qc/v2-jam-unchanged-proof.txt` |
| Builds + `test_portal.py jam,crazygames …`, itch build + test | — | exit 0, 0 errors (only the expected blocked `api/pp/places` / SDK requests) | `dist/qc/v2-test_portal.log` |

Every screenshot listed was opened. One layout bug was found and fixed during QA: on phones the next-stop card was
squeezed to half width (absolute + `left:50%`); fixed with `width:max-content` and re-checked.

## 6. Not verified / deferred
- One phone layout re-check used `__game.interact('booth')` (debug helper) to reach the booth quickly; the main phone run
  walked there with real keys and tapped the action button.
- Leaderboard submissions to `mystery-<seed>` were not exercised against the live API (all network blocked). The server
  accepts any `[a-z0-9:_-]{1,32}` board id (`functions/api/_lib.js`), so no server change is expected — unverified live.
- P1 continent sets / traveller cosmetics, P4 weekly quest, P5 new landmarks, P6 "keep the flight": not built.
- The rewarded "first-class flight" (skips the flight) is unchanged in v2 builds.
- Shared `_shared/daily.js` / next-goal component: not integrated (as instructed).

## 7. Shared daily kit integration (roadmap #1 / #2 / P3 share) — 2026-12-10, uncommitted, v2 builds only

All changes are inside `/*<v2>*/` blocks (two original lines kept as `/*<jam>…</jam>*/`: the boot streak update and
the 1 s title-label timer). Jam package re-proved byte-identical: `dist/qc/v2-daily/jam-unchanged-proof.txt`.
- **Title**: Daily Mystery sub-label = kit label (was "new today · 13h left"), aria-label = long label; streak badge =
  `DL.streakLabel()`.
- **Streak**: a day counts when a flight lands or a Mystery guess is locked in (ranked = `DL.dailyDone({score})`);
  no longer on a mere visit. `S.streak` is kept as a **mirror** of the kit streak (`{d: last UTC day, n}`), because
  jam-era lines (passport header, arrival toast, Mystery result) and the "On a Roll" achievement read it.
- **Result**: Mystery result gets the next-goal panel (stamps to the next passport rank) + daily/streak chips, which
  replace the old "Next mystery in … · streak" line.
- **Milestones**: toast only, **left unclaimed** (P1's traveller cosmetics do not exist yet).
- **Share**: `Postcard Planet · Mystery #1209 · 🔎 1 clue · 6,400 km · ⭐ 214 · 🔥7` + URL (kit line; was the P3
  line without the streak).

Test: `tests/shared/e2e_daily_postcard_planet.py desk|mob` (harness `tests/shared/e2e_daily_lib.py`), 1280x720 mouse and
390x844 touch, Playwright fake clock from 2026-12-09 10:45:30 UTC, old-format save written before the first load.
Evidence: `dist/qc/v2-daily/postcard-planet/` (`desk|mob-result.json`, `*-e2e.log`, numbered screenshots). Pass/fail of every
check is in the result JSONs; all of them were observed in the run (helpers used are named in the script docstring).
