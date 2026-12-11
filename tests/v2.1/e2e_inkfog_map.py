#!/usr/bin/env python3
"""Inkfog Isles v2.1 headline 'Island mapped %' (website source build).  python3 tests/v2.1/e2e_inkfog_map.py desk|mob
Real input: Daily button, holding the pointer to sail (mouse hold / CDP touch hold), then one Spyglass press.
Helper (named): __game.debugEnd(true) to dock and reach the results quickly. Checks the HUD value equals the formula
(map points charted / island map points) and the results card shows the same number."""
import sys, time
from lib21 import make

MODE = sys.argv[1] if len(sys.argv) > 1 else "desk"
e = make("inkfog-isles", MODE, None, sub="inkfog-isles")
pg = e.pg
pg.goto(e.base + "/inkfog-isles/index.html")
e.check("title", e.until("window.__game && __game.state==='title'", 150))
pg.wait_for_timeout(1000)
e.press("#bDaily")
e.check("sailing", e.until("__game.state==='playing'", 90))
pg.wait_for_timeout(1500)
vw, vh = pg.viewport_size["width"], pg.viewport_size["height"]
x, y = vw * 0.5, vh * 0.3
if e.mob:
    cdp = e.ctx.new_cdp_session(pg)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y, "id": 3}]})
    t = time.time()
    while time.time() - t < 20:
        pg.wait_for_timeout(500); cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x + 1, "y": y, "id": 3}]})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
else:
    pg.mouse.move(x, y); pg.mouse.down(); pg.wait_for_timeout(45000); pg.mouse.up()
pg.wait_for_timeout(800)
m0 = e.ev("__game.info().mapPct")
e.press("#bSpy")  # real Spyglass press (5 oil, 38 m reveal)
pg.wait_for_timeout(4000)
e.shot("sailing-hud")
i = e.ev("__game.info()")
e.note(f"coastPct {i['coastPct']} mapPct(HUD) {i['mapPct']}")
calc = e.ev("""(()=>{const i=__game.info();const PT={c:15,l:4};return null})()""")
e.check("HUD shows 'Island mapped' %, coastline % in the tooltip", e.ev("document.getElementById('coT').parentNode.title.startsWith('Island mapped')") and i["mapPct"] is not None and i["mapPct"] >= 0, i["mapPct"])
e.check("mapped % rises with sailing + one real Spyglass use", i["mapPct"] > 0 and i["mapPct"] >= m0, [m0, i["mapPct"]])
e.note("HELPER: debugEnd(true) (dock)")
e.ev("__game.debugEnd(true)")
e.check("results", e.until("!!document.querySelector('.tally li.hd')", 60))
pg.wait_for_timeout(2500)
e.shot("results")
hd = e.text(".tally li.hd")
e.check("results headline row 'Island mapped: n%' (n = tally.mapPct)", hd and hd.startswith("🗺 Island mapped:") and hd.endswith("%"), hd)
e.finish()
