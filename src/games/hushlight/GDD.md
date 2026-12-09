# Hushlight: Game Design Document

**Pitch.** The moon has gone quiet over Wren Hill Observatory. You are Pip, spending the night at your
grandmother's old star-house. With a wind-up torch, you bend the last moonbeams through mirrors and prisms to wake
the observatory, while the Hush (soft shadow creatures that move only in the dark) creep closer
whenever you make noise.

**Genre / track:** first-person puzzle-horror (Puzzle & casual track). **Play time:** 10–20 minutes for a first
clear, 25–35 minutes to see all three endings. **Platform:** desktop browser, mouse and keyboard.

## Core loop
1. Explore a dark area with your torch. Find mirrors, prisms, sigils, glow jars and lullaby pages.
2. Read the moonbeam. Rotate mirrors, carry loose mirrors to empty stands and route the beam to the sigils.
3. Manage the torch. Charge drains while it is on, winding (hold R) refills it but makes noise that draws the Hush.
4. Survive the Hush. Hold them in your torch cone, flash them away (left-click, costs charge), place glow jars,
   or stand in moonlight.
5. A lit sigil latches and opens the way. Enter the next area. Each area adds one new puzzle and threat idea.

## Controls
| Action | Input |
|---|---|
| Move | WASD (or ZQSD is not needed: physical key codes, so AZERTY works) |
| Look | Mouse (click to capture the pointer). Arrow keys also turn and look |
| Sprint | Shift (noisy, and limited by stamina) |
| Interact (rotate mirror, pick up, place, read) | E |
| Torch on/off | F |
| Wind torch | Hold R (noisy, and the torch dims while winding) |
| Flash (stun burst) | Left mouse button or Space (costs 20% charge) |
| Place glow jar | G |
| Pause / settings | Esc or P |

## Mechanics
- **Torch charge (0–100%)** drains at 1.1%/s while on. At 0 the torch sputters off. Winding gives +22%/s and
  emits a noise pulse every 0.5 s that is heard within 14 m.
- **Flash.** Instantly banishes every Hush in a 70° cone (±35°) within 11 m that is in line of sight, and stuns the Great Hush for 4 s.
  It costs 20% charge and has a 2.5 s cooldown.
- **Torch cone.** A Hush held in the cone (29° half-angle, 13 m, line of sight) freezes and is banished after 1.1 s of light.
  It re-forms at its den after 9 s.
- **Glow jars.** Consumable (found in the world). A placed jar glows for 50 s with a 3.2 m safe radius. The Hush
  cannot enter it.
- **Moonbeams.** Grid-traced light. A mirror `/` or `\` reflects the beam 90°, a prism splits it left and right, and walls and closed doors
  stop it. Beam cells are a wall to the Hush, and a Hush caught in a beam is banished.
- **Sigils** latch for good once a beam touches them (no softlocks). A door opens when all of its sigils have latched.
- **Loose mirrors** can be picked up (E) and placed on any empty stand. Each one keeps its last orientation.
- **Sprint** has 4 s of stamina, regenerates when you stop sprinting, and makes footstep noise (heard within 9 m).
- **Lullaby pages (5).** These are collectibles with story text. With all 5, the music box at the end can be played.

## Areas (escalating)
1. **The Moonlit Greenhouse (tutorial).** Teaches movement, looking, and the torch with low starting charge, so it forces
   winding. One mirror routes the beam to a sigil. Then a scripted first Hush that you drive back with the cone, then the flash.
   A glow jar and page 1. Exit to the house.
2. **The Hushed Library.** Bookshelf maze, two wandering Hush, the first loose mirror (carry it to a stand),
   and a 3-mirror route with two sigils that must both latch. Pages 2 and 3 are in side nooks.
3. **The Star Dome.** A ring corridor around the dome. A prism splits the beam. Three sigils (one needs the loose mirror),
   two Hush and the **Great Hush**, which cannot be banished by the torch (it only slows) but is stunned by flash
   and driven off by moonbeams. Pages 4 and 5. All three sigils open the dome.
4. **Finale (the telescope platform).** The Great Hush curls around the telescope, calm now. Choose an ending.

## Monster AI (the Hush)
A state machine evaluated every frame, with BFS pathing on the tile grid (re-planned every 0.4 s):
- **Wander.** Roams random floor tiles within 7 tiles of its den, slowly.
- **Investigate.** Heard a noise (winding, sprinting, a dropped jar) and goes to the noise position.
- **Hunt.** Has line of sight to the player within 10 m (or 4 m if you are not using the torch). Paths to the player. It is 25% faster
  when your torch is off.
- **Flinch.** Lit by the torch cone, it stops, shrinks and trembles. After 1.1 s it is banished. Moonbeam and glow-jar cells are
  never entered (they are treated as walls in BFS).
- **Banished.** It fades and re-forms at its den after 9 s.
- **Catch.** Within 0.75 m you are caught, and you wake at the area's start. Puzzle progress, items and pages are kept.
- **Great Hush.** Larger and slower (it hunts at 1.7 m/s). The torch slows it to 35% and does not banish it. Flash stuns it for 4 s.
  The moonbeam pushes it back to its den.
- **Tells.** Spatial whispers (panned WebAudio), a heartbeat and a vignette that grow as a Hush closes in, and a pale eye glint.

## Resources
Torch charge (renewable at a noise cost), stamina (renewable), glow jars (finite: 1 + 2 + 2 placed in the world),
and the 5 lullaby pages (optional, they unlock an ending).

## Fail and win states
- **Fail:** caught by a Hush. The "The Hush found you" screen offers Wake up (respawn at the area start with progress kept) or Title.
- **Win:** reaching any ending. Endings are recorded in the save with an "Endings found x/3" tracker.

## Endings
1. **Morning Moon** (focus the telescope on the Great Hush). The gathered moonlight scatters it. Dawn breaks and the moon
   shines again, but the observatory is quiet and a little lonely.
2. **Lullaby** (play the music box, needs all 5 pages). The Great Hush was the moon's own shadow-cat, lost and
   afraid. It shrinks into a small purring shadow and the Hush become fireflies. The best ending.
3. **The Long Night** (walk out of the back door instead). Pip goes home, the moon stays dark, and the Hush keep the hill.

## Save / continue
`localStorage['cozyplay.hushlight']` holds the area, latched sigils, mirror orientations and positions, carried mirror,
jars, pages, charge, endings seen and settings. Saves happen on area entry, sigil latch, pickups and every 10 s while safe.
Continue resumes at the area's start (or the last safe point) with all progress kept.

## Visual direction
Cozy-spooky storybook. Deep indigo fog and night blue walls, a warm amber torch cone with real-time
shadows, cyan-white moonbeams with floating dust motes, brass mirrors, lilac crystal sigils that bloom white
when lit. Rounded procedural furniture (bookshelves, plant pots, telescopes, rugs). The Hush are soft round
silhouettes with gently wobbling bodies, wispy tails and two pale eyes, with no teeth, blood or gore. The HUD is minimal:
a torch charge arc, a jar count, a page count and a centre interaction prompt.

## Audio direction
Everything is synthesised with WebAudio: a wind/air noise bed and a slow minor drone pad, a music-box lullaby motif (pages, the Lullaby ending),
crank ratchet clicks, soft footsteps, glassy chimes for sigils, a door rumble, a flash whoosh, spatial Hush whispers
(band-passed noise with formant sweeps) and a heartbeat when they are close. Volume sliders for master, music and SFX.

## Acceptance criteria
- [ ] Title → New game → three areas → finale, with all 3 endings reachable by real inputs (automated Playwright run).
- [ ] No softlock: sigils latch, loose mirrors can always be retrieved, and being caught never loses progress.
- [ ] Pause menu with master/music/SFX volume, mouse sensitivity, invert Y, graphics quality, and Resume/Title.
- [ ] Continue works after a reload (localStorage). New game asks before it overwrites a save.
- [ ] Ending screens for each ending plus a credits screen. The endings tracker persists.
- [ ] First frame renders with all network blocked (jam build, vendored three.js).
- [ ] No console errors in normal play. Pixel ratio capped (≤1.5 high, 1 low). Draw calls under about 120 per frame.
- [ ] Looks good at 1280×720 and 1920×1080 (screenshots reviewed), and the HUD never overlaps.
- [ ] No ads, no login, no payments, no tracking.
