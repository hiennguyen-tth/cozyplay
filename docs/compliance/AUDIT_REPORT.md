# CozyPlay compliance audit: OpenGame Jam #1 and portal builds

Date: 2026-12-08. Scope: the `jam` builds of **Lanternfall Daily** and **Postcard Planet** (live OpenGame Jam #1 entries), the `crazygames` builds of all 7 games, and licences and creation evidence. Rules were re-fetched from https://opengame.io/rules on 2026-12-08.

**Bottom line.** Both jam builds pass every rule that can be tested technically: no ads or ad SDK, no tracking, no login, no payments, and the first frame renders with all external hosts blocked. Two items cannot be fully closed by code:
1. **Made during the Jam.** The evidence is consistent with creation from 7 Dec 2026, but the git history begins with one bulk commit (see `CREATION_EVIDENCE.md`). It is not proven.
2. **The Privacy and Terms links and the share URLs lead to `cozyplay-games.pages.dev`, which serves Google AdSense.** That site is not a payment page, so this does not break the "send players to a page that takes money" rule. It is still the softest point of the "no ads" spirit (details below).

**Important:** the fixes in this audit (the IP disclosure) are in the rebuilt zips only. The entries live on OpenGame were uploaded on 8 Dec before this audit, so they do **not** have them yet. **Re-upload both zips before 18 Dec 2026, 11:59 pm PT.**

Re-upload artifacts:
- `dist/jam-lanternfall.zip`, sha256 `0dc3edd26df6db261d3ba9fe94d5fdc83356c613f7ef140eb5a187cc142966d6`
- `dist/jam-postcard-planet.zip`, sha256 `dbc161cfa1e09c39f461f204b027bad589b508ce72cb0247f4845f96d92ae600`

## How the evidence was gathered

- **Grep** on every non-vendor `.js`, `.html` and `.css` file in `dist/jam/<slug>/` for: adsbygoogle, googlesyndication, adsense, gtag, googletagmanager, google-analytics, fbq, facebook, pixel, tiktok, hotjar, clarity, mouseflow, fullstory, payment, donat, ko-fi, kofi, paypal, patreon, buymeacoffee, stripe, crazygames, poki, gamemonetize, sdk. The only hits were false positives: `setPixelRatio`/`devicePixelRatio`, and "striped" (the stamp booth, St Basil's domes). The build script also asserts that `googlesyndication` and `crazygames-sdk` are absent from jam builds.
- **API key or secret strings:** none. The only hit was the word "secret" in "one secret place a day".
- **External hosts:** every `http(s)://` literal and every `fetch`, `sendBeacon`, `WebSocket`, `window.open`, `navigator.share`, `<a href>`, `new Image` and `import()` call was listed. Vendored three.js contains only comment URLs (docs and papers) and the GLTFLoader doc example `my-cnd-server.com`, none of which is called.
- **Playwright** (headless Chromium, SwiftShader WebGL): each jam package was served alone on 127.0.0.1, and every other request was aborted. The script is `/tmp/audit/offline_check.py`, at 1280x720 and 390x844, plus `tools/portal/test_portal.py`.
- **Privacy note fit:** screenshots at 390x844 and 844x390 of the shared leaderboard panel, the Lanternfall end-of-run nickname prompt, and the Postcard Planet settings, help and "Add a place" form. Each note's bounding box was checked to be inside the viewport (help and contribute: after scrolling the modal).

### External hosts the jam code can call

| Host / URL | Lanternfall | Postcard Planet | When | Sends |
|---|---|---|---|---|
| `https://cozyplay-games.pages.dev/api/top`, `/api/score` | yes | yes | `/top` only when the 🏆 leaderboard panel opens; `/score` only after the player saves a nickname | game, board, score, nickname, a random device ID kept in localStorage (`cozyplay.lb`), and the IP address |
| `https://cozyplay-games.pages.dev/api/pp/places` | no | **yes, automatically at startup** | at load | the IP address |
| `/api/pp/mine`, `/api/pp/like`, `/api/pp/contribute`, `/api/pp/photo/*`, `/api/pp/model/*` | no | yes | only if the player has shared places, likes one, uploads one, or views community postcards | player id, photo, place details, IP |
| `navigator.share` / clipboard with `https://cozyplay-games.pages.dev/<slug>/` | yes | yes | only when the player taps Share | nothing is sent automatically |
| Links `https://cozyplay-games.pages.dev/privacy-policy/` and `/terms/` | yes | yes | open in a new tab on click | none |

Postcard Planet's `safeUrl()` in `api.js` would also accept a photo or model URL on **any** `https://` host if the server returned one. Today the server returns `/api/pp/...` paths only, so no third-party host is contacted, but the client does not enforce that.

### Offline result (all non-local requests blocked)

| Build | First frame / title | Blocked requests | Console errors | After `start()` |
|---|---|---|---|---|
| jam/lanternfall | title screen fully rendered at 1280x720 and 390x844 (3D dungeon, hero, menu) | none (makes no request at load) | 0 | `playing` |
| jam/postcard-planet | title screen fully rendered (globe with landmarks, menu) | `GET /api/pp/places` (handled; community features hide themselves) | 0 | `globe` |
| the other 5 jam builds and all 7 crazygames builds | rendered, `__game` present | jam: none; crazygames: CrazyGames SDK script (+ PP places) | 0 | playing / globe |

`test_portal.py jam,crazygames <7 games>` exit code: **0**.

## Per-rule results: OpenGame Jam #1

### Lanternfall Daily (`dist/jam/lanternfall`)

| # | Rule (opengame.io/rules) | Result | Evidence |
|---|---|---|---|
| 1 | Entry window 18 Nov to 18 Dec 2026, up to 2 games per person | PASS | Published 7 Dec 2026, updated 8 Dec. This is one of exactly 2 entries. |
| 2 | Made during the Jam; no pre-existing games, projects in development, forks or remakes | **UNVERIFIED (likely PASS)** | The concept is proposed in `RESEARCH-competitive.md` dated 2026-12-07. Repo created 2026-12-07. Nothing is dated earlier. History begins with a bulk commit. See `CREATION_EVIDENCE.md`. |
| 3 | No ads; ad-serving portal SDKs removed | PASS | `_shared/ads.js` = `tools/portal/ads-none.js` (no-op). No ad or SDK strings. `Ads.interstitial()` resolves immediately. |
| 3a | Rewarded-ad UI | PASS, with a note | "🎁 Bonus: revive once" and "🎁 Bonus: reroll perk choices" grant the reward directly, with no ad. The build relabels "Watch ad:" as "Bonus:", and zero "Watch ad" strings remain. |
| 4 | No login, account, email or key | PASS | The game starts from the title screen. The nickname is optional, free text, and has no account. |
| 5 | No payments, tips, donations or card details, and no sending players to a page that does | PASS | No payment, donation, ko-fi or PayPal code or links. Linked pages (Privacy, Terms, share URL) take no money. See "Ads on linked pages". |
| 6 | No ad pixels or session recording | PASS | No analytics, pixel or recording scripts. The only network calls are to the leaderboard API. |
| 7 | AI tools within their terms | PASS (disclosed) | Built with Claude under the developer's direction, disclosed in `LICENSES.md`. No AI-generated media files are shipped. |
| 8 | External services allowed, but the first frame must draw if they are unreachable | PASS | The title renders with all external hosts blocked, with zero console errors. The leaderboard falls back to "Offline — showing your local best." |
| 9 | Tell players that servers receive their IP | **PASS after re-upload** (was partial) | `PV_TEXT` now says "The CozyPlay server receives your IP address when the leaderboard loads." It appears under every nickname input and in the leaderboard panel. Lanternfall contacts the server only after the player opens the leaderboard or saves a nickname, so the notice comes at or before the first call. |
| 10 | Evidence on request (history, source) | PARTIAL | Source and a public repo exist. Pre-7-Dec history does not. |

### Postcard Planet (`dist/jam/postcard-planet`)

| # | Rule | Result | Evidence |
|---|---|---|---|
| 1 | Entry window, max 2 | PASS | Published 7 Dec 2026, updated 8 Dec. Track: Action & adventure. |
| 2 | Made during the Jam | **UNVERIFIED (likely PASS)** | `PLAN.md` targets the OpenGame jam explicitly. The 43-landmark expansion is a dated commit on 2026-12-08 (d7c7b46). The rest of the history begins with the bulk first commit of 2026-12-07. |
| 3 | No ads / SDK removed | PASS | No-op ads adapter. No ad or SDK strings. |
| 3a | Rewarded-ad UI | PASS, with a note | "🎁 Bonus: free first-class…" and "🎁 Bonus: reveal one more…" grant directly. |
| 4 | No login | PASS | Nickname optional. Photo sharing needs no account. |
| 5 | No payments, and no links to a page that takes money | PASS | As Lanternfall. |
| 6 | No ad pixels or session recording | PASS | None. |
| 7 | AI within terms | PASS (disclosed), with a note | Claude-assisted code, disclosed. Server-side, approved community photos can be turned into 3D souvenirs by an image-to-3D API (Meshy, or the owner's own generator). That output is runtime content, not part of the package, but whatever plan the account uses must allow publishing the output. **Check that Meshy's plan or terms allow it** if Meshy is switched on. |
| 8 | First frame offline | PASS | The title renders with every external host blocked, with zero errors. Contributions report "unavailable" offline. |
| 9 | Tell players about IP | **PASS after re-upload** (was partial) | Postcard Planet calls `GET /api/pp/places` **automatically at load**, before any notice is shown. It now has the disclosure in three places: the shared `PV_TEXT` (leaderboard panel, settings nickname), the "Add a place" form ("…sent to the CozyPlay server (which also receives your IP address)…"), and a new "Online" item in How to play ("community postcards and leaderboards load from the CozyPlay server, which receives your IP address. Everything else works offline. Privacy Policy"). Because the call happens before the player opens any of these, **also put one sentence in the OpenGame listing description** (fix P1). |
| 10 | Evidence on request | PARTIAL | As Lanternfall. |
| n/a | User-generated photos | NOTE | The upload form requires a rights checkbox, review before publishing, and a disclosure. It is hidden on CrazyGames. It is not covered by a specific OpenGame rule I could see, but moderated UGC is a reviewer-visible feature. |

### Ads on linked pages: does the Privacy/Terms link break "send players to a page that takes money"?

Exact rule text (section 06, "Free to play"): *"A game may not take money, tips, donations or card details, or send players to a page that does."* "No ads or tracking" says *"Games on OpenGame may not show ads"*.

- `cozyplay-games.pages.dev/privacy-policy/` and `/terms/` load the AdSense script on every page. Evidence: `build.py` `head()` and `public/privacy-policy/index.html`, which contain `adsbygoogle`. The privacy policy itself says "We use Google AdSense to show ads". The share URLs (`/lanternfall/`, `/postcard-planet/`) lead to the ad-supported web version of the same game.
- **Verdict: not a violation of the payment rule.** Ads are not payments. The pages do not take money, tips, donations or card details from the player, and the "no ads" rule is about what the *game on OpenGame* shows, which is none. Both links open only when the player clicks, in a new tab.
- **But it is the most likely thing a strict reviewer could object to,** because the jam build leads players to ad-supported pages. The share link also promotes an ad-monetised copy of the entry.
- **Safest option (recommended, not applied because it changes the build or site):** serve ad-free Privacy and Terms for the jam. Either (a) add `privacy.html` and `terms.html` to the jam package and link them relatively, or (b) build `/privacy-policy/` and `/terms/` without the AdSense script (in `build.py`, skip the script for `page_html` of those two slugs). Also point the jam build's share URL at the OpenGame entry page (fix P2).

## Two-build policy check

### `jam` target (all 7 games)

| Check | Result |
|---|---|
| Ad SDK / AdSense / `crazygames-sdk` | none in any of the 7 (grep and build assertion) |
| "Watch ad" text | 0 in all 7. Reward buttons are labelled "🎁 Bonus: …" and grant directly. |
| Bonus buttons present | lanternfall (revive once, reroll perks), postcard-planet (free first-class stamp, reveal one more clue), cat-cafe (double offline earnings, instant upgrade), shout-hop (2× coins, continue from checkpoint), wash-3d (2× coins), snow-globe (open an extra gift), camo-critter (none) |
| Interstitials | no-op |
| Offline first frame | all 7 render with no external request, except Postcard Planet's handled `places` call |

### `crazygames` target (all 7 games)

| Check | Result |
|---|---|
| External links other than Privacy/Terms | PASS. The only `cozyplay-games.pages.dev` references left are `/privacy-policy/`, `/terms/` and the `/api` base. `build_portal.py` asserts this. |
| Share URLs | PASS. Every share literal is rewritten to `''`. Every `share()` returns immediately when `window.CZ_PORTAL` is set. Every Share button carries `data-share` and is hidden by `.cz-portal [data-share]{display:none}`. Checked for all 7: lanternfall `#mShare`, postcard-planet `#rShare`, cat-cafe `data-m="share"`, shout-hop `data-a="share"`, camo-critter `#winShare`, wash-3d `#dShare`, snow-globe `#sh`. |
| Photo uploads (UGC) | hidden (`data-ugc`, and `openContribute()` returns when CZ_PORTAL) |
| SDK | `sdk.crazygames.com/crazygames-sdk-v3.js` loaded. `loadingStart`/`loadingStop` and `gameplayStart`/`gameplayStop` are wired. Missing SDK is tolerated offline. |
| **Risk: rewarded ads labelled "Bonus"** | **OPEN.** In the CrazyGames build the "🎁 Bonus: …" buttons call `requestAd('rewarded')`. In Basic Launch ads are off, so the reward is granted directly. Once CrazyGames enables ads (Full Launch), a "Bonus" button would play a rewarded video **without saying it is an ad**. CrazyGames expects rewarded buttons to be clearly marked as ads. Fix before Full Launch: keep "▶ Watch ad:" in the crazygames target, or switch the label at runtime from `Ads.rewardReady()`. Not changed in this audit. |

## Notes on the other 5 games (not jam entries)

| Game | Notes |
|---|---|
| cat-cafe | Bonus buttons as above. Privacy note via its own nickname prompt plus `LB.privacyNote` (the new IP wording applies automatically). Contacts the server only for leaderboards. `RESEARCH-competitive.md` calls it an "existing" game on 7 Dec. **Do not enter it** in this jam. The cap is 2 entries anyway. |
| shout-hop | Uses the **microphone** (`getUserMedia`). The title screen says "Your voice is only measured for loudness on this device — never recorded or uploaded", and the code agrees (no audio leaves the page). A tap mode exists. Same "existing game" note. |
| camo-critter | No bonus/reward buttons. The nickname is set only in the shared leaderboard panel, which shows `PV_TEXT`. The share URL is stripped in crazygames. Same note. |
| wash-3d | Bonus: 2× coins. Same note. |
| snow-globe | Bonus: open an extra gift. Same note. |

All 5 pass the jam-target technical checks (no ads or SDK, offline first frame, 0 console errors) and the crazygames link and share checks, apart from the rewarded-label risk above.

## Fixes applied in this audit (low risk)

1. `src/games/_shared/leaderboard.js` `PV_TEXT`: added "The CozyPlay server receives your IP address when the leaderboard loads." The note fits at 390x844 and 844x390 in the shared panel, the Lanternfall run-end prompt and the PP settings (screenshots checked). The note is shared, so it applies to all 7 games and to any new game that uses `LB.privacyNote()`.
2. `src/games/postcard-planet/game.js`: added "(which also receives your IP address)" to the "Add a place" disclosure, and a new "Online" item in How to play.
3. Added `src/games/<slug>/LICENSES.md` for all 7 games, with the AI disclosure. `.md` files are excluded from the site and portal packages by `SKIP_SUFFIX`.
4. Added `docs/compliance/CREATION_EVIDENCE.md` and this report.
5. Rebuilt the site and both portal targets. `test_portal.py` exits 0. Copied the 14 zips of the 7 games to `src/static/dist/` and re-ran `build.py`, so `public/dist/` matches.

## Prioritised fix list (not applied unless noted)

| Priority | Fix | Effort / risk |
|---|---|---|
| **P0** | **Re-upload `jam-lanternfall.zip` and `jam-postcard-planet.zip` to OpenGame** so the IP disclosure is live. Deadline: 18 Dec 2026, 11:59 pm PT. | manual, trivial |
| **P0** | Strengthen the creation evidence: export AI-session transcripts and timestamps, record the Cloudflare Pages first-deploy date, check the Wayback Machine for anything before 18 Nov, and keep committing in small steps (see `CREATION_EVIDENCE.md` section 6). | manual |
| P1 | Add one line to both OpenGame listing descriptions: "Leaderboards (and Postcard Planet's community postcards) load from the CozyPlay server, which receives your IP address. Privacy: <link>." This matters most for Postcard Planet, which calls the server at startup, before any in-game notice. | listing text only |
| P1 | Ad-free Privacy/Terms for the jam: bundle `privacy.html` and `terms.html` in the jam package, or drop the AdSense script from those two site pages. | small build change in `build_portal.py` or `build.py` |
| P2 | Jam share URL: point Lanternfall and PP share links at their OpenGame entry pages, not the ad-supported CozyPlay pages (a per-slug replacement in `build_portal.py` for `target == "jam"`). Note that the jam target is also described as the itch.io build. | small build change |
| P2 | CrazyGames rewarded label: restore "▶ Watch ad:" in the crazygames target before Full Launch, or decide the label at runtime. | small build change, needs UI recheck |
| P3 | Privacy policy: mention the random device ID stored in localStorage and sent with leaderboard requests (and PP's player id). | site text |
| P3 | `postcard-planet/api.js` `safeUrl()`: restrict absolute URLs to the CozyPlay origin, so a server bug cannot make clients fetch from third-party hosts (which would also receive player IPs). | small code change, needs PP QA |
| P3 | Optional: ship `LICENSES.md` (or a short credits/licence screen) inside the jam packages. `vendor/three/LICENSE` is already included. | small build change |

## Open risks (honest summary)

- **Eligibility ("made during the Jam") cannot be proven from the materials available.** Everything found is dated 7 or 8 Dec 2026, but the history starts with a 14k-line bulk commit. If OpenGame asks, the developer needs pre-commit evidence such as AI session logs.
- The live entries lack today's IP wording until they are re-uploaded.
- The Privacy and Terms links and share links lead to pages that show AdSense. This is not a payment page, but a strict reviewer may see it as against the spirit of the no-ads rule.
- The same games are also distributed as ad-supported versions (cozyplay-games.pages.dev, the CrazyGames packages). The rules I read restrict ads in the OpenGame build, not elsewhere, but I did not find an explicit statement either way. Confirm with the organisers if in doubt.
- The OpenGame rules page was read through a summarising fetch. Quotes above are the exact sentences returned, but I did not see the full page in one piece.

## Addendum — 2026-12-09 (after independent acceptance review)
Superseded items in this report:
- Jam builds now bundle an ad-free `legal.html`; every Privacy/Terms link in jam builds points to it (no AdSense pages).
- CrazyGames builds label rewarded buttons "Watch ad" again (honest at Full Launch); jam builds say "Bonus" and never show ads.
- Jam Share buttons: OpenGame entries share their OpenGame page (Lanternfall https://opengame.io/g/tmchk58a3b, Postcard Planet https://opengame.io/g/is8zcksrqv); other jam builds hide Share entirely. No jam build links to the ad-supported website.
- listings.json: Postcard Planet corrected from 16 to 43 landmarks; IP-address sentence added.
- Current jam package SHA-256:
```
216d7c2a6bf6475908b1aac9b0064220fa729ddc953e19c4020bc5229811ffa6  jam-lanternfall.zip
453063a683ed80a91d4b458fdab48db838d35ec8d3ec1dfcc6b4c23c324492b0  jam-postcard-planet.zip
2fc13cd1081a3bf9c8f3c36b98eb78a94c35c40733a2b02e735b3ac2f38b1965  jam-hushlight.zip
```
Note: the OpenGame entries live since 2026-12-08 15:27 UTC were uploaded before the share-link change; a re-upload is needed for that one change.
