# Snow Globe Village v2.1 — streak globe trims (#2), Catch result layout (#3)

Evidence: `dist/qc/v2.1/snow-globe/`.
## Review
Milestones "toast only, unclaimed" (no cosmetic; JS budget tight). Catch result at 1280x720: Leaders/Share at 731 px
(acceptance-v2 §5).
## Design
- Milestones 3/7/14/30 unlock **globe trims**: Silver, Rose gold, Frost, Aurora (colour of the brass rings and the name
  plate frame). Picked in Goals ("Globe trim · 🔥 streak rewards"), Brass default; granted once (`DL.claim`), pending
  ones at boot. Result line: "🔥 3-day streak! 🎁 Silver globe trim unlocked! (Goals)". ~1.4 KB of JS.
- Catch result: the four buttons now come right after "+N cheer"; the nickname prompt moved below them; the empty
  rank line takes no space until filled.
### Acceptance checklist
- [x] Old v1 save (real baseline save) loads with brass; daily catch → day 3 → Silver unlocked; trim applied to the 3D rings (material colour read back) and persists
- [x] Play again / Village / Leaders / Share in view without scrolling at 1280x720 and 390x844; nickname still offered
- [x] Locked trims explain themselves; 0 console errors
## Tests — `tests/v2.1/e2e_snow.py desk|mob`: 12/12 each. Catch ended with `endCatch()` (named helper, as in the v2 test).
Crop of the base checked visually (silver rings + plate frame).
