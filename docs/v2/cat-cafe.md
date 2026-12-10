# Purrfect Cat Café — v2 work log (roadmap K1, X4/#7 ads, K2 bonds)

- Date: 2026-12-09. Team: reviewer / designer / developer / QA (AI agents). **Not committed, not deployed.** Owner review pending.
- Scope: roadmap #5 (K1 guided first 90 s), #7 (ad clean-up), #8 (cat bonds, petting part of K2).
- Cat Café is **not** an OpenGame entry, so no jam gating is needed; its jam/itch packages get v2 too.
- Evidence: `dist/qc/v2-cat-cafe/before/`, `dist/qc/v2-cat-cafe/after/`, scripts in `dist/qc/v2-cat-cafe/scripts/`.
- Test machine: shared 2-core box, headless Chromium + SwiftShader, **3–4 fps**. All wall-clock timings are pessimistic.
  The game clamps `dt` to 0.05 s, so I also measured a **game clock** (sum of clamped frame times, injected by the test):
  on any device running ≥ 20 fps the game clock equals real time. I quote game-clock seconds for pacing.

## 1. Review / diagnosis (re-played the baseline CrazyGames build, real input)

Script `cc_ftue.py`: fresh profile, real clicks (desktop 1280x720) / real touch taps (390x844); it dismisses whatever
blocks play, taps the order bubble as soon as it appears and then follows the hand.

| Roadmap finding | Confirmed? | Evidence |
|---|---|---|
| Opens with a 6-point "How to play" text wall | **Yes**: 56-word modal right after Play, both sizes | `before/desk-02-after-play.png`, `before/mob-02-after-play.png` |
| Nothing points at what to tap until the first guest orders | **Yes**: first order bubble at 6.5 s (desktop) / 6.9 s (phone) game clock after Play, *plus* the time a human needs to read the modal (the bot dismissed it instantly) | `before/desk-result.json`, `before/mob-result.json` |
| Café framed off-centre, terrace/roof fill half the screen | **Yes** (desktop most visibly) | `before/desk-04-hand-tap.png` |
| Rewarded button on the gameplay HUD | **Yes**: "▶ Watch ad: 2× earnings for 5 min" sits on the café HUD for every returning player | `before/migrate-03-cafe.png` |
| Interstitial right after a rewarded offer | Not on the same screen in the baseline (expansion/branch modals have no rewarded button), but nothing stopped a rewarded ad being followed seconds later by an interstitial | code review |
| Extra finding | On phones the "Upgrade your coffee!" hand label covers the Rush Hour button | `before/mob-05-hand-upgrade.png` |

## 2. Ideas considered
1. Keep the modal but shorten it (rejected: still a blocking wall before play).
2. Contextual hand steps only (chosen) + a goal chip while waiting for coins.
3. Pre-seat a customer so the first order appears instantly (chosen, softened: the guest walks in from inside the café, ~1.5 s).
4. Move rewarded "2× earnings" to the Menu panel (chosen); remove it entirely (rejected: it is a fair opt-in reward in a menu).
5. Global "no interstitial within N s of a rewarded ad" guard (chosen, N = 90 s).
6. Cat bonds with stat bonuses (rejected: idle economy risk) → cosmetic + hearts only (chosen).
7. Daily stray visitor (K2 second half) — deferred (time).

## 3. Design (numbers, placement) and acceptance checklist

**First 90 seconds**
- First launch (`served == 0`, not via Rush Hour): no modal. A guest is spawned at (-0.9, 0, 0.9), 2.3 m from the counter
  (~1.5 s walk); toast "Your first guest is here!"; next spawn after 6 s.
- Camera while no expansion/branch: target (-0.6, 0, -0.8), zoom 1.2 desktop / 1.3 portrait (was (0.4, 0, -0.6), 1.0 / 1.2).
- Steps (`S.tut`): 0 → hand on order bubble "Tap the order to brew it!"; 1 → hand on the first cat "Pet Mochi: happy guests
  tip more!"; 2 → while coins < 8: hand on the bubble "Keep brewing to earn coins!" + HUD chip "Goal: 8 coins to upgrade
  coffee · n/8"; at ≥ 8: hand on Menu "Upgrade your coffee machine!", the Coffee buy button pulses with a purple outline;
  3 → done, toast "Great! Faster coffee, more coins!". Rush Hour button hidden until step 3 (also fixes the label overlap).
- How to play stays in Pause → How to play.
- Old saves: `tut` 1 and 2 swapped meaning (old: 1 = upgrade, 2 = pet). A player mid-tutorial simply gets the other step
  first; `tut: 3` players see nothing new.

**Ads**
- No ad button on the café HUD. "▶ Watch ad: 2× earnings for 5 min" is the first row of the Menu panel (only after the
  tutorial and when no boost is running), next to the existing "instant upgrade" offer.
- `brk()` skips any interstitial if a rewarded ad was requested in the last 90 s. Interstitials remain only on closing
  the expansion/branch celebration modals (natural breaks, no rewarded offer on those screens).

**Cat bonds**
- One bond point per pet, at most one per cat per 6 s (same cooldown as the petting heart). Levels at 3/10/25/50/100
  points: Friend, Buddy, Bestie, Soulmate, Family. Rewards +1/+2/+3/+5/+10 hearts (21 per cat in total, vs heart-priced
  cats costing 15–200). Lv 3: a pink bow on the 3D cat. Lv 5: gold "📸 Photo card" frame in the Cats panel. Earnings
  multipliers unchanged.
- Cats panel: each owned cat shows ♥♥♥♡♡, the level name and points to next level.
- Save field `bond: {breedIndex: points}`; default `{}` for old saves.

**Acceptance checklist**
- [x] No modal on first launch, both sizes.
- [x] First meaningful action (tap an order) possible within ~3 s game clock of Play.
- [x] Hand guides order → cat → Menu, coffee upgrade highlighted, first upgrade reached in session 1.
- [x] No rewarded button on the café HUD; rewarded offers only in the Menu panel / away modal, labelled "Watch ad".
- [x] No interstitial after a rewarded ad within 90 s.
- [x] Bonds level up from petting, give hearts, show a bow (Lv 3) and photo card (Lv 5); old saves load.
- [x] 0 console errors; builds and portal tests pass.
- [ ] Source budget ≤ 90 KB: **not met** (see §5).

## 4. Implementation
- `src/games/cat-cafe/game.js`: `firstRun()`, framing in `home()`, tutorial reorder + goal chip, `rw()`/`brk()` ad
  wrappers, boost moved into `R_.st`, bonds (`BL/BN/BH`, `bondLv`, `bondUp`, `bow`), Cats panel rows.
- `index.html`: removed `#bAd2`; added `#goal` chip. `style.css`: `.goal`, `.buy.hl`, `.bond`, `.cat.gold`, `.pc`.
- `README.md` updated (ads + v2 section). `LICENSES.md` unchanged (no new assets: the bow is procedural spheres).

## 5. Tests and results
| Test | Result | Evidence |
|---|---|---|
| FTUE before, desktop / phone (real clicks / touch) | first order tap **6.5 s / 6.9 s game clock** after Play, behind a 56-word modal (reading time not counted) | `before/desk-*`, `before/mob-*`, `*-result.json` |
| FTUE after, desktop / phone | first order tap **2.7 s / 2.9 s game clock**, no modal; hand steps order → pet → keep brewing → Menu; **first coffee upgrade bought at 26.4 s / 26.1 s game clock** | `after/desk-01…12`, `after/mob-01…12`, `after/*-result.json` |
| Ad placement A: rewarded 2× boost watched in Menu, then Garden Terrace bought | rewarded calls `["boost2x"]`, **interstitials `[]`**, HUD ad buttons `[]` | `after/ads-check.json`, `after/ads-A-*.png` |
| Ad placement B: no rewarded, terrace bought | interstitials `["expansion"]` (still works at a natural break) | same |
| Before HUD vs after HUD (returning player) | before: "Watch ad: 2× earnings" on HUD; after: none | `before/migrate-03-cafe.png`, `after/migrate-03-cafe.png` |
| Bonds: preset save (Mochi 24 pts, Pumpkin 100), real click "Pet Mochi" | toast "💞 Mochi: Bestie! +3 hearts · bow", hearts 3 → 7, rows "♥♥♥♡♡ Bestie · 25/50", "♥♥♥♥♥ Family", photo card frame | `after/bond-check.json`, `after/bond-0*.png`, crop `bond-02-crop-pumpkin-bow.png` |
| Old-save migration (baseline save format, away 2 h) | loads; away modal (+27K, Watch ad / Collect); stations, cats, coins kept; no tutorial hand; bonds `{}`; Menu shows the boost offer | `after/migrate-*.png`, `after/migrate-result.json` |
| Website build (`public/play/cat-cafe`, three.js served locally) 1280x720 + 390x844 | title → playing, 0 errors | `dist/qc/v2-website-smoke.json` |
| `python3 build.py`, `python3 tools/portal/build_portal.py`, `test_portal.py jam,crazygames cat-cafe,…`, `build_portal.py itch` + `test_portal.py itch` | all exit 0, 0 errors | `dist/qc/v2-test_portal.log` |
| Console | 0 errors in every run; only SwiftShader "GL Driver Message … Performance" warnings (same in baseline runs) | `*-result.json` |

Every screenshot listed was opened and looked at.

## 6. Not verified / deferred / owner decisions
- **Source budget: 94,438 bytes of game source (js/html/css) vs the SPEC's 90 KB (92,160 B).** The baseline was already
  at 91,991 B (169 B headroom). The FTUE + ads change alone is ~1 KB; bonds add ~1.5 KB. Options: accept, drop bonds,
  or re-compact older code. I did not delete existing features to make room.
- Real-device pacing (the 26 s to first upgrade assumes ≥ 20 fps); feel of the hand timings with real players.
- The bow is small and best seen from the front (see crop); a bigger accessory is a design follow-up.
- K2 daily stray visitor, K3–K5: not built. Shared `_shared/daily.js` / next-goal component: not integrated (as instructed).
- Ads were mocked offline (no AdSense / CrazyGames SDK loaded); I counted calls to the ads adapter, not real ad playback.

## 7. Shared daily kit integration (roadmap #1 / #2 / K3 streak part / K5) — 2026-12-10, uncommitted

- **Title**: "Daily Rush Hour" button gets a sub-label = kit label + long aria-label; info line = rank · cats ·
  `DL.streakLabel()` (was "… · New Rush in 13h 14m"); refreshed every 30 s on the title. HUD Rush button: "Not played
  yet" / "Done ✓ · next in …" (was "Daily challenge!" / "Best 12 · new in …").
- **Streak**: no longer counted on boot. A day counts when the first order is served (tapping the bubble speeds it
  up; orders also brew slowly on their own, so an open café counts once a guest is served) or Rush Hour ends (`DL.dailyDone({score})`, Rush started the same UTC day). `streak`/`vday` migrated once,
  no longer written. The kit uses the game's own `now()`.
- **Result**: Rush result gets the next-goal panel (net worth to the next café rank, K5) + daily/streak chips.
- **Milestones**: toast only, **left unclaimed** (no cosmetic that is not also an economy item; K3's decor reward
  needs design). Owner decision.
- **Share**: Rush = `Purrfect Cat Café · Rush Hour #1209 · ☕ 18 served · ⭐⭐ · 🔥7 Can you beat me?` + URL.
- Budget: still over 90 KB (`dist/qc/v2-daily/sizes.txt`).

Test: `tests/shared/e2e_daily_cat_cafe.py desk|mob` (harness `tests/shared/e2e_daily_lib.py`), 1280x720 mouse and
390x844 touch, Playwright fake clock from 2026-12-09 10:45:30 UTC, old-format save written before the first load.
Evidence: `dist/qc/v2-daily/cat-cafe/` (`desk|mob-result.json`, `*-e2e.log`, numbered screenshots). Pass/fail of every
check is in the result JSONs; all of them were observed in the run (helpers used are named in the script docstring).
