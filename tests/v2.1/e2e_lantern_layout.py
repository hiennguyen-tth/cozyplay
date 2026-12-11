#!/usr/bin/env python3
"""Lanternfall run summary layout (#3), website build (v2 on): every action button in view without scrolling.
python3 tests/v2.1/e2e_lantern_layout.py desk|mob
Real input: title buttons (Adventure, Ranked + confirm), Home. Runs are ended with the game's debugDie() helper (as in
tests/shared/e2e_daily_lanternfall.py). Fresh profile (no nickname: the nickname box is on the summary)."""
import sys
from lib21 import make, in_view

MODE = sys.argv[1] if len(sys.argv) > 1 else "desk"
e = make("lanternfall", MODE, None, sub="lanternfall-layout")
pg = e.pg
pg.goto(e.base + "/lanternfall/index.html")
e.check("title", e.until("window.__game && __game.state==='title'", 150))
pg.wait_for_timeout(1200)
for tag, btn in (("adventure", "#bAdv"), ("ranked", "#bRanked")):
    e.press(btn)
    pg.wait_for_timeout(800)
    if e.ev("!!document.querySelector('#modal #mRk')"):
        e.note('first ranked start: confirm with Start my ranked run (#mRk)')
        e.press('#modal #mRk')
    e.check(f"{tag}: run started", e.until("__game.state==='playing'", 60))
    pg.wait_for_timeout(1000)
    e.note("HELPER: debugDie()")
    e.ev("__game.debugDie()")
    e.check(f"{tag}: summary", e.until("!!document.querySelector('#modal #mHome')", 60))
    pg.wait_for_timeout(2000)
    e.shot(f"{tag}-summary")
    sels = ["#modal #mAgain", "#modal #mHome", "#modal #mLB", "#modal #mShare"] + (["#modal #mRev"] if e.ev("!!document.querySelector('#modal #mRev')") else [])
    f = in_view(e, sels)
    e.check(f"{tag}: all action buttons in view without scrolling ({len(sels)})", all(x["ok"] for x in f), f)
    e.check(f"{tag}: nickname box placed after the buttons", e.ev("(()=>{const n=document.querySelector('#modal .nickw'),h=document.querySelector('#modal #mHome');return !n||!!(h.compareDocumentPosition(n)&Node.DOCUMENT_POSITION_FOLLOWING)})()"))
    e.press("#modal #mHome")
    e.check(f"{tag}: Home -> title", e.until("__game.state==='title'", 60))
    pg.wait_for_timeout(1200)
e.finish()
