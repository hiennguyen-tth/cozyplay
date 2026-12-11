#!/usr/bin/env python3
"""One Yank Dinner, CrazyGames package + logging mock SDK: AZERTY aiming (ZQSD by key position), no midgame on Menu.
python3 tests/v2.1/cg_oyd.py   (907x510, mouse + keyboard)
Keys are sent as real CDP key events with an AZERTY layout's key/code pairs (key 'z' on code KeyW, 'q' on KeyA,
'a' on KeyQ). Helper (named): __game.debugLose() to reach the game-over card quickly."""
import math
from cglib import CG

c = CG("one-yank-dinner", 907, 510)
pg = c.pg
cdp = c.ctx.new_cdp_session(pg)


def key(k, code, vk):
    for t in ("keyDown", "keyUp"):
        cdp.send("Input.dispatchKeyEvent", {"type": t, "key": k, "code": code, "windowsVirtualKeyCode": vk, "text": k if t == "keyDown" else ""})
    pg.wait_for_timeout(250)


pg.goto(c.base + "index.html?czmode=error")
c.check("title", c.until("window.__game && __game.state==='title'", 120))
pg.wait_for_timeout(800)
c.press("#bPlay")
c.check("playing", c.until("__game.state==='playing' && __game.phase==='ready'", 90))
pg.wait_for_timeout(800)
d0 = c.ev("__game.keyDir")
key("z", "KeyW", 90)   # AZERTY Z = up
d1 = c.ev("__game.keyDir")
key("s", "KeyS", 83)
d2 = c.ev("__game.keyDir")
key("q", "KeyA", 81)   # AZERTY Q = left
d3 = c.ev("__game.keyDir")
key("d", "KeyD", 68)
d4 = c.ev("__game.keyDir")
key("a", "KeyQ", 65)   # AZERTY A sits where QWERTY Q is: must not aim
d5 = c.ev("__game.keyDir")
c.check("AZERTY Z aims up", abs(d1 + math.pi / 2) < 1e-3, [d0, d1])
c.check("S aims down", abs(d2 - math.pi / 2) < 1e-3, d2)
c.check("AZERTY Q turns left (+15°)", abs(d3 - d2 - math.pi / 12) < 1e-3, [d2, d3])
c.check("D turns right (-15°)", abs(d4 - d2) < 1e-3, [d3, d4])
c.check("AZERTY A (code KeyQ) does nothing", d5 == d4, [d4, d5])
key("z", "KeyW", 90)
cdp.send("Input.dispatchKeyEvent", {"type": "keyDown", "key": " ", "code": "Space", "windowsVirtualKeyCode": 32, "text": " "})
pg.wait_for_timeout(1200)
cdp.send("Input.dispatchKeyEvent", {"type": "keyUp", "key": " ", "code": "Space", "windowsVirtualKeyCode": 32})
c.check("Space yank after ZQSD aiming", c.until("(__game.info().lastYank||{}).src==='key'", 30), c.ev("__game.info().lastYank"))
c.shot("907-after-yank")
pg.wait_for_timeout(2500)
print("HELPER: debugLose()")
c.ev("__game.debugLose()")
c.check("game over card", c.until("__game.state==='over' || !!document.querySelector('#oMenu') && document.querySelector('#oMenu').offsetParent", 60))
pg.wait_for_timeout(1000)
c.shot("907-over")
f = c.fit(["#oAgain", "#oMenu"])
c.check("907x510: Play again + Menu visible without scrolling", all(x["ok"] for x in f), f)
n0 = len(c.sdk())
c.press("#oMenu")
c.check("Menu -> title", c.until("__game.state==='title'", 30))
pg.wait_for_timeout(800)
new = [x[0] for x in c.sdk()[n0:]]
c.check("Menu (navigation) requests no midgame ad", not any(n.startswith("requestAd") for n in new), new)
calls = c.sdk()
c.check("gameplay events never doubled / no stop before start", c.order_ok(calls) == [], calls)
c.finish({"tag": "cg", "sdk": calls})
