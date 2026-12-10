#!/usr/bin/env python3
"""Extra real-input checks: shooting star catch, rewarded 2x boost button, offline "While you were away" card.
Desktop 1280x720. Setup shortcuts (stated, not hidden): ?debug=1 debugEarn(400) to unlock the boost button and
helpers bought with key presses; the offline gap is simulated by moving the saved timestamp back 30 minutes.
Output: dist/qc/wrap-the-moon/extra-*.png, exit 1 on failure or console errors."""
import json, sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from playtest import serve, route, ARGS, GAMES, OUT
from playwright.sync_api import sync_playwright

srv = serve(GAMES); ok = True; res = {}
with sync_playwright() as pw:
    b = pw.chromium.launch(args=ARGS); ctx = b.new_context(viewport={"width": 1280, "height": 720}); pg = ctx.new_page()
    errs = []
    pg.on("console", lambda m: errs.append(m.text) if m.type in ("error", "warning") and "ReadPixels" not in m.text else None)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.route("**/*", route)
    url = f"http://127.0.0.1:{srv.server_address[1]}/wrap-the-moon/index.html"
    pg.goto(url + "?debug=1"); pg.wait_for_function("window.__game && window.__game.state==='title'", timeout=20000)
    bb = pg.locator("#bPlay").bounding_box(); pg.mouse.click(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2); pg.wait_for_timeout(800)
    pg.evaluate("__game.debugEarn(400)")
    for k in "1111222233334444": pg.keyboard.press(k); pg.wait_for_timeout(60)
    pg.wait_for_timeout(600)
    # boost: real click on the HUD button (ads stub -> ads.js grants the reward after its 3 s no-ad timeout)
    res["boost_offered"] = pg.locator("#bBoost").is_visible()
    if res["boost_offered"]:
        bb = pg.locator("#bBoost").bounding_box(); pg.mouse.click(bb["x"] + 20, bb["y"] + bb["height"] / 2)
        pg.wait_for_timeout(4500)
    res["boost_pill"] = pg.locator("#pBoost").is_visible(); pg.screenshot(path=str(OUT / "extra-boost.png"))
    # shooting star: wait (game time) until one appears, then click it
    t0 = time.time(); res["star_seen"] = False
    while time.time() - t0 < 400:
        if pg.evaluate("__game.info().star"):
            res["star_seen"] = True; pg.wait_for_timeout(1200)
            w0 = pg.evaluate("__game.info().W"); pg.screenshot(path=str(OUT / "extra-star.png"))
            bb = pg.locator("#star").bounding_box(); pg.mouse.click(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2)
            pg.wait_for_timeout(300); w1 = pg.evaluate("__game.info().W"); res["star_gain"] = w1 - w0
            pg.screenshot(path=str(OUT / "extra-star-caught.png")); break
        pg.wait_for_timeout(500)
    pg.wait_for_timeout(5500)  # autosave
    # offline: move the save's timestamp back 30 minutes, reload, Continue, Collect
    # (done in an init script on the next load, because leaving the page saves a fresh timestamp first)
    pg.add_init_script("if (!sessionStorage.getItem('shifted')) { sessionStorage.setItem('shifted', '1'); const k='cozyplay.wrap-the-moon', j=JSON.parse(localStorage.getItem(k)); j.SAVE.last -= 1800000; localStorage.setItem(k, JSON.stringify(j)); }")
    pg.goto(url); pg.wait_for_function("window.__game && window.__game.state==='title'", timeout=20000)
    w0 = pg.evaluate("__game.info().W")
    bb = pg.locator("#bPlay").bounding_box(); pg.mouse.click(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2); pg.wait_for_timeout(1200)
    res["away_card"] = pg.locator("#aGet").is_visible(); pg.screenshot(path=str(OUT / "extra-away.png"))
    if res["away_card"]:
        bb = pg.locator("#aGet").bounding_box(); pg.mouse.click(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2); pg.wait_for_timeout(500)
    res["away_gain"] = pg.evaluate("__game.info().W") - w0
    res["errors"] = errs
    b.close()
srv.shutdown()
ok = res.get("boost_pill") and res.get("star_seen") and res.get("star_gain", 0) > 0 and res.get("away_card") and res["away_gain"] > 0 and not errs
print(json.dumps(res)); (OUT / "extras.json").write_text(json.dumps(res, indent=1))
sys.exit(0 if ok else 1)
