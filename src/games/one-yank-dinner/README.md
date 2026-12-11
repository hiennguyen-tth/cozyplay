# One Yank Dinner (`one-yank-dinner`)

A one-swipe physics toy. A cozy holiday dinner sits on a plaid tablecloth in a snowy cabin, and you whip the cloth
away. Things still standing score. Broken china uses up your spare dishes.

## Controls
- **Touch / mouse:** press anywhere and swipe in any direction. The cloth follows your finger, and when you let go it
  keeps the release speed (capped at 4.5 m/s). A slow drag just moves the cloth (and whatever rides on it).
- **Keyboard:** ←/→ (A/D) turn the pull direction by 15°, ↑/↓ (W/S) point straight up or down the screen. Hold
  Space or Enter to wind up the meter (0→1→0 every 1.8 s) and release to yank at meter × 4.5 m/s. Esc or P pauses.

## Features
- `physics.js` (pure, Node-testable): discs on a plane, with cloth friction (μ 0.16 → 0.38 by table), wood friction 0.45,
  disc-disc impulses with positional correction, a 1-D inverted-pendulum tip model for tall items, a fixed 1/240 s step,
  seeded table generator, run rules (5 spare dishes, Clean = +50 and +1 spare, ×0.25 streak multiplier up to ×3).
- `world.js`: procedural cabin (log walls, window with falling snow, fireplace, tree, string lights), table and chairs,
  10 dinnerware models built from Lathe/Rounded geometry, a 41×29 grid tablecloth that drapes over the table edges,
  and instanced shards and confetti. `audio.js`: WebAudio SFX plus an optional music box (off by default).
- Modes: **Dinner Party** (endless) and **Daily Feast** (seed `LB.dailySeed()`, the same 5 tables for everyone, no spares limit).
  Boards: `best`, `daily-<seed>`, `cleans` (lifetime clean tables). Rank badges run Bronze → Diamond, with a day streak
  and Share (`navigator.share`, or the clipboard; hidden on portal builds via `data-share`).
- **Server:** `/api/score` and `/api/top` only accept games listed in `GAMES` in `functions/api/_lib.js`, and
  `one-yank-dinner` has been added to that list (2026-12-09); it takes effect once the site is redeployed. Until then
  global submits are rejected (HTTP 400) and the leaderboard panel falls back to "Offline — showing your local best".

## Ads
- Rewarded (opt-in): `Ads.reward('extra-spares')` from the game-over card,
  "▶ Watch ad: +2 spare dishes, keep going". Once per run, never in the Daily Feast.
- Interstitial: `Ads.interstitial('retry' | 'menu')` only on the game-over card (Play again / Menu).

## Debug API (`window.__game`)
`state`, `phase`, `mode`, `start()`, `startDaily()`, `yank(dir, speed)`, `info()` (includes `lastYank` and the
per-table `log`), `physStats()`, `debugLose()`, `fast(n)` (game-time multiplier, used by the automated playtest
because headless software WebGL renders at only a few frames per second).

## Tests (`tests/`, not shipped in portal packages)
- `node tests/sim.mjs [seedsPerTier] [yanks]`: solvability per tier, a physics stability sweep, determinism, bot runs.
- `python3 tests/playtest.py [desk|mob|both] [outdir]`: real-input Playwright playtest (mouse, CDP touch, keyboard,
  button clicks). It writes screenshots and `report.json`.
- v2.1 (`docs/v2.1/one-yank-dinner.md`): ~30% larger dishes on portrait phones (camera), WASD read by key position (AZERTY ZQSD), game-over actions sticky with the nickname box last, no midgame on Menu or (while the rewarded continue is shown) on Play again.
