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

**Ads** (`_shared/ads.js`): rewarded `first-class-flight` (card button: skip the flight + one bonus stamp per destination) and
`mystery-clue` (4th clue). Interstitial `mystery-result` only when closing the Daily Mystery result.

**Debug API** `window.__game`: `state`, `start()`, `flyTo(id, firstClass)`, `select(id)`, `openPassport(tab)`, `mystery(practice)`,
`guess(lat,lon)`, `lockGuess()`, `contributeMock()`, `submitContribution()`, `openContribute()`, `interact(type)`, `walkTo(x,z)`,
`photo(on)`, `back()`, `closeModal()`, `debugStampAll()`, `view(lat, lon, dist)`, `filter(continent, query)`, getters `landmarks`,
`places`, `community`, `globeInfo`, `selected`.
