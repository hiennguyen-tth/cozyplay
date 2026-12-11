#!/usr/bin/env python3
"""Snail Knight v2.1 Weekly Pilgrimage, real input.  python3 tests/v2.1/e2e_snail_pilgrim.py desk|mob
Fake clock 2026-12-09 (UTC week 2971: Shrine of the Clover Gate, Ember... values read from the game). Every card is
answered with a real click/tap on the recommended option (else the first), Perfect rings are tapped for real.
?debug=1 on 127.0.0.1 only for timeScale=3. Mid-trip the page is reloaded to check the resume (log replay)."""
import sys, time
from lib21 import make, in_view, press_in

MODE = sys.argv[1] if len(sys.argv) > 1 else "desk"
e = make("snail-knight", MODE, None, sub="snail-knight-pilgrim")
pg = e.pg
pg.goto(e.base + "/snail-knight/index.html?debug=1")
e.check("title", e.until("window.__game && __game.state==='title'", 180))
pg.wait_for_timeout(1000)
p0 = e.ev("__game.pilgrim()")
e.note(f"pilgrimage {p0}")
lab = e.text("#tPil")
e.check("title button shows the week's shrine and paint", e.visible("#bPil") and p0["shrine"] in lab and p0["paint"] in lab and p0["week"] == 2971, lab)
e.check("Pilgrimage button in view", in_view(e, ["#bPil"])[0]["ok"], in_view(e, ["#bPil"]))
e.shot("title")
e.press("#bPil")
e.check("intro card", e.until("!!document.querySelector('#dGo')", 30))
e.shot("intro")
e.press("#dGo")
e.check("riding the pilgrimage", e.until("(__game.state==='playing'||__game.state==='event') && __game.info().mode==='pil'", 30), e.ev("__game.state"))
e.ev("__game.timeScale=3")
# review O2: the pause menu names the Pilgrimage, not the Daily Road (real click on the pause button)
e.press("#bPause")
e.check("pause menu open during the pilgrimage", e.until("!!document.querySelector('#pHome') && !document.getElementById('modal').hidden", 10))
e.check("pause menu says 'Leave the Pilgrimage', not 'Daily Road'", e.text("#pHome").startswith("Leave the Pilgrimage") and "Daily" not in e.text("#pHome"), e.text("#pHome"))
e.shot("pause")
e.press("#pRes")
e.check("resumed", e.until("document.getElementById('modal').hidden && (__game.state==='playing'||__game.state==='event')", 10), e.ev("__game.state"))


def answer_until(cond_js, limit):
    t = time.time()
    while time.time() - t < limit:
        if e.ev(cond_js):
            return True
        i = e.ev("__game.info()")
        if i["ring"]:
            e.tap_xy(pg.viewport_size["width"] / 2, pg.viewport_size["height"] / 2)
            pg.wait_for_timeout(300)
            continue
        if i["card"] and e.visible("#card .opt"):
            sel = "#card .opt.rec" if e.visible("#card .opt.rec") else ("#card [data-k=eq]" if e.visible("#card [data-k=eq]") else "#card .opt:not([disabled])")
            try:
                e.press(sel, timeout=5000)
            except Exception as ex:  # noqa: BLE001
                e.note(f"press failed {ex}")
            pg.wait_for_timeout(700)
            continue
        pg.wait_for_timeout(400)
    return e.ev(cond_js)


answer_until("__game.info().si>=0 && (__game.pilgrim().run.log>=4)", 300)
before = e.ev("({p:__game.pilgrim(),stop:__game.info().stop,dist:__game.info().dist,score:__game.info().score})")
e.note(f"before reload {before}")
e.shot("mid-trip")
pg.reload()
e.until("window.__game && __game.state==='title'", 180)
pg.wait_for_timeout(1000)
e.check("title shows the trip in progress", e.text("#tPil") == "Pilgrimage in progress", e.text("#tPil"))
e.press("#bPil")
e.until("__game.info().mode==='pil'", 30)
e.ev("__game.timeScale=3")
after = e.ev("({p:__game.pilgrim(),stop:__game.info().stop,score:__game.info().score})")
e.check("resume replays the logged choices (same stop and treasure)", after["p"]["run"]["log"] == before["p"]["run"]["log"] and after["score"] == before["score"], {"before": before, "after": after})
done = answer_until("!!document.querySelector('#dAgain')", 900)
e.check("trip ended (shrine or faint)", done)
pg.wait_for_timeout(1500)
e.shot("result")
r = e.ev("({h:document.querySelector('#modal h2').textContent,rw:(document.querySelector('.pil-rw')||{}).textContent,p:__game.pilgrim(),info:__game.info()})")
e.note(f"result {r['h']} | {r['rw']}")
fin = r["h"].startswith("🏔 Pilgrimage complete")
if fin:
    e.check("reached the shrine: week's paint earned, worn, applied to the 3D shell", "New shell paint" in r["rw"] and r["p"]["paints"] == [2971 % 8] and r["p"]["worn"] == 2971 % 8 and r["p"]["heroPaint"] is not None, r)
else:
    e.check("fainted: no paint, the card says how to earn it", "Reach the shrine" in r["rw"] and r["p"]["paints"] == [], r)
f = in_view(e, ["#dAgain", "#dHome"])
e.check("result buttons in view without scrolling", all(x["ok"] for x in f), f)
lb = e.ev("JSON.parse(localStorage.getItem('cozyplay.lb')||'{}').best||{}")
e.check("score recorded for board pilgrim-2971 (local best; no nickname)", "snail-knight/pilgrim-2971" in lb, lb)
e.press("#dHome")
e.until("__game.state==='title'", 30)
pg.wait_for_timeout(800)
e.shot("title-after")
if fin:
    e.check("title shows the paint as earned", "earned" in e.text("#tPil"), e.text("#tPil"))
    e.press("#bRide")
    e.until("__game.state==='playing'||__game.state==='event'", 60)
    pg.wait_for_timeout(1000)
    if e.ev("__game.info().card"):
        answer_until("!__game.info().card", 60)
    e.press("#bCamp")
    e.until("!!document.querySelector('#paints')", 20)
    pg.wait_for_timeout(500)
    press_in(e, "#paints [data-pt='-1']")
    pg.wait_for_timeout(400)
    g = e.ev("__game.pilgrim()")
    press_in(e, f"#paints [data-pt='{2971 % 8}']")
    pg.wait_for_timeout(400)
    h = e.ev("__game.pilgrim()")
    e.shot("camp-paints")
    e.check("Camp: switch to gear colours and back to the paint", g["worn"] == -1 and g["heroPaint"] is None and h["worn"] == 2971 % 8 and h["heroPaint"] is not None, [g, h])
e.finish()
