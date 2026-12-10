# Snail Knight: ideation notes

The concept was chosen by the owner from docs/research/RPG_EXPLORATION_RESEARCH.md (concept #1, total score 32/35:
"A tiny knight on a snail rides an endless 3D world, even while you're away"). This file records only the design
decisions taken from that research, so the GDD can stay focused on numbers.

## What the research asks for, and our answer
| Research point | Design answer |
|---|---|
| Idle games feel passive in the first minute | Scripted first 60 s: bandit frog at ~6 s with a guided Charge + timing tap, a lance drop that is equipped on screen (the stick in his hand becomes a lance with a pennant), then a first fork choice before 45 s |
| "Auto-resolved combat with one active choice" + timing tap | Charge / Shell-up / Bribe with shown odds; a shrinking ring during the wind-up gives a Perfect bonus |
| Forks = "Loop Hero lite" | 2-3 signposts showing biome, danger skulls and loot type; the next leg is generated from the choice |
| Offline progress capped at 8 h | Base cap 4 h, Campfire upgrade raises it to 8 h; offline uses the same rules engine as live play |
| Daily Road computed from the seed, not elapsed time | Daily Road is a 12-stop event run with a fixed loaner kit; score = treasure; no time or upgrades involved |
| Content treadmill | Biomes, foes, landmarks and gear names are data tables; foes are built by one parametric critter builder |
| Visual monotony | 6 biomes with own palette/props/weather, day-night cycle, landmarks |
| Ads never required, none in daily | Rewarded: double offline loot, snail espresso, wake-up after fainting. Interstitial only when leaving an inn. All disabled in Daily Road |

## Rejected ideas (and why)
- Skill tree with 3 branches: scope; replaced by camp upgrades that are easier to read on a phone.
- Full inventory/bag: too much UI for portrait phones; each drop is a single "Equip or Sell" decision.
- Weekly Pilgrimage: not in this version (listed as a known limitation).
