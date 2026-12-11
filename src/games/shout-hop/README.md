# Shout Hop (`shout-hop`)

Voice-controlled 3D side-scroller. Pip, a fluffy chick with a megaphone beak, walks when you hum
and jumps when you shout — the louder the shout, the higher the hop. 36 seeded, handcrafted-feeling
levels across three worlds (Meadow Isles, Cotton Clouds, Sunset Lagoon) plus a Daily Challenge.

## Controls
- **Voice** (after tapping "Play with voice"): hum / "ahh" = walk (>0.15), shout = jump (>0.4, power scales with
  loudness, louder during the first 0.16 s boosts the jump). Mic is requested only then; a calibration screen
  (quiet / soft / shout) sets thresholds. Audio is analysed locally (RMS from an AnalyserNode) — never recorded or uploaded.
- **Tap mode** (fallback if mic denied/unavailable): hold WALK, hold JUMP to charge and release. While a jump charges Pip
  walks at 30% and stops at the ledge, so charging never walks you off an edge; a jump with WALK held leaves at full speed.
  0.12 s coyote time, 0.25 m ledge-grab after a jump. Keyboard: → / D walk, Space / ↑ / W hold-to-charge jump, Esc / P pause.

## Features
Floating islands, moving platforms (horizontal + vertical), bouncy mushrooms, coins, 3 golden feathers, checkpoint
flags (levels 1-6 have two; after a fall you continue from the last flag for free), finish nest with confetti. Levels 1-3
in tap mode show glowing "charge zone" pads at platform ends until cleared once. Stars: finish / beat par / all feathers. Splash / cloud-poof fail with feather puffs.
Live volume meter + mouth opening with volume. Record-friendly end card (loudest shout in dB-ish, highest hop in m,
time; in tap mode the first tile shows feathers on a win and your best try % on a fall). Hat shop (9 procedural hats, try-on preview), achievements, rank badges (Bronze→Diamond by total stars),
day streaks, share button (navigator.share / clipboard), global leaderboards.

## Files
`index.html`, `style.css`, `game.js` (scene, UI, loop), `levels.js` (generator, deterministic physics, autoplay
planner — node-testable), `audio.js` (WebAudio SFX/music + mic meter).

## Ads / leaderboards
- Rewarded: `Ads.reward('double-coins')` on every 2nd level-complete screen of a session. No ads on the fail screen
  (continuing from a flag is free).
- Interstitial: `Ads.interstitial('next-level')` when pressing "Next level", only on win screens that did not offer the
  rewarded (one ad type per screen).
- `LB.submit`: boards `loudest` (0–100, real mic only), `hop` (cm), `stars` (total), `daily-<seed>` (score) — on the end screen.
  🏆 buttons on title + end screen open `LB.openPanel`.

## Debug API (`window.__game`)
`state`, `start()`, `startLevel(i)`, `startDaily()`, `setVolume(v|null)`, `walk(bool)`, `tapJump(p)`, `autoplay(bool)`,
`debugWin()`, `debugFail()`, `stats()`, `levelCount`.
- v2 shared daily kit (`docs/v2/SHARED_KIT.md`): `_shared/daily.js` = Daily label, UTC reset, forgiving streak (any won level or the daily counts; freezes; old `sk`/`sd` migrated once, no longer written). Streak milestones 3/7/14/30 gift the cheapest hat not owned (cosmetic). End card: `_shared/nextgoal.js` panel (coins to the next hat, then stars to the next rank) + daily/streak chips. Daily share = kit emoji line. Debug: `__game.daily`.
- v2.1 (`docs/v2.1/crazygames-readiness.md`): gameplay start re-sent after a checkpoint respawn, no stop at boot; end-card actions sticky with the nickname prompt below them.
