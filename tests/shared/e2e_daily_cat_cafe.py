#!/usr/bin/env python3
"""Purrfect Cat Café x shared daily kit, end to end.  python3 tests/shared/e2e_daily_cat_cafe.py desk|mob [out_dir]

Real input: Play, taps on the customer's order bubble until the order is served (the play that counts; note that
orders also brew slowly without taps, so taps speed it up but are not strictly required), the HUD
Rush Hour button, the Rush result Share / Back buttons, the "While you were away" Collect button. During Rush Hour the
orders are completed with the game's rushServe() helper and the round is ended with endRush() (60 s of game time is
several minutes under software WebGL); the result code path is the normal one.
Old save: pre-v2 fields streak=6, vday=yesterday (YYYYMMDD), no barista (so serving needs the player).
"""
import sys
from e2e_daily_lib import E2E

MODE = sys.argv[1] if len(sys.argv) > 1 else "desk"
T0 = "2026-12-09T10:45:30Z"
LEGACY = ("{coins:5000,hearts:30,earned:9000,life:9000,st:[12,3,0,0],cats:[0,2],decor:[],walls:[0],wall:0,staff:[0,0],rooms:[1,0,0],br:0,boost:0,"
          "mis:null,tut:3,last:Date.now()-30e3,sfx:0,mus:0,served:120,pets:40,rushBest:12,streak:6,vday:20261208,adUp:0,bond:{}}")
e = E2E("cat-cafe", MODE, LEGACY, sys.argv[2] if len(sys.argv) > 2 else None, T0)
pg = e.pg
pg.goto(e.base + "/cat-cafe/index.html")
e.check("title reached", e.until("window.__game && __game.state==='title' && !document.getElementById('title').hidden", 180))
pg.wait_for_timeout(1500)
e.shot("title-before")
t = e.ev("({i:document.getElementById('tInfo').textContent,r:document.getElementById('tRushL').textContent,aria:document.getElementById('tRush').getAttribute('aria-label'),mig:__game.daily.state.mig,ms:__game.daily.milestones()})")
e.check("before playing: Rush label 'Not played yet' with UTC countdown", t["r"] == "Not played yet · 13h 14m left", t["r"])
e.check("Rush button aria-label uses the long label", t["aria"] == "Daily Rush Hour: Today's challenge — not played yet", t["aria"])
e.check("migrated legacy streak (6, vday yesterday) -> at risk today", t["i"].endswith("Play today to keep your 🔥6"), t["i"])
e.check("migration recorded from the old save", t["mig"] == "legacy:cat-cafe", t["mig"])
e.check("milestone 3 reached by migration and granted at boot (v2.1: Bell collar cat accessory)", t["ms"][0]["reached"] and t["ms"][0]["claimed"], t["ms"])
leg = e.ev("JSON.parse(localStorage.getItem('cozyplay.cat-cafe'))")
e.check("legacy streak fields not advanced on boot", leg["streak"] == 6 and leg["vday"] == 20261208, {"streak": leg["streak"], "vday": leg["vday"]})


def serve_one(tag):
    s0 = e.ev("__game.stats().served")
    ok = e.until("!!document.querySelector('#fx .bub')", 150)
    e.check(f"{tag}: an order bubble appeared", ok)
    for _ in range(40):
        if e.ev("__game.stats().served") > s0:
            break
        if e.visible("#fx .bub"):
            box = pg.locator("#fx .bub").first.bounding_box()
            if box:
                e.tap_xy(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        pg.wait_for_timeout(450)
    s1 = e.ev("__game.stats().served")
    e.check(f"{tag}: order served while tapping its bubble (taps speed up brewing; orders also brew slowly on their own)", s1 > s0, f"served {s0} -> {s1}")


e.press("#bPlay")
e.check("café opened by real Play press", e.until("__game.state==='playing'", 60))
e.check("streak not counted just for opening the café", e.daily()["n"] == 6 and not e.daily()["playedToday"], e.daily())
serve_one("day 1")
pg.wait_for_timeout(1500)
v = e.daily()
e.check("first served order counts: streak 7 with one freeze", v["n"] == 7 and v["freezes"] == 1 and v["playedToday"], v)
e.check("milestone 7 + freeze toast", any("7-day streak!" in x and "freeze earned" in x for x in e.toasts()), e.toasts())
h = e.ev("({s:document.getElementById('streak').textContent,r:document.getElementById('rushCd').textContent})")
e.check("HUD streak + rush label", h["s"] == "🔥 7-day streak" and h["r"] == "Not played yet", h)
e.shot("cafe-served")

# ---- Daily Rush Hour
e.press("#bRush")
e.check("Rush Hour started by real HUD press", e.until("__game.state==='rush'", 60))
pg.wait_for_timeout(1500)
for _ in range(3):
    e.ev("__game.rushServe()"); pg.wait_for_timeout(300)
e.note("orders completed with rushServe(), round ended with endRush() (helpers)")
e.ev("__game.endRush()")
e.check("rush result shown", e.until("__game.state==='rushdone' && !document.getElementById('modal').hidden", 30))
pg.wait_for_timeout(1800)
e.shot("result-rush")
p = e.panel("#mC")
v = e.daily()
e.check("kit: daily done with the rush score, streak still 7 (same day)", v["dailyDone"] and v["dailyScore"] is not None and v["n"] == 7, v)
e.check("next-goal panel: worth to the next café rank (Silver at 50,000)", p and "Next café rank: Silver café" in p["txt"] and p["max"] == "50000", p)
e.check("panel chips: daily done + streak", p and "Daily done ✓" in p["txt"] and "🔥 7-day streak" in p["txt"], p and p["txt"])
e.check("panel fits horizontally", p and p["inX"], p and p["box"])
e.press("#mC [data-m=share]")
pg.wait_for_timeout(800)
clip = e.clipboard()
e.check("rush share line from the kit", clip.startswith("Purrfect Cat Café · Rush Hour #1209 · ☕ ") and " served" in clip and "🔥7" in clip, clip)
e.press("#mC [data-m=back]")
e.until("__game.state==='playing'", 30)
pg.wait_for_timeout(800)
r = e.text("#rushCd")
e.check("HUD rush label after playing: 'Done ✓ · next in …'", r.startswith("Done ✓ · next in 13h"), r)

# ---- reload: title after playing
pg.reload()
e.check("title after reload", e.until("window.__game && __game.state==='title' && !document.getElementById('title').hidden", 180))
pg.wait_for_timeout(1200)
t = e.ev("({i:document.getElementById('tInfo').textContent,r:document.getElementById('tRushL').textContent})")
e.check("title after playing: Rush 'Done ✓ · next in …'", t["r"].startswith("Done ✓ · next in 13h"), t["r"])
e.check("title after playing: '🔥 7-day streak · ❄️1'", t["i"].endswith("🔥 7-day streak · ❄️1"), t["i"])
e.shot("title-after")

# ---- UTC midnight with the title open (30 s title timer)
e.ff(13 * 3600e3 + 15 * 60e3)
pg.wait_for_timeout(2500)
t = e.ev("({i:document.getElementById('tInfo').textContent,r:document.getElementById('tRushL').textContent})")
e.check("after UTC midnight: Rush label reopens", t["r"].startswith("Not played yet · 23h"), t["r"])
e.check("after UTC midnight: streak at risk", t["i"].endswith("Play today to keep your 🔥7 · ❄️1"), t["i"])
e.shot("title-next-utc-day")
e.press("#bPlay")
e.until("__game.state==='playing'", 60)
pg.wait_for_timeout(1500)
if e.visible("#mC [data-m=col]"):
    e.press("#mC [data-m=col]")
    pg.wait_for_timeout(1000)
serve_one("day 2")
pg.wait_for_timeout(800)
v = e.daily()
e.check("next UTC day: a served order extends the streak to 8", v["n"] == 8 and not v["dailyDone"], v)
e.shot("cafe-next-day")
e.finish()
