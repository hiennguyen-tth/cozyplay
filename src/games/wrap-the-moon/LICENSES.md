# Gift-Wrap the Moon: licence and asset inventory

Folder: `src/games/wrap-the-moon/`. Inventory checked on 2026-12-09 by listing the folder and searching the sources for
image, audio, font and model references.

## Third-party code

| Component | Version | Licence | Where |
|---|---|---|---|
| three.js core (`three.module.js`, `three.core.js`) | 0.187.0 (npm `three`) | MIT, © 2010-2026 three.js authors | `tools/portal/build_portal.py` vendors it into `vendor/three/` of portal builds, together with `vendor/three/LICENSE`. The CozyPlay site loads the same version from cdn.jsdelivr.net (import map) |
| three.js addon `examples/jsm/geometries/RoundedBoxGeometry.js` | 0.187.0 | MIT (same licence as three.js) | `vendor/three/examples/jsm/` |
| three.js addon `examples/jsm/utils/BufferGeometryUtils.js` | 0.187.0 | MIT (same licence as three.js) | `vendor/three/examples/jsm/` |

No other libraries, frameworks or CDNs are used at runtime. The shared CozyPlay ads adapter (`_shared/ads.js`) is
first-party code. QA scripts in `tests/` use Playwright and Pillow on the developer's machine only. They are not shipped.

## Game content

| Kind | Source | Licence / owner |
|---|---|---|
| Game code (`*.js`, `*.css`, `index.html`) | written for CozyPlay | © CozyPlay, all rights reserved |
| 3D models | procedural, built from three.js primitives in `world.js` (Moon, Earth, bows, elves, reindeer, cannons, sleighs, spools, comets) | © CozyPlay; no model files |
| Textures | small `CanvasTexture`s drawn in code (Moon craters, ribbons, Earth, sky, sparkles) | © CozyPlay; no image files are loaded |
| UI icons | inline SVG written in code | © CozyPlay |
| Sound and music | synthesised at runtime with WebAudio (oscillators and generated noise); the music-box loop is an original short tune | © CozyPlay |
| Fonts | system font stack `"Nunito", ui-rounded, "SF Pro Rounded", system-ui, sans-serif`; no font files are bundled or downloaded | fonts belong to the player's OS |
| Emoji in the UI | rendered by the player's OS emoji font | OS vendor |
| Facts | Moon surface area (about 37.9 million km²) and lunar place names (Tranquility Base, Kepler, Copernicus, Sea of Crises, Sea of Serenity, Tycho, Ocean of Storms, Shackleton) are public facts | n/a |

## Non-code files in the folder

- `thumb.webp`: site thumbnail. It is an in-engine render made by `tests/covers.py` from the real game, using the
  `?debug=1` flag to reach about 40% wrapped, with the title added. Portal packages exclude it.
- `IDEATION.md`, `GDD.md`, `DEVLOG.md`, `README.md`, `LICENSES.md`: documentation. Packages exclude them.

## AI disclosure

Design, code, documentation and test scripts were produced with AI assistance (Claude) under the developer's
direction. The game itself shows this in its Settings panel ("Made with AI assistance (Claude)"). No AI-generated images, audio or third-party assets are included. All visuals and sounds are generated
by the game's own code at runtime.
