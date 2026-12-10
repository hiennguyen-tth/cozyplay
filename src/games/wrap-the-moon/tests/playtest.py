#!/usr/bin/env python3
"""Real-input playtest for Gift-Wrap the Moon (headless Chromium, software WebGL).

  python3 src/games/wrap-the-moon/tests/playtest.py [desk|mob|both]

All gameplay input is real: mouse clicks/drags and keyboard on desktop (1280x720), touch taps/swipes
(CDP touch events) on phone (390x844). window.__game is only READ (info()) to log progress, except:
  * the ending is reached with the documented debug flag (?debug=1 -> __game.debugEarn), because a real
    ending takes 30-55 minutes of play. That page is a separate load and is marked as debug in the save.
Screenshots + log go to dist/qc/wrap-the-moon/<viewport>-*.png and playtest-<viewport>.json.
Exit 1 on any console error/warning or failed check.
"""
import functools, http.server, json, socketserver, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
GAMES = HERE.parents[1]
ROOT = HERE.parents[3]
THREE = ROOT / "node_modules" / "three"
OUT = ROOT / "dist" / "qc" / "wrap-the-moon"; OUT.mkdir(parents=True, exist_ok=True)
ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"]


def serve(d):
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(d))
    h.log_message = lambda *a, **k: None
    s = socketserver.ThreadingTCPServer(("127.0.0.1", 0), h); s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def route(r):
    u = r.request.url
    if u.startswith("http://127.0.0.1"):
        return r.continue_()
    if "/npm/three@" in u:
        f = THREE / u.split("/npm/three@", 1)[1].split("/", 1)[1].split("?")[0]
        return r.fulfill(status=200, body=f.read_bytes(), headers={"content-type": "application/javascript"})
    if "googlesyndication" in u:  # ad script unreachable offline: empty stub (rewards are then granted, per ads.js)
        return r.fulfill(status=200, content_type="application/javascript", body="/* stub */")
    return r.abort()


class T:
    def __init__(self, pw, vp, url):
        self.vp, self.mobile = vp, vp == "mob"
        self.b = pw.chromium.launch(args=ARGS)
        kw = dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True) if self.mobile else dict(viewport={"width": 1280, "height": 720})
        self.ctx = self.b.new_context(**kw)
        self.pg = self.ctx.new_page()
        self.errors, self.log, self.checks = [], [], []
        self.driver_notices = []  # SwiftShader "GPU stall due to ReadPixels" performance notes, counted separately (see README)
        self.pg.on("console", lambda m: (self.driver_notices if "GPU stall due to ReadPixels" in m.text else self.errors).append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
        self.pg.on("pageerror", lambda e: self.errors.append(f"pageerror: {e}"))
        self.pg.route("**/*", route)
        self.cdp = self.ctx.new_cdp_session(self.pg)
        self.url = url
        self.t0 = time.time()

    def note(self, s, **kw):
        e = {"t": round(time.time() - self.t0, 1), "step": s, **kw}; self.log.append(e); print(self.vp, json.dumps(e), flush=True)

    def check(self, name, ok, detail=""):
        self.checks.append({"check": name, "ok": bool(ok), "detail": str(detail)}); print(self.vp, "CHECK", "PASS" if ok else "FAIL", name, detail, flush=True)

    def shot(self, name):
        p = OUT / f"{self.vp}-{name}.png"; self.pg.screenshot(path=str(p)); self.note("shot", path=str(p))

    def info(self):
        return self.pg.evaluate("window.__game.info()")

    def center(self, sel):
        b = self.pg.locator(sel).first.bounding_box()
        return b["x"] + b["width"] / 2, b["y"] + b["height"] / 2

    def press(self, sel):  # real click (desktop) or tap (phone) on an element's centre
        x, y = self.center(sel)
        if self.mobile: self.pg.touchscreen.tap(x, y)
        else: self.pg.mouse.click(x, y)

    def moon(self):
        return self.pg.evaluate("(() => { const c = document.getElementById('hand'); return [parseFloat(c.style.left), parseFloat(c.style.top)]; })()")

    def tap_moon(self, dx=0, dy=0):
        x, y = self.moon(); x += dx; y += dy
        if self.mobile: self.pg.touchscreen.tap(x, y)
        else: self.pg.mouse.click(x, y)

    def swipe(self, x0, y0, x1, y1, steps=8):
        if self.mobile:
            tp = lambda x, y: [{"x": x, "y": y, "id": 1}]
            self.cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": tp(x0, y0)})
            for i in range(1, steps + 1):
                self.cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": tp(x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps)})
                self.pg.wait_for_timeout(16)
            self.cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        else:
            self.pg.mouse.move(x0, y0); self.pg.mouse.down()
            for i in range(1, steps + 1):
                self.pg.mouse.move(x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps); self.pg.wait_for_timeout(16)
            self.pg.mouse.up()

    def buy_first_affordable(self):
        n = self.pg.locator("#shopList .row.can").count()
        if not n: return None
        name = self.pg.locator("#shopList .row.can .rt b").first.inner_text()
        if self.mobile:  # the row may be inside the scrollable sheet
            self.pg.locator("#shopList .row.can").first.scroll_into_view_if_needed()
        self.press("#shopList .row.can")
        return name

    def close(self):
        self.b.close()


def run(pw, vp, srv):
    base = f"http://127.0.0.1:{srv.server_address[1]}/wrap-the-moon/index.html"
    t = T(pw, vp, base)
    pg = t.pg
    pg.goto(base); pg.wait_for_timeout(800); t.shot("01-loading")
    pg.wait_for_function("window.__game && window.__game.state === 'title'", timeout=20000)
    pg.wait_for_timeout(1500); t.shot("02-title")
    # regression (acceptance W1/W2): title panels must sit on top, close with their X, and not break the in-game Pause panel
    for btn, name in (("#tHow", "howto"), ("#tSet", "settings")):
        t.press(btn); pg.wait_for_timeout(700)
        top = pg.evaluate("(() => { const r = document.getElementById('pX').getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e && (e.id || e.className || e.tagName); })()")
        t.check(f"title {name} panel is on top (X is the topmost element)", pg.locator("#panel").is_visible() and top == "pX", top)
        if name == "settings":
            t.check("settings shows the AI-assistance credit", "Made with AI assistance (Claude)" in pg.locator("#pB").inner_text())
        t.shot(f"02{'ab'[btn == '#tSet']}-title-{name}")
        t.press("#pX"); pg.wait_for_timeout(500)
        t.check(f"title {name} panel closes with its X", pg.locator("#panel").is_hidden() and t.info()["state"] == "title", t.info()["state"])
    t.press("#bPlay"); t_play = time.time()
    pg.wait_for_timeout(1200)
    t.check("Play starts the game", t.info()["state"] == "playing", t.info()["state"])
    t.check("no panel is left open after Play", pg.locator("#panel").is_hidden())
    t.shot("03-tutorial")
    # first wraps: taps and swipes on the Moon
    x, y = t.moon()
    t.swipe(x - 120, y - 40, x + 120, y + 50); pg.wait_for_timeout(200)
    t.tap_moon(-30, 20); pg.wait_for_timeout(200)
    t.swipe(x - 60, y + 100, x + 80, y - 110); pg.wait_for_timeout(350)
    t.shot("04-first-wraps")
    i = t.info(); t.note("after first gestures", W=i["W"], taps=i["taps"], cover=round(i["coverage"], 5))
    t.check("Wrapping with real input increases the counter", i["W"] > 0 and i["taps"] >= 3, i)
    t.check("Tutorial hand hides after 3 wraps", pg.locator("#hand").is_hidden())
    # tap until the first upgrade is affordable, then buy it with a real click/tap
    first = None
    for k in range(80):
        t.tap_moon((k % 5 - 2) * 25, (k % 3 - 1) * 25); pg.wait_for_timeout(140)
        if pg.locator("#shopList .row.can").count():
            if k > 6 and first is None:
                t.shot("05-first-affordable")
            name = t.buy_first_affordable(); pg.wait_for_timeout(300)
            first = (name, round(time.time() - t_play, 1), t.info()["t"]); break
    # game time = the game's own play clock (frames are slow under software WebGL, so wall clock runs ahead of it)
    t.check("First upgrade bought within 30 s of play time", first and first[2] < 30, first)
    t.note("first purchase", name=first and first[0], wall_s=first and first[1], game_s=first and round(first[2], 1))
    # several upgrades + reach a milestone by playing: taps, swipes and buys
    bought, m0 = [first[0]] if first else [], t.info()["ms"]
    deadline = time.time() + 900  # wall-clock safety cap; the real limit is 300 s of in-game play time
    k = 0
    while time.time() < deadline and t.info()["t"] < 300 and (t.info()["ms"] < 1 + m0 or len(bought) < 6):
        k += 1
        if k % 6 == 0:
            x, y = t.moon(); t.swipe(x - 110, y + (k % 4 - 2) * 30, x + 110, y - (k % 4 - 2) * 30, steps=6)
        else:
            t.tap_moon((k % 7 - 3) * 18, (k % 5 - 2) * 18)
        pg.wait_for_timeout(130)
        if k % 5 == 0:
            n = t.buy_first_affordable()
            if n: bought.append(n); pg.wait_for_timeout(150)
        if pg.locator("#banner.on").count() and not any(e["step"] == "shot" and "milestone" in e.get("path", "") for e in t.log):
            t.shot("06-milestone")
    i = t.info()
    t.note("progress", W=i["W"], ms=i["ms"], g=i["g"], tu=i["tu"], bought=bought, game_s=round(i["t"], 1), wall_s=round(time.time() - t_play, 1))
    t.check("Several upgrades bought with real input", len(bought) >= 5, bought)
    t.check("A milestone was reached by playing", i["ms"] >= 1, i["ms"])
    if not any("milestone" in e.get("path", "") for e in t.log): t.shot("06-milestone-missed")
    t.shot("07-midgame")
    # catch a shooting star if one is around (they come every 40-80 s of game time)
    if i["star"]:
        t.press("#star"); pg.wait_for_timeout(300); t.note("caught star")
    # settings / pause with real input
    if t.mobile: t.press("#bPause")
    else: pg.keyboard.press("Escape")
    pg.wait_for_timeout(500)
    t.check("Pause opens settings", t.info()["state"] == "paused" and pg.locator("#panel").is_visible())
    t.check("Pause panel has Resume, How to play and Back to title (after title panels were used)",
            all(pg.locator(x).is_visible() for x in ("#sRes", "#sHow", "#sTitle")), [pg.locator(x).count() for x in ("#sRes", "#sHow", "#sTitle")])
    t.shot("08-settings")
    t.press("#sRes"); pg.wait_for_timeout(300)
    t.press("#bStats"); pg.wait_for_timeout(500); t.shot("09-stats"); t.press("#pX"); pg.wait_for_timeout(300)
    if not t.mobile:  # keyboard: hold Space for 1 s, then key 1 to buy
        i0 = t.info()
        pg.keyboard.down("Space"); pg.wait_for_timeout(2500); pg.keyboard.up("Space")
        i1 = t.info(); n, gs = i1["taps"] - i0["taps"], i1["t"] - i0["t"]  # gs = in-game seconds held (frames are slow here)
        t.check("Holding Space wraps repeatedly, at most 8 per game-second", n >= 3 and n <= 8 * gs + 2, {"wraps": n, "game_s": round(gs, 2)})
        sp0 = t.info()["sp"]; pg.keyboard.press("1"); pg.wait_for_timeout(300); t.note("key 1", sp_before=round(sp0), sp_after=round(t.info()["sp"]))
    else:
        t.press("#bShop"); pg.wait_for_timeout(500); t.shot("10-shop-collapsed"); t.press("#bShop"); pg.wait_for_timeout(400)
    # save -> reload -> continue
    pg.wait_for_timeout(5500)  # autosave runs every 5 s
    snap = t.info()
    pg.reload(); pg.wait_for_function("window.__game && window.__game.state === 'title'", timeout=20000); pg.wait_for_timeout(1500)
    t.shot("11-title-continue")
    label = pg.locator("#bPlay").inner_text()
    t.check("Title offers Continue after reload", label == "Continue", label)
    t.press("#bPlay"); pg.wait_for_timeout(1500)
    back = t.info()
    t.check("Continue restores progress", back["g"] == snap["g"] and back["tu"] == snap["tu"] and back["W"] >= snap["W"] - 1 and back["ms"] == snap["ms"],
            {"before": {k: snap[k] for k in ("W", "g", "tu", "ms")}, "after": {k: back[k] for k in ("W", "g", "tu", "ms")}})
    t.shot("12-continued")
    log = {"viewport": vp, "log": t.log, "checks": t.checks, "errors": t.errors, "driver_notices": len(t.driver_notices)}
    t.close()

    # ending: separate page load with the documented debug flag
    t2 = T(pw, vp, base + "?debug=1"); pg = t2.pg
    pg.goto(base + "?debug=1"); pg.wait_for_function("window.__game && window.__game.state === 'title'", timeout=20000)
    t2.press("#bPlay"); pg.wait_for_timeout(800)
    t2.check("debug helpers exist only with ?debug=1", pg.evaluate("typeof window.__game.debugEarn") == "function")
    pg.evaluate("window.__game.debugEarn(37936000 * 0.6)"); pg.wait_for_timeout(2500); t2.shot("13-debug-60pct")
    pg.evaluate("window.__game.debugEarn(37936000)"); pg.wait_for_timeout(1800); t2.shot("14-finale")
    pg.wait_for_timeout(1500)
    t2.check("Ending reached", t2.info()["won"] and t2.info()["state"] == "won", t2.info()["state"])
    t2.shot("15-end-card")
    t2.press("#eNext"); pg.wait_for_timeout(3500)
    i = t2.info()
    t2.check("Wrap the next Moon starts Moon #2", i["moons"] == 1 and i["state"] == "playing" and i["W"] == 0, i)
    t2.tap_moon(); pg.wait_for_timeout(500); t2.shot("16-moon2")
    log["ending"] = {"log": t2.log, "checks": t2.checks, "errors": t2.errors, "driver_notices": len(t2.driver_notices)}
    t2.close()
    # also prove the debug API is absent without the flag
    t3 = T(pw, vp, base); t3.pg.goto(base); t3.pg.wait_for_function("window.__game && window.__game.state === 'title'", timeout=20000)
    absent = t3.pg.evaluate("typeof window.__game.debugEarn") == "undefined"
    log["no_debug_without_flag"] = absent; log["errors"] += t3.errors; t3.close()
    (OUT / f"playtest-{vp}.json").write_text(json.dumps(log, indent=1))
    fails = [c for c in log["checks"] + log["ending"]["checks"] if not c["ok"]]
    errs = log["errors"] + log["ending"]["errors"]
    print(vp, "SUMMARY", "checks failed:", len(fails), "console errors/warnings:", len(errs), "SwiftShader ReadPixels notices:", log["driver_notices"] + log["ending"]["driver_notices"], "debug API absent without flag:", absent)
    for e in errs[:10]: print("  ", e[:300])
    return not fails and not errs and absent


if __name__ == "__main__":
    which = sys.argv[1] if len(sys.argv) > 1 else "both"
    srv = serve(GAMES)
    ok = True
    with sync_playwright() as pw:
        for vp in (["desk", "mob"] if which == "both" else [which]):
            ok = run(pw, vp, srv) and ok
    srv.shutdown()
    sys.exit(0 if ok else 1)
