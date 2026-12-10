"""Quick visual check: title + 6 s of real sailing (W held) at desktop and phone sizes."""
import sys
from harness import Session, sync_playwright
tag = sys.argv[1] if len(sys.argv) > 1 else "q"
with sync_playwright() as pw:
    for (w, h, mob) in [(1280, 720, False), (390, 844, True)]:
        s = Session(pw, w, h, mobile=mob); s.open(2500)
        s.shot(f"{tag}-{w}-title")
        s.click("#bDaily", touch=mob); s.pg.evaluate("window.__game.timeScale = 2")
        s.pg.keyboard.down("KeyW"); s.wait_game(6); s.pg.keyboard.up("KeyW"); s.wait_game(1)
        s.shot(f"{tag}-{w}-play")
        print(w, s.info()["coastPct"], s.errors)
        s.close()
