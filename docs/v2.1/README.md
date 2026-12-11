# CozyPlay v2.1 — what was built (branch `v2.1`, not pushed, not deployed)

Date 2026-12-10. Team roles: reviewer → designer → developer → QA (AI agents). Machine: shared 2-core box, headless
Chromium + SwiftShader (2–9 fps); wall-clock pacing is never judged. Evidence: `dist/qc/v2.1/` (gitignored, local).
Test scripts: `tests/v2.1/` (committed). Every result below was observed in a run; helpers are named in each script.

| # | Item | Games | Doc |
|---|---|---|---|
| CG | CrazyGames readiness (coordinator top priority, from `docs/compliance/CRAZYGAMES_READINESS.md`): SDK loading/gameplay events, honest rewarded labels, no midgame on navigation, Camo submission fixes, Shout Hop respawn event, OYD AZERTY | all CG builds, camo, shout-hop, OYD | `crazygames-readiness.md` |
| 1 | #8 collections: Camo sticker album + coats, Wash clean shelf + looks, Postcard continent sets | camo, wash, postcard (v2 builds only) | `camo-critter.md`, `wash-3d.md`, `postcard-planet.md` |
| 2 | Streak milestone rewards (3/7/14/30) that were left unclaimed | snow-globe (globe trims), cat-cafe (cat accessories), postcard (traveller colours), wash (nozzle/water looks) | per-game docs |
| 3 | Result layouts: key buttons without scrolling at 390x844 and 1280x720 | lanternfall summary (v2 builds), cat-cafe Rush, snow-globe Catch (+ Camo/Shout/OYD at 821x462 / 907x510 under CG) | `lanternfall.md`, `cat-cafe.md`, `snow-globe.md` |
| 4 | #10 cheap content cadence: weekly seeded remix | Camo Weekly Remix room, Postcard Weekly Quest | `camo-critter.md`, `postcard-planet.md` |
| 5 | New-games polish | OYD larger portrait framing; Snail Knight Weekly Pilgrimage + S3 loot-timer fix + S4 duplicate forks + idle playtest; Inkfog oil: design analysis | `one-yank-dinner.md`, `snail-knight.md`, `inkfog-isles.md` |

Cross-cutting rules kept: no ad buttons during active play; rewarded is opt-in and now labelled "▶ Watch ad" only while an
ad can actually play (otherwise "🎁 Bonus", granted without an ad); one ad type per screen; jam (OpenGame) packages of
Lanternfall and Postcard Planet byte-identical to `src/static/dist/jam-*.zip` (`tests/v2.1/jam_freeze.py`,
`dist/qc/v2.1/jam/jam_freeze.json`); privacy notes, IP notices and AI disclosures untouched (no new network calls, no
new data collected). `src/` stays readable; builds minify.

Global test runs (all on the final tree; logs in `dist/qc/v2.1/logs/`): `node --test tests/shared/*.test.mjs` 37/37;
`python3 build.py` exit 0; `build_portal.py` (default, `crazygames jam --games` the 4 new games, `itch`) exit 0;
`test_portal.py jam,crazygames` for all 11 games: 22/22 reach play, 0 errors; CrazyGames smoke with a logging SDK mock
for all 11 (`tests/v2.1/cg_smoke.py`): 11/11; jam freeze: 12/12 and 65/65 files identical.
Final foreground regression (final tree incl. the Snail Knight Weekly Pilgrimage; logs in `dist/qc/v2.1/final2/`):
- Unit/logic: `node --test tests/shared/*.test.mjs` 37/37; `tests/v2.1/snail_pilgrim_sim.mjs` (60 weeks: replay
  identical, 0 duplicate forks); `snail_forks.mjs` 0/30,000 duplicates; Snail and Inkfog `tests/sim.mjs` pass.
- Builds: `build.py`, `build_portal.py` (default, `crazygames jam --games` the 4 new games, `itch`) exit 0;
  `test_portal.py jam,crazygames` 22/22 reach play, 0 errors.
- CrazyGames: cg_smoke 11/11, cg_camo 33/33, cg_shout 10/10, cg_oyd 13/13; website ads test 5/5.
- v2.1 e2e, 1280x720 + 390x844 (each size): camo 31/31, wash 21/21, postcard 22/22, snow 12/12, cat 14/14,
  lanternfall layout 11/11, OYD portrait 3/3, inkfog headline 6/6, **snail pilgrimage 13/13** (reached the shrine for
  real on both sizes), snail idle 4/4 (420 s without input: 1 and 2 loot cards resolved by their timer).
- Older v2 tests (`tests/shared/`), both sizes: camo 33, snow 26, cat 30, postcard 29, shout-hop 28, lanternfall 29,
  **wash3d 35** (test updated to the v2 pre-job card: it failed on this tree and on baseline 23e112a before).
  One snow desk run hit my 145 s shell timeout and was re-run with a 400 s limit (pass); no test assertion failed.
- Jam byte-compare at the end: lanternfall 12/12, postcard-planet 65/65 identical; frozen zips unchanged in git.
