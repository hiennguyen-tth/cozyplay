# Inkfog Isles: ideation

The concept was not re-ideated here: the owner approved concept #2 "Inkfog Isles" from
`docs/research/RPG_EXPLORATION_RESEARCH.md` (score 30/35: hook 4, retention 4, novelty 4, GIF 5, feasibility 4,
mobile+desktop 5, ads 4). This file records the decisions taken when turning that pitch into a buildable game.

## Kept from the pitch
- Sail into fog; a radius around the boat lifts it; a parchment map inks itself in real time.
- The map is the score and the shareable artifact (export as an image).
- Lamp oil is the clock: the return voyage is part of the risk (soft push-your-luck).
- Daily Isle: everyone charts the same seeded island (`LB.dailySeed()`), with its own leaderboard.
- Commissions at the harbour board, fame ranks, an atlas of your maps.

## Cut or deferred (scope for a first release, honest list)
- Landing and walking on the island, climbing peaks: cut. The spyglass gives the "see further" moment instead.
- Diving bell, glider, bigger boats as separate models: cut. Fame ranks give oil/lamp/speed upgrades in voyages.
- 3D flip-book atlas: replaced by a 2D grid of saved map thumbnails.
- "See the world's best map" view: needs server storage of maps; not built (the leaderboard shows scores only).
- "Hire a guide gull" rewarded ad: not built (one rewarded refill and one fame doubler are enough ad surface).

## Overlap guard (Postcard Planet)
Postcard Planet is real landmarks on a globe with passport stamps and photo mode. Inkfog Isles uses only invented
islands, invented names (syllable generator) and invented wonders (Stone Arch, Sleeping Turtle, ...). No real places,
no globe, no stamps or passports, no photo mode. The shareable item is a hand-inked map, not a photo.
