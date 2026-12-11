#!/usr/bin/env python3
"""Purrfect Cat Café v2.1: streak-milestone cat accessories (#2) and the Rush result layout (#3).
python3 tests/v2.1/e2e_cat.py desk|mob

Real input: Play, taps on order bubbles, the Cats tab, accessory buttons, the HUD Rush button, result buttons.
Helpers (named): Rush orders completed with __game.rushServe() and the round ended with __game.endRush() (as in
tests/shared/e2e_daily_cat_cafe.py). Old save: pre-v2 fields streak=2, vday=yesterday, 2 cats, no v2.1 fields.
"""
import sys
from lib21 import make, in_view, press_in

MODE = sys.argv[1] if len(sys.argv) > 1 else "desk"
T0 = "2026-12-09T10:45:30Z"
OLD = ("{coins:5000,hearts:30,earned:9000,life:9000,st:[12,3,0,0],cats:[0,2],decor:[],walls:[0],wall:0,staff:[0,0],rooms:[1,0,0],br:0,boost:0,"
       "mis:null,tut:3,last:Date.now()-30e3,sfx:0,mus:0,served:120,pets:40,rushBest:12,streak:2,vday:20261208,adUp:0,bond:{}}")
e = make("cat-cafe", MODE, OLD, T0)
pg = e.pg
pg.goto(e.base + "/cat-cafe/index.html")
e.check("title reached", e.until("window.__game && __game.state==='title' && !document.getElementById('title').hidden", 180))
pg.wait_for_timeout(1500)
a0 = e.ev("__game.accInfo()")
e.check("old save: no accessories, 2 cats", a0["accs"] == [] and a0["acc"] == 0 and a0["cats"] == 2 and a0["worn"] == 0, a0)
e.press("#bPlay")
e.check("café opened", e.until("__game.state==='playing'", 60))
s0 = e.ev("__game.stats().served")
e.until("!!document.querySelector('#fx .bub')", 150)
for _ in range(40):
    if e.ev("__game.stats().served") > s0:
        break
    if e.visible("#fx .bub"):
        box = pg.locator("#fx .bub").first.bounding_box()
        if box:
            e.tap_xy(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    pg.wait_for_timeout(450)
pg.wait_for_timeout(1500)
v = e.daily()
a1 = e.ev("__game.accInfo()")
e.check("served order -> streak 3 -> Bell collar unlocked", v["n"] == 3 and a1["accs"] == [3], {"n": v["n"], **a1})
e.check("reward toast", any("Bell collar for your cats" in x for x in e.toasts()), e.toasts()[-3:])
e.press("#nav [data-p=cats]")
e.until("!document.getElementById('sheet').hidden && !!document.querySelector('.accs')", 20)
pg.wait_for_timeout(600)
e.shot("cats-styles")
ac = e.ev("({ok:[...document.querySelectorAll('.acc:not(.lockd)')].map(b=>b.dataset.a),lock:document.querySelectorAll('.acc.lockd').length})")
e.check("Cats tab: None + Bell collar usable, 3 locked", ac == {"ok": ["acc:0", "acc:3"], "lock": 3}, ac)
press_in(e, ".acc[data-a='acc:3']")
pg.wait_for_timeout(700)
a2 = e.ev("__game.accInfo()")
e.check("Bell collar worn by every cat", a2["acc"] == 3 and a2["worn"] == a2["cats"] == 2, a2)
press_in(e, ".acc.lockd")
pg.wait_for_timeout(500)
e.check("locked accessory explains itself", any("day streak to unlock" in x for x in e.toasts()), e.toasts()[-2:])
e.shot("cats-worn")
e.press("#shX")
pg.wait_for_timeout(1500)
e.shot("cafe-collars")
# ---- Rush result layout
e.press("#bRush")
e.check("Rush started", e.until("__game.state==='rush'", 60))
pg.wait_for_timeout(1200)
for _ in range(3):
    e.ev("__game.rushServe()"); pg.wait_for_timeout(300)
e.note("HELPER: rushServe() x3, endRush()")
e.ev("__game.endRush()")
e.check("rush result shown", e.until("__game.state==='rushdone' && !document.getElementById('modal').hidden", 30))
pg.wait_for_timeout(1800)
e.shot("rush-result")
fit = in_view(e, ["#mC [data-m=back]", "#mC [data-m=lb]", "#mC [data-m=share]"])
e.check("Back to café / Leaderboard / Share in view without scrolling", all(f["ok"] for f in fit), fit)
e.check("nickname prompt still offered (below the buttons)", e.ev("!!document.getElementById('nickI')"))
e.press("#mC [data-m=back]")
e.check("back in the café", e.until("__game.state==='playing'", 30))
pg.reload()
e.until("window.__game && __game.state==='title'", 180)
pg.wait_for_timeout(1500)
a3 = e.ev("__game.accInfo()")
e.check("after reload: collar kept and worn", a3["acc"] == 3 and a3["worn"] == a3["cats"], a3)
e.finish()
