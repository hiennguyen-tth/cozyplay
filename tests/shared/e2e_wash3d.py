#!/usr/bin/env python3
"""End-to-end check of the v2 shared kit in Satisfying Wash 3D (reference integration), real input.

  python3 tests/shared/e2e_wash3d.py desk|mob [out_dir]

Real input = Playwright mouse clicks / touch taps on the actual buttons and real pointer drags (mouse on
desktop, CDP touch events on mobile) on the canvas to spray. Software WebGL is too slow to clean a whole
object by hand in a test run, so after real spraying has measurably cleaned some grime the remaining dirt is
cleared with the game's own debugCleanAll() (the completion flow itself is unchanged). This is stated in the
output as `finish: "debugCleanAll"`.
Time is controlled with Playwright's clock (starts 2026-12-09 10:45:30 UTC) so day changes can be tested.
Seeds a pre-v2 save (legacy streak S.st = 6 days, last played yesterday) to test migration in the browser.
Updated for v2.1: career jobs start from the v2 pre-job card ("Start washing ▶", real press).
Exit 1 on any failed check or any console error/warning.
"""
import functools, http.server, json, pathlib, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
THREE = ROOT / "node_modules" / "three"
MODE = sys.argv[1] if len(sys.argv) > 1 else "desk"
OUT = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / "dist" / "qc" / "v2-shared" / "wash-3d"
OUT.mkdir(parents=True, exist_ok=True)
T0 = "2026-12-09T10:45:30Z"
LEGACY = {"coins": 100, "job": 1, "done": [1], "up": {"noz": 1, "pow": 1, "soap": 0, "pol": 0}, "snd": 0, "mus": 0, "tut": 1,
          "total": 6, "best": 0, "dBest": {}, "st": {"d": "2026-12-08", "n": 6}}


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k):
        pass


def cdn(route):
    rest = route.request.url.split("/npm/three@", 1)[1].split("/", 1)[1].split("?")[0]
    f = THREE / rest
    if f.exists():
        return route.fulfill(status=200, body=f.read_bytes(), headers={"content-type": "application/javascript", "access-control-allow-origin": "*"})
    return route.fulfill(status=404, body="missing")


checks, errors, log, known = [], [], [], []
# SwiftShader prints this performance note while wash-3d bakes its visibility map at load. It is printed by the
# baseline commit too (dist/qc/v2-shared/baseline-warnings.txt), so it is reported separately, not hidden.
KNOWN_WARNING = "GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels"


def on_console(m):
    if m.type == "warning" and KNOWN_WARNING in m.text:
        known.append(m.text)
    elif m.type in ("error", "warning"):
        errors.append(f"console.{m.type}: {m.text}")


def check(name, cond, detail=""):
    checks.append({"check": name, "ok": bool(cond), "detail": detail})
    print(("PASS " if cond else "FAIL ") + name + (f"  [{detail}]" if detail else ""), flush=True)


def main():
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT / "src" / "games")))
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    port = srv.server_address[1]
    mob = MODE == "mob"
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        ctx = b.new_context(**(dict(viewport={"width": 390, "height": 844}, device_scale_factor=1, is_mobile=True, has_touch=True) if mob
                               else dict(viewport={"width": 1280, "height": 720})))
        ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=f"http://127.0.0.1:{port}")
        pg = ctx.new_page()
        pg.set_default_timeout(90000)
        pg.clock.install(time=T0)
        pg.on("console", on_console)
        pg.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        pg.route("https://cdn.jsdelivr.net/**", cdn)
        pg.route("https://pagead2.googlesyndication.com/**", lambda r: r.fulfill(status=200, content_type="application/javascript", body=""))
        pg.route("**/api/**", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps({"ok": True, "rank": 4, "rows": []})))
        pg.route(lambda u: not u.startswith(f"http://127.0.0.1:{port}") and "cdn.jsdelivr.net" not in u and "googlesyndication" not in u, lambda r: r.abort())
        pg.add_init_script("if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.clear();localStorage.setItem('cozyplay.wash-3d',%s);}" % json.dumps(json.dumps(LEGACY)))
        # record every toast text (toasts live 2.7 s, polling could miss them)
        pg.add_init_script("window.__toasts=[];new MutationObserver((ms)=>ms.forEach((m)=>m.addedNodes.forEach((n)=>{if(n.classList&&n.classList.contains('toast'))window.__toasts.push(n.textContent);}))).observe(document,{childList:true,subtree:true});")
        cdp = ctx.new_cdp_session(pg) if mob else None

        def shot(name):
            pg.screenshot(path=str(OUT / f"{MODE}-{name}.png"))

        def until(js, timeout=90):
            t = time.time()
            while time.time() - t < timeout:
                try:
                    if pg.evaluate(js):
                        return True
                except Exception:  # noqa: BLE001
                    pass
                pg.wait_for_timeout(300)
            return False

        def press(sel):
            """real click (desktop) or real tap (mobile) at the centre of a visible element"""
            pg.wait_for_selector(sel, state="visible")
            box = pg.locator(sel).first.bounding_box()
            x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
            if mob:
                pg.touchscreen.tap(x, y)
            else:
                pg.mouse.click(x, y)
            log.append(f"press {sel} @ {int(x)},{int(y)}")

        def spray(seconds):
            vw, vh = pg.viewport_size["width"], pg.viewport_size["height"]
            cx, cy = vw * 0.5, vh * (0.52 if mob else 0.55)
            import math
            pts = [(cx + math.cos(k * 0.5) * vw * 0.12, cy + math.sin(k * 0.65) * vh * 0.08) for k in range(400)]
            t = time.time(); k = 0
            if mob:
                cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": pts[0][0], "y": pts[0][1]}]})
            else:
                pg.mouse.move(*pts[0]); pg.mouse.down()
            while time.time() - t < seconds:
                k = (k + 1) % len(pts)
                if mob:
                    cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": pts[k][0], "y": pts[k][1]}]})
                else:
                    pg.mouse.move(*pts[k])
                pg.wait_for_timeout(60)
            if mob:
                cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            else:
                pg.mouse.up()

        def start_career(tag):
            # v2 (docs/v2/wash-3d.md): a returning player's career job opens the pre-job card (state 'ready') with
            # "Start washing ▶" and the optional turbo offer; spraying (and gameplayStart) begins only after Start.
            press("#bPlay")
            ok = until("window.__game.state==='ready'", 60)
            check(f"{tag}: pre-job card shown (Start washing + optional turbo)", ok and pg.evaluate("!!document.getElementById('jGo') && !!document.getElementById('jTurbo')"), pg.evaluate("window.__game.state"))
            press("#jGo")
            check(tag, until("window.__game.state==='playing'", 60))

        def finish_job(tag):
            st0 = pg.evaluate("window.__game.state")
            pct0 = pg.evaluate("window.__game.cleanPercent()")
            spray(10)
            pct1 = pg.evaluate("window.__game.cleanPercent()")
            check(f"{tag}: real spraying cleaned grime", pct1 > pct0, f"{pct0}% -> {pct1}% (state {st0})")
            pg.evaluate("window.__game.debugCleanAll()")
            ok = until("window.__game.state==='won' && !document.getElementById('done').classList.contains('hidden')", 120)
            check(f"{tag}: job completes after debugCleanAll (finish path)", ok, pg.evaluate("window.__game.state"))
            pg.wait_for_timeout(1600)  # bar animation + streak toast (900 ms after the sheet)

        pg.goto(f"http://127.0.0.1:{port}/wash-3d/index.html")
        check("title screen reached", until("window.__game && window.__game.state==='title' && document.getElementById('tDaily').textContent.length>0", 120))
        pg.wait_for_timeout(800)
        shot("01-title-migrated")
        t = pg.evaluate("({s:document.getElementById('tStreak').textContent,d:document.getElementById('tDaily').textContent,mig:window.__game.daily.state.mig,ls:Object.keys(localStorage)})")
        check("legacy S.st streak migrated (6 days, at risk today)", t["s"] == "Play today to keep your 🔥6", json.dumps(t, ensure_ascii=False))
        check("daily label says not played yet with UTC countdown", t["d"] == "Not played yet · 13h 14m left", t["d"])
        check("migration recorded", t["mig"] == "legacy:wash-3d")

        # ---- career job with real input
        start_career("job started by real Play press")
        pg.wait_for_timeout(1500)
        finish_job("career")
        shot("02-result-career")
        r = pg.evaluate("""(()=>{const d=document.getElementById('done'),ng=d.querySelector('.cz-ng'),bar=ng&&ng.querySelector('[role=progressbar]');const rb=d.getBoundingClientRect();
          return {txt:ng?ng.innerText.replace(/\\s+/g,' '):'',toast:window.__toasts.slice(),now:bar&&bar.getAttribute('aria-valuenow'),max:bar&&bar.getAttribute('aria-valuemax'),
          w:bar&&bar.firstElementChild.style.width,inView:rb.top>=0&&rb.bottom<=innerHeight+1&&rb.left>=0&&rb.right<=innerWidth+1,scroll:d.scrollHeight-d.clientHeight,view:window.__game.daily.view()}})()""")
        log.append(r)
        check("result shows next-goal panel with upgrade progress", "Next upgrade: Wide Nozzle Lv 2" in r["txt"] and r["max"] == "120", r["txt"][:160])
        coins = pg.evaluate("window.__game.coins")
        check("goal bar value = coins", r["now"] == str(min(coins, 120)), f"coins {coins}, now {r['now']}, width {r['w']}")
        check("streak extended to 7 with a freeze (any job counts)", r["view"]["n"] == 7 and r["view"]["freezes"] == 1, json.dumps(r["view"]))
        check("streak chip + daily chip shown", "🔥 7-day streak" in r["txt"] and "1 freeze saved" in r["txt"] and "Not played yet" in r["txt"], r["txt"])
        check("milestone + freeze toast shown", any("7-day streak!" in x and "freeze earned" in x for x in r["toast"]), json.dumps(r["toast"], ensure_ascii=False))
        check("result sheet fully inside the viewport", r["inView"], f"overflow scroll {r['scroll']}px")

        # buy the upgrade from the result screen -> panel updates to the next goal
        press("#dShop")
        pg.wait_for_timeout(600)
        shot("03-shop")
        press(".buy[data-k=noz]")
        pg.wait_for_timeout(400)
        press("#card [data-x]")
        pg.wait_for_timeout(500)
        t2 = pg.evaluate("document.querySelector('#done .cz-ng').innerText.replace(/\\s+/g,' ')")
        check("panel updates after buying from the result screen", "Wide Nozzle Lv 2" not in t2 and "Next upgrade" in t2, t2[:120])

        press("#dMenu")
        check("back on title via real Menu press", until("window.__game.state==='title'", 30))
        pg.wait_for_timeout(600)
        t = pg.evaluate("({s:document.getElementById('tStreak').textContent,d:document.getElementById('tDaily').textContent})")
        check("title streak label after the job", t["s"] == "🔥 7-day streak · ❄️1", t["s"])
        check("daily still not played (career jobs don't complete the daily)", t["d"].startswith("Not played yet"), t["d"])

        # ---- daily challenge with real input
        press("#bDaily")
        check("daily started by real press", until("window.__game.state==='playing' && window.__game.mode==='daily'", 60))
        pg.wait_for_timeout(1200)
        finish_job("daily")
        shot("04-result-daily")
        dv = pg.evaluate("window.__game.daily.view()")
        check("daily marked done in the kit", dv["dailyDone"] is True and dv["n"] == 7, json.dumps(dv))
        txt = pg.evaluate("document.querySelector('#done .cz-ng').innerText.replace(/\\s+/g,' ')")
        check("panel shows Daily done + next countdown", "Daily done ✓" in txt and "Next challenge in" in txt, txt)
        press("#dShare")
        pg.wait_for_timeout(800)
        clip = pg.evaluate("navigator.clipboard.readText().catch(e=>'ERR '+e)")
        check("share copies the emoji daily line", clip.startswith("Satisfying Wash 3D · Daily #1209 · ⏱ ") and "🔥7" in clip, clip)
        press("#dMenu")
        until("window.__game.state==='title'", 30)
        pg.wait_for_timeout(600)
        shot("05-title-daily-done")
        d = pg.evaluate("document.getElementById('tDaily').textContent")
        check("title daily label: Done ✓ · next in …", d.startswith("Done ✓ · next in "), d)

        # ---- next UTC day: label flips without reload (30 s title timer)
        pg.clock.fast_forward(int(13 * 3600e3 + 15 * 60e3))
        pg.wait_for_timeout(1500)
        t = pg.evaluate("({s:document.getElementById('tStreak').textContent,d:document.getElementById('tDaily').textContent,now:new Date().toISOString()})")
        check("after UTC midnight the daily reopens", t["d"].startswith("Not played yet · 23h"), json.dumps(t, ensure_ascii=False))
        check("after UTC midnight streak is at risk, freeze shown", t["s"] == "Play today to keep your 🔥7 · ❄️1", t["s"])
        shot("06-title-next-day")

        # ---- skip a whole day, reload, play: the freeze covers the gap
        pg.clock.fast_forward(int(24 * 3600e3))
        pg.reload()
        check("title after reload", until("window.__game && window.__game.state==='title'", 120))
        pg.wait_for_timeout(600)
        v = pg.evaluate("window.__game.daily.view()")
        check("missed day is covered by the freeze (still alive)", v["alive"] and v["freezeWillCover"] == 1, json.dumps(v))
        start_career("freeze-day job started")
        pg.wait_for_timeout(1200)
        finish_job("freeze-day")
        shot("07-result-freeze-used")
        r = pg.evaluate("({v:window.__game.daily.view(),toast:window.__toasts.slice()})")
        check("freeze consumed, streak 8", r["v"]["n"] == 8 and r["v"]["freezes"] == 0, json.dumps(r["v"]))
        check("freeze-saved toast", any("freeze saved your streak" in x for x in r["toast"]), json.dumps(r["toast"], ensure_ascii=False))
        b.close()
    srv.shutdown()
    res = {"mode": MODE, "passed": sum(c["ok"] for c in checks), "failed": [c for c in checks if not c["ok"]], "console": errors, "known_swiftshader_warnings": len(known), "checks": checks, "log": log}
    (OUT / f"{MODE}-result.json").write_text(json.dumps(res, indent=1, ensure_ascii=False))
    print(json.dumps({"mode": MODE, "passed": res["passed"], "failed": len(res["failed"]), "console": errors, "known_swiftshader_warnings": len(known)}, ensure_ascii=False))
    sys.exit(1 if res["failed"] or errors else 0)


if __name__ == "__main__":
    main()
