# Satisfying Wash 3D (`wash-3d`)

Cozy ASMR cleaning game: spray mud, moss, rust and soot off 23 procedural 3D objects on a
turntable in a sunny backyard and watch the bright pastel colours reappear.

## Controls
- **Spray:** hold & drag on the object (mouse left / one finger), or hold **Space**.
- **Spin / tilt:** right- or middle-drag, two-finger drag, the spin buttons, or arrow keys.
- **Zoom:** wheel, pinch, the + / − buttons, or `+` / `-`. **Esc / P** pauses. `1` water, `2` soap.

## Features
- Dirt system: every job gets a 512² atlas `CanvasTexture` mask (R = grime, G = soap foam, B = moss/rust variant).
  UVs of every part/face group are re-packed into the atlas at uniform texel density. A
  `MeshPhysicalMaterial` with an `onBeforeCompile` patch blends the clean colour/pattern with noisy grime,
  a darker wet rim, pink foam, clearcoat that disappears under dirt, and polish glints.
- The spray raycasts the object, takes the hit UV, and stamps a soft elliptical brush. The brush is sized in world
  units using the hit triangle's UV Jacobian. Only the changed rectangle is re-uploaded (`copyTextureToTexture`).
- % clean comes from a 128² cell grid. Only cells seen in a 32-view visibility bake are counted.
  Each part dings, flashes and sparkles at 94 %, and the job completes at 95.5 %.
- Nozzle with an instanced water stream, splashes, mist and drips, a wobbling hose, and a filtered-noise hiss
  whose pitch drops when it hits grime.
- Upgrades bought with coins: Wide Nozzle, Turbo Pressure, Soap Foam, Shine Polish (sparkle finale, +50 % coins).
- On completion: orbit reveal with confetti, then a draggable before/after compare slider and a star rating.
- Competitive: **Speed Wash** (fixed object, same kit for everyone) and a **Daily Challenge** (seeded object and dirt).
  Score = 100000 − ms. Global boards `speed`, `daily-<seed>` and `jobs`, rank badges Bronze→Diamond,
  Share via `navigator.share` (falls back to the clipboard).
- v2 kit (`docs/v2/SHARED_KIT.md`): `_shared/daily.js` = Daily label + UTC reset + forgiving streak (any job counts,
  freezes, milestone toasts; old `st` migrated once; milestones unclaimed until cosmetics exist). Result sheet shows
  `_shared/nextgoal.js` (cheapest upgrade not owned + daily/streak chips). `_shared/metrics.js` is off (no-op).

## Ads
No ad button is ever on the spraying HUD, and a screen never offers a rewarded ad *and* requests an interstitial
(see `docs/v2/wash-3d.md`).
- Rewarded (opt-in): `Ads.reward('turbo-nozzle')` from "▶ Watch ad: turbo nozzle for this job" on the **pre-job card**
  (career jobs after the first finished job; shown before spraying starts, "Start washing ▶" is the big button).
  `Ads.reward('double-coins')` "▶ Watch ad: 2× coins" on **every other career result** (1st, 3rd, 5th… finished job).
- Interstitial: `Ads.interstitial('next-job' | 'menu')` from Next / Try again / Menu, **only on result screens that
  show no rewarded offer** (the other career results and all Speed Wash / Daily results).
- Debug `start()` / `loadJob(i)` skip the pre-job card and start spraying directly.

## Debug API (`window.__game`)
`state`, `mode`, `jobCount`, `start()`, `loadJob(i)`, `startSpeed()`, `startDaily()`,
`sprayAt(u,v,r)`, `sprayScreen(x,y,frames)`, `aim(x,y,on)`, `cleanPercent()`, `parts()`,
`debugCleanAll()`, `debugWin()`, `setTool(t)`, `rotate(a)`, `tilt(e)`, `compare(x)`, `coins`, `addCoins(n)`, `daily` (kit).
- v2.1 (`docs/v2.1/wash-3d.md`): Clean shelf (every finished job with its best stars, 4 theme sets → water colours / golden nozzle), streak milestones 3/7/14/30 unlock nozzle/water looks. No midgame on Menu. Debug: `shelfInfo()`.
