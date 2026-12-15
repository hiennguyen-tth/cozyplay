#!/usr/bin/env python3
"""One Yank Dinner GD package with the logging mock gdsdk, 1280x720 mouse. Real input everywhere except the named
helper __game.debugLose() (reaches the game-over card quickly); __game.state / __game.info() are read-only.
python3 tests/gd/gd_e2e_oyd.py          evidence: dist/qc/gd/e2e-oyd/
  error    "▶ Watch ad: +2 spare dishes" -> ad error: no continue, notice, button held disabled
  board    🏆 opens the LOCAL "Your best scores" panel (no nickname input, no online rank), nothing requested online
  Menu     navigation: no showAd
  complete "▶ Watch ad: +2 spare dishes" -> continue granted only after SDK_REWARDED_WATCH_COMPLETE
  skip     closed before completion -> no continue"""
from gdlib import GD, ROOT

OUT = ROOT / "dist" / "qc" / "gd" / "e2e-oyd"
c = GD("one-yank-dinner", OUT)
NOTE = "(()=>{const e=document.getElementById('gdNoAd');return e&&e.isConnected&&getComputedStyle(e).opacity!=='0'?e.textContent:''})()"


def shows(since):
    return [x[0] for x in c.sdk()[since:] if x[0].startswith("showAd")]


def to_over(mode):
    pg = c.new_ctx(1280, 720, False)
    pg.goto(c.base + "index.html?gdmode=" + mode)
    c.check(f"[{mode}] title", c.until("window.__game && __game.state==='title'", 120))
    pg.wait_for_timeout(800)
    c.press("#bPlay")
    c.check(f"[{mode}] playing", c.until("__game.state==='playing'", 90))
    pg.wait_for_timeout(1500)
    print("HELPER: __game.debugLose()")
    c.ev("__game.debugLose()")
    c.check(f"[{mode}] game-over card with '▶ Watch ad' continue", c.until("__game.state==='over' && !!document.querySelector('#oAd')", 60) and c.ev("document.querySelector('#oAd').textContent").startswith("▶ Watch ad"))
    pg.wait_for_timeout(1000)
    return pg


pg = to_over("error")
c.shot("over")
bad = c.ev("window.__visibleBad()")
c.check("game-over card: no nickname input, no share button, no links/URL text", not bad, bad)
s0 = len(c.sdk())
c.press("#oAd"); c.until("(window.__gdLog||[]).some(x=>x.startsWith('reward:'))", 20); pg.wait_for_timeout(600)
note = c.ev(NOTE)
c.check("[error] no continue (still game over), notice shown, button held disabled", c.ev("__game.state") == "over" and note == "No ad available right now. Try again later." and c.ev("document.querySelector('#oAd').disabled") and shows(s0) == ["showAd:rewarded:error"], {"state": c.ev("__game.state"), "note": note, "shows": shows(s0)})
c.shot("error-no-ad")
c.press("#oLB"); pg.wait_for_timeout(800)
panel = c.ev("""(()=>{const p=document.getElementById('cozy-lb');return p?{title:p.querySelector('h2').textContent,rows:[...p.querySelectorAll('li')].map(l=>l.textContent),inputs:p.querySelectorAll('input').length,text:p.innerText}:null})()""")
c.shot("local-best-panel")
c.check("🏆 opens the local 'Your best scores' panel: no nickname input, says 'saved on this device only'", bool(panel) and panel["title"].startswith("🏆 Your best scores") and panel["inputs"] == 0 and "on this device only" in panel["text"], panel)
c.press("#cozy-lb .x"); pg.wait_for_timeout(400)
s0 = len(c.sdk())
c.press("#oMenu"); c.until("__game.state==='title'", 30); pg.wait_for_timeout(1000)
c.check("Menu (navigation): no showAd", not shows(s0), shows(s0))
c.ctx.close()

pg = to_over("complete")
sp0 = c.ev("__game.info().spare"); s0 = len(c.sdk())
c.press("#oAd"); c.until("(window.__gdLog||[]).some(x=>x.startsWith('reward:'))", 20); pg.wait_for_timeout(800)
new = [x[0] for x in c.sdk()[s0:]]
# run.revive() sets the spares to 2 (debugLose() ended the run without using up the spares, hence sp0 may be 5)
c.check("[complete] continue granted after SDK_REWARDED_WATCH_COMPLETE (playing again with 2 spare dishes)", c.ev("__game.state") == "playing" and c.ev("__game.info().spare") == 2 and "event:SDK_REWARDED_WATCH_COMPLETE" in new, {"spare": [sp0, c.ev("__game.info().spare")], "sdk": new})
c.shot("complete-continued")
c.ctx.close()

pg = to_over("skip")
s0 = len(c.sdk())
c.press("#oAd"); c.until("(window.__gdLog||[]).some(x=>x.startsWith('reward:'))", 20); pg.wait_for_timeout(800)
note = c.ev(NOTE)
c.check("[skip] closed before completion: no continue, no notice, button usable again", c.ev("__game.state") == "over" and not note and not c.ev("document.querySelector('#oAd').disabled"), {"state": c.ev("__game.state"), "note": note, "log": c.alog()})
c.ctx.close()
c.finish("e2e-oyd")
