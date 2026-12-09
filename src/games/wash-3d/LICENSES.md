# Satisfying Wash 3D — licence and asset inventory

Folder: `src/games/wash-3d/`. Inventory checked on 2026-12-08 with `find src/games/wash-3d -type f` (8 files) and a grep for image, audio, font and model references.

## Third-party code

| Component | Version | Licence | Where |
|---|---|---|---|
| three.js core (`three.module.js`, `three.core.js`) | 0.187.0 (npm `three`) | MIT, © 2010-2026 three.js authors | vendored by `tools/portal/build_portal.py` into `vendor/three/` of portal builds, with `vendor/three/LICENSE`; the CozyPlay site loads the same version from cdn.jsdelivr.net |
| three.js addon `examples/jsm/environments/RoomEnvironment.js` | 0.187.0 | MIT (same licence as three.js) | `vendor/three/examples/jsm/` |
| three.js addon `examples/jsm/geometries/RoundedBoxGeometry.js` | 0.187.0 | MIT (same licence as three.js) | `vendor/three/examples/jsm/` |
| three.js addon `examples/jsm/utils/BufferGeometryUtils.js` | 0.187.0 | MIT (same licence as three.js) | `vendor/three/examples/jsm/` |

No other libraries, frameworks or CDNs are used. Shared CozyPlay modules (`_shared/leaderboard.js`, the ads adapter) are first-party code.

## Game content

| Kind | Source | Licence / owner |
|---|---|---|
| Game code (`*.js`, `*.css`, `index.html`) | written for CozyPlay | © CozyPlay, all rights reserved |
| 3D models | procedural, generated in code: All 23 washable objects (`jobs.js`), the turntable and backyard are built in code. RoomEnvironment is the three.js procedural environment map (no HDR file). | © CozyPlay; no external model files |
| Textures | `CanvasTexture`s drawn in code (`game.js`), including the dirt mask that is erased as you wash. | © CozyPlay; no image files are loaded |
| Sound and music | synthesised at runtime with WebAudio (oscillators and generated noise buffers); no audio files | © CozyPlay |
| Fonts | system font stack `"Nunito", ui-rounded, "SF Pro Rounded", system-ui, sans-serif`; no font files are bundled or downloaded (Nunito is used only if the player already has it installed) | fonts belong to the player's OS |
| Emoji in the UI | rendered by the player's OS emoji font | OS vendor |

## Non-code files in the folder

- `thumb.webp`: cover thumbnail for the CozyPlay site. It is a screenshot of the game title screen (checked visually on 2026-12-08). It is excluded from portal/jam packages (`SKIP` in `build_portal.py`).

No image (other than the thumbnail above), font, audio, video or 3D-model files were found.

## AI disclosure

Code and content were produced with AI assistance (Claude) under the developer's direction.
