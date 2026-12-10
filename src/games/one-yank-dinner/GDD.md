# One Yank Dinner: Game Design Document

**Pitch.** It's a snowy evening in a log cabin. The holiday table is set with plates, candles, glasses, cider and a
roast. One swipe whips the tablecloth out from under all of it. Did everything stay put?
**Tagline:** "Pull the cloth. Keep the dinner."
**Genre:** physics skill toy / one-more-try arcade. **Session:** a yank takes about 3 s. A run (Dinner Party) lasts 1–3 minutes.
**Platforms:** desktop and mobile browsers, portrait and landscape.

## Core loop
1. A new table is set. Dishes drop onto the plaid tablecloth with a bounce. The cloth hangs over all four sides of the table.
2. Read the table. Things near the side you pull *toward* ride the cloth the longest, so they get dragged the furthest and are
   closest to that edge. Tall, narrow things (candles, bottles) tip over if they are dragged for too long.
3. **Swipe** in any direction. The cloth follows your finger, and when you let go it keeps flying at the speed you
   released it. A fast, straight flick is a clean trick. A slow drag carries the dinner with it, often off the table.
4. Everything settles. Each item still standing on the table scores its value. Items that barely moved (< 5 mm) score
   ×1.5 as **Untouched**. Items that fell off or toppled are **broken**.
5. A table with nothing broken is **Clean**: +50, the clean streak grows and you get back one spare dish (max 5). Every broken item
   uses up one of your **5 spare dishes**. The run ends when a breakage leaves you with none. Tables get fuller, the cloths get grippier and the dishes get taller.
   *(Changed during the build: the first version, "lose a heart for any breakage", ended every run around table 8, see DEVLOG.)*

## Controls (one-touch friendly)
| Action | Touch / mouse | Keyboard |
|---|---|---|
| Yank | press anywhere, swipe in a direction and release mid-swipe (a flick). Any direction works | ←↑→↓ / WASD set the direction (15° steps), hold Space or Enter to wind up, release to yank |
| Slow drag (to nudge the cloth) | press and drag slowly. The cloth follows, and stops when you stop | (none) |
| Pause | ⏸ button | Esc / P |

Mapping: the cloth follows the finger across the table surface (screen motion is projected through the camera, ×1.25). During a drag,
physics advances by the pointer events' own timestamps, so it does not depend on frame rate. Release speed is measured
over the last 80 ms of pointer samples and capped at **4.5 m/s**. If the finger rests for more than 60 ms before lifting, that counts as a stop, not a yank.
Any firm flick reaches the cap on any device, so the leaderboard rewards the choice of direction and a clean flick, not hardware.
On keyboard, the wind-up meter swings from 0 to 1 and back (0.9 s each way). Release speed = meter × 4.5 m/s, so keyboard players time the release.

## Physics (physics.js, our own code, no library)
- The table plane is 2D: x is across (−0.75..0.75 m), y is depth (−0.5..0.5 m, +y away from the camera). The cloth is a rigid
  rectangle (table + 0.22 m overhang on every side) moving with velocity c. Its drape over the edges is computed for the visuals only.
- Items are discs (base radius r, mass m) with a height h, a centre-of-mass height h_c and a grip factor k.
- **On the cloth:** kinetic friction μ_c·k·g pulls the item toward the cloth velocity. If the relative speed would cross
  zero in this step, the item sticks and moves with the cloth (that is how slow drags carry dinner away).
  **On bare wood:** friction μ_t = 0.45 brings it to rest.
- **Tipping (tall items):** a 1-D inverted pendulum on the base rim, with tilt θ ≥ 0 in a direction d.
  θ'' = (a_lag·h_c·cosθ + g·(h_c·sinθ − r·cosθ)) / (h_c² + r²), where a_lag is the base acceleration component that makes the top
  lag. Tilting starts only when a_lag·h_c > g·r. Returning to θ = 0 bounces back (a 0.3 restitution wobble). Past the
  critical angle atan(r/h_c) the item **topples**. Collisions kick θ' too.
- Contacts are disc-disc impulses (restitution 0.3) with positional correction. With a fixed step of 1/240 s, an item at the cloth cap of 4.5 m/s
  moves 1.9 cm per step, and the smallest pair of radii sums to 4.8 cm, so items cannot tunnel through each other. (Measured: no item exceeded 2.92 m/s in 6,000 random yanks.)
- An item whose centre leaves the table rectangle falls (it tumbles to the floor and shatters, visual only).
- Deterministic: the same table and the same yank give the same result.

## Items
| Item | r (m) | h_c (m) | grip k | value | tips? |
|---|---|---|---|---|---|
| plate | 0.11 | 0.012 | 1.0 | 10 | no |
| bowl | 0.075 | 0.025 | 1.0 | 12 | no |
| mug of cocoa | 0.045 | 0.045 | 1.0 | 12 | rarely |
| wine glass | 0.03 | 0.08 | 0.9 | 15 | yes |
| candle in holder | 0.024 | 0.105 | 1.25 | 20 | yes, easily |
| cider bottle | 0.036 | 0.12 | 1.0 | 25 | yes |
| flower vase | 0.04 | 0.1 | 1.1 | 25 | yes |
| teapot | 0.07 | 0.06 | 1.0 | 30 | rarely |
| cake | 0.1 | 0.06 | 1.0 | 40 | no |
| roast on platter | 0.16 | 0.05 | 1.0 | 50 | no |

## Scoring
- Table score = Σ value of surviving items (×1.5 if untouched) × combo, + 50 if Clean.
- Combo = 1 + 0.25 × clean streak before this table (cap ×3).
- Run score = Σ table scores. Spare dishes: 5. −1 per broken item, +1 per Clean table (max 5). Game over when a breakage leaves 0.

## Difficulty curve (table index t, seeded)
| t | items | cloth μ_c | new items | placement |
|---|---|---|---|---|
| 0 | 3 | 0.16 (silk) | plate, bowl, mug | 14 cm from the edges |
| 1 | 4 | 0.18 | + wine glass | |
| 2 | 5 | 0.20 (linen) | + candle, roast | |
| 3 | 6 | 0.22 | + bottle | |
| 4 | 7 | 0.24 (cotton) | + cake, vase | items may sit closer to the edges |
| 5+ | 8 → 12 | up to 0.38 (flannel → wool) | + teapot | margins shrink to 3 cm |
Cloth μ = 0.16 + 0.02·t (+ up to 0.02 random from t = 5), capped at 0.38. Measured by tests/sim.mjs (20 seeds per tier, 24 directions at 4.5 m/s):
t = 0–4 can always be cleared Clean. At t = 5, 17/20 seeds can be cleared Clean, at t = 8 6/20, and at t = 10 1/20. A bot that picks the best of 24 directions reaches table 9 (median).

## Modes
- **Dinner Party** (endless, 5 spare dishes). Board `best`.
- **Daily Feast:** seed `LB.dailySeed()`. Everyone gets the same 5 tables (t = 1..5). There is no spare-dish limit, so breakage just
  scores less. Unlimited attempts, and your best counts. Board `daily-<seed>`, with a countdown to the next one on the title.
- Lifetime **Clean tables** board `cleans` (the total/season board).

## Meta / retention
- `localStorage` key `cozyplay.one-yank-dinner`: best, clean total, runs, best daily per seed, streak, sound/music, tutorial flag.
- Rank badges by best: Bronze < 200 ≤ Silver < 600 ≤ Gold < 1200 ≤ Platinum < 2000 ≤ Diamond. A bot that tries 24 directions
  scores a median of about 2,100, so Diamond needs near-perfect direction choice.
- Day streak (🔥 n-day streak). Share via `navigator.share` or the clipboard, with the page URL. Hidden on portal builds (`data-share`).
- "New best!" plus a nickname prompt with `LB.privacyNote()` when no name is set.

## Ads (never required)
- Rewarded: on game over, "▶ Watch ad: +2 spare dishes, keep going", once per run, never in the Daily Feast (`Ads.reward('extra-spares')`).
- Interstitial: `Ads.interstitial('retry' | 'menu')` only after a finished run or daily.

## Juice list
Dishes drop in with squash and bounce. The cloth drapes over the edges and ripples while it moves, then flies off and
flutters away. A whip-crack whoosh plays, louder the faster you yank. Candles flicker, wobbling glasses ring with a pitch
per item, and juice sloshes. Toppling items clatter. Items that fall off tumble and shatter with shards and splashes, with
a camera shake (none under reduced motion). On a Clean table: confetti, a "+120" counter flying to the score, and the
streak pill pulses. Snow falls past the window, a fire flickers, string lights twinkle, and the title camera drifts.

## UI
Loading → title (CSS gradient logo with a bouncing "YANK", the 3D table behind, pulsing Play, Daily Feast with a
countdown, 🏆, ?, ⚙, rank/streak/best badges) → HUD (score, spare dishes, table #, streak ×, cloth name, ⏸). A swipe-hint hand
appears on the first table. A result banner after each yank. A game-over card with score, best, New best!, rank, Clean
tables, nickname prompt, and buttons for Play again, ▶ continue, 🏆, Share and Menu. Settings: sound, music, reset
progress (with confirm). How to play: 4 short steps.

## QA hook (`window.__game`)
`state` ('loading'|'title'|'playing'|'paused'|'over'), `phase` ('set'|'ready'|'yank'|'result'), `mode`,
`start()`, `startDaily()`, `yank(dirRad, speed)` (dir 0 = toward the player), `info()`, `physStats()`, `debugLose()`,
`fast(n)` (physics speed multiplier for automated tests).

## Acceptance checklist
- [ ] Title → Play → real swipe yank → result, at 1280×720 and 390×844
- [ ] Broken items use up spare dishes, a Clean table grows the streak and returns a spare. Game over when the spares run out. Play again works
- [ ] Daily Feast: the same 5 tables after a reload, and it ends after 5 with its own board
- [ ] Settings: sound and music toggle. Reset asks to confirm
- [ ] Best score survives a reload
- [ ] Leaderboard panel from the title and from game over. The nickname prompt shows the privacy note
- [ ] Rewarded continue (+2 spares) is optional and once per run
- [ ] 0 console errors and warnings in a full session
- [ ] Physics: thousands of automated yanks with 0 NaN, no lasting overlap > 1 mm, no energy gain from contacts, and items never
      faster than the cloth cap
- [ ] Portal packages (jam, crazygames) build and pass `test_portal.py`
- [ ] Source ≤ 90 KB, no asset files, three.js 0.187 via importmap
