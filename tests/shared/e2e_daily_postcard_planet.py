#!/usr/bin/env python3
"""Postcard Planet (website build = v2 on) x shared daily kit.  python3 tests/shared/e2e_daily_postcard_planet.py desk|mob [out_dir]

All real input: Start travelling, a destination chip, Fly there, back to the globe, Daily Mystery, a click/tap on the
globe to drop the flag, Lock in, Share, Back to globe. No debug helpers are used to finish anything.
Old save: pre-v2 fields streak {d:'2026-12-08', n:6} (UTC date, yesterday), Eiffel Tower stamped, today's Mystery not
played. The OpenGame jam build of this game is checked separately (dist/qc/v2-daily/jam-unchanged-proof.txt).
"""
import sys
from e2e_daily_lib import E2E

MODE = sys.argv[1] if len(sys.argv) > 1 else "desk"
T0 = "2026-12-09T10:45:30Z"
LEGACY = ("{look:{},stamps:{eiffel:Date.now()-5e6},countries:{France:{code:'FR',ts:Date.now()-5e6}},conts:['Europe'],bonus:0,bonusFor:{},flights:1,facts:[],photos:0,"
          "mystBest:0,myst:null,mine:[],liked:[],streak:{d:'2026-12-08',n:6},sound:false,music:false,tut:{g:1,s:1},loc:{lat:48.8,lon:2.3},ach:['first'],pid:'test-pid-0001'}")
e = E2E("postcard-planet", MODE, LEGACY, sys.argv[2] if len(sys.argv) > 2 else None, T0)
pg = e.pg
pg.goto(e.base + "/postcard-planet/index.html")
e.check("title reached", e.until("window.__game && __game.state==='title'", 180))
pg.wait_for_timeout(2000)
e.shot("title-before")
t = e.ev("({d:document.getElementById('tDaily').textContent,s:document.getElementById('tStreak').textContent,aria:document.getElementById('bDaily').getAttribute('aria-label'),mig:__game.daily.state.mig,ms:__game.daily.milestones()[0]})")
e.check("before playing: daily label 'Not played yet' with UTC countdown", t["d"] == "Not played yet · 13h 14m left", t["d"])
e.check("daily button aria-label uses the long label", t["aria"] == "Daily Mystery: Today's challenge — not played yet", t["aria"])
e.check("migrated legacy streak (6, 2026-12-08) -> at risk today", t["s"] == "Play today to keep your 🔥6", t["s"])
e.check("migration recorded from the old save", t["mig"] == "legacy:postcard-planet", t["mig"])
e.check("milestone 3 reached by migration and granted at boot (v2.1: Ember hat traveller colour)", t["ms"]["reached"] and t["ms"]["claimed"], t["ms"])
leg = e.ev("JSON.parse(localStorage.getItem('cozyplay.postcard-planet')).streak")
e.check("boot no longer counts a visit (S.streak mirror unchanged: 2026-12-08, 6)", leg == {"d": "2026-12-08", "n": 6}, leg)

# ---- a flight (completed travel = the play that counts)
e.press("#bPlay")
e.check("globe after real Start press", e.until("__game.state==='globe'", 60))
pg.wait_for_timeout(2000)
e.press("#dests .chip:has-text('Big Ben')")
pg.wait_for_timeout(1500)
e.press("#cFly")
e.check("landed after a real Fly press", e.until("__game.state==='scene'", 150))
pg.wait_for_timeout(2500)
v = e.daily()
e.check("a completed flight counts: streak 7 with a freeze", v["n"] == 7 and v["freezes"] == 1 and v["playedToday"], v)
pg.wait_for_timeout(6000)
e.check("milestone 7 + freeze toast (queued toasts)", any("7-day streak!" in x and "freeze earned" in x for x in e.toasts()), e.toasts())
mir = e.ev("JSON.parse(localStorage.getItem('cozyplay.postcard-planet')).streak")
e.check("S.streak mirrors the kit (2026-12-09, 7) for the jam-era UI and the 'On a Roll' achievement", mir == {"d": "2026-12-09", "n": 7}, mir)
e.shot("arrived")
e.check("back button visible", e.until("!document.getElementById('bBack').hidden", 30))
e.press("#bBack")
e.check("globe again", e.until("__game.state==='globe'", 60))
pg.wait_for_timeout(1500)

# ---- Daily Mystery
e.press("#bMyst")
e.check("mystery started by real press", e.until("__game.state==='mystery'", 60))
pg.wait_for_timeout(2500)
vw, vh = pg.viewport_size["width"], pg.viewport_size["height"]
for (fx, fy) in [(0.6, 0.55), (0.5, 0.5), (0.45, 0.6), (0.55, 0.45)]:
    e.tap_xy(vw * fx, vh * fy)
    pg.wait_for_timeout(1200)
    if e.ev("!document.getElementById('mGo').disabled"):
        break
e.check("flag dropped by a real click/tap on the globe", e.ev("!document.getElementById('mGo').disabled"))
e.press("#mGo")
e.check("result shown", e.until("__game.state==='result'", 60))
pg.wait_for_timeout(2500)
e.shot("result-mystery")
p = e.panel("#mBody")
v = e.daily()
e.check("kit: daily done with the Mystery score; streak still 7", v["dailyDone"] and v["dailyScore"] is not None and v["n"] == 7, v)
e.check("next-goal panel: stamps to the next passport rank", p and "Next passport rank: Silver" in p["txt"] and p["max"] == "6", p)
e.check("panel chips: Daily done + streak", p and "Daily done ✓" in p["txt"] and "🔥 7-day streak" in p["txt"], p and p["txt"])
e.check("old countdown line replaced by the chips (no duplicate)", "Next mystery in" not in e.text("#mBody"), e.text("#mBody")[:300])
e.check("panel fits horizontally", p and p["inX"], p and p["box"])
e.press("#rShare")
pg.wait_for_timeout(800)
clip = e.clipboard()
e.check("daily share line from the kit", clip.startswith("Postcard Planet · Mystery #1209 · 🔎 1 clue · ") and " km · " in clip and "🔥7" in clip, clip)
e.press("#rOk")
pg.wait_for_timeout(1500)

# ---- reload: title after playing
pg.reload()
e.check("title after reload", e.until("window.__game && __game.state==='title'", 180))
pg.wait_for_timeout(2000)
t = e.ev("({d:document.getElementById('tDaily').textContent,s:document.getElementById('tStreak').textContent})")
e.check("title after the Mystery: 'Done ✓ · next in …'", t["d"].startswith("Done ✓ · next in 13h"), t["d"])
e.check("title streak '🔥 7-day streak · ❄️1'", t["s"] == "🔥 7-day streak · ❄️1", t["s"])
e.shot("title-daily-done")

# ---- UTC midnight with the title open
e.ff(13 * 3600e3 + 15 * 60e3)
pg.wait_for_timeout(2500)
t = e.ev("({d:document.getElementById('tDaily').textContent,s:document.getElementById('tStreak').textContent})")
e.check("after UTC midnight: daily reopens", t["d"].startswith("Not played yet · 23h"), t["d"])
e.check("after UTC midnight: streak at risk", t["s"] == "Play today to keep your 🔥7 · ❄️1", t["s"])
e.shot("title-next-utc-day")
e.press("#bPlay")
e.until("__game.state==='globe'", 60)
pg.wait_for_timeout(2000)
e.press("#dests .chip:has-text('Colosseum')")
pg.wait_for_timeout(1500)
e.press("#cFly")
e.until("__game.state==='scene'", 150)
pg.wait_for_timeout(2000)
v = e.daily()
e.check("next UTC day: a flight extends the streak to 8", v["n"] == 8 and not v["dailyDone"], v)
e.shot("arrived-next-day")
e.finish()
