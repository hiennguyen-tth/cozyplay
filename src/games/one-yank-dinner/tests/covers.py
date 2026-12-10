#!/usr/bin/env python3
"""Cover art for One Yank Dinner, rendered from the jam package (dist/jam/one-yank-dinner).

Each size is rendered at its own viewport (the camera re-fits per aspect). A real game state is shown: a mid-yank
freeze-frame on a Dinner Party table (window.__game.yank, then __game.fast(0) freezes game time while items are in the
air). The HTML UI is hidden, then the title is drawn on with Pillow.
Output: dist/covers/one-yank-dinner-{itch,land,port,sq}.jpg
Usage: python3 src/games/one-yank-dinner/tests/covers.py
"""
import functools, http.server, socketserver, threading, time
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[4]
PKG = ROOT / "dist" / "jam" / "one-yank-dinner"
OUT = ROOT / "dist" / "covers"
RAW = Path("/tmp/qa/one-yank-dinner-covers")
SIZES = {"itch": (630, 500), "land": (1920, 1080), "port": (800, 1200), "sq": (800, 800)}
FONT = "/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf"
HIDE = "() => { const s = document.createElement('style'); s.textContent = 'body *:not(canvas){visibility:hidden!important}'; document.head.appendChild(s); }"


def serve(d):
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(d))
    h.log_message = lambda *a, **k: None
    s = socketserver.ThreadingTCPServer(("127.0.0.1", 0), h)
    s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def shoot(pw, url, w, h, path):
    b = pw.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": w, "height": h})
    pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    pg.goto(url)
    pg.wait_for_function("window.__game && window.__game.state === 'title'", timeout=240000)
    # a mid-difficulty table (Dinner Party: play two clean tables first with programmatic yanks)
    pg.evaluate("() => { window.__game.fast(4); window.__game.start(); }")
    for _ in range(3):
        pg.wait_for_function("window.__game.phase === 'ready'", timeout=120000)
        if pg.evaluate("window.__game.info().t") >= 2:
            break
        pg.evaluate("() => window.__game.yank(0, 4.5)")
        pg.wait_for_function("window.__game.phase === 'set'", timeout=120000)
    pg.wait_for_function("window.__game.phase === 'ready'", timeout=120000)
    # a medium-speed pull toward the camera: the cloth flies, the dinner slides and some of it goes over the edge
    pg.evaluate("() => { window.__game.fast(0.5); window.__game.yank(0, 2.3); }")
    pg.wait_for_function("window.__game.info().falling > 0", timeout=120000, polling=50)
    time.sleep(0.25)
    pg.evaluate("() => window.__game.fast(0)")
    time.sleep(0.6)
    pg.evaluate(HIDE)
    time.sleep(0.6)
    pg.screenshot(path=str(path))
    b.close()


def title(img, size_key):
    w, h = img.size
    d = ImageDraw.Draw(img)
    fs = {"itch": 64, "land": 150, "port": 108, "sq": 92}[size_key]
    f = ImageFont.truetype(FONT, fs)
    lines = ["One Yank", "Dinner"] if size_key in ("port", "sq", "itch") else ["One Yank Dinner"]
    y = int(h * (0.06 if size_key != "land" else 0.07))
    for ln in lines:
        tw = d.textbbox((0, 0), ln, font=f, stroke_width=0)[2]
        d.text(((w - tw) / 2, y), ln, font=f, fill="#fff4e0", stroke_width=max(4, fs // 11), stroke_fill="#8e1b3a")
        y += int(fs * 1.05)
    return img


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    RAW.mkdir(parents=True, exist_ok=True)
    srv = serve(PKG)
    url = f"http://127.0.0.1:{srv.server_address[1]}/index.html"
    with sync_playwright() as pw:
        for k, (w, h) in SIZES.items():
            raw = RAW / f"{k}.png"
            shoot(pw, url, w, h, raw)
            im = title(Image.open(raw).convert("RGB"), k)
            im.save(OUT / f"one-yank-dinner-{k}.jpg", quality=90)
            print("cover", k, im.size, flush=True)
    srv.shutdown()


if __name__ == "__main__":
    main()
