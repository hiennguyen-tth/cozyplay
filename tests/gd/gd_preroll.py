#!/usr/bin/env python3
"""GD pre-roll, all 11 GD packages, real input, logging mock gdsdk.   python3 tests/gd/gd_preroll.py [slug,..]
Evidence: dist/qc/gd/preroll/
Per game:
  [complete] 1280x720 mouse: the first real start action (the game's Play button; camo-critter, which drops a new
             player straight into level 1: the first real tap on the scene) -> exactly ONE showAd() (interstitial),
             the game paused+resumed around it, then playable (state left the title, frames rendering, not left
             paused, real input still reaches the game). Then the player goes back to the title / starts another mode
             with real input (BACK below) and starts again -> still exactly one showAd in this page load.
  [error]    same first start with the ad failing -> one showAd, nothing paused, no "no ad" notice, no reward logged,
             game playable.
  [touch]    390x844 touch, complete: the first tap on Play -> exactly one showAd.
Nothing else may call showAd (no midgame is triggered by these steps)."""
import sys
from gdlib import GD, GAMES, PLAY, FIRST, ROOT

ONLY = sys.argv[1].split(",") if len(sys.argv) > 1 else GAMES
OUT = ROOT / "dist" / "qc" / "gd" / "preroll"
g = GD(ONLY[0], OUT)
# real-input route back to a start screen after the first start, then the second start action.
# (selectors pressed in order; "Escape" = key press). cat-cafe has no way back to its title in a page load, so its
# second start is Daily Rush Hour (#bRush); postcard-planet's is the Daily Mystery (#bMyst); snow-globe's is Snowflake
# Catch (#bCatch -> its Play #go, which is also one of its start buttons).
BACK = {"camo-critter": ["Escape", "#quitBtn", "#playBtn"], "wash-3d": ["Escape", "#sMenu", "#bPlay"],
        "postcard-planet": ["#bMyst"], "snow-globe": ["#bCatch", "#go"], "cat-cafe": ["#bRush"],
        "lanternfall": ["Escape", "#mQuit", "#mHome", "#bAdv"], "shout-hop": ["Escape", "#bQuit", "[data-a=tap]"],
        "snail-knight": ["Escape", "#pHome", "#bRide"], "inkfog-isles": ["Escape", "#mQuit", "#mHome", "#bVoy"],
        "one-yank-dinner": ["Escape", "#sMenu", "#bPlay"], "wrap-the-moon": ["Escape", "#sTitle", "#bPlay"]}
# cat-cafe shows Rush Hour only after its tutorial: the [complete] run starts as a returning player (save {tut:3})
SAVE = {"cat-cafe": "localStorage.setItem('cozyplay.cat-cafe',JSON.stringify({tut:3}))"}
NOTE = "(()=>{const e=document.getElementById('gdNoAd');return e&&e.isConnected&&getComputedStyle(e).opacity!=='0'?e.textContent:''})()"


def shows():
    return [x[0] for x in (g.sdk() or []) if x[0].startswith("showAd")]


def first_start(slug):
    g.until("window.__game && __game.state!=='loading'", 120)
    g.until("(window.__gdLog||[]).some(x=>x.startsWith('init:'))", 15)
    g.pg.wait_for_timeout(1500)
    st0 = g.ev("__game.state")
    if PLAY[slug]:
        g.press(PLAY[slug])
    else:  # camo-critter: new player is already in level 1 -> first real tap on the scene
        w, h = g.pg.viewport_size["width"], g.pg.viewport_size["height"]
        (g.pg.touchscreen.tap if g.mob else g.pg.mouse.click)(w * 0.5, h * 0.45)
    g.pg.wait_for_timeout(1200)
    if slug in FIRST and g.visible(FIRST[slug]):
        g.press(FIRST[slug])
    g.until("(window.__gdLog||[]).some(x=>/^preroll-(ok|error)|preroll:no-sdk/.test(x))", 15)
    g.pg.wait_for_timeout(1500)
    return st0


def playable():
    d0 = g.ev("window.__draws"); g.pg.wait_for_timeout(800); d1 = g.ev("window.__draws")
    a = g.alog()
    return {"state": g.ev("__game.state"), "draws_800ms": d1 - d0, "pauses": a.count("pause"), "resumes": a.count("resume"), "log": a}


for slug in ONLY:
    g.serve(slug)
    e0, v0 = len(g.errors), len(g.violations)
    # ---- complete
    pg = g.new_ctx(1280, 720, False, init=SAVE.get(slug))
    pg.goto(g.base + "index.html?gdmode=complete")
    st0 = first_start(slug)
    s1, p = shows(), playable()
    ok_play = p["state"] not in ("title", "loading") and p["draws_800ms"] > 0 and p["pauses"] == p["resumes"] == 1
    g.check("[complete] first real start -> exactly one showAd() (interstitial pre-roll), paused+resumed around it", s1 == ["showAd:interstitial:complete"] and "preroll-ok" in p["log"], {"shows": s1, "log": p["log"]})
    g.check("[complete] playable after the completed pre-roll (left the title, rendering, not left paused)", ok_play, {"before": st0, **p})
    g.shot("complete-after-preroll")
    # second start in the same page load, all real input
    done = []
    for step in BACK[slug]:
        if step == "Escape":
            pg.keyboard.press("Escape")
        else:
            if not g.until(f"(()=>{{const e=document.querySelector({step!r});return !!e&&!!e.getClientRects().length}})()", 20):
                break
            pg.wait_for_timeout(400)
            g.press(step)
        done.append(step)
        pg.wait_for_timeout(1500)
    pg.wait_for_timeout(1500)
    st2, s2 = g.ev("__game.state"), shows()
    g.check("[complete] back to a start screen and a second real start (every step pressed): no second pre-roll (still exactly one showAd)", done == BACK[slug] and s2 == ["showAd:interstitial:complete"] and sum(x.startswith("preroll:") for x in g.alog()) == 1, {"steps": BACK[slug], "done": done, "state": st2, "shows": s2, "log": g.alog()})
    g.shot("complete-second-start")
    g.ctx.close()
    # ---- error
    pg = g.new_ctx(1280, 720, False)
    pg.goto(g.base + "index.html?gdmode=error")
    first_start(slug)
    s1, p = shows(), playable()
    note = g.ev(NOTE)
    g.check("[error] first start -> one showAd() that fails: nothing paused, no notice, no reward, game playable",
            s1 == ["showAd:interstitial:error"] and "preroll-error" in p["log"] and p["pauses"] == 0 and not note and not any(x.startswith("reward:") for x in p["log"])
            and p["state"] not in ("title", "loading") and p["draws_800ms"] > 0, {"shows": s1, "note": note, **p})
    g.ctx.close()
    # ---- touch
    pg = g.new_ctx(390, 844, True)
    pg.goto(g.base + "index.html?gdmode=complete")
    first_start(slug)
    s1, p = shows(), playable()
    g.check("[touch 390x844] first tap on start -> exactly one showAd(), playable", s1 == ["showAd:interstitial:complete"] and p["state"] not in ("title", "loading") and p["pauses"] == p["resumes"] == 1, {"shows": s1, **p})
    g.ctx.close()
    g.check("0 console errors", len(g.errors) == e0, g.errors[e0:])
    g.check("only same-origin + html5.api.gamedistribution.com requests", len(g.violations) == v0, g.violations[v0:])

# ---- other first-start paths (not the main Play button), incl. the five the GD review found missing, and keyboard.
# A fresh page each; the first start through that path must give exactly one showAd() and leave the game playable.
ALT = {"snail-knight": ["#bPil", "#modal button:has-text('Set off')"], "snow-globe": ["#bDaily"],
       "shout-hop": ["[aria-label=Levels]", "#lvGrid button.lv.cur"], "wash-3d": ["#bJobs", "[data-j='0']"],
       "postcard-planet": ["KEY:Tab", "KEY:Enter"], "lanternfall": ["#bPractice"], "inkfog-isles": ["#bDaily"],
       "one-yank-dinner": ["#bDaily"], "cat-cafe": ["#tRush"], "wrap-the-moon": ["TABTO:#bPlay", "KEY:Space"],
       "camo-critter": []}  # camo-critter: a new player starts in level 1 (covered above by the first real tap)
for slug in [x for x in ONLY if ALT.get(x)]:
    g.serve(slug)
    e0 = len(g.errors)
    pg = g.new_ctx(1280, 720, False)
    pg.goto(g.base + "index.html?gdmode=complete")
    g.until("window.__game && __game.state!=='loading'", 120); g.until("(window.__gdLog||[]).some(x=>x.startsWith('init:'))", 15)
    pg.wait_for_timeout(1500)
    done = []
    for step in ALT[slug]:
        if step.startswith("KEY:"):
            pg.keyboard.press(step[4:])
        elif step.startswith("TABTO:"):  # real Tab presses until the start button has the focus
            for _ in range(25):
                pg.keyboard.press("Tab"); pg.wait_for_timeout(100)
                if g.ev("(s)=>!!document.activeElement&&document.activeElement.matches(s)", step[6:]):
                    break
            else:
                break
        else:
            try:
                pg.locator(step).first.wait_for(state="visible", timeout=20000)
            except Exception:  # noqa: BLE001
                break
            g.press(step)
        done.append(step)
        pg.wait_for_timeout(1500)
    g.until("(window.__gdLog||[]).some(x=>/^preroll-(ok|error)/.test(x))", 15); pg.wait_for_timeout(1000)
    s1, p = shows(), playable()
    g.check(f"[alt path {' > '.join(ALT[slug])}] first start -> exactly one showAd(), game playable", done == ALT[slug] and s1 == ["showAd:interstitial:complete"] and p["state"] not in ("title", "loading") and p["pauses"] == p["resumes"] == 1,
            {"done": done, "shows": s1, "focused": g.ev("document.activeElement && document.activeElement.id"), **p})
    g.shot("alt-path")
    g.ctx.close()
    g.check("[alt path] 0 console errors", len(g.errors) == e0, g.errors[e0:])

# ---- a press on Play released outside it is not an activation: no start, no pre-roll
for slug in [x for x in ONLY if x in ("wrap-the-moon", "one-yank-dinner")]:
    g.serve(slug)
    pg = g.new_ctx(1280, 720, False)
    pg.goto(g.base + "index.html?gdmode=complete")
    g.until("window.__game && __game.state==='title'", 120); pg.wait_for_timeout(1500)
    bb = pg.locator(PLAY[slug]).first.bounding_box()
    pg.mouse.move(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2); pg.mouse.down()
    pg.mouse.move(bb["x"] + bb["width"] / 2, max(5, bb["y"] - 250), steps=8); pg.mouse.up()
    pg.wait_for_timeout(2500)
    g.check("press on Play, release outside it: no start, no showAd()", g.ev("__game.state") == "title" and not shows(), {"state": g.ev("__game.state"), "shows": shows(), "log": g.alog()})
    g.ctx.close()

g.finish("preroll-" + ("all" if ONLY == GAMES else "-".join(ONLY)))
