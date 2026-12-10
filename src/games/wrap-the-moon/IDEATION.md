# Gift-Wrap the Moon: ideation

Brief: a new free browser game in the "absurd-scale, satisfying incremental" lane we saw trending on itch.io
"New & popular" (Web) on 9 Dec 2026: *Every Last Grain* (desert, one spoonful at a time), *Penny Mountain*
(scoop 1,000,000 coins), *One Chisel, One Mountain* (carve jade), *MEGA VITAMIN SORTER 3000* (sort pills),
*Nut Cracking*, *Sorting Order*, *The Day Of The Spatulas*, *Coin Puncher*, *SOLAR-CLIM: Extinguish the Sun*.

Rules for ourselves: no name, theme or art borrowed from those games. Procedural three.js only (no assets),
must work on phone and desktop, and must not overlap our own catalogue (snow globe builder, cat café idle,
car wash, camouflage, voice jumper, dungeon crawler, travel globe, light-puzzle horror). It is December, so
seasonal and cozy themes are welcome.

## The pattern we want to hit
1. One tiny tactile verb you would happily repeat 1,000 times.
2. A goal that is absurd but concrete (a real number with a real unit).
3. Progress you can *see* on a giant object, not just in a counter.
4. Automation that turns "one at a time" into "a billion at a time" so the ending is reachable in under an hour.

## Concepts

Scored 1–5 per axis. **Verb** is how fun the core tactile action is, **Visual** is visual satisfaction,
**Goal** is how clear and huge the goal is, **Session** is fit to a 30–60 min session, **Unique** is
distance from the listed games and from our catalogue, **Feas.** is feasibility in procedural three.js
in one day, **Mobile** is how well it plays on phone and desktop.

| # | Concept | Verb | Visual | Goal | Session | Unique | Feas. | Mobile | Total |
|---|---------|------|--------|------|---------|--------|-------|--------|-------|
| 1 | **Gift-Wrap the Moon**: swipe across the Moon to wrap a ribbon lap around it. Elves, reindeer and comets join in until all 37,936,000 km² are wrapped and a giant bow goes on top | 5 | 5 | 5 | 4 | 5 | 4 | 5 | **33** |
| 2 | A Million Fairy Lights: hang bulbs one by one along a mountain village until 1,000,000 glow | 4 | 5 | 4 | 4 | 4 | 4 | 4 | 29 |
| 3 | Gingerbread Skyline: bake and stack 250,000 gingerbread bricks into a tower that reaches the clouds | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 27 |
| 4 | A Scarf for the Equator: knit 40,075 km of scarf one stitch at a time, wrapping around a tiny Earth | 3 | 4 | 5 | 4 | 3 | 4 | 4 | 27 |
| 5 | Tangerine Season: peel 100,000 winter mandarins, and the peel pile grows into a hill | 4 | 3 | 4 | 4 | 2 | 4 | 5 | 26 |
| 6 | Cocoa Ocean: stir a sea-sized mug until a million marshmallows melt | 3 | 3 | 3 | 4 | 4 | 3 | 4 | 24 |
| 7 | Zamboni the Arctic: polish a 1,000 km frozen sea into a perfect rink, one pass at a time | 3 | 3 | 4 | 4 | 4 | 3 | 4 | 25 |
| 8 | Ring the Winter Bell: ring a bell 1,000,000 times to wake the winter sun | 3 | 2 | 4 | 4 | 2 | 5 | 5 | 25 |
| 9 | Snowflake Census: catch and count a billion falling snowflakes | 3 | 3 | 4 | 4 | 1 | 4 | 4 | 23 |
| 10 | **The Great Untangle**: a knot of fairy lights the size of a hill. Drag a loop out of the knot to straighten it, and each freed metre lights up and strings itself across a snowy valley until all 1,000,000 bulbs glow | 5 | 5 | 4 | 4 | 5 | 3 | 4 | 30 |

Notes on the near misses:
- #2 looks lovely at night, but "place a light" is close to a builder, and our snow globe game already owns
  "cozy winter village".
- #5 and #9 are too close to *Nut Cracking* / *Sorting Order* (peel/sort/count one item) and to our snow globe.
- #8 is a pure counter with weak visuals, and waking the sun echoes *SOLAR-CLIM*.
- #4 has the best real-world number, but a globe would overlap Postcard Planet, and a scarf is hard to read as progress.

## Pick: #1 Gift-Wrap the Moon (approved by the owner on 2026-12-09)

Runner-up: #10 The Great Untangle. It is the freshest idea after #1, but the knot is harder to render. Third: #3 Gingerbread Skyline, which is the least novel of the three.

**Pitch:** *It's December, and somebody has to gift-wrap the Moon: all 37,936,000 km² of it, one ribbon at a time.*

Why it should attract players:
- **The joke is the hook.** The title alone explains the game and makes people smile. It is screenshot- and
  share-friendly ("I wrapped 25% of the Moon").
- **A real, absurd number.** 37,936,000 km² is the Moon's actual surface area, so the goal is concrete and the
  counter teaches something. Milestones are real lunar places (Tranquility Base, Copernicus, Tycho, the
  Ocean of Storms, Shackleton Crater).
- **A verb you can feel.** You swipe across the Moon and a ribbon lays itself along your swipe and snaps around the
  sphere. A tap also works, and keyboard Space works on desktop. Every lap visibly stays on the Moon.
- **You can see the progress.** The grey Moon slowly disappears under candy-stripe, gold and plaid ribbons. Bows
  appear at milestones. The Moon is the progress bar.
- **Cozy December, but original.** None of the listed games is seasonal or about wrapping. Our own catalogue has no
  space scene, and our snow globe is a builder, not an incremental.
- **Feasible.** One sphere with a painted canvas texture (ribbons drawn as great circles in equirectangular space),
  a few animated ribbon meshes, instanced stars and simple helper models. The economy is a pure module that a
  Node script can simulate for pacing.

Risks and mitigations:
- *Visual coverage vs the number.* Most of the area arrives late (exponential growth), so the visible coverage follows
  a gentle curve of the real percentage so that the first minutes show real change. The HUD always shows the exact
  number and percentage.
- *Repetition.* Shooting stars (tap for a bonus), milestones with bows, six helper types that appear in orbit, and a
  finale with a giant bow and an Earth delivery break up the loop.
