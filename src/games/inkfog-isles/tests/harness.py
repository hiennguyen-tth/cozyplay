"""Playwright harness for Inkfog Isles QA. Serves src/games/ (so ../_shared resolves), routes the three.js CDN
to node_modules, mocks /api (leaderboard) and records console errors/warnings. Gameplay input is real
keyboard / mouse / touch; window.__game is read for steering decisions and assertions."""
import functools, http.server, socketserver, threading, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[4]
GAMES = ROOT / "src" / "games"
THREE = ROOT / "node_modules" / "three"
ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"]
OUT = ROOT / "dist" / "qc" / "inkfog-isles"  # reviewer-visible QA screenshots


def serve(d):
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    h = functools.partial(Q, directory=str(d))
    s = socketserver.ThreadingTCPServer(("127.0.0.1", 0), h)
    s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


class Session:
    def __init__(self, pw, w=1280, h=720, mobile=False, ctx=None):
        self.srv = serve(GAMES)
        self.api = []
        self.b = pw.chromium.launch(args=ARGS)
        opts = {"viewport": {"width": w, "height": h}, "accept_downloads": True}
        if mobile:
            opts.update(device_scale_factor=2, is_mobile=True, has_touch=True)
        self.ctx = self.b.new_context(**opts)
        self.errors = []
        self.url = f"http://127.0.0.1:{self.srv.server_address[1]}/inkfog-isles/index.html"
        self.w, self.h = w, h
        self.new_page()

    def new_page(self):
        self.pg = self.ctx.new_page()
        self.gl_driver_msgs = 0
        def con(m):
            if m.type not in ("error", "warning"):
                return
            if m.type == "warning" and "GL Driver Message" in m.text:  # SwiftShader perf notice (every game here emits it)
                self.gl_driver_msgs += 1
                return
            self.errors.append(f"{m.type}: {m.text}")
        self.pg.on("console", con)
        self.pg.on("pageerror", lambda e: self.errors.append("pageerror: " + str(e)))
        self.pg.route("**/*", self.route)

    def route(self, r):
        url = r.request.url
        if "/api/" in url:
            self.api.append((r.request.method, url.split("/api/")[1][:80], r.request.post_data))
            body = {"ok": True, "rank": 1, "rows": []}
            return r.fulfill(status=200, body=json.dumps(body), headers={"content-type": "application/json"})
        if "googlesyndication" in url:  # ad script mocked as an empty file (no network in the sandbox)
            return r.fulfill(status=200, body="", headers={"content-type": "application/javascript"})
        if url.startswith("http://127.0.0.1"):
            return r.continue_()
        if "/npm/three@" in url:
            rest = url.split("/npm/three@", 1)[1].split("/", 1)[1].split("?")[0]
            f = THREE / rest
            if f.exists():
                return r.fulfill(status=200, body=f.read_bytes(), headers={"content-type": "application/javascript", "access-control-allow-origin": "*"})
        return r.abort()

    def open(self, wait=5000):
        self.pg.goto(self.url)
        self.pg.wait_for_function("window.__game && window.__game.state === 'title'", timeout=30000)
        self.pg.wait_for_timeout(wait)

    def click(self, sel, touch=False):
        """Real pointer click (or tap) at the element's centre; avoids waiting for pulsing buttons to be 'stable'."""
        el = self.pg.locator(sel).first
        el.wait_for(state="visible", timeout=15000)
        b = el.bounding_box()
        x, y = b["x"] + b["width"] / 2, b["y"] + b["height"] / 2
        (self.pg.touchscreen.tap if touch else self.pg.mouse.click)(x, y)

    def wait_game(self, secs, cap_ms=120000):
        """Wait until `secs` of game time pass (headless software GL runs far below 60 fps)."""
        t0 = self.pg.evaluate("window.__game.info().t || 0")
        self.pg.wait_for_function(f"(window.__game.info().t || 0) >= {t0 + secs} || window.__game.state !== 'playing'", timeout=cap_ms, polling=100)

    def info(self):
        return self.pg.evaluate("window.__game.info()")

    def shot(self, name):
        OUT.mkdir(parents=True, exist_ok=True)
        p = OUT / f"{name}.png"
        self.pg.screenshot(path=str(p))
        return p

    def close(self):
        self.b.close()
        self.srv.shutdown()
