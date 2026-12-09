#!/usr/bin/env python3
"""Mouse-look test with real mouse input. Headless Chromium's pointer-lock emulation reports absolute
positions as movementX (+x/-x pairs), so look is verified through the drag-to-look fallback that the game
uses when pointer lock is unavailable: the game runs in a sandboxed iframe without allow-pointer-lock."""
import sys, math
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from harness import Session, sync_playwright, ROOT

folder = sys.argv[1] if len(sys.argv) > 1 else str(ROOT / "src/games/hushlight")
with sync_playwright() as pw:
    s = Session(pw, folder, 1024, 640)
    s.pg.set_content(f'<body style="margin:0"><iframe id=f sandbox="allow-scripts allow-same-origin" src="{s.url}" style="border:0;width:1024px;height:640px"></iframe></body>')
    s.pg.wait_for_timeout(5000)
    fr = s.pg.frame_locator("#f")
    fr.locator("#newBtn").click(); s.pg.wait_for_timeout(2500)
    f = s.pg.frames[1]
    g = lambda: f.evaluate("window.__game.info().player")
    p0 = g()
    s.pg.mouse.move(512, 320); s.pg.mouse.down()
    s.pg.mouse.move(412, 300, steps=10); s.pg.mouse.up(); s.pg.wait_for_timeout(400)
    p1 = g()
    dyaw = math.atan2(math.sin(p1["yaw"] - p0["yaw"]), math.cos(p1["yaw"] - p0["yaw"])); dpitch = p1["pitch"] - p0["pitch"]
    print(f"drag 100px left, 20px up: yaw {p0['yaw']:.3f} -> {p1['yaw']:.3f} (d={dyaw:+.3f}, expect +0.220), pitch d={dpitch:+.3f} (expect +0.044)")
    locked = f.evaluate("!!document.pointerLockElement")
    errs = [e for e in s.errors if "GL Driver" not in e and "GPU stall" not in e]
    print("pointer locked:", locked, "console:", errs)
    ok = abs(dyaw - 0.22) < 0.05 and abs(dpitch - 0.044) < 0.03 and not locked
    print("MOUSELOOK", "PASS" if ok else "FAIL")
    s.close()
    sys.exit(0 if ok else 1)
