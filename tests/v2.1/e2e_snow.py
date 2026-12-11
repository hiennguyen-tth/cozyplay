#!/usr/bin/env python3
"""Snow Globe Village v2.1: streak-milestone globe trims (#2) and the Catch result layout (#3).
python3 tests/v2.1/e2e_snow.py desk|mob

Real input: title Daily Challenge, taps during the catch, result buttons, Goals, trim buttons. Helper (named): the 30 s
catch is ended with __game.endCatch() (same end-of-round code) as in tests/shared/e2e_daily_snow_globe.py.
Old save: the real pre-v2 (v1) save made by the baseline build (dist/qc/v2-snow-globe/saves/old-v1-3doors.json) with its
local-date streak set to {d:'2026-12-8', n:2}: the kit migrates it to a live 2-day streak, so today's catch reaches day 3.
"""
import json, sys
from lib21 import make, in_view, press_in, ROOT

MODE = sys.argv[1] if len(sys.argv) > 1 else "desk"
T0 = "2026-12-09T10:45:30Z"
save = json.loads((ROOT / "dist/qc/v2-snow-globe/saves/old-v1-3doors.json").read_text())
save["streak"] = {"d": "2026-12-8", "n": 2}
save["adv"]["day"] = "2026-12-8"
save["seen"] = 1796813130000
e = make("snow-globe", MODE, json.dumps(save), T0)
pg = e.pg
pg.goto(e.base + "/snow-globe/index.html")
e.check("title reached", e.until("window.__game && __game.state==='title' && !document.getElementById('title').classList.contains('off')", 180))
pg.wait_for_timeout(2000)
t0 = e.ev("__game.trimInfo()")
e.check("old save: no trims, brass colour", t0 == {"trims": [], "trim": 0, "color": "#e2b457"}, t0)
e.press("#bDaily")
e.check("daily catch started", e.until("__game.state==='catch'", 60))
vw, vh = pg.viewport_size["width"], pg.viewport_size["height"]
for k in range(8):
    e.tap_xy(vw * (0.35 + 0.04 * k), vh * 0.45)
    pg.wait_for_timeout(500)
e.note("HELPER: __game.endCatch()")
e.ev("__game.endCatch()")
e.check("catch result shown", e.until("__game.state==='catchover' && !document.getElementById('modal').classList.contains('off')", 30))
pg.wait_for_timeout(2000)
e.shot("result-daily")
ms = e.text("#mc .msl") or ""
e.check("result line: 3-day streak + Silver globe trim unlocked", "3-day streak!" in ms and "Silver globe trim unlocked" in ms, ms)
fit = in_view(e, ["#mc #again", "#mc #back", "#mc #lb", "#mc #sh"])
e.check("all four result buttons in view without scrolling", all(f["ok"] for f in fit), fit)
sc = e.ev("(()=>{const m=document.getElementById('mc');return {sh:m.scrollHeight,ch:m.clientHeight,top:m.scrollTop}})()")
e.note(f"result card scroll {sc}")
e.check("nickname prompt still offered (below the buttons)", e.visible("#mc #nn") or e.ev("!!document.querySelector('#mc #nn')"))
e.press("#mc #back")
e.check("village", e.until("__game.state==='playing'", 30))
pg.wait_for_timeout(1200)
e.press("#bGoals")
e.until("!!document.querySelector('#mc .trims')", 20)
pg.wait_for_timeout(600)
e.shot("goals-trims")
tr = e.ev("({ok:[...document.querySelectorAll('.trim:not(.lock)')].map(b=>b.dataset.tr),lock:document.querySelectorAll('.trim.lock').length})")
e.check("Goals: Brass + Silver usable, 3 locked", tr == {"ok": ["0", "3"], "lock": 3}, tr)
press_in(e, ".trim[data-tr='3']")
pg.wait_for_timeout(800)
t1 = e.ev("__game.trimInfo()")
e.check("Silver trim applied to the globe's brass rings", t1["trim"] == 3 and t1["color"] == "#c9d3dc", t1)
press_in(e, ".trim.lock")
pg.wait_for_timeout(500)
e.check("locked trim explains itself", any("day streak to unlock" in x for x in e.toasts()), e.toasts()[-2:])
e.shot("goals-silver")
press_in(e, "#mc .x, #mc [aria-label=Close]") if e.ev("!!document.querySelector('#mc .x, #mc [aria-label=Close]')") else None
pg.wait_for_timeout(800)
e.shot("village-silver")
pg.reload()
e.until("window.__game && __game.state==='title'", 180)
pg.wait_for_timeout(1500)
t2 = e.ev("__game.trimInfo()")
e.check("after reload: Silver trim kept", t2 == {"trims": [3], "trim": 3, "color": "#c9d3dc"}, t2)
e.shot("title-silver")
e.finish()
