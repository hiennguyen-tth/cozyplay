#!/usr/bin/env python3
"""Offline smoke test of portal packages: serve dist/<target>/<slug>/ alone, block every
non-localhost request, load, start the game, screenshot, report console errors."""
import functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]


def serve(d):
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(d))
    h.log_message = lambda *a, **k: None
    s = socketserver.ThreadingTCPServer(("127.0.0.1", 0), h)
    s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def run(target, slug, out):
    d = ROOT / "dist" / target / slug
    srv = serve(d)
    url = f"http://127.0.0.1:{srv.server_address[1]}/index.html"
    errs, external = [], []
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        pg = b.new_page(viewport={"width": 1280, "height": 720})
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(f"pageerror: {e}"))

        def block(route):
            if route.request.url.startswith("http://127.0.0.1"):
                return route.continue_()
            external.append(route.request.url.split("?")[0])
            return route.abort()
        pg.route("**/*", block)
        pg.goto(url)
        pg.wait_for_timeout(5000)
        info = pg.evaluate("""async () => { const g = window.__game; const c = document.querySelector('canvas');
          let st0 = g && g.state; try { g && g.start && g.start(); } catch (e) { return {err: String(e)}; }
          await new Promise(r => setTimeout(r, 2500));
          return {game: !!g, before: st0, after: g && g.state, canvas: c ? c.width + 'x' + c.height : null}; }""")
        pg.screenshot(path=f"{out}-{target}-{slug}.png")
        b.close()
    srv.shutdown()
    # failed network to our own API / CrazyGames SDK is expected offline; anything else is reported
    errs = [e for e in errs if "Failed to load resource" not in e and "ERR_FAILED" not in e]
    ext = sorted(set(external))
    print(json.dumps({"t": target, "g": slug, **info, "errors": errs[:5], "external": ext}))
    return not errs and info.get("game") and info.get("canvas")


if __name__ == "__main__":
    targets = sys.argv[1].split(",")
    games = sys.argv[2].split(",")
    ok = all([run(t, g, "/tmp/portalqa/shot") for t in targets for g in games])
    sys.exit(0 if ok else 1)
