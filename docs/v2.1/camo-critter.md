# Camo Critter v2.1 — sticker hunt (#8), coats, Weekly Remix (#10)

Builds: all (Camo is not a jam-frozen entry). CrazyGames-readiness changes are in `crazygames-readiness.md`.
Evidence: `dist/qc/v2.1/camo-critter/` (`desk|mob-NN-*.png`, `sheet-*.jpg`, `*-result.json`).

## 1. Review
- v2 deferred C3 (sticker collection) with a ready design (`docs/v2/camo-critter.md` §6) and C4 (weekly remix).
- 32 rooms, 7 themes (room i → theme i % 7: 5/5/5/5/4/4/4 rooms). Only collection so far: 7 critters by stars.
- Level data is seeded (`levelDef`), so a sticker spot and a weekly room can be derived from seeds with no new art.

## 2. Design (numbers)
**Stickers.** One per room (32). Spot = deterministic pick (`rng(seed+99)`) among the room's upward surfaces
(normal.y ≥ 0.8, inside the room) where copying that surface gives ≥ 85 % camo in some pose, ≥ 0.9 m from the start
spot. Shown as a 0.16 m gold star disc lying on the surface, slowly turning. Collect = **win the room while the
critter is within 0.6 m of it with ≥ 80 % camo**. Not in the Daily or the Weekly room.
HUD pill under the camo meter during the hide phase (hidden during the level-1 tutorial): "✨ A sticker is hidden in
this room" → "✨ On the sticker · needs 80% camo" → "✨ On the sticker! Survive to peel it". One-time hint toast.
Win card line: "✨ Sticker peeled! Toy Shop 5/5 · Candy coat unlocked! Wear it in Stickers."
**Album** (title button "✨ Stickers n/32"): 7 theme rows with room slots and the set reward.
**Coats** (full theme set → cosmetic starting paint, camo maths unchanged): Quilt (plaid), Gingham (checker),
Ladybird (dots), Candy (stripes), Bookworm (wood), Deckchair (stripes), Mosaic (checker). One worn at a time; "Plain coat"
removes it.
**Weekly Remix.** UTC week n = floor((day+3)/7) (Monday 00:00 UTC). Room = `weeklyDef(n)`: theme (3n+1) mod 7, seed
700001 + n·104729, difficulty 12 (between level 13 and the Daily's 14). Unlimited tries; board `week-<n>`, score as the
Daily (1000 + camo×10 if you survive, camo×4 if caught); **survive with 90 %+ camo (3★) → that week's 🎀 ribbon**
(counted in the album). Title button "🔀 Weekly Remix · New room · 4d 13h left" / "Best 1970 · …" / "🎀 earned · new in …".
A win counts for the streak like any level. Pause helpers (+10 s, X-ray) and the once-per-session second chance work
as in the Daily.
**Save** (old saves: defaults): `stk:[]` rooms peeled, `coat:-1`, `wk:{[n]:best}`, `rib:[]`, `stHint`.

### Acceptance checklist
- [x] Old v2 save (no new fields) loads: Play Level 4, 0/32, no coat
- [x] Album: 7 sets, 32 slots, 7 locked coats; Done button visible (desktop + phone)
- [x] Real tap onto the sticker + Copy reaches ≥ 80 %; pill text changes; pill hidden in the seek phase
- [x] Real win peels it; completing a set unlocks its coat; saved; coat can be worn and persists after reload
- [x] Locked coat explains how to unlock it
- [x] Weekly room starts from the title, has no sticker, result shows "Remix done!", ribbon rule, score recorded for `week-<n>`
- [x] Win buttons in view without scrolling; 0 console errors at 1280x720 and 390x844

## 3. Implementation
`world.js`: `weeklyDef`, `THEME_NAMES`. `game.js`: save fields, `COATS`, `stickerSpot`, sticker mesh/animation,
`stkUI`, win/caught weekly branches, `openStickers`, `basePaint`, title labels, debug `stickers()`, `weekly()`, `scr()`.
`index.html`: Weekly button, Stickers button, `#stkPill`, `#winStk`, `#stkP`. `style.css`: v2.1 block.
game.js 46.5 KB → 54.7 KB (incl. CrazyGames fixes).

## 4. Tests — `tests/v2.1/e2e_camo.py desk|mob` (real mouse 1280x720 / touch 390x844)
Desk 31/31, phone 31/31, 0 console errors. The sticker hop is a real tap at the sticker's projected point (read with the
read-only `__game.scr()`), Copy + tap, Ready; both seeks (Toy Shop level 4 and the Weekly room) were **won for real** on
both sizes (no `debugWin` needed). Setup helper: `stk=[10,17,24,31]` written to localStorage + reload (to reach the
set-complete path). Screens looked at: title, album (empty / coat worn), hide with sticker, on-sticker pill, win with
peel line, weekly hide/win, title after weekly. The sticker is small on screen (judged readable in a crop).
Regression (old v2 daily test `tests/shared/e2e_daily_camo_critter.py`): see final report.

## 5. Not verified / owner decisions
- Whether real players find stickers without more hinting (no human test). The spot can be on a patterned surface;
  85 % reachable by copying was checked by the code, not per room by hand (rooms 4 and the weekly were played).
- `week-<n>` boards were only exercised offline (local best); server accepts any `[a-z0-9:_-]` id.
