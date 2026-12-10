# CozyPlay: RPG, exploration and other genres, market research and concepts (2026-12-09)

Status: **ideation only, nothing built**. The owner must approve a concept before any build starts.
Companion to `RESEARCH-competitive.md` (2026-12-07), which already covers async auto-battlers, daily runs and
Cloudflare free-tier limits. This document does not repeat those points.

Avoid-list (existing or in progress): Lanternfall Daily (turn-based daily dungeon roguelite), Postcard Planet
(real-world landmarks, globe, passport stamps, photo mode), Camo Critter (camouflage hide-and-seek), Shout Hop
(voice platformer), Satisfying Wash 3D (cleaning/reveal), Snow Globe Village (builder), Purrfect Cat Café (idle
tycoon), Hushlight (first-person puzzle-horror), Gift-Wrap the Moon (absurd-scale incremental), One Yank Dinner
(tablecloth physics toy). Also already proposed but not built: Burrow Brawlers (async critter auto-battler) and
Glidewing Cup (ghost glider racing).

## 0. Method and source limits
- Sources: CrazyGames category, hot and game pages; Poki popular and adventure pages; Poki's 2026 State of Web
  Gaming report; CrazyGames developer docs; trade press (PocketGamer.biz, PC Gamer, Outlook Respawn, G2A News,
  GIGAZINE, web.dev).
- **itch.io is blocked** from this workspace's shell (the proxy returns HTTP 403). WebFetch read some itch listing
  pages, but it returned only taglines and genres, not titles. Some top-rated RPG pages failed with a client error.
  The itch findings below are therefore tagline-level only.
- Ratings and vote counts are as shown on each CrazyGames page when fetched (early December 2026). CrazyGames shows
  no play counts, so popularity is inferred from list position, vote volume and "hot" status. Nothing below is an
  estimate of mine unless it is labelled as one.

---

## 1. Market findings

### 1.1 The web audience is huge but casual. Depth has to sit behind a 5-second hook.
- CrazyGames analysed 1.74B sessions and 862M hours (May 2025 to May 2026). Hypercasual and puzzle games dominate
  playtime. Outlook Respawn reports 78.8% hypercasual, 20.6% puzzle, and about 0.5% for all other genres.
  PocketGamer.biz phrases the same study more carefully: hypercasual held the #1 spot for 79% of the year. The
  average session is about 30 minutes, weekday traffic is 22% above weekends, and traffic peaks at 1pm ET.
  Genres are not defined in the study, so "hypercasual" probably includes a lot.
  (https://www.pocketgamer.biz/report-hypercasual-and-puzzle-games-dominate-the-browser-gaming-space/ ,
  https://respawn.outlookindia.com/gaming/gaming-news/hypercasual-and-puzzle-titles-dominate-99-of-web-browser-gaming)
- Poki's 2026 report (US/UK sample, weekly web gamers) finds that the typical player plays several times a day,
  for 11 to 20 minutes, and tries 2 or 3 titles per session. 46% quit a mobile game over load time. 54% often play
  with friends or family. 51% have played a meme or trend-referencing web game. Poki reports 100M+ monthly players.
  (https://poki.com/blog/state-of-web-gaming-report-2026)
- CrazyGames' own success benchmarks: 10+ minutes of average playtime, **D1 retention of 10 to 15%**, 80%+
  visit-to-play conversion, load under 10 s, build under 20 MB. Since 23 Nov 2026, thumbnail click-through rate
  is also a KPI (top 20% of the category).
  (https://docs.crazygames.com/resources/basic-launch-metrics/)
  **Implication: the thumbnail and the first 5 seconds decide whether a game gets a chance. Retention design
  (daily goal, offline progress, collection) decides whether it gets promoted.**
- CrazyGames runs a "Deep & immersive" category ("games with depth and progression that players will want to
  master") (https://www.crazygames.com/gr/t/deep-immersive). That gives deeper RPG and exploration games a
  dedicated shelf instead of competing head-on with hypercasual.

### 1.2 What RPGs win on the web right now: simple input, build choices, meta-progression, daily and weekly hooks
| Title (portal) | Hook | Session and retention mechanics | Rating (votes) |
|---|---|---|---|
| **Claw Master** (CrazyGames #1 "most popular RPG") | Claw machine × roguelike dungeon crawler; one mouse button | Procedural runs, hero levels, equipment upgrades, ability builds; portrait | 8.9 (10,001), released Aug 2026 |
| **One-Path Dungeon** (CrazyGames top-5 RPG) | Auto-battle hero on a single path; you only pick 1 of 3 loot cards | Element set bonuses (2/4/6), merging, floor 50 then endless Abyss, soul gems for permanent upgrades, **Daily Dungeon, Weekly Challenge, Daily Quests, Mastery** | 9.2 (603), Oct 2026 |
| **Firestone – Idle Clicker Online RPG** (CrazyGames top-3 RPG and top-10 adventure) | Idle hero team in a fantasy world | Idle and offline progress, team building | n/a |
| **Fantasy Online 2** (top RPG and adventure) | 2D pixel MMORPG, group quests | Social and MMO persistence | 9.3 (9,025) |
| **HordeLoop** (survivors-like) | Auto-attack horde survival, pick 1 of 3 upgrades | Weapon evolutions, gold meta-upgrades, heroes; Ranked (1 life), Casual, Daily with streak | 8.9 (450), Jul 2026 |
| **Last Train: Iron Horde** (CrazyGames hot list) | FPS on rails defending a train from scrap robots | 16 waves, 4 acts, 1-of-3 cards, unlockable routes, weekly Endless leaderboard, cosmetics | 9.2 (2,513), Oct 2026 |
| **Tamingio** (hot list) | .io survival with creature taming | **180+ collectible pets**, evolutions, clans, dungeons | 9.3 (155), Dec 2026 |

Sources: https://www.crazygames.com/t/rpg , https://www.crazygames.com/game/claw-master ,
https://www.crazygames.com/game/one-path-dungeon , https://www.crazygames.com/game/fantasy-online-2 ,
https://www.crazygames.com/game/hordeloop , https://www.crazygames.com/game/last-train-iron-horde ,
https://www.crazygames.com/game/tamingio , https://www.crazygames.com/ua/hot

Pattern: **one-button or auto-combat plus "pick 1 of 3" plus permanent meta-upgrades plus a daily or weekly
mode**. The survivors-like space is saturated on CrazyGames (Shadow Survivors, Torch Survivors, Tower Core
Survivors, Nightfall Survivors, Mirage Survivors, Swarm Survivor, Idle Gun Survivor, among others, found through a
single search). Lanternfall already covers the daily dungeon.

### 1.3 What exploration and adventure games win: cozy, procedural, "just be there", or survival-crafting
- **Slow Roads** (procedural endless driving, no goals): over 1M players in its first 2 weeks and about 75,000 daily
  players for the free browser version. A Steam edition launched on 23 Sep 2026.
  (https://www.g2a.com/news/game-spotlights/slow-roads-the-viral-browser-game-where-you-just-drive-forever-launches-on-steam-today/)
  Its tech case study is directly relevant to procedural three.js. Most geometry is generated at runtime, the road
  midline is generated ahead and cached, there is high detail only near the road, and textures and audio can be
  generated client-side. 97% of loads finish within 10 s. (https://web.dev/case-studies/slow-roads)
- **Messenger** (Abeto, Sep 2025): a cozy 3D tiny-planet web game. You deliver letters for residents (5 job types),
  wander freely, see other players with 10 emotes and no chat, and customise an outfit. About 10 minutes long.
  Widely covered by the press as a viral hidden gem.
  (https://gigazine.net/gsc_news/en/20250929-messenger-browser-game , https://80.lv/articles/deliver-mail-on-tiny-colorful-planet-in-this-relaxing-web-game)
- **Driftwood Isles** (CrazyGames top-10 adventure): a 3D cozy survival-crafting game on tropical islands. Gather,
  craft, fish, build, then canoe to ship. "Your map is an old chart that fills in as you explore". The goal is to
  find 3 star-chart pieces. **9.5 (2,193 votes)**, Oct 2026, **desktop only**.
  (https://www.crazygames.com/game/driftwood-isles)
- **Rusty Roadtrip** (CrazyGames top-10 adventure): endless procedural desert drive with scavenging, survival stats,
  car parts and a distance record. **9.2 (2,253 votes)**, Dec 2026, Unity 6.
  (https://www.crazygames.com/game/rusty-roadtrip)
- CrazyGames' top adventure list (desktop) is Miami Rideout, SaltySeas.io, All Out, Silent Assassin,
  Fantasy Online 2, Firestone, Rusty Roadtrip, World Craft Dream Island, Driftwood Isles, Dead Land: Survival.
  (https://www.crazygames.com/t/adventure)
- Poki's adventure shelf is dominated by .io sandbox titles and simulator-style hits (MineFun.io, Vectaria.io,
  Steal a Brainrot, Escape From School). Its "top rated" are platformers and runners (Dadish, Subway Surfers,
  Apple Knight), and its featured RPGs are Swords and Sandals and Look, Your Loot!. (https://poki.com/en/adventure)
- itch.io HTML5 exploration tag (taglines only): "survive and tame an unknown planet in an incremental semi-idle
  game" (#1), "nonviolent creature-scanning metroidvania", "discover the remains of a fallen kingdom", "start a new
  life in the quiet Emerald Woods". New & popular HTML5 includes **two excavation and museum games** ("dig for
  fossils and build a museum", "museum owner simulator: excavate and display goods"), several incrementals and
  incremental RPGs ("incremental RPG with skilling, combat and achievements") and a "Y2K chip-collecting
  autobattler". (https://itch.io/games/html5/tag-exploration , https://itch.io/games/new-and-popular/html5)

### 1.4 Wider trends that support these directions
- "Cozy" is the fastest-growing Steam descriptor among games earning over $100k. It rose 675% from 2022 to 2025
  (0.4% to 3.1%), per a GameDiscoverCo analysis.
  (https://respawn.outlookindia.com/gaming/gaming-news/steam-vibe-shift-why-cozy-is-the-most-dominant-keyword-of-2026)
- Indie breakouts (500k+ units in 30 days) rose from 13 to 33 in Sep 2025 to Aug 2026, and 53% of all breakouts
  were non-sequels (Sensor Tower via PC Gamer). Named examples include Megabonk and Escape From Duckov.
  (https://www.pcgamer.com/gaming-industry/indies-and-non-sequels-have-exploded-in-the-last-year-and-its-not-all-friendslop/)
  Megabonk, a 3D survivors-like, sold 1M copies in two weeks.
  (https://www.pcgamer.com/games/roguelike/vampire-survivors-like-megabonk-makes-megabucks-selling-a-million-copies-in-2-weeks-and-currently-has-more-daily-players-than-borderlands-4-on-steam-ill-be-eating-spaghetti-with-extra-sauce-tonight)
- Roguelike boom: Slay the Spire 2 sold 6.5M and Mewgenics (a cat-breeding roguelike) sold 1.8M (see
  `RESEARCH-competitive.md`).
- Poki's "popular this week" list leans on physics comedy and ragdoll games (Ragdoll Hit, Kick The Buddy, Drive Mad,
  Don't Drop 'Em!) next to sims (Monkey Mart, My Perfect Hotel). (https://poki.com/en/popular)

### 1.5 Gaps nobody fills well (my reading of the above)
1. **Mobile-friendly 3D exploration with real goals.** Slow Roads and Messenger are beautiful but shallow or very
   short. Driftwood Isles has depth but is desktop only. Rusty Roadtrip is Unity, which is heavy. Nobody offers a
   seeded, light, touch-first 3D exploration game that has a daily goal and a collection.
2. **Cozy or non-combat RPG progression.** Web RPG hits are almost all fights or idle fights. A game where levelling
   comes from travelling, trading or restoring is rare on the portals.
3. **Procedural creature collection, single-player and gentle.** Tamingio shows the appetite for collecting (180+
   pets), but it is .io and PvP. Mewgenics shows breeding and genetics can carry a roguelike.
4. **Idle exploration.** Idle RPGs (Firestone) and endless procedural travel (Slow Roads) are both proven, but no web
   game combines offline progress with a continuously generated 3D journey you watch.
5. **Shareable artifacts.** Very few RPGs produce something worth sharing, such as a map, a creature or a caravan.
   Poki says 54% play with friends or family, and CrazyGames now measures CTR.

---

## 2. Concepts (12, all original; scores are 1 to 5, 5 = best)

Criteria: **Hook** = understood in 5 s; **Ret** = retention and progression depth; **Nov** = novelty against the
researched games; **GIF** = thumbnail and GIF appeal; **Feas** = feasibility for a tiny AI-assisted team with
procedural three.js (no art); **M+D** = works on mobile and desktop; **Ads** = fit for optional rewarded ads.

| # | Concept | Genre | One-line hook | Closest existing game | Hook | Ret | Nov | GIF | Feas | M+D | Ads | Total |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | **Inkfog Isles** | Exploration / cartography | Sail into fog; your map inks itself as you discover; today everyone maps the same island | Driftwood Isles (map fills in), Slow Roads (procedural), Carto (Steam) | 4 | 4 | 4 | 5 | 4 | 5 | 4 | **30** |
| 2 | **Snail Knight: The Long Way** | Idle exploration RPG | A tiny knight on a snail rides an endless 3D world, even while you're away | Firestone (idle RPG), Loop Hero, Idle Slayer | 5 | 5 | 4 | 4 | 4 | 5 | 5 | **32** |
| 3 | **Pack Mule** | Adventure / trading RPG + physics comedy | Stack the merchant's cargo on your donkey and don't drop it on the mountain road | Rusty Roadtrip, Death Stranding (stacking), Poki's ragdoll/"Don't Drop 'Em!" | 5 | 4 | 4 | 5 | 3 | 4 | 4 | **29** |
| 4 | **Bloomwalker** | Exploration / restoration RPG | A moss golem whose footsteps turn a grey wasteland green | Flower (thatgamecompany), Terra Nil, Lam Rimba (three.js forum) | 4 | 3 | 3 | 5 | 4 | 5 | 3 | 27 |
| 5 | **Brood & Bramble** | Breeding roguelite RPG | Raise generations of procedural critters; the fallen pass on their genes | Mewgenics, Tamingio (collecting) | 3 | 5 | 4 | 4 | 3 | 4 | 4 | 27 |
| 6 | **Field Notes: Skyballoon Safari** | Exploration / creature photo collection | Drift a balloon over a procedural valley and sketch creatures nobody has catalogued | Pokémon Snap, itch "creature-scanning metroidvania" | 4 | 4 | 4 | 4 | 3 | 5 | 4 | 28 |
| 7 | **Mimic!** | Monster-POV RPG | You are the treasure chest; lure adventurers, chomp, evolve into a mimic throne | Dungeon Keeper; partly overlaps Camo Critter (disguise) | 5 | 3 | 3 | 5 | 4 | 5 | 3 | 28 |
| 8 | **Spellsketch** | Action RPG with gesture casting | Draw runes with your finger to cast spells at a duelling wizard | Magic Touch: Wizard for Hire (Nitrome) | 4 | 3 | 2 | 3 | 4 | 4 | 3 | 23 |
| 9 | **Turtle Hearth** | Exploration / builder | Your village lives on a giant wandering sea turtle | The Wandering Village (Steam) | 4 | 4 | 2 | 5 | 3 | 4 | 3 | 25 |
| 10 | **Anvil Beat** | Rhythm + crafting RPG meta | Hammer on the beat to forge swords; heroes take them on quests and report back | Rhythm Heaven; mobile "forge" idlers | 4 | 3 | 4 | 4 | 4 | 5 | 4 | 28 |
| 11 | **Abyss Angler** | Fishing / collection | Lower a lantern line into a deep sea of glowing procedural fish | Cat Goes Fishing, Dave the Diver, Ridiculous Fishing | 4 | 4 | 2 | 4 | 4 | 5 | 4 | 27 |
| 12 | **Trapsmith** | Strategy / async dungeon builder | Build a trap dungeon; other players' ghost heroes try to loot it | Dungeon Keeper, Clash-style raids; close to Burrow Brawlers' async backend | 3 | 4 | 3 | 3 | 3 | 4 | 4 | 24 |

Notes on the less obvious scores:
- **Mimic!** has the best 5-second hook, but it overlaps Camo Critter's disguise fantasy and is hard to deepen past
  "lure, chomp, evolve". Keep it as a jam entry, not a flagship.
- **Spellsketch** is a known format (Magic Touch has been on web and mobile for years). Gesture recognition on touch
  is fiddly. Low novelty.
- **Turtle Hearth** is basically The Wandering Village in the browser. A great GIF, but low freshness.
- **Abyss Angler** is in a crowded genre (fishing). Procedural fish genomes are a twist, but not a new hook.
- **Anvil Beat** is the most original "other genre" pick. Rhythm feel on mobile browsers needs careful latency
  calibration (WebAudio scheduling), which adds risk.
- **Brood & Bramble** has the deepest retention, but it needs a lot of systems design and breeding UI. Its hook is
  slower to read. A strong second-wave candidate if Burrow Brawlers is not built, since both use critters.

---

## 3. Top 3 in detail (ranked)

### #1 Snail Knight: The Long Way (idle exploration RPG). Total 32
**Pitch.** "Sir Shelby is the slowest knight in the realm, so he never stops." A tiny armoured knight rides a
giant snail along an endless, procedurally generated 3D road through meadows, mushroom forests, salt flats and
night valleys. He travels while you watch and while you are away. You decide what happens at forks, inns and
encounters, and you gear him and the snail up for longer, stranger roads.

**Core loop (1 to 15 min sessions).**
1. Open the game, then a "While you were away" scroll shows distance travelled, loot, and a postcard-style snapshot
   of an event he met.
2. Spend: equip loot (lance, shell armour, lantern, saddlebags). Every item is visible on the 3D model.
3. Ride on. Encounters appear on the road as you watch: a bandit frog, a toll troll, a lost merchant, a shrine.
   Combat is **auto-resolved with one active choice** (Charge / Shell-up / Bribe). A tap during the snail's wind-up
   adds a "perfect timing" bonus for active players.
4. At forks, pick 1 of 2 or 3 routes with preview icons (danger, loot type, biome). This is a "Loop Hero lite"
   decision.
5. Reach an inn and unlock a camp upgrade.

**Progression and retention.**
- Knight level and skill tree, snail breed and shell upgrades (speed, carry, armour), gear rarity.
- **Atlas of Biomes**: collect the biomes, rare encounters and landmarks seen. The completion meter is the long goal.
- Offline progress, capped at 8 h, so a return visit always pays out (the idle-RPG lever behind Firestone).
- **Daily Road**: a seeded route everyone rides today, with a leaderboard on distance or treasure. Ties into the
  existing `LB.dailySeed()`. Plus a streak.
- Weekly "Pilgrimage" with a fixed destination and a cosmetic reward (shell paint, banner).

**Rewarded ads (optional).** "▶ Double the offline loot" on the return scroll; "▶ Snail espresso: 2× speed for
10 min"; "▶ Re-roll this fork's routes". Interstitial only on inn arrival (a natural break), rate-limited.
Nothing is pay-to-win on the Daily Road board: ad boosts are disabled in daily mode.

**What's new.** Idle RPGs on the portals are 2D menus with fights. Endless procedural roads (Slow Roads) have no
progression. This puts **a visible, continuous 3D journey** into an idle RPG, so what you equip and where you choose
to go change what you see. The snail-knight character is instantly readable and memeable (the old "snail vs.
knight" marginalia from medieval manuscripts is public domain cultural material).

**Closest competitors.** Firestone (idle hero RPG, CrazyGames top 3). Loop Hero (road and encounters, but 2D and
not idle). Idle Slayer. Slow Roads (endless procedural road, no game).

**Risks.**
- Idle games can feel passive in the first minute. The first 60 s must have a scripted encounter, a fork and an
  equip moment.
- Offline-time cheating (clock changes) is acceptable for single-player, but the Daily Road must be computed from
  the seed, not elapsed time.
- Content treadmill: biomes and encounters must be data-driven (procedural props plus parameter tables), so new
  ones are cheap.
- Visual monotony over long rides needs biome transitions, weather and day-night every few minutes.

**Rough scope (my estimate).** 3 to 4 weeks for one AI-assisted dev. Endless road and chunked terrain (Slow Roads
pattern: midline ahead, pooled chunks, instanced props), 5 biomes, about 20 encounter types, gear and skill tree,
offline calculator, daily road, LB and shared modules. Fits the 90 KB budget only if the encounter text is tight.
Getting a budget exception like Lanternfall's 140 KB may be simpler.

**Freshness: medium-high.** The ingredients are proven (idle RPG, endless road). The combination and the 3D
presentation are not on the portals as far as I could find.

---

### #2 Inkfog Isles (exploration / cartography). Total 30
**Pitch.** "Chart the uncharted." You are a young cartographer in a small boat. A procedurally generated archipelago
is hidden in fog. Wherever you sail or walk, the fog burns away, **and a parchment map draws itself in ink in real
time**. Find the island's Wonders, fulfil survey requests, and come home before your lamp oil runs out.

**Core loop (5 to 12 min per expedition).**
1. Take a commission at the harbour board ("Find the source of the river", "Chart 3 lighthouses", "Locate the
   sunken bell").
2. Sail out. The fog reveal is driven by a radius around the boat, with spyglass bursts from hilltops.
3. Land and walk (tap to move) to climb peaks for a wide reveal, find ruins, sketch Wonders and collect specimens.
4. Watch the oil and lantern resource. The return voyage is part of the risk, a soft push-your-luck.
5. Back in port: the map is scored for coverage, Wonders and commissions, and you earn fame.

**Progression and retention.**
- Fame rank (Apprentice to Royal Cartographer) unlocks bigger boats, better spyglasses, a diving bell (underwater
  layer), a glider (cliff jumps) and sketchbook pages.
- **Atlas collection**: each island you finish is bound into a book you can flip through in 3D.
- **Daily Isle**: everyone charts the same seeded island, with a leaderboard on % charted plus Wonders under an oil
  budget, a streak, and a "see the world's best map" view.
- **Shareable map**: export the inked map as a PNG card with your route line. This is the shareable artifact from
  gap 5.

**Rewarded ads (optional).** "▶ Refill lamp oil once" at the low-oil warning (a continue); "▶ Hire a guide gull: shows
the direction of the nearest Wonder"; "▶ Gild this map (cosmetic frame)". Disabled for the ranked daily attempt,
allowed in practice.

**What's new.** The **map itself is the reward and the score**, and the ink-drawing reveal is a fresh, highly GIF-able
visual. Driftwood Isles has a filling chart, but there it is a side feature in a desktop-only crafting game. Slow
Roads has the procedural wonder but no goals. Messenger has the cozy, small world but lasts about 10 minutes.

**Closest competitors.** Driftwood Isles (CrazyGames, 9.5 from 2,193 votes). Carto (Steam, map-tile puzzle).
Slow Roads. Postcard Planet (internal: also "visit places and collect", but with real landmarks, a globe and no
fog or discovery). **Overlap risk with Postcard Planet is moderate**: keep it fictional, discovery-first and
resource-tense, with no landmarks or passports.

**Risks.**
- Exploration without threat can feel aimless. The oil timer, commissions and daily scoring must carry tension.
- Island generation quality is the whole game: it needs readable silhouettes (peaks, coves, river mouths), placed
  Wonders, and interesting rather than random layouts.
- The fog-of-war plus ink shader must be cheap on phones. Plan for a 512² canvas mask texture and one
  full-screen-ish fog plane or a height-fog shader.

**Rough scope (my estimate).** 3 to 5 weeks. Island generator (noise heightmap, rivers via flow, placement rules),
boat and walk controller, fog mask, ink-map canvas renderer, commissions, Daily Isle, shared LB and share card.

**Freshness: medium-high.** Fog reveal is old, but making the drawn map the scored, shareable product in a
browser-light 3D package is, as far as I found, unclaimed on the web portals.

---

### #3 Pack Mule (adventure / trading RPG + physics comedy). Total 29
**Pitch.** "The merchant packs. You carry. Gravity judges." You are a stubborn donkey hauling a wobbling tower of
crates, pots, chickens and one very nervous wizard along procedurally generated mountain trade roads. Lean to keep
the stack balanced, choose the road, trade in towns, and grow from a two-crate donkey into a legendary caravan.

**Core loop (2 to 5 min per leg).**
1. In town, the merchant offers goods with different weight, shape and fragility. You pick and arrange the stack
   (drag items onto the saddle, Tetris-like). Price per item rises with fragility.
2. Walk the road: hold or tilt to walk, and drag left or right (or use A/D) to lean against the stack's sway.
   Bumps, wind gusts, low branches, river crossings and goats add trouble.
3. Arrive, and only what survives sells. Broken pots become shards (comedy, plus a small salvage value).
4. Choose the next road on a branching trade map (safe and cheap or risky and lucrative).

**Progression and retention.**
- Donkey levels (balance, strength, hooves), saddle upgrades (straps that reduce sway), hireable companions (a goat
  that carries 2 crates, a dog that chases off thieves).
- **Trade map RPG layer**: reputation per town unlocks rarer goods and new regions (desert salt road, snowy pass).
- **Daily Delivery**: the same seeded cargo and road for everyone, with a leaderboard on gold delivered and an
  "intact %" badge.
- Ghost replays of the top run's wobbles are cheap to store (input streams, pattern 4 in the earlier research).

**Rewarded ads (optional).** "▶ Glue the stack (one rescue when it's about to topple)"; "▶ Double sale price in this
town"; "▶ Hire the strongman for the next leg". Interstitial between legs only.

**What's new.** It combines Poki's dominant physics-comedy appeal (ragdoll and "don't drop" games) with a real
trading and RPG progression, which those games lack, and with procedural journeys (Rusty Roadtrip and Slow Roads
territory). The tower of cargo is a thumbnail that sells itself.

**Closest competitors.** Rusty Roadtrip (procedural road plus scavenging, 9.2 from 2,253 votes). Don't Drop 'Em!
(Poki popular). Death Stranding (cargo balancing, console). One Yank Dinner (internal: physics toy, but different
fantasy and no progression).

**Risks.**
- Real rigid-body stacking needs a physics library. The SPEC allows no extra libraries, so **sway must be faked**
  with a spring-chain or inverted-pendulum model per stack layer. That is feasible and deterministic, but tuning is
  the main risk.
- Balance-lean controls on mobile need a hold-and-drag or tilt option plus generous assist. They risk frustration.
- The loop can get samey without varied road events and goods.

**Rough scope (my estimate).** 3 to 4 weeks. Procedural road and terrain (reusing Snail Knight's tech if both are
built), stack sim (custom), goods generator, trade map, towns as small dioramas, daily delivery and shared modules.

**Freshness: high on hook, medium on depth.** The stacking-donkey visual is distinctive. The trading-RPG layer is
standard.

---

### Honourable mentions
- **Anvil Beat** (28) is the strongest "other genre" idea. Rhythm forging with a quest-report RPG meta is novel on
  the portals, but WebAudio latency on mobile is a real risk.
- **Field Notes: Skyballoon Safari** (28) gives procedural creature genomes a single-player collection home (gap 3).
  It pairs well with Brood & Bramble later.
- **Mimic!** (28) is the best jam entry because of its instant hook, but it overlaps Camo Critter thematically.

### Note on shared tech
Snail Knight, Pack Mule and Inkfog Isles could all reuse one **procedural world kit**: a chunked heightmap, an
instanced prop scatter, biome palettes and day-night. Building #1 first makes #3 cheaper.

### Suggested decision for the owner
Approve **Snail Knight** as the next build if the goal is retention and returning players (offline progress and daily
road). Approve **Inkfog Isles** if the goal is virality and shareability (the map card and the ink-reveal GIF).
Either way, write a 1-page GDD and run a 1-week vertical-slice test (first 60 s plus one loop) before full production.
