#!/usr/bin/env python3
"""Satisfying Wash 3D v2.1: Clean shelf (#8), set reward, streak-milestone styles (#2), old-save migration.
python3 tests/v2.1/e2e_wash.py desk|mob

Real input: all buttons (mouse 1280x720 / touch 390x844) and real spraying drags. Helpers (named): the job is finished with
__game.debugCleanAll() after real spraying (SwiftShader is too slow to clean by hand); constructed pre-v2.1 save
(done jobs 0-3,5,13,17,22 so finishing job 5 completes the "Home & yard" set) and a kit save with a 2-day streak whose last
day is yesterday (so today's job reaches the 3-day milestone), both written before the first load.
"""
import sys
from lib21 import make, in_view, press_in, spray, seed_kit, day_index

MODE = sys.argv[1] if len(sys.argv) > 1 else "desk"
T0 = "2026-12-09T10:45:30Z"
D = day_index(T0)
done = [0] * 23
for i in (0, 1, 2, 3, 5, 13, 17, 22):
    done[i] = 1
OLD = "{coins:500,job:4,done:%s,up:{noz:1,pow:1,soap:0,pol:0},snd:0,mus:0,tut:1,total:8,best:0,dBest:{},st:{d:'',n:0}}" % done
e = make("wash-3d", MODE, OLD, T0)
seed_kit(e, "wash-3d", 2, D - 1)
pg = e.pg
pg.goto(e.base + "/wash-3d/index.html")
e.check("title reached", e.until("window.__game && __game.state==='title' && document.getElementById('load').classList.contains('hidden')", 150))
pg.wait_for_timeout(1200)
e.shot("title")
i0 = e.ev("__game.shelfInfo()")
e.check("old save loads: shelf 8/23, no stars yet, default look", e.text("#tShelf") == "8/23" and i0["stars"] == [] and i0["sty"] == {"noz": "", "water": ""} and i0["noz"] == "#ffd15c", {"t": e.text("#tShelf"), **i0})
e.check("title Shelf button in view", in_view(e, ["#bShelf", "#bPlay"])[0]["ok"], in_view(e, ["#bShelf", "#bPlay"]))
e.press("#bShelf")
e.check("shelf opens", e.until("document.querySelectorAll('.shi').length>0", 60))
pg.wait_for_timeout(600)
e.shot("shelf-old-save")
sh = e.ev("({img:document.querySelectorAll('.shi img').length,no:document.querySelectorAll('.shi.no').length,ticks:[...document.querySelectorAll('.shi s')].map(x=>x.textContent).join(''),okSty:document.querySelectorAll('.sty:not(.lock)').length,w:[...document.querySelectorAll('.shi img')].map(i=>i.naturalWidth)})")
e.check("8 clean thumbnails rendered, 15 empty slots, old jobs show ✓ (no star record)", sh["img"] == 8 and sh["no"] == 15 and sh["ticks"] == "✓" * 8 and all(w == 128 for w in sh["w"]), sh)
e.check("only the two default looks unlocked", sh["okSty"] == 2, sh)
press_in(e, ".sty.lock")
pg.wait_for_timeout(500)
e.check("locked look explains how to unlock", any(x.startswith("Unlock it: ") for x in e.toasts()), e.toasts()[-2:])
press_in(e, "#card [data-x]:not(.mx)")
pg.wait_for_timeout(500)

# ---- job 5 (Polka Teapot): card -> Start washing -> real spray -> helper finish
e.press("#bPlay")
e.check("pre-job card", e.until("__game.state==='ready'", 60))
e.press("#jGo")
e.check("spraying", e.until("__game.state==='playing'", 30))
p0 = e.ev("__game.cleanPercent()")
spray(e, 8)
p1 = e.ev("__game.cleanPercent()")
e.check("real spraying cleaned grime", p1 > p0, f"{p0} -> {p1}")
e.note("HELPER: __game.debugCleanAll() to finish the job")
e.ev("__game.debugCleanAll()")
e.check("result sheet", e.until("__game.state==='won' && !document.getElementById('done').classList.contains('hidden')", 120))
pg.wait_for_timeout(2500)
e.shot("result-set-complete")
r = e.ev("({shm:(document.querySelector('.shm')||{}).textContent,info:__game.shelfInfo(),v:__game.daily.view()})")
e.check("result line: new on shelf, Home & yard 6/6, Golden nozzle unlocked", r["shm"] and "New on your shelf! Home & yard 6/6" in r["shm"] and "Golden nozzle unlocked" in r["shm"], r["shm"])
e.check("streak reached 3 -> Pink nozzle granted (milestone claimed)", r["v"]["n"] == 3 and r["info"]["gift"] == [3] and "Pink nozzle" in r["info"]["styles"], r)
e.check("stars saved for job 5", r["info"]["stars"][4] in (1, 2, 3), r["info"]["stars"])
e.check("streak reward toast", any("Pink nozzle unlocked" in x for x in e.toasts()), e.toasts()[-3:])
fit = in_view(e, ["#dNext", "#dMenu"])
e.check("result buttons in view without scrolling", all(f["ok"] for f in fit), fit)
e.press("#dMenu")
e.check("menu -> title", e.until("__game.state==='title'", 60))
pg.wait_for_timeout(1000)
e.check("title shelf 9/23", e.text("#tShelf") == "9/23", e.text("#tShelf"))
e.press("#bShelf")
e.until("document.querySelectorAll('.shi').length>0", 60)
pg.wait_for_timeout(600)
press_in(e, ".sty[data-c='#ff7eb6']")
pg.wait_for_timeout(500)
press_in(e, ".sty[data-c='#ffc843']")
pg.wait_for_timeout(600)
i1 = e.ev("__game.shelfInfo()")
e.check("Golden nozzle selected (replaces Pink), applied to the 3D nozzle", i1["sty"]["noz"] == "#ffc843" and i1["noz"] == "#ffc843", i1)
e.shot("shelf-after")
sh = e.ev("({img:document.querySelectorAll('.shi img').length,stars:[...document.querySelectorAll('.shi s')].map(x=>x.textContent)})")
e.check("shelf shows 9 items, teapot with stars", sh["img"] == 9 and any("★" in s for s in sh["stars"]), sh)
press_in(e, "#card [data-x]:not(.mx)")
# ---- reload: persists
pg.reload()
e.until("window.__game && __game.state==='title' && document.getElementById('load').classList.contains('hidden')", 150)
pg.wait_for_timeout(1000)
i2 = e.ev("__game.shelfInfo()")
e.check("after reload: look + gifts + stars kept, nozzle colour applied", i2["sty"]["noz"] == "#ffc843" and i2["noz"] == "#ffc843" and i2["gift"] == [3] and i2["done"] == 9, i2)
e.shot("title-after-reload")
e.finish()
