#!/usr/bin/env python3
"""UI matrix: screenshot each portal build at portal-frame sizes, title + in-play + after a
few seconds of input, and collect console errors / layout overflow checks."""
import functools, http.server, json, socketserver, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
SIZES = {
    "cg-desktop": dict(viewport={"width": 892, "height": 502}),
    "small-desk": dict(viewport={"width": 640, "height": 360}),
    "phone-port": dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True),
    "phone-land": dict(viewport={"width": 844, "height": 390}, device_scale_factor=2, is_mobile=True, has_touch=True),
}
# overflow check: visible elements sticking out of the viewport or overlapping its edges
CHECK = """() => { const W = innerWidth, H = innerHeight, bad = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    if (el.closest('[hidden]')) continue;
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    if (el.tagName === 'CANVAS') continue;
    const txt = (el.innerText || '').trim().slice(0, 30);
    if ((r.right > W + 1 || r.left < -1 || r.bottom > H + 1) && cs.position !== 'static' || (r.right > W + 1 && txt))
      bad.push(`${el.tagName}.${(el.className||'').toString().slice(0,20)} "${txt}" ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  // text overflowing its own box
  for (const el of document.querySelectorAll('button, .btn, h1, h2, p, span, b')) {
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (el.scrollWidth > el.clientWidth + 2 && cs.overflow === 'visible' && el.clientWidth > 0 && (el.innerText||'').trim())
      bad.push(`TEXT-OVERFLOW ${el.tagName} "${el.innerText.trim().slice(0,30)}" ${el.scrollWidth}>${el.clientWidth}`);
  }
  return [...new Set(bad)].slice(0, 12); }"""


def serve(d):
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(d))
    h.log_message = lambda *a, **k: None
    s = socketserver.ThreadingTCPServer(("127.0.0.1", 0), h)
    s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def main(target, games, out, sizes):
    Path(out).mkdir(parents=True, exist_ok=True)
    report = {}
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        for g in games:
            srv = serve(ROOT / "dist" / target / g)
            url = f"http://127.0.0.1:{srv.server_address[1]}/index.html"
            for sz in sizes:
                ctx = b.new_context(**SIZES[sz])
                pg = ctx.new_page()
                errs = []
                pg.on("console", lambda m: errs.append(m.text[:160]) if m.type == "error" and "Failed to load resource" not in m.text else None)
                pg.on("pageerror", lambda e: errs.append("pageerror " + str(e)[:160]))
                pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
                pg.goto(url)
                pg.wait_for_timeout(4500)
                pg.screenshot(path=f"{out}/{g}-{sz}-a-title.png")
                t = pg.evaluate(CHECK)
                pg.evaluate("() => { try { window.__game.start(); } catch (e) {} }")
                pg.wait_for_timeout(3000)
                pg.screenshot(path=f"{out}/{g}-{sz}-b-play.png")
                pl = pg.evaluate(CHECK)
                report[f"{g}/{sz}"] = {"errors": errs[:4], "title_overflow": t, "play_overflow": pl}
                ctx.close()
            srv.shutdown()
            print("done", g, flush=True)
        b.close()
    Path(out, "report.json").write_text(json.dumps(report, indent=1))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2].split(","), sys.argv[3], sys.argv[4].split(",") if len(sys.argv) > 4 else list(SIZES))
