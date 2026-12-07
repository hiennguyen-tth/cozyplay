# Postcard Planet backend (`/api/pp/*`)

These are Cloudflare Pages Functions. Each file maps to one route. They use D1 for rows and counters, KV for photos and models, and an optional image-to-3D provider. The admin review page is `/pp-admin/` (from `src/static/pp-admin/index.html`).

| File | Purpose |
|---|---|
| `_pp.js` | Shared helpers: validation, schema, rate limits, admin auth, response helpers |
| `_gen.js` | 3D providers: `custom` (your own server), `meshy`, `mock` (offline cube GLB) |
| `contribute.js`, `places.js`, `mine.js`, `like.js` | Public endpoints |
| `photo/[id].js`, `model/[id].js` | Serve binaries from KV |
| `admin/list.js`, `admin/review.js`, `admin/poll.js` | Admin endpoints |

## Configure in the Cloudflare dashboard (Pages project → Settings → Bindings / Variables)

| Name | Kind | Required | Notes |
|---|---|---|---|
| `DB` | D1 binding | yes | Use the existing `cozyplay-lb` database. The tables `pp_places`, `pp_likes` and `pp_rate` are created automatically on first use. |
| `PP` | KV namespace binding | yes (for contributions) | Create a namespace such as `cozyplay-pp`. It holds the keys `photo:<cid>` and `model:<cid>`. |
| `ADMIN_TOKEN` | Secret (encrypted) | yes (for admin) | Use a long random string. If it is unset, the admin endpoints answer `503 admin-disabled`. |
| `GEN_PROVIDER` | Variable | no | One of `custom`, `meshy` or `mock`. Default: `mock` if `MESHY_MOCK=1`, otherwise `custom` if `CUSTOM_GEN_URL` is set, otherwise `meshy` if `MESHY_API_KEY` is set, otherwise disabled. |
| `CUSTOM_GEN_URL` | Variable | no | Base URL of your own generator, e.g. `https://xyz.trycloudflare.com`. |
| `CUSTOM_GEN_TOKEN` | Secret | no | Sent to your generator as `Authorization: Bearer …`. Must match `GEN_TOKEN` in `tools/gen-server`. |
| `MESHY_API_KEY` | Secret | no | Meshy API key, used for paid image-to-3D. |
| `MESHY_MOCK` | Variable | no | `1` turns on the offline mock (tests only). Do not set it in production. |

If something is missing, the endpoints still answer with clear JSON:

| Missing | Result |
|---|---|
| `DB` | Every endpoint answers `503 {"ok":false,"error":"no-db"}`. `places` and `mine` also include an empty list. |
| `PP` | `contribute`, `photo` and `model` answer `503 no-storage`. `places` still works. |
| `ADMIN_TOKEN` | Admin endpoints answer `503 admin-disabled`. |
| A 3D provider | `generate3d` answers `503 gen-not-configured`. Everything else works. |

## Endpoints

Every response is JSON with an `ok` field, except the photo and model binaries. Errors look like `{ok:false, error:"<code>"}` with a matching HTTP status: 400, 401, 403, 404, 405, 409, 413, 429, 502 or 503.

### Public

- **`POST /api/pp/contribute`**
  - Body: `{name, city, country, lat, lon, photo, id, nick}`. Returns `{ok, cid, status:"pending"}`.
  - `name` is 2–60 characters, `city` 1–60 and `country` 2–56. Allowed characters are letters, digits, spaces and `'’.,&()-`. A small profanity filter applies.
  - `lat` must be a number in [-90, 90] and `lon` a number in [-180, 180]. Strings are rejected. Both are stored rounded to 5 decimals.
  - `photo` must be a `data:image/(jpeg|webp|png);base64,…` URL. The decoded size must be ≤ 400 KB, and the file's magic bytes must match the declared type.
  - `id` is the player id (at least 8 characters of `[A-Za-z0-9-]`). `nick` is at most 16 characters.
  - The raw request body is capped at 600 KB (`413 too-large`).
  - Rate limits per UTC day (`429 rate-limited`, with `scope` set to `player`, `ip` or `global`): 3 per player, 6 per IP (stored as a hash), 50 in total.
  - Error codes: `bad-id`, `bad-name`, `bad-city`, `bad-country`, `inappropriate`, `bad-lat`, `bad-lon`, `photo-type`, `photo-too-large`, `photo-too-small`, `photo-bad-base64`, `photo-content-mismatch`, `bad-json`, `too-large`.
- **`GET /api/pp/places`**
  - Returns `{ok, places:[{id,name,city,country,lat,lon,photo,model,author,likes,ts}]}`: approved places only, newest first, at most 500.
  - `model` is `/api/pp/model/<id>?v=<gen ts>` (the `v` busts caches after a regeneration) or `null`.
  - Sent with `cache-control: public, max-age=60`.
- **`GET /api/pp/mine?id=<player>`** returns `{ok, items:[{cid,name,city,country,status,model,likes,ts,photo}]}`.
  - `status` is `pending`, `approved` or `rejected`. `model` is `none`, `generating`, `ready` or `failed`.
  - `photo` includes `?id=` so contributors can see their own pending photo.
  - Not cached.
- **`GET /api/pp/photo/<cid>`** returns the image bytes.
  - Approved photos are public, with `max-age=86400`.
  - Pending or rejected photos are served only to their contributor (`?id=<player>`) or to the admin (`Authorization: Bearer`). Otherwise the answer is 404. These responses are `no-store`.
  - Responses carry `nosniff` and `CSP default-src 'none'`.
- **`GET /api/pp/model/<cid>`** returns `model/gltf-binary` with `max-age=2592000` for approved places. Unapproved places need the admin Bearer token.
- **`POST /api/pp/like`**
  - Body: `{cid, id}`. Returns `{ok, likes, liked:true, already}`.
  - Each player can like a place once, enforced by the `pp_likes` primary key. A repeat like returns `already:true` and the count does not change.
  - Only approved places can be liked (`404`). Players cannot like their own place (`403 own-place`).
  - Limit: 200 like calls per player per day.

### Admin

- Auth: `Authorization: Bearer <ADMIN_TOKEN>`, or `?token=` / body `token` as in the plan's contract.
- The token is compared in constant time (both sides are SHA-256-hashed, then XOR-compared).
- 30 wrong tokens per IP per day lock that IP out (`429 locked`).
- All admin responses carry `cache-control: no-store, private` and `x-robots-tag: noindex`. No secrets appear in any response.

Endpoints:
- **`GET /api/pp/admin/list?status=pending|approved|rejected|all`**
  - Returns `{ok, items, counts:{pending,approved,rejected}, gen:"custom|meshy|mock|off", storage}`.
  - Each item includes player id, nick, photo size and type, `model_status`, `model_progress`, `model_error`, `task_id` and an OpenStreetMap `map` link.
- **`POST /api/pp/admin/review {cid, action}`**
  - `approve` and `reject` set the status. Approving makes the place public.
  - `generate3d` starts a task with the configured provider (limit: 30 per day) and sets `model_status:"generating"`.
    - It is refused for rejected places (`409 rejected`) and while a task is already running (`409 already-generating`).
    - A synchronous custom provider returns the GLB right away, and the place becomes `ready` in the same request.
    - If the provider fails, the answer is `502` with `error` and `message`. The place's `model_status` becomes `failed`. If an older model exists, it stays `ready` and the error is recorded.
- **`GET|POST /api/pp/admin/poll[?cid=]`** checks up to 5 running tasks.
  - Finished models are downloaded into KV `model:<cid>`. The cap is 20 MB, and the file must start with the `glTF` magic and have a valid length.
  - Answers `{ok, mode, results:[{cid, model_status, progress, error?}], remaining}`.
  - Network or 5xx errors are treated as temporary, and the next poll retries. A provider-side failure, `404`, or a task older than 3 days marks the model `failed`.
  - The provider is chosen from the task id prefix (`mock-…`, `custom:…`, or a Meshy id), so switching providers does not orphan running tasks.
- Every outbound provider request has a 25 s timeout. Only admin endpoints ever call a provider, so player-facing requests never wait on 3D generation.

### Admin page `/pp-admin/`

- Standalone page with `noindex, nofollow` and `no-referrer`.
- The token lives in `sessionStorage` only, is sent as a Bearer header, and is cleared on 401 or 429.
- Tabs for Pending, Approved and Rejected, with counts.
- Each card has:
  - a photo preview (fetched with the Bearer header and shown as a blob URL)
  - an OpenStreetMap link for the coordinates
  - the author, size and likes
  - status pills
  - buttons: Approve, Reject (asks for confirmation), Generate 3D or Regenerate 3D, and Poll
  - a progress bar and the error text
  - a GLB download link
- Auto-poll runs every 15 s while any task is generating.

## Custom generator contract (for your own image-to-3D model)

A reference server that implements this contract is in `tools/gen-server/` (FastAPI). It has a stub and adapters for TripoSR, Stable Fast 3D, Hunyuan3D-2 and TRELLIS.

1. **Create a job:** `POST {CUSTOM_GEN_URL}/generate`
   - Headers: `Authorization: Bearer {CUSTOM_GEN_TOKEN}`, `Content-Type: application/json`.
   - Body: `{"id": "<cid>", "image": "data:image/jpeg;base64,…", "name": "Temple of Literature", "target_faces": 20000}`.
   - Answer in one of these ways:
     - `200 {"job": "<job id>"}` for an asynchronous model (recommended).
     - `200 {"glb_base64": "<base64 GLB>"}` for a synchronous model.
     - `200` with a binary body and `Content-Type: model/gltf-binary`, also synchronous. It must finish within 25 s.
   - On failure, return a non-2xx status. A short error text in the body is shown in the admin UI.
2. **Check a job:** `GET {CUSTOM_GEN_URL}/status/{job}` (same Bearer header). Answer `{"status": "queued|running|done|failed", "progress": 0-100, "glb_url": "<url when done>", "error": "<optional>"}`.
   - `glb_url` may be absolute or relative to `CUSTOM_GEN_URL`.
   - It must be `https://`, or be under `CUSTOM_GEN_URL`. In the second case the Bearer token is sent with the download too.
   - Return `404` for an unknown job. The task is then marked failed.
3. The GLB must be binary glTF 2.0 and at most 20 MB. Aim for about 20k triangles with an embedded texture.

To publish a local server, run `cloudflared tunnel --url http://localhost:8000`. This free quick tunnel prints an `https://<random>.trycloudflare.com` URL. Set it as `CUSTOM_GEN_URL` and redeploy. A quick-tunnel URL changes on every restart, so use a named tunnel to keep a stable hostname.

## Meshy (paid, optional)

The request fields come from docs.meshy.ai, image-to-3d, checked 2026-12.

- Create a task: `POST https://api.meshy.ai/openapi/v1/image-to-3d` with `Authorization: Bearer $MESHY_API_KEY`.
  - We send: `{image_url: <data URI>, ai_model:"latest", topology:"triangle", should_remesh:true, target_polycount:20000, should_texture:true, enable_pbr:false, target_formats:["glb"], origin_at:"bottom"}`.
  - Meshy answers `{"result":"<task id>"}`.
- Check a task: `GET …/image-to-3d/<id>` returns `{status: PENDING|IN_PROGRESS|SUCCEEDED|FAILED|CANCELED, progress, model_urls:{glb,…}, task_error:{message}}`.
- When the task succeeds, `model_urls.glb` is downloaded into KV. The model URLs expire, so poll within a day or two.
- HTTP errors map to these codes: 400 `meshy-bad-request`, 401 `meshy-unauthorized`, 402 `meshy-no-credits`, 403 `meshy-moderation`, 404 `meshy-not-found`, 429 `meshy-rate-limited`.

## Local testing

```bash
python3 build.py
# Option A: CLI flags. wrangler.toml supplies the D1 binding; the KV and vars come from flags.
npx wrangler pages dev public --port 8799 --ip 127.0.0.1 --kv PP \
  -b ADMIN_TOKEN=test -b MESHY_MOCK=1 --persist-to /tmp/pp-state
# Option B: wrangler.local.toml (D1 + KV + vars). pages dev has no --config flag, so:
mkdir -p /tmp/pp-dev && cp wrangler.local.toml /tmp/pp-dev/wrangler.toml && ln -s "$PWD/functions" /tmp/pp-dev/functions
npx wrangler pages dev "$PWD/public" --cwd /tmp/pp-dev --port 8799 --ip 127.0.0.1 --persist-to /tmp/pp-state
# Custom provider: run tools/gen-server, then start pages dev with
#   -b CUSTOM_GEN_URL=http://127.0.0.1:8000 -b CUSTOM_GEN_TOKEN=<GEN_TOKEN>
#   (set NO_PROXY=127.0.0.1 if an HTTP proxy is configured)
```

Notes:
- Locally, `cf-connecting-ip` can be set by the client, which is handy for testing the IP and global limits. In production Cloudflare overwrites it.
- Reset local state: `rm -rf /tmp/pp-state`.

### Test log summary (2026-12-07, wrangler 4.171.1, local D1 + KV, `ADMIN_TOKEN=test`)

Every item below passed.

1. **Contribute (JPEG):** `200 {ok, cid, status:"pending"}`.
2. **Validation:**
   - Rejected inputs: short name (`bad-name` 400), lat 91 (`bad-lat`), lon -181 (`bad-lon`), lat given as a string (`bad-lat`), GIF data URL (`photo-type`), JPEG MIME with non-JPEG bytes (`photo-content-mismatch`), bad id, bad JSON.
   - Size caps: a 1.3 MB PNG got `413 too-large` from the body cap, and a 410 KB JPEG got `413 photo-too-large`.
3. **Privacy:** the pending place is missing from `places`. Its photo is 404 for anonymous users and 200 for the owner (`?id=`) and for the admin (Bearer). `mine` lists it as pending.
4. **Admin auth:**
   - No token or a wrong token gets 401. 30 wrong tokens from one IP give `429 locked`, while other IPs are unaffected.
   - The list answers with `Cache-Control: no-store, private` and `x-robots-tag: noindex`. It reports counts, `gen:"mock"` and `storage:true`.
5. **Mock 3D flow:**
   - approve → 200; unknown action → 400; `generate3d` → `generating` with task `mock-…`; a second `generate3d` → `409 already-generating`.
   - poll → `ready` (2012 B); a second poll returns nothing to do.
6. **Public view:**
   - `places` (`max-age=60`) shows the place with photo and model URLs.
   - The photo (`max-age=86400`) is byte-identical to the upload.
   - The model is served as `model/gltf-binary` (`max-age=2592000`). It is a valid GLB: glTF 2.0 header and chunk lengths, accessor sizes and index ranges all checked, 12 triangles.
7. **Likes:**
   - Player 2 → 1; player 2 again → still 1 (`already:true`); player 3 → 2.
   - Self-like → `403 own-place`; unknown cid → 404.
   - The 201st like call in a day → 429.
8. **Rate limits:**
   - The 4th contribution from a player → `429 scope:player`.
   - The 7th from one IP, by a new player → `429 scope:ip`.
   - The 51st in total, from different IPs and players → `429 scope:global`.
9. **Reject:** reject → 200; `generate3d` on the rejected place → `409 rejected`. The rejected tab and the counts are correct, and `mine` shows approved/ready and pending.
10. **Degraded setups:**
    - No `PP` → `contribute` and `photo` give `503 no-storage`, while `places` still answers 200.
    - No `ADMIN_TOKEN` → `503 admin-disabled`.
    - No `DB` → every endpoint gives `503 no-db`.
    - No provider → `gen:"off"` and `generate3d` gives `503 gen-not-configured`.
11. **Custom provider:**
    - Asynchronous, with the reference `tools/gen-server` and the stub adapter: `generate3d` → `custom:<job>`; poll → `generating 20%`; poll → `ready`. The GLB is served.
    - Synchronous: both the binary and the `glb_base64` variants become `ready` immediately.
    - Wrong token → `502 gen-unauthorized`; unreachable server → `502 gen-network`.
    - When a regeneration fails, the old model stays `ready` and is still served.
12. **Not tested end to end:** the live Meshy call, because no key was available and the local runtime could not resolve external DNS. The Meshy code follows the official field names above.
