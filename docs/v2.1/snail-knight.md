# Snail Knight v2.1 — S3 loot auto-pick fix, S4 duplicate forks, idle playtest; no midgame on Daily "Home"

Requested by the coordinator during v2.1 (independent review S3 High, S4 Low), plus the Weekly Pilgrimage (below).
## S3 (High): unattended loot card never resolved
`lootCard()` built `ev = { s: null, opts: [], busy: 0 }` without `t`, so `ev.t += dt` gave NaN and the auto-pick timer
never fired: an idle knight stalled at the first non-scripted loot card. Fix: `t: 0` (same one-liner as the hotfix
shipped to main separately).
**Idle playtest** `tests/v2.1/e2e_snail_idle.py desk|mob [seconds]`: real clicks only for the scripted opening (title
"Ride on!", the recommended option / Equip on the two scripted cards, which wait for the player by design), then **no
input at all**; `?debug=1` only for `timeScale=3`. Desk (300 s wall): 1 non-scripted loot card appeared and resolved by
itself after 11.7 s wall, distance 60 → 258 m, 0 console errors. Phone run: see the regression summary.
## S4 (Low): a fork could offer two identical routes
`makeFork()` could repeat (biome, danger, loot). Fix after generation, with **no extra RNG draws** (so every road that
had no duplicate is unchanged, daily roads included): a duplicate gets the next loot type, then the next danger level.
Node check over 3,000 seeds × (main + daily) × 5 distances = 30,000 forks: **679 duplicates before, 0 after**
(`node tests/v2.1/snail_forks.mjs`; the "before" number was measured on the unpatched logic.js via `git stash`).
## Also
Daily result "Home" no longer requests a midgame (navigation button; CrazyGames rule).

## Weekly Pilgrimage (research doc §RPG: "Weekly Pilgrimage with a fixed destination and a cosmetic reward")
**Design.** One seeded road per UTC week (Monday 00:00 UTC; seed 900000 + week), **16 stops** to that week's shrine
(8 shrine names rotate): foe, fork, foe, friend, foe, fork, friend, foe, foe, fork, foe, friend, foe, fork, foe, and the
guardian at the shrine gate (the Daily boss). Same rules and loaner kit as the Daily Road (level 6, Fine items; main-road
upgrades, gear and ads never apply; score = treasure; fainting ends the trip; +30 % for arriving). The starting zone is
one lower (3) so the guardian has the Daily boss's zone (7). Deterministic and fully offline: the trip is a pure
function of (week, choices, Perfect taps); the choice log is saved after every stop and a reload resumes by replaying it.
Unlimited rides per week, best counts, board `pilgrim-<week>` (local best when there is no nickname or no network).
**Reward:** reaching the shrine the first time in a week earns that week's **shell paint** (8 paints rotate: Meadow,
Sunset, Lilac, Sea glass, Honey, Rosebud, Moonstone, Ember), worn at once and switchable in Camp ("Gear colours" or any
earned paint). Looks only: no stat effect, and trips always use the loaner kit. No streak (the streak stays daily).
UI: purple title button "🏔 Weekly Pilgrimage" with "To the <shrine> · 🎨 <paint>" / "Pilgrimage in progress" /
"🎨 <paint> earned · best n"; first-ride intro card; result card with the paint line; Leaderboard tab "This week's
Pilgrimage". S3/S4 untouched: loot cards keep `t: 0`, forks go through the de-duplicated `makeFork()`.
**Balance (node, `tests/v2.1/snail_pilgrim_sim.mjs`, 60 weeks vs 60 daily seeds):** auto choices, no Perfect taps:
pilgrimage finish 27/60, median treasure 321 (daily 37/60, 262); auto + all Perfect: 40/60, 564 (daily 44/60, 386).
Every run replays from its log to the identical score; 0 duplicate fork routes; same week = same road.
**Tests (real input):** `tests/v2.1/e2e_snail_pilgrim.py desk|mob`: 13/13 each, 0 console errors. Every card answered
with a real click/tap on the recommended option, Perfect rings tapped; the page is reloaded after 4 stops and the trip
resumes at the same stop with the same treasure; both sizes reached the Shrine of the Sleeping Stone and earned the
Sea glass paint (applied to the 3D shell; Camp switch to gear colours and back verified). `?debug=1` only for
`timeScale=3`. Fixed in testing: the first-ride intro card did not resume the ride ("Set off!" left the game paused).
**Not verified:** real players' finish rate; offline behaviour was not tested with the network actually cut (the trip
uses no network; leaderboard submits fail silently as for the Daily).
Observation: on the title right after returning from a trip the snail sits behind the logo in the screenshot taken
0.8 s later (camera still easing back); not investigated, same toTitle() path as the Daily Road.
