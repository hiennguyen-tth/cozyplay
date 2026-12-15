#!/usr/bin/env python3
"""Camo Critter GD package (dist/gd/camo-critter) with the logging mock gdsdk. Real input (mouse/touch/keys) except
where a named helper is printed: __game.debugWin()/debugLose() end a seek; __game.time / __game.state are read-only.
python3 tests/gd/gd_e2e_camo.py          evidence: dist/qc/gd/e2e-camo/

Rewarded = the pause menu's "▶ Watch ad: +10 s hide time" (#adTime): granted means __game.time grows by ~10 s.
  complete -> granted after SDK_REWARDED_WATCH_COMPLETE, game paused+muted (Sfx suspended) during the ad
  skip     -> nothing granted, no notice, button usable again
  error    -> nothing granted, "No ad available right now. Try again later.", button disabled 30 s, a forced tap in
              those 30 s grants nothing and requests no ad; after 30 s a real ad is requested again
  blocked  -> SDK script blocked: label "🎁 Bonus", granted without any ad
Navigation: Levels on the win screen and Quit in the pause menu request no ad (showAd never called).
Natural break: Next on the win screen -> one midgame showAd (complete)."""
import json
from gdlib import GD, ROOT

OUT = ROOT / "dist" / "qc" / "gd" / "e2e-camo"
c = GD("camo-critter", OUT)
OLD = "localStorage.setItem('cozyplay.camo-critter',JSON.stringify({stars:[3,2,3],skin:0,sound:true,music:false,blur:true,tut:true,dbest:{},ff:false,gift:[]}))"
INIT = "if(!sessionStorage.getItem('s')){sessionStorage.setItem('s',1);localStorage.clear();" + OLD + "}"
NOTE = "(()=>{const e=document.getElementById('gdNoAd');return e&&e.isConnected&&getComputedStyle(e).opacity!=='0'?e.textContent:''})()"


def shows(since):
    return [x[0] for x in c.sdk()[since:] if x[0].startswith("showAd")]


def to_pause_menu(mode, w=1280, h=720, mob=False, sdk="mock"):
    pg = c.new_ctx(w, h, mob, sdk=sdk, init=INIT)
    pg.goto(c.base + "index.html?gdmode=" + mode)
    c.check(f"[{mode}] returning player sees the title", c.until("window.__game && __game.state==='title' && !document.getElementById('title').classList.contains('hidden')", 120))
    pg.wait_for_timeout(1000)
    c.press("#playBtn"); c.until("__game.state==='playing' && __game.level===3", 60); pg.wait_for_timeout(800)
    if mob:
        c.press("#pauseBtn")
    else:
        pg.keyboard.press("p")
    c.until("__game.state==='paused'", 10); pg.wait_for_timeout(500)
    return pg


# ---- complete
pg = to_pause_menu("complete")
lab = c.ev("document.getElementById('adTime').textContent")
c.check("[complete] label '▶ Watch ad'", lab.startswith("▶ Watch ad"), lab)
t0 = c.ev("__game.time"); s0 = len(c.sdk()); c.ev("window.__gdHold=1500")
c.shot("complete-pause-menu")
c.press("#adTime")
c.pg.wait_for_timeout(700)
mid = {"time": c.ev("__game.time"), "audio": c.ev("window.__taps.map(t=>t.context.state)"), "log": c.alog()}
c.until("(window.__gdLog||[]).some(x=>x.startsWith('reward:'))", 20); pg.wait_for_timeout(800)
t1 = c.ev("__game.time"); new = [x[0] for x in c.sdk()[s0:]]
c.check("[complete] +10 s granted only after SDK_REWARDED_WATCH_COMPLETE (adapter paused the game during the ad)", t1 > t0 + 8 and "pause" in mid["log"] and "event:SDK_REWARDED_WATCH_COMPLETE" in new and new.index("event:SDK_REWARDED_WATCH_COMPLETE") < new.index("event:SDK_GAME_START"), {"t": [t0, mid["time"], t1], "sdk": new, "log": c.alog()})
c.shot("complete-after")
c.ctx.close()

# ---- SDK_GAME_PAUSE during a level (not in the pause menu): hide timer frozen + AudioContext suspended, then resumed
pg = c.new_ctx(1280, 720, False, init=INIT)
pg.goto(c.base + "index.html?gdmode=complete")
c.until("window.__game && __game.state==='title'", 120); pg.wait_for_timeout(1000)
c.press("#playBtn"); c.until("__game.state==='playing' && __game.level===3", 60); pg.wait_for_timeout(1500)
pg.mouse.click(640, 360); pg.wait_for_timeout(500)  # a real tap so the game's audio is unlocked


# (software GL here runs the game slower than real time: ~0.6 s of hide time per 1.5 s; frozen means exactly 0)
def tdelta(ms=1500):
    a = c.ev("__game.time"); pg.wait_for_timeout(ms); return round(a - c.ev("__game.time"), 2)


d0, a0 = tdelta(), c.ev("window.__taps.map(t=>t.context.state)")
c.ev("window.__gdFire('SDK_GAME_PAUSE')"); pg.wait_for_timeout(300)
d1, a1 = tdelta(), c.ev("window.__taps.map(t=>t.context.state)")
c.ev("window.__gdFire('SDK_GAME_START')"); pg.wait_for_timeout(300)
d2, a2 = tdelta(), c.ev("window.__taps.map(t=>t.context.state)")
c.check("SDK_GAME_PAUSE mid-level: hide timer stops and audio is suspended; SDK_GAME_START: timer runs and audio is back",
        d0 > 0.2 and d1 == 0 and d2 > 0.2 and a0 == ["running"] and a1 == ["suspended"] and a2 == ["running"], {"timer_delta_1.5s": [d0, d1, d2], "audio": [a0, a1, a2], "state": c.ev("__game.state")})
c.ctx.close()

# ---- skip
pg = to_pause_menu("skip")
t0 = c.ev("__game.time"); s0 = len(c.sdk())
c.press("#adTime"); c.until("(window.__gdLog||[]).some(x=>x.startsWith('reward:'))", 20); pg.wait_for_timeout(800)
t1 = c.ev("__game.time"); new = [x[0] for x in c.sdk()[s0:]]; note = c.ev(NOTE)
c.check("[skip] ad closed before completion: nothing granted, no notice, button usable again", abs(t1 - t0) < 1 and "reward:skipped" in c.alog() and not note and not c.ev("document.getElementById('adTime').disabled"), {"t": [t0, t1], "sdk": new, "note": note, "log": c.alog()})
c.ctx.close()

# ---- error
pg = to_pause_menu("error")
t0 = c.ev("__game.time"); s0 = len(c.sdk())
c.press("#adTime"); c.until("(window.__gdLog||[]).some(x=>x.startsWith('reward:'))", 20); pg.wait_for_timeout(800)
t1 = c.ev("__game.time"); new = [x[0] for x in c.sdk()[s0:]]; note = c.ev(NOTE); lab1 = c.ev("document.getElementById('adTime').textContent")
c.shot("error-no-ad")
c.check("[error] ad error: NO reward, 'No ad available right now. Try again later.', label stays 'Watch ad', button disabled", abs(t1 - t0) < 1 and any(x.startswith("showAd:rewarded") for x in new) and note == "No ad available right now. Try again later." and lab1.startswith("▶ Watch ad") and c.ev("document.getElementById('adTime').disabled"), {"t": [t0, t1], "sdk": new, "note": note, "lab": lab1})
c.ev("document.getElementById('adTime').disabled=false")  # force a tap through the held button: must still grant nothing
s1 = len(c.sdk()); c.ev("window.__gdMode='complete'"); c.press("#adTime"); pg.wait_for_timeout(1500)
t2 = c.ev("__game.time")
c.check("[error] tap within 30 s (mock now WOULD complete): no reward, no ad request", abs(t2 - t1) < 1 and not shows(s1) and "reward:no-ad-wait" in c.alog(), {"t": [t1, t2], "shows": shows(s1), "log": c.alog()[-3:]})
pg.wait_for_timeout(30500)
c.check("[error] after 30 s the button is enabled again", not c.ev("document.getElementById('adTime').disabled"))
s2 = len(c.sdk()); c.press("#adTime"); c.until("(window.__gdLog||[]).filter(x=>x.startsWith('reward:')).length>=3", 20); pg.wait_for_timeout(800)
t3 = c.ev("__game.time")
c.check("[error] next tap requests a real ad again; completed -> granted", shows(s2) and t3 > t2 + 8, {"t": [t2, t3], "shows": shows(s2)})
c.ctx.close()

# ---- SDK blocked
pg = to_pause_menu("complete", sdk="blocked")
lab = c.ev("document.getElementById('adTime').textContent"); t0 = c.ev("__game.time")
c.press("#adTime"); pg.wait_for_timeout(1500); t1 = c.ev("__game.time")
c.check("[blocked] no SDK from the start: label '🎁 Bonus', bonus granted directly", lab.startswith("🎁 Bonus") and t1 > t0 + 8 and c.sdk() is None, {"lab": lab, "t": [t0, t1]})
c.errors = [e for e in c.errors if "Failed to load resource" not in e]  # the blocked SDK script itself
c.ctx.close()

# ---- navigation (no ad) and natural break (midgame), phone + touch
pg = c.new_ctx(390, 844, True, init=INIT)
pg.goto(c.base + "index.html?gdmode=complete")
c.until("window.__game && __game.state==='title'", 120); pg.wait_for_timeout(1000)
c.press("#playBtn"); c.until("__game.state==='playing'", 60); pg.wait_for_timeout(800)
c.check("[phone] first Play -> the one pre-roll showAd()", c.until("(window.__gdLog||[]).includes('preroll-ok')", 15) and shows(0) == ["showAd:interstitial:complete"], shows(0))
s0 = len(c.sdk())
c.press("#pauseBtn"); c.until("__game.state==='paused'", 10); pg.wait_for_timeout(400)
c.press("#quitBtn"); c.until("__game.state==='title'", 20); pg.wait_for_timeout(1200)
c.check("[phone] Pause -> Quit (navigation): no showAd", not shows(s0), shows(s0))
c.press("#playBtn"); c.until("__game.state==='playing'", 60); pg.wait_for_timeout(800)
print("HELPER: debugWin() to reach the win screen")
c.ev("__game.debugWin()")
c.until("!document.getElementById('winM').classList.contains('hidden')", 60); pg.wait_for_timeout(1800)
c.shot("phone-win")
bad = c.ev("window.__visibleBad()")
c.check("[phone] win screen: no nickname box, no share button, no links/URL text", not bad, bad)
s0 = len(c.sdk())
c.press("#winLv"); pg.wait_for_timeout(1500)
c.check("[phone] Levels (navigation): no showAd", not shows(s0), shows(s0))
c.check("[phone] second Play in this page load: no second pre-roll", shows(0).count("showAd:interstitial:complete") == 1, shows(0))
c.press("#levelsP .lvl[data-i='1']"); c.until("__game.state==='playing'", 60); pg.wait_for_timeout(800)
c.ev("__game.debugWin()"); c.until("!document.getElementById('winM').classList.contains('hidden')", 60); pg.wait_for_timeout(1500)
# the pre-roll counts as the latest ad for the adapter's 60 s midgame spacing: wait until 61 s after it
print("waiting until 61 s after the pre-roll (midgame spacing)")
c.until("performance.now() - __gdsdk.find(x=>x[0].startsWith('showAd:interstitial'))[1] > 61000", 90)
s0 = len(c.sdk()); c.ev("window.__gdHold=2000")
a0 = c.ev("window.__taps.map(t=>t.context.state)")
c.press("#winNext"); c.until("(window.__gdsdk||[]).some(x=>x[0]==='event:SDK_GAME_PAUSE')", 10); pg.wait_for_timeout(500)
a1 = c.ev("window.__taps.map(t=>t.context.state)")
c.until("__game.state==='playing'", 60); pg.wait_for_timeout(1500)
a2 = c.ev("window.__taps.map(t=>t.context.state)")
c.check("[phone] Next (natural break): exactly one midgame showAd, game continues", shows(s0) == ["showAd:interstitial:complete"], shows(s0))
c.check("[phone] during that ad the game's AudioContext is suspended (muted); running again after SDK_GAME_START", a0 == ["running"] and a1 == ["suspended"] and a2 == ["running"], {"before": a0, "during": a1, "after": a2})
c.finish("e2e-camo")
