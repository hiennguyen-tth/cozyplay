#!/usr/bin/env python3
"""Dev-only (needs Pillow): social-share images for the website pages -> src/static/og/.
  <slug>.jpg  each game's thumb.webp as a JPEG (480x300; JPEG because some link previews still skip WebP)
  home.jpg    1200x630 grid of the game thumbs for the home page / info pages
The build never runs this; re-run it by hand after a thumbnail changes, then commit the JPEGs.
The portal builds do not read src/static/og (website layer only)."""
import json, pathlib
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "src" / "static" / "og"
OUT.mkdir(parents=True, exist_ok=True)
games = json.loads((ROOT / "site.json").read_text())["games"]
thumbs = []
for slug in games:
    t = ROOT / "src" / "games" / slug / "thumb.webp"
    if not t.exists():
        continue
    im = Image.open(t).convert("RGB")
    im.save(OUT / f"{slug}.jpg", "JPEG", quality=84, optimize=True, progressive=True)
    thumbs.append(im)
W, H, cols, rows, gap = 1200, 630, 4, 3, 10
cw = (W - gap * (cols + 1)) // cols
ch = (H - gap * (rows + 1)) // rows
canvas = Image.new("RGB", (W, H), (27, 20, 51))
for i in range(cols * rows):
    im = thumbs[i % len(thumbs)]
    # cover-crop the 16:10 thumb into the cell
    s = max(cw / im.width, ch / im.height)
    r = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x0, y0 = (r.width - cw) // 2, (r.height - ch) // 2
    canvas.paste(r.crop((x0, y0, x0 + cw, y0 + ch)), (gap + (i % cols) * (cw + gap), gap + (i // cols) * (ch + gap)))
canvas.save(OUT / "home.jpg", "JPEG", quality=82, optimize=True, progressive=True)
print("wrote", len(thumbs), "game images + home.jpg ->", OUT)
