#!/usr/bin/env python3
"""Browser smoke of every sitemap page served locally (Chromium/Playwright, external requests blocked):
page loads with HTTP 200, no uncaught JS errors, exactly one visible h1.  python3 smoke.py <built-dir> <base-url>"""
import functools, http.server, json, pathlib, re, sys, threading
from playwright.sync_api import sync_playwright
root, base = pathlib.Path(sys.argv[1]).resolve(), sys.argv[2].rstrip("/")
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass
H = functools.partial(Q, directory=str(root))
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
local = f"http://127.0.0.1:{srv.server_address[1]}"
urls = re.findall(r"<loc>([^<]+)</loc>", (root / "sitemap.xml").read_text())
res, fails = [], []
with sync_playwright() as p:
    b = p.chromium.launch()
    for u in urls:
        pg = b.new_page()
        pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(local) else r.abort())
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        r = pg.goto(u.replace(base, local), wait_until="load")
        h1 = pg.locator("h1:visible").count()
        ok = r.status == 200 and not errs and h1 == 1
        res.append({"url": u, "status": r.status, "h1": h1, "errors": errs[:3], "ok": ok})
        if not ok: fails.append(u)
        pg.close()
    b.close()
print(json.dumps({"pages": len(res), "failed": fails, "results": [x for x in res if not x["ok"]]}, indent=1))
sys.exit(1 if fails else 0)
