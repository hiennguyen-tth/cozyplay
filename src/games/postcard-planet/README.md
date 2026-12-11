# Postcard Planet (slug `postcard-planet`)

Cozy 3D travel game: spin a stylised low-poly planet, fly a little plane to 43 famous landmarks on every continent, walk around each
floating island diorama with your own traveller, collect passport stamps — and share postcards of your own places.

**Controls** — Globe: drag/arrow keys spin, wheel/pinch zoom, click a pin or a chip (filter by continent or search with `/`), `N`/`Tab` next landmark (within the filter), `Enter` fly,
`M` mystery, `P` photo. Island: `WASD`/arrows or click/tap the ground to walk, drag to orbit, wheel/pinch zoom, `Q`/`R` rotate,
`E`/`Enter` interact, `P` photo mode, `Esc` back to the globe. Touch fully supported.

**Features**
- Procedural globe (`globe.js`): land mask drawn from simplified continent polygons (`data.js`) → icosphere land mesh with
  biomes/mountains, ocean shader (shallow tint, waves, foam), instanced clouds, atmosphere, stars. Landmark minis are baked
  into one vertex-coloured mesh each (1 draw call), pins/rings are instanced.
- Flight: great-circle arc, dotted trail, follow camera → fade → island scene (`world.js`): landmark centre-stage, instanced
  trees/rocks/flowers/benches/lamps, NPC tourists, fact signs, stamp booth, photo spot, community gallery easels (+ GLB souvenirs).
- Passport: landmark + country stamps (SVG, thump animation), achievements, ranks Bronze→Diamond, traveller customisation.
- Photo mode: filters, postcard frame, PNG download. Daily Mystery Destination (seeded, 3 clues, guess on the globe; score by
  distance + time), streaks, share button.
- Community (`api.js`, backend `/api/pp/*`): add a place (photo resized ≤1024 px, ≤350 KB WebP/JPEG, pin on globe, consent),
  my postcards with status, postcards on the globe as framed billboards, likes. Offline/404 → explained, curated content only.
- Landmarks: `landmarks/index.js` is a small metadata registry; each model module is lazy-loaded (`load()`) only when its globe
  mini is on screen, its card is opened or you fly there (built once & shared); `placeholder-landmarks.js` is the fallback.
  Globe minis are decluttered by zoom (capped on-screen size, one mini per crowded spot, name labels when zoomed in).

**Leaderboards** `countries`, `stamps`, `likes`, `daily-<seed>` via `_shared/leaderboard.js`.

**Ads** (`_shared/ads.js`), per build:
- Website and CrazyGames (v2): rewarded `first-class-flight` only (card button "▶ Watch ad: free first-class flight": skip the
  flight + one bonus stamp per destination). **No** extra/4th mystery clue is offered in these builds. Interstitial
  `mystery-result` only when closing the Daily Mystery result.
- OpenGame jam build (frozen, v2 off): no ads at all (`ads-none.js`); the same two bonuses are free buttons labelled
  "🎁 Bonus: …", including the jam-only "🎁 Bonus: reveal one more mystery clue" (4th clue).
- itch package (opt-in target, v2 on, no ads): "🎁 Bonus: free first-class flight" only; no 4th clue, like the website.

**Debug API** `window.__game`: `state`, `start()`, `flyTo(id, firstClass)`, `select(id)`, `openPassport(tab)`, `mystery(practice)`,
`guess(lat,lon)`, `lockGuess()`, `contributeMock()`, `submitContribution()`, `openContribute()`, `interact(type)`, `walkTo(x,z)`,
`photo(on)`, `back()`, `closeModal()`, `debugStampAll()`, `view(lat, lon, dist)`, `filter(continent, query)`, getters `landmarks`,
`places`, `community`, `globeInfo`, `selected`.

## v2 (website / CrazyGames / itch builds only; see docs/v2/postcard-planet.md)
The OpenGame jam build is frozen: v2 code sits in `/*<v2>*/` blocks (originals in `/*<jam>…</jam>*/`) that the
`jam` target of `tools/portal/build_portal.py` strips/restores, so `dist/jam-postcard-planet.zip` stays byte-identical
to the submitted entry. v2: the booth prompt refreshes to "Stamp booth ✓" after stamping; toasts show one at a time;
the passport header reads "1/43 landmarks · 1 country · Silver in 4 more stamps" and the HUD stamp pill counts landmark
stamps; a "Next stop" card (nearest unstamped landmark, inside the continent filter if set) appears after a stamp; the
Daily Mystery reveals clues one at a time (score ×1.5 / ×1 / ×0.6 for 1 / 2 / 3 clues) and posts to the board
`mystery-<seed>` (the jam build keeps `daily-<seed>` with its old scoring, so the two never mix). The rewarded 4th
clue is not offered in v2 builds (it would be an ad on an active, ranked gameplay screen).

- v2 shared daily kit (inside `/*<v2>*/` blocks): `_shared/daily.js` = Daily Mystery label, UTC reset, forgiving streak (a day counts when a flight lands or a Mystery guess is locked in; was: every visit). The old boot streak update is kept for the jam build only; in v2 `S.streak` is a mirror of the kit streak (so the passport/arrival lines and "On a Roll" stay consistent). Milestones: toast only, unclaimed. Mystery result: `_shared/nextgoal.js` panel (stamps to the next passport rank) + daily/streak chips (they replace the countdown line); share = kit emoji line. Debug: `__game.daily`.
- v2.1 (v2 builds only, `docs/v2.1/postcard-planet.md`): continent sets (gold passport heading + traveller colour), streak milestone traveller colours, Weekly Postcard Quest (3 seeded landmarks per UTC week → ribbon). No midgame when leaving the Mystery result. Jam build unchanged.
