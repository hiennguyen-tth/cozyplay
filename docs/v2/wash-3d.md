# Satisfying Wash 3D — v2 work log (roadmap #7 / W4 ad clean-up, acceptance F1 + F2)

- Date: 2026-12-10. Release engineer (AI agent). **Not committed, not deployed.** Owner review pending.
- Scope: the two wash-3d FAILs of `docs/compliance/ACCEPTANCE_V2.md` (F1 rewarded button on the spraying HUD,
  F2 rewarded offer + interstitial from the same result screen). The shared daily kit / next-goal integration was done
  earlier (see `docs/v2/SHARED_KIT.md`) and is unchanged here.
- Wash 3D is **not** an OpenGame-frozen entry: no `/*<v2>*/` gating; its jam/itch packages get the change too
  (there the buttons read "🎁 Bonus: …" and grant the bonus with no ad, as before).
- Evidence: `dist/qc/release/` (`logs/wash-3d-ads-{desk,mob}.json`, `shots/wash-3d/ads-*.png`,
  `shots/sheet-wash-ads-{desk,mob}.jpg`, script `scripts/wash_ads.py`).

## 1. Review (what the acceptance review found, re-read in the code)

| Finding | Where (before) | Confirmed |
|---|---|---|
| F1: "▶ Watch ad: turbo nozzle for this job" pill (`#bTurbo`) shown on the HUD for every career job, **while spraying** | `index.html` `#bTurbo` in `#hud`; `showHud()` un-hid it; `$('bTurbo').onclick` | yes (code + acceptance shots `dist/qc/acceptance-v2/shots/wash-3d/oldsave-*-02-spraying.png`) |
| F2: result sheet always shows "▶ Watch ad: 2× coins" **and** "Next job ▶" / "Try again" call `Ads.interstitial('next-job')`, "Menu" calls `Ads.interstitial('menu')` — rewarded offer + interstitial from one screen | `showDone()` | yes (acceptance log `{"t":"inter","n":"next-job","screenAdBtns":["#dAd …"]}`) |
| No per-game v2 doc / checklist existed for wash-3d | `docs/v2/` | yes (this file) |

## 2. Ideas considered
1. Hide `#bTurbo` once the first spray starts (rejected: still an ad button on the active gameplay HUD before/at start).
2. **Pre-job card before spraying** with "Start washing ▶" (big, primary) and "▶ Watch ad: turbo nozzle for this job"
   (chosen; W4 in the roadmap). The 3D object is already built and visible behind the card, the HUD is hidden.
3. Offer turbo for the *next* job on the result sheet (rejected: would be a second rewarded offer on the result screen).
4. Result screen: keep 2× coins everywhere and drop all interstitials (rejected: removes every interstitial in the game)
   vs **alternate**: rewarded 2× on every other career result, interstitial only on results without an offer (chosen).
5. Global "no interstitial within N s of any rewarded ad" guard like cat-cafe's 90 s (not done: not required by the
   "one ad type per screen" rule; owner decision, see §6).

## 3. Design
**Pre-job card** (state `'ready'`)
- Shown for career jobs once the tutorial is done (`S.tut`, i.e. from the 2nd finished job / for returning players):
  Play, Jobs panel, Next job. Not shown for the very first job (tutorial hand goes straight to spraying), Speed Wash,
  Daily, or the debug hooks `__game.start()` / `loadJob(i)`.
- Content: "Job N of 23", object name, coin reward (incl. polish bonus), **Start washing ▶** (focused, Enter/Space
  start), **▶ Watch ad: turbo nozzle for this job**. A tap on the dimmed backdrop also starts the job.
- Turbo: `Ads.reward('turbo-nozzle')`; on success the job starts with turbo on and the toast "Turbo nozzle on for this
  job! 💨"; if refused the card stays with the button re-enabled. `Ads.gameplayStart()` is called only when spraying
  starts (`beginJob()`), never on the card.
- The HUD has **no ad button** at all (`#bTurbo` removed from `index.html`, `style.css`, `game.js`).

**Result sheet: one ad type per screen**
- `offer = career && S.total % 2 === 1` (1st, 3rd, 5th… finished job overall). With the offer: "▶ Watch ad: 2× coins"
  is shown and Next / Menu request **no** interstitial.
- Without the offer (other career results, every Speed Wash / Daily result): no rewarded button; Next / Try again /
  Menu may request `Ads.interstitial('next-job' | 'menu')` (the website adapter still rate-limits to one per 60 s; the
  CrazyGames SDK applies its own limits).

## 4. Acceptance checklist
- [x] No ad-labelled button visible on the HUD while spraying (career with/without turbo, Speed Wash), both sizes.
- [x] Turbo offer appears only on the pre-job card, before spraying; the `turbo-nozzle` reward call is made from a
      screen whose only ad button is the turbo one; the job then starts with turbo on.
- [x] "Start washing ▶" starts the job with no ad call.
- [x] A result screen that shows "Watch ad: 2× coins" never requests an interstitial (Next job, Menu).
- [x] A result screen without the offer may request an interstitial, and its logged `screenAdBtns` is empty.
- [x] First-ever job: no card, tutorial hand, unchanged.
- [x] 0 console errors; jam/itch packages label the button "🎁 Bonus: turbo nozzle for this job".
- [x] Works on the minified website build (release step B).

## 5. Test (real input, minified website build `public/play/wash-3d`)
Script `dist/qc/release/scripts/wash_ads.py desk|mob` (harness `rel_h.py`, adapted from the acceptance harness):
fresh profile, real clicks (1280x720) / touch taps and CDP touch drags (390x844) on every button and for spraying.
Each job is finished with the `__game.debugCleanAll()` helper after real spraying (SwiftShader is too slow to clean
100 % by hand); this is the only helper used. Ads adapter calls are logged with the ad buttons visible at the last tap.

| Step | Desk 1280x720 | Phone 390x844 |
|---|---|---|
| Job 1 (first ever): state after Play / HUD ad buttons while spraying | `playing` / `[]` | `playing` / `[]` |
| Result 1 ad buttons → tap 2× → tap Next job | `[#dAd 2× coins]` → `reward double-coins` → **no** interstitial | same |
| Job 2: pre-job card, HUD hidden, ad buttons | `ready`, HUD hidden, `[#jTurbo turbo]` | same |
| Tap turbo → state / HUD ad buttons while spraying | `reward turbo-nozzle` (screen: only `#jTurbo`) → `playing` / `[]` | same |
| Result 2 (no offer) → Next job | ad buttons `[]` → `inter next-job` with `screenAdBtns: []` | same |
| Job 3: card → Start washing | no ad call → `playing`, HUD ad buttons `[]` | same |
| Result 3 (offer) → Menu | `[#dAd 2× coins]` → **no** interstitial → title | same |
| Speed Wash: HUD while spraying / result / Menu | `[]` / no ad button / `inter menu` with `screenAdBtns: []` | same |
| Verdicts | all three `true`, 0 console errors | all three `true`, 0 console errors |

All 14 screenshots (`shots/wash-3d/ads-{desk,mob}-0*.png`, contact sheets `shots/sheet-wash-ads-*.jpg`) were opened and
looked at: card readable at both sizes, no overlap, result sheets fit without scrolling.
Also: `tools/portal/test_portal.py jam,crazygames wash-3d` pass; smoke `shots/wash-3d/smoke-*` (title → Play → spray, clean %
rises, 0 errors) at both sizes.

## 6. Not verified / owner decisions
- Real ad playback (AdSense H5 / CrazyGames SDK) was mocked: calls to the adapter were counted, not real ads.
- A rewarded ad on one screen can be followed by an interstitial on the next screen (e.g. turbo watched on the card,
  then the job's result has no offer → Next requests `next-job`, ~20–40 s later in my runs). Allowed by the "one ad type
  per screen" rule; a cat-cafe-style 90 s guard is an owner call (fewer interstitials).
- The extra tap per job (card) for returning players: pacing/feel with real players not measured.
- Size: see the release size table (minified website build) — still over 90 KB all-in (owner accepted the overage).
