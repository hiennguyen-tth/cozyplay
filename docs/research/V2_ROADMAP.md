# CozyPlay v2 retention roadmap (PLAN ONLY, needs owner approval)

- Author: live-ops / retention designer (AI agent). Date: 2026-12-09.
- Scope: the 7 published games (lanternfall, postcard-planet, camo-critter, shout-hop, wash-3d, snow-globe, cat-cafe).
- **Nothing in this document has been built.** No game code was changed. Every item needs the owner's approval first.
- Play-test screenshots: `dist/qc/v2-playtest/<slug>/desk-*.png` (desktop 1280x720, headless Chromium + SwiftShader).
  Scripts used (outside the repo): `/tmp/v2play/*.py`.

---

## 0. How to read this

Each feature has **Impact** (1–5, my estimate of the effect on day-2 / day-7 return, not a measured number),
**Effort** (S ≈ 1–2 days, M ≈ 3–6 days, L ≈ 1–3 weeks for one developer with the existing code base) and
**Priority = Impact × Ease** (Ease: S = 3, M = 2, L = 1). Features inside a game are listed in priority order.

Limits of my play-tests, stated up front:
- The machine was shared with other teams' Playwright runs (load average 8–11 on 2 cores). Frame rate was very low and
  several games clamp `dt` (e.g. Cat Café `dt=min(.05, …)`), so **game time ran slower than real time**. I judged
  layout, flow, copy, clarity and bugs, **not pacing or difficulty in seconds**. Where I quote timings they are
  headless timings and marked as such.
- Desktop only. Mobile was covered by the acceptance review sheets (`dist/qc/acceptance/sheet-*-mobile.jpg`); I did not
  re-test phones.
- All online parts (leaderboards, Postcard Planet uploads, ads) were mocked or blocked.
- Where I used a debug helper instead of real input, I say so.

---

## 1. Research: what keeps casual / browser players coming back (sources)

Only figures that the sources state are quoted. Everything else is design judgment.

**Benchmarks we can be measured against**
- CrazyGames' Basic Launch looks at average play time ("successful titles often see 10+ minutes"), **Day-1 retention
  ("strong games often achieve 10–15%")**, conversion to a ≥1-minute play ("top titles typically convert 80%+"), and
  from 23 Nov 2026 click-through rate. Their advice for D1: meaningful progression (levels, unlocks, upgrades),
  daily hooks (login bonuses, daily quests), **saving progress**, and fixing bugs and rough edges.
  ([CrazyGames – Basic launch metrics](https://docs.crazygames.com/resources/basic-launch-metrics/))
- GameAnalytics 2026 benchmarks (2025 data, all genres): mobile D1 top-25% "just above 30%", D7 median "just under 4%",
  top-25% D7 6–7%; PC D1 top-25% 15–16%. ([GameDevReports summary of GameAnalytics 2026](https://gamedevreports.substack.com/p/gameanalytics-mobile-and-pc-game))
- Poki's 2026 survey: the most common web gamer plays 11–20 minutes per session; 37% play web games several times a
  day; 46% of mobile gamers quit a game because it loaded too slowly.
  ([Poki – State of Web Gaming 2026](https://poki.com/blog/state-of-web-gaming-report-2026))

**First minute (FTUE)**
- Poki: "the first few seconds of gameplay [are] critical for earning their full interest"; load fast so players reach
  the core loop quickly; early levels should teach the loop. A 40 MB → 6 MB rebuild cut median load from 29.5 s to
  3.7 s and lifted play conversion from 50% to 72%.
  ([Poki – What makes a high-quality browser game](https://poki.com/blog/what-makes-high-quality-browser-game))
- CrazyGames: "Games should land new users in gameplay immediately."
  ([CrazyGames – Gameplay requirements](https://docs.crazygames.com/requirements/gameplay/))

**Daily rewards, streaks and their failure mode**
- Game Developer (daily rewards): escalating plus cumulative rewards, show the upcoming schedule, opt-in reminders;
  a broken streak "can feel like punishment" (Warframe resets to the lowest tier), cumulative rewards soften it.
  The article states effects qualitatively only. ([Game Developer – designing daily rewards](https://www.gamedeveloper.com/business/the-science-craft-of-designing-daily-rewards-and-why-ftp-games-need-them))
- Duolingo: letting learners equip up to two Streak Freezes "increased the relative number of active learners … every
  day by +0.38%"; a new streak animation raised 7-day retention of new learners by +1.7%; learners who reach a 7-day
  streak are "3.6 times more likely to complete their course" (correlation). They cite research that some "slack"
  motivates more than rigid rules. ([Duolingo blog – how the streak builds habit](https://blog.duolingo.com/how-duolingo-streak-builds-habit))

**Daily seeded challenges and sharing**
- Daily runs: same seed for everyone, one 24 h ticket. Caveblazers (one run/day) vs Dead Cells (unlimited, best counts)
  vs OlliOlli (unlimited practice + one recorded attempt); Dead Cells reported ~7,000 daily runs per day (2017).
  ([Game Developer – The 24-hour ticket](https://www.gamedeveloper.com/design/the-24-hour-ticket-examining-daily-runs-))
- Newspaper-style daily games: Wordle's shareable coloured grid; a NYT Games lead: "I don't think [Wordle] would have
  been successful if you could just play as many times as you want every day." Wordle was played "more than 4.8 billion
  times in 2023". ([Game Developer – The rise of newspaper games](https://www.gamedeveloper.com/design/the-rise-of-newspaper-games))

**Collections and seasons**
- GameRefinery: games with collection albums in the US iOS top-100 grossing rose from 21% to 72% (Feb 2017 → Jun 2021).
  Recommendations: desirable items, rarities, a dedicated album that shows owned/missing/how to get, rewards for
  completing sets, let players show collections, tie collections to limited-time events.
  ([GameRefinery – collection systems](https://www.gamerefinery.com/attracting-and-retaining-players-with-collection-systems/))
- GameRefinery via PocketGamer.biz (2021): "90 per cent of the top 100 grossing mobile games include seasonal events."
  ([PocketGamer.biz](https://www.pocketgamer.biz/90-percent-grossing-mobile-games-seasonal-events/))
- Sensor Tower on holiday live-ops: advent calendars / "12 days" check-ins, small seasonal reskins, connected short- and
  long-term events; top games that planned systematically saw holiday revenue uplifts of 16–45% (revenue, not
  retention). ([Sensor Tower – LiveOps for the holiday season](https://sensortower.com/blog/liveops-for-the-holiday-season))

**Rewarded ads that do not hurt retention (and portal rules)**
- CrazyGames rewarded-ads guide: place them at natural breaks, cap revives at "once per session", rewards worth "a few
  minutes of play". ([CrazyGames – rewarded ads deep dive](https://docs.crazygames.com/resources/rewarded-ads-deep-dive/))
- CrazyGames ad requirements (verbatim): "The request button should not appear on an active gameplay screen." /
  "in a racing game, the request button can't appear during the race." / "Don't offer out-of-live ads each time a user
  dies." / "between 2 levels, you can have either a midgame ad and restart, or a 'watch rewarded to keep playing', but
  not both." Midgame ads max 1 every 3 minutes. ([CrazyGames – Ads requirements](https://docs.crazygames.com/requirements/ads/))
- CrazyGames Data module: cloud save for logged-in users, synced across devices; guests fall back to localStorage and
  their data moves to the account on login; 1 MB cap; must tick "Progress Save" at submission.
  ([CrazyGames – SDK data](https://docs.crazygames.com/sdk/data/))

**What this means for CozyPlay** (my synthesis)
1. Every game already has the *pieces* (daily seed, leaderboard, streak counter, ranks, share). What is missing is the
   **loop around them**: a reward for the streak, a forgiving streak, a visible "next goal" at the end of every session,
   and a collection that fills up over days.
2. The biggest leak is likely the first minute in two games (Cat Café text wall, Lanternfall's ranked-first button) and
   the core skill wall in one (Shout Hop tap mode).
3. Content cadence must be cheap: seeded variants and themed weeks, not hand-built levels.
4. Several rewarded-ad buttons sit on active gameplay screens. That is against the CrazyGames rule quoted above and it
   clutters the first minute.

---

## 2. Compliance guardrails for ALL v2 work (must not change)

**OpenGame Jam #1 entries (Lanternfall Daily, Postcard Planet)** — rules re-fetched 2026-12-09 from
[opengame.io/rules](https://opengame.io/rules):
- Entries can be replaced until submissions close on **18 Dec 2026, 11:59 pm PT**. After close, "nothing new can be
  deployed or made live for an entered game"; the judged frozen version is kept as the record.
- A winning game must stay on OpenGame for a year; updates in that year must be in good faith: "Pushing an update that
  wipes the game, or replaces it with something substantially different, is not good faith."
- Games can't show ads, can't take money or link to a page that does; no ad pixels or session recording; players start
  without an account; players should be told that a server receives their IP.
- **Plan:** v2 for these two games ships **only to the website, CrazyGames and itch builds**. The OpenGame packages stay
  frozen. I recommend **no feature changes to the jam entries before 18 Dec** (only owner-approved bug fixes, if any).
  Any post-results OpenGame update must be ad-free (jam build = `ads-none.js`, "Bonus" grants directly), keep the same
  game, keep the IP notice, and get explicit owner approval and a fresh rules check.
- v2 features must not add any payment, donation link, login, or third-party tracking to jam builds.
- The open eligibility questions in `docs/compliance/ACCEPTANCE_REVIEW.md` (creation window, entry cap, listing
  "16 vs 43 landmarks") are not touched by this plan and still need owner decisions.

**CrazyGames builds** (Lanternfall under review): ads only through the SDK; rewarded buttons not on active gameplay
screens; no revive offer on every death; no midgame ad + rewarded "keep playing" on the same between-levels screen;
no cross-promotion links in-game (community links only on the main menu).

**AdSense website builds** (`_shared/ads.js`): rewarded is opt-in, reward only after the ad is viewed, interstitials only
at natural breaks; never ask players to click ads (SPEC.md).

**Privacy**: today only nicknamed scores (nickname, score, random player ID, date) leave the device (privacy policy).
Any new server call, telemetry or "anonymous ping" proposed below needs a privacy-policy update and the in-game IP
notice first, and must stay out of jam builds unless it uses OpenGame's SDK events.

**Honesty**: keep the AI-use disclosure in `LICENSES.md` / credits; do not claim content that doesn't exist. Note: the
website already says "New games and seasonal events are added regularly" — v2's event calendar is what makes that true.
Shout Hop's "never recorded or uploaded" promise must stay true for any new voice feature.

**SPEC rules**: `_shared/ads.js` and `_shared/leaderboard.js` are "read it, don't edit it". Cross-game features below are
planned as a **new** shared module (`_shared/daily.js`) so the existing two stay untouched. Per-game source budget is
90 KB (Lanternfall 140 KB); several games are close to it (Snow Globe and Cat Café are already whitespace-compacted).

---

## 3. Cross-game findings from play-testing

| # | Finding | Games | Evidence |
|---|---|---|---|
| X1 | The daily button says **"new in 13h 14m"** while today's daily is still unplayed. It reads as "not available yet". | camo-critter, shout-hop, wash-3d, snow-globe (postcard-planet says "new today · 13h left", which is clearer) | `dist/qc/v2-playtest/camo-critter/desk-00-title.png`, `shout-hop/desk-00-title.png`, `wash-3d/desk-00-title.png`, `snow-globe/desk-00-title.png` |
| X2 | **Streaks mean different things**: Lanternfall counts ranked runs; Camo Critter counts daily wins; Snow Globe and Postcard Planet count visits. No game rewards a streak or forgives a missed day. | all | `grep streak src/games/*/game.js` |
| X3 | **Reset clocks differ inside one game**: Snow Globe's advent door opens at local midnight, its Daily Challenge at UTC midnight (`LB.dailySeed()`). | snow-globe (and any game mixing local `dkey()` and UTC) | `snow-globe/game.js` `advCan()` / `untilMidnight()` |
| X4 | **Rewarded buttons on active gameplay screens** (against the CrazyGames rule quoted in §1). | camo-critter (hide phase, from level 1), wash-3d (turbo pill during a job), snow-globe (2× Cheer in main HUD), cat-cafe (boost in HUD, per its README) | `camo-critter/desk-01-level1.png`, `wash-3d/desk-03-after-70s.png`, `snow-globe/desk-10-advent-open.png` |
| X5 | **Midgame ad + rewarded "keep playing" on the same fail screen**: Camo Critter's Spotted screen offers `second_chance` and its Retry shows the `retry` interstitial; Lanternfall's summary offers "revive" and Play again shows `run-end`. CrazyGames says "not both". Whether the CrazyGames adapter maps these to a midgame ad is worth confirming before the Lanternfall review finishes. | camo-critter, lanternfall (practice/adventure only) | code + `lanternfall/desk-prac-99-summary.png` |
| X6 | **Session end shows no next goal.** Result screens show score/stars and a Next button, but not "X more to unlock Y" or "tomorrow's daily in 13h, keep your streak". | all except postcard Daily Mystery (has a countdown) | e.g. `lanternfall/desk-prac-99-summary.png`, `wash-3d/desk-07-result.png` |
| X7 | No cloud save on CrazyGames (progress is localStorage only). CrazyGames' D1 advice is "save player progress". | all CG builds | `tools/portal/ads-crazygames.js` has no data-module calls |
| X8 | No way to measure retention today (acceptance review item 8). | all | `schema.sql` holds scores only |
| X9 | Zero console errors or warnings in every one of my runs. | all | harness logs |

---

## 4. Per-game diagnosis and v2 plan

### 4.1 Lanternfall Daily (OpenGame jam entry — v2 on website / CrazyGames / itch only)

**What I played.** Title → Adventure (Knight), then Practice Daily, with real arrow-key input chosen by a small
pathfinding script (attack adjacent foes, loot, explore, take stairs). ~190 moves over two sessions, reached Lv 2 and
picked a perk. I ended the second run with `debugDie()` to see the summary within my time budget.

**First 60 seconds.** The title is strong (clear "Today's Descent #1209", countdown, class cards). But the **biggest,
brightest button for a brand-new player is "☀ Ranked Daily · 1 attempt"** (`desk-00-title.png`): a newcomer is invited
to spend the day's only ranked run while still learning the controls. The status chips greet a new player with
"🔥 0-day streak" and "Season: unranked" (zero states). In the run, the control hint and hand pointer are clear
(`desk-adv-01-start.png`); the perk choice at Lv 2 is readable (`desk-adv-perk-81.png`).

**What makes a player leave.** (1) A wasted or failed ranked attempt on day 1 means "come back tomorrow" before the
player is hooked. (2) My scripted hero dropped to 1/35 HP with 2 potions unused and no nudge (`desk-adv-99-end.png`) —
a human would likely notice the red HP bar, but a first death from not knowing potions exist is avoidable. (3) The
summary says "Knight XP +65" but shows no bar, no next level, no next unlock (`desk-prac-99-summary.png`), so the meta
progression is invisible.

**Day-2 / day-7 gaps.** The ranked daily and streak exist, but the streak only counts ranked runs, gives no reward and
resets fully on a missed day. Lantern colours unlock by total class level but are never shown as a goal. Nothing changes
week to week except the seed.

**Bugs / issues seen.** No functional bugs. UX: ranked-first CTA for new players; zero-state chips; no low-HP prompt.
Compliance to confirm: revive (rewarded) + interstitial on Play again on the same summary (X5); revive offered on every
practice death ("Don't offer out-of-live ads each time a user dies").

| # | Feature (website/CG/itch builds) | Design | Impact | Effort | Priority |
|---|---|---|---|---|---|
| L1 | **First-run flow** | If no class XP and no `tut`: primary button becomes "▶ Learn the ropes (practice)"; Ranked moves to second line with "Your 1 ranked try today — play practice first?" confirm on first use only. Hide "0-day streak" / "unranked" chips until they are non-zero; show "Play today to start a streak" instead. | 4 | S | 12 |
| L2 | **Run-end meta bar + next goal** | On the summary, under "Knight XP +65": a bar "Lv 1 → Lv 2: 65/100", next unlock line taken from the existing unlock tables (e.g. "next: Mint lantern at total class level N"), and "Tomorrow's descent in 13h · 🔥 keep your streak". | 4 | S | 12 |
| L3 | **Forgiving streak (shared kit, see T1)** | Any completed run (ranked or practice) counts for the day. 1 "Ember" (streak freeze) granted per 7 days of streak, max 2 held. Day 3 / 7 / 14 / 30 give cosmetic lantern trims (no stats, ranked stays fair). | 3 | S | 9 |
| L4 | **Daily result share card** | After the ranked run: emoji line (e.g. `Lanternfall #1209 🏮 F6 ⚔️14 💰212 — top 38%`) + countdown. "Top x%" only if the API can return a rank and count; otherwise omit. | 3 | M | 6 |
| L5 | **Lantern Codex (collection)** | Bestiary of 5 monsters + Warden, 17 perks, 3 scroll types, gear rarities. Each entry fills on first encounter; sets (e.g. "all 4 biomes", "all Mage perks") give a cosmetic. Shown from the title. | 3 | M | 6 |
| L6 | **Low-HP nudge** | At ≤30% HP with potions > 0: potion button pulses + one toast per run "Low light! Press E to drink". | 2 | S | 6 |

- **Measure:** share of first sessions that start with Practice; ranked-attempt completion rate; D1 return of players
  whose first run was practice vs ranked (website: leaderboard submissions of nicknamed players; CrazyGames: portal D1).
- **Risks:** fairness — anything earned must stay out of ranked runs (README: ranked uses base stats and base perks).
  Source budget: game.js is 81 KB of a 140 KB budget, fine.
- **Must not change:** deterministic seeds and the ranked log/replay; ads never in ranked; jam build ad-free and frozen;
  IP notice; the jam share URL to the OpenGame page.

### 4.2 Postcard Planet (OpenGame jam entry — v2 on website / CrazyGames / itch only)

**What I played.** Title → Start travelling → globe drag → Eiffel Tower card → Fly there → walked the island with arrow
keys and clicks → clicked the stamp booth (auto-walk + stamp) → back to globe → Passport. Then the Daily Mystery: read
3 clues, dragged the globe, dropped a flag, locked in, got the result card.

**First 60 seconds.** Excellent. The globe, landmark minis and chips are immediately readable (`desk-01-globe.png`);
the card gives a fact and one clear CTA (`desk-03-card.png`); the flight and "Greetings from Paris" arrival are charming
(`desk-05-island.png`). Two frictions: on arrival **three toasts stack over the landmark** ("Achievement: First Flight!",
"New country: France!", "Find the striped stamp booth…", `desk-08-at-booth.png`), and the stamp booth is not obviously
interactive until you are next to it. The rewarded "first-class flight" skips the flight, which is the most charming
moment of the loop.

**What makes a player leave.** After the first stamp there is no directed next step: the player returns to a globe with
43 pins and must choose. The passport header is confusing (below). The Daily Mystery is fun, but with all 3 clues shown
at once the answer was easy (Reykjavik: "northernmost capital of a sovereign state").

**Day-2 / day-7 gaps.** Daily Mystery + streak exist and the result card shows "Next mystery in 13h 14m"
(`desk-23-result.png`). 43 stamps is a good collection, but there are no set rewards, no weekly theme and no new places.

**Bugs seen.**
- After the stamp was collected, the floating prompt still says **"E Stamp passport"** instead of "Stamp booth ✓"
  (`desk-15-click-booth.png`; `W.onNear` computes the label only when the nearest hotspot changes). Pressing E then shows
  "Already stamped here". Minor.
- Passport header says **"1 stamps · 5 more for Silver"** while the landmark tab shows **0 / 43** (`desk-11-passport.png`).
  The total counts the country stamp; "1 stamps" is also a plural slip. Minor, but it muddles the main collection goal.
- Arrival toasts overlap the landmark (cosmetic).

| # | Feature | Design | Impact | Effort | Priority |
|---|---|---|---|---|---|
| P1 | **"Next stop" + continent sets** | After stamping: a small card "Next stop: Sagrada Família · 1,040 km · ✈" (nearest unstamped, respecting the filter). Passport shows continent sets (Europe 1/11 …); completing a set gives a traveller cosmetic (hat/backpack colour) and a gold border on the continent chip. | 4 | M | 8 |
| P2 | **Counter + prompt fixes, toast queue** | Header shows landmark stamps first ("0/43 landmarks · 1 country"), correct plural; refresh the hotspot label after interact; queue toasts one at a time under the top bar. | 2 | S | 6 |
| P3 | **Mystery: graded clues + share line** | Show clue 1 only; "Reveal next clue" costs points (3 clues = ×0.6, 1 clue = ×1.5). Share: `Postcard Planet Mystery #N 🔎 2 clues · 412 km · ⭐⭐`. The rewarded 4th clue stays opt-in. | 3 | S | 9 |
| P4 | **Weekly Postcard Quest** | Each ISO week, 3 seeded landmarks on a theme ("Towers", "Wonders of water"); stamping all 3 that week gives a postcard frame for photo mode. Uses existing landmarks, no new art. | 3 | M | 6 |
| P5 | **New landmark drops** | +2 landmarks per month (models are lazy-loaded modules, so the initial load is unchanged). Announce on the title ("New: 2 places in Oceania"). | 3 | M per drop | 6 |
| P6 | **Keep the flight** | Change the rewarded first-class reward from "skip flight + bonus stamp" to "bonus stamp + window-seat camera" so the ad does not remove the best moment. | 2 | S | 6 |

- **Measure:** landmarks stamped per session (target: >1 → the "next stop" card works); share of players with ≥2 Mystery
  days; continent-set completions.
- **Risks:** extra landmarks add requests on fly-to only; keep the "43" (later "45", "47") count in `content.json`,
  README and the store listings in sync (the acceptance review already found "16 vs 43"). UGC stays moderated.
- **Must not change:** jam build frozen and ad-free; IP notice before/at the startup `/api/pp/places` call; community
  upload consent + review; Meshy output terms (still unverified); AI disclosure.

### 4.3 Camo Critter

**What I played.** Title → Play Level 1 → tapped the bed (hop) → Copy → tapped the bed (93% "Invisible!") → Ready →
watched the seek → win modal (3 stars, "New best!", nickname box) (`desk-04-copied.png`, `desk-10-level2.png` is the win
modal).

**First 60 seconds.** The best FTUE of the seven: a hand points at the bed, "Tap a spot to hide there!", and three taps
get 93% (`desk-01-level1.png`, `desk-04-copied.png`). But **two "▶ Watch ad" buttons ("+10 s", "X-ray") are on screen
during the very first hide phase** — noise for a newcomer and against the CrazyGames rule (X4).

**What makes a player leave.** After "Ready!" the player has **nothing to do**: the seeker walks 4 laps of its route
(`laps>=4`) while you watch (`desk-08-result.png`). In my headless run this took ~100 s of real time; on a real GPU it is
shorter, but it is still the passive half of every level. Level 1 is solved by copying the nearest big surface, so
the first "aha" (patterns, poses, edges) only comes later.

**Day-2 / day-7 gaps.** Daily Challenge, stars board, rank badge, 7 critters unlocked by stars. Streak counts only daily
wins. 32 levels is maybe an hour or two of content; there is no weekly remix or collection beyond critters.

**Bugs / issues.** No functional bugs. Issues: X1 label, X4 ads on the hide screen, X5 (Spotted screen offers rewarded
second chance and Retry triggers an interstitial).

| # | Feature | Design | Impact | Effort | Priority |
|---|---|---|---|---|---|
| C1 | **Make the seek phase active and shorter** | "Hold still" button: 1 charge per level, freezes suspicion for 2 s (skill timing when a cone passes). ×2 fast-forward toggle after level 3. Tune routes so seek is ~20–30 s of real time. | 4 | M | 8 |
| C2 | **Ad buttons off the hide HUD** | No ad buttons in levels 1–3. From level 4: offer "+10 s" on the pre-level card ("Start with +10 s ▶") and X-ray from the pause menu; Spotted screen offers *either* second chance *or* an interstitial-free retry. | 2 | S | 6 |
| C3 | **Sticker hunt (collection)** | Each of the 7 themes hides 3 sticker spots (e.g. inside the toy box pattern). Hiding there with ≥80% camo collects the sticker; album with 21 slots; full theme set = a critter pattern. | 3 | M | 6 |
| C4 | **Weekly remix room** | Every Monday (UTC) a seeded remix of a theme (new prop layout + palette) with its own board `week-<n>` and a cosmetic for 3 stars. Reuses the seeded level generator. | 3 | M | 6 |
| C5 | **Shared streak kit** | Any completed level counts; Day 3 / 7 rewards are paint patterns. | 3 | S | 9 |

- **Measure:** level-2 start rate after level-1 win; levels per session; median seek duration (client timer, if
  telemetry is approved); daily participation on day 2.
- **Risks:** "Hold still" must not trivialise later levels (cap 1 charge, disabled in Daily?). Budget: 71 KB of 90 KB.
- **Must not change:** camo scoring maths and the daily seed; game fully winnable with no ads.

### 4.4 Shout Hop

**What I played.** Title → "Play in tap mode" (I could not test voice: no microphone in headless) → keyboard play of
level 1 (hold → to walk, hold Space to charge, release to jump), first blind, then with a script that read the level's
platform list from `levels.js` and charged before each edge. 8+ attempts; best progress 46% (`desk-L0-end-1-dying.png`).

**First 60 seconds.** The pitch is instantly clear ("The louder you shout, the higher you hop!") and the privacy line is
right under the buttons (`desk-00-title.png`). Tap mode starts instantly with WALK/JUMP buttons and a "Hold to walk" hint
(`desk-01-start.png`).

**What makes a player leave.** In tap mode the jump is charged **while still walking**, so by the time the charge is
right you have walked off the edge. My first attempts fell at the first or second gap; even with platform-aware timing
the script fell at gaps 2–4. Level 1 has 8 gaps and no checkpoint. A human will learn faster than my script, so the
size of the problem is **unverified**, but the mechanic itself works against the player. Many players can't or won't
shout (office, class, night, portal iframe), so tap mode is the game for them. The fail card in tap mode shows an empty
**"LOUDEST SHOUT – voice mode only"** tile (`desk-02-lost-5.png`).

**Day-2 / day-7 gaps.** 36 levels, hat shop, achievements, daily course, stars rank. The voice novelty is a great
first-session hook but a weak reason to return; there is no "voice moment" designed for sharing.

**Bugs / issues.** No functional bugs. Issues: charge-while-walking; dead tile in tap mode; whether the CrazyGames iframe
grants the microphone is unverified (the website iframe does: `allow="… microphone …"` in `src/assets/site.js`).

| # | Feature | Design | Impact | Effort | Priority |
|---|---|---|---|---|---|
| S1 | **Tap-mode rework** | While charging, walking slows to 30%; 0.12 s coyote time and a 0.25 m ledge-grab assist; add a checkpoint flag halfway in levels 1–6; first-time ghost arrow showing where to start charging. Validate with the existing `levels.js` planner (node-testable) that every level stays beatable. | 5 | M | 10 |
| S2 | **Mode-aware fail card** | In tap mode replace the loudest-shout tile with "Best attempt 46% → 3 m further than last time". | 2 | S | 6 |
| S3 | **Daily Shout** (voice, opt-in) | A 10-second daily voice challenge (hold a steady "ahh" in a band, or hit a target loudness) with a share line `Shout Hop Daily 🔊 87 · held 6.2 s`. Tap players get a rhythm-tap version so nobody is excluded. | 3 | M | 6 |
| S4 | **Streak hats** | Shared streak kit; day 3 / 7 / 14 unlock hats (9 exist; add 3 seasonal). | 2 | S | 6 |
| S5 | **World 4 (12 levels)** | Generated by `genLevel` with a new theme palette; ship after S1 proves tap mode. | 3 | L | 3 |

- **Measure:** level-1 completion rate per mode; attempts before first win; share of sessions in voice vs tap.
- **Risks:** S1 changes physics — re-run the planner on all 36 levels + daily seeds; keep daily fairness (same physics
  for everyone).
- **Must not change:** audio analysed locally only, never recorded or uploaded; mic requested only after the player
  chooses voice; game fully playable in tap mode.

### 4.5 Satisfying Wash 3D

**What I played.** Title → Play Job 1 (Rubber Duck) → sprayed by holding and dragging the mouse over the duck, plus
right-drag to spin. Because software rendering ran at a few frames per second, 70 s of spraying cleaned only ~5%
(`desk-03-after-70s.png`), so I finished the job with `debugCleanAll()` to see the completion flow (orbit reveal,
before/after slider, 3 stars, +40 coins, "▶ Watch ad: 2× coins", Next job — `desk-07-result.png`).

**First 60 seconds.** Strong: the title shows a half-clean duck (the promise in one image, `desk-00-title.png`), Play
goes straight into the job with "Hold & drag to spray!". The **"▶ Watch ad: turbo nozzle for this job" pill sits at the
top of the HUD from the first second** of job 1 (X4).

**What makes a player leave.** Not measurable here (pacing). Structurally: coins only buy 4 upgrades, so after a few
jobs coins stop meaning anything; 23 jobs then the content ends; cleaned objects disappear after the result screen —
the satisfying "after" isn't kept anywhere.

**Day-2 / day-7 gaps.** Daily (seeded object + dirt) and Speed Wash exist, with boards and a streak. Missing: a
collection, a coin sink, new objects.

**Bugs / issues.** None functional. X1 label ("Daily new in 12h 51m"), X4 turbo pill.

| # | Feature | Design | Impact | Effort | Priority |
|---|---|---|---|---|---|
| W1 | **Clean shelf (collection)** | Every finished object goes onto a shelf in the backyard scene with its stars; theme sets (toys, garden, vehicles, kitchen…) give a nozzle skin or water colour. Title shows "Shelf 7/23". | 4 | M | 8 |
| W2 | **Cheap content cadence: object variants** | Seeded variants of existing objects (paint pattern, colour, dirt recipe: mud/moss/rust/soot mix) as "Daily Mystery Grime" and 2 "New this week" jobs each Monday. No new geometry needed. | 4 | M | 8 |
| W3 | **Coin sinks** | Cosmetic nozzles, water/foam colours, backyard decor that persists (fence, lights, gnome). Prices so a new item is reachable every 2–3 jobs. | 3 | M | 6 |
| W4 | **Turbo offer moves to the job card** | "Start this job with turbo ▶" before spraying starts; nothing ad-related while spraying. | 2 | S | 6 |
| W5 | **Relax mode** | Endless random objects, no timer, no score, music on — for ASMR players who don't care about Speed Wash. | 3 | S | 9 |

- **Measure:** jobs per session; share of returning players who open the shelf; coins spent per session.
- **Risks:** atlas/texture memory if the shelf shows many objects — show baked low-poly thumbnails, not live dirt
  materials. Budget 67 KB of 90 KB.
- **Must not change:** Speed Wash fairness ("same kit for everyone"); no ads during spraying.

### 4.6 Snow Globe Village

**What I played.** Title → Play → named the village ("Let it snow!") → tapped the star to collect cheer (tutorial) →
Build → Red Cottage → tapped a glowing spot (placed) → Shake → Advent calendar → opened Door 1 (+26 cheer)
(`desk-03-tut.png`, `desk-07-built.png`, `desk-10-advent-open.png`). Some HUD buttons had to be triggered with a DOM
click because the page was too slow for Playwright's pointer actionability checks; the canvas taps were real clicks.

**First 60 seconds.** Lovely and clear: naming the village creates ownership, the tutorial hand ("Tap the star to
collect cheer", then "Shake the globe!") guides each step, and the first cottage is affordable immediately. The left
rail is four **unlabelled icons** (calendar, flag, snowflake, trophy).

**What makes a player leave.** The advent gift is **just currency** (+26 cheer) — no unique item, so opening a door
doesn't change the globe. An **interstitial follows the advent gift** (`Ads.interstitial('advent')` in the README) and
another follows level-up "Continue": both are reward moments.

**Day-2 / day-7 gaps.** The advent calendar is the right mechanic at exactly the right time (today is 9 Dec; Dec
catch-up allows up to today's date). But the whole game is Christmas-themed, so **relevance drops sharply after
1 January** unless the globe changes with the seasons. Offline production, 12 season goals and the Snowflake Catch
daily exist.

**Bugs / issues.** None functional. X1 label, X3 local vs UTC reset clocks, X4 (2× Cheer in the main HUD).

| # | Feature | Design | Impact | Effort | Priority |
|---|---|---|---|---|---|
| G1 | **Advent doors give exclusive decorations** (time-critical) | Each door gives cheer **plus** one of 24 small decorations (garland, sled, carolers, snow-angel, …); golden doors 6/12/18/24 give animated pieces. Shown as "Advent 2026: 3/24" collection. Missed doors stay catch-up-able in December. **Only worth doing if it can ship by ~15 Dec**; otherwise plan it for Dec 2027. | 5 | M | 10 |
| G2 | **Year-round seasons** | Monthly theme pack: Jan "Winter Lights", Feb "Lantern Festival / Valentine", Mar "Thaw" (snow turns to blossoms inside the globe)… each = palette + 3 items + 3 season goals. The globe keeps the player's village; only the "weather" and new items change. | 4 | L | 4 |
| G3 | **Ad placement fix** | Move the post-gift interstitial to the *next* natural break (closing the advent panel later, or none); keep "2× Cheer" in a side panel instead of the main action row. | 2 | S | 6 |
| G4 | **Labelled rail + streak calendar** | Labels under rail icons on desktop, tooltips on touch; a 7-day visit calendar (day 7 = special item) via the shared kit, using **one** reset clock (UTC, shown as local time). | 3 | S | 9 |
| G5 | **Globe postcard share** | Photo mode → "Send a postcard" image + text `Frostvale, Lv 4 · 14 decorations` (no server; `navigator.share` / download). | 2 | S | 6 |

- **Measure:** advent doors opened per player; D7 for players who joined in December vs January (seasonal cliff).
- **Risks:** G1 adds 24 models to a 73 KB game near its 90 KB budget — make them parametric variants of existing parts.
  Don't promise events that aren't built (website copy).
- **Must not change:** offline cap; advent catch-up honesty; no ad gating of doors.

### 4.7 Purrfect Cat Café

**What I played.** Title → Play → How-to-play modal → OK → tapped the coffee station, counter, queue and the cat for
~2.5 minutes → opened Menu (upgrades) and Missions (`desk-03-play2.png`, `desk-05-after-2min.png`, `desk-07-missions.png`).
The economy runs on clamped frame time, so my headless session served only 1 customer — not representative of real
pacing; the spawn formula suggests a customer roughly every 5 s on a real device.

**First 60 seconds.** The game opens with a **6-point text "How to play" modal** before anything happens
(`desk-01-start.png`), against "land new users in gameplay immediately". Behind it the café is framed off-centre with a
large empty terrace and roof filling half the screen. Then the player waits for the first customer with nothing
pointing at what to tap.

**What makes a player leave.** Slow, unguided start; the first upgrade costs 8 coins at 2 coins per coffee
(`desk-06-menu-panel.png`), which is fine once customers flow, but the player is not told that this is the goal.

**Day-2 / day-7 gaps.** Strong idle bones: offline earnings with a "While you were away" modal, 3 daily missions with
a countdown (`desk-07-missions.png`), Daily Rush Hour, expansions, branches (prestige). Missing: a reason to care about
individual cats (12 breeds), a daily "visitor", seasonal menu items.

**Bugs / issues.** No functional bugs. FTUE text wall; framing.

| # | Feature | Design | Impact | Effort | Priority |
|---|---|---|---|---|---|
| K1 | **Guided first 90 seconds** | Remove the modal on first launch. First customer arrives at 2 s; hand points at the order bubble ("Tap to brew faster"), then at the cat ("Pet <cat name> for tips"), then at Menu when coins ≥ 8 ("Upgrade your coffee machine"). Camera starts centred on counter + tables. How-to-play stays in the menu. | 4 | S | 12 |
| K2 | **Cat bonds + daily stray visitor** | Each cat has 5 friendship levels from petting/serving near it (level 3 = outfit, level 5 = photo card). Once a day a seeded stray visits; serve 5 orders while it's there to adopt it (12 breeds + seasonal strays). | 4 | M | 8 |
| K3 | **Return gift + mission streak** | Shared streak kit: first visit of the day gives a small gift; completing all 3 missions 3 / 7 days in a row gives decor. Offline-earnings modal adds "Your cats missed you — <cat name> is napping on the sofa". | 3 | S | 9 |
| K4 | **Seasonal menu** | Monthly limited treat (e.g. winter cocoa skin on the coffee station) + 2 limited decor items; sets the event cadence shared with Snow Globe. | 3 | M | 6 |
| K5 | **Visible next milestone** | HUD line under the rank chip: "Silver café at 50K worth" with a bar. | 2 | S | 6 |

- **Measure:** time to first upgrade; share of new players who reach the Garden Terrace in session 1; return within
  24 h after an offline-earnings modal.
- **Risks:** idle economies are easy to break — model K2/K3 rewards with `tick(sec)` in tests before shipping.
  Budget 73 KB of 90 KB (compacted).
- **Must not change:** offline caps as stated (2–6 h); no forced ads; rewarded "instant upgrade" stays a shortcut,
  never the only path.

---

## 5. Cross-game TOP 10 (priority order)

| Rank | Item | Games | Why (retention logic) | Effort |
|---|---|---|---|---|
| 1 | **Shared daily-loop kit** (`_shared/daily.js`, new file): one UTC reset shown in local time; clear daily label ("Today's challenge · 13h left" / "✓ done · next in 13h"); forgiving streak (any completed play counts, 1 freeze per 7 days, max 2); day 3/7/14/30 cosmetic rewards per game; emoji share line. | all 7 (jam builds excluded until results) | Fixes X1–X3 everywhere at once. Daily hooks are CrazyGames' own D1 advice; Duolingo measured gains from both the streak and streak freezes; broken streaks feel like punishment. | M (kit) + S per game |
| 2 | **"Next goal" on every result screen** (progress bar to next unlock + tomorrow's countdown + streak state). | all 7 | The session end is when players decide to come back; today it shows score only (X6). Visible progression is CrazyGames' first D1 tip. | S per game |
| 3 | **Shout Hop tap-mode rework** (S1). | shout-hop | The non-voice path is the main game for most players, and the charge-while-walking mechanic fights the player. | M |
| 4 | **Snow Globe advent exclusives** (G1) — only if it can ship by ~15 Dec; else move to the 2027 plan. | snow-globe | The one time-critical item: advent check-ins are a proven holiday format, and a unique item per door turns a currency drip into a collection. | M |
| 5 | **Cat Café guided FTUE** (K1). | cat-cafe | The only game that opens on a text wall; idle games depend on session 1 reaching the first upgrade. | S |
| 6 | **Lanternfall first-run flow + meta bar** (L1 + L2), website/CG/itch builds only. | lanternfall | Stops newcomers from burning the one ranked try; makes class XP visible. Also relevant to the pending CrazyGames review. | S |
| 7 | **Rewarded/ad placement clean-up** (X4, X5): no ad buttons during active play; never midgame ad + rewarded keep-playing on the same screen; revive not offered on every death. | camo-critter, wash-3d, snow-globe, cat-cafe, lanternfall, shout-hop | Compliance with the quoted CrazyGames rules; calmer first minute. | S |
| 8 | **One collection per game** (start with Wash shelf W1, Postcard continent sets P1, Camo stickers C3; then Cat bonds K2, Lantern Codex L5). | all | Collections are now in most top-grossing mobile games and give a multi-day goal; GameRefinery's checklist maps directly to album + set rewards. | M each |
| 9 | **CrazyGames cloud save** (SDK Data module, tick "Progress Save" at submission) + **measurement plan** (§6). | all CG builds | "Save player progress" is in CrazyGames' D1 advice; cross-device saves protect long-term players. Without measurement none of this can be judged. | M |
| 10 | **Content cadence calendar**: weekly seeded remix (Camo C4, Wash W2, Postcard P4) + monthly seasonal theme (Snow Globe G2, Cat Café K4), all generated from existing assets. | 5 games | 90% of top-grossing mobile games run seasonal events; cheap variants keep "new this week" true and make the website's "seasonal events" promise honest. | M–L |

Also worth doing (outside the top 10): a **website "Today on CozyPlay" strip** on the home page that lists each game's
daily with ✓/streak, read from the same-origin `localStorage` keys (`cozyplay.<slug>`) — website only, no server, M.
The small Postcard Planet fixes (P2) are S and should ride along with any Postcard update.

**Suggested order**: week 1 → items 7, 5, 6, 2 (all S, low risk); week 2 → item 1 kit + per-game hook-ups, item 3;
then 8, 9, 10. Item 4 only if approved immediately.

---

## 6. Measurement plan (needs owner decision on telemetry)

1. **CrazyGames builds:** use the portal's own metrics (average play time, D1 retention, conversion, CTR) per release;
   compare against the stated "strong" ranges (10+ min, 10–15% D1, 80%+ conversion). No code needed.
2. **Website, no new data:** the leaderboard already stores (game, board, random player ID, day) for nicknamed
   players. A read-only admin query can count distinct player IDs per game per day and how many return on day+1 / day+7.
   Biased (only nicknamed players) but free and covered by the current privacy policy.
3. **Website, optional new data:** an anonymous daily "played" ping (game, UTC day, random ID, no nickname) would give
   real D1/D7. This **requires** a privacy-policy update, the in-game IP notice, and respects the Cloudflare free tier
   (100k Function requests/day; one ping per player per game per day). Never in jam builds (OpenGame: analytics should
   use the SDK's events).
4. Per-feature success metrics are listed in each game section. Run A/B only where traffic allows; otherwise compare
   7-day windows before/after a release.

---

## 7. What I could not verify

- Real pacing and difficulty: job length in Wash 3D, seek length in Camo Critter, Cat Café earning rate, how quickly a
  human learns Shout Hop tap mode (headless frame rate was too low; machine shared with other test runs).
- Voice mode in Shout Hop (no microphone in headless) and whether CrazyGames' iframe allows the microphone.
- Phones: I did not re-test 390x844; see the acceptance review sheets.
- Live services: leaderboards, ranks/percentiles, Postcard Planet uploads/community, ad fill. All were mocked/blocked.
- Whether the CrazyGames adapter turns the `run-end` / `retry` interstitials into midgame ads (X5) — confirm in the
  CrazyGames QA tool before the Lanternfall review completes.
- Actual retention numbers for any CozyPlay game: none exist yet (no analytics).
- OpenGame's post-results update policy beyond the quoted rules (e.g. whether a v2 can be pushed to the OpenGame page
  during the one-year period, and how "substantially different" is judged).
