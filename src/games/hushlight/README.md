# Hushlight

A cozy-spooky **first-person puzzle-horror** game for the browser (OpenGame Game Jam #1, Puzzle & casual track).
It's the moon-quiet night at Grandma Wren's hilltop observatory. Wind your dynamo torch, bend moonbeams with mirrors
and a prism to wake the sigils, and keep the **Hush** at bay. They are soft shadow creatures that only move in
the dark and come to investigate noise. Three areas and a finale with **three endings**. A first run takes about 10–20 minutes.

## Controls (desktop, mouse + keyboard)
| Action | Keys |
|---|---|
| Move / sprint | `W A S D` / `Shift` (sprinting is noisy) |
| Look | Mouse (click the view to capture it) · arrow keys also turn and look |
| Interact (turn mirror, pick up, place, read) | `E` |
| Take a mirror back from a stand | `Q` |
| Torch on/off | `F` |
| Wind the torch | hold `R` (refills charge, but the Hush hear it) |
| Flash (drives back every Hush in front of you) | left click (while the mouse is captured) or `Space`, costs 20% charge |
| Set down a glow jar (a safe circle the Hush cannot enter, 50 s) | `G` |
| Pause / settings | `Esc` or `P` |

## Features
- Grid moonbeam puzzles with rotating mirrors, loose mirrors you carry to empty stands, and a prism that splits beams.
  Sigils latch for good, so there are no softlocks, and if you are caught you keep all your progress.
- Hush AI with wander, investigate (they hear winding, sprinting and jars), hunt, flinch-in-light and banished/re-form states,
  plus BFS pathing that never crosses moonbeams or jar light. The Great Hush is only slowed by the torch.
- Five lullaby pages tell the story and unlock the best ending. The endings are Morning Moon, The Lullaby and The Long Night.
- Save/continue in `localStorage` (`cozyplay.hushlight`), with autosave at safe moments. Settings for volumes, mouse
  sensitivity, FOV, invert Y, head bob and graphics quality. There is an endings tracker and credits.
- Everything is procedural: three.js geometry, canvas textures and WebAudio-synthesised sound and music. No asset files,
  no network calls, no ads, no login, no tracking.

## Files
`index.html`, `style.css`, `game.js` (controller, flow, UI), `world.js` (level meshes, beams), `hush.js` (monster),
`logic.js` (pure rules), `levels.js` (level data), `audio.js` (synth). Dev-only, not shipped: `preview.*`, `tests/`,
`DEVLOG.md`, `IDEATION.md`, `GDD.md`.

## QA
- `node tests/validate_levels.mjs` brute-forces every level's puzzle (solvable, nothing pre-solved, everything reachable).
- `python3 tests/playthrough.py [--folder dist/jam/hushlight]` is a Playwright bot that plays the whole game with real
  keyboard and mouse input and reaches all three endings. `window.__game.info()` is read-only state used for steering.
- `python3 tests/mouselook.py` checks mouse look through the drag fallback (headless Chromium's pointer-lock emulation
  can't produce real relative motion). `python3 tests/screens.py` takes 1280x720 and 1920x1080 screenshots plus a contact sheet.
  `python3 tests/covers.py` makes `dist/covers/hushlight-{land,port,sq}.jpg`.
- Build: `python3 tools/portal/build_portal.py jam --games hushlight` produces `dist/jam-hushlight.zip`, then run
  `python3 tools/portal/test_portal.py jam hushlight`. QA artifacts are in `dist/qc/hushlight/`.

## Known limitations
- Desktop only (mouse + keyboard). There are no touch controls, by design for the jam.
- Automated QA ran under software WebGL (about 10 fps), so real-GPU frame rate was not measured. The scene stays at about 20–100
  draw calls with pixel ratio capped at 1.5 (1 on Low quality).
- Audio is synthesised and was checked for errors only, not listened to by a human in this pipeline.
- Difficulty and play time (10–20 min) are design estimates. They have not been verified with human playtesters yet.
