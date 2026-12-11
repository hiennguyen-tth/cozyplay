# One Yank Dinner v2.1 — larger dishes on portrait phones; CrazyGames items (AZERTY, layout, ad rule)

Evidence: `dist/qc/v2.1/one-yank-dinner/`, `dist/qc/v2.1/crazygames/one-yank-dinner/`.
## Review
Acceptance note O1: at 390x844 the table spans ~240 px, mugs ~30 px, bottom third is rug. Measured with the game's own
`fitCamera()` in node (three.js): a 10 cm mug at the table centre = **23.8 px**, table top y 290–574 of 844.
## Design
Portrait only (aspect < 0.8): elevation 0.9 → 1.25 rad, FOV 50° → 44°, and the width is set by the table top's own edge
(0.03 m margin, |x| < 0.97) instead of the hanging cloth (0.12 m margin, |x| < 0.94); the cloth's lower hem may touch
the screen edge (|x| < 1.2). Landscape unchanged. Result (node, same function): mug **30.9 px (+30 %)**, table top
x 29–361, y 211–653. Desktop 1280x720 unchanged (41.2 px).
CrazyGames items: see `crazygames-readiness.md` (ZQSD by `e.code`, sticky game-over actions, nickname last, no midgame on
Menu, no midgame on Play again while the rewarded continue is shown).
### Acceptance checklist
- [x] Portrait dishes ≥ 25 % larger (measured 23.8 → 30.9 px), landscape unchanged
- [x] A real swipe still yanks at 390x844 (CDP touch with timestamps): speed 4.5 m/s, CLEAN +80; desktop real drag (CDP mouse with timestamps) speed 4.5 m/s
- [x] 0 console errors
## Tests — `tests/v2.1/e2e_oyd_portrait.py mob|desk`: 3/3 each; screenshots looked at (table fills the width; the
bottom ~20 % is still rug). Note: the harness's fake clock made pointer speed read 0 (gesture timing), so this test
runs on the real clock (`t0=None`).
## Not verified: feel on a real phone; whether the cut-off cloth hem bothers players.
