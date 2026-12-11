# Postcard Planet v2.1 — continent sets (#8), streak rewards (#2), Weekly Postcard Quest (#10)

**Jam rule:** all code is inside `/*<v2>*/` blocks (CSS added inside the existing final v2 block; a separate block added
a stray newline to the jam CSS in my first try — caught by the freeze check and fixed). Jam package re-proved
byte-identical (65/65 files): `dist/qc/v2.1/jam/jam_freeze.json`. Evidence: `dist/qc/v2.1/postcard-planet/`.

## 1. Review
P1's second half (continent sets + traveller cosmetic) and P4 (weekly quest) were deferred; milestones left unclaimed.
43 landmarks: Europe 11, Asia 16, North America 5, South America 4, Africa 4, Oceania 3.

## 2. Design
- **Continent sets**: stamping every landmark of a continent completes its set: passport heading turns gold
  ("★ Set complete · Reef hat"), toast + confetti, and a traveller colour unlocks: Europe → Gold hat, Africa → Savanna
  shirt, Asia → Lacquer backpack, Oceania → Reef hat, North America → Forest backpack, South America → Rainforest shirt.
- **Streak milestones** (kit, granted once): 3 → Ember hat, 7 → Sunbeam backpack, 14 → Twilight shirt,
  30 → Midnight shorts. Migrated players get pending ones at boot.
- Passport → Traveller tab: "Rewards n/10" row (unlocked swatches selectable) + locked chips that explain themselves.
- **Weekly Postcard Quest**: 3 landmarks per UTC week (Monday start), seeded (same for everyone), from 3 different
  continents when possible. Landing at all 3 within the week → 🎀 quest ribbon (count shown in the passport).
  Title line "🗺 Weekly quest 0/3: Niagara Falls · Ha Long Bay · Milford Sound · 4d 13h left"; destination card tag
  "🗺 Weekly quest"; passport line with ✓ per place; toasts "🗺 Weekly quest 1/3: Milford Sound ✓" / "🎀 … complete".
- Also (CrazyGames rules): no midgame when leaving the Mystery result ("Back to globe" is navigation) — v2 only.
- Save (v2 builds): `gift`, `wq {w, got, done}`, `wqr`. The jam build ignores them.

### Acceptance checklist
- [x] Old save loads; quest for week 2971 = niagara, halong, milford (independently computed in node)
- [x] Landing counts for the streak → 3-day Ember hat; landing at a quest place counts it
- [x] Real click on the stamp booth (auto-walk + stamp) completes Oceania → Reef hat, gold heading
- [x] 3 quest landings → ribbon; passport line; persists after reload
- [x] Traveller rewards selectable; Reef hat applied; locked ones explain; title items in view; 0 console errors
- [x] Jam package byte-identical

## 3. Tests — `tests/v2.1/e2e_postcard.py desk|mob`
Desk 22/22, phone 22/22, 0 console errors (3 real flights per size: chip → Fly there). Toasts are queued one at a time
(v2), so the test waits for each message instead of reading them immediately (first run failed only on that timing).

## 4. Not verified / notes
- With a long toast queue on arrival (streak, achievement, reward, country, quest, stamp, nickname hint) the last
  message shows ~15 s after landing — acceptable but long; owner may want fewer toasts.
- Real-player discovery of the quest (only the title line, card tag and passport show it).
