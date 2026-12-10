# Snail Knight: The Long Way: Game Design Document

Idle exploration RPG, browser (desktop + phone portrait), procedural three.js, no asset files.
Pitch: "Sir Shelby is the slowest knight in the realm, so he never stops." A tiny knight rides a giant snail along an
endless 3D road. He travels while you watch and while you are away; you decide fights, forks and gear.

All numbers below are the values in `logic.js`; the measured outcomes come from `tests/sim.mjs` (run it to
reproduce, output also in `tests/SIM_RESULTS.md`) and from the real-input playtests (`tests/slice.py`,
`tests/playtest.py`). Sim numbers use the game's own rules with the auto policy, so they describe the auto/idle
player; a human who picks well does a bit better.

## 1. Session loop
1. Open: if the save is more than 60 s old, a "While you were away" scroll shows road, coins, XP, fights, faints,
   new gear and new Atlas entries. Optional "▶ Watch ad: double coins & XP".
2. Ride: the snail moves at 1.6 m/s (base). Stops come every 30-46 m: about 16 s of riding between stops
   (sim median 16.0 s, p10 12.8 s, p90 19.6 s), so about 2.9 stops per minute counting 5 s per stop.
3. Each stop opens a card at the bottom of the screen with 1-3 big buttons. If the player does nothing, a 9 s bar
   runs out and Sir Shelby takes the ★ choice himself (1.6 s with Auto-ride on). The first-minute script never auto-picks.
4. Every 3rd leg ends at an inn (sim: an inn every 4.6-6 min). Inns heal, offer stew and the Camp; leaving an inn is the
   only place an interstitial ad may be requested (the shared adapter rate-limits it to one per 60 s).
5. Camp (any time from the HUD tent): spend coins on 5 upgrades and set the standing orders for forks.

## 2. First 60 seconds (scripted, measured with real input)
| Game time (measured) | What happens |
|---|---|
| 0 s | Ride starts, speech bubble "Onward! …slowly." |
| 6 s | Bandit Frog blocks the road (scripted: weaker, Charge shows 100%). Hand hint on Charge |
| ~9 s | Timing ring: tap when the rings meet |
| 12 s | Twig Lance drops (Fine). Hand hint on Equip |
| 17 s | Equip: the garden stick becomes a steel lance with a pennant, sparkle burst, close-up camera, slot glows |
| 32 s | First fork: Clover Meadow (calm, coins) vs Mushroom Wood (bumpy, gear, NEW). Hand hint |
| 36 s | Biome banner, terrain and props change to the new biome |
| 50 s | Scripted chest: timing ring for a bigger haul, guaranteed helm drop |
| 56 s | Second equip: red cloth cap becomes a helm with a plume |
Desktop and phone runs were within about 1 s of each other (DEVLOG, Milestone 1).

## 3. Encounters (24 Atlas entries)
- 19 foes (18 on the main road in 6 biomes, plus the Daily Road boss), 4 friendly stops (chest, shrine, merchant,
  bard) and the inn. Each foe is data: name, emoji, power factor 0.9-1.7, trait, look parameters, one line of speech.
- Foe power: `P = (8 + 3.3·(z-1) + 0.07·(z-1)²) × biome danger (1.00-1.32) × foe factor × road danger (0.88/1.08/1.32)`.
- Choices and odds (shown on the buttons):
  - Charge: `q = ATK / P`, win chance `0.5 + (q-1)·1.15`, clamped to 6-97%. Full loot.
  - Shell-up: `q = (DEF·1.15 + HP·0.08) / P`, same curve +5%. 60% loot, half damage on a loss.
  - Bribe: costs `P × 1.4` coins (`× 0.6` for greedy foes), always passes, no loot, small XP. Proud foes refuse.
  - Perfect timing tap: +15% win chance (Daily Road: also +25% treasure). Ring lasts 1.25 s; Perfect window is ±0.17 of
    the ring scale (about ±0.1 s).
- Traits: Armored (Charge ×0.72), Sneaky (Shell-up ×0.72), Greedy (cheap bribe), Proud (no bribe), Brute (hits ×1.35,
  loot ×1.35).
- Loss damage: `(P·1.5·brute − DEF·0.4) × (0.5 if Shell-up) × 0.8-1.2`, at least 2.
- Faint (HP ≤ 0): 20 s nap online ("▶ Watch ad: wake up now" optional), 90 s offline; wake at 50% HP; lose
  `min(10% of coins, 20 + 8·zone)`. Daily Road: fainting ends the run.
- Friendly stops: chest (coins `(10+4z)·road reward`, ×1.5 on Perfect; 55% gear, 75% on gear roads), shrine (pray:
  heal 50% + XP; offering `8+3z` coins: full heal + blessing +15% odds for 3 fights), merchant (an item one level
  above the zone, rarity ≥ Fine; haggle with the ring: 40% off on Perfect, else 15%), bard (+30% speed for 4 stops;
  tip 5 coins for XP), inn (full heal; stew `15+6z` coins: +12% ATK for 6 fights).

## 4. Forks and roads
- A fork offers 2 routes before zone 3 and 3 routes from zone 3. Each shows biome, danger (💀 Calm / 💀💀 Bumpy /
  💀💀💀 Perilous) and loot type (Coins ×1.5, Gear +17% drop chance, Wisdom XP ×1.5).
- Road reward multiplier: Calm 0.9, Bumpy 1.45, Perilous 2.6 (enemy power 0.88 / 1.08 / 1.32).
- A leg = 3-4 stops (32% of non-first stops are friendly), +1 inn every 3rd leg, then the next fork.
- Standing orders (Camp) decide forks when away or when the timer runs out. Sim, 4 h, no spending, 5 seeds:

| Orders | Win rate | Faints / 4 h | Coins / 4 h | Atlas after 4 h |
|---|---|---|---|---|
| Balanced | 84% | 2.6 | 20,725 | 38.4/42 |
| Safe | 94% | 0.2 | 15,292 | 37.8/42 |
| Treasure | 76% | 6.0 | 22,016 | 39.0/42 |
| Explore | 90% | 3.0 | 15,188 | 40.6/42 |
(An earlier tuning had Treasure earning *less* than Balanced; the sim caught it and road rewards were raised.)

## 5. Knight, gear and camp
- Stats: ATK `8 + 2(lv−1) + lance`, DEF `6 + 1.6(lv−1) + shell`, HP `(30 + 4(lv−1) + helm) × (1 + 0.08·Shell Polish)`,
  Luck `lantern + 5·Lantern Oil`, Coins % `bags + 10·Saddlebags`, speed `1.6 × (1 + 0.08·Snacks)` m/s.
- XP to next level `25·lv^1.7`. HP regenerates 0.15% of max per metre ridden (main road only).
- 5 gear slots, all visible on the model: Lance (stick → lance, pennant in rarity colour, bands, glowing tip), Shell
  armour (shell repainted in metal + rarity stripes, rim, spikes), Helm (cloth cap → kettle/sallet/bascinet/great helm,
  plume), Lantern (pole + lantern + a real point light, brighter at night), Saddlebags (bag size and buckle colour).
- Item value `(base + per-level·ilvl) × rarity` with rarity ×1 / 1.3 / 1.7 / 2.2 / 3 (Common, Fine, Rare, Epic,
  Legendary). Item level = zone ±1. Rarity roll is shifted by luck/300. Drop chance after a won fight 13% (+17% on gear
  roads, ×0.6 for Shell-up) + luck×0.08%.
- Each drop is one decision: Equip (the replaced item is sold) or Sell. Auto: equip if better.
- Camp upgrades (cost `base × growth^level`): Snail Snacks 25×1.45^l (+8% speed), Shell Polish 30×1.5^l (+8% HP),
  Deeper Saddlebags 40×1.5^l (+10% coins), Lantern Oil 45×1.55^l (+5 luck), Campfire 200×2.6^l, max 4 (+1 h offline cap,
  +10% offline pace).

## 6. Biomes atlas (6 biomes, 12 landmarks, 42 entries total)
Zone = `1 + floor(sqrt(distance / 110 m))`: zone 3 at 440 m, 5 at 1.8 km, 9 at 7 km, 13 at 15.8 km, 20 at 39.7 km.
| Biome | From zone | Danger | Foes | Landmarks | Weather |
|---|---|---|---|---|---|
| 🍀 Clover Meadow | 1 | 1.00 | Bandit Frog, Grumpy Beetle (armored), Honk Goose (proud) | Old Windmill, Giant Stone Arch | petals |
| 🍄 Mushroom Wood | 1 | 1.08 | Spore Imp (sneaky), Moth Duchess (greedy), Rival Slug Knight (proud) | Fairy Ring, Hollow Log Gate | spores |
| 🧂 Salt Flats | 3 | 1.12 | Crab Brigand (armored), Dust Devil (sneaky), Salt Lizard (greedy) | Whale Bones, Mirror Pool | dust |
| 🍎 Amber Orchard | 5 | 1.18 | Crow Duke (greedy), Scarecrow (armored), Hedgehog Brute (brute) | Cider Mill, Prize Pumpkin | leaves |
| 🏮 Lantern Marsh | 9 | 1.25 | Bog Wisp (sneaky), Heron Knight (proud), Toll Toad (greedy) | Sunken Bell Tower, Glowlily Pond | fireflies, darker sky |
| ❄️ Frost Pass | 13 | 1.32 | Yeti Cub (brute), Snow Owl (sneaky), Toll Troll (greedy) | Frozen Falls, Ice Castle | snow |
- Landmark chance per leg 22% (+luck×0.05%), 40% of them prefer an undiscovered one of that biome.
- Atlas = 6 biomes + 24 encounters + 12 landmarks = 42. Sim (balanced, active): 10/42 at 5 min, 17 at 15 min, 21 at
  30 min, 25 at 1 h, 34 at 2 h, 41 at 4 h. The 42nd (Troll King) only appears on the Daily Road.
- Day-night cycle every 5 real minutes; biome transitions blend terrain colour over ±12 m.

## 7. Offline progress rules and caps
- Offline time = now − last tick of the main road (saved every 5 s while riding, on pagehide and when going to title).
  Under 60 s is ignored. Also applies when the tab is hidden for more than 60 s, and to time spent in the title or on
  the Daily Road.
- Credited time = `min(elapsed, cap)`; cap = 4 h + 1 h per Campfire level (max 8 h). Pace = 50% + 10% per Campfire
  level (max 90%). The same rules engine simulates the credited seconds with auto choices and the standing orders,
  5 s per stop and 90 s per faint; drops are auto-equipped if better, otherwise sold.
- Clock changes: single-player, so not policed (a moved-forward clock just credits up to the cap). The Daily Road never
  uses elapsed time.
- Sim from a 15-minute save:

| Campfire | Away | Credited | Road | Coins | Levels | Gear | Faints |
|---|---|---|---|---|---|---|---|
| 0 | 1 h | 1 h at 50% | 3.1 km | 1,499 | +4 | 7 | 0 |
| 0 | 8 h | 4 h at 50% (capped) | 11.4 km | 11,167 | +10 | 19 | 5 |
| 2 | 8 h | 6 h at 70% (capped) | 24.7 km | 30,523 | +16 | 34 | 5 |
| 4 | 8 h | 8 h at 90% | 42.3 km | 78,342 | +23 | 43 | 10 |
(Exact numbers move slightly with every balance change; `tests/SIM_RESULTS.md` holds the latest run.)

## 8. Daily Road
- Seed `LB.dailySeed()` (UTC date). 12 stops: foe, foe, fork, foe, friend, foe, fork, foe, friend, foe, fork, boss
  (Troll King of the Road, proud, power ×1.7). Forks always offer 3 routes, any biome.
- Fixed loaner kit (level 6, five Fine items of item level 4) for everyone: main-road upgrades, gear and ads never
  apply. No HP regeneration; chests heal 15%, shrines heal.
- Score = treasure carried; bribes and offerings are paid from it; Perfect taps +25% treasure on wins; finishing adds
  +30%. Fainting ends the run with the treasure so far.
- Deterministic: the run is a pure function of (seed, choices, Perfect taps). The choice log is saved after every stop,
  so a reload resumes the run by replaying it. The sim replays every run from its log and gets the identical score.
- Unlimited runs per day, best counts. Board `daily-<seed>` plus an all-time `distance` board (main road metres).
- Sim, 60 seeds: auto choices without Perfect taps median 242 (p10 108, p90 432), auto with all Perfect 390 (p90 693),
  random choices 151 (finish rate 27%), greedy-perilous with Perfect 364. Badge tiers from that: Bronze ≥1,
  Silver ≥220, Gold ≥360, Platinum ≥520, Diamond ≥700.
- Streak: consecutive UTC days with at least one finished or ended Daily Road run.

## 9. Long-term pacing (sim, active balanced player who buys the cheapest upgrade whenever possible, 5 seeds, median)
| Time | Road | Zone | Level | Win rate | Notes |
|---|---|---|---|---|---|
| 5 min | 384 m | 2 | 2 | 100% | 11 stops |
| 15 min | 1.3 km | 4 | 4 | 80% | 2 inns |
| 30 min | 2.9 km | 6 | 5 | 73% | |
| 1 h | 6.3 km | 8 | 8 | 71% | 170 stops, 12 inns, Atlas 25/42 |
| 2 h | 14.0 km | 12 | 14 | 81% | Atlas 34/42 |
| 4 h | 31.2 km | 17 | 22 | 83% | Atlas 41/42 |
| 8 h | 68.7 km | 25 | 34 | 82% | |
| 24 h | 234 km | 47 | 65 | 81% | Campfire maxed |
Ranks by total road: Squire, Knight-Errant 1 km, Banneret 3 km, Paladin 10 km, Legend of the Long Way 30 km.
The sim's 5 s per stop is shorter than a human's card time, so real active play is somewhat slower per hour than this.

## 10. Monetisation (optional only)
Rewarded: "▶ Watch ad: double coins & XP" (away scroll), "▶ Watch ad: 2× speed for 10 min" (snail espresso, main road
only), "▶ Watch ad: wake up now" (after fainting). Interstitial: only right after the player clicks an inn option or a Daily
Road end-screen button (never after an auto-pick), at most once per 3 minutes from the game; the portal adapter adds its own limit.
Nothing is required; none of it touches the Daily Road score.

## 11. Not in this version
Weekly Pilgrimage, skill tree, inventory/bag, cosmetics shop, share-card image, photo mode.

## 12. Acceptance checklist
Each line is checked by a named test (real mouse/touch/keyboard input; `info()` is only read; `timeScale` needs
`?debug=1` on localhost). Evidence goes to `dist/qc/snail-knight/`.
| # | Requirement | How it is checked |
|---|---|---|
| A1 | First 60 s (game time): encounter ≤ 10 s, timing ring, visible equip ≤ 25 s, fork ≤ 45 s, second equip ≤ 60 s, at 1280x720 and 390x844 | `tests/slice.py` |
| A2 | Charge/Shell-up/Bribe show odds; idle cards auto-pick ★ after 9 s (1.6 s with Auto-ride) | `tests/playtest.py` (one card left alone) |
| A3 | Forks show biome, danger, loot; the 3D signpost is in frame while the fork card is open | `tests/playtest.py` fork screenshots |
| A4 | Every equip changes the model (lance, shell, helm, lantern, bags) | slice/playtest equip screenshots |
| A5 | Inn heals; Camp upgrades can be bought; standing orders can be set | `tests/playtest.py` |
| A6 | Atlas: 3 tabs, 42 entries, completion % | `tests/playtest.py` |
| A7 | Save/reload keeps distance, level, coins, gear | `tests/playtest.py` |
| A8 | Offline: > 60 s away gives the "While you were away" scroll; cap 4-8 h; pace 50-90%; rewarded double optional | `tests/playtest.py` (3 h save-clock rewind), `tests/sim.mjs` |
| A9 | Daily Road: 12 seeded stops, loaner kit, score = treasure, deterministic replay, nickname + privacy note, `daily-<seed>` board, streak, badge | `tests/playtest.py`, `tests/sim.mjs` replay check |
| A10 | Ads optional only: rewarded labelled "▶ Watch ad: …" (jam: "Bonus: …"); interstitial only after an explicit player action at an inn or the Daily end screen, never after an auto-pick, at most one per 3 min from the game | `tests/gating.py` (inn auto = 0 calls, inn click = 1 call) |
| A11 | Debug helpers (`debugDist`, `debugCoins`, `choose`, `tap`, `timeScale`) exist only with `?debug=1` on localhost, never in portal builds; using a cheat helper blocks leaderboard submits for that save | `tests/gating.py` |
| A12 | 0 console errors in normal play (harness artefacts listed separately) | slice, playtest, `tools/portal/test_portal.py` |
| A13 | Portal packages build and load offline (jam: no ads/SDK; crazygames: SDK only) | `build_portal.py` + `test_portal.py jam,crazygames snail-knight` |
| A14 | In-game AI credit ("Made with AI assistance (Claude)") in Settings and How to play | playtest settings screenshot |
| A15 | Pacing within GDD tables (win rate 70-95% at all checkpoints; orders trade safety vs coins) | `tests/sim.mjs` |
