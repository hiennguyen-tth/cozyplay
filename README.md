# CozyPlay — free cozy 3D browser games

Static site + Cloudflare Pages Functions.

- Build: `python3 build.py` → `public/` (Cloudflare Pages: build command `python3 build.py`, output `public`)
- Games: `src/games/<slug>/` (Three.js, procedural assets), shared ads/leaderboard in `src/games/_shared/`
- API: `functions/api/` (leaderboards on D1 binding `DB`; Postcard Planet contributions on KV binding `PP`, see `functions/api/pp/README.md`)
- Optional 3D generation server for contributions: `tools/gen-server/`
