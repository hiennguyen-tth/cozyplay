#!/usr/bin/env python3
"""Shout Hop, CrazyGames package with the logging mock SDK: gameplayStart is re-sent after a checkpoint respawn.
python3 tests/v2.1/cg_shout.py   (907x510, mouse)
Real input: "Play in tap mode", "Continue from flag". Helpers (named): __game.autoplay(true) to reach the first flag
(the built-in bot), then autoplay(false) + walk(true) to walk off a ledge (a real death)."""
from cglib import CG

c = CG("shout-hop", 907, 510)
pg = c.pg
pg.goto(c.base + "index.html?czmode=error")
c.check("title", c.until("window.__game && __game.state==='title'", 120))
pg.wait_for_timeout(1000)
c.press("[data-a=tap]")
c.check("playing (tap mode)", c.until("__game.state==='playing'", 60))
print("HELPER: autoplay(true) until the first flag")
c.ev("__game.autoplay(true)")
ok = c.until("(()=>{const s=__game.stats();return s.cp>=0||s.checkpoint>=0})()", 300)
if not ok:
    print("stats:", c.ev("__game.stats()"))
c.check("reached the first flag", ok, c.ev("__game.stats()"))
c.ev("__game.autoplay(false)")
print("HELPER: walk(true) off a ledge")
c.ev("__game.walk(true)")
died = c.until("__game.state==='dying'||__game.state==='lost'", 240)
c.ev("__game.walk(false)")
if not died:
    print("HELPER: debugFail() (walk did not reach a gap in time)")
    c.ev("__game.debugFail()")
c.check("fail card", c.until("__game.state==='lost' && !!document.querySelector('#bNext[data-a=cont]') && document.querySelector('#bNext').offsetParent", 60))
pg.wait_for_timeout(800)
c.shot("907-fail-card")
f = c.fit(["#bNext", "#bRetry"])
c.check("907x510: Continue from flag / Restart visible without scrolling", all(x["ok"] for x in f), f)
pg.set_viewport_size({"width": 821, "height": 462}); pg.wait_for_timeout(600); c.shot("821-fail-card")
f = c.fit(["#bNext", "#bRetry"])
c.check("821x462: Continue from flag / Restart visible without scrolling", all(x["ok"] for x in f), f)
n0 = len(c.sdk())
c.press("#bNext")
c.check("respawned at the flag", c.until("__game.state==='playing'", 30))
pg.wait_for_timeout(800)
new = [x[0] for x in c.sdk()[n0:]]
calls = c.sdk()
c.check("gameplayStart sent after the respawn", "gameplayStart" in new, new)
c.check("gameplay events never doubled / no stop before start", c.order_ok(calls) == [], calls)
c.check("no stray gameplayStop at boot", [x[0] for x in calls if x[0].startswith("gameplay")][:1] == ["gameplayStart"], calls)
c.finish({"tag": "cg", "sdk": calls})
