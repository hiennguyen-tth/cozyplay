#!/usr/bin/env python3
"""All 11 CrazyGames packages with the logging mock SDK (czmode=error, i.e. Basic Launch: ad requests fail), 907x510.
Boot: init -> loadingStart -> loadingStop; loadingStart right after SDK init (<= 150 ms, not waiting for the game's
modules) and >= 50 ms before loadingStop (the old adapter sent both in the same millisecond after loading).
Known/expected: postcard-planet's blocked places API request (external hosts are blocked in this harness). Then a real click on the
game's main play button; afterwards the SDK must have seen a gameplayStart, and gameplay events never doubled / no
stop before the first start. Also: number of '▶ Watch ad' vs '🎁 Bonus' labels on screen (informational)."""
import json, sys
from cglib import CG

PLAY = {"camo-critter": None, "wash-3d": "#bPlay", "postcard-planet": "#bPlay", "snow-globe": "#bPlay", "cat-cafe": "#bPlay",
        "lanternfall": "#bAdv", "shout-hop": "[data-a=tap]", "one-yank-dinner": "#bPlay", "inkfog-isles": "#bVoy",
        "snail-knight": "#bRide", "wrap-the-moon": "#bPlay"}
c = CG("camo-critter", 907, 510, out=None)
rows, ok = [], True
for slug, btn in PLAY.items():
    c.srv.shutdown()
    import functools, socketserver, threading
    from cglib import Quiet, ROOT
    c.srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT / "dist" / "crazygames" / slug)))
    c.srv.daemon_threads = True
    threading.Thread(target=c.srv.serve_forever, daemon=True).start()
    c.base = f"http://127.0.0.1:{c.srv.server_address[1]}/"
    c.ctx.close(); n_err = len(c.errors)
    pg = c.new_ctx(907, 510)
    pg.goto(c.base + "index.html?czmode=error")
    c.until("window.__game && (__game.state!=='loading')", 120)
    pg.wait_for_timeout(2500)
    if btn and c.ev("(s)=>{const e=document.querySelector(s);return !!e&&!!e.offsetParent}", btn):
        c.press(btn)
    pg.wait_for_timeout(4000)
    calls = c.sdk()
    names = [x[0] for x in calls]
    three = c.ev("""(()=>{const e=performance.getEntriesByType('resource').find(r=>/three\\.module/.test(r.name));return e?Math.round(e.responseEnd):null})()""")
    ls = next((t for n, t in calls if n == "loadingStart"), None)
    lst = next((t for n, t in calls if n == "loadingStop"), None)
    r = {"slug": slug, "boot": names[:3] == ["init", "loadingStart", "loadingStop"], "bracket": bool(ls is not None and lst is not None and ls < lst and lst - ls >= 50 and ls - calls[0][1] <= 150),
         "start": "gameplayStart" in names, "order": c.order_ok(calls) == [], "labels": c.ev("({watch:(document.body.innerText.match(/Watch ad/g)||[]).length,bonus:(document.body.innerText.match(/Bonus:/g)||[]).length})"),
         "state": c.ev("__game.state"), "console": [x for x in c.errors[n_err:] if not (slug == "postcard-planet" and "ERR_FAILED" in x)], "known": [x for x in c.errors[n_err:] if slug == "postcard-planet" and "ERR_FAILED" in x], "calls": calls}
    good = r["boot"] and r["bracket"] and r["start"] and r["order"] and not r["console"]
    c.check(f"{slug}: boot order, loading bracket, gameplayStart after play, no doubled events", good, {k: r[k] for k in ("boot", "bracket", "start", "order", "state", "console")})
    c.shot(slug)
    rows.append(r)
json.dump(rows, open(c.out.parent / "cg_smoke.json", "w"), indent=1, ensure_ascii=False)
c.errors = [e for e in c.errors if "ERR_FAILED" not in e]  # postcard places API, listed per row as "known"
c.finish({"tag": "smoke"})
