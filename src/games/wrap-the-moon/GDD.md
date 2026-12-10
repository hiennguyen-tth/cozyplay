# Gift-Wrap the Moon: Game Design Document

**Pitch.** It's December, and somebody has to gift-wrap the Moon: all 37,936,000 km² of it, one ribbon at a time.

**Genre:** absurd-scale incremental / clicker. **Session:** first wrap in about 30–55 minutes (see Pacing), then
optional "next Moon" runs with a permanent speed bonus. **Platforms:** desktop (mouse + keyboard) and phone
(touch, portrait or landscape). **Slug:** `wrap-the-moon`. Storage key `cozyplay.wrap-the-moon`.

## Core loop
1. **Tactile action.** Swipe across the Moon (or tap it, or press Space). A ribbon flies around the Moon along your
   swipe direction and the counter jumps by your tap value. Every wrapped km² also gives 1 ✨ sparkle to spend.
2. **Visible progress.** A giant counter ("1,234 km² of 37,936,000 km²", exact %), a progress bar, and the Moon
   itself: its grey surface disappears under painted ribbons. Coverage on screen follows
   `(wrapped/total)^0.45` so early progress is visible; the counter always shows the exact value.
3. **Upgrades and automation.** Spend sparkles on tap upgrades (Wider Ribbon line), Festive Fingers (taps also
   wrap a share of your per-second rate) and six helper types that wrap on their own and visibly orbit the Moon.
4. **Milestones.** 20 real lunar places. The 11 big ones give ×1.12 to all wrapping, and 9 smaller waypoints give ×1.03. Every one pins a bow on the Moon and unlocks a new ribbon colour, so something new happens every 2–4 minutes.
5. **Ending and prestige.** At 100% a giant bow ties itself on top, the camera pulls back to show Earth receiving
   its present, and a summary appears. "Wrap the next Moon" resets the run and adds a permanent +50% per Moon.

## Economy (all numbers live in `econ.js`)
- Tap: `2^ribbonLevel × mult + fingers% × perSecond`. Starts at 1 km².
- Global `mult = (product of milestone bonuses) × (1 + 0.5 × moonsWrapped) × (2 while the ad boost runs)`.
- Helper cost `base × 1.15^owned`. Helper ×2 upgrades unlock at 10 / 25 / 50 owned, cost base × 5 / 30 / 200.

| Helper | Base cost ✨ | km²/s each | Flavour |
|---|---|---|---|
| Elf Helper | 15 | 0.18 | tapes ribbon on by hand |
| Reindeer Team | 160 | 1.35 | gallops laps with ribbon in tow |
| Bow Cannon | 2,000 | 9 | fires pre-tied bows at craters |
| Sleigh Squadron | 26,000 | 72 | twelve sleighs in ribbon formation |
| Orbital Spool | 340,000 | 500 | a city-sized spool unrolling in orbit |
| Comet Courier | 4,400,000 | 3,800 | comets drag ribbon tails |

| Tap upgrade (×2 tap each) | Cost | | Festive Fingers line | Cost | Tap adds |
|---|---|---|---|---|---|
| Wider Ribbon | 40 | | Festive Fingers | 3,000 | 3% of km²/s |
| Double-Sided Tape | 600 | | Nimble Mittens | 50,000 | 6% |
| Satin Ribbon | 9,000 | | Jingle Gloves | 800,000 | 10% |
| Velvet Ribbon | 140,000 | | Cosmic Mittens | 12,000,000 | 15% |
| Golden Ribbon | 2,200,000 | | | | |
| Starlight Ribbon | 35,000,000 | | | | |

Milestones (fraction of 37,936,000 km²; waypoints marked *): Tranquility Base 0.001%, Crater Kepler 0.01%,
Crater Aristarchus* 0.025%, Surveyor Crater* 0.05%, Crater Copernicus 0.1%, Crater Plato* 0.3%, Sea of Moisture* 0.6%,
Sea of Crises 1%, Sea of Nectar* 2%, Sea of Clouds* 3.5%, Sea of Serenity 5%, Apennine Mountains* 7.5%, Crater Tycho 10%,
Sea of Rains* 16%, Ocean of Storms 25%, Crater Clavius* 36%, The Near Side 50%, The Far Side 75%, Shackleton Crater 90%,
The Whole Moon 100%.

**Shooting stars** cross the sky every 40–80 s and stay for 9 s. Catching one (tap it, or press S) wraps
max(40 s of helper output, 25 taps). **Offline progress:** 50% of the helper rate, capped at 2 hours, shown in a
"While you were away" card. **Rewarded ad (optional):** "▶ Watch ad: 2× wrapping for 3 min" (available after the
first milestone, 5 min cooldown) and "▶ Watch ad: double it" on the offline card. **Interstitial:** only when you
start the next Moon (a natural break). Nothing ever requires an ad.

## Pacing targets and simulation results
Targets: first upgrade < 30 s, ending reachable in ~30–60 min, idle optional. `node tests/sim.mjs` runs the real
`econ.js` with a greedy buyer, no ads and no offline time (full output in DEVLOG.md):
active (5 taps/s) 29:44, casual (2 taps/s) 39:27, mostly idle (0.5 taps/s) 53:44, naive buyer (always the cheapest
item) 54:29; first upgrade at 8 s / 20 s / 30 s / 7.5 s. Longest stretch with nothing new after the first minute:
2:43 / 2:27 / 3:16 / 3:55. (Second tuning pass, 9 Dec, after the review asked for every player type to finish within
30–60 min and for something new every 2–3 min.)

## Juice list
- Ribbon lap: a 3D candy-stripe ribbon sweeps around the Moon along the swipe, then sparkles where it lands.
- Moon squash (a quick scale pulse) on every tap, floating "+12 km²" texts, sparkles flying to the counter.
- Painted ribbons appear on the Moon texture as they unroll; bows pop onto the Moon at milestones.
- Helpers orbit (elves on a candy-cane platform, reindeer, cannons, sleighs, spools, comets with ribbon tails).
- Shooting star button with a trail. Milestone banner + confetti. Finale: giant bow, camera pull-back, Earth.
- Sounds (WebAudio, no files): ribbon swish (filtered noise), soft paper rustle, tap "tick" whose pitch rises with
  combo, coin chime on purchase, sleigh-bell jingle on milestones, star catch arpeggio, finale music-box tune,
  optional soft music-box loop (off by default).
- Reduced motion: no camera shake, fewer particles, no Moon squash.

## UI
- Loading bar → title (CSS gradient logo with bounce, 3D Moon slowly turning behind): Play / Continue (pulses),
  How to play, Settings, Share. Continue shows your % wrapped.
- HUD: counter pill with progress bar and %, sparkles pill, rate pill, pause/settings button, stats button,
  boost button (when offered). Shop: right column on desktop, collapsible bottom sheet on phones.
- Settings: sound volume slider, music on/off + volume, reduced motion, number format (short 1.2M / full),
  reset progress (two-step confirm). Stats: time played, taps, stars caught, km²/s, Moons wrapped, best wrap time.
- Save: localStorage every 5 s, on purchase, on milestone and on `visibilitychange`; wrapped in try/catch.

## Controls
| | Desktop | Phone |
|---|---|---|
| Wrap | click or drag across the Moon, or Space / Enter | tap or swipe across the Moon |
| Buy | click a shop row, or keys 1–9 for the n-th row | tap a shop row |
| Catch star | click it, or S | tap it |
| Pause | Esc / P | pause button |

## Accessibility
Real `<button>`s with labels and visible focus; holding Space repeats at most 8 wraps/s, so nobody has to mash.
Colour is never the only signal (affordable rows also get a "Buy" label). `prefers-reduced-motion` respected and
switchable. Text ≥ 13 px on phones; numbers formatted with separators.

## Acceptance checklist (status on 2026-12-09 is in DEVLOG.md, "QA results")
- [ ] Title → play → first upgrade with real input in < 30 s
- [ ] Several upgrades, a milestone (bow + banner), save → reload → Continue restores exactly
- [ ] Ending reachable (debug fast-forward is a documented flag, `?debug=1`, and disables nothing else)
- [ ] 1280×720 and 390×844 screenshots without overlap or cut-off text; 0 console errors/warnings
- [ ] Works with no ads at all; ads never block progress; jam build labels bonuses "🎁 Bonus"
- [ ] `build_portal.py` + `test_portal.py jam,crazygames wrap-the-moon` pass
- [ ] Simulation numbers within target and reported
