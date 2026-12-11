# Camo Critter

Single-player 3D hide-and-seek camouflage puzzle. Each level is a cosy dollhouse diorama (bedroom, kitchen,
garden, toy shop, library, beach hut, museum). Hop your squishy critter onto any surface, copy that surface's
colour and pattern, pick a pose, then survive a flashlight seeker bot (and lantern drones) walking the room.

**Controls:** tap/click a surface to hop there. Dropper = copy a surface's colour and pattern; Paint = palette;
Flat / Ball / Tall poses; Turn; Ready! starts the seek. Drag to orbit, wheel/pinch to zoom.
Keys: 1/2/3 pose, R turn, E copy the surface under you, Space ready, Esc pause.

**Features**
- 32 procedural levels (7 themes, seeded props, canvas patterns: stripes, dots, checker, wood, plaid). Difficulty
  ramps up: more patterned surfaces, a 2nd/3rd bot, 1–2 moving lantern drones, less hide time, sharper eyes.
- Camo % = CIE-Lab ΔE colour match + pattern match, sampled at 9 raycast points under the critter's footprint
  (edges and overhangs reduce it), times a pose/surface fit factor. Stars: 90%+ ★★★, 75%+ ★★, else ★.
- Seek: line-of-sight raycasts plus light cones; suspicion builds faster at low camo. Heartbeat SFX, "?"/"?!"
  bubbles, slow-mo "Phew!" near misses, caught animation. "Hold still" (once per level, Space/H): suspicion cannot rise
  for 2 s. "⏩ ×2" fast-forward of the seek, available after your first win or in the Daily.
- Tutorial hand, 7 unlockable cosmetic critters (by total stars), level select with stars, tilt-shift post pass.
- Competitive: Daily Challenge (`LB.dailySeed()`, board `daily-<seed>`, score = 1000 + camo×10 if you survive,
  camo×4 if caught), season board `stars` (total stars), Bronze→Diamond rank badge, daily streak, Share button,
  "New best!" badge plus a nickname prompt that opens the leaderboard panel.
- Progress in `localStorage['cozyplay.camo-critter']`. WebAudio SFX plus calm/suspense music (toggles in Settings).

**Ads** (`../_shared/ads.js`)
- No ad buttons on any gameplay screen. Rewarded, opt-in only: `hide_time` (+10 s) and `xray_hint` (seeker paths) in
  the pause menu during the hide phase, level 4+ and Daily; `second_chance` on the Spotted screen, level 4+ and Daily, at
  most once per level per session. The game is fully playable without them.
- Interstitial: `next_level` (Next after a win), `level_end` (Levels from a result), `retry` (Retry after a loss) — but
  never from a Spotted screen that offered the rewarded second chance (one ad type per screen). Never during play.

**Debug API** (`window.__game`): `state`, `phase`, `start()`, `loadLevel(i)`, `daily()`, `hideAt(x,y,z)`,
`bestSpot()`, `paintFromSurface()`, `paintColor(hex)`, `setPose(name)`, `rotate()`, `skipToSeek()`,
`debugWin()`, `debugLose()`, `camoScore()`, `speed(n)`, `info()`.
Example loop: `loadLevel(3); b=bestSpot(); hideAt(b.x,b.y,b.z); paintFromSurface(); setPose(b.pose); speed(8); skipToSeek()`.

Files: index.html, style.css, game.js (main), world.js (rooms/levels/colour maths), actors.js (critter/seekers),
audio.js (synth).
- v2 shared daily kit (`docs/v2/SHARED_KIT.md`): `_shared/daily.js` = Daily label ("Not played yet · 13h left" / "Done ✓ · next in …"), UTC reset and a forgiving streak (**any level win counts**, was: daily wins only; 1 freeze per 7 days, max 2; old `streak`/`sday` migrated once and no longer written). Streak milestones 3/7/14/30 gift the next locked critter (`save.gift`, cosmetic). Win screen: `_shared/nextgoal.js` panel (stars to the next critter + daily/streak chips). Daily share = kit emoji line. Debug: `__game.dailyKit`.
- v2.1 (`docs/v2.1/camo-critter.md`): sticker hunt (1 sticker per room, peel it by surviving on it with 80%+ camo; album "Stickers n/32"; a full theme set unlocks a coat), Weekly Remix room (seeded per UTC week, board `week-<n>`, 90%+ camo = ribbon). CrazyGames readiness: first-time players land in Level 1 with only Copy + Ready and a Skip tutorial button; P pauses; result buttons sticky; no midgame on Levels. Debug: `stickers()`, `weekly()`, `scr(x,y,z)`.
