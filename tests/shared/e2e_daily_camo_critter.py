#!/usr/bin/env python3
"""Camo Critter x shared daily kit, end to end.  python3 tests/shared/e2e_daily_camo_critter.py desk|mob [out_dir]

Real input: Play / Ready / Pause / Quit / Daily / Share / Next on the actual buttons (mouse or touch). The seek phase
itself is skipped with the game's own debugWin() helper (a full hide+seek takes minutes under software WebGL); the
win flow and everything after it is the normal code path. Old save: pre-v2 fields streak=6, sday=yesterday, 8 stars.
"""
import sys
from e2e_daily_lib import E2E, day_index, DAY

MODE = sys.argv[1] if len(sys.argv) > 1 else "desk"
T0 = "2026-12-09T10:45:30Z"
D = day_index(T0)
LEGACY = "{stars:[3,2,3],skin:0,sound:false,music:false,blur:true,tut:true,streak:6,sday:%d,dbest:{},ff:false}" % (D - 1)
e = E2E("camo-critter", MODE, LEGACY, sys.argv[2] if len(sys.argv) > 2 else None, T0)
pg = e.pg
pg.goto(e.base + "/camo-critter/index.html")
e.check("title reached", e.until("window.__game && __game.state==='title' && !document.getElementById('title').classList.contains('hidden')", 150))
pg.wait_for_timeout(1500)
e.shot("title-before")
t = e.ev("({d:document.getElementById('dailyCd').textContent,s:document.getElementById('streakChip').title,chip:document.getElementById('streakChip').textContent,aria:document.getElementById('dailyBtn').getAttribute('aria-label'),mig:__game.dailyKit.state.mig,gift:JSON.parse(localStorage.getItem('cozyplay.camo-critter')).gift,claimed:__game.dailyKit.milestones()})")
e.check("before playing: daily label 'Not played yet' with UTC countdown", t["d"] == "Not played yet · 13h 14m left", t["d"])
e.check("daily button aria-label uses the long label", t["aria"] == "Daily Challenge: Today's challenge — not played yet", t["aria"])
e.check("migrated legacy streak (6, last played yesterday) -> at risk today", t["s"] == "Play today to keep your 🔥6", t["s"])
e.check("streak chip text (phones: short form on one row)", t["chip"] == ("🔥6 · play today" if e.mob else "Play today to keep your 🔥6"), t["chip"])
e.check("migration recorded from the old save", t["mig"] == "legacy:camo-critter", t["mig"])
e.check("migrated milestone 3 granted at boot: next locked critter (Kit, 12 stars) gifted", t["gift"] == [2] and t["claimed"][0]["claimed"], t)
leg = e.ev("JSON.parse(localStorage.getItem('cozyplay.camo-critter'))")
e.check("legacy streak fields left as they were", leg["streak"] == 6 and leg["sday"] == D - 1, {"streak": leg["streak"], "sday": leg["sday"]})
e.check("boot toast for the streak gift", any("Kit joins your critters" in x for x in e.toasts()), e.toasts())

# ---- a normal level: Play -> hide -> Ready (real) -> win
e.press("#playBtn")
e.check("level started by real Play press", e.until("__game.state==='playing'", 90))
pg.wait_for_timeout(1500)
if e.visible("#readyBtn"):
    e.press("#readyBtn")
    e.until("__game.phase==='seek'", 30)
e.note("seek phase -> debugWin() (helper; the win flow itself is the normal code)")
e.ev("__game.debugWin()")
e.check("win modal shown", e.until("!document.getElementById('winM').classList.contains('hidden')", 60))
pg.wait_for_timeout(1800)
e.shot("result-level")
p = e.panel("#winM")
v = e.daily()
e.check("next-goal panel on the result: stars to the next critter", p and "Next critter:" in p["txt"] and p["max"] in ("20", "30"), p)
e.check("streak +1 -> 7 with one freeze earned (any level win counts)", v["n"] == 7 and v["freezes"] == 1 and v["playedToday"], v)
e.check("streak chip in the panel", p and "🔥 7-day streak" in p["txt"] and "1 freeze saved" in p["txt"], p and p["txt"])
e.check("daily chip still 'not played' (a level is not the daily)", p and "Not played yet" in p["txt"], p and p["txt"])
ms = e.text("#winMs")
e.check("milestone 7 line on the result with gift + freeze text", "7-day streak!" in ms and "joins your critters" in ms and "freeze earned" in ms and e.visible("#winMs"), ms)
e.check("panel fits horizontally", p and p["inX"], p and p["box"])
# back to the title with real input: Next -> new level -> Pause -> Quit
e.press("#winNext")
e.until("__game.state==='playing'", 60)
pg.wait_for_timeout(800)
e.press("#pauseBtn")
e.press("#quitBtn")
e.check("back on the title", e.until("__game.state==='title'", 60))
pg.wait_for_timeout(1300)
t = e.ev("({d:document.getElementById('dailyCd').textContent,s:document.getElementById('streakChip').title,chip:document.getElementById('streakChip').textContent})")
e.check("title after a level: streak '🔥 7-day streak · ❄️1'", t["s"] == "🔥 7-day streak · ❄️1", t["s"])
e.check("title chip after a level", t["chip"] == "🔥 7-day streak · ❄️1", t["chip"])
e.check("title after a level: daily still not played", t["d"].startswith("Not played yet"), t["d"])
e.shot("title-after-level")

# ---- daily challenge
e.press("#dailyBtn")
e.check("daily started by real press", e.until("__game.state==='playing'", 90))
pg.wait_for_timeout(1200)
e.ev("__game.debugWin()")
e.check("daily win modal", e.until("!document.getElementById('winM').classList.contains('hidden')", 60))
pg.wait_for_timeout(1800)
e.shot("result-daily")
p = e.panel("#winM")
v = e.daily()
e.check("kit: daily done with score, streak unchanged (same day)", v["dailyDone"] and v["dailyScore"] >= 1000 and v["n"] == 7, v)
e.check("panel daily chip: 'Daily done ✓ — Next challenge in …'", p and "Daily done ✓" in p["txt"] and "Next challenge in" in p["txt"], p and p["txt"])
e.press("#winShare")
pg.wait_for_timeout(800)
clip = e.clipboard()
e.check("daily share line from the kit", clip.startswith("Camo Critter · Daily #1209 · ") and "% camo · 🔥7" in clip and any(ch in clip for ch in "🟩⬜"), clip)
e.press("#winNext")
e.check("daily Done -> title", e.until("__game.state==='title'", 60))
pg.wait_for_timeout(1300)
d = e.text("#dailyCd")
e.check("title after the daily: 'Done ✓ · next in …'", d.startswith("Done ✓ · next in 13h"), d)
e.shot("title-daily-done")

# ---- UTC midnight passes while the title is open
e.ff(13 * 3600e3 + 15 * 60e3)
pg.wait_for_timeout(2500)
t = e.ev("({d:document.getElementById('dailyCd').textContent,s:document.getElementById('streakChip').title,chip:document.getElementById('streakChip').textContent})")
e.check("after UTC midnight: daily reopens ('Not played yet · 23h…')", t["d"].startswith("Not played yet · 23h"), t["d"])
e.check("after UTC midnight: streak at risk", t["s"] == "Play today to keep your 🔥7 · ❄️1", t["s"])
e.check("chip text after UTC midnight", t["chip"] == ("🔥7 · play today · ❄️1" if e.mob else t["s"]), t["chip"])
e.check("title chips stay on one row", e.ev("(()=>{const c=[...document.querySelectorAll('#title .chips .chip')].map(x=>x.getBoundingClientRect().top);return Math.max(...c)-Math.min(...c)<4})()"))
e.shot("title-next-utc-day")
# play a level on the new day -> 8
e.press("#playBtn")
e.until("__game.state==='playing'", 90)
pg.wait_for_timeout(1000)
e.ev("__game.debugWin()")
e.until("!document.getElementById('winM').classList.contains('hidden')", 60)
pg.wait_for_timeout(1500)
v = e.daily()
e.check("next UTC day: a level win extends the streak to 8", v["n"] == 8 and not v["dailyDone"], v)
e.shot("result-next-day")
e.finish()
