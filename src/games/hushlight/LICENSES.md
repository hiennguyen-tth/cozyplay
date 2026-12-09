# Licenses and credits: Hushlight

## Third-party code
- **three.js r187** (`vendor/three/` in the build), © 2010–2025 three.js authors, MIT License.
  The full license text ships in the build at `vendor/three/LICENSE`. Used addons: `BufferGeometryUtils`,
  `RoundedBoxGeometry` (same license).

## Everything else
All game code, level design, writing, 3D models, textures, music and sound effects are original and were created
for OpenGame Game Jam #1 (December 2026) by the CozyPlay game team:
- 3D models are built at runtime from three.js primitive geometry (boxes, cylinders, lathes, spheres).
- Textures are drawn at runtime on HTML canvas (tiles, planks, wallpaper, books, stone, sky).
- Music and sound effects are synthesised at runtime with the WebAudio API. The lullaby melody is an original composition.
- The game ships no image, model, font or audio files. It uses the player's system fonts.

## AI disclosure
Made with AI assistance (Claude) under the developer's direction. The code, design documents, level layouts,
procedural art and synthesised audio were produced with that assistance during the jam. No AI-generated image,
model or audio *files* are included: all assets are generated procedurally by the game's own code at runtime.
