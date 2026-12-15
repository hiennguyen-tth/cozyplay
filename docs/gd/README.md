# GameDistribution (GD) build target

Branch `gd-target` (from the accepted `v2.1`). Adds the portal target `gd` for the 11 CozyPlay games (all of
`src/games` except the jam-only `hushlight`). Nothing in `src/` changed: every GD-specific change happens in the build
output, so the website, CrazyGames, itch and jam builds are byte-identical to v2.1 (proved by
`tests/gd/targets_unchanged.py` and `tests/v2.1/jam_freeze.py`).

## Build

```
python3 tools/portal/build_portal.py gd                      # all 11 games -> dist/gd/<slug>/ and dist/gd-<slug>.zip
python3 tools/portal/build_portal.py gd --games camo-critter # one game
python3 tools/portal/gd_scan.py dist/gd-*.zip                # static GD-rules scan (also run inside the build)
python3 tools/portal/gd_meta.py                              # dist/gd-assets/<slug>/meta.json
python3 tools/portal/gd_thumbs.py shots && python3 tools/portal/gd_thumbs.py compose   # thumbnails
bash tests/gd/run_all.sh                                     # full QC run, logs in dist/qc/gd/logs/
```

`gd` is opt-in (not a default target). Each zip has `index.html` at its root, relative paths only, three.js vendored
(no CDN). The games use no web fonts (system font stacks only), so there is nothing else to bundle.

### Game IDs
`tools/portal/gd_ids.json` = `{"slug": "gameId"}` from the GD developer panel (filled by the coordinator; the IDs are
public and are embedded in the build). The build **fails** for a slug whose ID is empty, and for an ID that is not a
32-character hex string. `--allow-missing-id` turns the empty-ID error into a warning - for local test builds only,
never for upload. (`CZ_GD_IDS=<file>` points the build at another ID file; used only by the test of this check.)

## GD SDK integration (tools/portal/ads-gd.js + bootstrap in index.html)

Per the GD wiki (GD-HTML5 / SDK-Implementation, Rewarded-Ads):

* `index.html` `<head>`, before the game's modules: `window["GD_OPTIONS"] = { gameId, onEvent }`, then the standard
  loader inserts `https://html5.api.gamedistribution.com/main.min.js` once (`id="gamedistribution-jssdk"`).
  `onEvent` queues every event (`window.__gdQ`) and forwards it to the adapter once that module has loaded, so a pause
  that arrives while the game is still loading (pre-roll) is applied as soon as the game registers its hooks.
* `SDK_GAME_PAUSE` -> the game's `onPause` + `onMute` hooks; `SDK_GAME_START` -> `onUnmute` + `onResume` (only after a
  pause). Unmute runs before resume because Camo Critter's resume hook only restarts its AudioContext when not muted
  (with the other order its sound stayed off until the next tap; found by `gd_e2e_camo.py`).
* Midgame: `gdsdk.showAd()` at the same call sites as the CrazyGames build (level end / retry / next - never on
  navigation buttons such as Home, Menu, Levels, Quit, Back to globe), rate-limited to one per 60 s.
* Rewarded: `gdsdk.showAd('rewarded')`. The reward is granted **only** when `SDK_REWARDED_WATCH_COMPLETE` arrived for
  that request and the promise resolved. Same honest behaviour as the CrazyGames adapter:
  * rejected promise (no fill, ad error, rewarded ads not enabled for the game, 60 s timeout), or a promise that resolved
    although no ad ever started -> nothing granted, "No ad available right now. Try again later." and every
    "▶ Watch ad" button disabled for 30 s; a tap that still reaches `reward()` in those 30 s grants nothing and requests
    no ad; afterwards the next tap requests a real ad again. An error never makes a later tap free.
  * ad started but closed before completion (skip) -> nothing granted, no notice.
  * no usable SDK from the start (script failed/blocked, e.g. local testing or an ad blocker, or `SDK_ERROR` at boot)
    -> decided once: every "▶ Watch ad: …" label reads "🎁 Bonus: …" and the bonus is granted directly. Never entered
    later because of an ad error.
* Pre-roll (coordinator decision; GD SDK-Implementation: `showAd()` when the player starts the game, needed for SDK
  activation). Fired **once per page load when the game actually enters gameplay**, whatever path or input got it
  there: the game's own `Ads.gameplayStart()` hook (the one the CrazyGames adapter uses) or `window.__game.state`
  becoming a gameplay state (`PLAYING` in `ads-gd.js`: playing, ready, rush, catch, globe, flight, mystery, ...),
  polled every 150 ms for the games that do not send `gameplayStart` on every path (Postcard, Cat Café). A real
  pointer/key input must have happened first. A game already in gameplay before any input (Camo Critter drops a new
  player into level 1) fires on the first real activation in the game (a click = press and release on the same
  element, or a key) that is not a navigation control (pause/settings/help/menus/levels/dialogs). Deferred while
  another ad is open; an error or no fill just continues (no notice, no reward, no penalty); counts as the latest ad
  for the 60 s midgame spacing. (Review F1: the earlier hand-written start-button list missed five real paths.)
* Late SDK (review N3): if the SDK script arrives after the 10 s boot wait, the adapter switches to real ads as soon
  as `gdsdk` exists ("▶ Watch ad" labels restored); no free "Bonus" is granted while a usable SDK exists. A pre-roll
  whose moment passed before the SDK arrived is not replayed.
* Inkfog Isles (gd only): its pause hook opens the pause menu and it had no resume hook, so after an ad (the pre-roll
  comes right as a voyage starts) the player sat in the menu. The gd build adds a resume hook that closes the menu the
  ad opened (`GD_PATCHES`).

## Removed or changed in the GD build (GD rules: no outgoing links, no data collection, no other ads, no URLs)

All games:
* AdSense (website adapter) -> GD SDK adapter. No CrazyGames SDK.
* Online leaderboard (`/api/score`, `/api/top`) -> `tools/portal/leaderboard-local.js`: no network code, no device id,
  best scores in localStorage only; the 🏆 button opens "Your best scores" ("saved on this device only").
* Nickname entry (it only existed for the online leaderboard): the local module reports the constant name "You", so the
  games' "set a nickname to join the board" prompts never render; no rank / "worldwide" / "global rank" text appears.
* Share buttons hidden (`[data-share]`), share URLs stripped to `''`, `navigator.share` / clipboard paths unreachable
  (`window.CZ_PORTAL='gd'`); usage metrics are the existing no-op stub (no beacon).
* Privacy Policy / Terms / website links removed (anchors to the site are dropped at build time).
* `<title>` without "— CozyPlay" (branding stays only in in-game credits).
* three.js is minified in the gd build too (drops ~100 reference URLs in its comments).

Per game (besides the above):

| Game | Also removed / changed |
|---|---|
| camo-critter | win-screen Share; "Set a nickname" box |
| wash-3d | result Share; help text "race the clock on the global leaderboards" -> "race the clock and beat your own best times"; title "Speed Wash · global race" -> "beat your best time" (review F2) |
| postcard-planet | community postcards (user-submitted landmarks from `/api/pp/places`), likes, "Add a place" photo upload and "My postcards" (`api.js` replaced by an offline stub: bundled 43 landmarks only); help line "Online … CozyPlay server … IP address … Privacy Policy" -> "Offline — runs entirely on your device"; Settings nickname row; Mystery result Share + nickname prompt; 🏆 "Postcard likes" board; per-device id `S.pid` no longer created; page meta description without "share postcards" |
| snow-globe | How to play "climb the Snowflake Catch leaderboards" -> "beat your best Snowflake Catch score"; Share in results and photo mode; leaderboard nickname prompt (the "Name your village" plate name stays: local, cosmetic) |
| cat-cafe | Share buttons; nickname prompt |
| lanternfall | summary Share; nickname box; online rank line; "Ranked Daily"/"ranked run…" -> "Daily Challenge"/"scored run…", "Submitting score…" -> "Saving score…" (the local season badge "Unranked" tier name stays) |
| shout-hop | Share; "New best! Add a nickname" box |
| snail-knight | Share; nickname prompts (Daily Road / pilgrimage results); How to play "Ride the Daily Road for the leaderboard" -> "... and beat your own best score" |
| inkfog-isles | Share and phone Web-Share of the map image (saving the PNG stays); website line on the map image; "Charted by <nickname>" -> "Charted by a wandering cartographer" |
| one-yank-dinner | Share; nickname prompt; global rank line |
| wrap-the-moon | title-screen Share |

Kept: XML namespace strings `http://www.w3.org/2000/svg` and `http://www.w3.org/1999/xhtml` (required verbatim by
`createElementNS` and SVG data URIs; identifiers, never requested). They are the only `http(s)://` strings besides the
GD SDK URL; `gd_scan.py` allows exactly these.

## QC (tests/gd/, evidence in dist/qc/gd/)

| Test | What |
|---|---|
| `tools/portal/gd_scan.py` (inside every build + `static_scan.json`) | every text file of each zip: no `http(s)://` except the GD SDK URL (once, in index.html) and the XML namespaces; no protocol-relative hosts; no site/contact/ad-SDK/analytics/social tokens, no `<a href`, `target=_blank`, `window.open`; no `sendBeacon`/`XMLHttpRequest`/`WebSocket`/`EventSource`; `fetch(` only inside vendor/three (its loaders) |
| `gd_smoke.py` | 11 games × 1280x720 mouse + 390x844 touch, logging mock gdsdk: real game ID, reaches play by real click/tap, fills the viewport without scroll, nothing prohibited visible, SDK_GAME_PAUSE/START behaviour, 0 console errors, every request recorded: only same origin + html5.api.gamedistribution.com; plus SDK blocked -> "no-sdk" path |
| `gd_preroll.py` | 11 games, real input: first start -> exactly one `showAd()` and playable after it (completed ad and ad error, 1280x720 mouse; 390x844 touch); back to a start screen / another mode with real input and a second start -> still one; other first-start paths incl. the five from review F1 and keyboard (Tab+Enter/Space); press on Play released outside -> nothing |
| `gd_late_sdk.py` | SDK request held 16 s: "no SDK" + Bonus while it is missing, then real ads once it arrives, no free bonus after |
| `gd_ads.py` | the shipped `_shared/ads.js` of all 11 packages: complete / skip / error (+ real 30 s wait) / start-then-error / no ad / midgame rate limit / SDK_ERROR at boot |
| `gd_e2e_camo.py`, `gd_e2e_oyd.py` | real-input rewarded flows (Watch ad buttons), pause/mute during an ad, navigation buttons request no ad, local best-scores panel |
| `gd_iframe.py` | 11 games in a cross-origin iframe at 960x540, 800x600, 1280x720: canvas fills the iframe, no scroll, Play visible and clickable, real click starts the game |
| `targets_unchanged.py`, `tests/v2.1/jam_freeze.py` | website/crazygames/jam/itch outputs identical to v2.1; frozen jam entries byte-identical |

Mock gdsdk: `tests/gd/gdlib.py` (modes complete / skip / error / starterr / noad / sdkerror / blocked). The mock follows
the GD wiki's documented behaviour; the real SDK could not be loaded here (host blocked by the sandbox proxy), so the
real SDK's event order, its pre-roll and the extra domains it loads (ad servers) are **not verified**. GD's own preview
in the dev panel is the place to confirm them.

## Thumbnails and metadata (dist/gd-assets/<slug>/)
`512x384.jpg`, `512x512.jpg`, `200x120.jpg` (mandatory), `1280x720.jpg`, `1280x550.jpg` - real renders of the GD
package (UI hidden, title or in-play frame chosen per game), each size rendered at its own aspect ratio at >= the target
size and only scaled down uniformly (never stretched or upscaled), title composed on top. `renders/` keeps the raw
shots. `meta.json`: name, GD game id, genre, tags, English description written for this build (no online features
claimed), real controls, 1280x720 reference size (responsive), mobile, orientation, languages (English).

## Known limits / not verified (honest list)
* Real GD SDK not loaded (sandbox proxy blocks html5.api.gamedistribution.com): event order, pre-roll, the ad domains
  the SDK itself loads, and `SDK_READY` timing are verified only against the documented behaviour (mock).
* Pause behaviour measured (frames stop or a progress value stops) in 10 games in `gd_smoke.py` (Inkfog and Wrap
  with the progress probes in the `smoke-inkfog-isles-wrap-the-moon` run) and in Camo by `gd_e2e_camo.py` (hide timer
  frozen). Mute was measured as real audio output going silent only where the game was making sound before
  the pause (Snow Globe, Cat Café, Inkfog), and through the suspended AudioContext in Camo. For the other games the mute hook runs (adapter log), but
  the silence itself could not be measured here.
* The games' nickname/share code is still in the bundle as dead code (unreachable: guarded by `CZ_PORTAL` or by the
  local module's constant name); the tests check that none of it is ever visible or called.
* Pre-existing, not gd: `build.py` (website) copies `src/games/*/tests/__pycache__/*.pyc` into `public/` when those
  untracked files exist locally (seen in `targets_unchanged.json`).
