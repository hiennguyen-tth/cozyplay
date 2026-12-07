# Shout Hop (`shout-hop`)

Voice-controlled 3D side-scroller. Pip, a fluffy chick with a megaphone beak, walks when you hum
and jumps when you shout — the louder the shout, the higher the hop. 36 seeded, handcrafted-feeling
levels across three worlds (Meadow Isles, Cotton Clouds, Sunset Lagoon) plus a Daily Challenge.

## Controls
- **Voice** (after tapping "Play with voice"): hum / "ahh" = walk (>0.15), shout = jump (>0.4, power scales with
  loudness, louder during the first 0.16 s boosts the jump). Mic is requested only then; a calibration screen
  (quiet / soft / shout) sets thresholds. Audio is analysed locally (RMS from an AnalyserNode) — never recorded or uploaded.
- **Tap mode** (fallback if mic denied/unavailable): hold WALK, hold JUMP to charge and release. Keyboard: → / D walk,
  Space / ↑ / W hold-to-charge jump, Esc / P pause.

## Features
Floating islands, moving platforms (horizontal + vertical), bouncy mushrooms, coins, 3 golden feathers, checkpoint
flags, finish nest with confetti. Stars: finish / beat par / all feathers. Splash / cloud-poof fail with feather puffs.
Live volume meter + mouth opening with volume. Record-friendly end card (loudest shout in dB-ish, highest hop in m,
time). Hat shop (9 procedural hats, try-on preview), achievements, rank badges (Bronze→Diamond by total stars),
day streaks, share button (navigator.share / clipboard), global leaderboards.

## Files
`index.html`, `style.css`, `game.js` (scene, UI, loop), `levels.js` (generator, deterministic physics, autoplay
planner — node-testable), `audio.js` (WebAudio SFX/music + mic meter).

## Ads / leaderboards
- Rewarded: `Ads.reward('continue-checkpoint')` on the fail screen (only when a flag was reached);
  `Ads.reward('double-coins')` on the level-complete screen.
- Interstitial: `Ads.interstitial('next-level')` only when pressing "Next level".
- `LB.submit`: boards `loudest` (0–100, real mic only), `hop` (cm), `stars` (total), `daily-<seed>` (score) — on the end screen.
  🏆 buttons on title + end screen open `LB.openPanel`.

## Debug API (`window.__game`)
`state`, `start()`, `startLevel(i)`, `startDaily()`, `setVolume(v|null)`, `walk(bool)`, `tapJump(p)`, `autoplay(bool)`,
`debugWin()`, `debugFail()`, `stats()`, `levelCount`.
