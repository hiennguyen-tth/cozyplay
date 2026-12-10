# Gift-Wrap the Moon (`wrap-the-moon`)

An absurd-scale cozy incremental for December: wrap all 37,936,000 km² of the Moon in ribbon. Swipe or tap the Moon to
wrap it, spend the sparkles you earn on upgrades and helpers (elves, reindeer, bow cannons, sleighs, orbital spools,
comets) that orbit the Moon and wrap on their own, hit 20 milestones at real lunar places (each adds a new ribbon colour), then tie the giant bow
and start the next Moon (+50% speed per Moon). Design docs are in IDEATION.md, GDD.md and DEVLOG.md.

## Controls
- Tap or click the Moon, or swipe or drag across it. A swipe lays the ribbon along the swipe, and you get one more
  wrap for every 90 px of drag. Wraps are capped at 8 per second.
- Keyboard: Space or Enter wraps (hold it to repeat at 8/s), 1–9 buy Workshop rows, S catches a shooting star,
  Esc or P pauses.
- Phone: the Workshop is a bottom sheet that can be collapsed.

## Credits shown in game
The Settings panel shows "Made with AI assistance (Claude) · 3D by three.js (MIT)", because LICENSES.md is not shipped in packages.

## Files
`index.html`, `style.css`, `game.js` (UI, input, loop, save), `world.js` (three.js scene, Moon painter, helpers),
`econ.js` (pure economy, also used by the simulator), `audio.js` (WebAudio synth), `content.json`, `thumb.webp`.
`tests/` holds the QA scripts and is never packaged.
Save key: `localStorage['cozyplay.wrap-the-moon']`.

## Ads (`../_shared/ads.js`)
- Rewarded (opt-in, never needed): `boost2x` "▶ Watch ad: 2× wrapping for 3 min". It is a HUD button shown after the
  first milestone, with a 5-minute cooldown after the boost ends. `double_away` is on the "While you were away" card.
- Interstitial: `next_moon`, only when the player starts the next Moon after the finale.
- Jam builds label these "🎁 Bonus" and grant them for free (`build_portal.py`).

## Leaderboard
None in this version. A "fastest wrap" board would need two server changes in `functions/api/_lib.js`: adding the slug
to `GAMES`, and lower-is-better ranking, which the API does not support. A Share button
(`navigator.share` or clipboard) is included and links to `https://cozyplay-games.pages.dev/wrap-the-moon/`.
That page only exists once the slug is added to `site.json` at release, so add it before the site build that ships
the game. Portal builds strip the link and hide the button.

## Debug / QA (`window.__game`)
Always: `state`, `start()` (same as pressing Play/Continue), `info()` (read-only snapshot), `shop()`.
Only with `?debug=1`: `debugEarn(n)`, `debugWarp(sec)` and `W` (the world object, used for bisecting). Using them
marks the save as "debug", and Stats and the end card say so.

## QA scripts (run from the repo root)
- `node src/games/wrap-the-moon/tests/sim.mjs`: pacing simulation using the real `econ.js`.
- `python3 src/games/wrap-the-moon/tests/playtest.py [desk|mob|both]`: real-input playtest at 1280×720 and 390×844,
  with screenshots and a JSON log in `dist/qc/wrap-the-moon/`.
- `python3 src/games/wrap-the-moon/tests/covers.py`: writes `dist/covers/wrap-the-moon-{itch,land,port,sq}.jpg` and
  `thumb.webp`.
- `python3 src/games/wrap-the-moon/tests/extras.py`: shooting star, 2× boost button and offline card with real clicks.
- QA output (screenshots, JSON logs, sim output, portal test output): `dist/qc/wrap-the-moon/`.
- Headless SwiftShader sometimes prints "GL Driver Message … GPU stall due to ReadPixels" warnings. Other CozyPlay
  games print them too (for example cat-cafe), and they appear in some runs and not in others. The playtest counts
  them separately from real console errors.
