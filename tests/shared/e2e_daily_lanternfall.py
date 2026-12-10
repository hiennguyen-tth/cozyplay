#!/usr/bin/env python3
"""Lanternfall Daily (website build = v2 on) x shared daily kit.  python3 tests/shared/e2e_daily_lanternfall.py desk|mob [out_dir]

Real input: Practice / Ranked / Home / Share buttons, a few real moves (arrow keys on desktop, taps on the tile next to
the hero on the phone). Runs are ended with the game's debugDie() helper (a real death takes many minutes under
software WebGL); the run-summary code path after it is the normal one.
Old save: pre-v2 fields streak {n:6, last: yesterday}, a ranked run done yesterday, Knight 900 XP (total class Lv 4).
The OpenGame jam build of this game is checked separately (dist/qc/v2-daily/jam-unchanged-proof.txt).
"""
import sys
from e2e_daily_lib import E2E, day_index

MODE = sys.argv[1] if len(sys.argv) > 1 else "desk"
T0 = "2026-12-09T10:45:30Z"
D = day_index(T0)
LEGACY = ("{xp:{knight:900},sel:'knight',lan:0,sfx:0,mus:0,tut:1,daily:{seed:20261208,cls:'knight',log:'',done:1,score:3000},"
          "streak:{n:6,last:%d},wk:{id:%d,best:3000},best:3000,deep:3,prac:{},runs:3}" % (D - 1, (D + 3) // 7))
e = E2E("lanternfall", MODE, LEGACY, sys.argv[2] if len(sys.argv) > 2 else None, T0)
pg = e.pg
pg.goto(e.base + "/lanternfall/index.html")
e.check("title reached", e.until("window.__game && __game.state==='title' && !document.getElementById('title').hidden", 180))
pg.wait_for_timeout(1500)
e.shot("title-before")
t = e.ev("({d:document.getElementById('cd').textContent,s:document.getElementById('streak').textContent,mig:__game.daily.state.mig,lanG:JSON.parse(localStorage.getItem('cozyplay.lanternfall')).lanG,vio:!document.querySelector('.lan[data-i=\"2\"]').disabled,vt:document.querySelector('.lan[data-i=\"2\"]').title,ms:__game.daily.milestones()[0]})")
e.check("before playing: daily label 'Not played yet' with UTC countdown", t["d"] == "Not played yet · 13h 14m left", t["d"])
e.check("migrated legacy streak (6, last yesterday) -> at risk today", t["s"] == "Play today to keep your 🔥6", t["s"])
e.check("migration recorded from the old save", t["mig"] == "legacy:lanternfall", t["mig"])
e.check("milestone 3 (migrated) gifted the next locked lantern: Violet, selectable on the title", t["lanG"] == [2] and t["vio"] and "streak gift" in t["vt"] and t["ms"]["claimed"], t)
e.check("boot toast for the lantern gift", any("Violet lantern unlocked" in x for x in e.toasts()), e.toasts())
leg = e.ev("JSON.parse(localStorage.getItem('cozyplay.lanternfall')).streak")
e.check("legacy sv.streak left as it was", leg == {"n": 6, "last": D - 1}, leg)


def moves(n=4):
    vw, vh = pg.viewport_size["width"], pg.viewport_size["height"]
    l0 = e.ev("__game.s.log.length")
    for k in range(n):
        if e.mob:
            # tap a tile next to the hero: project the hero position through the game's own camera is not exposed,
            # so use the swipe gesture the game supports (touch drag), alternating directions
            x, y = vw / 2, vh * 0.5
            dx = 90 if k % 2 == 0 else -90
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
            for j in range(1, 6):
                cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x + dx * j / 5, "y": y}]})
                pg.wait_for_timeout(16)
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        else:
            pg.keyboard.press(["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"][k % 4])
        pg.wait_for_timeout(700)
    l1 = e.ev("__game.s.log.length")
    e.check("real move input advanced the run", l1 > l0, f"log {l0} -> {l1}")


cdp = e.ctx.new_cdp_session(pg) if e.mob else None
e.press("#bPractice")
e.check("practice started by real press", e.until("__game.state==='playing' && __game.s.daily && !__game.s.ranked", 60))
pg.wait_for_timeout(1500)
moves()
e.note("ending the run with debugDie() (helper)")
e.ev("__game.debugDie()")
e.check("run summary shown", e.until("__game.state==='lost' && !document.getElementById('modal').hidden && !!document.querySelector('#modal #mHome')", 60))
pg.wait_for_timeout(1800)
e.shot("result-practice")
p = e.panel("#modal")
v = e.daily()
e.check("any run counts (practice): streak 7 with a freeze", v["n"] == 7 and v["freezes"] == 1 and v["playedToday"], v)
e.check("next-goal panel: total class level to the next lantern", p and "Next lantern:" in p["txt"] and "class levels" in (p["vt"] or ""), p)
e.check("panel chips: today's descent not played + 7-day streak", p and "Not played yet" in p["txt"] and "🔥 7-day streak" in p["txt"], p and p["txt"])
ms = e.text("#modal .msl") or ""
e.check("milestone 7 line on the summary: lantern gift + freeze", "7-day streak!" in ms and "lantern unlocked" in ms and "freeze earned" in ms, ms)
e.check("XP card (other team's v2) still there", e.visible("#modal .xpw"))
e.check("panel fits horizontally", p and p["inX"], p and p["box"])
e.press("#modal #mHome")
e.check("title via real Home press", e.until("__game.state==='title'", 60))
pg.wait_for_timeout(1500)
t = e.ev("({d:document.getElementById('cd').textContent,s:document.getElementById('streak').textContent})")
e.check("title after practice: '🔥 7-day streak · ❄️1'", t["s"] == "🔥 7-day streak · ❄️1", t["s"])
e.check("title after practice: ranked daily still not played", t["d"].startswith("Not played yet"), t["d"])
e.shot("title-after-practice")

# ---- ranked daily
e.press("#bRanked")
e.check("ranked run started by real press (no prompt for a veteran)", e.until("__game.state==='playing' && __game.s.ranked", 60))
pg.wait_for_timeout(1200)
moves(2)
e.ev("__game.debugDie()")
e.check("ranked summary shown", e.until("__game.state==='lost' && !!document.querySelector('#modal #mHome')", 60))
pg.wait_for_timeout(1800)
e.shot("result-ranked")
p = e.panel("#modal")
v = e.daily()
e.check("kit: daily done with the ranked score; streak still 7", v["dailyDone"] and v["dailyScore"] is not None and v["n"] == 7, v)
e.check("panel daily chip: 'Daily done ✓'", p and "Daily done ✓" in p["txt"], p and p["txt"])
e.press("#modal #mShare")
pg.wait_for_timeout(800)
clip = e.clipboard()
e.check("ranked share line from the kit", clip.startswith("Lanternfall Daily · Descent #1209 · 🏮 F") and " pts · 🔥7" in clip, clip)
e.press("#modal #mHome")
e.until("__game.state==='title'", 60)
pg.wait_for_timeout(1500)
d = e.text("#cd")
e.check("title after ranked: 'Done ✓ · next in …'", d.startswith("Done ✓ · next in 13h"), d)
e.shot("title-daily-done")

# ---- UTC midnight with the title open
e.ff(13 * 3600e3 + 15 * 60e3)
pg.wait_for_timeout(3000)
t = e.ev("({d:document.getElementById('cd').textContent,s:document.getElementById('streak').textContent,r:document.getElementById('bRanked').textContent})")
e.check("after UTC midnight: daily reopens", t["d"].startswith("Not played yet · 23h"), t)
e.check("after UTC midnight: streak at risk", t["s"] == "Play today to keep your 🔥7 · ❄️1", t["s"])
e.shot("title-next-utc-day")
e.press("#bPractice")
e.until("__game.state==='playing'", 60)
pg.wait_for_timeout(1200)
e.ev("__game.debugDie()")
e.until("__game.state==='lost' && !!document.querySelector('#modal #mHome')", 60)
pg.wait_for_timeout(1500)
v = e.daily()
e.check("next UTC day: a practice run extends the streak to 8", v["n"] == 8 and not v["dailyDone"], v)
e.shot("result-next-day")
e.finish()
