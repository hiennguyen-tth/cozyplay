#!/usr/bin/env python3
"""Milestone 1: the first 60 seconds (game time) with real input, on a fresh save, at 1280x720 and 390x844.
Checks: a scripted encounter appears within ~10 s, the player charges (real click/tap) and taps the timing ring
(real click/tap at the ring), a lance drops and is equipped by a real click (the model changes), a fork is chosen
by a real click, and all of it happens before 60 s of game time.
Software WebGL runs at ~3 fps here, so window.__game.timeScale = 4 is set (game time runs 4x per frame, the dt cap
stays); every timing below is GAME time (info().playT), not wall time.

  python3 src/games/snail-knight/tests/slice.py [/tmp/qa/sk/slice]
"""
import sys, json
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from harness import Session, sync_playwright

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/qa/sk/slice")
TS = 4
IGNORE = ("Failed to load resource", "GPU stall due to ReadPixels")
report = {}


def tap_ring(s):
    """Wait for the timing ring, then tap the screen when the shrinking ring overlaps the target (real input)."""
    s.wait_for("window.__game.info().ring", 20000, 30)
    shot = None
    while True:
        i = s.info()
        if not i["ring"]:
            return False
        if abs(i["ringScale"] - 1) < 0.12:
            if s.mobile:
                s.pg.touchscreen.tap(s.w // 2, int(s.h * 0.42))
            else:
                s.pg.mouse.click(s.w // 2, int(s.h * 0.42))
            return True
        s.pg.wait_for_timeout(15)


def run(size, mobile):
    w, h = size
    tag = f"{w}x{h}"
    r = report[tag] = {"events": []}
    with sync_playwright() as pw:
        s = Session(pw, w, h, mobile=mobile)
        s.w, s.h = w, h
        s.open(4500)
        s.shot(OUT / f"{tag}-00-title.png")
        s.click("#bRide")
        s.pg.evaluate(f"window.__game.timeScale = {TS}")
        s.pg.wait_for_timeout(2500)
        s.shot(OUT / f"{tag}-01-riding.png")
        # 1) scripted encounter
        s.wait_for("window.__game.info().card", 60000)
        s.pg.wait_for_timeout(1200)
        i = s.info(); r["events"].append(["encounter card", round(i["playT"], 1), i["card"]])
        s.shot(OUT / f"{tag}-02-encounter.png")
        s.click("#card .opt[data-i='0']")  # Charge
        hit = tap_ring(s)
        r["events"].append(["ring tapped", hit])
        # 2) loot card -> equip
        s.wait_for("(() => { const i = window.__game.info(); return i.card && i.card[0] === 'equip'; })()", 30000)
        s.pg.wait_for_timeout(800)
        before = s.info()
        r["events"].append(["loot card", round(before["playT"], 1), before["gear"]["lance"], "perfect so far:", before["stat"]["perfect"]])
        s.shot(OUT / f"{tag}-03-loot-card.png")
        s.click("#card [data-k=eq]")
        s.pg.wait_for_timeout(350)
        s.shot(OUT / f"{tag}-04-equip-moment.png")
        after = s.info()
        r["events"].append(["equipped", round(after["playT"], 1), after["gear"]["lance"]])
        s.pg.wait_for_timeout(1500)
        s.shot(OUT / f"{tag}-05-new-lance.png")
        # 3) fork
        s.wait_for("(() => { const i = window.__game.info(); return i.card && i.stop && i.stop.t === 'fork'; })()", 60000)
        s.pg.wait_for_timeout(900)
        i = s.info(); r["events"].append(["fork card", round(i["playT"], 1)])
        s.shot(OUT / f"{tag}-06-fork.png")
        s.click("#card .opt[data-i='1']")
        s.pg.wait_for_timeout(700)
        i = s.info(); r["events"].append(["fork chosen", round(i["playT"], 1), i["biome"], "atlas", i["atlas"]])
        s.shot(OUT / f"{tag}-07-after-fork.png")
        # 4) keep going to 60 s of game time, handling whatever comes with real clicks (chest -> timing -> loot)
        while s.info()["playT"] < 60:
            i = s.info()
            if i["card"] and not i["ring"]:
                s.pg.wait_for_timeout(500)
                i = s.info()
                if not i["card"]:
                    continue
                if i["card"][0] == "equip":
                    s.shot(OUT / f"{tag}-08-second-loot.png")
                    s.click("#card [data-k=eq]")
                    r["events"].append(["equip #2", round(i["playT"], 1)])
                    s.pg.wait_for_timeout(400)
                    s.shot(OUT / f"{tag}-09-second-equip.png")
                else:
                    r["events"].append([f"card {i['stop']['t']} {i['stop'].get('id')}", round(i["playT"], 1)])
                    s.shot(OUT / f"{tag}-08-{i['stop']['t']}.png")
                    s.click("#card .opt[data-i='0']")
                    if i["stop"]["t"] in ("chest", "foe"):
                        r["events"].append(["ring tapped", tap_ring(s)])
            s.pg.wait_for_timeout(300)
        i = s.info()
        r["final"] = {k: i[k] for k in ("playT", "dist", "lv", "coins", "gear", "stat", "atlas")}
        s.shot(OUT / f"{tag}-10-at-60s.png")
        r["errors"] = [e for e in s.errors if not any(x in e for x in IGNORE)]
        r["ignored"] = len(s.errors) - len(r["errors"])
        s.close()


run((1280, 720), False)
run((390, 844), True)
print(json.dumps(report, indent=1))
