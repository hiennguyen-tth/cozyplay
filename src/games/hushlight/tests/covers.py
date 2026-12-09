#!/usr/bin/env python3
"""Cover images for Hushlight in the CozyPlay cover style (big white title with a coloured outline at the
bottom, over an in-engine render). Renders come from preview.html (the real game renderer and assets,
dev-only page with a fixed camera). Output: dist/covers/hushlight-{land,port,sq}.jpg

  python3 src/games/hushlight/tests/covers.py
"""
import base64, sys, io
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from harness import Session, sync_playwright, ROOT
from PIL import Image

OUT = ROOT / "dist" / "covers"
OUT.mkdir(parents=True, exist_ok=True)
LIB = "l=1&solve=1&x=17.4&z=10.6&yaw=1.68&pitch=-0.13&hush=13.2,11.3&hy=1.5"
VIEWS = {
    "land": (1920, 1080, LIB, 168),
    "port": (800, 1200, "l=3&x=11.6&z=13.4&yaw=0.06&pitch=0.2&hush=9.6,5.8,1&hy=0.3&fov=78", 118),
    "sq": (800, 800, LIB.replace("yaw=1.68", "yaw=1.78") + "&fov=84", 112),
}
PAGE = """<!doctype html><html><head><style>
html,body{margin:0;width:%dpx;height:%dpx;overflow:hidden;background:#000}
.bg{position:absolute;inset:0;background:url(data:image/png;base64,%s) center/cover}
.shade{position:absolute;left:0;right:0;bottom:0;height:42%%;background:linear-gradient(180deg,rgba(5,8,20,0),rgba(5,8,20,.75))}
h1{position:absolute;left:0;right:0;bottom:%dpx;margin:0;text-align:center;font:900 %dpx/1 'Montserrat','Archivo Black',sans-serif;
letter-spacing:-.01em;color:#fff;-webkit-text-stroke:%dpx #ffad4a;paint-order:stroke fill;
text-shadow:0 0 40px rgba(255,170,80,.45),0 8px 30px rgba(0,0,0,.6)}
h1 span{-webkit-text-stroke-color:#7fd0ff;text-shadow:0 0 40px rgba(120,210,255,.5),0 8px 30px rgba(0,0,0,.6)}
</style></head><body><div class=bg></div><div class=shade></div><h1><span>Hush</span>light</h1></body></html>"""

with sync_playwright() as pw:
    for name, (w, h, qs, fs) in VIEWS.items():
        s = Session(pw, ROOT / "src/games/hushlight", w, h)
        s.pg.goto(s.url.replace("index.html", "preview.html?" + qs)); s.pg.wait_for_timeout(4000)
        raw = s.pg.screenshot()
        s.close()
        Path(f"/tmp/qa/cover-raw-{name}.png").write_bytes(raw)
        b = pw.chromium.launch(); pg = b.new_page(viewport={"width": w, "height": h})
        pg.set_content(PAGE % (w, h, base64.b64encode(raw).decode(), int(h * 0.07), fs, max(10, fs // 7)))
        pg.wait_for_timeout(500)
        png = pg.screenshot(); b.close()
        Image.open(io.BytesIO(png)).convert("RGB").save(OUT / f"hushlight-{name}.jpg", quality=90)
        print("cover", OUT / f"hushlight-{name}.jpg", w, h)
