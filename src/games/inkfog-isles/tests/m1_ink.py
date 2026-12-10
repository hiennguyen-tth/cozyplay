"""M1: watch the minimap ink itself after a real Space press (spyglass). Crops of the minimap over time."""
from harness import Session, sync_playwright, OUT
with sync_playwright() as pw:
    s = Session(pw, 1280, 720); s.open(2000)
    s.click("#bDaily"); s.pg.evaluate("window.__game.timeScale = 2")
    s.pg.keyboard.down("KeyW"); s.wait_game(5); s.pg.keyboard.up("KeyW")
    box = s.pg.locator("#mini").bounding_box()
    clip = {"x": box["x"] - 4, "y": box["y"] - 4, "width": box["width"] + 8, "height": box["height"] + 8}
    s.pg.keyboard.press("Space")
    for k in range(6):
        s.wait_game(0.6)
        i = s.info()
        s.pg.screenshot(path=str(OUT / f"m1-ink-{k}.png"), clip=clip)
        print(k, "inkQueue", i["inkQueue"], "cells", i["cnt"], "oil", i["oil"], "quill on:", s.pg.evaluate("document.querySelector('#quill').classList.contains('on')"))
    s.shot("m1-ink-full")
    s.click("#mini"); s.pg.wait_for_timeout(1500); s.shot("m1-ink-mapfull")
    print("errors", s.errors); s.close()
