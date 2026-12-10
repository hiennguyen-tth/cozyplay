"""Store covers in the CozyPlay style: an in-engine render (UI hidden) staged on a fixed seed with debug helpers
(teleporting along the coast so the fog lifts and the map inks), plus the game's own inked map and a title.
Output: dist/covers/inkfog-isles-{itch(630x500),land(1920x1080),port(800x1200),sq(800x800)}.jpg and thumb.webp."""
import base64, io, math
from pathlib import Path
from PIL import Image
from harness import Session, sync_playwright, ROOT

OUT = ROOT / "dist" / "covers"; OUT.mkdir(parents=True, exist_ok=True)
SEED = 20261209
SIZES = {"itch": (630, 500), "land": (1920, 1080), "port": (800, 1200), "sq": (800, 800)}
HIDE = "body *{visibility:hidden!important} canvas#c{visibility:visible!important}"
PAGE = """<!doctype html><html><head><style>
html,body{margin:0;width:%(w)dpx;height:%(h)dpx;overflow:hidden;background:#000}
.bg{position:absolute;inset:0;background:url(data:image/png;base64,%(bg)s) center/cover}
.shade{position:absolute;left:0;right:0;top:0;height:46%%;background:linear-gradient(180deg,rgba(40,50,70,.45),rgba(40,50,70,0))}
.map{position:absolute;%(mappos)s;width:%(mw)dpx;transform:rotate(%(rot)sdeg);border-radius:8px;box-shadow:0 18px 50px rgba(20,15,10,.55),0 0 0 %(bd)dpx #f6ead0}
h1{position:absolute;left:0;right:0;top:%(ty)dpx;margin:0;text-align:center;display:flex;flex-direction:column;align-items:center;line-height:.9;
font:italic 900 %(fs)dpx/0.9 Georgia,'DejaVu Serif',serif;letter-spacing:-.02em}
h1 .a{color:#fff7e6;-webkit-text-stroke:%(st)dpx #4a3220;paint-order:stroke fill;filter:drop-shadow(0 6px 0 rgba(74,50,32,.35))}
h1 .b{color:#2f6f9a;font-size:.8em;-webkit-text-stroke:%(st2)dpx #fff7e6;paint-order:stroke fill;filter:drop-shadow(0 5px 0 rgba(74,50,32,.3))}
</style></head><body><div class=bg></div><div class=shade></div><img class=map src="data:image/png;base64,%(map)s"><h1><span class=a>Inkfog</span><span class=b>Isles</span></h1></body></html>"""
LAYOUT = {  # map position, map width, rotation, title top, font size
    "itch": ("right:22px;bottom:22px", 210, 4, 20, 92),
    "land": ("right:70px;bottom:70px", 560, 4, 50, 190),
    "port": ("left:50%;bottom:34px;margin-left:-210px", 420, -3, 50, 150),
    "sq": ("right:30px;bottom:30px", 290, 4, 40, 130),
}

with sync_playwright() as pw:
    import sys
    only = sys.argv[1].split(',') if len(sys.argv) > 1 else list(SIZES)
    for name, (w, h) in SIZES.items():
        if name not in only:
            continue
        s = Session(pw, w, h)
        s.open(1500)
        s.pg.evaluate(f"window.__game.startVoyage({SEED})")
        s.pg.evaluate("window.__game.timeScale = 3; window.__game.debugLayers({pr: 1})")
        g = s.info()
        pts = s.pg.evaluate("""() => { const g = window.__game, pts = [];
          for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2; let r = 114;
            while (r > 10 && g.height(Math.sin(a) * r, Math.cos(a) * r) < -2.4) r -= 1;
            let rr = r + 2; while (rr < 112 && g.height(Math.sin(a) * rr, Math.cos(a) * rr) > -1.5) rr += 1;
            pts.push([Math.sin(a) * rr, Math.cos(a) * rr]); }
          return pts; }""")
        for k, (x, z) in enumerate(pts[:30]):  # chart most of the coast (staged for the cover)
            s.pg.evaluate(f"window.__game.debugTeleport({x}, {z}); window.__game.debugReveal({x}, {z}, {22 if k % 3 else 34})"); s.wait_game(0.2)
        # a fine spot: near the first wonder, facing along the coast
        d = g["disc"][0]
        hx, hz = s.pg.evaluate(f"""() => {{ const g = window.__game; for (let r = 6; r < 30; r += 1) for (let a = 0; a < 6.28; a += .3) {{
            const x = {d['x']} + Math.sin(a) * r, z = {d['z']} + Math.cos(a) * r; if (g.height(x, z) < -2) return [x, z]; }} return [{d['x']}, {d['z']} + 8]; }}""")
        s.pg.evaluate(f"window.__game.debugTeleport({hx}, {hz}); window.__game.debugHeading(-0.9)")
        s.pg.mouse.move(w / 2, h / 2)
        for _ in range(6):
            s.pg.mouse.wheel(0, 300); s.pg.wait_for_timeout(150)
        s.wait_game(4)
        mp = s.pg.evaluate("window.__game.mapImage(true)").split(",", 1)[1]
        s.pg.add_style_tag(content=HIDE); s.pg.wait_for_timeout(1500)
        raw = s.pg.screenshot(); errs = list(s.errors)
        Path(f"/tmp/qa/inkfog/cover-raw-{name}.png").write_bytes(raw)
        pos, mw, rot, ty, fs = LAYOUT[name]
        s.close()
        b = pw.chromium.launch(); pg = b.new_page(viewport={"width": w, "height": h})
        pg.set_content(PAGE % dict(w=w, h=h, bg=base64.b64encode(raw).decode(), map=mp, mappos=pos, mw=mw, rot=rot, bd=max(4, mw // 60), ty=ty, fs=fs, st=max(3, fs // 22), st2=max(2, fs // 40)))
        pg.wait_for_timeout(800)
        png = pg.screenshot(); b.close()
        im = Image.open(io.BytesIO(png)).convert("RGB")
        im.save(OUT / f"inkfog-isles-{name}.jpg", quality=90)
        print("cover", name, im.size, "game errors:", errs)
        if name == "land":
            Image.open(io.BytesIO(png)).convert("RGB").resize((533, 300)).crop((26, 0, 506, 300)).save(ROOT / "src/games/inkfog-isles/thumb.webp", quality=82)
