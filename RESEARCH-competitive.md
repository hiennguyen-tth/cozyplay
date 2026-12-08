# CozyPlay: competitive and RPG game research (as of 2026-12-07)

Scope: browser-first competitive, RPG, roguelite, auto-battler, .io and async-PvP formats; what runs on
Cloudflare's free tier; 3 original concepts; cash-prize jams, Dec 2026 to Feb 2027.
Excluded because they overlap with existing CozyPlay games: hide-and-seek camouflage, voice jumper,
cleaning, snow-globe builder, cat-café idle.

---

## 1. What is trending

### Steam / PC (2026)
- Roguelikes are the breakout genre of 2026. Alinea estimates ~$500M gross on Steam in roughly H1 2026.
  Slay the Spire 2 has sold 6.5M on Steam and Mewgenics 1.8M.
  (https://tech4gamers.com/roguelikes-steam-500m-2026/,
  https://rogueliker.com/slay-the-spire-2-500000-concurrent-players/)
- **Guildrun** (Leyline) is a PvE roguelike auto-battler, "a roguelike spin on PvE autobattlers".
  It deliberately has no PvP. Its demo passed 275k players in ~10 days, with a median playtime of 3h55m,
  25% of players over 10h, and ~230k wishlists. It reached #1 on GameDiscoverCo's unreleased-demo chart.
  The developer says dropping PvP removed technical complexity, player-count scaling problems and toxicity.
  (https://newsletter.gamediscover.co/p/how-guildrun-genre-mashed-its-way)
- Async auto-battlers (Backpack Battles, Super Auto Pets) are the proven browser-friendly competitive
  format. You fight another player's saved build rather than the player, so there is no waiting and no
  live netcode. In Backpack Battles, 10 wins completes a run, and players can keep going to risk ranking
  points.
  (https://www.pcgamer.com/games/strategy/from-competitive-inventory-rearranging-with-cheese-eating-slimes-to-roguelike-pokemon-combat-the-autobattler-genre-is-more-alive-than-everand-theres-never-been-a-better-time-to-jump-in)
- Itch.io's HTML5 browse page currently shows a "chaotic autobattler roguelike" and a "roguelike
  minesweeper adventure" near the top. Roguelike hybrids are spreading to web jams too.
  (https://itch.io/games/html5)

### Web portals
- **CrazyGames** now has a dedicated **Leaderboards** hub and a "Deep progress" homepage shelf.
  Games currently on the leaderboard hub include Smash Karts, FrontWars.io, Space Waves, Hexa Stack,
  Mage Castle Idle Defense and Hazmob FPS.
  (https://www.crazygames.com/, https://www.crazygames.com/leaderboards)
  The leaderboard SDK is invite-only and allows one leaderboard per game. Seasons run Monday to Monday
  and reset at 09:00 UTC. Rankings are global, by country and among friends, with trophies for the top 3
  and the top 1/5/10%. Scores can be submitted server-side through the API with server validation, and
  suspicious scores are flagged.
  (https://docs.crazygames.com/sdk/leaderboards/)
  Implication: build CozyPlay's own weekly season with the same shape, so a CrazyGames port is cheap later.
- **Poki** picks for November 2026 lean toward .io sandbox and multiplayer titles (MineFun.io, Vectaria.io,
  Blast Buddies), plus strategy (Anthill Wars) and fighting (Karate Fighter).
  (https://bolnews.com/technology/9-addictive-poki-games-bringing-big-fun-this-november-2026)
  Poki 2025: 625M players and 11.1B gameplays; 1,018 games passed 1M plays.
  (https://poki.com/blog/2025-at-poki-a-year-in-review)
  Realtime .io games need live servers, so they are not a fit for us (see section 2).

### Mobile (Sensor Tower, Oct 2026)
- Top revenue: ROBLOX, Honor of Kings, Gossip Harbor, Royal Match, Whiteout Survival.
  Casual puzzle games dominate downloads.
- Live-ops events (Halloween, anniversaries) drove revenue. Newer hits grew through "accessible,
  easy-to-try gameplay".
  (https://sensortower.com/blog/top-10-worldwide-mobile-games-by-revenue-and-downloads-in-october-2026)
- Takeaway: short sessions, seasonal events and a visible progression meter. RPG depth comes from the
  meta layer, not from long sessions.

### Mechanics that drive retention
- **Daily seeded runs.** Everyone plays the same seed for 24h, which makes the leaderboard feel fair and
  gives players a reason to return "day in and day out". Caveblazers allows one run per day, which makes
  players value their lives. Dead Cells and OlliOlli allow unlimited practice and keep the best score or
  one official attempt. Rupeck had a working daily mode after one weekend. Motion-Twin reports about 7k
  daily runs per day. (https://gamedeveloper.com/design/the-24-hour-ticket-examining-daily-runs-)
- **Weekly seasons with tiered trophies** (top 1/5/10%) give mid-skill players something to chase, as in
  the CrazyGames model above.
- **Async duels and ghosts.** Fighting saved builds or replays gives a PvP feel at single-player cost
  (Backpack Battles, PC Gamer link above).
- **Frequent balance updates** driven by win and pick rates kept Guildrun's community alive (GameDiscoverCo).

---

## 2. Technical feasibility on Cloudflare's free tier

### Hard limits (official docs)
| Resource | Free limit | Source |
|---|---|---|
| Pages Functions and Workers requests | **100,000/day**, shared, reset 00:00 UTC; over the limit returns Error 1027 | https://developers.cloudflare.com/pages/functions/pricing , https://developers.cloudflare.com/workers/platform/limits/ |
| Static asset requests | **free and unlimited** (anything that doesn't invoke a Function) | same pricing page |
| Worker CPU time | **10 ms per request**; 128 MB memory; 50 subrequests | workers/platform/limits |
| Cache API | available on Free | workers/platform/limits |
| D1 rows read | **5,000,000/day** | https://developers.cloudflare.com/d1/platform/pricing/ |
| D1 rows written | **100,000/day** | same |
| D1 storage | 5 GB total; 10 databases | same |
| Enforcement | Since **2026-09-01**, D1 queries **fail** after the daily limit until midnight UTC | https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/ |

### Rough budget
If a player makes about 8 Function calls a day (start run, fetch 3 to 5 opponents, submit, view
leaderboard), CozyPlay can handle **about 10k DAU** before hitting the request cap. Writes (about 3 per
player per day) allow about 30k DAU. Reads stay fine only if every query is indexed (no full scans).
**The request cap is the binding constraint, so it should drive the design.**

### Patterns that fit
1. **Daily seed with no request.** Derive the seed client-side as `hash(gameId + UTC date)`. The only
   server call is the final score submit.
2. **Async PvP against snapshots.** On each submit, store the player's build JSON (1 row, about 1 KB) in a
   `(game, rating_bucket, round)` index. Fetch opponents with `WHERE bucket=? AND round=? LIMIT 5`, using
   a random offset or a random id range. Batch several opponents per request.
3. **Deterministic simulation for anti-cheat.** Combat is a pure function of (seed, buildA, buildB).
   The client shows it, and the server can re-run it cheaply for top-100 claims only. Keep the simulation
   well under 10 ms CPU: integer maths, at most about 200 ticks, no Three.js on the server.
4. **Ghost races.** Store compressed input streams (delta-encoded, about 2 to 10 KB) only for the top N
   per track. Everyone else gets a score row.
5. **Cached leaderboards.** Cache top-100 JSON for 60 s with the Cache API (cache hits still count as
   requests, but they save D1 reads). Better: precompute `/lb/today.json` and serve it as a static asset.
   Static assets can't be rewritten at runtime on Pages, so this needs a nightly Pages rebuild or another
   regeneration step. The simpler option is to accept the request cost and use a long client-side cache.
6. **Turn-based async duels by polling** (correspondence style) are possible but expensive in requests.
   Poll at most once every 30 to 60 s while the tab is visible, and stop polling when the tab is hidden.
   Treat this as a stretch goal.
7. **Avoid realtime .io, WebSocket rooms and Durable Objects.** The Workers limits page doesn't confirm
   Durable Objects are on the free plan, and live rooms scale badly on 100k requests/day.

---

## 3. Three original concepts (ranked by expected traction vs. build effort)

### #1 Burrow Brawlers: async auto-battler roguelite
Traction: high. Effort: medium (about 4 to 6 weeks solo).
- **Hook:** "Pack your burrow with critters and trinkets. Their neighbours power each other up. Then
  battle the burrows other players built."
- **Core loop:** each round, shop 5 offers (critters, trinkets) on a 5x4 burrow grid. Adjacency gives
  synergies (for example, glow-mushroom buffs neighbouring moles). An auto-fight of about 20 s runs
  against an opponent, then the player rearranges, rerolls and repeats. 10 wins earns a Crown, 3 losses
  ends the run.
- **Competitive layer:** every opponent is another player's saved build at the same round and rating
  bucket (pattern 2). A weekly season ladder (Monday to Monday) awards Gold/Silver/Bronze/top-10% trophies.
  "Hall of Crowns" shows the winning burrows, and any of them can be challenged.
- **RPG/progression:** the Den Level meta-XP unlocks new critter families and starting trinkets.
  Each critter levels with use and gains cosmetic hats. A collection log is included.
- **Why now:** the 2026 roguelike boom (Slay the Spire 2, Mewgenics, $500M on Steam). Guildrun's
  auto-battler demo hit 275k+ players with a 3h55m median playtime. Async auto-battlers are the
  established format for PvP without servers (Backpack Battles). Sources are in section 1.
- **Three.js angle:** a tilted diorama burrow, a cute critter bounce attack and a juicy merge FX.
  This stands out against the 2D UIs common in auto-battlers.
- **Rewarded ads (opt-in):** "Watch an ad: 1 free reroll", once per round at most; "Revive with
  1 life after the 3rd loss", once per run; "Double Den XP for this run" at run end.
  Interstitials go only between runs.

### #2 Lanternfall Daily: one-seed-a-day dungeon roguelite
Traction: medium-high. Effort: low (about 2 to 3 weeks; reuse a voxel/low-poly kit).
- **Hook:** "One dungeon. Everyone gets the same one today. One ranked descent, then see how the world
  did."
- **Core loop:** a turn-based grid crawler. Each move is a turn, which keeps it deterministic and
  mobile-friendly. There are 8 floors, a relic pick every floor and a boss on floor 8.
  A run takes 5 to 10 minutes.
- **Competitive layer:** the daily seed is computed client-side (no request). Unlimited practice is
  allowed, with one **ranked** attempt per day (the Caveblazers and OlliOlli model). The submit includes
  the input log so the server can re-validate top entries. Leaderboards are daily, weekly and
  per-country. Players can replay the #1 run as a ghost on today's map. A streak counter is included.
- **RPG/progression:** 4 classes, each with a level track that unlocks perks for practice and ranked
  play alike. Ranked keeps class power capped or normalised for fairness. There is also a cosmetic
  lantern collection.
- **Why now:** daily runs are a cheap retention lever proven by Spelunky, Dead Cells and Isaac (Game
  Developer link). CrazyGames is pushing leaderboards and "Deep progress" shelves. The roguelike boom
  applies here too.
- **Rewarded ads (opt-in):** "Watch an ad: reveal today's floor-1 map in practice mode"; "+1 practice
  continue"; "Unlock a cosmetic lantern trial for 24 h". **No ad ever affects the ranked run** (fairness
  plus policy).

### #3 Glidewing Cup: ghost time-trial glider racing
Traction: medium. Effort: low-medium (about 3 to 4 weeks).
- **Hook:** "Ride thermals through floating islands and race the ghosts of the world's fastest flyers."
- **Core loop:** short 3D glide tracks of 45 to 90 s with rings, updrafts and boost feathers. Players
  retry instantly, chase medals (bronze to dev time) and unlock the next track.
- **Competitive layer:** a weekly Cup of 5 tracks, with a fresh procedural track every week from a
  seeded spline. Each track has a leaderboard. The player races the ghost **just above their rank**
  (pattern 4), which is a strong one-more-try loop. Friends can share a challenge link with their ghost
  embedded.
- **RPG/progression:** the pilot levels up and earns glider parts (handling, glide ratio, boost) for
  free-play tracks. Cup tracks use a **standard glider** for fairness. Cosmetic trails are included.
- **Why now:** time-trial and score-chase games like Space Waves and Smash Karts sit on the CrazyGames
  leaderboard hub. Three.js can carry the visuals. Inputs are small, so ghosts are cheap to store.
- **Rewarded ads (opt-in):** "Watch an ad to try a premium glider skin for 3 races"; "Unlock the top-10
  ghost for practice"; "Double part drops this session". Interstitials go between Cup tracks only, never
  mid-run.

**Stretch idea (not ranked):** a turn-based async card duel ("letters" style) with friend links and
polling (pattern 6). It fits the RPG brief but costs the most requests and needs the most UX work for
timeouts.

### AdSense policy guardrails (apply to all three)
- Use the H5 Games Ads Ad Placement API, `adBreak({type:'reward'})`. Show the reward prompt only in
  `beforeReward(showAdFn)` and call `showAdFn()` only on the player's click. Grant the reward **only in
  `adViewed()`**. `adDismissed()` gives no reward.
  (https://developers.google.com/ad-placement/apis)
- Interstitials go at natural transitions (between levels or screens). Never place them right after
  another full-screen ad, during continuous play, after every interaction, or where they block
  navigation.
  (https://support.google.com/adsense/answer/9959170?hl=en ; best-practice infographic:
  https://services.google.com/fh/files/helpcenter/h5_games_policy_best_practices_infographic.pdf)
- Never write "click the ad" and never tie rewards to clicks. Rewards must be for *watching* an ad the
  player opted into. Keep ranked fairness independent of ads.

---

## 4. Game jams and competitions with CASH prizes (Dec 2026 to Feb 2027)

Honest finding: cash-prize web jams **open in Jan to Feb 2027** are scarce. Most January jams
(Global Game Jam, Pixel Forge, Glam Jam, Union Made) have no cash prizes. The cash ones cluster in
December.

| # | Name | Dates | Prize | Web games? | New-content / AI rules | URL |
|---|---|---|---|---|---|---|
| 1 | **OpenGame Game Jam #1** | Nov 17 to **Dec 18, 2026** (11:59pm PT); results Dec 30; Chroma cross-submit by Jan 7, 2027 | **$100,000 cash**: Best Overall $25k/$17.5k/$7.5k, plus 10 genre tracks of $5k each; one cash prize per game | **Web only**: static HTML5/WebGL/WASM build, desktop browser, no login | Must be made during the jam; no remakes or reskins of your own earlier games; libraries and asset packs OK. AI assets allowed, but "no one-shot generations"; no API keys in the build | https://opengame.io/jam |
| 2 | **Reddit Game of the Day Hackathon 2026** (Devpost) | Nov 11 to **Dec 8, 2026, 6pm PST** (tomorrow); winners Dec 17 | **$35,000** total: Best Daily Game $15k, Best Ported Daily Game $6k, 10 honourable mentions of $1k, and more | Devvit Web interactive posts; **Three.js supported**. A "ported" category exists, so an existing daily game could qualify | New daily game, or port per category; AI rules not stated on the summary page | https://internshala.com/competitions/?p=13585 (Devpost-hosted); background: https://phaser.io/news/2026/06/reddit-and-phaser-launch-a-40-000-game-dev-hackathon |
| 3 | **Tripothon S1.5 Game Jam: Chapter Zero** (Tripo AI) | Search listing mentions GDC 2027; **verify dates** | Listing title: "**$10,000+ Cash Prize + GDC 2027**" | Unverified (itch page didn't load for me) | Probably requires or encourages the Tripo AI 3D tool; verify | https://itch.io/jam/tripo-game-jam-chapter-zero |
| 4 | **GFF AWARD 2027** (Fukuoka Game Contest), Game Software category | Deadline **Jan 6, 2027** | Grand Prize **¥300,000**; Excellence ¥50,000 | Not stated | Aimed at students and amateur creators (check eligibility for a commercial portal; probably Japan-focused) | listed at https://devgrantsdaily.com/type/hackathon/ |
| 5 | **Base44 x Nitro Web Game Contest** (for reference; **closed Dec 3**) | Nov 5 to Dec 3, 2026 | $65,000 | Browser, no login | Must be built with Base44 (AI app builder) | https://www.exchangewire.com/blog/2026/11/05/overwolfs-nitro-base44-launch-65k-contest-for-web-games-built-with-ai/ |

Non-cash jams in the window, useful for exposure:
- **Global Game Jam 2027**, Jan 23 to 25 (https://www.pocketgamer.biz/events/global-game-jam-2027/)
- **Pixel Forge Mega Jam**, Jan 16 to 26, 2027: Fly.io credits of $500/$300/$200, browser builds
  recommended, **no generative AI** (https://itch.io/jam/pixel-forge-mega-jam)
- **Glam Jam III**, Dec 31 to Jan 31: web-playable only, **no AI** (https://itch.io/jam/glam-jam-iii)
- **Brackeys Jam**, Feb 14 to 21, 2027 (https://itch.io/jam/brackeys-17)

Watch for these after the window: Cursor **Vibe Jam** ran in April 2026 with $50k+ in prizes. It
required web-only, no login, at least 90% AI-written code and Three.js recommended, so it is a strong
fit if a 2027 edition runs (https://vibejam.com/). **Gamedev.js Jam** runs every April and has sponsor
challenges (https://itch.io/jam/gamedevjs-2026).

**AI-use caution:** many itch jams ban generative AI (Pixel Forge, Glam Jam, Union Made, Bigmode).
If CozyPlay's pipeline uses AI code or assets, target OpenGame, Vibe Jam-style events, or check each
jam's rules before entering.

---

## 5. Recommendation
1. Build **Lanternfall Daily** first (lowest effort). It sets up the shared backend pieces: daily seed,
   input-log validation, leaderboards and a weekly season table in D1.
2. Then build **Burrow Brawlers** on the same backend (snapshot table plus opponent fetch). It has the
   highest ceiling.
3. Keep every API call batched and cached. Plan for 100k requests/day as the ceiling, and upgrade to
   Workers Paid if DAU passes about 8k.
