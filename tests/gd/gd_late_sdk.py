#!/usr/bin/env python3
"""GD SDK script arriving LATE (slow connection), Camo Critter GD package, real input.
python3 tests/gd/gd_late_sdk.py        evidence: dist/qc/gd/late-sdk/
The SDK request is held (not answered) for ~16 s: past the 10 s boot wait the adapter decides "no SDK" ("🎁 Bonus"
labels, a bonus is granted without an ad while no SDK exists). Then the mock SDK is delivered: the adapter must switch
to real ads at once - labels back to "▶ Watch ad", the next Watch-ad tap requests a real rewarded ad (granted only on
completion), and no free bonus is granted any more."""
import time
from gdlib import GD, ROOT, MOCK, GD_SDK

OUT = ROOT / "dist" / "qc" / "gd" / "late-sdk"
c = GD("camo-critter", OUT)
OLD = "localStorage.setItem('cozyplay.camo-critter',JSON.stringify({stars:[3,2,3],skin:0,sound:true,music:false,blur:true,tut:true,dbest:{},ff:false,gift:[]}))"
INIT = "if(!sessionStorage.getItem('s')){sessionStorage.setItem('s',1);localStorage.clear();" + OLD + "}"
pg = c.new_ctx(1280, 720, False, init=INIT)
held = []
pg.unroute(GD_SDK)
pg.route(GD_SDK, lambda r: held.append(r))  # hold the request: answered later from the test thread
t0 = time.time()
pg.goto(c.base + "index.html?gdmode=complete", wait_until="domcontentloaded")  # the held SDK script delays "load"
c.until("window.__game && __game.state==='title'", 120)
c.check("adapter decides 'no-sdk' after the 10 s boot wait while the SDK is still loading", c.until("(window.__gdLog||[]).includes('init:no-sdk')", 30), c.alog())
c.press("#playBtn"); c.until("__game.state==='playing' && __game.level===3", 60); pg.wait_for_timeout(800)
pg.keyboard.press("p"); c.until("__game.state==='paused'", 10); pg.wait_for_timeout(400)
lab0, tA = c.ev("document.getElementById('adTime').textContent"), c.ev("__game.time")
c.press("#adTime"); pg.wait_for_timeout(1200); tB = c.ev("__game.time")
c.check("no SDK yet: label '🎁 Bonus', bonus granted without an ad", lab0.startswith("🎁 Bonus") and tB > tA + 8 and c.sdk() is None, {"lab": lab0, "t": [tA, tB], "held": len(held)})
c.shot("before-sdk")
while time.time() - t0 < 16:
    pg.wait_for_timeout(250)
c.check("the SDK request was still pending (held) until now", len(held) == 1, len(held))
held[0].fulfill(status=200, content_type="application/javascript", body=MOCK)
c.check("SDK arrives late -> adapter switches to real ads ('sdk-late:ads')", c.until("(window.__gdLog||[]).includes('sdk-late:ads')", 15), c.alog())
# the time bonus is once per level: Quit to title and Play again (real input) for a fresh button
c.press("#quitBtn"); c.until("__game.state==='title'", 20); pg.wait_for_timeout(800)
c.press("#playBtn"); c.until("__game.state==='playing'", 60); pg.wait_for_timeout(1500)
pg.keyboard.press("p"); c.until("__game.state==='paused'", 10); pg.wait_for_timeout(400)
lab2, t1 = c.ev("document.getElementById('adTime').textContent"), c.ev("__game.time")
c.ev("window.__gdMode='error'")
c.press("#adTime"); c.until("(window.__gdLog||[]).some(x=>x==='reward:no-ad')", 20); pg.wait_for_timeout(800)
t2 = c.ev("__game.time")
c.check("after the late SDK: label '▶ Watch ad'; an ad error gives NO free bonus (real request made)", lab2.startswith("▶ Watch ad") and abs(t2 - t1) < 1 and "showAd:rewarded" in c.alog() and "bonus:no-ad" not in c.alog()[c.alog().index("sdk-late:ads"):], {"lab": lab2, "t": [t1, t2], "log": c.alog()})
c.shot("after-sdk")
c.ctx.close()
c.finish("late-sdk")
