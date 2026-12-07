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
- Rewarded (opt-in): `boost2x` "▶ Watch ad: 2× earnings for 5 min" (HUD, after tutorial), `double_offline`
  (away modal), `instant_upgrade` (Menu panel, cheapest unaffordable station, 3 min cooldown).
- Interstitial: `expansion` after unlocking a room, `branch` after a new branch (on closing the modal).

## Debug API (`window.__game`)
`state`, `start()`, `debugCoins(n)`, `debugHearts(n)`, `upgrade(i|'coffee'|'cake'|'tea'|'shake')` (free),
`adoptCat(0-11)` (free), `spawnCustomer()`, `tick(sec)` (fast-forward economy), `petCat(i)`, `stats()`, `serve()`,
`unlockRoom(1|2)`, `buyDecor(id)`, `hire(0|1)`, `branch()`, `startRush()`, `rushServe()`, `endRush()`,
`openSheet(id)`, `closeSheet()`, `closeModal()`, `view(x, z, zoom)`, `away(sec)` (call before `start()`).

## Files
`index.html`, `style.css`, `game.js` (state, economy, AI, UI), `world.js` (procedural models/rooms), `audio.js` (synth).
Sources are whitespace-compacted to stay under the 90 KB budget.
