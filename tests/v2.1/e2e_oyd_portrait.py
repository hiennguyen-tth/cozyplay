#!/usr/bin/env python3
"""One Yank Dinner portrait framing (v2.1): dishes larger on 390x844; a real touch swipe still yanks the cloth.
python3 tests/v2.1/e2e_oyd_portrait.py mob|desk
Swipe = CDP touch events with explicit timestamps (~70 ms gesture), as in the acceptance review (low fps would
otherwise read a real swipe as 'finger stopped')."""
import sys, time
from lib21 import make

MODE = sys.argv[1] if len(sys.argv) > 1 else "mob"
e = make("one-yank-dinner", MODE, None, t0=None, sub="one-yank-dinner")  # real clock: pointer speed uses event timing
pg = e.pg
pg.goto(e.base + "/one-yank-dinner/index.html")
e.check("title", e.until("window.__game && __game.state==='title'", 150))
pg.wait_for_timeout(800)
e.press("#bPlay")
e.check("playing", e.until("__game.state==='playing' && __game.phase==='ready'", 90))
pg.wait_for_timeout(1500)
e.shot("table")
vw, vh = pg.viewport_size["width"], pg.viewport_size["height"]
cl = e.ev("__game.info().cloth")
e.note(f"cloth grab point {cl}")
if MODE == "mob":
    cdp = e.ctx.new_cdp_session(pg)
    x0, y0 = vw * 0.5, vh * 0.62
    t = time.time()
    pts = [(x0, y0 + k * 22) for k in range(8)]
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": pts[0][0], "y": pts[0][1]}], "timestamp": t})
    for k, p in enumerate(pts[1:], 1):
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": p[0], "y": p[1]}], "timestamp": t + k * 0.01})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": [], "timestamp": t + 0.08})
else:
    cdp = e.ctx.new_cdp_session(pg)
    t = time.time(); x0, y0 = vw * 0.5, vh * 0.55
    cdp.send("Input.dispatchMouseEvent", {"type": "mouseMoved", "x": x0, "y": y0, "timestamp": t - 0.05})
    cdp.send("Input.dispatchMouseEvent", {"type": "mousePressed", "x": x0, "y": y0, "button": "left", "clickCount": 1, "timestamp": t})
    for k in range(1, 8):
        cdp.send("Input.dispatchMouseEvent", {"type": "mouseMoved", "x": x0, "y": y0 + k * 25, "button": "left", "buttons": 1, "timestamp": t + k * 0.01})
    cdp.send("Input.dispatchMouseEvent", {"type": "mouseReleased", "x": x0, "y": y0 + 175, "button": "left", "clickCount": 1, "timestamp": t + 0.08})
ok = e.until("(__game.info().lastYank||{}).src && __game.info().phase!=='ready'", 30)
ly = e.ev("__game.info().lastYank")
e.check("swipe registered as a real yank (speed > 0.35 m/s)", ok and (ly or {}).get("speed", 0) > 0.35, ly)
e.until("__game.info().phase==='ready' || __game.state!=='playing'", 120)
pg.wait_for_timeout(1500)
e.shot("after-yank")
e.note(str(e.ev("({ly:__game.info().lastYank,score:__game.info().score,spare:__game.info().spare,table:__game.info().table})")))
e.finish()
