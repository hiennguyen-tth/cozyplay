# Postcard Planet — plan & contracts (shared by the team)

Original idea from the product owner: a 3D travel game. Players fly around a stylised globe, visit
famous places represented by charming 3D landmarks, walk around with an avatar, collect passport stamps —
and CONTRIBUTE new places by uploading a photo: the photo is immediately shown as a framed 3D postcard at
that location, and (when an AI key is configured) turned into a 3D "souvenir model" by an image-to-3D API.
Every contribution is reviewed by the owner before it becomes public.

Slug: `postcard-planet` — folder `src/games/postcard-planet/`. Follow `/home/claude/cozyplay/SPEC.md`
(incl. ADDENDUM), `_shared/ads.js`, `_shared/leaderboard.js`. This game also targets the OpenGame jam:
desktop mouse+keyboard fully playable, must draw its first frame and be playable with NO server (offline:
curated landmarks only, contributions hidden), and an ad-free build will be produced (ads.js is swapped
for a no-op at export time — just use the Ads API normally).

## Module contracts
### Landmarks (owner: landmark modeller)
`landmarks/index.js` exports `LANDMARKS`: array of
`{ id, name, city, country, countryCode, lat, lon, color (accent hex), facts: [3–5 short true facts],
   build: (THREE) => THREE.Group }`
- Each `build` lives in `landmarks/<id>.js` (export default function build(THREE)), returns a Group with the
  origin at ground centre, height ≈ 10 units, +Z = front, low-poly stylised (Townscaper/Monument-Valley-ish),
  ≤ 6k triangles, ≤ 6 materials (MeshStandardMaterial, flat/rounded shading, saturated pastel palette),
  merge geometries per material where possible. Shadows: castShadow on main meshes.
- Each also exports nothing else; no textures from files (tiny CanvasTextures OK).
- Set: Eiffel Tower (Paris), Statue of Liberty-style torch statue (New York) — name it "Liberty Statue",
  Pyramids of Giza + Sphinx-ish, Taj Mahal, Great Wall segment, Colosseum, Big Ben clock tower (London),
  Sydney Opera House shells, Mount Fuji with torii gate, Christ the Redeemer-style hilltop statue (Rio),
  Ha Long Bay karst islands with a junk boat (Vietnam), Hoi An lantern street / Japanese Bridge (Vietnam),
  Santorini white-blue houses, Machu Picchu terraces, Leaning Tower of Pisa, Golden Gate-style red bridge.
  (16 total; famous buildings themselves are fine to depict in stylised form; avoid logos/brand text.)
- World expansion: +27 landmarks (43 total, every continent). Registry entries carry `load: () => import('./<id>.js')`
  instead of `build` (lazy); Daily Mystery clues for them live in `data.js` MYSTERY.
- Also `landmarks/preview.html` to view any landmark by `?id=` (for QA screenshots).

### Game client (owner: game developer)
- Globe view: stylised low-poly Earth (procedural continents via a small embedded equirectangular land mask
  generated in code or simplified polygons; ocean shader with soft waves; clouds; day/night terminator
  optional), landmark pins (mini models) + contribution pins; drag to spin, wheel/pinch zoom, click to select;
  info card (name, country, facts preview, "Fly there ✈").
- Flight transition: plane arc animation over the globe → fade → destination scene.
- Destination scene: island-diorama ground with local palette, the landmark centre-stage, ambient props,
  avatar (customisable cute traveller: hat, backpack, colours) with WASD/arrow + click-to-move, third-person
  camera, interaction hotspots (fact signs, photo spot, stamp booth), NPC tourists wandering.
- Passport: stamp collection book UI (stamp per landmark & per country; stamp animation thump + ink),
  achievements; Photo mode (hide UI, filters, frame, save PNG via canvas toBlob download).
- Contributions UI: "Add a place" → choose photo (client resizes to ≤1024px, WebP/JPEG ≤ 350 KB),
  place name, city, country (select), drop a pin on the globe (lat/lon), consent checkbox ("I took this photo /
  have the right to share it; no people's faces as the main subject") → POST /api/pp/contribute.
  Shows status (pending review / generating 3D / live). Contributions appear as framed postcard billboards
  (photo texture) at their lat/lon on the globe and as a "Community gallery" in the destination scene,
  with GLB souvenir models when available (GLTFLoader from three/addons). Like button.
- Competitive: boards 'countries' (distinct countries visited), 'stamps', 'likes' (contributor likes) and a
  daily "Mystery destination" challenge (seeded: show 3 clues → guess on the globe, score by distance & time),
  board 'daily-<seed>'.
- Rewarded ads (opt-in): "▶ Watch ad: free first-class flight (skip flight animation + bonus stamp)",
  "▶ Watch ad: reveal one more mystery clue". Interstitial only after daily challenge result.
- Debug API: window.__game { state, start(), flyTo(id), openPassport(), mystery(), contributeMock() }.

### Backend (owner: backend developer) — Cloudflare Pages Functions under `/home/claude/cozyplay/functions/api/pp/`
Bindings (configured later in the dashboard): `DB` (existing D1), `PP` (KV namespace for photos/models),
env `MESHY_API_KEY` (optional), `ADMIN_TOKEN` (required for admin).
- `POST /api/pp/contribute` JSON `{name, city, country, lat, lon, photo (data URL), id (player id), nick}` →
  validate (sizes, ranges, rate limit 3 per player per day, 50 per day global), store photo in KV
  `photo:<cid>`, row in D1 table `pp_places` (status 'pending'). Returns `{ok, cid, status}`.
- `GET /api/pp/places` → approved places `{id,name,city,country,lat,lon,photo:'/api/pp/photo/<id>',
   model: '/api/pp/model/<id>'|null, author, likes, ts}` (cache 60 s). `GET /api/pp/mine?id=` statuses.
- `GET /api/pp/photo/<id>`, `GET /api/pp/model/<id>` (GLB from KV, long cache).
- `POST /api/pp/like` `{cid, id}` one like per player per place.
- Admin: `GET /api/pp/admin/list?token=` pending items; `POST /api/pp/admin/review {token, cid, action:
  'approve'|'reject'|'generate3d'}` — approve makes it public; generate3d calls Meshy image-to-3D
  (https://api.meshy.ai/openapi/v1/image-to-3d, Bearer MESHY_API_KEY, image_url = data URI, low poly / topology
  triangle, target_polycount ~ 20000, should_texture true) and stores task id; `GET /api/pp/admin/poll?token=`
  polls pending tasks, downloads the GLB (≤ 20 MB) into KV `model:<cid>`. Read Meshy's public API docs to get
  the exact request/response fields right; handle failures gracefully.
- Admin page: `src/pages/pp-admin.html`-style is NOT used; instead ship a static `src/static/pp-admin/index.html`
  (noindex) that asks for the token and shows pending cards with photo, map link, Approve / Reject /
  Generate 3D buttons, and polling status.
- Schema auto-created like functions/api/_lib.js ensureSchema. Reuse helpers from `../_lib.js` where useful.
- Test locally with `npx wrangler pages dev public` and a local KV/D1 (wrangler.toml has the D1 binding;
  add a `[[kv_namespaces]] binding="PP" id="local"` locally only), and a mocked Meshy (env MESHY_MOCK=1 → returns
  a tiny generated GLB) so the whole flow is testable offline.
