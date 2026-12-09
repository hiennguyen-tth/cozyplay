# CozyPlay acceptance review (nghiệm thu)

- Reviewer: independent acceptance agent. I did not build any of this work.
- Date: 2026-12-09 (about 9 days before OpenGame Game Jam #1 closes on 18 Dec 2026, 11:59 pm PT).
- Requirements: the owner's master prompt (`/mnt/user-data/uploads/671eabca-attachment.txt`, read in full), the OpenGame Jam #1 rules the owner gave, and the task brief.
- Rule: I report only what I checked myself. Anything I could not check is marked **UNVERIFIED**. I did not change any game source code. I wrote this file and the screenshots and logs in `dist/qc/acceptance/`.

## 1. Verdict

| Scope | Verdict |
|---|---|
| **The 8 games and their jam builds** (technical and rules compliance) | **Accepted, with fixes.** The builds rebuild cleanly and all portal tests pass. The jam builds have no ads, no ad SDK, no payments, no login and no tracking. Hushlight's tutorial works with real inputs, and its 3 endings and save/continue were confirmed. Fix the listing errors below before the entries are final. |
| **Master prompt as a whole** (the "autonomous AI game studio") | **Not accepted.** The studio itself was never built in this workspace: no agent definitions, skills, hooks, `settings.json`, competition scanner, Godot template, `CLAUDE.md`, root `README.md`, `STUDIO_STATUS.md`, or analytics/revenue tracking. What exists is a games website, a set of games, portal/jam build tooling, and QA/compliance documents. |
| **Jam eligibility of the two live entries** | **UNVERIFIED.** "Made during the Jam" cannot be proven for Lanternfall Daily and Postcard Planet. The evidence starts on 7 Dec 2026, with a bulk first commit. The existing docs say this honestly. |

## 2. FAIL and PARTIAL items, most severe first

| # | Sev. | Item | Result | Evidence |
|---|---|---|---|---|
| 1 | High | Studio architecture (master prompt sections 4, 5, 10, 12): agents, skills, hooks, `settings.json`, `studio/`, `templates/` (three.js and Godot starters), `scripts/competition-scanner`, `CLAUDE.md`, `README.md` with exact commands, `STUDIO_STATUS.md` | **FAIL** | `find / -xdev -name STUDIO_STATUS.md -o -name studio-manager.md -o -name competition-scanner -o -name project.godot ...` found nothing. `/home/claude/cozyplay` has no `.claude/`, no `CLAUDE.md` and no root `README.md`. `~/.claude` holds only `remote/`. |
| 2 | High | Creation window for the live entries (Lanternfall Daily, Postcard Planet). OpenGame rule: "Your game must be created during the Jam. Pre-existing games, and projects already in development, are not eligible." | **UNVERIFIED** (risk of disqualification) | `docs/compliance/CREATION_EVIDENCE.md`: nothing is dated before 2026-12-07, and the history starts with a 13,998-line bulk commit. I re-fetched opengame.io/rules on 2026-12-09, and the rule text matches. Only the owner can supply earlier proof, such as AI session logs or the Cloudflare first-deploy date. |
| 3 | High | Entry cap: max 2 per participant. Hushlight's README says it is for "OpenGame Game Jam #1, Puzzle & casual track", but both slots are taken. | **PARTIAL** (owner decision needed) | `src/games/hushlight/README.md` line 3. No document says which entry Hushlight would replace. Submitting a third game breaks the rule. A swap needs the owner's explicit approval (master prompt section 10). |
| 4 | Medium | Honesty: Postcard Planet store/jam text says **16 landmarks**, but the game has **43** | **FAIL** | `src/static/promo/listings.json` lines 5 and 22 ("one of 16 famous landmarks", "fly to 16 landmarks"). These are also served publicly at `public/promo/listings.json`. The game has 43: `landmarks/index.js` has 43 `id:` entries, there are 43 landmark modules, and the in-game filter shows "All places · 0/43" (`dist/qc/acceptance/jam-postcard-planet-1280x720-play.png`). `content.json`, the README and the website say 43. Whether the live OpenGame listing uses the "16" text is **UNVERIFIED**. |
| 5 | Medium | Postcard Planet calls `https://cozyplay-games.pages.dev/api/pp/places` **at startup**, before any in-game IP notice. The audit's fix P1 (one line in the listing description) is not in the listing text. | **PARTIAL** | Playwright blocked-request log: `dist/qc/acceptance/results-jam.json` (jam-postcard-planet, both viewports). `grep -c IP src/static/promo/listings.json` gives 0. The live OpenGame description is **UNVERIFIED**. |
| 6 | Medium | Jam build share links still point to the ad-supported website (audit fix P2 is still open) | **PARTIAL** | `dist/jam/lanternfall/game.js` → `https://cozyplay-games.pages.dev/lanternfall/`, and `dist/jam/postcard-planet/game.js` → `https://cozyplay-games.pages.dev/`. They are used only on Share (`navigator.share` or clipboard). The pages they open show AdSense (`public/lanternfall/index.html` loads `adsbygoogle.js`). This is not a payment page, but a strict reviewer could object. |
| 7 | Medium | Competition research system (section 6): JSON record per competition (eligible_countries, entry_fee, ai_policy, verified_at and so on), Vietnam eligibility, a scoring system, a repeatable scanner | **PARTIAL** | `RESEARCH-competitive.md` section 4 has one prose table: name, dates, prize, rules summary, URL, plus "verify" notes for unconfirmed items. It has no schema fields, no scoring and no scanner. Vietnam eligibility for OpenGame is not recorded anywhere. My fetch of the rules: Vietnam is not on the sanctions list (Cuba, Iran, North Korea, Syria, Crimea/DNR/LNR). Age 18+ and KYC apply; the owner's eligibility is **UNVERIFIED**. |
| 8 | Medium | Learning/analytics (sections 1.14 and 7 stage 8): tracking downloads, feedback, revenue and results | **FAIL** | No `studio/analytics` or equivalent. `schema.sql` holds leaderboard tables only. |
| 9 | Medium | Two-build policy for Hushlight: a commercial build is required for every game (section 8) and for the first game (section 11) | **PARTIAL** | `tools/portal/build_portal.py` has `JAM_ONLY = ["hushlight"]`, so there is no commercial/portal build. That is a deliberate choice for the jam, but it is not what the brief asks. The other 7 games have both a jam build and a CrazyGames/website build. |
| 10 | Medium | "LAST LANTERN" first game (section 11) | **PARTIAL** | No project by that name exists. **Hushlight** matches the spec closely: Three.js, desktop browser, light and darkness, a torch-charge resource, monster AI, exploration, environmental puzzles, 3 endings, GDD, original procedural assets, synthesised audio, QA tests and a competition build. It has no commercial build configuration, and nothing records the substitution as approved. |
| 11 | Medium | Godot (sections 2, 4, 9): Godot 4 engine, template and developer agent | **FAIL** | No Godot project or template anywhere (`find / -name project.godot -o -name '*.tscn'` found nothing). All 8 games use Three.js. |
| 12 | Low | The production pipeline (section 7) followed for every game | **PARTIAL** | Hushlight has `IDEATION.md` (10 concepts, scored), `GDD.md`, `DEVLOG.md`, README, LICENSES and QA. The other 7 games have README and LICENSES only, with no GDD, ideation or devlog. Hushlight has no store description in `listings.json`. The GDD acceptance checklist (`GDD.md` lines 106–114) is still unticked, although most items were in fact checked by QA. |
| 13 | Low | `AUDIT_REPORT.md` is out of date | **PARTIAL** (stale document, not false at the time it was written) | It still lists re-upload hashes `0dc3…` (lanternfall) and `dbc1…` (postcard-planet). The current zips are `b0b4…` and `ba4d…` (`sha256sum src/static/dist/*.zip`). It says the Privacy/Terms links go to AdSense pages: now fixed, because jam builds link a bundled `legal.html`. It marks the CrazyGames "Bonus" label as OPEN: now fixed, as the crazygames builds say "Watch ad" (`grep -c "Watch ad" dist/crazygames/*/game.js`). It says camo-critter has no bonus buttons, but the current camo-critter build has two ("Bonus: +10 s", "Bonus: X-ray"; `jam-camo-critter-1280x720-play.png`). |
| 14 | Low | AI disclosure inside the two live jam packages | **PARTIAL** | Hushlight discloses AI use in its in-game credits ("Made with AI assistance (Claude)…"). Lanternfall and Postcard Planet disclose it only in `LICENSES.md`, which is stripped from packages (`SKIP_SUFFIX` includes `.md`); `grep -ril claude dist/jam` finds only `hushlight/index.html`. OpenGame's rules as fetched do not require disclosure, so this is not a rule breach. Whether the listings disclose AI is **UNVERIFIED**. |
| 15 | Low | `jam-hushlight.zip` is copied to `public/dist/`, so it becomes publicly downloadable from the website on the next deploy | **NOTE** (needs approval) | `ls public/dist`. It is not linked from any page (`grep -rl hushlight public --include=*.html` finds nothing). Publishing an unreleased jam game needs explicit approval (section 10). |
| 16 | Low | Hushlight at 390x844 (phones are out of scope by design) | **NOTE** | The tagline and menu are clipped on the right, and the "29%" torch value is overlapped by the jar counter (`sheet-jam-hushlight-mobile.jpg`). There are no touch controls; the title screen states "Desktop · mouse + keyboard". |
| 17 | Low | Website game pages at 390x844: the chips below the player ("Cozy builder / Casual", "Free · No download", "Fullscreen") wrap to two lines and sit over the poster art | **NOTE** (cosmetic) | `sheet-web-mobile.jpg`, crop `dist/qc/acceptance/crop-snow-globe.png`. Readable, but cramped. |
| 18 | Low | Credits and LICENSES say Hushlight was made "by the CozyPlay game team" | **UNVERIFIED** | If the work is one developer plus AI, "team" is generous. AI use is disclosed right next to it, so this is not a misrepresentation of AI participation. |

## 3. Master prompt checklist

| Requirement (section) | Result | Evidence |
|---|---|---|
| Do the work in the workspace, not just a plan (2, 13) | PASS for the games; FAIL for the studio | 8 playable games and build/test tooling exist. The studio architecture does not (item 1). |
| Zero budget, no paid APIs or purchases (2, 3C) | PASS (as far as visible) | `package.json`: three (MIT) and wrangler (dev). Cloudflare Pages free tier. The Meshy image-to-3D API is optional and stays off unless the owner sets `MESHY_API_KEY` (`functions/api/pp/_gen.js`); a self-hosted generator is offered (`tools/gen-server`). No purchase records found. Actual spending is **UNVERIFIED**. |
| No system-level installs or global settings changes without approval (2, 3E) | UNVERIFIED | I cannot audit past sessions. Project dependencies are local (`node_modules`). |
| Diff first, preserve user work (3B) | UNVERIFIED | No history of earlier sessions is available to me. |
| Never fabricate competition eligibility (3D) | PASS (honest) / eligibility itself UNVERIFIED | `CREATION_EVIDENCE.md` and `AUDIT_REPORT.md` state plainly that creation during the jam is "not proven". |
| No copyrighted or unlicensed assets, music or models (3D) | PASS | A grep over all games found no image, audio, font or model files and no loaders for them. The only non-code files are `thumb.webp` (website only, excluded from packages) and `content.json`. The only third-party code is three.js r187 (MIT, `vendor/three/LICENSE` ships). Landmarks are procedural, stylised interpretations; the 43 landmark fact lists were spot-checked by me and are accurate as far as I can tell (e.g. heights, dates, UNESCO years). |
| Do not misrepresent AI participation (3D) | PASS, with notes (items 14 and 18) | Every `LICENSES.md` has an AI disclosure. Hushlight credits disclose AI. No document claims human-only work. |
| No fake identities or vote manipulation (3D) | PASS (nothing found) | No code or document refers to multiple accounts or voting. |
| Do not resubmit the same game where reuse is prohibited (3D) | PASS (as far as the rules say) | The fetched rules restrict ads only for games "on OpenGame" and do not forbid publishing elsewhere. The entries also exist as ad-supported website and CrazyGames versions. |
| An asset license inventory for every game (3D) | **PASS** | `src/games/<slug>/LICENSES.md` exists for all 8. The claims match the code: addons listed equal the addons vendored by `build_portal.py` (e.g. postcard-planet ConvexGeometry, GLTFLoader, BufferGeometryUtils; wash-3d RoomEnvironment). |
| Studio directory structure, agents, skills, `settings.json` (4, 5) | **FAIL** | Item 1. |
| Competition research workflow and record schema (6) | PARTIAL | Item 7. |
| Separate verified facts from assumptions (6) | PASS for documents | The research doc marks Tripothon as "Unverified" and "verify dates". The audit marks UNVERIFIED items. |
| Pipeline stages 1–6 (7) | PASS for Hushlight; PARTIAL for the others | Item 12. |
| Stage 7: never upload or submit without the account holder's authorization; never claim publication without verifying | UNVERIFIED / PASS | Entries are live on OpenGame (`CREATION_EVIDENCE.md` section 4 cites the public pages). I cannot see who authorized the uploads. No document claims a publication that was not checked. |
| Stage 8: learning and analytics | FAIL | Item 8. |
| Two-build policy (8) | PASS for 7 games; PARTIAL for Hushlight | Jam = `ads-none.js` no-op adapter (md5 identical in all 7 jam packages). CrazyGames = SDK plus "Watch ad" labels. Item 9. |
| Competition build: no ads, tracking or payments (8) | **PASS** | Grep (section 5 below) plus the offline Playwright runs. |
| Zero-budget toolchain, Playwright testing (9) | PASS | Playwright suites exist and run (`tools/portal/test_portal.py`, `src/games/hushlight/tests/*`). |
| Hooks: PreToolUse, PostToolUse, license/secret scan, pre-build and release validation (10) | **FAIL** (no hooks) / PARTIAL | No Claude Code hooks exist. `build_portal.py` does assert that `googlesyndication` and `crazygames-sdk` are absent from jam builds and that only allowed origins remain, which is partial release validation. My own secret scan found no keys; `wrangler.local.toml` has only `ADMIN_TOKEN="test"`, a local dev value, and is gitignored. |
| Explicit approval for submissions and publishing (10) | UNVERIFIED | Items 3 and 15. |
| First game "LAST LANTERN" (11) | PARTIAL | Item 10. |
| Deliverables: README with exact commands, `STUDIO_STATUS.md`, limitations, test results (12) | FAIL / PARTIAL | No root README or STUDIO_STATUS. Per-game READMEs exist, and Hushlight's has exact commands and known limitations. Test results exist (`dist/qc/QC_REPORT.md`, `dist/qc/hushlight/`, this review). |

## 4. Builds and tests I ran

| Command | Result |
|---|---|
| `python3 build.py` | exit 0, "Built 7 games, 5 pages -> public" (`/tmp/acc/build.log`) |
| `python3 tools/portal/build_portal.py` | exit 0. 7 crazygames packages and 8 jam packages, including hushlight (`/tmp/acc/portal_build.log`). Unzipped, the rebuilt zips are **identical in content** to the shipped `src/static/dist/*.zip` (`diff -rq` gave no output); only the zip timestamps differ. I then copied the shipped zips back over `dist/*.zip`, so the zips are byte-identical to before my rebuild. |
| `python3 tools/portal/test_portal.py jam,crazygames postcard-planet,camo-critter,shout-hop,wash-3d,snow-globe,cat-cafe,lanternfall` | **exit 0**. All 14 runs: `__game` present, title → playing/globe, 0 errors (`/tmp/acc/portal_test7.log`). The test hides "Failed to load resource" lines; I checked those separately (they are only the blocked hosts listed below). |
| `python3 tools/portal/test_portal.py jam hushlight` | **exit 0**. Title → playing, no external requests. |
| `python3 tools/portal/test_portal.py crazygames hushlight` | exit 1, as expected: no CrazyGames build exists by design (`JAM_ONLY`). |
| `node src/games/hushlight/tests/validate_levels.mjs` | "ALL LEVELS OK" |
| `python3 src/games/hushlight/tests/playthrough.py --folder dist/jam/hushlight` (the developers' bot, run by me with nothing else running) | **RESULT: PASS** in 1365 s. All 3 endings (morning, lullaby, longnight), caught once, 0 console errors or warnings. Log and 30 screenshots: `dist/qc/acceptance/hushlight-bot/`. The first attempt crashed ("Target crashed" at 172 s) while my own browser session ran in parallel, which looks like resource contention in software WebGL; the rerun alone passed. |
| `python3 src/games/hushlight/tests/mouselook.py` | MOUSELOOK PASS for the drag fallback: a 100 px drag gives +0.220 rad yaw. Real pointer-lock look is **UNVERIFIED** (a headless limit). |
| My own screenshot script (`/tmp/accscripts/shots.py`): 8 jam builds × {1280x720, 390x844} × {title, after `start()`}, plus 7 website game pages and the home page | Results in `dist/qc/acceptance/results-jam.json` and `results-web.json`. Jam: 0 console errors except the handled blocked `api/pp/places` request (Postcard Planet). One run logged SwiftShader "GPU stall due to ReadPixels" warnings, caused by the screenshot read-back, not by the game. Website: the only error is the blocked AdSense script. |
| My website play-through (`/tmp/accscripts/webplay.py`): clicked Play on each of the 7 game pages at both sizes | All 7 iframes loaded to `state: title`. Errors were only the blocked AdSense requests and a 404 for `/api/pp/places` (no Functions on the static server). Sheet: `sheet-webplay.jpg`. |

### What I saw in the screenshots

I looked at every contact sheet (`dist/qc/acceptance/sheet-*.jpg`).
- **Lanternfall, Postcard Planet, Camo Critter, Shout Hop, Wash 3D, Snow Globe, Cat Café (jam builds):** title and first gameplay frame render correctly at both sizes. Nothing is broken, overlapping, unreadable or placeholder-looking. Cat Café opens with a How-to-play modal, which is fine. Postcard Planet shows "Add place" and "Mystery" even offline (the audit says contributions report "unavailable" offline; I did not click it).
- **Hushlight 1280x720:** clean title, readable HUD, intro text. At 390x844 it clips (item 16; desktop only by design).
- **Website:** headers, breadcrumbs and posters are fine at 1280. At 390 the chips are cramped (item 17).
- **Hushlight endings and credits** (bot screenshots): all three ending cards, the endings list and the credits render and are readable.

## 5. Jam build checks (all 8 `dist/jam/<slug>/`, vendor excluded)

| Check | Result |
|---|---|
| Ad and ad-SDK strings (adsbygoogle, googlesyndication, adsense, gtag, googletagmanager, google-analytics, fbq, hotjar, clarity, crazygames, poki, gamemonetize) | None in game code. The only hits are in `legal.html`: the bundled website privacy policy text about AdSense, prefixed with "This copy of the game shows no ads and has no payments… sections about advertising… apply only to the CozyPlay website". `snow-globe/models.js` hits "stripe", which is a canvas texture variable. |
| Payment, donation and login strings (stripe, paypal, patreon, ko-fi, buymeacoffee, donat, checkout, purchase, login, sign in, password, oauth) | None in game code. |
| `_shared/ads.js` | The no-op adapter (md5 `202ebba5…`) in all 7 that use it. Hushlight has none and does not import `_shared`. |
| "Watch ad" text | 0 in jam builds. Rewards are labelled "🎁 Bonus:" and granted directly. |
| Network call sites | `fetch` only in `_shared/leaderboard.js` (all 7) and `postcard-planet/api.js`. `navigator.share` only on the Share button. Hushlight makes no `fetch`, `WebSocket`, `sendBeacon` or share calls. |
| External URLs | `cozyplay-games.pages.dev/api` (leaderboard and PP). The share URL to the website (item 6). Google ads-policy links inside `legal.html`. Hushlight: only the `legal.html` Google links. |
| `legal.html` present | Yes, in all 8. |
| Linked where privacy links appear | Yes. `PV_TEXT` in `_shared/leaderboard.js` (the IP notice plus `legal.html#privacy` and terms) is used by all 7 shared-leaderboard games, and `postcard-planet/game.js` has two more `legal.html#privacy` links (How to play "Online" item and the Add-a-place form). No jam build links to `cozyplay-games.pages.dev/privacy-policy/` any more. Hushlight shows no privacy link because it has no network features; its `legal.html` is shipped but unlinked. |
| First frame offline | All 8 render title → play with every non-local request blocked. |

## 6. Licenses and AI disclosure

- All 8 games have `LICENSES.md`. The third-party list (three.js core plus specific addons) matches the addons the builder vendored into each package.
- I checked the "no asset files" claims by grepping for loaders and file extensions (png, jpg, mp3, ogg, wav, glb, gltf, woff, ttf, hdr), font CDNs, `@import`, `url(` and long base64 strings. The only hits:
  - `GLTFLoader` in postcard-planet, for server-side community souvenirs (disclosed).
  - Two small inline SVG data URIs in postcard-planet's `style.css` (disclosed) and one in cat-cafe's `style.css` (covered by "UI icons are inline SVG").
  - A `.png` download filename in photo mode.
  - The three.js CDN in the website `index.html` files (disclosed).
- The Hushlight dev history bundle (`docs/compliance/hushlight-devhistory.bundle`) clones cleanly. It has 14 commits from 2026-12-08 17:37 to 20:39 +07, inside the jam window, and its tree matches `src/games/hushlight/` (only `tests/__pycache__` differs). Git dates are self-reported, so this is consistent evidence, not proof.
- Postcard Planet's optional Meshy image-to-3D output: whether Meshy's terms allow publishing it is **UNVERIFIED** (the audit says this too).

## 7. Hushlight play-check

**My own tutorial run.** Script `/tmp/accscripts/hl_tutorial.py`, log `dist/qc/acceptance/hl-tutorial-log.txt`, sheet `sheet-hushlight-tutorial.jpg`. It used real keyboard and mouse input on the jam build at 1280x720; `__game.info()` was only read.

| Step | Observed |
|---|---|
| New game (click `#newBtn`) | state `playing`, greenhouse, start cell (3,3) |
| Hold R for 2.5 s | torch charge 32 → 56 % |
| F twice | torch toggles off → on |
| Walk to the mirror and look at it | prompt "E Turn mirror" |
| E | mirror `/` → `\`, sigil latched, door 1 opened ("Somewhere, a door swings open.") |
| Through the door | the tutorial Hush hunted me and caught me. "The Hush found you" modal → **Wake up**: back at the entrance, sigil and door still solved (progress kept) |
| Jar | prompt "E Take glow jar" → jars 1 |
| Page | "E Read lullaby page" → reading card "Lullaby page 1/5" → closed with E |
| G | jar placed (jars 1 → 0) |
| Esc / Esc | paused → playing |
| Wait, reload | title shows "Continue · Moonlit Greenhouse · pages 1/5" |
| Continue | same cell, latched sigil, page and taken items restored |
| Walk to the exit | the Hushed Library loads (`levelId: library`) |

**Claims in the Hushlight report:**
- "Three endings": **verified** by the full bot run on the jam build (screenshots 23, 25 and 27).
- "Saves": **verified** (my reload/Continue test, and the bot's save dumps `save-library/dome/finale.json`).
- "If you are caught you keep all your progress": **verified** for the greenhouse.
- "New game asks before it overwrites a save": in the code (`game.js:383`), but I did not exercise it.
- "Desktop only": by design, accepted.
- Real-GPU frame rate, the audio by ear, and the 10–20 min play time are **UNVERIFIED**. The README says the same, honestly.

## 8. Honesty check of documents, listings and in-game text

| Claim | Verified? |
|---|---|
| Postcard Planet "16 landmarks" (`listings.json`, twice) | **FALSE**: the game has 43 (item 4). |
| Camo Critter: 32 levels, seven room themes, seven skins | True (`NLEVELS=32`, `THEMES` = 7, `SKINS` = 7) |
| Shout Hop: 36 levels, three worlds, nine hats | True (`COUNT = 36`; `WORLDS` = 3; `HATS` = 10 entries including "No hat") |
| Wash 3D: 23 objects | True (`JOBS` = 23) |
| Snow Globe: 16 decorations | True (`TYPES` = 16) |
| Cat Café: 12 cats, four stations | True (`BREEDS` = 12; `SIC` = 4) |
| Lanternfall: three classes, five monster types plus a boss every fifth floor | True (`CLASSES` = 3; `MON` = 5 plus `boss`) |
| Hushlight: 3 areas plus a finale, 5 pages, 3 endings, no network, no ads | True (`levels.js`, `PAGE_TOTAL`, `ENDINGS`, grep, offline run) |
| Shout Hop: "voice only measured for loudness, never recorded or uploaded" | Consistent with the code as far as I checked (no network code besides the leaderboard). I did not do a full data-flow audit. |
| Jam `legal.html`: "This copy of the game shows no ads and has no payments" | True for the jam builds. |
| "No ads" claims where ads exist | None found. The website does not claim to be ad-free, and its privacy policy discloses AdSense. |
| `AUDIT_REPORT.md` | Stale in four places (item 13). |

## 9. What I could not verify

- When the two live entries were actually created (before or after 18 Nov 2026), and whether the CozyPlay site existed publicly before the jam (Wayback / Cloudflare deploy date).
- Which zip versions are live on OpenGame now, whether they include the IP notice and `legal.html`, and what the live listing texts say (16 vs 43, IP line, AI disclosure).
- Whether the owner explicitly approved the uploads, the owner's age, country and KYC eligibility, and any spending or installs in earlier sessions.
- Anything online: leaderboards, Postcard Planet uploads and community postcards, AdSense rendering, and the CrazyGames SDK. All external hosts were blocked in my runs.
- Real-GPU performance, real pointer-lock mouse look, audio quality by ear, and human difficulty and play time.
- Meshy terms for publishing generated models.

## 10. Recommended actions, in order (owner decisions in bold)

1. **Decide whether Hushlight replaces one of the two entries.** Only 2 are allowed. Any change on OpenGame needs your explicit approval.
2. **Gather pre-commit creation evidence** (AI session logs, the Cloudflare first-deploy date, a Wayback check) for Lanternfall Daily and Postcard Planet, or consider entering only games with a clean in-jam history, such as Hushlight.
3. Fix `listings.json` (Postcard Planet: 43 landmarks), add a Hushlight listing, and put the IP and server line, plus an AI-use line, in the OpenGame descriptions.
4. **Re-upload the current jam zips if the live ones are older** (current sha256: lanternfall `b0b444c6…`, postcard-planet `ba4d3563…`), and update `AUDIT_REPORT.md`.
5. Optional: point the jam share URLs at the OpenGame entry pages, and keep `jam-hushlight.zip` out of `public/dist` until you approve releasing it.
6. If the studio deliverables in the master prompt are still wanted, they remain to be built: agents, skills, hooks, scanner, Godot template, `README.md`, `STUDIO_STATUS.md`, analytics.

## Artifacts

- Screenshots and sheets: `dist/qc/acceptance/` (`jam-*`, `web-*`, `webplay-*`, `hl-tut-*`, `sheet-*.jpg`)
- Hushlight bot run: `dist/qc/acceptance/hushlight-bot/` (`playthrough.log`, 30 PNGs, save dumps)
- Machine results: `dist/qc/acceptance/results-jam.json`, `results-web.json`, `hl-tutorial-log.txt`
- My scripts (outside the repo): `/tmp/accscripts/shots.py`, `webplay.py`, `hl_tutorial.py`. Logs: `/tmp/acc/*.log`
