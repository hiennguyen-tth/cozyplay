#!/usr/bin/env python3
"""QA harness for CozyPlay games.

Serves a game folder over HTTP, opens it in headless Chromium with software WebGL,
routes the Three.js CDN to the local node_modules copy (the sandbox can't reach jsDelivr),
runs an optional JS script, saves screenshots and prints console errors.

Usage:
  python3 tools/shot.py <game-dir> <out-prefix> [--mobile] [--wait 4] [--js "code"] [--js-file f.js] [--shots 1]

  <game-dir>   e.g. src/games/cozy-town
  <out-prefix> e.g. /tmp/qa/cozy  -> writes /tmp/qa/cozy-0.png, -1.png ...
  --js         JS run in the page after load (may be async; its return value is printed as JSON)
  --shots N    take N screenshots, one per second after the script finishes

Exit code 1 if any console error / page error happened.
"""
import argparse
import functools
import http.server
import json
import pathlib
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
THREE = ROOT / "node_modules" / "three"


def serve(directory):
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(directory))
    handler.log_message = lambda *a, **k: None
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    httpd.daemon_threads = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def route_cdn(route):
    url = route.request.url
    marker = "/npm/three@"
    if marker in url:
        rest = url.split(marker, 1)[1].split("/", 1)[1].split("?")[0]
        f = THREE / rest
        if f.exists():
            ctype = "application/javascript" if f.suffix == ".js" else "application/octet-stream"
            return route.fulfill(status=200, body=f.read_bytes(), headers={"content-type": ctype, "access-control-allow-origin": "*"})
        return route.fulfill(status=404, body="missing " + rest)
    return route.abort()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("game")
    ap.add_argument("out")
    ap.add_argument("--mobile", action="store_true")
    ap.add_argument("--wait", type=float, default=4)
    ap.add_argument("--js", default="")
    ap.add_argument("--js-file", default="")
    ap.add_argument("--shots", type=int, default=1)
    a = ap.parse_args()
    game = (ROOT / a.game).resolve() if not pathlib.Path(a.game).is_absolute() else pathlib.Path(a.game)
    # serve the parent folder so games can import ../_shared/ads.js
    httpd = serve(game.parent)
    port = httpd.server_address[1]
    pathlib.Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    errors = []
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        if a.mobile:
            ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        else:
            ctx = b.new_context(viewport={"width": 1280, "height": 720})
        page = ctx.new_page()
        page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        page.route("https://cdn.jsdelivr.net/**", route_cdn)
        # ad script is unreachable in the sandbox: serve an empty stub instead of failing
        page.route("https://pagead2.googlesyndication.com/**",
                   lambda r: r.fulfill(status=200, content_type="application/javascript", body="/* adsbygoogle stub */"))
        # mock leaderboard API (/api/score, /api/top)
        page.route("**/api/**", lambda r: r.fulfill(status=200, content_type="application/json",
                   body=json.dumps({"ok": True, "rank": 3, "rows": [{"name": "Mia", "score": 980}, {"name": "Leo", "score": 870},
                                    {"name": "You", "score": 640, "me": True}]})))
        page.route(lambda u: not u.startswith(f"http://127.0.0.1:{port}") and "cdn.jsdelivr.net" not in u and "googlesyndication" not in u, lambda r: r.abort())
        page.goto(f"http://127.0.0.1:{port}/{game.name}/index.html")
        page.wait_for_timeout(int(a.wait * 1000))
        code = a.js
        if a.js_file:
            code = pathlib.Path(a.js_file).read_text()
        if code:
            try:
                res = page.evaluate(f"(async () => {{ {code} }})()")
                print("JS result:", json.dumps(res, default=str)[:4000])
            except Exception as e:  # noqa: BLE001
                errors.append(f"js-eval: {e}")
        for i in range(a.shots):
            page.wait_for_timeout(1000)
            path = f"{a.out}-{i}.png"
            page.screenshot(path=path)
            print("shot:", path)
        b.close()
    httpd.shutdown()
    if errors:
        print("ERRORS:")
        for e in errors:
            print("  ", e[:500])
        sys.exit(1)
    print("OK: no console errors")


if __name__ == "__main__":
    main()
