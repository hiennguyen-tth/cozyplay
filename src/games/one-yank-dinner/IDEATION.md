# One Yank Dinner: ideation

> **Decision (2026-12-09):** the owner approved concept **#11 Tablecloth Yank**, built as **One Yank Dinner**
> (slug `one-yank-dinner`). The Cocoa Brink drafts (GDD and physics) were deleted. The Cocoa Brink write-up below is
> kept only as a record of the options that were considered.

Lane from the owner: a juicy physics "one-more-try" skill toy for the CozyPlay portal. It has to be instant fun,
use short sessions, give a shareable score, have a daily challenge and a global leaderboard, and work on mobile and desktop.
Another team is building an absurd-scale incremental game at the same time, so this game has **no clicker and no
incremental mechanics**.

Market snapshot (itch.io web games, 9 Dec 2026): Toss Office (paper toss into a bin), Undercard Physics Boxing,
Gibbon's Banana (long-armed puzzle), DICENADO (throw dice at a horde), PolyTrack (low-poly racer), a "how many
puddings can you stack?" stacking game, Somewhere Small (diorama builder), Friday Night Funkin'. What they share:
you understand the toy in a few seconds, results come from physics so every attempt is a little different, near-misses
make you want "just one more", and the score is a single number you can brag about.
Rule for us: **no names, themes or art from those games**. Stacking and paper-tossing are their hooks, so we avoid
"stack X" and "toss into a bin" as the main verb.

## Scoring axes (1–5 each)
- **5 s**: instant fun within 5 seconds of the first touch
- **Pull**: one-more-try pull (near-misses, short attempts, visible improvement)
- **Juice**: physics juice (satisfying motion, collisions, crashes)
- **Share**: shareable score / daily challenge fairness (same seed means a fair comparison)
- **Unique**: uniqueness against the games above and the existing CozyPlay catalogue (wash, snow globe, cat café,
  voice hop, camouflage, travel globe, dungeon, puzzle-horror)
- **Feas.**: feasibility with procedural three.js and our own small physics code, in about one working day, ≤ 90 KB
- **Touch**: one-touch friendly on mobile, also good with a mouse or keyboard

| # | Concept | 5 s | Pull | Juice | Share | Unique | Feas. | Touch | Total |
|---|---------|-----|------|-------|-------|--------|-------|-------|-------|
| 1 | **Cocoa Brink**: slide mugs of hot cocoa down a long café counter and stop them as close to the edge as you dare. Score = millimetres from falling. Older mugs stay on the counter as obstacles you can bump. Crash = shattered mug | 5 | 5 | 4 | 5 | 4 | 5 | 5 | **33** |
| 2 | Snowball Bowling: roll a snowball that grows as it rolls and knock down a snowman pin set | 4 | 4 | 5 | 4 | 3 | 3 | 4 | 27 |
| 3 | Penguin Floe Hop: flick a belly-sliding penguin from ice floe to ice floe. It must stop on each floe | 4 | 4 | 3 | 4 | 3 | 4 | 4 | 26 |
| 4 | Ornament Hook: lob glass baubles onto a slowly turning pine tree. They must catch on a branch and not slip off | 3 | 4 | 4 | 3 | 4 | 2 | 4 | 24 |
| 5 | Chimney Drop: release a gift from a swinging sleigh so it falls down a moving chimney | 5 | 4 | 3 | 4 | 2 | 4 | 5 | 27 |
| 6 | Kettle Pour: tilt a kettle to fill a row of cups exactly to a line, with fluid particles | 3 | 3 | 4 | 4 | 4 | 2 | 3 | 23 |
| 7 | Sled Ridge: hold to tuck, release to jump off snow ridges and land flat | 4 | 4 | 4 | 3 | 1 | 3 | 5 | 24 |
| 8 | Mitten Catapult: a mitten slingshot fires snowballs at a wobbly gingerbread fort | 4 | 3 | 5 | 3 | 2 | 3 | 4 | 24 |
| 9 | Icicle Snap: tap to snap icicles off a roof so they fall onto moving targets below | 4 | 3 | 3 | 3 | 3 | 4 | 5 | 25 |
| 11 | **Tablecloth Yank** ("Holiday Dinner, One Yank"): a cozy winter dinner table. You swipe to whip the tablecloth out from under the dishes. Plates skid, tall glasses wobble or topple, the roast slides toward the edge. Score = value of everything still standing; tables escalate | 5 | 5 | 5 | 5 | 5 | 4 | 5 | **34** |
| 12 | Garland Fling: fling the loose end of a string of fairy lights across a room so it drapes over as many hooks as possible (verlet rope) | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 27 |
| 10 | Teacup Curling: a frozen pond, curl teacups into a painted house and knock the opponent's cups out (vs. CPU) | 4 | 3 | 4 | 3 | 3 | 4 | 4 | 25 |

Notes on the scores
- #2 and #8 have the most juice, but they need many rigid bodies that knock each other over (pins, fort blocks).
  That is exactly where a hand-written physics engine gets unstable or tunnels, and a vendored engine costs size and
  licensing. Snowball bowling is also bowling.
- #3 and #10 are close relatives of #1. #1 wins because "how close to the edge?" turns every attempt into one number
  in millimetres. That near-miss tension ("3 mm!") is the strongest one-more-try hook on the list.
- #5 and #9 are timing games and have little physics depth. #7 is too close to well-known sled/snowboard games.
- #4 and #6 are fiddly on touch and need fragile physics (hook contacts, fluids).

## Freshness check (added after the first pass, 9 Dec 2026)
A web search showed that the **slide-a-drink-down-a-table** idea behind #1 already exists: WarioWare's "Mug Shot"
microgame, the browser game "Beer Slide" on GamePix (it is an obstacle-jumping runner rather than a stop-at-the-edge game), a Taskmaster
task, and real table shuffleboard. Cocoa Brink's twists (scores in millimetres from the edge, earlier mugs left on the counter to
nudge, a 3D shatter) are fresh, but the core verb is not. #11 Tablecloth Yank turned up no browser physics game of the
same kind (the only itch.io hit, "Linen Lifter", is a Bitsy story game), and it is the most GIF-able idea here. The search was not exhaustive, so mobile
hyper-casual clones may exist.

**Status: decided on 2026-12-09. The owner chose #11 (see the top of this file).** The section below was written before the
freshness check and the owner's stop instruction, and it is kept as the Cocoa Brink option.

## Option write-up: #1 Cocoa Brink

- **Instant.** Hold to charge, release to slide. The first mug flies down the counter within two seconds of pressing Play.
- **One more try.** The score is a distance you can feel: "Stopped 4 mm from the edge" sits right next to a shattered mug.
  A run lasts 1–3 minutes, and a crash restarts in one tap.
- **Physics juice that we can make stable.** All gameplay contacts happen on one flat plane: disc vs disc, disc vs
  box obstacles, and friction patches. That is a small, well-understood 2D rigid-body problem (sub-stepped, impulse
  based), so it is cheap to test for tunnelling and blow-ups. The spectacular part (mugs tipping over the edge, flying,
  shattering, cocoa splashing) is a separate falling phase with its own 3D body, and it never feeds back into the
  scoring physics.
- **Depth without extra buttons.** Mugs you have already served stay on the counter. Later mugs can bump them closer
  (a "nudge") or knock them off (a crash). Counter tables change: sticky napkins, slick spilled-milk patches, cookie
  jars, sugar bowls, and a narrow counter.
- **Shareable and fair.** The Daily Brew uses `LB.dailySeed()` for the same tables and mug order for everyone, with
  10 mugs and one score. The share text reads like "Cocoa Brink: 1,240 pts, closest 2 mm".
- **Cozy winter.** A warm wooden café counter at night, snow at the windows, string lights, steam curling from the
  mugs and marshmallows bobbing. No characters or brands from anywhere else.
- **Distinct from the listed itch.io games** (none of them is a precision-sliding game), but see the freshness check above: the mug-slide verb itself has precedents. The theme (cocoa,
  café counter, mugs) and the name are original. A web search for "Cocoa Brink" on 9 Dec 2026 found no game with that name.

Slug: `cocoa-brink`. Tagline: "Slide it close. Not too close."
