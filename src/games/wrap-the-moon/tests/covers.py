#!/usr/bin/env python3
"""Covers for Gift-Wrap the Moon in the CozyPlay cover style (big white title with a coloured outline at the
bottom, over an in-engine render). The render is the real game (debug flag ?debug=1, which is how the
mid-game state is reached quickly): debugEarn() to ~40% wrapped, then helpers are bought with the real
keyboard (keys 1-9), the HUD is hidden and the Moon is framed with the debug-only "cover" class.
Output: dist/covers/wrap-the-moon-{itch,land,port,sq}.jpg and src/games/wrap-the-moon/thumb.webp

  python3 src/games/wrap-the-moon/tests/covers.py
"""
import base64, io, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from playtest import serve, route, ARGS, GAMES, ROOT
from playwright.sync_api import sync_playwright
from PIL import Image

OUT = ROOT / "dist" / "covers"; OUT.mkdir(parents=True, exist_ok=True)
VIEWS = {"itch": (630, 500, 62), "land": (1920, 1080, 150), "port": (800, 1200, 104), "sq": (800, 800, 92)}
PAGE = """<!doctype html><html><head><style>
html,body{margin:0;width:%dpx;height:%dpx;overflow:hidden;background:#000}
.bg{position:absolute;inset:0;background:url(data:image/png;base64,%s) center/cover}
.shade{position:absolute;left:0;right:0;bottom:0;height:40%%;background:linear-gradient(180deg,rgba(7,11,36,0),rgba(7,11,36,.7))}
h1{position:absolute;left:0;right:0;bottom:%dpx;margin:0;text-align:center;font:900 %dpx/1.02 'Montserrat','Archivo Black',sans-serif;
letter-spacing:-.01em;color:#fff;-webkit-text-stroke:%dpx #e8304a;paint-order:stroke fill;text-shadow:0 8px 30px rgba(0,0,0,.55)}
h1 span{-webkit-text-stroke-color:#d69a12}
</style></head><body><div class=bg></div><div class=shade></div><h1>Gift-Wrap%s<span>the Moon</span></h1></body></html>"""

srv = serve(GAMES)
with sync_playwright() as pw:
    for name, (w, h, fs) in VIEWS.items():
        b = pw.chromium.launch(args=ARGS)
        pg = b.new_page(viewport={"width": w, "height": h})
        pg.route("**/*", route)
        pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/wrap-the-moon/index.html?debug=1")
        pg.wait_for_function("window.__game && window.__game.state === 'title'", timeout=20000)
        pg.click("#bPlay", force=True); pg.wait_for_timeout(600)
        pg.evaluate("window.__game.debugEarn(37936000 * 0.4)")
        for _ in range(6):
            for k in "987654321":
                pg.keyboard.press(k); pg.wait_for_timeout(40)
        pg.mouse.click(w * 0.4, h * 0.45); pg.wait_for_timeout(200)
        if name == "itch":  # small cover: keep only the small helpers so nothing big crosses the Moon or the title
            pg.evaluate("window.__game.W.setHelpers([12, 10, 6, 5, 0, 0])")
        pg.evaluate("""() => { document.documentElement.classList.add('cover');
          const s = document.createElement('style'); s.textContent = 'body *:not(canvas){visibility:hidden!important}'; document.head.appendChild(s);
          dispatchEvent(new Event('resize')); }""")
        pg.wait_for_timeout(6000)
        raw = pg.screenshot(); b.close()
        b = pw.chromium.launch(); p2 = b.new_page(viewport={"width": w, "height": h})
        two = name in ("port", "sq", "itch")
        p2.set_content(PAGE % (w, h, base64.b64encode(raw).decode(), int(h * 0.05), fs, max(6, fs // 9), "<br>" if two else " "))
        p2.wait_for_timeout(400)
        png = p2.screenshot(); b.close()
        Image.open(io.BytesIO(png)).convert("RGB").save(OUT / f"wrap-the-moon-{name}.jpg", quality=90)
        print("cover", OUT / f"wrap-the-moon-{name}.jpg", w, h)
        if name == "land":
            im = Image.open(io.BytesIO(png)).convert("RGB").resize((480, 270), Image.LANCZOS)
            th = Image.new("RGB", (480, 300)); th.paste(Image.open(io.BytesIO(png)).convert("RGB").resize((534, 300), Image.LANCZOS).crop((27, 0, 507, 300)))
            th.save(GAMES / "wrap-the-moon" / "thumb.webp", quality=85)
            print("thumb", GAMES / "wrap-the-moon" / "thumb.webp")
srv.shutdown()
