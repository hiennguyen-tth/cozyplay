# CrazyGames readiness audit (11 games)

Date: 2026-12-10. Auditor role: CrazyGames submission specialist + QA. **Audit only**: no game code was edited.
Packages were built with `python3 tools/portal/build_portal.py crazygames` from the working tree of branch `v2.1`
at about 15:00 (+07). Builds went to `dist/crazygames/<slug>/`. Nothing was committed. The `dist/crazygames-*.zip` files were overwritten by this build.

> **Caveat 1, moving target.** Another team is editing games on `v2.1` right now. At build time `camo-critter` had
> uncommitted changes. By the end of the audit `cat-cafe` and `postcard-planet` did too. The results describe that snapshot,
> not necessarily the Lanternfall build submitted on 8 Dec.
>
> **Caveat 2, frame rate.** The sandbox has no GPU. It renders WebGL in software (SwiftShader) on 2 CPUs that were shared with another team's
> e2e run (load average 5 to 7). Measured frame rate was **2 to 7 fps** in every game. So I could not judge feel, pacing or
> time-to-first-reward in seconds. Those observations are marked *(low-fps)*. Layout, flow, click counts, SDK calls,
> ad wiring, sizes and console errors do not depend on frame rate. Audio was checked only by instrumenting WebAudio, not by ear.

## 1. What CrazyGames requires (read 2026-12-09/10)

**Hard requirements, Basic Launch** (what initial QA checks) — [intro][intro], [technical][tech], [gameplay][gp]:
- Initial download ≤ 50 MB (≤ 20 MB for the mobile homepage). Total ≤ 250 MB, ≤ 1500 files. Relative paths only.
- Basic implementation: a `gameplayStart` event when the player reaches a playable state. Ads are disabled even if integrated.
- Readable at `devicePixelRatio` 1 at the iframe sizes **907×510, 1216×684, 1077×606, 821×462**, fullscreen 1366×768–1920×1080, mobile 800×450.
- Same physics across refresh rates. English required. Controls intuitive per device. "Load quickly and run without errors or crashes". Original names and assets.
- "Custom in-game fullscreen buttons are prohibited". No cross-promotion (Privacy Policy and Terms links are allowed). PEGI 12, audience 13+.
- `user-select:none` on body. iOS: resume the AudioContext on a user gesture.
- Collecting personal data beyond SDK events needs a privacy/terms notice.

**Full Launch** (later, only if Basic Launch metrics are good): players land in gameplay **immediately, or max 1 click**.
Gameplay start/stop events. Respect SDK `muteAudio`. Ads only through the SDK. CrazyGames username/avatar instead of your own accounts. Loading start/stop optional — [gp], [game].

**Ad rules** ([ads]):
- Basic Launch has no ads, but "There should not be rewarded ad buttons without effect."
- Midgame: at logical breaks, "Do not show a midgame ad on a navigational button", and block the UI until `adFinished` or `adError`.
- Rewarded: "should not appear on an active gameplay screen". Don't offer one every time a life is lost.
- "Between two levels, offer either a midgame ad with restart, or a rewarded ad to keep playing, not both." On `adError`, "do NOT reward the player".
- Mute only when the ad actually starts.

**Quality guidelines** (officially optional, but they are what reviewers judge "quality" against) — [quality]:
- Onboarding: new users land straight in it, built into gameplay, skippable, visual over text, keyboard/mouse overlays.
- Clear reachable goals. Respond quickly to input. Consistent high-res art, no style switching. Comfortable audio with consistent levels.
- Avoid repetitive tasks. Adapt key bindings to AZERTY (WASD becomes ZQSD). Avoid Escape (it exits fullscreen).

**Review process** ([faq]):
- Step A is a manual QA check that the game "runs smoothly, meets quality standards, and is fun". Step B is Basic Launch to a small segment, measuring retention, playtime and conversion. Step C is Full Launch.
- Rejection reasons listed: bugs, no English, clones or asset flips, inappropriate content, failing the requirements, kid-targeted content.
- The traits of successful games: **fast load, clear goal, polished mechanics, fast and intuitive onboarding.**
- Resubmission: "Games can be resubmitted if they show clear improvements". Small tweaks "most likely" get the same result.
- The FAQ I fetched does not say that only one game can be awaiting review at a time. That rule comes from the brief and the portal.

**What is on crazygames.com/new now** ([new], fetched 2026-12-09):
- The ~70 titles I could read lean towards simulators and tycoons, driving, idle/clicker/merge, obbies, shooters and .io games.
- There are cozy and casual entries: Cozy Thread, Bloom Market Tycoon, Let's Wash, ASMR Christmas Makeover, Merge Lagoon, Sunrise Hotel, Moss Mountain.
- The page text gives no art descriptions, so I cannot describe their visuals from it.
- One detail page I could open, [Cozy Thread][cozy], is a 2D HTML5 cross-stitch puzzle rated 9.3/10 from 75 votes, released Dec 2026. It is on desktop and mobile in both orientations, with a single obvious verb (tap a spool, tap squares).
- Takeaways: a "satisfying wash" game (Let's Wash) is live in the same niche as our Wash 3D. Simple one-verb casual games pass QA today.

## 2. Measured facts common to all 11 packages

| Check | Result |
|---|---|
| Size | 2.2–2.8 MB raw, 444–588 KB zip, 12–66 files. Far under 50 MB / 20 MB mobile / 1500 files. |
| Time to playable menu | about 0.3–2.2 s on localhost, no throttling. Postcard Planet is slowest because it waits for its places API. |
| Console errors | none, except Postcard Planet: `Failed to load resource` for `https://cozyplay-games.pages.dev/api/pp/places` (blocked in the sandbox). The API sends `access-control-allow-origin: *` (`functions/api/_middleware.js`), so it should work on CrazyGames. |
| Clicks to gameplay | 1 everywhere, except Snow Globe (Play, then a "Name your village" text modal, then "Let it snow!"), Shout Hop's default voice path (permission plus a calibration flow; tap mode is 1 click) and Postcard Planet (lands on a globe; a first real trip takes about 3 clicks). **No game lands directly in gameplay.** All open on a title menu. |
| Mobile 390×844 | All 11 start and respond to touch. No horizontal overflow. Postcard Planet's chip strip scrolls sideways by design. Text below 10 px: Shout Hop "walk/jump" meter labels 9 px, Snail Knight "2× speed/Camp/Atlas" 9.5 px. |
| 821×462 (smallest iframe) | Menus and HUDs fit in all 11. Shout Hop's tagline overlaps the chick. Result modals overflow vertically: **Camo Critter's "Next ▶" sits at y=544 in a 540-px viewport** (off-screen, the modal needs scrolling). One Yank's end modal pushes "Menu" below the fold at 960×540. |
| Fullscreen buttons | none found (no `requestFullscreen`). |
| `user-select:none` | injected by the build. |
| SDK `loadingStart`/`loadingStop` | both fire **in the same millisecond**, after loading is over. The adapter (`tools/portal/ads-crazygames.js`) only calls `loadingStart()` after `await sdk.init()`, so the event measures nothing. |
| SDK `gameplayStart` | always fires: the adapter sends one on the first pointerdown/keydown, which can be a menu click. It is usually **sent twice** (adapter plus game). Cat Café and Postcard Planet never call start/stop themselves. Snow Globe calls start only. Camo Critter and Shout Hop send `gameplayStop` at boot before any start. **Shout Hop never re-sends `gameplayStart` after a checkpoint respawn** (`respawn()` in `shout-hop/game.js`; observed: 3× `gameplayStop` with no start in between). |
| `muteAudio`, `happytime`, SDK locale | not implemented in any game (all are Full Launch items). |
| Rewarded ads | The adapter does `return ok \|\| true`, so every "▶ Watch ad: …" button grants the reward when no ad plays. That is the case in all of Basic Launch, and with adblockers. The button "has an effect", but its label promises an ad that never comes. At Full Launch this breaks "on adError do NOT reward". |
| Midgame on navigation | `Ads.interstitial` fires on Home/Menu buttons: Lanternfall `#mHome`, Inkfog `#mHome`, One Yank `oMenu`, Wash `dMenu`, Camo `winLv`/`loseLv` (→ level list). The rules say not to do this. It does not matter until Full Launch. |
| Escape key | Used in all 11 (pause, close or back). Every game also has an on-screen pause or close, and most also map P. Postcard Planet's HUD tells players "Esc globe", but in CrazyGames fullscreen Esc exits fullscreen instead. |
| AZERTY | Lanternfall, Postcard, Shout Hop and Inkfog read `e.code`, so ZQSD works by position. One Yank reads `e.key` `w/a/s/d`, so Z and Q do nothing on AZERTY (arrows still work). Lanternfall's skill key is `KeyQ`, which AZERTY users see as "A", but the UI says "Q". |
| Art/audio pipeline | All games are procedural three.js geometry with synthesized WebAudio. No image, model or audio files except `thumb.webp`. Lanternfall's music defaults to **off** (`mus: 0`). |
| External data | Every game posts nicknames and scores to the CozyPlay leaderboard. The nickname input shows a privacy note and Privacy/Terms links (allowed). Off-site share links are stripped by the build. |

## 3. Per-game evaluation and score ("likely to pass CrazyGames initial QA", 1–10)

Screenshots are in `/tmp/cgqa/shots/` (sandbox, temporary).

| # | Game | Score | First 60 s and key observations |
|---|---|---|---|
| 1 | **Camo Critter** | **7** | One click (Play, Level 1) leads to a cute dollhouse room. In-game step prompts: "Tap a spot to hide there!" → "Tap the dropper to copy a colour" → "Great camo! Tap Ready". My first try reached 84% camo and the "Sneaky!" win screen. Most polished and consistent look, original hook, visual onboarding. **Against:** result modal hides "Next ▶" below the fold at small iframe sizes. 6-tool bar plus a 30 s timer is a lot for a first level. Escape is the only key for pause (there is a button). `gameplayStop` at boot. Midgame on "Levels". The game had uncommitted edits during the audit. |
| 2 | **One Yank Dinner** | **6.5** | One click, then a table with a "Swipe fast to yank the cloth!" hint. One swipe gives "CLEAN! +82" with confetti and a streak multiplier. The goal is instantly clear and the session loop is short. Holiday theme fits December. **Against:** the pulled cloth hangs as a stiff flat plane in front of the table (no cloth motion). Broken dishes leave no visible debris in my screenshots *(low-fps)*. Content is shallow. The end screen offers a rewarded revive *and* a midgame ad on "Play again" (the "not both" rule, Full Launch). `e.key` WASD fails on AZERTY. "Menu" sits below the fold at 540 px height. |
| 3 | Wash 3D | 6 | One click to a muddy duck with a "Hold & drag to spray!" hand hint. Spraying reveals clean yellow. Proven niche (Let's Wash is live on CrazyGames). **Against:** about 40 s of dragging cleaned only 6% *(low-fps, may be fine at 60 fps)*. The hose/nozzle model at the bottom of the screen and a stray pink object behind the menu buttons look unfinished. Same-niche competition. |
| 4 | Shout Hop | 6 | Bright, polished platformer. Tap mode is 1 click, with WALK/JUMP buttons and a "Hold to walk" hint. **Against:** the primary green button is "Play with voice", which needs microphone permission in CrazyGames' iframe (unverified there; it falls back to tap mode on denial). Calibration adds steps. Tagline overlaps the hero at 821×462. 9-px meter labels. Missing `gameplayStart` after respawn. |
| 5 | Purrfect Cat Café | 6 | Attractive isometric café, 1 click to play. **Against:** slow start. The first guest walks in, then "Tap the order to brew it!" appears. After about 40 s I had 0–2 coins *(low-fps)*. The cat reads as an orange blob at default zoom. No game-side `gameplayStart`/`Stop`. Under edit by the other team. |
| 6 | Gift-Wrap the Moon | 5.5 | One click, then "Swipe across the Moon to wrap it!". Each swipe leaves a red ribbon. Clear and responsive. **Against:** thin early feedback (0.0001% wrapped). The Workshop panel takes about 25% of the screen and is mostly empty or locked at first. Visually sparse. |
| 7 | Snow Globe Village | 5 | Beautiful title globe. **Against:** first run puts a text-input "Name your village" modal *before* gameplay (extra click plus keyboard). Then a stack of modal popups ("Red Cottage… Lovely! / Store it"). Idle builder with low early agency. Only `gameplayStart` is wired. |
| 8 | Postcard Planet | 5 | Impressive stylized globe and Eiffel Tower island. **Against:** "Start travelling" lands on a globe with about 25 UI elements and a hint bar. A trip needs pin → card → "Fly there" (about 3 clicks). Depends on an external API (console error offline). The "Esc globe" hint conflicts with fullscreen. Real-world landmarks mean more content scrutiny. Under edit by the other team. |
| 9 | Snail Knight | 5 | Charming snail rider, 1 click. **Against:** idle by design. The first ~20 s are watching ("Onward! …slowly.") before the first Charge/Shell-up/Bribe choice. Low agency in the first minute is risky for QA's "is it fun". 9.5-px labels on mobile. |
| 10 | Inkfog Isles | 5 | Atmospheric fog-of-war sailing with a self-inking map, 1 click. **Against:** the screen is mostly grey fog, so it looks washed out in screenshots. Goal is a text checklist ("Dock with 10+ lamp oil / Chart 60% of the coastline / Sketch 4 wonders"). Slow reveal. |
| 11 | **Lanternfall Daily** | **3** (rejected 8 Dec) | See §4. |

## 4. Lanternfall: likely rejection causes (inferred; CrazyGames gave only the generic sentence)

1. **The first screen is a dashboard, not a game.** 15 controls: "Today's Descent · #1210", "16h 1m left", 3 class cards, 5 lantern swatches,
   "Learn the ropes · practice", "Ranked Daily · your 1 try today", "Practice Daily", "Adventure", and 3 icons. A new portal player has to understand
   daily seeds, ranked vs practice, and classes before playing. That is the opposite of "land in gameplay" and "clear goal".
2. **No real tutorial.** "Learn the ropes" is just a practice run on today's random dungeon with one text hint
   ("Click a tile, or use WASD…"). It disappears after 4 moves (`tut()` in `game.js`). There is no scripted first room or guaranteed early fight, loot or perk.
3. **Slow, empty first minute.** Turn-based grid movement through dark corridors. In my runs (random clicking, *low-fps*) the first
   monster and the first loot (+15 gold, a potion) came about 50 s in. QA's "respond quickly / avoid repetitive tasks" works against this.
4. **Dark, low-contrast presentation.** Brown-on-black tiles, tall wall blocks blocking the view in some camera angles (see the
   `lanternfall-d-3play.png` shot), small lit radius. It looks dimmer and less "premium" than the menu art suggests.
5. **"Daily" framing.** The title and listing push "one ranked try per day". To a reviewer playing once, that reads as a limited or niche experience.
6. **Audio:** music defaults to off, so the first impression is near-silent apart from synthesized SFX.
7. Minor: Escape used for pause; skill key labelled "Q" on AZERTY; rewarded "Watch ad" buttons that grant the reward without an ad.

**What would make Lanternfall resubmittable** (the FAQ wants "clear improvements", not tweaks):
- First visit drops straight into a **handcrafted tutorial floor**: monster within 3–4 tiles, a chest, a level-up perk pick and the stairs within about 60 s. Visual arrows instead of text. A "Skip" option.
- **Title screen with one big Play.** Class and lantern picks move to a later unlock or a secondary panel. Adventure is the default. Daily/Ranked becomes a secondary card.
- **Brighter lighting and readability.** Larger lantern radius, warmer floor contrast, auto-hide of all occluding walls, clearer enemy silhouettes.
- **Faster pacing.** Hold-to-move or auto-walk by default, shorter step animations, an encounter in each room.
- Music on by default with balanced levels. One pass of "juice" on the first kills and loot.
- Consider dropping "Daily" from the name. The guidelines allow a rename after a significant update.
- Fix the shared SDK/ad items in §5 (P0-2/P0-3).
- Expect roughly 2–4 days of work before the change is visible enough to count as "clear improvement".

## 5. Recommendation

**Submit next: Camo Critter.** It is already a draft on the portal and has the highest polish, the most original hook, in-gameplay visual onboarding and the most content (32 levels plus daily and weekly).
**Runner-up: One Yank Dinner.** It is the simplest and clearest, and the most December-timely, but shallower and its cloth looks stiff.
Do not submit until the other team's Camo edits on `v2.1` are committed, and the fixes below are rebuilt and re-tested at 907×510 and 390×844 on a real GPU.

Fixes before submitting Camo Critter (prioritized):

| Pri | Fix | Where | Effort |
|---|---|---|---|
| P0-1 | Win/lose modal: keep the primary action ("Next ▶" / "Retry") visible without scrolling at 821×462 and 907×510 (compact layout or sticky button row). Move "Set a nickname" below it. | `camo-critter` style/markup | 1–2 h |
| P0-2 | SDK hygiene in the CrazyGames adapter: call `loadingStart()` synchronously at module start (queue it until init resolves) so it brackets real loading. Don't send the boot `gameplayStop` before any start. Dedupe `gameplayStart`. | `tools/portal/ads-crazygames.js`, `camo-critter/game.js` | 1 h |
| P0-3 | Rewarded buttons: when no ad is available (all of Basic Launch, adblock), hide them or relabel them honestly ("Bonus") instead of "▶ Watch ad". On `adError`, return `false` (Full Launch rule). | `ads-crazygames.js` (+ label logic shared with the jam build's "Bonus:" rewrite) | 1–2 h |
| P0-4 | Freeze the build. Re-run a full playthrough of levels 1–5 at 60 fps (real GPU) on desktop and mobile. Check timer, seeker AI and stars (the middle star was not drawn when I took the screenshot, probably mid-animation; verify). | QA | 2 h |
| P1-1 | Land first-time players **directly in Level 1** (skip the title once). The title stays for returning players. Needed for Full Launch, and it helps conversion in Basic Launch metrics. | `camo-critter/game.js` | 2–3 h |
| P1-2 | Simplify level 1: show only Copy + Ready (reveal Paint/Flat/Ball/Tall/Turn over levels 2–3). Make the onboarding skippable. | `camo-critter` | 2–4 h |
| P1-3 | Remove midgame ads from navigational buttons (`winLv`/`loseLv` → Levels). Keep them on Next/Retry. | `camo-critter/game.js` | 15 min |
| P1-4 | Add `P` as an alternative to Escape for pause. | `camo-critter/game.js` | 10 min |
| P2-1 | Respect SDK `game.settings.muteAudio` plus the settings listener. Call `happytime()` on 3 stars or a new critter unlock. Use SDK `systemInfo.locale` (English fallback). | adapter + game | 1–2 h |
| P2-2 | Submission assets per the [covers] requirements (landscape/portrait/square covers plus a preview video). Description and controls text already exist in `dist/listings.json`. | marketing | 2–3 h |

If One Yank Dinner goes instead: P0-2/P0-3 as above. Add real cloth motion or at least a flutter-and-fall animation for the pulled cloth, plus visible shard debris. Never offer both a rewarded revive and a midgame ad on "Play again" on the same screen. Use `e.code` for WASD aiming. Make sure "Play again" and "Menu" fit at 907×510.

Cross-game items for later submissions:
- Shout Hop: missing `gameplayStart` on respawn; make tap mode the primary button on CrazyGames.
- Snow Globe: move the village-name prompt to after the first build.
- Postcard Planet: "Esc globe" hint; external API dependency.
- All games: remove midgame ads from Menu/Home buttons; `muteAudio` before any Full Launch.

## Sources
- [intro]: https://docs.crazygames.com/requirements/intro/
- [gp]: https://docs.crazygames.com/requirements/gameplay/
- [quality]: https://docs.crazygames.com/requirements/quality/
- [tech]: https://docs.crazygames.com/requirements/technical/
- [ads]: https://docs.crazygames.com/requirements/ads/
- [game]: https://docs.crazygames.com/sdk/game/
- [faq]: https://docs.crazygames.com/faq/
- [covers]: https://docs.crazygames.com/requirements/game-covers
- [new]: https://www.crazygames.com/new
- [cozy]: https://www.crazygames.com/game/cozy-thread

[intro]: https://docs.crazygames.com/requirements/intro/
[gp]: https://docs.crazygames.com/requirements/gameplay/
[quality]: https://docs.crazygames.com/requirements/quality/
[tech]: https://docs.crazygames.com/requirements/technical/
[ads]: https://docs.crazygames.com/requirements/ads/
[game]: https://docs.crazygames.com/sdk/game/
[faq]: https://docs.crazygames.com/faq/
[covers]: https://docs.crazygames.com/requirements/game-covers
[new]: https://www.crazygames.com/new
[cozy]: https://www.crazygames.com/game/cozy-thread

Method: Playwright Chromium with real mouse, keyboard and touch input at 1280×720, 390×844 (touch) and 821×462. The CrazyGames SDK was
replaced by a local mock that logs every call; ads return `adError`, which simulates Basic Launch. All other non-localhost requests were blocked.
Scripts: `/tmp/cgqa/*.py`.
