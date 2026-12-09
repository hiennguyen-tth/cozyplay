# Hushlight: ideation (OpenGame Game Jam #1)

Brief from the owner: a new 3D puzzle-horror or survival game about light against darkness, with
resource management, monster behaviour, environmental puzzles and multiple endings. Working title
"Last Lantern". Constraint: it must be clearly different from our existing **Lanternfall Daily**
(top-down, turn-based, grid-stepping dungeon crawler with combat, perks and loot). So: no lantern
name, no turn-based grid stepping, no combat or perk systems, no top-down camera, no code reuse.

Scoring is 1–5 per axis. **Feasibility** means it can be built and polished by agents in about one
day using procedural Three.js only (no assets). **Fit** means it fits a jam genre track and the brief.

| # | Concept | Fun | Novelty | Feasibility | Fit | Replay | Visual | Total |
|---|---------|-----|---------|-------------|-----|--------|--------|-------|
| 1 | **Hushlight**: first-person night in an old observatory house. A wind-up dynamo torch (winding is noisy) holds back soft shadow creatures that move only in the dark. Bend moonbeams with mirrors and prisms to wake sigils. The Hush avoid moonlight. 3 areas, 3 endings | 5 | 4 | 4 | 5 | 4 | 5 | **27** |
| 2 | Candle Clock: escape-room house where each room's candle is a countdown timer; light-sharing puzzles between candles | 3 | 3 | 4 | 4 | 2 | 4 | 20 |
| 3 | Snow Hollow: survival in a blizzard cabin district. Keep the stove fed, ration wood, and wolves made of fog circle you | 4 | 3 | 3 | 4 | 3 | 4 | 21 |
| 4 | Lighthouse Keeper: management/survival. Keep the lamp lit through 5 nights, repair, refuel, and sea shapes climb the rocks | 4 | 3 | 3 | 4 | 3 | 4 | 21 |
| 5 | Shadow Puppet: you are a shadow and must stay out of the light while sneaking through a lit house (inverse horror) | 4 | 4 | 3 | 4 | 2 | 3 | 20 |
| 6 | Night Train: a sleeper train with carriages that each go dark; flip fuses, follow sounds, avoid the conductor-thing | 4 | 4 | 2 | 4 | 2 | 4 | 20 |
| 7 | Firefly Jar: collect fireflies to light a swamp path; jars dim over time; bog spirits steal them | 3 | 3 | 4 | 3 | 3 | 4 | 20 |
| 8 | Echo Caves: blind cave navigation by sonar pings that also alert the cave creature | 4 | 4 | 3 | 4 | 2 | 3 | 20 |
| 9 | Toybox Siege: tower-defence-like survival nights in a child's bedroom with nightlights as towers | 3 | 2 | 3 | 3 | 4 | 4 | 19 |
| 10 | Greenhouse After Dark: grow glowing plants to push back creeping vines; slow sim-survival | 3 | 3 | 3 | 3 | 3 | 4 | 19 |

## Pick: #1 Hushlight

- **Light against darkness carries every system.** The torch is both your defence and your
  biggest weakness. Winding it refills the charge but makes noise, and noise draws the Hush. Moonlight is
  a puzzle medium (route beams with mirrors and prisms) and also a safe wall that the Hush will not
  cross. Glow jars are a placeable, consumable resource that creates safe zones. That gives the brief's
  resource management, monster behaviour and environmental puzzles in one coherent mechanic set.
- **Clearly distinct from Lanternfall Daily.** Hushlight has a first-person real-time camera, no combat, no stats or loot,
  hand-built areas instead of seeded floors, light-beam logic puzzles and a story with endings. Lanternfall
  is top-down, turn-based and procedural, with combat and roguelite meta. The names and tone differ too
  ("Hush", moon, observatory, lullaby).
- **Cozy-spooky, not gory.** The monsters are soft, wobbly shadow shapes with pale eyes that flinch from
  light. The fear comes from sound (whispers, a heartbeat) and darkness, never from gore.
- **Feasible.** The world is tile-based (ASCII layouts become merged geometry, which keeps draw calls low), the
  beam logic is a pure grid tracer that can be unit-tested and brute-force solved in Node, and the monster
  AI is a small state machine with BFS pathing.
- **Replay value.** Three endings (one needs all 5 lullaby pages hidden around the house) and an endings
  tracker. Puzzles can be solved more than one way.
- **Visual appeal.** A warm torch cone with real shadows against a deep blue fog, cyan moonbeams with
  dust motes bouncing between brass mirrors, and glowing crystal sigils. This reads well in
  screenshots and covers.

**Jam track:** Puzzle & casual (puzzle-horror). The survival layer (torch charge, jars, monsters) would also
let it enter Shooter & survival, but its depth is in the beam puzzles, so Puzzle is the honest
primary track.
