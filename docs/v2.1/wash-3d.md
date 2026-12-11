# Satisfying Wash 3D v2.1 — Clean shelf (#8), looks, streak-milestone rewards (#2)

Evidence: `dist/qc/v2.1/wash-3d/`. Not jam-gated (jam/itch get it too; their rewarded labels read "Bonus").

## 1. Review
Roadmap W1 (shelf) and W3 (coin sinks / cosmetics) not built; milestones 3/7/14/30 "toast only, unclaimed".
Finished jobs disappear after the result (`S.done[i]=1` only, no stars stored).

## 2. Design
- **Shelf** (title button "🧸 n/23", modal): every finished career job is kept with its best stars (new `S.stars[i]`;
  old saves show ✓ until washed again). Thumbnails are clean untextured renders made once per job on demand
  (128² render target → data URL, cached; no dirt materials kept alive).
- **4 sets** → look reward: Toy box (Duck, Toy Car, Skateboard, Robot, Rocket, Tractor) → Bubblegum water;
  Garden (Gnome, Birdhouse, Watering Can, Bench, Wheelbarrow, Cat Statue, Treehouse) → Mint water;
  Rides (Bicycle, Scooter, Sail Boat, Vintage Car) → Ocean water; Home & yard (Mailbox, Teapot, Hydrant, Lantern, BBQ,
  Trophy) → Golden nozzle. 6+7+4+6 = 23.
- **Streak milestones**: 3 → Pink nozzle, 7 → Lavender water, 14 → Leaf nozzle, 30 → Galaxy nozzle (granted once,
  `DL.claim`; pending ones for migrated players are granted at boot with a toast).
- **Looks**: nozzle body colour and water-drop colour; one nozzle + one water at a time; cosmetic only (cleaning maths
  and Speed Wash kit unchanged).
- Result line on a new shelf item: "🧸 New on your shelf! Home & yard 6/6 · Golden nozzle unlocked!".
- Also (CrazyGames rules): no midgame on "Menu"; "2× coins" re-enables if no ad could be shown.

### Acceptance checklist
- [x] Old save (8 jobs done, no stars) → shelf 8/23, 8 thumbnails, ✓ marks, only default looks
- [x] Finishing a job adds it with stars; set completion unlocks its look; streak day 3 unlocks Pink nozzle (claimed)
- [x] Selecting a look recolours the 3D nozzle (read back from the material); persists after reload
- [x] Locked look explains how to unlock; result buttons in view; 0 console errors both sizes

## 3. Tests — `tests/v2.1/e2e_wash.py desk|mob`
Desk 21/21, phone 21/21, 0 console errors. Real spraying (mouse drag / CDP touch drag) cleaned grime, then
`debugCleanAll()` (named helper) finished the job. Setup: constructed pre-v2.1 save + kit save with a 2-day streak
ending yesterday (written before first load). Title row button shortened to "🧸 9/23" after the phone screenshot showed
"Shelf9/23" squashed (re-run in the regression batch).

## 4. Not verified
Thumbnail cost on low-end phones (23 small renders at most, on demand); looks on a real GPU.
