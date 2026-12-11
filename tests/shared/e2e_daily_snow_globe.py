#!/usr/bin/env python3
"""Snow Globe Village x shared daily kit, end to end.  python3 tests/shared/e2e_daily_snow_globe.py desk|mob [out_dir]

Real input: title Daily Challenge, taps on the globe during the Snowflake Catch, result Share / Village buttons, Play,
the HUD "collect" button, the advent panel (open door, collect). The 30-second catch is ended early with the game's
endCatch() helper (same end-of-round code). Old save: a real pre-v2 (v1) save made by the baseline build, with the
local-date streak {d:'2026-12-8', n:6} (so it is "yesterday" for the kit) and adv.day '2026-12-8'.
Also checks that the advent door and the Daily use the same UTC clock as the streak (one clock, one streak).
"""
import json, pathlib, sys
from e2e_daily_lib import E2E, ROOT

MODE = sys.argv[1] if len(sys.argv) > 1 else "desk"
T0 = "2026-12-09T10:45:30Z"
save = json.loads((ROOT / "dist/qc/v2-snow-globe/saves/old-v1-3doors.json").read_text())
save["streak"] = {"d": "2026-12-8", "n": 6}
save["adv"]["day"] = "2026-12-8"
save["seen"] = 1796813130000  # 2026-12-09 10:45:30 UTC minus ~1 h
LEGACY = json.dumps(save)
e = E2E("snow-globe", MODE, LEGACY, sys.argv[2] if len(sys.argv) > 2 else None, T0)
pg = e.pg
pg.goto(e.base + "/snow-globe/index.html")
e.check("title reached", e.until("window.__game && __game.state==='title' && !document.getElementById('title').classList.contains('off')", 180))
pg.wait_for_timeout(2000)
e.shot("title-before")
t = e.ev("({d:document.getElementById('dailyT').textContent,s:document.getElementById('tChips').innerText,aria:document.getElementById('bDaily').getAttribute('aria-label'),mig:__game.daily.state.mig,ms:__game.daily.milestones()})")
e.check("before playing: daily label 'Not played yet' with UTC countdown", t["d"] == "Not played yet · 13h 14m left", t["d"])
e.check("daily button aria-label uses the long label", t["aria"] == "Daily Challenge: Today's challenge — not played yet", t["aria"])
e.check("migrated local-date streak (6, 2026-12-8) -> at risk today", "Play today to keep your 🔥6" in t["s"], t["s"])
e.check("migration recorded from the old save", t["mig"] == "legacy:snow-globe", t["mig"])
e.check("milestone 3 reached by migration and granted at boot (v2.1: Silver globe trim)", t["ms"][0]["reached"] and t["ms"][0]["claimed"], t["ms"])
sv = e.ev("__game.save")
e.check("game's own v1->v2 migration still ran; S.streak no longer advanced on boot", sv.get("v") == 2 and sv["streak"]["n"] == 6, sv["streak"])

# ---- Daily Challenge from the title (Snowflake Catch)
e.press("#bDaily")
e.check("daily catch started by real press", e.until("__game.state==='catch'", 60))
vw, vh = pg.viewport_size["width"], pg.viewport_size["height"]
for k in range(8):
    e.tap_xy(vw * (0.35 + 0.04 * k), vh * 0.45)
    pg.wait_for_timeout(500)
e.note("real taps on the globe during the catch; ending the round with endCatch() (helper)")
e.ev("__game.endCatch()")
e.check("catch result shown", e.until("__game.state==='catchover' && !document.getElementById('modal').classList.contains('off')", 30))
pg.wait_for_timeout(1800)
e.shot("result-daily")
p = e.panel("#mc")
v = e.daily()
e.check("kit: daily done, streak 6 -> 7 with a freeze (the daily counts as a play)", v["dailyDone"] and v["n"] == 7 and v["freezes"] == 1, v)
e.check("next-goal panel: XP to the next village level", p and "Next village level: Level 2" in p["txt"] and p["max"] == "50", p)
e.check("panel chips: daily done + 7-day streak", p and "Daily done ✓" in p["txt"] and "🔥 7-day streak" in p["txt"], p and p["txt"])
e.check("result badge shows the kit streak", "7-day streak" in e.text("#mc"), e.text("#mc")[:200])
e.check("panel fits horizontally", p and p["inX"], p and p["box"])
pg.wait_for_timeout(600)
ms = e.text("#mc .msl") or ""
e.check("milestone 7 + freeze line on the result", "7-day streak!" in ms and "freeze earned" in ms, ms)
e.press("#mc #sh")
pg.wait_for_timeout(800)
clip = e.clipboard()
e.check("daily share line from the kit", clip.startswith("Snow Globe Village · Daily Catch #1209 · ❄️ ") and "flakes · 🔥7" in clip, clip)
e.press("#mc #back")
e.check("back in the village", e.until("__game.state==='playing'", 30))
pg.wait_for_timeout(1000)
# collecting cheer on the same day does not count twice
if e.visible("#bCollect"):
    e.press("#bCollect")
    pg.wait_for_timeout(800)
v = e.daily()
e.check("same UTC day: collecting cheer does not count again", v["n"] == 7, v["n"])
# advent door: same UTC day number as the kit
e.press("#bAdv")
pg.wait_for_timeout(1200)
e.shot("advent")
adv = e.ev("({day:__game.save.adv.day,kit:__game.daily.view().day})")
if e.visible("#mc #op"):
    e.press("#mc #op"); pg.wait_for_timeout(1500)
    e.press("#mc #ok"); pg.wait_for_timeout(1200)
    adv = e.ev("({day:__game.save.adv.day,kit:__game.daily.view().day,n:__game.save.adv.n})")
e.check("advent door day == kit day (one UTC clock)", adv["day"] == adv["kit"], adv)

# ---- reload: title after playing
pg.reload()
e.check("title after reload", e.until("window.__game && __game.state==='title' && !document.getElementById('title').classList.contains('off')", 180))
pg.wait_for_timeout(1500)
t = e.ev("({d:document.getElementById('dailyT').textContent,s:document.getElementById('tChips').innerText})")
e.check("title after the daily: 'Done ✓ · next in …'", t["d"].startswith("Done ✓ · next in 13h"), t["d"])
e.check("title streak: '🔥 7-day streak · ❄️1'", "🔥 7-day streak · ❄️1" in t["s"], t["s"])
e.shot("title-daily-done")

# ---- UTC midnight while the title is open
e.ff(13 * 3600e3 + 15 * 60e3)
pg.wait_for_timeout(2500)
t = e.ev("({d:document.getElementById('dailyT').textContent,s:document.getElementById('tChips').innerText})")
e.check("after UTC midnight: daily reopens", t["d"].startswith("Not played yet · 23h"), t["d"])
e.check("after UTC midnight: streak at risk", "Play today to keep your 🔥7 · ❄️1" in t["s"], t["s"])
e.shot("title-next-utc-day")
# come back later that day: reload so the game applies its offline production (cheer bubbles fill up)
e.ff(2 * 3600e3)
pg.reload()
e.check("title after reload on the new day", e.until("window.__game && __game.state==='title' && !document.getElementById('title').classList.contains('off')", 180))
pg.wait_for_timeout(1500)
e.press("#bPlay")
e.until("__game.state==='playing'", 60)
pg.wait_for_timeout(1500)
# the button appears once >= 3 buildings have cheer ready; production runs per frame, so this can take minutes here
e.press("#bCollect", timeout=360000)
pg.wait_for_timeout(1000)
v = e.daily()
e.check("next UTC day: collecting cheer (real press) extends the streak to 8", v["n"] == 8 and not v["dailyDone"], v)
e.shot("village-next-day")
e.finish()
