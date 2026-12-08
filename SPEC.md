# CozyPlay — shared game spec (read fully before coding)

CozyPlay is a free browser-game portal (English, worldwide audience, desktop + mobile).
Each game is a standalone folder `src/games/<slug>/` that will later be served at
`https://<site>/play/<slug>/` inside an iframe on a content page, and may also be zipped
and submitted to portals (CrazyGames, GameDistribution). Quality bar: **looks and feels like a
polished commercial casual mobile game** — bright, cozy, juicy, smooth animation everywhere.

## Hard technical rules
- Files: `index.html`, `game.js` (ES module, may be split into a few modules), `style.css`.
  Total source ≤ 90 KB uncompressed per game. **No image/audio/font files at all**: every
  model is procedural Three.js geometry (RoundedBoxGeometry, Lathe, Cylinder, Extrude…),
  textures only via small canvas-generated `CanvasTexture`s, sound only via WebAudio synthesis.
  System font stack (e.g. `"Nunito", ui-rounded, "SF Pro Rounded", system-ui, sans-serif`).
- Three.js **0.187.0** via this exact import map in index.html (before the module script):
  ```html
  <script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/"}}</script>
  ```
  Addons allowed (e.g. RoundedBoxGeometry, mergeGeometries). No other libraries / CDNs.
- Ads: `import { Ads } from '../_shared/ads.js';` (already written — read it, do not edit it).
  Call `Ads.init({onPause, onResume, onMute, onUnmute})` once at boot.
  - Rewarded (opt-in only, button labelled with a ▶ icon e.g. "▶ Watch ad: +1 life"):
    `const ok = await Ads.reward('name'); if (ok) grant();` Offer it only at moments the player
    actually wants something extra (continue after fail, extra moves/energy, hint, 2× coins).
    The game must be fully playable and fun **without ever watching an ad**.
  - Interstitial: `await Ads.interstitial('name')` only at natural breaks (after level end /
    before restart), never during play. The adapter rate-limits itself.
  - NEVER write text asking players to click ads. No AdSense display units inside the game.
- Performance: `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))`, keep draw calls low
  (InstancedMesh / merged geometry for repeated objects), soft shadows (PCFSoft, one directional
  light, shadow map 1024–2048), `ACESFilmicToneMapping`, SRGB output, fog/gradient sky.
  Must stay smooth on mid-range phones. Pause the loop when `document.hidden`.
- Responsive: full viewport canvas, works in portrait phone (390×844) and desktop (1280×720),
  handles resize/orientation change. Touch + mouse (Pointer Events), plus keyboard where natural.
  `touch-action:none` on the canvas; no page scroll/zoom while playing. Safe-area insets.
- Persistence: progress/settings in `localStorage` under key `cozyplay.<slug>` — always wrap in
  try/catch (storage may be unavailable in iframes).
- Robust: zero console errors/warnings in normal play. If WebGL is unavailable show a friendly
  message instead of crashing.
- Accessibility basics: buttons are real `<button>`s with labels, visible focus, decent contrast,
  `prefers-reduced-motion` reduces camera shake/particles.

## Required UX / "pro" polish
- Animated loading screen → title screen (game logo built in HTML/CSS with gradient + bounce,
  3D scene animating behind it) → play. "Play" button pulses.
- HUD in HTML over the canvas (rounded pill counters with icons drawn in CSS/SVG inline),
  pause/settings panel (sound on/off, music on/off, reset progress with confirm), how-to-play panel.
- Juice: tweened (eased) movement for everything, squash & stretch on spawn/land/merge,
  particle bursts (confetti, sparkles, coins flying to the HUD counter), screen-space floating
  "+10" texts, gentle camera ease, subtle idle animations (bobbing, swaying trees, clouds).
- Audio: small WebAudio synth SFX (pop, click, coin, whoosh, win jingle, fail) + an optional soft
  procedural background loop (off by default if it might annoy; toggle in settings). Audio only
  starts after first user gesture.
- First-time tutorial: a hand/pointer hint animation showing the first move.
- Win/lose/level-complete modals with stars / rewards and a confetti burst.
- Original art direction only — no copyrighted characters, logos or brand names.

## QA hook (required)
Expose `window.__game` with at least: `state` (string: 'loading'|'title'|'playing'|'paused'|'won'|'lost' …),
`start()` (skip title → playing), and game-specific debug helpers documented at the top of game.js
(e.g. `debugWin()`, `debugSpawn()`, a way to perform a valid move programmatically) so automated
tests can drive a full gameplay loop.

## Testing (you must do this before finishing)
Harness (already exists, uses headless Chromium + software WebGL, routes the Three.js CDN to a
local copy): run from `/home/claude/cozyplay`:
```
python3 tools/shot.py src/games/<slug> /tmp/qa/<slug>/desk --wait 4 --js "window.__game.start(); await new Promise(r=>setTimeout(r,1500)); return window.__game.state" --shots 2
python3 tools/shot.py src/games/<slug> /tmp/qa/<slug>/mob --mobile --wait 4 --js "..." --shots 2
```
It exits 1 and prints errors if any console error happens. Look at every screenshot with the Read
tool and fix anything ugly, cut off, overlapping or unreadable (both desktop and phone). Drive a full
loop (start → several real moves → win or lose → next level / continue) through `__game` and screenshot
each stage. Software WebGL is slow, so judge visuals, not FPS. Iterate until it looks great.

## Deliverable
Write `src/games/<slug>/README.md` (≤ 40 lines): concept, controls, features, debug API, where rewarded
and interstitial ads are called. Then report back: file list with sizes, what you tested, known issues.
Also write `src/games/<slug>/content.json` with SEO content for the portal page (English, original,
helpful, not keyword-stuffed):
`{"title": "<≤60 chars, includes game name + 'Play Free Online'>", "description": "<≤155 chars>",
 "name": "...", "tagline": "...", "genre": "...", "how_to_play": ["step", ...5-7],
 "tips": ["...", ...5-7], "features": ["...", ...5-6],
 "about": "<2 paragraphs, ~180 words total>", "faq": [["Q","A"], ...4-5], "accent": "#hex"}`

## ADDENDUM — competitive features (required)
Players stay longer when they compete. Every game must have:
- **Global leaderboards** via `import { LB } from '../_shared/leaderboard.js';` (already written — read it, don't edit).
  Submit at natural moments (`LB.submit(slug, boardId, score)`, higher = better) and add a 🏆 button on the
  title screen + end-of-level/run screen that calls `LB.openPanel(slug, [{id, label, format}])`.
  After a good result show "New best!" and, if `LB.name()` is empty, a friendly prompt to set a nickname.
- **Daily Challenge** mode using `LB.dailySeed()` so everyone plays the same seeded level/run today, with its own
  board id `daily-<seed>` (show a countdown to the next daily). Plus a total/season board (e.g. total stars, best score).
- Ranks/titles and streaks (e.g. "🔥 3-day streak", rank badges Bronze→Diamond based on personal best) to make
  progress visible and shareable. A "Share" button using `navigator.share` (fallback: copy text to clipboard) with
  the score + page URL `https://cozyplay-games.pages.dev/<slug>/`.
The test harness mocks /api so these calls must not produce console errors.
