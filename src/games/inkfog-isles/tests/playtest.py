"""Full playtest with real input. Usage: python3 playtest.py desktop|mobile
Flow: title -> daily isle -> sail a coastal loop (bot reads __game.info() and presses keys / holds touch) ->
spyglass -> wonders -> oil runs low naturally -> sail home -> click Dock -> results -> nickname typed ->
Export map image (download checked) -> leaderboard panel -> reload: same island -> settings persist -> atlas.
Then a voyage where the lamp goes out (oil lowered with debugOil to save time; disclosed) -> towed-home results.
Game time runs at timeScale 2 (software WebGL in a 2-core container renders a few fps)."""
import json, math, sys, time
from pathlib import Path
from PIL import Image
from harness import Session, sync_playwright, OUT
from bot import sail

MODE = sys.argv[1] if len(sys.argv) > 1 else "desktop"
MOB = MODE == "mobile"
W, H = (390, 844) if MOB else (1280, 720)
TAG = "m" if MOB else "d"
log = []


def note(*a):
    s = " ".join(str(x) for x in a)
    print(s, flush=True)
    log.append(s)


class Pilot:
    """Steers with real input: keyboard on desktop, one held CDP touch on mobile."""

    def __init__(self, s):
        self.s, self.held, self.touching = s, set(), False
        if MOB:
            self.cdp = s.ctx.new_cdp_session(s.pg)

    def key(self, k, on):
        if on and k not in self.held:
            self.s.pg.keyboard.down(k); self.held.add(k)
        if not on and k in self.held:
            self.s.pg.keyboard.up(k); self.held.discard(k)

    def touch(self, kind, x=0, y=0):
        self.cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [] if kind == "touchEnd" else [{"x": x, "y": y, "id": 7}]})

    def toward(self, i, tx, tz, reverse=False):
        b = i["boat"]
        dx, dz = tx - b["x"], tz - b["z"]
        if MOB:
            d = math.hypot(dx, dz) or 1
            k = 150 if not reverse else -150
            x, y = W / 2 + dx / d * k, H * 0.55 + dz / d * k
            self.touch("touchMove" if self.touching else "touchStart", x, y)
            self.touching = True
            return
        diff = math.atan2(dx, -dz) - b["h"]
        diff = math.atan2(math.sin(diff), math.cos(diff))
        self.key("KeyS", reverse); self.key("KeyW", not reverse)
        self.key("KeyD", diff > 0.12 if not reverse else diff < -0.12)
        self.key("KeyA", diff < -0.12 if not reverse else diff > 0.12)

    def stop(self):
        for k in list(self.held):
            self.key(k, False)
        if MOB and self.touching:
            self.touch("touchEnd"); self.touching = False


def ring(s):
    """Sea waypoints hugging the coast, starting near the harbour (south) going clockwise."""
    return s.pg.evaluate("""() => { const g = window.__game, pts = [];
      for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; let r = 114;
        while (r > 10 && g.height(Math.sin(a) * r, Math.cos(a) * r) < -2.4) r -= 1;
        let rr = Math.min(108, r + 7); while (rr < 110 && g.height(Math.sin(a) * rr, Math.cos(a) * rr) > -1.2) rr += 1;
        pts.push([Math.sin(a) * rr, Math.cos(a) * rr]); }
      return pts; }""")


def press_space(s):
    if MOB:
        s.click("#bSpy", touch=True)
    else:
        s.pg.keyboard.press("Space")


def voyage(s, pilot, home_at=32, max_game_s=260):
    pts = ring(s)
    i = s.info()
    idx, last_spy, stuck_t, last_pos, going_home = 1, 0, i["t"], (i["boat"]["x"], i["boat"]["z"]), False
    shots = {"wonder": False, "low": False, "mid": False, "spy": False}
    path_home = []
    while True:
        i = s.info()
        if i["state"] != "playing":
            break
        t, b = i["t"], i["boat"]
        if t > max_game_s:
            note("bot: max game time reached"); break
        if i["found"] and not shots["wonder"]:
            shots["wonder"] = True; s.shot(f"{TAG}-03-first-wonder"); note("first wonder at t=%.1f" % t, i["found"])
        if t > 40 and not shots["mid"]:
            shots["mid"] = True; s.shot(f"{TAG}-04-midvoyage"); note("mid:", {k: i[k] for k in ("oil", "coastPct", "score", "found", "cnt")})
        if i["low"] and not shots["low"]:
            shots["low"] = True; s.shot(f"{TAG}-06-low-oil"); note("LOW OIL at t=%.1f oil=%s" % (t, i["oil"]))
        if not going_home and i["oil"] < home_at:
            going_home = True
            n = len(pts)
            back = list(range(idx - 1, -1, -1)); fwd = list(range(idx, n))
            path_home = [pts[k] for k in (back if len(back) <= len(fwd) else fwd)] + [[i["harbor"]["x"], i["harbor"]["z"] - 9], [i["harbor"]["x"], i["harbor"]["z"]]]
            note("heading home at t=%.1f oil=%.1f via %d waypoints" % (t, i["oil"], len(path_home)))
        if i["dockVisible"] and going_home:
            pilot.stop(); s.wait_game(0.3)
            s.shot(f"{TAG}-07-dock-button")
            s.click("#bDock", touch=MOB)
            note("clicked Dock at t=%.1f oil=%.1f" % (t, i["oil"]))
            break
        if going_home:
            tx, tz = path_home[0]
            if math.hypot(tx - b["x"], tz - b["z"]) < 6 and len(path_home) > 1:
                path_home.pop(0); continue
        else:
            tx, tz = pts[idx % len(pts)]
            if math.hypot(tx - b["x"], tz - b["z"]) < 7:
                idx += 1; continue
        if t - last_spy > 11 and i["oil"] > home_at + 12 and not going_home:
            last_spy = t; press_space(s)
            if not shots["spy"]:
                shots["spy"] = True; s.wait_game(0.5); s.shot(f"{TAG}-05-spyglass"); note("spyglass used at t=%.1f" % t)
        # stuck: back off
        if t - stuck_t > 3:
            if math.hypot(b["x"] - last_pos[0], b["z"] - last_pos[1]) < 2:
                side = 1 if int(t) % 2 else -1
                note("bot stuck at", b, "-> backing off, then sliding", "left" if side < 0 else "right")
                pilot.stop()
                if not MOB:
                    pilot.toward(i, tx, tz, reverse=True); s.wait_game(1.0); pilot.stop()
                dx, dz = tx - b["x"], tz - b["z"]
                for _ in range(8):  # sail along the coast (perpendicular to the blocked heading)
                    j = s.info(); pilot.toward(j, j["boat"]["x"] - dz * side, j["boat"]["z"] + dx * side); s.wait_game(0.25)
                pilot.stop()
                if not going_home:
                    idx += 1
            stuck_t, last_pos = t, (b["x"], b["z"])
        pilot.toward(i, tx, tz)
        s.wait_game(0.25)
    pilot.stop()


def check_png(p):
    im = Image.open(p).convert("RGB")
    small = im.resize((60, 78))
    px = list(small.getdata())
    lum = [sum(c) / 3 for c in px]
    mean = sum(lum) / len(lum)
    var = sum((l - mean) ** 2 for l in lum) / len(lum)
    return im.size, round(mean, 1), round(var, 1)


with sync_playwright() as pw:
    s = Session(pw, W, H, mobile=MOB)
    s.open(2500)
    s.shot(f"{TAG}-00-title")
    t0 = s.info()
    note("title island:", t0["name"], "seed", t0["seed"], "hash", t0["islandHash"])
    s.click("#bDaily", touch=MOB)
    s.pg.evaluate("window.__game.timeScale = 3")
    s.wait_game(1.5)
    s.shot(f"{TAG}-01-start")
    s.pg.evaluate("window.__game.perf()")
    s.wait_game(3)
    perf = s.pg.evaluate("window.__game.perf()"); note("perf start:", perf)
    s.shot(f"{TAG}-02-sailing")
    names = {"first-wonder": "03-first-wonder", "spyglass": "05-spyglass", "low-oil": "06-low-oil", "dock-button": "07-dock-button"}
    bot = sail(s, MOB, shot=lambda n: s.shot(f"{TAG}-{names.get(n, n)}"))
    note("bot (pointer only):", json.dumps(bot))
    s.pg.wait_for_function("window.__game.state === 'over'", timeout=60000)
    s.pg.wait_for_timeout(2500)
    r = s.info()["result"]
    note("RESULT:", json.dumps(r))
    s.shot(f"{TAG}-08-results")
    # nickname typed for real
    if s.pg.locator("#nkI").count():
        s.pg.locator("#nkI").scroll_into_view_if_needed()
        s.click("#nkI", touch=MOB); s.pg.keyboard.type("QA Gull"); s.click("#nkB", touch=MOB)
        s.pg.wait_for_timeout(800)
    posts = [a for a in s.api if a[0] == "POST"]
    note("API posts:", posts)
    # export the map image
    s.pg.locator("#mExp").scroll_into_view_if_needed()
    with s.pg.expect_download(timeout=60000) as dl:
        s.click("#mExp", touch=MOB)
    d = dl.value
    png = OUT / f"{TAG}-export.png"
    d.save_as(str(png))
    note("export:", d.suggested_filename, png.stat().st_size, "bytes; size/mean/variance:", check_png(png))
    s.pg.wait_for_timeout(600)
    s.shot(f"{TAG}-09-results-after-export")
    s.pg.locator("#mLB").scroll_into_view_if_needed()
    s.click("#mLB", touch=MOB); s.pg.wait_for_timeout(1500); s.shot(f"{TAG}-10-leaderboard")
    s.pg.keyboard.press("Escape"); s.pg.wait_for_timeout(300)
    s.pg.locator("#mHome").scroll_into_view_if_needed()
    s.click("#mHome", touch=MOB); s.pg.wait_for_timeout(3500)
    note("after Home:", s.info()["state"])
    s.shot(f"{TAG}-11-title-after")
    # settings: music off, ink colour stays sepia (rank-locked), persist across reload
    s.click("#bSet", touch=MOB); s.pg.wait_for_timeout(500); s.shot(f"{TAG}-12-settings")
    s.click("#tM", touch=MOB); s.pg.wait_for_timeout(200); s.click("#mOk", touch=MOB)
    fame = s.info()["fame"]
    # reload: same daily island, saved settings/fame
    s.pg.reload(); s.pg.wait_for_function("window.__game && window.__game.state === 'title'", timeout=60000); s.pg.wait_for_timeout(1500)
    t1 = s.info()
    note("after reload:", t1["name"], t1["islandHash"], "same island:", t1["islandHash"] == t0["islandHash"] and t1["name"] == t0["name"],
         "settings:", t1["settings"], "fame:", t1["fame"], "(was", fame, ")")
    s.click("#bSet", touch=MOB); s.pg.wait_for_timeout(400)
    note("music toggle after reload aria-pressed =", s.pg.get_attribute("#tM", "aria-pressed"))
    s.click("#mOk", touch=MOB)
    s.click("#bAtlas", touch=MOB); s.pg.wait_for_timeout(800); s.shot(f"{TAG}-13-atlas")
    note("atlas entries:", s.pg.locator(".atlas figure").count())
    s.click("#mOk", touch=MOB)
    # fresh context (no storage): still the same island
    s2 = s.ctx.browser.new_context(viewport={"width": W, "height": H})
    p2 = s2.new_page(); p2.route("**/*", s.route); p2.goto(s.url, timeout=120000)
    p2.wait_for_function("window.__game && window.__game.state === 'title'", timeout=60000)
    h2 = p2.evaluate("window.__game.info().islandHash"); n2 = p2.evaluate("window.__game.info().name")
    note("fresh context island:", n2, h2, "same:", h2 == t0["islandHash"])
    s2.close()
    # lamp-out path in a voyage
    s.click("#bVoy", touch=MOB); s.pg.evaluate("window.__game.timeScale = 3"); s.wait_game(1)
    s.pg.evaluate("window.__game.debugOil(9)")  # shortcut to the end of the tank (disclosed)
    s.wait_game(1.5); s.shot(f"{TAG}-13b-low-oil-warning"); note("low flag after debugOil:", s.info()["low"])
    pilot = Pilot(s)
    i = s.info()
    while s.info()["state"] == "playing":
        i = s.info(); pilot.toward(i, i["boat"]["x"] + 20, i["boat"]["z"] - 40); s.wait_game(0.3)
    pilot.stop()
    note("state after oil ran out:", s.info()["state"])
    s.shot(f"{TAG}-14-lamp-out")
    s.pg.wait_for_selector("#mTow", timeout=30000)
    s.shot(f"{TAG}-15-lamp-out-modal")
    s.click("#mTow", touch=MOB)
    s.pg.wait_for_function("window.__game.state === 'over'", timeout=30000); s.pg.wait_for_timeout(2500)
    note("towed result:", json.dumps(s.info()["result"]))
    s.shot(f"{TAG}-16-towed-results")
    note("console errors:", s.errors, "| GL driver notices:", s.gl_driver_msgs)
    note("perf end:", s.pg.evaluate("window.__game.perf()"))
    s.close()
(OUT / f"playtest-{MODE}.log").write_text("\n".join(log))
