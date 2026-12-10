"""Milestone 1: the first 60 seconds with real input. Desktop: click Play, hold the mouse on the sea, then
WASD; mobile: touch-hold (CDP touch events) and tap-to-waypoint. Screenshots + numbers at each step."""
import json, math, sys
from harness import Session, sync_playwright

def snap(s, tag, note=""):
    i = s.info()
    print(f"[{tag}] t={i['t'] and round(i['t'],1)} boat={i['boat']} oil={i['oil']} coast={i['coastPct']}% cells={i['cnt']} ink_q={i['inkQueue']} found={i['found']} score={i['score']} {note}")
    s.shot(tag)
    return i

with sync_playwright() as pw:
    # ---------- desktop ----------
    s = Session(pw, 1280, 720)
    s.open()
    s.shot("m1-d0-title")
    s.click("#bDaily")
    s.pg.evaluate("window.__game.timeScale = 2")  # headless SwiftShader runs at a few fps; see README
    s.wait_game(0.5)
    i0 = snap(s, "m1-d1-start")
    # hold the mouse on the sea up-left of the boat for 5 s
    s.pg.mouse.move(520, 220); s.pg.mouse.down(); s.wait_game(3)
    snap(s, "m1-d2-mousehold")
    s.pg.mouse.move(760, 200); s.wait_game(3)
    s.pg.mouse.up()
    i2 = snap(s, "m1-d3-afterhold")
    assert i2["boat"]["z"] < i0["boat"]["z"] - 5, "mouse steering did not move the boat north"
    # keyboard: W + A then W + D
    s.pg.keyboard.down("KeyW"); s.pg.keyboard.down("KeyA"); s.wait_game(1.5); s.pg.keyboard.up("KeyA")
    s.wait_game(1.5); s.pg.keyboard.down("KeyD"); s.wait_game(1.5); s.pg.keyboard.up("KeyD"); s.pg.keyboard.up("KeyW")
    i3 = snap(s, "m1-d4-keys")
    # sail toward the first wonder with the keyboard (bot reads info, presses keys)
    d0 = i3["disc"][0]
    print("first wonder:", d0)
    held = set()
    def hold(k, on):
        if on and k not in held: s.pg.keyboard.down(k); held.add(k)
        if not on and k in held: s.pg.keyboard.up(k); held.discard(k)
    for step in range(260):
        i = s.info()
        if d0["id"] in i["found"]: break
        b = i["boat"]; dx, dz = d0["x"] - b["x"], d0["z"] - b["z"]
        diff = math.atan2(dx, -dz) - b["h"]; diff = math.atan2(math.sin(diff), math.cos(diff))
        hold("KeyW", True); hold("KeyD", diff > 0.15); hold("KeyA", diff < -0.15)
        if step % 40 == 0 and step: s.pg.keyboard.press("Space")  # spyglass now and then
        s.wait_game(0.15)
    for k in list(held): hold(k, False)
    i4 = snap(s, "m1-d5-wonder", "(wonder found)" if d0["id"] in s.info()["found"] else "(NOT found)")
    s.pg.wait_for_timeout(1200); s.shot("m1-d5b-toast")
    s.click("#mini"); s.pg.wait_for_timeout(800); s.shot("m1-d6-mapfull"); s.click("#mfX")
    print("desktop errors:", s.errors, "gl driver notices:", s.gl_driver_msgs)
    s.close()

    # ---------- mobile ----------
    m = Session(pw, 390, 844, mobile=True)
    m.open()
    m.shot("m1-m0-title")
    m.click("#bDaily", touch=True)
    m.pg.evaluate("window.__game.timeScale = 2")
    m.wait_game(0.5)
    j0 = snap(m, "m1-m1-start")
    cdp = m.ctx.new_cdp_session(m.pg)
    def touch(t, x, y):
        cdp.send("Input.dispatchTouchEvent", {"type": t, "touchPoints": [] if t == "touchEnd" else [{"x": x, "y": y, "id": 1}]})
    touch("touchStart", 150, 260)
    for k in range(20):
        m.wait_game(0.2); touch("touchMove", 150 + k * 4, 260)
    j1 = snap(m, "m1-m2-touchhold")
    touch("touchEnd", 0, 0)
    m.pg.wait_for_timeout(500)
    m.pg.touchscreen.tap(300, 300)  # tap = waypoint
    m.wait_game(4)
    j2 = snap(m, "m1-m3-tapwaypoint")
    assert j1["boat"]["z"] < j0["boat"]["z"] - 3, "touch hold did not move the boat"
    print("mobile moved: hold dz=%.1f, tap dx=%.1f" % (j1["boat"]["z"] - j0["boat"]["z"], j2["boat"]["x"] - j1["boat"]["x"]))
    print("mobile errors:", m.errors, "gl driver notices:", m.gl_driver_msgs)
    m.close()
