# Purrfect Cat Café (`cat-cafe`)

Cozy 3D idle/tycoon: run an isometric diorama café full of procedurally built cats. Customers queue,
order at the counter, sit, sip, pet your cats and tip. Upgrade, decorate, hire staff, expand, then open a new branch.

## Controls
- Tap/click an order bubble (or the station / customer) to brew faster. Tap cats to pet them (purr + hearts).
- Tap the cup bubble over a used table to clean it. Drag to pan, pinch / mouse wheel to zoom.
- Keys: `1`–`6` open panels, `Space` brews, `Esc` closes panel / pauses. Rush Hour: `1`–`4` = treat buttons.

## Features
- 4 stations (coffee, cake, tea, shake) with levels; visible model evolution at Lv 10 / 25 / 50.
- 12 cat breeds (name, breed, personality, earnings bonus); behaviours: nap, knead, chase yarn, jump onto
  shelves/cat tree/sofa/perch, visit seated guests, blink, tail sway. Petting = synth purr/meow + hearts.
- Staff (barista: auto-brew 3 levels; cleaner: walks to and wipes tables), 8 decor items + 6 wallpapers (comfort),
  Garden Terrace (x1.5) and Rooftop Lounge (x2) expansions, New Café Branch prestige (+100% each).
- Offline earnings (capped 2-6 h, 20 % / 50 % with barista) with a "While you were away" modal. Daily missions.
- Competitive: leaderboards `worth` (lifetime coins), `cats`, `rush` (best) and `daily-<seed>` (Rush Hour),
  60 s seeded **Daily Rush Hour** (tap the matching treats; patience bars), rank badges Bronze-Diamond
  (net worth / rush score), visit streak, nickname prompt, Share (navigator.share / clipboard).
- Saves to `localStorage['cozyplay.cat-cafe']`; numbers formatted 1.2K / 3.4M / 5B.

## Ads (`../_shared/ads.js`)
- Rewarded (opt-in, never on the café HUD): `boost2x` "▶ Watch ad: 2× earnings for 5 min" (top of the Menu panel,
  after the tutorial), `double_offline` (away modal), `instant_upgrade` (Menu panel, cheapest unaffordable station,
  3 min cooldown).
- Interstitial: `expansion` after unlocking a room, `branch` after a new branch (on closing the modal). Skipped when a
  rewarded ad was requested in the last 90 s (no interstitial right after a rewarded offer).

## v2 (Dec 2026, see docs/v2/cat-cafe.md)
- First launch: no How-to-play modal (it stays in Pause → How to play). A first guest walks in at once; the hand
  points at the order bubble → the cat ("Pet Mochi…") → Menu when coins ≥ 8 (the coffee upgrade pulses), with a
  "Goal: 8 coins…" chip meanwhile. Rush Hour button appears after the tutorial. Camera starts on counter + tables.
- Cat bonds: petting a cat (max one point per cat per 6 s) raises its bond: Lv 1–5 at 3/10/25/50/100 points, rewards
  +1/+2/+3/+5/+10 hearts, a bow on the 3D cat at Lv 3, a gold "photo card" in the Cats panel at Lv 5. Earnings unchanged.
  Save field `bond` ({breedIndex: points}); old saves load with `{}`.

## Debug API (`window.__game`)
`state`, `start()`, `debugCoins(n)`, `debugHearts(n)`, `upgrade(i|'coffee'|'cake'|'tea'|'shake')` (free),
`adoptCat(0-11)` (free), `spawnCustomer()`, `tick(sec)` (fast-forward economy), `petCat(i)`, `stats()`, `serve()`,
`unlockRoom(1|2)`, `buyDecor(id)`, `hire(0|1)`, `branch()`, `startRush()`, `rushServe()`, `endRush()`,
`openSheet(id)`, `closeSheet()`, `closeModal()`, `view(x, z, zoom)`, `away(sec)` (call before `start()`).

## Files
`index.html`, `style.css`, `game.js` (state, economy, AI, UI), `world.js` (procedural models/rooms), `audio.js` (synth).
Sources are whitespace-compacted to stay under the 90 KB budget.
- v2 shared daily kit (`docs/v2/SHARED_KIT.md`): `_shared/daily.js` = Rush Hour label on the title and HUD, UTC reset, forgiving streak (a day counts when the first order is served or Rush Hour ends; was: every visit). Old `streak`/`vday` migrated once and no longer written. Milestones: toast only, unclaimed (no streak cosmetic yet). Rush result: `_shared/nextgoal.js` panel (net worth to the next café rank) + daily/streak chips; Rush share = kit emoji line. Debug: `__game.daily`.
- v2.1 (`docs/v2.1/cat-cafe.md`): streak milestones unlock cat accessories (Bell collar, Flower crown, Chef hat, Gold collar; Cats tab); Rush result buttons above the nickname prompt. Debug: `accInfo()`.
