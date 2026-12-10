# CozyPlay v2 shared kit: daily loop, next goal, metrics, cloud save

- Roadmap items: #1 (daily-loop kit), #2 (next goal on result screens), #9 (measurement + CrazyGames cloud save).
  See `docs/research/V2_ROADMAP.md`.
- Status 2026-12-10: integrated into all 7 games (camo-critter, shout-hop, snow-globe, cat-cafe, lanternfall,
  postcard-planet on 2026-12-10; per-game notes in `docs/v2/<slug>.md` §7, evidence `dist/qc/v2-daily/`).
  Lanternfall and Postcard Planet: v2 builds only, jam packages re-proved identical. Still **not committed, not deployed**.
- Status 2026-12-09: **built and tested locally, not committed, not deployed.** The only game that uses it is
  `wash-3d` (reference integration). Metrics and cloud save are **off** and need owner decisions (§4, §5).
- Files:

| File | What | Ships to |
|---|---|---|
| `src/games/_shared/daily.js` | UTC daily clock, labels, forgiving streak, milestones, share line, storage + migration | website, CrazyGames, jam/itch |
| `src/games/_shared/nextgoal.js` | "Next goal" result-panel component (CSS is injected by the module) | all builds |
| `src/games/_shared/metrics.js` | aggregate usage counter, client. `METRICS_ENABLED = false` | website only (portal builds get a no-op stub) |
| `functions/api/ev.js` | `/api/ev` counter endpoint (D1). Off unless env `METRICS=on` | website (Cloudflare Pages) |
| `src/games/_shared/cloudsave.js` | CrazyGames SDK Data-module mirror of `cozyplay.*` keys. Not wired into any build | CrazyGames (when approved) |
| `tools/portal/build_portal.py` | copies only the `_shared` modules a game imports (transitively, see §6); replaces `metrics.js` with a stub | — |
| `tests/shared/*` | unit tests (Node), component page + Playwright tests, wash-3d end-to-end test | never ships (`tests/` is outside `src/`) |
| `docs/v2/PRIVACY_POLICY_DRAFT.md` | proposed privacy-policy text for metrics / cloud save (live pages unchanged) | — |

`_shared/ads.js` and `_shared/leaderboard.js` are not changed.

---

## 1. `daily.js` — the daily loop

### 1.1 Rules (one set for every game)

| Topic | Rule | Why |
|---|---|---|
| Reset | **UTC midnight** for everything (daily seed, "done" state, streak day). The day is `floor(ms / 86 400 000)`; `seed` = `YYYYMMDD` = `LB.dailySeed()`. | One clock for all games and all players (fixes X3: Snow Globe mixed local and UTC). The leaderboard's daily boards already use UTC. |
| Shown to players as | a countdown ("13h 14m left" / "next in 13h 14m"); `resetLocalTime()` gives the local clock time of the reset if a game wants "resets at 01:00". | Players never need to know about UTC. |
| Daily label | not played: **"Not played yet · 13h 14m left"** (short) / **"Today's challenge — not played yet"** (long). Done: **"Done ✓ · next in 13h 14m"** / "Done ✓ — next challenge in 13h 14m". | Fixes X1 ("new in 13h" read as "not available"). |
| What counts for the streak | **Any completed play** that the game reports with `play()` (a job, level, run, round; a visit for idle games). Max one count per UTC day. | Fixes X2 (each game counted something different). |
| Freezes | +1 freeze each time the streak reaches a multiple of 7 (7, 14, 21 …), **max 2 held**. When the player comes back after missing days, freezes cover the gap automatically if there are enough of them; the streak then continues (+1 for today). If the gap is longer than the freezes held, the streak restarts at 1 **and the freezes are kept**. Covered days are listed in `state.used`. | Duolingo's measured gain from freezes; a broken streak "can feel like punishment" (roadmap §1). The task brief said "one freeze per 7 days"; the max of 2 comes from roadmap item #1. |
| Milestones | 3 / 7 / 14 / 30 streak days. Reached once, **stay unlocked forever** (a later break does not take them away and re-reaching does not fire again). Each game decides the cosmetic and calls `claim(m)` when it grants it. | Cosmetic only (ranked fairness in Lanternfall). |
| Best | `best` = longest streak ever. | for "personal best" UI |
| Clock moved back < 1 day | treated as "already played today": no double count, no break. | NTP corrections / device sync near midnight |
| Clock moved back > 1 day | re-anchor on today, **keep the streak** (counted once, `skew` counter +1). | never punish a player for a wrong clock |
| Clock moved forward (then back) | looks like missed days → freezes or a restart. Cannot be told apart from a real absence offline; documented limitation (test `clock jumped forward then back`). | — |
| Time zones / travel | no effect: all logic is UTC. Verified by running the same scenario under 6 `TZ` settings (test `results are identical in every time zone`). | — |
| Storage blocked (iframe / private mode) | works in memory for the session, never throws. | SPEC: storage may be unavailable |
| Network | none (enforced by a test that greps the source). | — |

### 1.2 API

```js
import { createDaily } from '../_shared/daily.js';
const DL = createDaily('wash-3d');      // options: { now: () => ms, storage, legacyKey } (for tests)

DL.label()          // { done, short, long }   — see table above
DL.streakLabel()    // 'Play today to start a streak' | 'Play today to keep your 🔥6 · ❄️1' | '🔥 7-day streak · ❄️1'
DL.view()           // { day, seed, n, best, freezes, playedToday, alive, atRisk, freezeWillCover, nextFreezeIn,
                    //   nextMilestone, toMilestone, dailyDone, dailyScore, msLeft, countdown }
DL.play()           // after ANY completed play -> event (below). Safe to call many times a day.
DL.dailyDone({ score, lowerIsBetter })   // today's daily finished; keeps the best score; also counts as a play
DL.isDailyDone(), DL.seed(), DL.dayKey(), DL.msLeft(), DL.countdown(), DL.resetLocalTime(locale)
DL.milestones()     // [{ day: 3, reached, claimed }, …]
DL.pendingMilestones()  // reached but not yet granted, e.g. [3, 7] -> grant cosmetics at boot, then DL.claim(m)
DL.claim(m)         // true once, then false
DL.on(fn) / DL.onMilestone(fn)   // listeners for counted plays / milestones; return an unsubscribe function
DL.share({ title, label = 'Daily', parts = [], url })  // "Satisfying Wash 3D · Daily #1209 · ⏱ 42.30s · 🔥7"
DL.reset()          // for the game's "Reset progress"
// pure helpers (exported): dayIndex, dayKey, seedOf, dayFromSeed, dayFromKey, msToReset, fmtCountdown,
// resetLocalTime, applyPlay, view, dailyLabel, streakLabel, shareLine, emojiBar, migrate, fromLegacy, LEGACY
```

Event returned by `play()` / `dailyDone()`:
`{ counted, n, started, extended, broke, brokeFrom, usedFreezes, earnedFreeze, milestones: [7], skew, firstDaily? }`.
Show at most one celebratory toast per result (wash-3d joins milestone + freeze text into one toast).

### 1.3 Storage and schema

- Key **`cozyplay.daily.<slug>`** (separate from the game's own `cozyplay.<slug>` save so neither can clobber the other,
  and so a future website "Today on CozyPlay" strip can read all games without parsing each game's save).
- Value (schema `v: 1`):
  `{ v, slug, n, best, last /*UTC day index|null*/, days /*total days counted*/, freezes, used: [day…≤30],
  ms: {3: day, 7: day…} /*reached*/, claimed: {3: 1…}, daily: {d, done, score, plays} | null, mig, skew }`.
- `migrate(raw)` validates every field (clamps numbers, drops unknown milestone keys, caps freezes at 2) and
  upgrades older shapes. Rules for future versions:
  1. Bump `SCHEMA`, add an `if (o.v === N)` step that converts N → N+1, keep the old step.
  2. Never remove fields that an older build reads; unknown fields are **kept** when an older build re-saves
     (test: "newer schema keeps unknown fields"), and `v` is never lowered.
  3. A corrupt kit save is ignored and the game's legacy fields are read again (test).

### 1.4 Migration from each game's existing streak/daily fields (read once, legacy save never modified)

Migration runs only when `cozyplay.daily.<slug>` does not exist yet. The legacy object is the game's own
`cozyplay.<slug>` save. Field inventory (from the current source):

| Game | Streak fields today | What they counted | Daily-done today | Clock |
|---|---|---|---|---|
| lanternfall | `streak: {n, last}` (`last` = UTC day index) | ranked runs | `daily: {seed, done, …}` | UTC |
| postcard-planet | `streak: {d: 'YYYY-MM-DD', n}` | visits (on boot) | `myst.seed === today` | UTC (`toISOString`) |
| camo-critter | `streak`, `sday` (UTC day index) | daily wins | `dbest[seed] >= 1000` | UTC |
| shout-hop | `sk`, `sd` (UTC day index) | any level win | `dd[seed] > 0` | UTC |
| wash-3d | `st: {d: 'YYYY-MM-DD', n}` | any finished job | `dBest[seed] > 0` | UTC |
| snow-globe | `streak: {d: 'Y-M-D', n}` (**local** date, unpadded); after the game's own v1→v2 save migration (`S.v = 2`) `d` is a UTC day number | visits (on boot) | not stored | **local** (v2: UTC) |
| cat-cafe | `streak`, `vday` (UTC `YYYYMMDD`) | visits (on boot) | `rushDay === seed` | UTC |

Rules: legacy streak still alive (last day = today or yesterday) → kept as `n`; dead → `n = 0`, `best` keeps it.
A legacy day in the future is clamped to today. Snow Globe's local date can be one day off: a last day two UTC days
ago is treated as yesterday (benefit of the doubt). Migrated players get what the new rules would have given them:
`freezes = min(2, floor(n / 7))` and milestones ≤ n marked reached (unclaimed, so the game can grant them).
The legacy fields are left in place; after integration a game stops updating them (wash-3d keeps the `st` default
field so an older build reading the save does not crash, but no longer writes it).

---

## 2. `nextgoal.js` — "Next goal" result panel

```js
import { nextGoal } from '../_shared/nextgoal.js';
const ng = nextGoal({
  goal: { label: 'Next upgrade', name: 'Wide Nozzle Lv 2', cur: coins, max: 120, unit: 'coins', icon: '🪙',
          from: coinsBefore /* optional: bar animates from here */, doneText: 'You can afford it!' },  // or null
  daily: DL,               // shows the daily chip + streak chip; omit for none
  compact: innerHeight < 760 || innerWidth < 500,
  title: 'Next goal',      // optional
});
sheet.appendChild(ng.el);  // or placeholder.replaceWith(ng.el)
ng.update({ goal: {…} });  // e.g. after a purchase or a 2× reward
ng.destroy();              // stops the 30 s countdown tick (also stops by itself once the element is removed)
```

- Content: heading, goal row (icon, name, "40 / 120"), progress bar, "80 coins to go" / done text, then two chips:
  📅 daily ("Today's challenge — Not played yet · 13h 14m left" or "Daily done ✓ — Next challenge in 13h 14m")
  and 🔥 streak ("7-day streak — 7 more days to the 14-day reward · ❄️ 1 freeze saved" / "Play today to keep it").
- Accessibility: `section[role=group]` labelled by its heading; the bar is `role=progressbar` with
  `aria-valuenow/max` and `aria-valuetext` ("40 of 120 coins"); no live region (the countdown ticks silently every
  30 s; only the chips re-render, the bar is never touched by the tick); `prefers-reduced-motion` disables the bar
  transition; `forced-colors` draws a border; text contrast ≥ 4.5:1 with the defaults (measured in the test).
  Accent colours are used only for the bar fill, never for text, so a light accent cannot break contrast.
- Theming: CSS variables on any ancestor: `--cz-ng-bg --cz-ng-fg --cz-ng-muted --cz-ng-accent --cz-ng-accent2
  --cz-ng-track --cz-ng-chip --cz-ng-done --cz-ng-num --cz-ng-radius --cz-ng-font`. All component selectors use
  `:where()` (zero specificity), so any game CSS overrides them (tested).
- Mobile: chips wrap (`flex: 1 1 150px`), long names wrap to two lines then ellipsis, no fixed widths.
- Size: ~7 KB unminified, shared (does not count against a game's 90 KB budget, which covers its own folder).

---

## 3. Integration steps per game

Common steps (wash-3d is the worked example; diff it against the baseline commit):
1. `import { createDaily } from '../_shared/daily.js'` and `nextGoal` if the game has a result screen;
   `const DL = createDaily(SLUG)` right after the game's own save is loaded.
2. Replace the game's streak update with `const ev = DL.play()` at the moment a play is **completed**
   (or at boot for visit-based idle games) and its daily completion with `DL.dailyDone({ score })`.
3. Title/menu: daily button sub-label = `DL.label().short` (+ `aria-label` with `.long`), streak chip =
   `DL.streakLabel()`. Refresh it in the game's existing 30 s title timer.
4. Result screen: `nextGoal({ goal, daily: DL })` with the game's own "next unlock" numbers.
5. Milestones: at boot and after `play()`, grant `DL.pendingMilestones()` cosmetics, then `DL.claim(m)`.
   Until a game has cosmetics, show the celebration toast only and leave milestones unclaimed (wash-3d does this,
   so no reward is promised that does not exist).
6. Daily share: `DL.share({ title, parts })` → pass to the game's existing `share()` (which adds the URL; portal
   builds already strip off-site share URLs).
7. "Reset progress": also call `DL.reset()`.
8. Optional: `createMetrics(SLUG)`, `.start()` at boot, `.ev('first_action' | 'result_seen' | 'daily_done')` (no-op
   while metrics are off).
9. Run `node --test tests/shared/*.test.mjs`, the game's playtests, both screen sizes, `build.py`, and
   `tools/portal/build_portal.py crazygames jam --games <slug>` + `tools/portal/test_portal.py jam,crazygames <slug>`.

| Game | `play()` at | `dailyDone()` at | Next-goal content (existing data) | Notes |
|---|---|---|---|---|
| wash-3d ✅ | `showDone()` (every finished job) | daily job finished | cheapest upgrade not owned (coins / cost); when all bought: jobs cleaned x/23 | done (reference) |
| camo-critter ✅ | any level win; daily win | daily win (started the same UTC day) | stars to the next critter not unlocked/gifted | streak meaning changes from "daily wins" to "any level" — say so in the changelog. Milestones gift the next locked critter |
| shout-hop ✅ | any won level | daily course won | coins to the cheapest hat not owned, then stars to the next rank | milestones gift the cheapest hat not owned |
| snow-globe ✅ | cheer collected, advent gift collected, any catch finished (not on boot) | daily Snowflake Catch finished | XP to the next village level (`NEED[]`) + its first unlock | X3 fixed: advent/streak/daily share the kit's `dayIndex`/`msToReset`. Milestones unclaimed |
| cat-cafe ✅ | first order served (not on boot) | Daily Rush finished | net worth to the next café rank (K5) | kit uses the game's `now()`. Milestones unclaimed |
| lanternfall ✅ (v2 builds) | any finished run (ranked, practice, adventure) | ranked run finished | total class level to the next lantern (XP bar stays in the XP card) | all in `<v2>` blocks; old streak update kept as `<jam>`; milestones gift the next locked lantern colour (cosmetic) |
| postcard-planet ✅ (v2 builds) | a flight lands; Mystery locked in (not on boot) | daily Mystery locked in | stamps to the next passport rank | all in `<v2>` blocks; `S.streak` kept as a mirror of the kit (jam-era UI + achievement read it). Milestones unclaimed |

Jam packages: `daily.js` and `nextgoal.js` have no network code and no ads, so they are allowed in jam builds
(the four non-OpenGame games' jam/itch packages include them now)
in principle, but nothing changes in the two jam entries before results (roadmap §2).

---

## 4. Measurement (roadmap #9): aggregate, cookie-less, off by default

### 4.1 What is counted
Five events, each a +1 on a daily counter; **no identifiers of any kind leave the device**:

| Event | Bucket | When (client) |
|---|---|---|
| `session_start` | `new` / `returning` | once per page load (`new` = first time this browser opened this game) |
| `first_action` | `-` | first real interaction (wash-3d: first spray hit) |
| `result_seen` | `-` | first result screen of the page session |
| `daily_done` | `-` | daily finished; once per UTC day per browser |
| `return` | `d1` / `d2_6` / `d7` / `d8_29` / `d30p` | first session of a UTC day for a returning browser; bucket = days since this browser first opened the game |

D1 estimate for day X = `return[d1]` counted on day X+1 ÷ `session_start[new]` on day X (both weighted).
This is a cohort-free approximation (it cannot follow individuals, by design); it over-counts browsers that clear
storage as "new" and misses players who switch devices.

### 4.2 Client (`_shared/metrics.js`)
- Off unless **all** of: `METRICS_ENABLED = true` (constant in the file), not a portal build (`window.CZ_PORTAL`),
  no Do-Not-Track / Global Privacy Control signal, page served over https, no `?nometrics` in the URL.
- Sampling: one random draw **per browser per UTC day** (default 25 %), stored locally; every event that day is sent
  or none is, so ratios stay consistent. Each request carries the weight `w = 4`.
- Transport: `fetch('../../api/ev', { method:'POST', body:'g=wash-3d&e=return&b=d1&w=4', credentials:'omit',
  keepalive:true, referrerPolicy:'no-referrer', headers:{'content-type':'text/plain'} })` — no cookies, no referrer.
  Max 5 small requests per session, normally 2–3.
- Local helper data: `cozyplay.metrics = { first:{slug:day}, seen:{slug:day}, dd:{slug:day}, s:{day, in} }`; never sent.

### 4.3 Server (`functions/api/ev.js`)
- Off unless the Pages env var `METRICS` is `on` (204, nothing written) — a server-side kill switch.
- Reads only the body (≤200 bytes). Validates game (existing `GAMES` list), event and bucket against a whitelist,
  weight 1–100; anything else is dropped silently. Always answers `204` with no body.
- Never reads headers, IP (`CF-Connecting-IP`), cookies, UA or `request.cf`; nothing is logged (tested by grepping
  the source). Note: Cloudflare itself still processes the IP to deliver the request (as for every page view).
- D1 table, created on first use (also in `schema.sql` comment below):
  `ev_daily(day TEXT, game TEXT, event TEXT, bucket TEXT, n INTEGER, w INTEGER, PRIMARY KEY(day, game, event, bucket))`
  — `n` = raw requests, `w` = sum of weights (≈ estimated total). ~25 rows per game per day.
- Retention proposal: delete rows older than 400 days (`DELETE FROM ev_daily WHERE day < date('now','-400 day')`,
  run manually or from a cron Worker — not built).
- Abuse: anyone can POST fake counts (there is nothing to rate-limit on without an identifier). Impact is limited to
  wrong statistics; no personal data can leak. If it happens: turn `METRICS` off, compare `n` against page views.
- Free tier: at 25 % sampling and 3 events per session, 10 000 sessions/day ≈ 7 500 Function requests/day
  (limit 100 000/day on the free plan) and ≈ 7 500 D1 row writes.

Example queries (D1 console, read-only):
```sql
SELECT day, game, event, bucket, w FROM ev_daily WHERE day >= date('now','-14 day') ORDER BY day, game, event, bucket;
-- D1 per game: returns on day X+1 / new on day X
SELECT a.game, a.day, a.w AS new_w, b.w AS d1_w, ROUND(100.0 * b.w / a.w, 1) AS d1_pct
FROM ev_daily a JOIN ev_daily b ON b.game = a.game AND b.event = 'return' AND b.bucket = 'd1' AND b.day = date(a.day, '+1 day')
WHERE a.event = 'session_start' AND a.bucket = 'new' ORDER BY a.day DESC;
```

### 4.4 Turning it on (owner checklist)
1. Approve the privacy text in `docs/v2/PRIVACY_POLICY_DRAFT.md` and publish it in `src/pages/privacy-policy.html`.
2. Decide whether games need an in-game notice (the leaderboard note already says the server receives the IP; the
   draft proposes adding one sentence to that note — that change is in `leaderboard.js`, which needs owner approval).
3. Set `METRICS_ENABLED = true` in `_shared/metrics.js`, set Pages env `METRICS=on`, deploy.
4. Jam builds: never (the portal build replaces `metrics.js` with a stub with no network code; OpenGame wants SDK
   events for analytics). CrazyGames: never (it has its own portal metrics; external requests are avoided).

---

## 5. CrazyGames cloud save (SDK Data module) — design, code off by default

Facts from the CrazyGames docs (fetched 2026-12-09, docs.crazygames.com/sdk/data): `SDK.data.getItem/setItem/
removeItem/clear` (string values), data is preloaded by `await SDK.init()`, guests fall back to localStorage and
their data moves to the account on login, 1 MB limit (`dataLimitExcedeed`), saves debounced 1–30 s, and the
**"Progress Save" toggle must be ticked at submission** or calls throw `dataModuleDisabled`.

Design (`_shared/cloudsave.js`):
- **No per-game code.** All games already save to `localStorage` keys starting with `cozyplay.` The adapter
  (a) before the game module loads, copies newer cloud values into localStorage, (b) patches
  `Storage.prototype.setItem/removeItem` so writes to `cozyplay.*` keys on `localStorage` are mirrored to
  `SDK.data` (debounced 1.5 s, flushed on `pagehide`). sessionStorage and other keys are untouched.
- Conflict rule: per-key write stamps in `cozyplay.__cs` (local and cloud); the newer stamp wins, ties keep local.
  Whole-object last-writer-wins per key, which is fine for single-player saves on one active device at a time;
  two devices playing at the same time will lose the older device's progress for that key (documented risk).
- Safety: total size over 900 KB → do not push; any SDK error → stay local only; disabled by default
  (`CloudSave.init({ enabled: true })` required); SDK init waits at most 3 s.
- Wiring (not done): the CrazyGames `index.html` would replace `<script type="module" src="game.js">` with
  `import { CloudSave } from './_shared/cloudsave.js'; await CloudSave.init({ enabled: true }); import('./game.js');`
  (a change in `build_portal.py` for the `crazygames` target only) and the submission must tick "Progress Save".
- Unverified: behaviour against the real SDK (only a fake SDK was used, in Node and in Chromium); whether calling
  `SDK.init()` a second time (the ads adapter already calls it) is safe — the CrazyGames docs do not say; whether
  `Storage.prototype` patching interferes with the SDK's own guest-mode localStorage use (it writes non-`cozyplay.`
  keys, so it should be passed through, but this is not tested against the real SDK).

---

## 6. Portal build change
`tools/portal/build_portal.py`: when a game imports `_shared/`, every other `.js`/`.css` file in `src/games/_shared`
(besides `ads.js`/`leaderboard.js`, which keep their special handling) is copied into the package; `metrics.js` is
replaced by a stub with the same exports and no network code. Without this, wash-3d's portal packages would 404 on
`./_shared/daily.js`.

Release update (2026-12-10): `build_portal.py` and `build.py` now copy **only the `_shared` modules a game actually
imports** (resolved transitively on the v2-gated code of each target, `tools/buildkit.py: shared_closure`), so
`cloudsave.js` ships in no package and not on the website until it is wired in (both builds assert this). Frozen jam
entries still get exactly `ads.js` + `leaderboard.js`. Website, `crazygames` and `itch` output is minified with esbuild
after the v2 gate (`jam` never); `--no-minify` gives a readable build.

---

## 7. Test plan and evidence

| Test | Command | What it covers |
|---|---|---|
| daily.js unit tests (29) | `node --test tests/shared/daily.test.mjs` | UTC rollover (23:59:59.999 → 00:00), seed = `LB.dailySeed()` formula, countdown, labels, streak extend / same-day / break, freezes (earn at 7, max 2, cover 1 and 2 days, kept on break), milestones once + claim, listener errors, clock back <1 day / weeks / forward-then-back, 6 time zones in subprocesses, travel, dailyDone best (higher/lower), share line, persistence + reset, migration for all 7 games + dead / future / local-date cases, run-once, corrupt saves, v0 → v1, newer schema round trip, storage throwing, no network code. Mutation check: 5 deliberate bugs in daily.js were each caught. |
| metrics / ev / cloudsave unit tests (7) | `node --test tests/shared/metrics.test.mjs` | off by default, all block reasons, payload shape, once-per-session, return buckets, per-day sampling, nothing identifying stored or sent, server kill switch, whitelist, 204 always, DB failure, no IP/header access in source, cloud restore rules, debounce, SDK errors |
| next-goal component | `python3 tests/shared/test_nextgoal.py` | 5 states at 1280×720 and 390×844 (touch): content, ARIA, no overflow/clipping, contrast ≥ 4.5, live tick, destroy, update, reduced motion, CSS override; screenshots |
| cloudsave in Chromium | `python3 tests/shared/test_cloudsave_browser.py` | real `Storage` prototype patch with a fake SDK: restore, mirror, no stray keys, sessionStorage untouched |
| wash-3d end-to-end | `python3 tests/shared/e2e_wash3d.py desk` / `mob` | real clicks/taps and pointer/touch spraying, legacy migration in the browser, result panel, buy from result, daily done, share line, UTC day change with a fake clock, freeze covering a missed day, 0 console errors/warnings |
| six-game integration (2026-12-10) | `python3 tests/shared/e2e_daily_<slug_with_underscores>.py desk\|mob`; jam proof `python3 dist/qc/v2-daily/scripts/jam_proof.py` | per game, both sizes, real input: title label before/after playing, migration from an old-format save, play → streak +1 (milestone 7 + freeze), next-goal panel, daily done + share line, UTC midnight with a fake clock, next-day play; 0 console errors. New unit test: Snow Globe v2-format save migration |
| harness + portal | `python3 tools/shot.py src/games/wash-3d …`, `python3 build.py`, `python3 tools/portal/build_portal.py crazygames jam --games wash-3d`, `python3 tools/portal/test_portal.py jam,crazygames wash-3d` | build + offline package smoke tests |

Results of the 2026-12-09 run (all saved in `dist/qc/v2-shared/`, which is git-ignored):

| Run | Result | Evidence |
|---|---|---|
| Node unit tests | 36/36 pass | `node-unit-tests.tap` |
| Next-goal component, 1280×720 + 390×844 | 0 failed checks, 0 console messages | `nextgoal-{desk-1280x720,mob-390x844}.{png,json}`, `nextgoal-result.json` |
| cloudsave in Chromium (fake SDK) | pass | `cloudsave-browser.json` |
| wash-3d end-to-end, desktop 1280×720 | 32/32 checks, 0 console errors/warnings except 4 known SwiftShader notes | `wash-3d/desk-*.png`, `wash-3d/desk-result.json`, `wash-3d/desk-e2e.log` |
| wash-3d end-to-end, phone 390×844 touch | 32/32 checks, same | `wash-3d/mob-*.png`, `wash-3d/mob-result.json`, `wash-3d/mob-e2e.log` |
| `tools/shot.py` (SPEC harness), both sizes | OK, no console errors | `shotpy-*.png`, `shotpy.log` |
| `build.py` | built 7 games, `_shared` incl. new modules copied to `public/play/_shared/` | — |
| `build_portal.py crazygames jam --games wash-3d` + `test_portal.py jam,crazygames wash-3d` | both pass: title → playing, 0 errors; only external request is the CrazyGames SDK (blocked offline, expected) | `test_portal-wash-3d.log`, `shot-{jam,crazygames}-wash-3d.png` |

Known SwiftShader message: wash-3d prints "GL Driver Message (OpenGL, Performance …): GPU stall due to ReadPixels"
four times while loading. The **baseline commit prints the same four** with the same input
(`baseline-warnings.txt`, script `baseline_warning_compare.py`), so it is not caused by v2. The e2e test reports
these separately and fails on any other warning or error.

What the e2e cannot show: real-time pacing (software WebGL is slow, so each job was finished with
`debugCleanAll()` after real spraying had measurably cleaned 0.1–5 %), real CrazyGames SDK behaviour, real phones.

## 8. Known limits and open points
- Per-game size: wash-3d `game.js` + `jobs.js` = 69.1 KB (roadmap's way of counting; was 67.5 KB). All four source
  files (incl. CSS/HTML) = 92 890 bytes (90.7 KiB, was 88.8 KiB): **over 90 KiB if the budget counts CSS + HTML**.
  The shared modules are not counted (they live in `_shared/`). Owner to confirm how the budget is measured.
- A daily started before UTC midnight and finished after it counts as a normal play, not as the new day's daily
  (`j.seed === DL.seed()` check in wash-3d).
- Milestone cosmetics are hooks only: wash-3d celebrates with a toast and leaves milestones unclaimed until it has
  cosmetics (roadmap W3).
- Daily button sub-label wraps to two lines on 390 px wide phones (readable, see `wash-3d/mob-01-title-migrated.png`).
- `build_portal.py` was also changed by another agent in parallel (v2/jam gate for the frozen OpenGame entries);
  their gate skips the new `_shared` files for `jam` builds of lanternfall/postcard-planet. Both changes are in the
  working tree; review them together.

- 2026-12-10 integration: per-game source sizes (js+css+html in the game folder; shared modules not counted) are in
  `dist/qc/v2-daily/sizes.txt`. camo-critter, shout-hop, snow-globe and cat-cafe were already over 90 KiB with CSS+HTML
  before this work; JS alone stays under 90 KB for all four (snow-globe closest). Lanternfall has a 140 KB budget.
- Milestone cosmetics are granted where the game already has a cosmetic unlock (camo critters, shout-hop hats,
  lanternfall lantern colours); snow-globe, cat-cafe and postcard-planet celebrate only and leave them unclaimed.
- Toasts were replaced by an inline line on result screens where the toast covered content (camo, shout, snow, lantern).

## 9. Rollback
All changes are new files plus small edits in `wash-3d` (game.js, style.css, README.md) and `build_portal.py`.
Reverting them restores v1 behaviour; the `cozyplay.daily.*` keys left in browsers are ignored by v1 code. If a
v1 build runs again after v2, wash-3d's own `st` streak resumes from the value it had before migration (v2 no
longer updates it).
