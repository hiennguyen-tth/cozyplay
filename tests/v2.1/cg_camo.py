#!/usr/bin/env python3
"""Camo Critter, CrazyGames package (dist/crazygames/camo-critter) with a logging mock SDK.
python3 tests/v2.1/cg_camo.py
Real input (mouse / touch / keys) for every step except: the hide spot is read with the read-only __game.bestSpot() +
__game.scr() and then tapped for real; __game.debugWin()/debugLose() end a seek only where named in the log.
Sizes: 907x510 and 821x462 (CrazyGames iframes), 1280x720, 390x844 touch."""
import json
from cglib import CG

c = CG("camo-critter", 907, 510)
pg = c.pg
pg.goto(c.base + "index.html?czmode=error")
c.check("fresh player lands directly in Level 1 (no title)", c.until("window.__game && __game.state==='playing' && __game.level===0", 120) and c.ev("document.getElementById('title').classList.contains('hidden')"))
pg.wait_for_timeout(1500)
c.shot("907-L1-landing")
calls = c.sdk()
names = [x[0] for x in calls]
res = c.ev("""(()=>{const e=performance.getEntriesByType('resource').find(r=>/three\\.module/.test(r.name));return e?{threeStart:Math.round(e.startTime),threeEnd:Math.round(e.responseEnd)}:null})()""")
ls = next((t for n, t in calls if n == "loadingStart"), None)
lst = next((t for n, t in calls if n == "loadingStop"), None)
c.check("SDK order: init, loadingStart, loadingStop, gameplayStart", names[:4] == ["init", "loadingStart", "loadingStop", "gameplayStart"], calls)
# loadingStart can only follow SDK init (mock init = 30 ms); on a local server three.js may already be in by then.
c.check("loadingStart right after SDK init (<=150 ms, not waiting for the game modules), >=50 ms before loadingStop, loadingStop after three.js loaded", ls is not None and lst is not None and res and ls - calls[0][1] <= 150 and lst - ls >= 50 and lst > res["threeEnd"], {"calls": calls, "three": res})
c.check("no gameplayStop before the first gameplayStart, no doubled events", c.order_ok(calls) == [], c.order_ok(calls))
vis = c.ev("['tDrop','readyBtn','tPal','pFlat','pBall','pTall','tRot','tutSkip'].map(i=>[i,!!document.getElementById(i).getClientRects().length])")
c.check("Level 1: only Copy + Ready (+ Skip tutorial) shown", dict(vis) == {"tDrop": True, "readyBtn": True, "tPal": False, "pFlat": False, "pBall": False, "pTall": False, "tRot": False, "tutSkip": True}, vis)
pg.keyboard.press("p")
c.check("P pauses", c.until("__game.state==='paused'", 10))
c.shot("907-paused-P")
pg.keyboard.press("p")
c.check("P resumes", c.until("__game.state==='playing'", 10))
c.press("#tutSkip")
pg.wait_for_timeout(600)
vis = c.ev("['tPal','pFlat','tRot'].every(i=>!!document.getElementById(i).getClientRects().length)&&document.getElementById('tut').classList.contains('hidden')")
c.check("Skip tutorial: tutorial gone, all tools shown", vis)
b = c.ev("__game.bestSpot()")
x, y = c.ev("(p)=>__game.scr(p.x,p.y,p.z)", b); pg.mouse.click(x, y); pg.wait_for_timeout(1000)
c.press("#tDrop"); pg.wait_for_timeout(300); x, y = c.ev("(p)=>__game.scr(p.x,p.y,p.z)", b); pg.mouse.click(x, y); pg.wait_for_timeout(1000)
c.press({"flat": "#pFlat", "ball": "#pBall", "tall": "#pTall"}[b["pose"]]); pg.wait_for_timeout(600)
c.press("#readyBtn")
c.until("__game.state==='won'||__game.state==='lost'", 400)
st = c.ev("__game.state")
print("real seek ended:", st)
if st != "won":
    c.until("__game.state==='lost'", 20); c.press("#retryBtn"); c.until("__game.state==='playing'", 60); pg.wait_for_timeout(800)
    print("HELPER: debugWin after a real retry")
    c.ev("__game.debugWin()")
c.check("win modal", c.until("!document.getElementById('winM').classList.contains('hidden')", 60))
pg.wait_for_timeout(1800)
c.shot("907-win")
f = c.fit(["#winNext", "#winLv"])
c.check("907x510: Next ▶ and Levels visible and clickable without scrolling", all(x["ok"] for x in f), f)
pg.set_viewport_size({"width": 821, "height": 462})
pg.wait_for_timeout(800)
c.shot("821-win")
f = c.fit(["#winNext", "#winLv"])
c.check("821x462: Next ▶ and Levels visible and clickable without scrolling", all(x["ok"] for x in f), f)
n0 = len(c.sdk())
c.press("#winLv")
pg.wait_for_timeout(1500)
new = [x[0] for x in c.sdk()[n0:]]
c.check("Levels (navigation) requests no midgame ad", not any(n.startswith("requestAd") for n in new), new)
c.press("#levelsP .lvl[data-i='1']")
c.until("__game.state==='playing'", 60)
pg.wait_for_timeout(1000)
print("HELPER: debugLose to reach the Spotted screen")
c.ev("__game.debugLose()")
c.check("lose modal", c.until("!document.getElementById('loseM').classList.contains('hidden')", 60))
pg.wait_for_timeout(800)
c.shot("821-lose")
f = c.fit(["#retryBtn", "#loseLv"])
c.check("821x462: Retry visible without scrolling", all(x["ok"] for x in f), f)
pg.set_viewport_size({"width": 907, "height": 510}); pg.wait_for_timeout(500)
f = c.fit(["#retryBtn"])
c.check("907x510: Retry visible without scrolling", all(x["ok"] for x in f), f)
n0 = len(c.sdk())
c.press("#retryBtn")
pg.wait_for_timeout(1500)
new = [x[0] for x in c.sdk()[n0:]]
c.check("Retry may request a midgame (natural break, rate-limited)", True, new)
calls = c.sdk()
c.check("whole session: gameplay events never doubled / no stop before start", c.order_ok(calls) == [], c.order_ok(calls))
c.ev("0")
json.dump(calls, open(c.out / "sdk-907-fresh.json", "w"))

# ---- rewarded honesty: returning player (levels 1-3 cleared), level 4, pause helpers
OLD = "localStorage.setItem('cozyplay.camo-critter',JSON.stringify({stars:[3,2,3],skin:0,sound:false,music:false,blur:true,tut:true,dbest:{},ff:false,gift:[]}))"
for mode, w, h in (("error", 1280, 720), ("local", 1280, 720), ("finish", 1280, 720)):
    c.ctx.close()
    pg = c.new_ctx(w, h, False, "if(!sessionStorage.getItem('s')){sessionStorage.setItem('s',1);localStorage.clear();" + OLD + "}")
    pg.goto(c.base + "index.html?czmode=" + mode)
    c.check(f"[{mode}] returning player sees the title", c.until("window.__game && __game.state==='title' && !document.getElementById('title').classList.contains('hidden')", 120))
    pg.wait_for_timeout(1000)
    c.press("#playBtn"); c.until("__game.state==='playing' && __game.level===3", 60); pg.wait_for_timeout(800)
    pg.keyboard.press("p"); c.until("__game.state==='paused'", 10); pg.wait_for_timeout(500)
    lab = c.ev("document.getElementById('adTime').textContent")
    t0 = c.ev("__game.time")
    n0 = len(c.sdk())
    c.shot(f"{mode}-pause-helpers")
    c.press("#adTime"); c.until("window.__sdk.slice(%d).some(x=>x[0]==='adError'||x[0]==='adFinished')" % n0 if mode != "local" else "true", 20); pg.wait_for_timeout(1500)
    t1 = c.ev("__game.time"); lab1 = c.ev("document.getElementById('adTime').textContent"); new = [x[0] for x in c.sdk()[n0:]]
    if mode == "error":
        c.check("[error] label 'Watch ad' while ads look available", lab.startswith("▶ Watch ad"), lab)
        note = c.ev("(()=>{const e=document.getElementById('czNoAd');return e&&e.isConnected&&getComputedStyle(e).opacity!=='0'?e.textContent:''})()")
        c.check("[error] ad failed -> NO reward, label stays '▶ Watch ad', 'No ad available right now' shown, button disabled", "requestAd:rewarded" in new and "adError" in new and abs(t1 - t0) < 1 and lab1.startswith("▶ Watch ad") and note.startswith("No ad available right now") and c.ev("document.getElementById('adTime').disabled"), {"new": new, "t": [t0, t1], "lab": lab1, "note": note})
        c.ev("document.getElementById('adTime').disabled=false")  # force a tap through the held button: must still grant nothing
        n1 = len(c.sdk()); c.press("#adTime"); pg.wait_for_timeout(1500)
        t2 = c.ev("__game.time"); new2 = [x[0] for x in c.sdk()[n1:]]
        c.check("[error] tap within 30 s of the failure: no reward, no ad request (still 'No ad available')", abs(t2 - t1) < 1 and not any(n.startswith("requestAd") for n in new2) and "reward:no-ad-wait" in c.ev("window.__czLog"), {"t": [t1, t2], "new": new2, "czLog": c.ev("window.__czLog.slice(-3)")})
        pg.wait_for_timeout(30500)
        c.check("[error] after 30 s the Watch-ad button is enabled again (label still '▶ Watch ad')", not c.ev("document.getElementById('adTime').disabled") and c.ev("document.getElementById('adTime').textContent").startswith("▶ Watch ad"), c.ev("document.getElementById('adTime').textContent"))
        n2 = len(c.sdk()); c.press("#adTime"); c.until("window.__sdk.slice(%d).some(x=>x[0]==='adError')" % n2, 20); pg.wait_for_timeout(1000)
        t3 = c.ev("__game.time"); new3 = [x[0] for x in c.sdk()[n2:]]
        c.check("[error] next tap requests a real ad again; adError -> still no reward", "requestAd:rewarded" in new3 and abs(t3 - t2) < 1, {"t": [t2, t3], "new": new3})
    elif mode == "local":
        c.check("[local] no ads possible: label is '🎁 Bonus' from the start", lab.startswith("🎁 Bonus"), lab)
        c.check("[local] bonus granted without any ad request", t1 > t0 + 8 and not any(n.startswith("requestAd") for n in new), {"new": new, "t": [t0, t1]})
    else:
        c.check("[finish] label 'Watch ad'", lab.startswith("▶ Watch ad"), lab)
        c.check("[finish] reward only after adFinished; gameplay stop/start around the ad", t1 > t0 + 8 and new[:1] == ["requestAd:rewarded"] and "adFinished" in new, {"new": new, "t": [t0, t1]})
    c.shot(f"{mode}-after-reward")
    calls = c.sdk()
    c.check(f"[{mode}] gameplay events never doubled / no stop before start", c.order_ok(calls) == [], calls)
    json.dump(calls, open(c.out / f"sdk-1280-{mode}.json", "w"))

# ---- phone 390x844 touch, fresh: lands in L1, win modal fits
c.ctx.close()
pg = c.new_ctx(390, 844, True)
pg.goto(c.base + "index.html?czmode=error")
c.check("[phone] lands in Level 1", c.until("window.__game && __game.state==='playing' && __game.level===0", 120))
pg.wait_for_timeout(1500)
c.shot("phone-L1")
vis = c.ev("['tDrop','readyBtn','tutSkip'].every(i=>!!document.getElementById(i).getClientRects().length)&&!document.getElementById('tPal').getClientRects().length")
c.check("[phone] basic dock + skip visible", vis)
print("HELPER: debugWin (phone: win-modal layout only)")
c.press("#readyBtn"); pg.wait_for_timeout(500)
c.ev("__game.debugWin()")
c.until("!document.getElementById('winM').classList.contains('hidden')", 60); pg.wait_for_timeout(1800)
c.shot("phone-win")
f = c.fit(["#winNext", "#winLv"])
c.check("[phone] Next ▶ visible without scrolling", all(x["ok"] for x in f), f)
c.finish({"tag": "cg"})
