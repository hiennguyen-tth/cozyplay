#!/usr/bin/env python3
"""Capture UI-free 3D renders of each game at cover sizes (title state and in-play)."""
import functools, http.server, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
SIZES = {"land": (1920, 1080), "port": (800, 1200), "sq": (800, 800)}
HIDE = """() => { const s = document.createElement('style'); s.textContent =
  'body *{visibility:hidden!important} canvas{visibility:visible!important}'; document.head.appendChild(s); }"""


def serve(d):
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(d))
    h.log_message = lambda *a, **k: None
    s = socketserver.ThreadingTCPServer(("127.0.0.1", 0), h)
    s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def main(games, out):
    Path(out).mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        for g in games:
            srv = serve(ROOT / "dist" / "jam" / g)
            url = f"http://127.0.0.1:{srv.server_address[1]}/index.html"
            for name, (w, h) in SIZES.items():
                for state in ("title", "play"):
                    pg = b.new_page(viewport={"width": w, "height": h})
                    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
                    pg.goto(url)
                    pg.wait_for_timeout(4500)
                    if state == "play":
                        pg.evaluate("() => { try { window.__game.start(); } catch (e) {} }")
                        pg.wait_for_timeout(3500)
                    pg.evaluate(HIDE)
                    pg.wait_for_timeout(400)
                    pg.screenshot(path=f"{out}/{g}-{name}-{state}.png")
                    pg.close()
            srv.shutdown()
            print("done", g, flush=True)
        b.close()


if __name__ == "__main__":
    main(sys.argv[1].split(","), sys.argv[2])
