#!/usr/bin/env python3
"""Real-input playtest for One Yank Dinner (Playwright + headless Chromium, software WebGL).

All gameplay input is real: mouse drags (desktop), CDP touch events (mobile), keyboard, and clicks/taps on the
HTML buttons. window.__game is only READ (state/phase/info) to know when to act and to record evidence.
Usage: python3 src/games/one-yank-dinner/tests/playtest.py [desk|mob|both] [outdir]
Writes screenshots + a JSON report to outdir (default /tmp/qa/one-yank-dinner).
"""
import functools, http.server, json, socketserver, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[4]
GAMES = ROOT / "src" / "games"
THREE = ROOT / "node_modules" / "three"
ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
WHICH = sys.argv[1] if len(sys.argv) > 1 else "both"
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else "/tmp/qa/one-yank-dinner")
OUT.mkdir(parents=True, exist_ok=True)
FAST = 4  # documented in README: speeds up animation/physics time per frame, input is unchanged


def serve(d):
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(d))
    h.log_message = lambda *a, **k: None
    s = socketserver.ThreadingTCPServer(("127.0.0.1", 0), h)
    s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def route(r):
    url = r.request.url
    if url.startswith("http://127.0.0.1") and "/api/" not in url:
        return r.continue_()
    if "/api/" in url:  # mocked leaderboard API (same mock as tools/shot.py)
        return r.fulfill(status=200, content_type="application/json", body=json.dumps(
            {"ok": True, "rank": 3, "rows": [{"name": "Mia", "score": 980}, {"name": "Leo", "score": 870}, {"name": "You", "score": 640, "me": True}]}))
    if "/npm/three@" in url:
        rest = url.split("/npm/three@", 1)[1].split("/", 1)[1].split("?")[0]
        f = THREE / rest
        if f.exists():
            return r.fulfill(status=200, body=f.read_bytes(), headers={"content-type": "application/javascript", "access-control-allow-origin": "*"})
    if "googlesyndication" in url:
        return r.fulfill(status=200, content_type="application/javascript", body="/* ads stub */")
    return r.abort()


class T:
    def __init__(self, pw, mobile):
        self.mobile = mobile
        self.tag = "mob" if mobile else "desk"
        self.srv = serve(GAMES)
        self.b = pw.chromium.launch(args=ARGS)
        if mobile:
            self.ctx = self.b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        else:
            self.ctx = self.b.new_context(viewport={"width": 1280, "height": 720})
        self.pg = self.ctx.new_page()
        self.errors = []
        self.driver_notices = []  # SwiftShader "GPU stall due to ReadPixels" notes: also emitted by wash-3d in this harness, counted separately
        self.pg.on("console", lambda m: (self.driver_notices if "GPU stall due to ReadPixels" in m.text else self.errors).append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
        self.pg.on("pageerror", lambda e: self.errors.append(f"pageerror: {e}"))
        self.pg.route("**/*", route)
        self.cdp = self.ctx.new_cdp_session(self.pg)
        self.url = f"http://127.0.0.1:{self.srv.server_address[1]}/one-yank-dinner/index.html"
        self.log = []
        self.shots = []
        self.n = 0

    def note(self, k, v=None):
        self.log.append({"t": round(time.time(), 2), "step": k, "data": v})
        print(self.tag, k, json.dumps(v)[:300] if v is not None else "", flush=True)

    def shot(self, name):
        self.n += 1
        p = OUT / f"{self.tag}-{self.n:02d}-{name}.png"
        self.pg.screenshot(path=str(p))
        self.shots.append(str(p))
        return p

    def ev(self, js):
        return self.pg.evaluate(js)

    def info(self):
        return self.ev("window.__game.info()")

    def wait(self, cond_js, timeout=60, poll=0.25):
        t0 = time.time()
        while time.time() - t0 < timeout:
            if self.ev(f"(() => {{ try {{ return !!({cond_js}); }} catch (e) {{ return false; }} }})()"):
                return True
            time.sleep(poll)
        return False

    def press_button(self, sel):
        if self.mobile:
            self.pg.tap(sel, force=True)
        else:
            self.pg.click(sel, force=True)

    # --- real input swipes (CDP Input.dispatch*Event: real browser input events) ---
    # fast=True: event timestamps 12 ms apart, like a real 80-100 Hz touch/mouse stream. Headless software WebGL
    # runs at a few fps, so Playwright's own mouse.move would stamp the events hundreds of ms apart and every flick
    # would look slow to the game. fast=False: real wall-clock timestamps with real sleeps (a genuinely slow drag).
    def swipe(self, x0, y0, x1, y1, ms=60, steps=6, hold_end=0, fast=True):
        c = self.cdp
        base = time.time()
        ts = (lambda i: base + i * ms / 1000 / steps) if fast else (lambda i: time.time())
        def send(kind, x, y, i):
            if self.mobile:
                tp = [] if kind == "end" else [{"x": x, "y": y}]
                c.send("Input.dispatchTouchEvent", {"type": {"down": "touchStart", "move": "touchMove", "end": "touchEnd"}[kind], "touchPoints": tp, "timestamp": ts(i)})
            else:
                c.send("Input.dispatchMouseEvent", {"type": {"down": "mousePressed", "move": "mouseMoved", "end": "mouseReleased"}[kind], "x": x, "y": y,
                        "button": "left", "buttons": 0 if kind == "end" else 1, "clickCount": 1, "timestamp": ts(i)})
        send("down", x0, y0, 0)
        for i in range(1, steps + 1):
            f = i / steps
            send("move", x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, i)
            if not fast:
                time.sleep(ms / 1000 / steps)
        if hold_end and not fast:
            time.sleep(hold_end)
        send("end", x1, y1, steps + 0.5)

    def center(self):
        vp = self.pg.viewport_size
        return vp["width"] / 2, vp["height"] * 0.55

    def flick(self, dx, dy):
        x, y = self.center()
        self.swipe(x, y, x + dx, y + dy, ms=60, steps=6)

    def slow_drag(self, dx, dy):
        x, y = self.center()
        self.swipe(x, y, x + dx, y + dy, ms=1600, steps=24, hold_end=0.4, fast=False)

    def play_table(self, how, label):
        """Wait for 'ready', yank with real input, wait for the result. Returns the table log entry."""
        ok = self.wait("window.__game.phase === 'ready' && window.__game.state === 'playing'", 90)
        if not ok:
            self.note("ERROR not ready", self.info())
            return None
        before = self.info()
        n_log = len(before["log"])
        how()
        time.sleep(0.25)
        mid = self.info()
        # slow drags may leave the cloth on the table: drag again until it is off
        tries = 0
        while True:
            done = self.wait(f"window.__game.info().log.length > {n_log} || window.__game.state === 'over' || (window.__game.phase === 'ready' && window.__game.info().clothOn)", 90)
            st = self.info()
            if len(st["log"]) > n_log or st["state"] == "over":
                break
            tries += 1
            if tries > 6 or not done:
                self.note("ERROR yank never finished", st)
                return None
            self.slow_drag(0, 260 if not self.mobile else 300)
        res = self.info()
        entry = res["log"][-1] if res["log"] else None
        self.note(f"table {label}", {"lastYank": mid["lastYank"], "result": entry, "score": res["score"], "spare": res["spare"], "state": res["state"]})
        return entry

    def close(self):
        self.b.close()
        self.srv.shutdown()


def run_viewport(pw, mobile):
    t = T(pw, mobile)
    R = {"viewport": "390x844 touch" if mobile else "1280x720 mouse", "checks": {}}
    pg = t.pg
    pg.goto(t.url)
    t.wait("window.__game && window.__game.state === 'title'", 30)
    t.ev("window.__game.fast(FAST)".replace("FAST", str(FAST)))  # game-time multiplier only (software WebGL is ~3 fps)
    time.sleep(1.5)
    t.shot("title")
    # how to play + settings from the title
    t.press_button("#bHow1"); time.sleep(0.6); t.shot("howto"); t.press_button("#hOk"); time.sleep(0.3)
    t.press_button("#bSet1"); time.sleep(0.5); t.shot("settings-title")
    snd0 = t.ev("JSON.parse(localStorage.getItem('cozyplay.one-yank-dinner')||'{}').snd")
    t.press_button("#sSnd"); time.sleep(0.2)
    snd1 = t.ev("JSON.parse(localStorage.getItem('cozyplay.one-yank-dinner')||'{}').snd")
    t.press_button("#sSnd"); time.sleep(0.2)
    t.press_button("#sRes"); time.sleep(0.3)
    R["checks"]["sound_toggle_saves"] = {"before": snd0, "after_toggle": snd1}
    # leaderboard from the title
    t.press_button("#bLB1"); time.sleep(1.2); t.shot("leaderboard-title")
    R["checks"]["lb_panel_opens"] = t.ev("!!document.getElementById('cozy-lb')")
    R["checks"]["lb_privacy_note"] = t.ev("(document.querySelector('#cozy-lb .pv')||{}).textContent||''")[:80]
    pg.keyboard.press("Escape"); time.sleep(0.3)

    # ---- Dinner Party ----
    t.press_button("#bPlay")
    t.wait("window.__game.phase === 'ready'", 60)
    time.sleep(0.4)
    t.shot("ready-table1")
    H = 844 if mobile else 720
    flicks = [(0, 0.35 * H), (0.3 * H, 0.1 * H), (-0.3 * H, 0.05 * H), (0, -0.35 * H)]
    results = []
    for i, (dx, dy) in enumerate(flicks):
        def how(dx=dx, dy=dy):
            t.flick(dx, dy)
        if i == 0:
            # capture the cloth mid-flight on the first yank
            ok = t.wait("window.__game.phase === 'ready'", 60)
            x, y = t.center()
            if mobile:
                t.flick(dx, dy)
            else:
                t.flick(dx, dy)
            time.sleep(0.15)
            t.shot("yank-midflight")
            t.wait(f"window.__game.info().log.length >= 1", 60)
            res = t.info()
            t.note("table 1", {"lastYank": res["lastYank"], "result": res["log"][-1], "score": res["score"], "spare": res["spare"]})
            results.append(res["log"][-1])
            time.sleep(0.3)
            t.shot("result-table1")
            continue
        e = t.play_table(how, i + 1)
        results.append(e)
        if i == 1:
            t.shot("result-table2")
        if t.info()["state"] == "over":
            break
    # deliberately bad slow drags (carry the dinner off the table) until game over
    k = 0
    while t.info()["state"] != "over" and k < 12:
        k += 1
        e = t.play_table(lambda: t.slow_drag(0, 0.42 * H), f"bad-{k}")
        if k == 1:
            t.shot("after-slow-drag")
    over = t.wait("window.__game.state === 'over'", 30)
    time.sleep(1.0)
    t.shot("gameover")
    inf = t.info()
    R["checks"]["party"] = {"reached_game_over": over, "score": inf["score"], "tables_logged": len(inf["log"]), "log": inf["log"]}
    R["checks"]["nickname_prompt_with_privacy"] = t.ev("!!document.getElementById('nick') && /public CozyPlay leaderboard/.test(document.getElementById('card').textContent)")
    R["checks"]["rewarded_button_present"] = t.ev("!!document.getElementById('oAd')")
    best_saved = t.ev("JSON.parse(localStorage.getItem('cozyplay.one-yank-dinner')||'{}').best")
    R["checks"]["best_saved_after_run"] = best_saved
    # rewarded continue (ad stub: no ad -> reward granted by the adapter's 3 s fallback)
    t.press_button("#oAd")
    revived = t.wait("window.__game.state === 'playing'", 15)
    R["checks"]["rewarded_continue"] = {"resumed": revived, "spare": t.info()["spare"]}
    t.play_table(lambda: t.flick(0, 0.35 * H), "after-continue")
    k = 0
    while t.info()["state"] != "over" and k < 8:
        k += 1
        t.play_table(lambda: t.slow_drag(0, 0.42 * H), f"bad2-{k}")
    t.wait("window.__game.state === 'over'", 30)
    time.sleep(0.8)
    R["checks"]["continue_offered_twice"] = t.ev("!!document.getElementById('oAd')")
    t.shot("gameover-2")
    # retry
    t.press_button("#oAgain")
    t.wait("window.__game.state === 'playing'", 20)
    R["checks"]["retry"] = {"state": t.info()["state"], "table": t.info()["table"], "score": t.info()["score"]}
    t.play_table(lambda: t.flick(0, 0.35 * H), "retry-1")
    # pause -> settings -> resume
    t.wait("window.__game.phase === 'ready'", 60)
    t.press_button("#bPause"); time.sleep(0.5)
    R["checks"]["pause_state"] = t.info()["state"]
    t.shot("paused")
    t.press_button("#sRes"); time.sleep(0.3)
    R["checks"]["resume_state"] = t.info()["state"]
    if not mobile:
        # keyboard yank: aim left twice, hold Space ~0.45 s, release
        t.wait("window.__game.phase === 'ready'", 60)
        pg.keyboard.press("ArrowLeft"); pg.keyboard.press("ArrowLeft"); time.sleep(0.3)
        t.shot("keyboard-aim")
        n0 = len(t.info()["log"])
        pg.keyboard.down("Space"); time.sleep(0.45); t.shot("keyboard-meter"); pg.keyboard.up("Space")
        t.wait(f"window.__game.info().log.length > {n0} || window.__game.phase === 'ready'", 60)
        R["checks"]["keyboard_yank"] = t.info()["lastYank"]
    # quit to menu
    t.wait("window.__game.phase === 'ready' || window.__game.state === 'over'", 60)
    if t.info()["state"] == "playing":
        t.press_button("#bPause"); time.sleep(0.4); t.press_button("#sMenu"); time.sleep(0.8)
    R["checks"]["quit_to_menu"] = t.info()["state"]

    # ---- Daily Feast ----
    t.press_button("#bDaily")
    t.wait("window.__game.phase === 'ready'", 60)
    daily1 = t.info()["bodies"]
    t.shot("daily-table1")
    for i in range(5):
        dirs = [(0, 0.35 * H), (0.3 * H, 0), (-0.3 * H, 0), (0, -0.35 * H), (0.25 * H, 0.25 * H)]
        dx, dy = dirs[i]
        t.play_table(lambda dx=dx, dy=dy: t.flick(dx, dy), f"daily-{i + 1}")
        if t.info()["state"] == "over":
            break
    t.wait("window.__game.state === 'over'", 30)
    time.sleep(0.8)
    t.shot("daily-over")
    inf = t.info()
    R["checks"]["daily"] = {"over": inf["state"] == "over", "tables": len(inf["log"]), "score": inf["score"], "dBest": inf["dBest"]}
    t.press_button("#oMenu")
    t.wait("window.__game.state === 'title'", 20)
    time.sleep(0.6)
    t.shot("title-after-runs")
    best_title = t.ev("document.getElementById('tBest').textContent")
    R["checks"]["physStats"] = t.ev("window.__game.physStats()")  # this page session (before the reload)
    # ---- reload: best score persists; daily table identical ----
    pg.reload()
    t.wait("window.__game && window.__game.state === 'title'", 30)
    t.ev(f"window.__game.fast({FAST})")
    time.sleep(1.0)
    best_after = t.ev("document.getElementById('tBest').textContent")
    t.shot("title-after-reload")
    t.press_button("#bDaily")
    t.wait("window.__game.phase === 'ready'", 60)
    daily2 = t.info()["bodies"]
    R["checks"]["reload_keeps_best"] = {"before_reload": best_title, "after_reload": best_after, "same": best_title == best_after and best_after != "Best 0"}
    R["checks"]["daily_same_after_reload"] = daily1 == daily2
    # reset progress (two taps) from the title
    t.press_button("#bPause"); time.sleep(0.3); t.press_button("#sMenu"); time.sleep(0.6)
    t.press_button("#bSet1"); time.sleep(0.3); t.press_button("#sReset"); time.sleep(0.2)
    armed = t.ev("document.getElementById('sReset').textContent")
    t.shot("reset-confirm")
    t.press_button("#sReset"); time.sleep(0.4)
    R["checks"]["reset"] = {"confirm_label": armed, "best_after": t.ev("document.getElementById('tBest').textContent")}
    R["errors"] = t.errors
    R["driver_notices"] = len(t.driver_notices)
    R["shots"] = t.shots
    R["log"] = t.log
    t.close()
    return R


def main():
    rep = {}
    with sync_playwright() as pw:
        for mobile in ([False, True] if WHICH == "both" else [WHICH == "mob"]):
            rep["mob" if mobile else "desk"] = run_viewport(pw, mobile)
    (OUT / "report.json").write_text(json.dumps(rep, indent=1))
    for k, v in rep.items():
        print("==", k, "errors+warnings:", len(v["errors"]), "swiftshader ReadPixels notices:", v["driver_notices"])
        for e in v["errors"][:10]:
            print("   ", e[:300])
        print(json.dumps(v["checks"], indent=1)[:3000])


if __name__ == "__main__":
    main()
