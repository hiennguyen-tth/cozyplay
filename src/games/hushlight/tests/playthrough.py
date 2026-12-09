#!/usr/bin/env python3
"""Hushlight full playthrough with REAL inputs (keyboard + mouse clicks on UI buttons).
window.__game.info() is only READ (positions, grid, puzzle state) to steer the bot; nothing is skipped.

  python3 src/games/hushlight/tests/playthrough.py [--folder dist/jam/hushlight] [--out /tmp/qa/hushlight]

Covers: title -> settings/how-to -> New game -> tutorial greenhouse -> library -> star dome -> finale,
all 5 pages, reload + Continue, pause menu, every ending (Morning Moon, Lullaby, Long Night) via
Continue from the title, endings list, credits. Fails on console errors/warnings, softlocks (no progress
in time) or missing endings. Screenshots of every stage and the save file at each area go to --out.
"""
import argparse, sys, time, json
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from harness import Session, sync_playwright, ROOT
import bot as B
from bot import Bot, SoftLock, log, norm

ap = argparse.ArgumentParser()
ap.add_argument("--folder", default=str(ROOT / "src/games/hushlight"))
ap.add_argument("--out", default="/tmp/qa/hushlight")
ap.add_argument("--w", type=int, default=960)
ap.add_argument("--h", type=int, default=540)
ap.add_argument("--start", default="", help="debug only: begin from a dumped save (library|dome|finale)")
A = ap.parse_args()
OUT = Path(A.out); OUT.mkdir(parents=True, exist_ok=True)


def dump(s, name):
    (OUT / f"save-{name}.json").write_text(s.pg.evaluate("localStorage.getItem('cozyplay.hushlight')"))


def greenhouse(s, b):
    b.snap("title")
    # settings via real clicks: turn off high quality (faster software rendering), check panels
    s.pg.click("#setBtn"); s.pg.wait_for_timeout(400); b.snap("settings")
    s.pg.click("#sHq"); s.pg.click("#setClose")
    s.pg.click("#howBtn"); s.pg.wait_for_timeout(300); b.snap("howto"); s.pg.click("#howM .close")
    s.pg.click("#newBtn"); s.pg.wait_for_timeout(2500)
    assert s.state() == "playing"
    # mouse-look: press on the view (requests pointer lock) and drag
    y0 = b.info()["player"]["yaw"]
    s.pg.mouse.move(A.w // 2, A.h // 2); s.pg.mouse.down(button="right")
    s.pg.mouse.move(A.w // 2 - 40, A.h // 2, steps=4); s.pg.mouse.up(button="right"); s.pg.wait_for_timeout(300)
    log("mouse look: yaw %.3f -> %.3f, pointer locked=%s" % (y0, b.info()["player"]["yaw"], s.pg.evaluate("!!document.pointerLockElement")))
    if s.pg.evaluate("!!document.pointerLockElement"):
        s.pg.keyboard.press("Escape"); s.pg.wait_for_timeout(300)
        if s.state() == "paused":
            s.pg.click("#resumeBtn"); s.pg.wait_for_timeout(300)
    b.snap("start")
    b.hold("KeyW", 1200); b.hold("KeyS", 600)
    b.guard()  # winds the torch (tutorial)
    b.snap("tutorial-wound")
    # regression: spin about two full turns (yaw used to grow unbounded and break all targeting)
    b.hold("ArrowLeft", 6000)
    log("spun: yaw now %.2f" % b.info()["player"]["yaw"])
    b.set_mirror(5, 5, "\\")
    assert b.latched() == 1, "greenhouse sigil"
    b.snap("greenhouse-solved")
    b.take(14, 6, "jar 1")
    b.take(13, 7, "page 1")
    # pause menu with Escape, then resume
    if s.state() == "playing":
        s.pg.keyboard.press("Escape"); s.pg.wait_for_timeout(400)
    assert s.state() == "paused", s.state(); b.snap("pause")
    s.pg.click("#resumeBtn"); s.pg.wait_for_timeout(500)
    assert s.state() == "playing", s.state()
    t0 = time.time()
    while not b.info()["tut"].get("hush") and time.time() - t0 < 40:
        if not b.guard():
            i = b.info(); b.turn_to(norm(i["player"]["yaw"] + 1.2), budget=2)
    log("tutorial hush done:", b.info()["tut"].get("hush"))
    b.exit_via(18, 4, "greenhouse exit")
    b.snap("library"); dump(s, "library")
    # reload + Continue
    s.pg.wait_for_timeout(1000)
    s.pg.reload(); s.pg.wait_for_timeout(5000)
    assert s.state() == "title"
    assert s.pg.is_visible("#contBtn"), "continue not visible"
    b.snap("title-continue")
    s.pg.click("#contBtn"); s.pg.wait_for_timeout(2500)
    assert b.info()["levelId"] == "library", b.info()["levelId"]
    log("Continue after reload OK: library, pages", b.info()["pages"], "jars", b.info()["jars"])


def library(s, b):
    b.take(19, 1, "page 2")
    b.set_mirror(6, 7, "/"); b.set_mirror(6, 2, "/")
    assert b.latched() >= 1, "library sigil 1"
    b.snap("library-sigil1")
    b.take(8, 9, "jar 2")
    b.take(1, 11, "loose mirror")
    assert b.info()["carried"], "not carrying"
    b.set_mirror(6, 7, "\\"); b.set_mirror(12, 12, "/")
    b.place(6, 12, "\\")
    assert b.latched() == 2, "library sigil 2: %s" % b.info()["latched"]
    b.snap("library-solved")
    b.take(1, 13, "page 3"); b.take(5, 13, "jar 3")
    b.exit_via(18, 14, "library exit")
    b.snap("dome"); dump(s, "dome")


def dome(s, b):
    j0 = b.info()["jars"]
    b.tap("KeyG"); s.pg.wait_for_timeout(600)
    assert b.info()["jars"] == j0 - 1, "glow jar not placed"
    b.snap("jar-placed"); log("placed a glow jar: jars %d -> %d" % (j0, b.info()["jars"]))
    b.take(1, 1, "page 4")
    b.set_mirror(3, 3, "/")
    assert b.latched() >= 1, "dome sigil 1"
    b.set_mirror(17, 3, "\\"); b.set_mirror(17, 11, "/")
    assert b.latched() >= 2, "dome sigil 2"
    b.snap("dome-two")
    b.take(19, 13, "page 5")
    b.take(19, 12, "dome loose mirror")
    b.place(3, 7, "\\")
    assert b.latched() == 3, "dome sigil 3"
    b.snap("dome-solved")
    b.exit_via(10, 7, "dome door")
    assert b.info()["levelId"] == "finale"
    s.pg.wait_for_timeout(2000); b.snap("finale"); dump(s, "finale")


def endings(s, b):
    assert b.info()["pages"] == 5, b.info()["pages"]
    for kind, end in (("O", "morning"), ("M", "lullaby"), ("L", "longnight")):
        b.choose(kind)
        b.snap("ending-" + end)
        assert end in b.info()["endings"], b.info()["endings"]
        log("ENDING reached:", end, "endings:", b.info()["endings"])
        s.pg.click("#endTitle"); s.pg.wait_for_timeout(1500)
        if end != "longnight":
            s.pg.click("#contBtn"); s.pg.wait_for_timeout(2500)
            assert b.info()["levelId"] == "finale"
    s.pg.click("#endBtn"); s.pg.wait_for_timeout(400); b.snap("endings-list"); s.pg.click("#endsM .close")
    s.pg.click("#credBtn"); s.pg.wait_for_timeout(600); b.snap("credits"); s.pg.click("#credBack")
    assert sorted(b.info()["endings"]) == ["longnight", "lullaby", "morning"]


def main():
    ok = True
    with sync_playwright() as pw:
        s = Session(pw, A.folder, A.w, A.h)
        if A.start:
            s.ctx.add_init_script("try{localStorage.setItem('cozyplay.hushlight', %s)}catch(e){}" % json.dumps((OUT / f"save-{A.start}.json").read_text()))
        s.open(5000)
        b = Bot(s); b.out = OUT
        try:
            assert s.state() == "title", s.state()
            stage = {"": 0, "library": 1, "dome": 2, "finale": 3}[A.start]
            if stage:
                s.pg.click("#contBtn"); s.pg.wait_for_timeout(2500)
                log("DEBUG start from save:", A.start)
            if stage == 0:
                greenhouse(s, b)
            if stage <= 1:
                library(s, b)
            if stage <= 2:
                dome(s, b)
            endings(s, b)
            log("caught count:", b.caught)
        except Exception as e:
            ok = False
            log("FAIL:", type(e).__name__, e)
            try:
                log(json.dumps({k: v for k, v in b.info().items() if k not in ("grid", "items", "litCells")})[:1500])
                b.snap("fail")
            except Exception as e2:
                log("fail-info error", e2)
        errs = [e for e in s.errors if "GL Driver Message" not in e and "GPU stall" not in e]
        log("console errors/warnings:", len(errs), errs[:8])
        if errs:
            ok = False
        s.close()
    log("RESULT:", "PASS" if ok else "FAIL")
    (OUT / "playthrough.log").write_text("\n".join(B.LOG))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
