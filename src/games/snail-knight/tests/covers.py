#!/usr/bin/env python3
"""Cover images in the CozyPlay cover style (big white title with a coloured outline at the bottom, over an in-engine
render). The render is the real game: a save with a geared-up knight is generated with the game's own logic.js (node),
injected into localStorage, the player clicks Ride (real click) and the shot is taken when the encounter camera frames
the knight and a foe; all HTML UI is hidden for the render.
Output: dist/covers/snail-knight-{land,port,sq,itch}.jpg (1920x1080, 800x1200, 800x800, 630x500) and thumb.webp (480x300).

  python3 src/games/snail-knight/tests/covers.py [land,port,sq,itch]
"""
import base64, io, json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from harness import Session, sync_playwright, ROOT
from PIL import Image

GAME = ROOT / "src" / "games" / "snail-knight"
OUT = ROOT / "dist" / "covers"
OUT.mkdir(parents=True, exist_ok=True)
SAVE_JS = r"""
import * as L from '%s/logic.js';
const st = L.newGame(424242);
const mk = (s, r, k) => { const it = L.makeItem(st, s, 6, r, 3); it.k = k; it.v = L.itemVal(s, 6, r); return it; };
st.gear = { lance: mk('lance', 4, 3), shell: mk('shell', 3, 3), helm: mk('helm', 3, 1), lantern: mk('lantern', 2, 1), bags: mk('bags', 1, 2) };
st.lv = 9; st.dist = 2600; st.coins = 1840;
st.stops = [{ d: 2600, t: 'fork', routes: [{ b: 3, d: 1, loot: 'gear' }] }]; st.si = 0;
L.chooseRoute(st, st.stops[0].routes[0]);
st.stops[0] = { d: 2600 + 9, t: 'foe', id: '%s' };
st.marks = [{ d: 2600 + 30, id: 'mill', side: -1 }];
st.hp = L.stats(st).hp; st.atlas.b = { meadow: 1, shroom: 1, orchard: 1 };
console.log(JSON.stringify({ st, t: Date.now(), set: { sfx: 0, mus: 0, auto: 0, rm: 0 }, daily: {}, streak: { n: 3, last: 0 }, tut: 1, esp: 0 }));
"""
VIEWS = {"land": (1920, 1080, 150, "scare"), "port": (800, 1200, 112, "scare", (1000, 1000)), "sq": (800, 800, 104, "scare"), "itch": (630, 500, 70, "scare")}
PAGE = """<!doctype html><html><head><style>
html,body{margin:0;width:%dpx;height:%dpx;overflow:hidden;background:#000}
.bg{position:absolute;inset:0;background:url(data:image/png;base64,%s) center/cover}
.shade{position:absolute;left:0;right:0;bottom:0;height:40%%;background:linear-gradient(180deg,rgba(40,25,10,0),rgba(40,25,10,.55))}
h1{position:absolute;left:0;right:0;bottom:%dpx;margin:0;text-align:center;font:900 %dpx/0.95 'Nunito','Montserrat','Archivo Black',sans-serif;
letter-spacing:-.01em;color:#fff;-webkit-text-stroke:%dpx #5bbf4a;paint-order:stroke fill;text-shadow:0 8px 24px rgba(0,0,0,.45)}
</style></head><body><div class=bg></div><div class=shade></div><h1>%s</h1></body></html>"""
HIDE = "() => { const s = document.createElement('style'); s.textContent = 'body > *:not(canvas){visibility:hidden!important}'; document.head.appendChild(s); }"

with sync_playwright() as pw:
    only = sys.argv[1].split(",") if len(sys.argv) > 1 else list(VIEWS)
    for name, (w, h, fs, foe, *rv) in VIEWS.items():
        if name not in only:
            continue
        rw, rh = rv[0] if rv else (w, h)
        js = SAVE_JS % (GAME.as_posix(), foe)
        save = subprocess.run(["node", "--input-type=module", "-e", js], capture_output=True, text=True, check=True).stdout.strip()
        s = Session(pw, rw, rh)
        s.ctx.add_init_script("try{localStorage.setItem('cozyplay.snail-knight', %s)}catch(e){}" % json.dumps(save))
        s.open(4500)
        s.click("#bRide")
        s.pg.evaluate("window.__game.timeScale = 3")
        s.wait_for("window.__game.info().card", 60000)
        s.pg.evaluate("window.__game.timeScale = 1")
        s.pg.wait_for_timeout(5000)  # camera settles on the encounter
        s.pg.evaluate(HIDE)
        s.pg.wait_for_timeout(600)
        raw = s.pg.screenshot()
        errs = [e for e in s.errors if "Failed to load resource" not in e and "GPU stall" not in e]
        s.close()
        if rv:  # portrait cover: square render (landscape framing), scaled and centre-cropped to 800x1200
            im0 = Image.open(io.BytesIO(raw)).convert("RGB").resize((h, h), Image.LANCZOS)
            x0 = h - w - int(h * 0.02)  # knight and shell sit right of centre in this framing; keep them whole
            im0 = im0.crop((x0, 0, x0 + w, h))
            bio = io.BytesIO(); im0.save(bio, "PNG"); raw = bio.getvalue()
        Path(f"/tmp/qa/sk/cover-raw-{name}.png").write_bytes(raw)
        title = "Snail Knight" if name != "port" else "Snail<br>Knight"
        b = pw.chromium.launch(); pg = b.new_page(viewport={"width": w, "height": h})
        pg.set_content(PAGE % (w, h, base64.b64encode(raw).decode(), int(h * 0.06), fs, max(8, fs // 8), title))
        pg.wait_for_timeout(500)
        png = pg.screenshot(); b.close()
        im = Image.open(io.BytesIO(png)).convert("RGB")
        im.save(OUT / f"snail-knight-{name}.jpg", quality=90)
        print("cover", OUT / f"snail-knight-{name}.jpg", im.size, "errors:", errs)
        if name == "land":
            im.resize((480, 270), Image.LANCZOS)
            t = Image.new("RGB", (480, 300))
            t.paste(im.resize((534, 300), Image.LANCZOS).crop((27, 0, 507, 300)))
            t.save(GAME / "thumb.webp", quality=85)
            print("thumb", GAME / "thumb.webp")
