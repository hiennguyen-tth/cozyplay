#!/usr/bin/env python3
"""Shout Hop x shared daily kit, end to end.  python3 tests/shared/e2e_daily_shout_hop.py desk|mob [out_dir]

Real input: "Play in tap mode", Daily Challenge, the end-card Menu and Share buttons, and a few real WALK presses
(keyboard on desktop, the on-screen WALK button on the phone). Finishing a course is done with the game's debugWin()
helper (a scripted jump run takes minutes under software WebGL); the win/end-card code path after it is the normal one.
Old save: pre-v2 fields sk=6, sd=yesterday, 3 levels cleared, 30 coins, no hats.
"""
import sys
from e2e_daily_lib import E2E, day_index

MODE = sys.argv[1] if len(sys.argv) > 1 else "desk"
T0 = "2026-12-09T10:45:30Z"
D = day_index(T0)
LEGACY = "{un:3,st:[3,2,2],coins:30,hats:[0],hat:0,snd:0,mus:0,mode:'tap',cal:null,bl:0,bh:0,ach:[],tut:1,falls:0,sd:%d,sk:6,dd:{}}" % (D - 1)
e = E2E("shout-hop", MODE, LEGACY, sys.argv[2] if len(sys.argv) > 2 else None, T0)
pg = e.pg
pg.goto(e.base + "/shout-hop/index.html")
e.check("title reached", e.until("window.__game && __game.state==='title' && !document.getElementById('title').hidden && document.getElementById('loading').hidden", 150))
pg.wait_for_timeout(1500)
e.shot("title-before")
t = e.ev("({d:document.getElementById('dCount').textContent,s:document.getElementById('streak').textContent,sh:!document.getElementById('streak').hidden,aria:document.getElementById('dCount').closest('button').getAttribute('aria-label'),mig:__game.daily.state.mig,hats:JSON.parse(localStorage.getItem('cozyplay.shout-hop')).hats,ms:__game.daily.milestones()[0]})")
e.check("before playing: daily label 'Not played yet' with UTC countdown", t["d"] == "Not played yet · 13h 14m left", t["d"])
e.check("daily button aria-label uses the long label", t["aria"] == "Daily Challenge: Today's challenge — not played yet", t["aria"])
e.check("migrated legacy streak (sk 6, sd yesterday) -> at risk today", t["s"] == "Play today to keep your 🔥6" and t["sh"], t["s"])
e.check("migration recorded from the old save", t["mig"] == "legacy:shout-hop", t["mig"])
e.check("migrated milestone 3 granted at boot: cheapest hat (Party Cone) gifted", t["hats"] == [0, 1] and t["ms"]["claimed"], t)
e.check("boot toast for the hat gift", any("Free hat: Party Cone" in x for x in e.toasts()), e.toasts())
leg = e.ev("JSON.parse(localStorage.getItem('cozyplay.shout-hop'))")
e.check("legacy streak fields left as they were", leg["sk"] == 6 and leg["sd"] == D - 1, {"sk": leg["sk"], "sd": leg["sd"]})

# ---- a level in tap mode
e.press("[data-a=tap]")
e.check("level started by real 'Play in tap mode' press", e.until("__game.state==='playing'", 90))
pg.wait_for_timeout(1000)
x0 = e.ev("__game.stats().x")
if e.mob:
    box = pg.locator("#bWalk").bounding_box()
    cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    cdp = e.ctx.new_cdp_session(pg)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": cx, "y": cy}]})
    pg.wait_for_timeout(1500)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
else:
    pg.keyboard.down("ArrowRight"); pg.wait_for_timeout(1500); pg.keyboard.up("ArrowRight")
x1 = e.ev("__game.stats().x")
e.check("real WALK input moved Pip", x1 > x0, f"x {x0} -> {x1}")
e.note("finishing the course with debugWin() (helper)")
e.ev("__game.debugWin()")
e.check("end card shown (won)", e.until("__game.state==='won' && !document.getElementById('end').hidden", 60))
pg.wait_for_timeout(1800)
e.shot("result-level")
p = e.panel("#end")
v = e.daily()
e.check("next-goal panel on the result: coins to the next hat", p and "Next hat:" in p["txt"] and "coins" in (p["vt"] or ""), p)
e.check("streak +1 -> 7 with one freeze earned (any level win counts)", v["n"] == 7 and v["freezes"] == 1 and v["playedToday"], v)
e.check("streak + daily chips in the panel", p and "🔥 7-day streak" in p["txt"] and "Not played yet" in p["txt"], p and p["txt"])
ms = e.text("#endInfo .msl") or ""
e.check("milestone 7 line on the end card: hat gift + freeze text", "7-day streak!" in ms and "Free hat:" in ms and "freeze earned" in ms, ms)
e.check("panel fits horizontally", p and p["inX"], p and p["box"])
e.press("#end [data-a=quit]")
e.check("back on the title via the end-card Menu button", e.until("__game.state==='title'", 60))
pg.wait_for_timeout(1000)
t = e.ev("({d:document.getElementById('dCount').textContent,s:document.getElementById('streak').textContent})")
e.check("title after a level: '🔥 7-day streak · ❄️1'", t["s"] == "🔥 7-day streak · ❄️1", t["s"])
e.check("title after a level: daily still not played", t["d"].startswith("Not played yet"), t["d"])
e.shot("title-after-level")

# ---- daily course
e.press("[data-a=daily]")
e.check("daily started by real press", e.until("__game.state==='playing' && __game.stats().daily", 90))
pg.wait_for_timeout(1000)
e.ev("__game.debugWin()")
e.check("daily end card", e.until("__game.state==='won' && !document.getElementById('end').hidden", 60))
pg.wait_for_timeout(1800)
e.shot("result-daily")
p = e.panel("#end")
v = e.daily()
e.check("kit: daily done with score, streak unchanged (same day)", v["dailyDone"] and v["dailyScore"] > 0 and v["n"] == 7, v)
e.check("panel daily chip: 'Daily done ✓'", p and "Daily done ✓" in p["txt"] and "Next challenge in" in p["txt"], p and p["txt"])
e.press("#end [data-a=share]")
pg.wait_for_timeout(800)
clip = e.clipboard()
e.check("daily share line from the kit", clip.startswith("Shout Hop · Daily #1209 · ⭐") and " pts · 🪶 " in clip and "🔥7" in clip, clip)
e.press("#end [data-a=quit]")
e.until("__game.state==='title'", 60)
pg.wait_for_timeout(1000)
d = e.text("#dCount")
e.check("title after the daily: 'Done ✓ · next in …'", d.startswith("Done ✓ · next in 13h"), d)
e.shot("title-daily-done")

# ---- UTC midnight while the title is open (label refreshes in the game's 30 s timer)
e.ff(13 * 3600e3 + 15 * 60e3)
pg.wait_for_timeout(2500)
t = e.ev("({d:document.getElementById('dCount').textContent,s:document.getElementById('streak').textContent})")
e.check("after UTC midnight: daily reopens", t["d"].startswith("Not played yet · 23h"), t["d"])
e.check("after UTC midnight: streak at risk", t["s"] == "Play today to keep your 🔥7 · ❄️1", t["s"])
e.shot("title-next-utc-day")
e.press("[data-a=tap]")
e.until("__game.state==='playing'", 90)
pg.wait_for_timeout(800)
e.ev("__game.debugWin()")
e.until("__game.state==='won' && !document.getElementById('end').hidden", 60)
pg.wait_for_timeout(1500)
v = e.daily()
e.check("next UTC day: a level win extends the streak to 8", v["n"] == 8 and not v["dailyDone"], v)
e.shot("result-next-day")
e.finish()
