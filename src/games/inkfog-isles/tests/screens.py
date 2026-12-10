"""Screenshots of every UI panel at 1280x720, 390x844 and landscape phone 844x390 (real clicks/taps)."""
from harness import Session, sync_playwright
with sync_playwright() as pw:
    for (w, h, mob) in [(1280, 720, False), (390, 844, True), (844, 390, True)]:
        s = Session(pw, w, h, mobile=mob); s.open(2000); tag = f"ui-{w}x{h}"
        s.shot(f"{tag}-title")
        s.click("#bHow", touch=mob); s.pg.wait_for_timeout(600); s.shot(f"{tag}-howto"); s.click("#mOk", touch=mob)
        s.click("#bSet", touch=mob); s.pg.wait_for_timeout(600); s.shot(f"{tag}-settings"); s.click("#mOk", touch=mob)
        s.click("#bLB", touch=mob); s.pg.wait_for_timeout(1200); s.shot(f"{tag}-lb"); s.click("#cozy-lb .x", touch=mob)
        s.click("#bAtlas", touch=mob); s.pg.wait_for_timeout(500); s.shot(f"{tag}-atlas-empty"); s.click("#mOk", touch=mob)
        s.click("#bDaily", touch=mob); s.pg.evaluate("window.__game.timeScale = 2"); s.wait_game(3)
        s.shot(f"{tag}-play")
        s.click("#mini", touch=mob); s.pg.wait_for_timeout(700); s.shot(f"{tag}-mapfull"); s.click("#mfX", touch=mob)
        s.click("#bPause", touch=mob); s.pg.wait_for_timeout(600); s.shot(f"{tag}-pause")
        print(tag, "state while paused:", s.info()["state"]); s.click("#mRes", touch=mob)
        print(tag, "errors:", s.errors)
        s.close()
