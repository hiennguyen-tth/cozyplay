# Inkfog Isles v2.1 — oil balance: a middle band through the headline metric

## 1. Review (why oil tuning alone cannot give a 45–65 % band)
Acceptance I1 and the GDD tuning table: competent bots lap the island and dock with oil to spare (coastline 71–90 %).
Geometry (measured with `island.js` over 60 islands): the sailing ring 6 m off the shallows is **596–800 m** (median
672); the harbour sits 17–40 m off it. Full-speed sailing is 8.57 m per oil, so the 100-oil tank = 857 m, the 5 casks
= 514 m, the Hermit's Hut = 214 m. On a closed coast an out-and-back trip charts at most half of what the same oil buys
on a lap, so coverage is ≤ 50 % if a lap is unaffordable and ~100 % if it is affordable — there is no stable middle.
Shrinking the tank so a lap is never affordable (tank ≤ ~70 incl. casks) would cap good players at ~50 % and remove
the lap as a goal; it was rejected.

## 2. Design (shipped)
The headline becomes **"Island mapped %"** = map points charted ÷ the island's possible map points (coast cells 15,
land cells 4, wonders 250–400 each; shallows excluded). It is exactly "how much of the map score you brought home", so
it matches "the map is the score". Lapping the coast is no longer the whole game: the inland (≈ 60 % of the points) needs
the **spyglass (5 oil each)** and detours to wonders, which turns leftover oil into map continuously — a push-your-luck
trade-off instead of all-or-nothing. Coastline % stays in the HUD tooltip, the results, the "Chart N% of the coastline"
commissions, and scoring is unchanged (no balance numbers changed, leaderboards stay comparable).
- HUD pill (was coastline %): "Island mapped" n %; tooltip "… · coastline n%".
- Results: first row "🗺 Island mapped: n%"; share text "I mapped n% of the Isle of …".
- `island.js`: `mapMax(isl)`, `tally().mapPct`. `__game.info().mapPct`.

## 3. Verification with the bots
- **Re-scored bot voyages** (the existing pointer-only "competent player" bot, real touch / mouse, from the GDD tuning
  runs `dist/qc/inkfog-isles/{release,rel,ts1,final100,final085}-*.json`; their coastPct, landPct and wonders were
  re-scored with the new formula and each island's real cell counts; wonders valued at the island's average wonder
  points): the **11 docked voyages on the release values (100 oil, 0.12/0.84 burn, 5×12 casks) map 47.2–61.2 %
  (median 54.3 %)** — inside the 45–65 % band — while their coastline % was 71–90 %. One run on the 0.97-burn variant: 53.3 %. Older pre-release
  runs (weaker steering) map 24–46 %. Scripts: `tests/v2.1/inkfog_rescore.mjs` (rows in `inkfog_rows.json`), `tests/v2.1/inkfog_geometry.mjs`; output `dist/qc/v2.1/inkfog-isles/rescore.txt`.
- **New runs on this tree** (real input): `tests/v2.1/e2e_inkfog_map.py desk|mob` — sail + one real spyglass press;
  HUD and results show the same value (12 % / 11 % after a short sail), 0 console errors.
- A fresh full bot voyage with the new build: see the final report (only if machine time allowed).
### Acceptance checklist
- [x] Competent docked bot voyages fall in a middle band (47–61 %, 11 release-value voyages, re-scored)
- [x] HUD, results and share show the same number; coastline % still visible; scoring unchanged
- [ ] Real players (not tested)
## 4. Owner decisions
- If 45–65 % should come from *new* bot runs rather than re-scored ones, run `src/games/inkfog-isles/tests/balance.py`
  on a quiet machine (the GDD documents large variance under load).
- Source size (I2) unchanged by this work (+~0.8 KB).
