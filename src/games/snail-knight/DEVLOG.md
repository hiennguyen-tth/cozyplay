# Snail Knight: The Long Way: development log

All times UTC. Built by the CozyPlay studio team (AI-assisted, Claude, under the owner's direction) after the owner
approved concept #1 of docs/research/RPG_EXPLORATION_RESEARCH.md. Entries record what was actually done and observed.

## 2026-12-09T10:45:38Z: Kickoff
- Read RPG_EXPLORATION_RESEARCH.md (concept, risks), SPEC.md, RESEARCH-competitive.md, build.py, site.json,
  tools/portal/*.py, lanternfall (RPG systems, title/HUD conventions) and hushlight (IDEATION/GDD/DEVLOG/tests pipeline).
- Constraints noted: own folder only (src/games/snail-knight/, no shared files with Inkfog Isles), do not touch
  wrap-the-moon / one-yank-dinner, do not add to site.json, do not deploy.
- Leaderboard server: functions/api/_lib.js has an allow-list (GAMES) that does not contain snail-knight, so the
  Daily Road board needs a one-line server change there (planned, documented when done).
- Biggest research risk to design against: "idle feels passive in the first 60 s". Milestone 1 is a vertical slice
  of the first minute (scripted encounter, fork, visible equip) tested with real input before the rest is built.

## 2026-12-09T11:11:58Z: Milestone 1, vertical slice of the first minute
- Built logic.js (pure deterministic rules, runs in node), world.js (endless curving road, pooled terrain chunks with
  biome-blended vertex colours, instanced props, sky/day-night, weather, particles, actors, landmarks), hero.js (snail +
  knight; every gear slot changes the model), audio.js, game.js (state machine, cards, timing ring, HUD, save).
- First render bugs found by looking at screenshots: terrain triangles were wound downward (culled, the world looked
  like floating trees on sky), camera too close, shell too big. Fixed.
- tests/slice.py: fresh save, real clicks/taps only, 1280x720 and 390x844, GAME time measured with info().playT
  (software WebGL renders ~2.7 fps here, so timeScale=4 is set; the 0.05 s dt cap is unchanged).
  Observed (desktop / mobile were within ~1 s): encounter card at 6.3 s, Charge clicked, ring tapped, Twig Lance
  equipped by a click at 17.2 s (the garden stick in his hand becomes a steel lance with a green pennant: visible in
  the screenshot), fork card at 32.2 s, Mushroom Wood chosen at 35.6 s, chest opened at 50.3 s and a helm equipped at
  56.5 s (red cap becomes a helm). 0 console errors after filtering 2 harness artefacts (the ad script is blocked
  offline -> "Failed to load resource"; swiftshader "GPU stall due to ReadPixels" driver warnings from screenshots).
- Honest miss: the bot's ring taps landed but were never "Perfect" at ~3 fps x timeScale 4 (the ring moves ~0.35 of
  its scale per frame, the Perfect window is +-0.17). This says nothing about human timing; Perfect detection is
  re-tested at timeScale 1 in the full playtest.
- Looked at every slice screenshot. Fixes from that: close-up camera during loot/equip/nap (the equip moment was
  tiny from the riding camera), portrait title layout (snail was hidden behind the cards).
- Pacing sim (tests/sim.mjs) first run exposed balance bugs: win rate fell to 26% (foes outscaled the knight), 0 faints
  (regen too high), Atlas 93% full after 1 h, all-Legendary gear at 8 h (luck too strong). Retuned power curve, regen,
  luck, biome unlock zones and landmark odds; numbers are in GDD.md.

## 2026-12-09T11:54:23Z: Full build, server change, first full playtest
- GDD.md written with numbers from tests/sim.mjs. Further balance bugs the sim caught: "Treasure" standing orders earned
  less than "Balanced" (faint coin loss was 10% of an uncapped bank, perilous roads paid too little). Fixed: faint loss
  capped at 20+8*zone, road rewards 0.9/1.45/2.6. Daily badge tiers set from the simulated score distribution.
- Leaderboard server: added 'snail-knight' to GAMES in functions/api/_lib.js (one line, same as other games). Verified
  locally with `wrangler pages dev` + local D1: POST /api/score and GET /api/top for snail-knight return 200 and the row;
  an unknown game still returns 400. Not deployed.
- tests/playtest.py (real clicks/taps, Esc key, typing the nickname). Run 1 crashed on a TEST bug: it edited
  localStorage while the game page was open and the game's pagehide save overwrote the edit. The test now navigates to
  another same-origin page first. (That run also overlapped another team's `pkill -f chrome` at 11:03/11:13 UTC; its
  results are discarded.)
- Run 2, 1280x720 (11:37-11:53 UTC, completed): 7 forks, 12 foes, 7 friendly stops, 1 inn with a Camp upgrade bought by
  click, 4 equips, 1 card left alone (auto-picked after 8.8 game s), Perfect at timeScale 1: 1 of 2 attempts.
  Reload kept progress exactly (533.8 m, Lv 2, 128 coins). Save clock rewound 3 h: scroll "3 h 0 min at 50% pace",
  +7.67 km, +4,135 coins, 7 levels; rewarded double -> +8,270 (ad script blocked offline, so the shared adapter's no-fill
  fallback granted it; no real ad was shown). Daily Road: fainted at the boss (stop 12/12), 198 treasure, nickname saved,
  leaderboard shows the row (mocked /api), title shows streak 1, Bronze. 0 console errors (7 harness messages filtered).

## 2026-12-09T12:46:12Z: Fixes from the screenshots, final test runs, release package
- Fixed after looking at playtest shots: lantern looked detached (pole now planted in the shell, lantern hangs on a
  chain), portrait close-up/encounter cameras too tight, desktop title hid the snail behind the cards (view offset),
  fork camera, Amber Orchard ground was flat mustard, scarecrow had two pairs of eyes, the inn card's auto timer kept
  running while the player was in Camp (now reset whenever a modal closes; found when the phone playtest crashed).
- Mobile playtest run 2 crashed on that inn-timer issue (test drove Camp while the 9 s timer expired at timeScale 8).
- FINAL runs on the final code (11:56-12:45 UTC, after the other team's browser kills):
  tests/playtest.py both viewports exit 0, 0 console errors each (7 harness messages filtered: blocked ad script,
  swiftshader GPU-stall warnings). 1280x720: 7 forks, 13 foes, 7 friendly, inn + Camp purchase, 4 equips, auto-pick
  after 7.6 game s, reload kept 584.2 m / Lv 2 / 90 coins, 3 h rewind -> +7.76 km, +3,310 coins (doubled 6,710),
  Daily Road 198 treasure (fainted at the boss), leaderboard row shown, streak 1 / Bronze. 390x844: 7 forks, 14 foes,
  inn + Camp, reload kept 531.8 m, 3 h rewind -> +7.52 km, +4,652 coins (doubled 9,289), Daily 198 (same seed + same
  choices = same score). Perfect taps by the bot: 0 of 4 attempts in the final runs (1 of 2 in an earlier run), so
  Perfect detection is shown to work but the bot cannot hit it reliably at 1-3 fps.
  tests/slice.py exit 0: 1280x720 encounter 6.9 s, lance equipped 15.2 s, fork 31.0 s, second equip 56.7 s;
  390x844 encounter 7.4 s, equipped 18.4 s, fork 34.2 s, second equip 58.0 s (game seconds). 0 errors.
- tests/covers.py -> dist/covers/snail-knight-{land,port,sq,itch}.jpg + thumb.webp (looked at all of them).
- build_portal.py jam crazygames --games snail-knight: jam 2294 KB raw / 479 KB zip, crazygames 2292 KB / 478 KB
  (mostly vendored three.js). test_portal.py jam,crazygames snail-knight: exit 0, no errors, no external requests
  except the CrazyGames SDK (blocked offline by the test, as for every game).
- listings entry added to src/static/promo/listings.json (re-read first; others' entries kept). Not added to
  site.json, not deployed.
- Shipped source: 153 KB (153,195 bytes: index.html, style.css, 5 JS modules), over SPEC's 90 KB guideline (exception allowed).

## 2026-12-10T02:49:32Z: Acceptance notes fixed (N1, N2, S2, D2, AI credit)
- N2: debug helpers (choose, tap, debugDist, debugCoins, settable timeScale) exist only with ?debug=1 on
  localhost/127.0.0.1 and never when window.CZ_PORTAL is set (portal builds). Using debugDist/debugCoins marks the save
  (sv.dbg) and blocks all leaderboard submits for it. Tests now load ?debug=1 via the harness.
- N1: interstitials go through breakAd(): only after an explicit player click (inn option, Daily end buttons), never
  after an auto-pick, at most one per 3 min from the game (the portal adapter adds its own limit).
- S2: found the real cause: actors flagged noBob (signpost, inn, landmarks) never grew from their 0.001 spawn scale, so
  they were invisible. Fixed in world.js; bigger signpost with biome-coloured arrows; wide fork/inn camera; inn moved
  further from the road.
- D2: GDD section 12 acceptance checklist (A1-A15). AI credit line in Settings and How to play.
- Session restarted mid-run once; all evidence below is from one fresh chain (02:32-02:49 UTC) on the final code,
  in dist/qc/snail-knight/: build_portal exit 0; gating.py exit 0 (no flag: helpers undefined, timeScale stays 1;
  with flag on 127.0.0.1: present; jam + crazygames packages with ?debug=1: undefined; inn left to auto-pick: 0
  interstitial calls; inn clicked: 1); slice.py exit 0, 0 errors; playtest.py exit 0 both sizes, 0 errors;
  test_portal exit 0. Source now 155,691 bytes.
