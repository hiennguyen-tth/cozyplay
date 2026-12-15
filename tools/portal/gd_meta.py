#!/usr/bin/env python3
"""Write dist/gd-assets/<slug>/meta.json for the GameDistribution upload form.

  python3 tools/portal/gd_meta.py

Texts are written for the GD build specifically: no online leaderboards, no community postcards, no sharing, nothing is
sent anywhere (those features are removed from this build - see docs/gd/README.md). Controls are the real ones of the
shipped code (taken from src/static/promo/listings.json, checked against the games). width/height = the reference
landscape size the games were tested at; every game is responsive (fills any iframe size, desktop and phone).
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
L = json.loads((ROOT / "src" / "static" / "promo" / "listings.json").read_text(encoding="utf-8"))
IDS = json.loads((ROOT / "tools" / "portal" / "gd_ids.json").read_text(encoding="utf-8"))
SAVE = " Progress and best scores are saved in your browser on this device."

META = {
    "camo-critter": dict(genre="Puzzle", tags=["hide and seek", "camouflage", "puzzle", "casual", "3d", "cute", "daily challenge"], description=(
        "Camo Critter is a cozy hide-and-seek puzzle game set in miniature 3D dollhouse rooms. Tap a surface to hop your critter "
        "onto it, use the dropper to copy its colour and pattern, or pick a paint from the palette. Choose a pose that fits the "
        "spot: flat for rugs and tables, ball for cushions, tall beside books and bottles. Watch the Camo meter, press Ready and "
        "stay still while a seeker robot sweeps the room with its flashlight. Furniture blocks its light, but outlines over edges "
        "give you away. Across 32 levels and seven room themes, later stages add more seekers, lantern drones, busier patterns and "
        "less time. Earn up to three stars per room to unlock critter skins. A daily challenge room and a weekly remix room are "
        "generated from the date." + SAVE)),
    "wash-3d": dict(genre="Casual", tags=["cleaning", "relaxing", "satisfying", "simulation", "3d", "asmr"], description=(
        "Satisfying Wash 3D is a relaxing cleaning game. Every job puts a grimy object on a turntable in a sunny backyard: hold "
        "and drag to spray, and mud, moss, rust and soot wash away exactly where you aim. Spin and tilt the turntable to reach "
        "every side; each part sparkles when it is clean. There are 23 objects to restore, from a rubber duck to a muddy bicycle "
        "and a vintage car, with a before-and-after slider for every finished job. Earn coins for wider nozzles, more pressure, "
        "soap foam and a shine polish. The main mode has no timer and no fail state; Speed Wash and a daily challenge let you race "
        "your own best times." + SAVE)),
    "postcard-planet": dict(genre="Adventure", tags=["exploration", "travel", "geography", "3d", "relaxing", "casual", "trivia"], description=(
        "Postcard Planet is a relaxed 3D travel game on a tiny low-poly world. Spin the globe, pick one of 43 famous landmarks, "
        "from the Eiffel Tower to Hoan Kiem Lake, and fly your little propeller plane there. Each landmark sits on its own floating "
        "island diorama where you walk around, read fact signs, visit the stamp booth and collect country stamps in your passport. "
        "Your rank grows from Bronze to Diamond, and you can dress up your traveller. Photo mode adds filters and a postcard frame "
        "and saves a PNG. The Daily Mystery Destination gives you three clues to place a secret landmark on the globe: closer and "
        "faster scores more. No timer and no way to fail while exploring." + SAVE)),
    "snow-globe": dict(genre="Casual", tags=["builder", "winter", "christmas", "cozy", "idle", "3d", "relaxing"], description=(
        "Snow Globe Village is a relaxing winter builder inside a glass snow globe. Start with a holiday tree and a cottage, then "
        "place 16 kinds of decorations on glowing plots: a bakery, an ice rink with tiny skaters, a frozen pond, snowmen, lanterns "
        "and a toy train. Villagers make cheer over time; tap the gold stars above buildings to collect it and level up your "
        "village. Shake the globe to send snowflakes swirling, open an advent calendar door each day, complete season goals and "
        "switch to night mode for glowing windows, the aurora and fireworks. Snowflake Catch is a quick reflex mini-game with a "
        "daily round. Photo mode hides the interface for a clean picture." + SAVE)),
    "cat-cafe": dict(genre="Clicker", tags=["idle", "tycoon", "cats", "cafe", "cozy", "3d", "management"], description=(
        "Purrfect Cat Cafe is a relaxing idle tycoon game in a small 3D cafe diorama. Guests order lattes, cake, tea or milkshakes; "
        "tap their order bubbles to brew faster, then collect coins and tips. Upgrade four stations whose models change as they "
        "level up, pet cats for hearts and bigger tips, and clear tables so more guests can sit. Adopt 12 cats with their own "
        "names and habits, buy decor, hire a barista and a cleaner, and keep earning while you are away. Unlock a garden terrace and "
        "a rooftop lounge, then open another branch for a permanent boost. Daily Rush Hour is a 60-second daily challenge." + SAVE)),
    "lanternfall": dict(genre="Adventure", tags=["roguelite", "dungeon crawler", "turn-based", "rpg", "3d", "strategy", "daily challenge"], description=(
        "Lanternfall Daily is a turn-based roguelite dungeon crawler with warm low-poly 3D visuals. Your lantern lights only what "
        "is nearby and monsters act only after you move, so every step is a small decision. Choose the Knight, the Ranger or the "
        "Mage, then explore, fight, open chests and pick one of three perks at each level-up. Five monster types behave "
        "differently, and the Hollow Warden guards every fifth floor. The daily dungeon is generated from the date, with one "
        "scored attempt per day and unlimited practice runs; Adventure mode builds a fresh dungeon every run, where class levels "
        "unlock extra perks and lantern colours. Runs last a few minutes." + SAVE)),
    "shout-hop": dict(genre="Casual", tags=["platformer", "voice control", "microphone", "3d", "cute", "party"], description=(
        "Shout Hop is a 3D side-scrolling platformer you can play with your voice: hum or talk softly and Pip the chick walks, "
        "shout and Pip jumps, higher the louder you are. A quick mic check learns your voice range; the microphone is only "
        "measured for loudness on your device, never recorded or sent anywhere. Voice mode needs the browser's microphone "
        "permission; Tap mode works without it (hold Walk, charge and release Jump with the keyboard, mouse or touch). Guide Pip "
        "across 36 levels in three floating-island worlds with moving platforms, bouncy mushrooms, coins and checkpoints, earn "
        "three stars per level and spend coins on nine silly hats. A daily course is generated from the date." + SAVE)),
    "snail-knight": dict(genre="Adventure", tags=["idle", "rpg", "exploration", "3d", "cozy", "offline progress"], description=(
        "Snail Knight: The Long Way is a cozy idle exploration RPG. Sir Shelby rides his giant snail along an endless, procedurally "
        "generated 3D road through six biomes with day, night and weather. He rides by himself; you step in when it matters. "
        "Foes block the road: pick Charge, Shell-up or Bribe with the odds shown on each button, then tap when the rings meet for "
        "a Perfect bonus. At every fork choose the next biome, how dangerous the road is and what it favours. Loot is visible on "
        "the knight, and coins buy speed, health, luck and a bigger campfire. Close the game and he keeps riding for up to 8 "
        "hours. The Daily Road is a 12-stop run generated from the date." + SAVE)),
    "inkfog-isles": dict(genre="Adventure", tags=["exploration", "map", "sailing", "cozy", "3d", "relaxing", "daily challenge"], description=(
        "Inkfog Isles is a cozy exploration and map-making game. Sail a small boat into thick sea fog around a procedurally "
        "generated island; your lantern lifts the fog and a parchment map draws itself in ink as you explore coastlines, hills, "
        "forests and wonders. The map you bring home is your score. Lamp oil is limited, so every voyage is a push-your-luck "
        "choice between charting one more bay and making it back to the lighthouse. Use the spyglass, pick up oil casks and save "
        "your finished map as an image. A daily island is generated from the date, and uncharted voyages create endless new "
        "islands with ranks, ink colours and an atlas of your maps." + SAVE)),
    "one-yank-dinner": dict(genre="Casual", tags=["physics", "skill", "tablecloth trick", "holiday", "3d", "casual"], description=(
        "One Yank Dinner turns the classic tablecloth trick into a quick 3D physics game. A holiday dinner is set on a plaid cloth "
        "in a snowy log cabin: plates, bowls, mugs, glasses, candles, bottles, a teapot, a cake and a roast. Swipe in any direction "
        "to whip the cloth away. Pull fast and the dishes barely move; pull slowly and dinner rides along with the cloth onto the "
        "floor. Tall candles and bottles tip over if dragged too long, so every table is a small puzzle about which way to pull. "
        "Standing dishes score, clean tables build a streak multiplier, and later tables are fuller with grippier cloths. The "
        "Daily Feast is a set of five tables generated from the date." + SAVE)),
    "wrap-the-moon": dict(genre="Clicker", tags=["incremental", "clicker", "idle", "christmas", "space", "cozy", "3d"], description=(
        "Gift-Wrap the Moon is a cozy incremental game with one absurd goal: wrap the whole Moon like a present. Tap or swipe "
        "across the 3D Moon and a striped ribbon whips around it while a counter climbs toward the Moon's real surface area of "
        "37,936,000 square kilometres. Spend sparkles in the Workshop on wider ribbons and six kinds of helpers (elves, reindeer, "
        "bow cannons, sleighs, orbital spools and comets) that wrap on their own and visibly orbit the Moon. Twenty milestones "
        "named after real lunar places pin bows on the Moon and unlock ribbon colours; catch shooting stars for bonuses. When the "
        "Moon is covered, a giant bow ties itself on top and you can start the next Moon with a permanent speed bonus." + SAVE)),
}


def main():
    for slug, m in META.items():
        li = L[slug]
        inst = f"Desktop: {li['controls_desktop']}. Touch: {li['controls_mobile']}."
        if slug == "shout-hop":
            inst += " Voice mode asks for microphone permission; Tap mode needs no microphone."
        meta = {"name": li["title"], "slug": slug, "gd_game_id": IDS[slug], "genre": m["genre"], "tags": m["tags"],
                "description": m["description"], "instructions": inst, "width": 1280, "height": 720,
                "responsive": True, "orientation": li.get("orientation", "both"), "mobile": bool(li.get("mobile_friendly")),
                "languages": ["English"], "package": f"dist/gd-{slug}.zip",
                "thumbnails": ["512x384.jpg", "512x512.jpg", "200x120.jpg", "1280x720.jpg", "1280x550.jpg"]}
        d = ROOT / "dist" / "gd-assets" / slug
        d.mkdir(parents=True, exist_ok=True)
        (d / "meta.json").write_text(json.dumps(meta, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
        print("meta", slug)


if __name__ == "__main__":
    main()
