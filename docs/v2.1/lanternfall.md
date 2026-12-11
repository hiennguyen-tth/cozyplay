# Lanternfall v2.1 — run summary layout (#3)  (website / CrazyGames / itch builds only)

All changes inside `/*<v2>*/` blocks; jam package byte-identical (12/12 files). Evidence: `dist/qc/v2.1/lanternfall-layout/`.
## Review
acceptance-v2 §5: Home at 768 px (1280x720, revive offered); phone ranked summary Home at 873 px.
## Design
`v2Summary()` regroups the summary: optional revive, then **[Home | Play again]** in one row, then
[Leaderboard | Share]; the nickname box moves to the end. Tighter spacing when height ≤ 900 px. Home never requests a
midgame (navigation, CrazyGames rule); Play again requests none while the revive offer is shown (as in v2).
### Acceptance checklist
- [x] Adventure summary (revive offered, nickname box) and ranked summary: all action buttons in view without scrolling at 1280x720 and 390x844
- [x] Nickname box after the buttons; Home → title; 0 console errors; jam unchanged
## Tests — `tests/v2.1/e2e_lantern_layout.py desk|mob`: 11/11 each (runs ended with `debugDie()`, named helper).
Website build shows "🎁 Bonus: revive once" because AdSense is not ready in the test (honest label, see readiness doc).
