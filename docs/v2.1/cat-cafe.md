# Purrfect Cat Café v2.1 — streak cat accessories (#2), Rush result layout (#3)

Evidence: `dist/qc/v2.1/cat-cafe/`.
## Review
Milestones unclaimed ("no cosmetic that is not also an economy item"). Rush result at 1280x720: "Back to café" at 745 px.
## Design
- Milestones 3/7/14/30 unlock **cat accessories** worn by every cat: Bell collar, Flower crown, Chef hat, Gold collar
  (procedural spheres/torus/cylinder; no earnings effect). Chosen in Cats ("🔥 Streak styles"), "None" default.
- Rush result: Leaderboard / Share / Back to café directly under the next-goal panel; nickname prompt last.
### Acceptance checklist
- [x] Old save → first served order = day 3 → Bell collar unlocked (toast), worn by both cats, persists after reload
- [x] Locked accessory explains itself; Back to café / Leaderboard / Share in view at 1280x720 and 390x844; 0 console errors
## Tests — `tests/v2.1/e2e_cat.py desk|mob`: 14/14 each (Rush via `rushServe()` / `endRush()`, named helpers; the
3 `rushServe()` calls served 0 customers in this run — the layout check does not depend on it).
Collar was small in the first screenshot crop and was enlarged (re-run in the regression batch).
## Not verified: how the accessories read at default zoom on a real phone.
