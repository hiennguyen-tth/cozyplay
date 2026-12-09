# Postcard Planet — licence and asset inventory

Folder: `src/games/postcard-planet/`. Inventory checked on 2026-12-08 with `find src/games/postcard-planet -type f` (61 files) and a grep for image, audio, font and model references.

## Third-party code

| Component | Version | Licence | Where |
|---|---|---|---|
| three.js core (`three.module.js`, `three.core.js`) | 0.187.0 (npm `three`) | MIT, © 2010-2026 three.js authors | vendored by `tools/portal/build_portal.py` into `vendor/three/` of portal builds, with `vendor/three/LICENSE`; the CozyPlay site loads the same version from cdn.jsdelivr.net |
| three.js addon `examples/jsm/geometries/ConvexGeometry.js (+ math/ConvexHull.js)` | 0.187.0 | MIT (same licence as three.js) | `vendor/three/examples/jsm/` |
| three.js addon `examples/jsm/loaders/GLTFLoader.js (+ utils/SkeletonUtils.js), loaded only for approved community souvenir models` | 0.187.0 | MIT (same licence as three.js) | `vendor/three/examples/jsm/` |
| three.js addon `examples/jsm/utils/BufferGeometryUtils.js` | 0.187.0 | MIT (same licence as three.js) | `vendor/three/examples/jsm/` |

No other libraries, frameworks or CDNs are used. Shared CozyPlay modules (`_shared/leaderboard.js`, the ads adapter) are first-party code.

## Game content

| Kind | Source | Licence / owner |
|---|---|---|
| Game code (`*.js`, `*.css`, `index.html`) | written for CozyPlay | © CozyPlay, all rights reserved |
| 3D models | procedural, generated in code: Globe, islands, traveller avatar, NPCs, plane and all 43 landmarks (`landmarks/*.js`) are built in code from Three.js primitives. Landmarks are original stylised low-poly interpretations of real public places; no model, scan or image files are used. | © CozyPlay; no external model files |
| Textures | Small `CanvasTexture`s drawn in code at runtime (`globe.js`, `world.js`, `game.js`); at runtime, approved community photos are also drawn onto postcard textures (see below). Inline SVG data URIs in `style.css` (select arrow, search icon) are hand-written. | © CozyPlay; no image files are loaded |
| Sound and music | synthesised at runtime with WebAudio (oscillators and generated noise buffers); no audio files | © CozyPlay |
| Fonts | system font stack `"Nunito", ui-rounded, "SF Pro Rounded", system-ui, sans-serif`; no font files are bundled or downloaded (Nunito is used only if the player already has it installed) | fonts belong to the player's OS |
| Emoji in the UI | rendered by the player's OS emoji font | OS vendor |

## Non-code files in the folder

- `thumb.webp`: cover thumbnail for the CozyPlay site. It is a screenshot of the game title screen (checked visually on 2026-12-08). It is excluded from portal/jam packages (`SKIP` in `build_portal.py`).

No image (other than the thumbnail above), font, audio, video or 3D-model files were found.

## Other content

- **Community content (not shipped in the package):** photos uploaded by players are stored on the CozyPlay server and shown only after the owner reviews them. Uploaders confirm "I took this photo or have the right to share it". The licence the uploader grants is set by the CozyPlay Terms (not reviewed in this inventory).
- **Community 3D souvenirs (not shipped in the package):** approved photos may be turned into a GLB on the server by an image-to-3D service (Meshy API or the owner's own generator, `functions/api/pp/_gen.js`). These models are generated content, governed by that service's terms, and loaded at runtime from the CozyPlay server only when online.
- **Facts and names:** landmark names, city/country names and short facts are factual information written for the game.

## AI disclosure

Code and content were produced with AI assistance (Claude) under the developer's direction.
