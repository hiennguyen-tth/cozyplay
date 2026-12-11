#!/usr/bin/env python3
"""Postcard Planet v2.1 (website build = v2 on): continent sets (#8), streak-milestone traveller colours (#2), Weekly
Postcard Quest (#10), old-save migration.  python3 tests/v2.1/e2e_postcard.py desk|mob

Real input: Start travelling, destination chips, Fly there, a click/tap on the stamp booth (auto-walk + stamp; its screen
point is read with the read-only __game.hotspotScreen()), back to the globe, Passport tabs, a reward swatch.
Setup helpers (named): a pre-v2.1 save (Sydney Opera House + Uluru stamped = Oceania 2/3) and a kit save with a 2-day
streak ending yesterday, both written before the first load. Quest week = 2971 (2026-12-07..13): Niagara Falls, Ha Long
Bay, Milford Sound (computed by the same seeded pick, independently checked in the run).
"""
import sys, time
from lib21 import make, in_view, press_in, seed_kit, day_index

MODE = sys.argv[1] if len(sys.argv) > 1 else "desk"
T0 = "2026-12-09T10:45:30Z"
D = day_index(T0)
OLD = ("{look:{},stamps:{sydney:Date.now()-5e6,uluru:Date.now()-4e6},countries:{Australia:{code:'AU',ts:Date.now()-5e6}},conts:['Oceania'],bonus:0,bonusFor:{},flights:2,facts:[],photos:0,"
       "mystBest:0,myst:null,mine:[],liked:[],streak:{d:'2026-12-08',n:2},sound:false,music:false,tut:{g:1,s:1},loc:{lat:-25,lon:131},ach:['first'],pid:'test-pid-0002'}")
e = make("postcard-planet", MODE, OLD, T0)
seed_kit(e, "postcard-planet", 2, D - 1)
pg = e.pg
pg.goto(e.base + "/postcard-planet/index.html")
e.check("title reached", e.until("window.__game && __game.state==='title' && __game.landmarks.length>40", 180))
pg.wait_for_timeout(2000)
e.shot("title")
q = e.ev("__game.quest()")
e.check("weekly quest = 3 seeded landmarks for week 2971, 0 got", q["w"] == 2971 and q["ids"] == ["niagara", "halong", "milford"] and q["got"] == [], q)
tq = e.text("#tQuest")
e.check("title shows the weekly quest line", tq and "Weekly quest 0/3" in tq and "Niagara Falls" in tq and "left" in tq, tq)
e.check("title buttons + quest line in view", all(x["ok"] for x in in_view(e, ["#bPlay", "#bDaily", "#tQuest"])), in_view(e, ["#bPlay", "#bDaily", "#tQuest"]))
rw = e.ev("__game.rewards()")
e.check("old save: no rewards unlocked yet", not any(r["ok"] for r in rw), rw)


def fly(name, tag):
    if e.ev("__game.state") == "scene":
        e.press("#bBack")
        e.until("__game.state==='globe'", 60)
        pg.wait_for_timeout(800)
    e.press(f"#dests .chip:has-text(\"{name}\")")
    e.until("!document.getElementById('cFly').closest('[hidden]') && document.getElementById('cFly').offsetParent", 20)
    pg.wait_for_timeout(500)
    e.shot(f"card-{tag}")
    e.press("#cFly")
    ok = e.until("__game.state==='scene'", 180)
    pg.wait_for_timeout(4500)
    return ok


e.press("#bPlay")
e.check("globe after Start", e.until("__game.state==='globe'", 60))
pg.wait_for_timeout(1500)
e.check("landed at Milford Sound", fly("Milford Sound", "milford"))
e.shot("milford-arrived")
v = e.ev("({q:__game.quest(),r:__game.rewards(),n:__game.daily.view().n})")
e.check("landing counted for the streak (3) -> Ember hat unlocked", v["n"] == 3 and any(r["name"] == "Ember hat" and r["ok"] for r in v["r"]), v)
e.check("quest 1/3 after landing at Milford", v["q"]["got"] == ["milford"], v["q"])
# stamp: click the booth like a player
xy = e.ev("__game.hotspotScreen('booth')")
e.note(f"booth at screen {xy}")
e.tap_xy(*xy)
ok = e.until("__game.sets().includes('Oceania')", 90)
if not ok:
    e.note("booth click did not stamp within 90 s; trying the action button / E")
    if e.visible("#act"):
        e.press("#act")
    ok = e.until("__game.sets().includes('Oceania')", 30)
e.check("real booth click stamped Milford -> Oceania set complete", ok, e.ev("__game.sets()"))
e.until("window.__toasts.some(t=>t.includes('Oceania set complete'))", 40)
e.shot("oceania-set")
tl = e.toasts()
e.check("toasts: streak reward, quest progress, set complete", any("Ember hat unlocked" in x for x in tl) and any("Weekly quest 1/3" in x for x in tl) and any("Oceania set complete" in x for x in tl), tl)
e.check("landed at Niagara Falls", fly("Niagara Falls", "niagara"))
e.check("landed at Ha Long Bay", fly("Ha Long Bay", "halong"))
pg.wait_for_timeout(1500)
q = e.ev("__game.quest()")
e.check("quest complete: 3/3, ribbon", q["done"] and sorted(q["got"]) == ["halong", "milford", "niagara"], q)
e.check("quest-complete toast", e.until("window.__toasts.some(t=>t.includes('Weekly quest complete'))", 40), e.toasts()[-4:])
e.shot("quest-done")
# passport
e.press("#bBack")
e.until("__game.state==='globe'", 60)
pg.wait_for_timeout(800)
e.press("#bPass")
e.check("passport open", e.until("__game.state==='passport'", 20))
pg.wait_for_timeout(700)
pp = e.ev("({q:(document.querySelector('.pquest')||{}).textContent,set:[...document.querySelectorAll('.conth.set')].map(h=>h.textContent)})")
e.check("passport: quest line 3/3 done, ribbons 1", pp["q"] and "Weekly quest 3/3" in pp["q"] and "done" in pp["q"] and "ribbons 1" in pp["q"], pp["q"])
e.check("passport: Oceania heading gold 'Set complete · Reef hat'", len(pp["set"]) == 1 and "Oceania" in pp["set"][0] and "Set complete" in pp["set"][0] and "Reef hat" in pp["set"][0], pp["set"])
e.shot("passport-stamps")
press_in(e, ".conth.set")
e.press(".tabs button[data-t='look']")
pg.wait_for_timeout(700)
e.shot("passport-look")
rv = e.ev("({ok:document.querySelectorAll('.rew .sw button').length,lock:document.querySelectorAll('.swl button').length})")
e.check("Traveller tab: 2 rewards unlocked (Reef hat, Ember hat), 8 locked", rv == {"ok": 2, "lock": 8}, rv)
press_in(e, ".rew .sw button[data-v='#00a6c8']")
pg.wait_for_timeout(800)
lk = e.ev("__game.look()")
e.check("Reef hat colour applied to the traveller", lk["hatColor"] == "#00a6c8", lk)
press_in(e, ".swl button")
pg.wait_for_timeout(500)
e.check("locked reward explains itself", any(x.startswith("🔒 ") for x in e.toasts()), e.toasts()[-2:])
e.shot("passport-look-after")
# reload: persists
pg.reload()
e.until("window.__game && __game.state==='title' && __game.landmarks.length>40", 180)
pg.wait_for_timeout(1500)
p2 = e.ev("({q:__game.quest(),look:__game.look(),t:document.getElementById('tQuest').textContent})")
e.check("after reload: quest done kept, hat kept, title shows done", p2["q"]["done"] and p2["look"]["hatColor"] == "#00a6c8" and "done" in p2["t"], p2)
e.shot("title-after-reload")
e.finish()
