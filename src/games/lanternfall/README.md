# Lanternfall Daily (slug `lanternfall`)

Cozy-dark low-poly 3D turn-based dungeon-crawler roguelite. A lantern-lit hero (Knight, Ranger or Mage)
descends seeded dungeon floors, bumps monsters to fight, loots chests and picks 1-of-3 perks on level-up.
Everyone gets the same dungeon each UTC day (`LB.dailySeed()`); one ranked attempt, unlimited practice.

**Files:** `index.html`, `style.css`, `game.js` (Three.js rendering, UI, audio, input), `logic.js`
(pure deterministic rules: seeded mulberry32 PRNG, map gen, AI, combat, perks, bot; no Math.random,
runs in node). About 125 KB of code (budget 140 KB). No asset files: everything is procedural.

**Controls:** tap/click an adjacent tile, swipe, or WASD/arrows to move or attack. Tap a far tile to auto-walk.
Q = class skill, E = potion, 1-3 = scrolls (or perk choice), Space = wait, Esc/P = pause.

**Features:** 3 classes with skills (Shield Bash, Volley, Fireburst). 5 monster AIs (chaser slime/wisp,
ranged archer, slow golem tank, summoning shaman) plus the Hollow Warden boss every 5 floors, with a
telegraphed 3x3 slam. Potions, 3 scroll types, and weapon/armor/charm gear with stat rolls that auto-equip
when better. 17 perks (4 unlocked by class level). Fog of war with FOV, rising tile reveal, doors, chests, a swirling stairs
portal, 4 colour biomes, and instanced decor: flickering wall torches (3 pooled lights), banners, chains,
cracks, moss, puddles, rugs, bones, pebbles and dust motes. Walls between the camera and the hero lower
automatically. Mouse hover highlights the target tile. Juice: hit flash, damage numbers, particles, screen shake (off under
reduced motion), coins fly to the HUD. WebAudio SFX and optional music.

**Competitive:** boards `daily-<seed>` (ranked daily score), `best` (adventure score) and `deepest`
(adventure floor) via `LB.openPanel`. Score = floors×1000 + kills×50 + gold. The ranked attempt is
consumed at start, and its action log is saved every turn, so a reload resumes it via `replay()`. Also:
daily streak, weekly season badge (Bronze→Diamond from this week's best), share button and nickname prompt.
Meta: class XP and levels (adventure gets +1 max HP per level and extra perks; Daily runs always use base
stats and the base perk pool), and lantern colours unlocked by total class level.

**Ads:** rewarded `Ads.reward('revive')` ("▶ Watch ad: revive once", summary screen) and
`Ads.reward('reroll-perks')` (perk modal). Both are offered only in practice/adventure, never in a ranked run.
Interstitial `Ads.interstitial('run-end')` fires only from the summary's Play again / Home buttons.

**Debug API** `window.__game`: `state`, `s`, `score()`, `start()`, `startDaily()`, `startRun(seed, cls)`,
`step(dir)`, `act(code)`, `autoplay(on, ms)`, `pick(i)`, `debugFloor(n)`, `debugXp(n)`, `debugDie()`, `timeScale`.

**Save:** `localStorage['cozyplay.lanternfall']` holds class XP, selected class and lantern, settings, the
daily ranked record and log, streak, weekly best and bests.

## v2 (website / CrazyGames / itch builds only; see docs/v2/lanternfall.md)
The OpenGame jam build is frozen until the jam closes: v2 code sits in `/*<v2>*/ … /*</v2>*/` (and `<!--<v2>-->`)
blocks that `tools/portal/build_portal.py`'s `jam` target strips, so `dist/jam-lanternfall.zip` stays byte-identical
to the submitted entry. v2: new players (no finished run, no class XP, never started a ranked run) get
"▶ Learn the ropes · practice" as the main button and a one-time "Your one ranked try today" confirm on Ranked; zero
streak/season chips are hidden or reworded; a low-HP potion nudge (≤30 % HP with potions: the potion button pulses,
one toast per run); the run summary shows a class-XP bar and the next lantern unlock; the revive offer appears at most
once per session, and when it is on the summary, Play again / Home do not show an interstitial. New save fields:
`runs`, `rkOk`.
- v2 shared daily kit (website/CG/itch only, inside `/*<v2>*/` blocks): `_shared/daily.js` = title label under "Today's Descent", UTC reset, forgiving streak (**any finished run counts**, ranked or not; was: ranked starts only). The old `sv.streak` update is kept for the jam build only (`/*<jam>…</jam>*/`). Streak milestones 3/7/14/30 gift the next locked lantern colour (`sv.lanG`, cosmetic; ranked stays fair). Run summary: `_shared/nextgoal.js` panel (class levels to the next lantern) + daily/streak chips; ranked share = kit emoji line. Debug: `__game.daily`.
- v2.1 (v2 builds only, `docs/v2.1/lanternfall.md`): compact run summary (Home | Play again row, nickname box last); Home never requests a midgame.
