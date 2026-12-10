"""Tap-to-course with real taps (phone): taps on land must end at the shore cleanly (course cleared, boat floating,
not grinding), taps on water must be reached. Reports each case."""
import json, math
from harness import Session, sync_playwright
with sync_playwright() as pw:
    s = Session(pw, 390, 844, mobile=True); s.open(1200)
    s.click("#bDaily", touch=True); s.pg.evaluate("window.__game.timeScale = 3"); s.wait_game(0.5)
    res = []
    # tap far north (likely the island), then several taps in different directions
    for k, (dx, dy) in enumerate([(0, -330), (150, -250), (-150, -250), (160, 60), (-160, 100), (0, -330)]):
        i = s.info(); sc = i["scr"]
        x, y = max(20, min(370, sc["x"] + dx)), max(260, min(700, sc["y"] + dy))
        s.pg.touchscreen.tap(x, y)
        p0 = (i["boat"]["x"], i["boat"]["z"]); s.wait_game(0.3)
        t0 = s.info()["t"]; hist = []
        while s.info()["t"] - t0 < 14:
            j = s.info(); hist.append((j["boat"]["x"], j["boat"]["z"], j["boat"]["v"])); s.wait_game(0.5)
        j = s.info()
        moving_tail = max(abs(h[2]) for h in hist[-4:])
        ground = s.pg.evaluate(f"window.__game.height({j['boat']['x']}, {j['boat']['z']})")
        res.append(dict(tap=k, moved=round(math.hypot(j['boat']['x'] - p0[0], j['boat']['z'] - p0[1]), 1), end=j["boat"],
                        speed_last2s=round(moving_tail, 2), depth_under_boat=round(ground, 2), state=j["state"]))
        print(json.dumps(res[-1]), flush=True)
        s.shot(f"tap-{k}")
    print("errors:", s.errors)
    s.close()
