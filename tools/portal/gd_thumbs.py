#!/usr/bin/env python3
"""GameDistribution thumbnails from real in-game renders.

  python3 tools/portal/gd_thumbs.py shots [slug,...]     1) render the GD package (dist/gd/<slug>, SDK blocked, no
                                                            network) at each thumbnail aspect ratio, title + in-play,
                                                            with the game's HTML UI hidden (canvas only)
  python3 tools/portal/gd_thumbs.py compose [slug,...]   2) compose the chosen render with the game title (HTML/CSS in
                                                            Chromium) and save the JPGs

Every size is rendered at its OWN aspect ratio (the games re-frame their camera for the viewport), at >= the target
pixel size, then only scaled DOWN with the same factor on both axes (Lanczos): never stretched, never upscaled.
Output: dist/gd-assets/<slug>/{512x384,512x512,200x120,1280x720,1280x550}.jpg (+ renders/ with every raw shot).
Which state (title / play) each game uses is chosen by looking at the contact sheet (CHOICE below).
"""
import base64, functools, http.server, io, json, socketserver, sys, threading
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "dist" / "gd-assets"
ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
GAMES = ["camo-critter", "wash-3d", "postcard-planet", "snow-globe", "cat-cafe", "lanternfall", "shout-hop", "snail-knight",
         "inkfog-isles", "one-yank-dinner", "wrap-the-moon"]
# target size -> render viewport (same aspect ratio, >= target size) and device scale factor
SIZES = {"1280x720": ((1280, 720), 1.5), "1280x550": ((1280, 550), 1.5), "512x512": ((768, 768), 1),
         "512x384": ((1024, 768), 1), "200x120": ((800, 480), 1)}
PLAY = {"camo-critter": None, "wash-3d": "#bPlay", "postcard-planet": "#bPlay", "snow-globe": "#bPlay", "cat-cafe": "#bPlay",
        "lanternfall": "#bAdv", "shout-hop": "[data-a=tap]", "one-yank-dinner": "#bPlay", "inkfog-isles": "#bVoy",
        "snail-knight": "#bRide", "wrap-the-moon": "#bPlay"}
FIRST = {"snow-globe": "#ok"}
HIDE = "body *:not(canvas):not(:has(canvas)){visibility:hidden!important}"
# chosen after looking at renders/contact.jpg (title = attract screen behind the title UI, play = in-game)
CHOICE = {"camo-critter": "title", "wash-3d": "title", "postcard-planet": "play", "snow-globe": "play", "cat-cafe": "play",
          "lanternfall": "title", "shout-hop": "play", "snail-knight": "title", "inkfog-isles": "title", "one-yank-dinner": "title",
          "wrap-the-moon": "play"}
TITLE = {s: json.loads((ROOT / "src" / "games" / s / "content.json").read_text())["name"] for s in GAMES}
ACCENT = {s: json.loads((ROOT / "src" / "games" / s / "content.json").read_text()).get("accent", "#e8506b") for s in GAMES}


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k):
        pass


def serve(d):
    h = functools.partial(Quiet, directory=str(d))
    s = socketserver.ThreadingTCPServer(("127.0.0.1", 0), h)
    s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def shots(games):
    with sync_playwright() as p:
        b = p.chromium.launch(args=ARGS)
        for g in games:
            srv = serve(ROOT / "dist" / "gd" / g)
            base = f"http://127.0.0.1:{srv.server_address[1]}/"
            rd = OUT / g / "renders"
            rd.mkdir(parents=True, exist_ok=True)
            for size, ((w, h), dpr) in SIZES.items():
                ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=dpr)
                pg = ctx.new_page()
                pg.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
                pg.goto(base + "index.html")
                pg.wait_for_function("window.__game && __game.state !== 'loading'", timeout=120000)
                pg.wait_for_timeout(3500)
                pg.add_style_tag(content=HIDE); pg.wait_for_timeout(400)
                pg.screenshot(path=str(rd / f"{size}-title.png"))
                pg.evaluate("document.querySelectorAll('style').forEach(s=>{if(s.textContent.includes(':has(canvas)'))s.remove()})")
                btn = PLAY[g]
                for sel in ([btn] if btn else []) + ([FIRST[g]] if g in FIRST else []):
                    if pg.locator(sel).first.is_visible():
                        bb = pg.locator(sel).first.bounding_box()  # a real mouse click (pulsing buttons never "settle")
                        pg.mouse.click(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2)
                    pg.wait_for_timeout(1200)
                pg.wait_for_timeout(5000)
                pg.add_style_tag(content=HIDE); pg.wait_for_timeout(400)
                pg.screenshot(path=str(rd / f"{size}-play.png"))
                ctx.close()
            srv.shutdown()
            print("rendered", g, flush=True)
        b.close()
    contact([g for g in GAMES if (OUT / g / "renders" / "1280x720-play.png").exists()])


def contact(games):
    tiles = []
    for g in games:
        for st in ("title", "play"):
            im = Image.open(OUT / g / "renders" / f"1280x720-{st}.png").convert("RGB")
            tiles.append(im.resize((320, 180), Image.LANCZOS))
    sheet = Image.new("RGB", (640, 180 * len(games)), "white")
    for i, t in enumerate(tiles):
        sheet.paste(t, ((i % 2) * 320, (i // 2) * 180))
    sheet.save(OUT / "contact.jpg", quality=85)
    print("contact sheet", OUT / "contact.jpg")


PAGE = """<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:%(w)dpx;height:%(h)dpx;overflow:hidden;background:#000}
.bg{position:absolute;inset:0;background:url(data:image/png;base64,%(img)s) center/cover}
.shade{position:absolute;left:0;right:0;bottom:0;height:46%%;background:linear-gradient(180deg,rgba(10,10,30,0),rgba(10,10,30,.62))}
h1{position:absolute;left:4%%;right:4%%;bottom:%(bottom)dpx;margin:0;text-align:center;font:900 %(fs)dpx/1.0 'Noto Sans CJK SC','Noto Sans',sans-serif;
letter-spacing:-.01em;color:#fff;-webkit-text-stroke:%(stroke)dpx %(accent)s;paint-order:stroke fill;text-shadow:0 %(sh)dpx %(blur)dpx rgba(0,0,0,.45)}
</style></head><body><div class=bg></div><div class=shade></div><h1 id=t>%(title)s</h1>
<script>const t=document.getElementById('t');let fs=%(fs)d;const maxH=%(maxh)d;
while(fs>8&&(t.scrollWidth>t.clientWidth+1||t.getBoundingClientRect().height>maxH)){fs-=1;t.style.fontSize=fs+'px';t.style.webkitTextStroke=Math.max(1,fs/9)+'px %(accent)s'}
document.title='ok:'+fs</script></body></html>"""


def compose(games):
    with sync_playwright() as p:
        b = p.chromium.launch()
        for g in games:
            st = CHOICE.get(g, "play")
            d = OUT / g
            for size, ((w, h), dpr) in SIZES.items():
                tw, th = map(int, size.split("x"))
                raw = (d / "renders" / f"{size}-{st}.png").read_bytes()
                rw, rh = Image.open(io.BytesIO(raw)).size
                assert abs(rw / rh - tw / th) < 0.01 and rw >= tw and rh >= th, (g, size, rw, rh)  # same aspect, no upscale
                # compose at the render's own pixel size, then scale down uniformly
                fs = int(rh * (0.16 if tw / th > 1.5 else 0.13))
                two = tw / th <= 1.4
                title = TITLE[g].replace(": ", ":<br>") if two and ": " in TITLE[g] else TITLE[g]
                pg = b.new_page(viewport={"width": rw, "height": rh})
                pg.set_content(PAGE % {"w": rw, "h": rh, "img": base64.b64encode(raw).decode(), "bottom": int(rh * 0.06), "fs": fs,
                                       "stroke": max(2, fs // 9), "accent": ACCENT[g], "sh": max(2, fs // 14), "blur": max(4, fs // 4),
                                       "title": title, "maxh": int(rh * (0.42 if two else 0.3))})
                pg.wait_for_function("document.title.startsWith('ok:')")
                pg.wait_for_timeout(200)
                png = pg.screenshot()
                pg.close()
                im = Image.open(io.BytesIO(png)).convert("RGB")
                if im.size != (tw, th):
                    im = im.resize((tw, th), Image.LANCZOS)  # uniform downscale (same aspect ratio asserted above)
                im.save(d / f"{size}.jpg", "JPEG", quality=90, optimize=True)
            print("thumbs", g, st, flush=True)
        b.close()


if __name__ == "__main__":
    cmd = sys.argv[1]
    games = sys.argv[2].split(",") if len(sys.argv) > 2 else GAMES
    {"shots": shots, "compose": compose, "contact": contact}[cmd](games)
