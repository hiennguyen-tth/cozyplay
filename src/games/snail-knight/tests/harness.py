"""Shared Playwright harness for Snail Knight QA. Serves src/games/ (so ../_shared resolves), routes the three.js
CDN to node_modules, mocks /api (leaderboard) with a tiny in-memory store, blocks every other network request and
collects console errors/warnings. Input is real mouse/touch/keyboard; window.__game is only read (info())."""
import functools, http.server, socketserver, threading, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[4]
THREE = ROOT / "node_modules" / "three"
ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"]
LBSTORE = {}


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve(d):
    h = functools.partial(Quiet, directory=str(d))
    s = socketserver.ThreadingTCPServer(("127.0.0.1", 0), h)
    s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def route(r):
    url = r.request.url
    if "/api/" in url and url.startswith("http://127.0.0.1"):
        if url.split("?")[0].endswith("/api/score"):
            b = json.loads(r.request.post_data or "{}")
            k = (b.get("game"), b.get("board"))
            LBSTORE.setdefault(k, {})[b.get("name")] = max(LBSTORE.get(k, {}).get(b.get("name"), 0), b.get("score", 0))
            return r.fulfill(status=200, body=json.dumps({"ok": True, "rank": 1}), headers={"content-type": "application/json"})
        from urllib.parse import urlparse, parse_qs
        q = parse_qs(urlparse(url).query)
        rows = sorted(LBSTORE.get((q.get("game", [""])[0], q.get("board", [""])[0]), {}).items(), key=lambda x: -x[1])
        return r.fulfill(status=200, body=json.dumps({"ok": True, "rows": [{"name": n, "score": s, "me": True} for n, s in rows]}), headers={"content-type": "application/json"})
    if url.startswith("http://127.0.0.1"):
        return r.continue_()
    if "/npm/three@" in url:
        rest = url.split("/npm/three@", 1)[1].split("/", 1)[1].split("?")[0]
        f = THREE / rest
        if f.exists():
            return r.fulfill(status=200, body=f.read_bytes(), headers={"content-type": "application/javascript", "access-control-allow-origin": "*"})
    return r.abort()


class Session:
    def __init__(self, pw, w=1280, h=720, mobile=False, folder=None, path="snail-knight/index.html?debug=1"):
        self.srv = serve(folder or (ROOT / "src" / "games"))
        self.b = pw.chromium.launch(args=ARGS)
        if mobile:
            self.ctx = self.b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, is_mobile=True, has_touch=True)
        else:
            self.ctx = self.b.new_context(viewport={"width": w, "height": h})
        self.pg = self.ctx.new_page()
        self.errors = []
        self.pg.on("console", lambda m: self.errors.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
        self.pg.on("pageerror", lambda e: self.errors.append("pageerror: " + str(e)))
        self.pg.route("**/*", route)
        self.url = f"http://127.0.0.1:{self.srv.server_address[1]}/{path}"
        self.mobile = mobile

    def open(self, wait=4000):
        self.pg.goto(self.url)
        self.pg.wait_for_timeout(wait)

    def info(self):
        return self.pg.evaluate("window.__game.info()")

    def click(self, sel):
        """Real pointer input: tap on touch contexts, mouse click otherwise."""
        # force=True only skips Playwright's "element is stable" wait (pulsing buttons never settle);
        # the event is still a real pointer/touch event at the element's on-screen position.
        if self.mobile:
            self.pg.tap(sel, force=True)
        else:
            self.pg.click(sel, force=True)

    def shot(self, path):
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        self.pg.screenshot(path=str(path))

    def wait_for(self, js, timeout=60000, step=250):
        t = time.time()
        while time.time() - t < timeout / 1000:
            v = self.pg.evaluate(js)
            if v:
                return v
            self.pg.wait_for_timeout(step)
        raise TimeoutError(js)

    def close(self):
        self.b.close()
        self.srv.shutdown()
