# One Yank Dinner — licence and asset inventory

Folder: `src/games/one-yank-dinner/`. Inventory checked on 2026-12-09 with `find src/games/one-yank-dinner -type f`
and a grep for image, audio, font and model references.

## Third-party code

| Component | Version | Licence | Where |
|---|---|---|---|
| three.js core (`three.module.js`, `three.core.js`) | 0.187.0 (npm `three`) | MIT, © 2010-2026 three.js authors | the CozyPlay site loads it from cdn.jsdelivr.net. `tools/portal/build_portal.py` vendors it into `vendor/three/` of portal builds, together with `vendor/three/LICENSE` |
| three.js addon `examples/jsm/geometries/RoundedBoxGeometry.js` | 0.187.0 | MIT (same licence as three.js) | `vendor/three/examples/jsm/` in portal builds |

**No physics library is used.** The tablecloth, friction, collision and tipping physics (`physics.js`) were written
for this game. No other libraries, frameworks or CDNs are used. The shared CozyPlay modules (`_shared/leaderboard.js`,
the ads adapter) are first-party code.

## Game content

| Kind | Source | Licence / owner |
|---|---|---|
| Game code (`*.js`, `*.css`, `index.html`) | written for CozyPlay | © CozyPlay, all rights reserved |
| 3D models | procedural, built in code (`world.js`): cabin, table, chairs, tree, fireplace, 10 dinnerware items, tablecloth mesh | © CozyPlay; no model files |
| Textures | small `CanvasTexture`s drawn in code (floor planks, log wall, rug, plaid cloth, window) | © CozyPlay; no image files are loaded |
| Sound and music | synthesised at runtime with WebAudio (`audio.js`); no audio files | © CozyPlay |
| Fonts | system font stack; no font files are bundled or downloaded | fonts belong to the player's OS |
| Emoji in the UI | rendered by the player's OS emoji font | OS vendor |

## Non-code files in the folder

- `thumb.webp`: cover thumbnail for the CozyPlay site, a 480×300 crop of a mid-yank render of this game (made by `tests/covers.py`, without the UI). It is excluded from portal packages.
- `IDEATION.md`, `GDD.md`, `DEVLOG.md`, `README.md`, `LICENSES.md`: documentation (`.md` is not shipped in portal packages).
- `tests/`: QA scripts (not shipped in portal packages).

## AI disclosure

The design, code, documentation and tests were produced with AI assistance (Claude) under the developer's direction.
