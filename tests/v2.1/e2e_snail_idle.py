#!/usr/bin/env python3
"""Snail Knight idle playtest (S3 regression): after the scripted first stops, the player never touches the game again.
Every loot card must resolve by its auto-pick timer and the knight must keep riding.
python3 tests/v2.1/e2e_snail_idle.py desk|mob [wall_seconds] [tag]

Real input only for the scripted opening (title Play, the recommended option / Equip on the two scripted cards, which
wait for the player by design). Then NO input at all. ?debug=1 on 127.0.0.1 is used only for timeScale=3 (speed-up).
"""
import sys, time
from lib21 import make

MODE = sys.argv[1] if len(sys.argv) > 1 else "desk"
WALL = int(sys.argv[2]) if len(sys.argv) > 2 else 300
TAG = sys.argv[3] if len(sys.argv) > 3 else "idle"
e = make("snail-knight", MODE, None, sub="snail-knight-" + TAG)
pg = e.pg
pg.goto(e.base + "/snail-knight/index.html?debug=1")
e.check("title", e.until("window.__game && __game.state==='title'", 180))
pg.wait_for_timeout(1000)
e.press("#bRide")
e.until("__game.state==='playing'||__game.state==='event'", 60)
e.ev("__game.timeScale=3")
# scripted opening: answer cards with real clicks until a non-scripted stop is next (script stops end after the fork + chest)
t = time.time()
while time.time() - t < 240:
    i = e.ev("__game.info()")
    if i["card"] and e.visible("#card .opt"):
        sel = "#card .opt.rec" if e.visible("#card .opt.rec") else ("#card [data-k=eq]" if e.visible("#card [data-k=eq]") else "#card .opt")
        e.press(sel)
        pg.wait_for_timeout(700)
        continue
    if i["ring"]:
        e.tap_xy(pg.viewport_size["width"] / 2, pg.viewport_size["height"] / 2)
    if i["dist"] > 60 and not i["card"]:
        break
    pg.wait_for_timeout(400)
d0 = e.ev("__game.info().dist")
e.note(f"hands off at dist {d0:.1f}")
e.shot("hands-off")
loot_open, loots, longest, stuck = None, 0, 0, False
t = time.time()
last_card = None
while time.time() - t < WALL:
    i = e.ev("__game.info()")
    is_loot = i["card"] == ["equip", "sell"]
    if is_loot and loot_open is None:
        loot_open = time.time(); loots += 1
        if loots == 1:
            e.shot("loot-card-open")
    if not is_loot and loot_open is not None:
        longest = max(longest, time.time() - loot_open); loot_open = None
    if loot_open is not None and time.time() - loot_open > 90:
        stuck = True
        break
    pg.wait_for_timeout(500)
if loot_open is not None:
    longest = max(longest, time.time() - loot_open)
i = e.ev("__game.info()")
e.shot("end")
e.note(f"loot cards seen {loots}, longest open {longest:.1f}s wall, dist {d0:.1f} -> {i['dist']:.1f}, state {i['state']}")
e.check("at least one non-scripted loot card appeared while idle", loots >= 1, loots)
e.check("no loot card stayed open > 90 s wall (auto-pick timer resolves it; nominal 9 s game = 3 s wall at timeScale 3)", not stuck, f"longest {longest:.1f}s")
e.check("knight kept riding while idle", i["dist"] > d0 + 50, f"{d0:.1f} -> {i['dist']:.1f}")
e.finish({"loots": loots, "longest_open_s": round(longest, 1)})
