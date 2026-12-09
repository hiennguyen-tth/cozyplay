#!/usr/bin/env python3
"""Screenshots at 1280x720 and 1920x1080 plus a contact sheet.
Mid-game states are reached by loading the save files that tests/playthrough.py wrote at each area entry
(the same thing the game's Continue button does). Everything after that uses real input.

  python3 src/games/hushlight/tests/screens.py --saves /tmp/qa/hushlight --out /tmp/qa/screens [--folder dist/jam/hushlight]
"""
import argparse, json, sys, math
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from harness import Session, sync_playwright, ROOT
from bot import Bot, norm

ap = argparse.ArgumentParser()
ap.add_argument("--folder", default=str(ROOT / "src/games/hushlight"))
ap.add_argument("--saves", default="/tmp/qa/hushlight")
ap.add_argument("--out", default="/tmp/qa/screens")
ap.add_argument("--sizes", default="1280x720,1920x1080")
A = ap.parse_args()
OUT = Path(A.out); OUT.mkdir(parents=True, exist_ok=True)
SAVES = Path(A.saves)
shots = []


def seed(s, name):
    if name:
        data = (SAVES / f"save-{name}.json").read_text()
        s.ctx.add_init_script("try{localStorage.setItem('cozyplay.hushlight', %s)}catch(e){}" % json.dumps(data))


def snap(s, tag, size):
    p = OUT / f"{size}-{tag}.png"; s.pg.screenshot(path=str(p)); shots.append(p); print("shot", p.name, flush=True)


def turn(s, key, ms):
    s.pg.keyboard.down(key); s.pg.wait_for_timeout(ms); s.pg.keyboard.up(key); s.pg.wait_for_timeout(400)


with sync_playwright() as pw:
    for size in A.sizes.split(","):
        w, h = map(int, size.split("x"))
        # title, new game, tutorial
        s = Session(pw, A.folder, w, h); s.open(5000)
        snap(s, "01-title", size)
        s.pg.click("#newBtn"); s.pg.wait_for_timeout(4500); snap(s, "02-greenhouse-start", size)
        turn(s, "ArrowRight", 450); s.pg.keyboard.down("KeyW"); s.pg.wait_for_timeout(900); s.pg.keyboard.up("KeyW"); s.pg.wait_for_timeout(600)
        snap(s, "03-greenhouse-beam", size)
        s.pg.keyboard.press("Escape"); s.pg.wait_for_timeout(500); snap(s, "04-pause", size)
        s.pg.click("#pSetBtn"); s.pg.wait_for_timeout(400); snap(s, "05-settings", size)
        s.pg.click("#setClose"); s.pg.click("#resumeBtn"); s.pg.wait_for_timeout(300)
        errs = list(s.errors); s.close()
        # areas from saves
        for name, tag, keys in (("library", "06-library", [("ArrowLeft", 500)]), ("dome", "07-dome", [("ArrowRight", 300)]), ("finale", "08-finale", [])):
            s = Session(pw, A.folder, w, h); seed(s, name); s.open(5000)
            s.pg.click("#contBtn"); s.pg.wait_for_timeout(6000)
            for k, ms in keys:
                turn(s, k, ms)
            snap(s, tag, size)
            if name == "finale":
                b = Bot(s)
                b.choose("M"); snap(s, "09-ending-lullaby", size)
                s.pg.click("#endCredits"); s.pg.wait_for_timeout(800); snap(s, "10-credits", size)
            errs += s.errors; s.close()
        errs = [e for e in errs if "GL Driver" not in e and "GPU stall" not in e]
        print(size, "console errors:", errs[:5])

# contact sheet
from PIL import Image, ImageDraw
tiles = [Image.open(p) for p in shots]
tw, th = 480, 270
cols = 4
rows = math.ceil(len(tiles) / cols)
sheet = Image.new("RGB", (cols * tw, rows * (th + 22)), (12, 14, 24))
d = ImageDraw.Draw(sheet)
for i, (im, p) in enumerate(zip(tiles, shots)):
    x, y = (i % cols) * tw, (i // cols) * (th + 22)
    sheet.paste(im.convert("RGB").resize((tw, th)), (x, y))
    d.text((x + 6, y + th + 4), p.stem, fill=(220, 226, 255))
sheet.save(OUT / "contact-sheet.png")
print("contact sheet:", OUT / "contact-sheet.png")
