"""Shared Playwright harness for Hushlight QA: serves a folder, routes the three.js CDN to node_modules,
collects console errors. Input is always real keyboard/mouse; window.__game is only read."""
import functools, http.server, socketserver, threading, math, time, json
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[4]
THREE = ROOT / "node_modules" / "three"
ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"]


def serve(d):
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(d))
    h.log_message = lambda *a, **k: None
    s = socketserver.ThreadingTCPServer(("127.0.0.1", 0), h)
    s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def route(r):
    url = r.request.url
    if url.startswith("http://127.0.0.1"):
        return r.continue_()
    if "/npm/three@" in url:
        rest = url.split("/npm/three@", 1)[1].split("/", 1)[1].split("?")[0]
        f = THREE / rest
        if f.exists():
            return r.fulfill(status=200, body=f.read_bytes(), headers={"content-type": "application/javascript", "access-control-allow-origin": "*"})
    return r.abort()


class Session:
    def __init__(self, pw, folder, w=1280, h=720, storage=None):
        self.srv = serve(folder)
        self.b = pw.chromium.launch(args=ARGS)
        self.ctx = self.b.new_context(viewport={"width": w, "height": h})
        self.pg = self.ctx.new_page()
        self.errors = []
        self.pg.on("console", lambda m: self.errors.append(m.text) if m.type in ("error", "warning") else None)
        self.pg.on("pageerror", lambda e: self.errors.append("pageerror: " + str(e)))
        self.pg.route("**/*", route)
        self.url = f"http://127.0.0.1:{self.srv.server_address[1]}/index.html"
        self.w, self.h = w, h

    def open(self, wait=4000):
        self.pg.goto(self.url)
        self.pg.wait_for_timeout(wait)

    def info(self):
        return self.pg.evaluate("window.__game.info()")

    def state(self):
        return self.pg.evaluate("window.__game.state")

    def shot(self, path):
        self.pg.screenshot(path=str(path))

    def close(self):
        self.b.close()
        self.srv.shutdown()
