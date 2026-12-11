"""Shared harness for the per-game v2 daily-kit end-to-end tests (tests/shared/e2e_daily_<slug>.py).

Serves src/games on 127.0.0.1 (three.js from node_modules instead of the CDN; AdSense stubbed; /api/** answered with a
fake {ok, rank, rows, places}; every other host blocked). Playwright's fake clock starts at T0 (default
2026-12-09 10:45:30 UTC) so the UTC day change can be tested. An old-format save (the game's pre-v2 streak fields) is
written into localStorage before the first page load only. Real input = mouse clicks (desktop 1280x720) or touch taps
(phone 390x844, is_mobile + has_touch) at the centre of the visible element. Console errors/warnings are collected;
SwiftShader's "GL Driver Message ... Performance" notes are counted separately (they are printed by the pre-v2 builds
as well and are not caused by game code). Results: <out>/<mode>-result.json, screenshots <out>/<mode>-NN-name.png.
"""
import functools, http.server, json, pathlib, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
THREE = ROOT / "node_modules" / "three"
ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
DAY = 86400000


def day_index(iso):
    import datetime
    t = datetime.datetime.fromisoformat(iso.replace("Z", "+00:00"))
    return int(t.timestamp() * 1000) // DAY


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k):
        pass


def cdn(route):
    rest = route.request.url.split("/npm/three@", 1)[1].split("/", 1)[1].split("?")[0]
    f = THREE / rest
    if f.exists():
        return route.fulfill(status=200, body=f.read_bytes(), headers={"content-type": "application/javascript", "access-control-allow-origin": "*"})
    return route.fulfill(status=404, body="missing")


TOAST_REC = """window.__toasts=[];(()=>{const seen=new WeakMap();const rec=(n)=>{if(!n||n.nodeType!==1)return;const id=(n.id||'')+' '+(typeof n.className==='string'?n.className:'');
if(/toast/i.test(id)||(n.parentElement&&/toast/i.test(n.parentElement.id||''))){const t=(n.textContent||'').trim();if(t&&seen.get(n)!==t){seen.set(n,t);window.__toasts.push(t);}}};
new MutationObserver((ms)=>ms.forEach((m)=>{rec(m.target.nodeType===3?m.target.parentElement:m.target);m.addedNodes.forEach(rec);})).observe(document,{childList:true,subtree:true,characterData:true});})();"""


class E2E:
    def __init__(self, slug, mode, legacy_js, out=None, t0="2026-12-09T10:45:30Z"):
        self.slug, self.mode, self.mob = slug, mode, mode == "mob"
        self.out = pathlib.Path(out) if out else ROOT / "dist" / "qc" / "v2-daily" / slug
        self.out.mkdir(parents=True, exist_ok=True)
        self.t0 = t0
        self.checks, self.errors, self.known, self.log, self.n = [], [], [], [], 0
        self.srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT / "src" / "games")))
        self.srv.daemon_threads = True
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        port = self.srv.server_address[1]
        self.base = f"http://127.0.0.1:{port}"
        self.p = sync_playwright().start()
        self.b = self.p.chromium.launch(args=ARGS)
        self.ctx = self.b.new_context(**(dict(viewport={"width": 390, "height": 844}, device_scale_factor=1, is_mobile=True, has_touch=True) if self.mob
                                          else dict(viewport={"width": 1280, "height": 720})))
        self.ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=self.base)
        pg = self.pg = self.ctx.new_page()
        pg.set_default_timeout(90000)
        if t0:
            pg.clock.install(time=t0)
        pg.on("console", self._con)
        pg.on("pageerror", lambda e: self.errors.append(f"pageerror: {e}"))
        pg.route("https://cdn.jsdelivr.net/**", cdn)
        pg.route("https://pagead2.googlesyndication.com/**", lambda r: r.fulfill(status=200, content_type="application/javascript", body=""))
        pg.route("**/api/**", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps({"ok": True, "rank": 4, "best": 1, "rows": [], "places": []})))
        pg.route(lambda u: not u.startswith(self.base) and "cdn.jsdelivr.net" not in u and "googlesyndication" not in u, lambda r: r.abort())
        key = "cozyplay." + slug
        seed = f"localStorage.setItem({json.dumps(key)},JSON.stringify({legacy_js}));" if legacy_js else ""
        pg.add_init_script("if(!sessionStorage.getItem('seeded')){sessionStorage.setItem('seeded','1');localStorage.clear();" + seed + "}")
        pg.add_init_script(TOAST_REC)

    # ---------- helpers ----------
    def _con(self, m):
        if m.type == "warning" and "GL Driver Message" in m.text and "Performance" in m.text:
            self.known.append(m.text)
        elif m.type in ("error", "warning"):
            self.errors.append(f"console.{m.type}: {m.text}")

    def note(self, s):
        print(f"[{self.mode}] {s}", flush=True)
        self.log.append(s)

    def check(self, name, cond, detail=""):
        self.checks.append({"check": name, "ok": bool(cond), "detail": detail if isinstance(detail, str) else json.dumps(detail, ensure_ascii=False)})
        print(("PASS " if cond else "FAIL ") + f"[{self.mode}] {name}" + (f"  [{self.checks[-1]['detail'][:300]}]" if detail else ""), flush=True)
        return bool(cond)

    def shot(self, name):
        self.n += 1
        f = self.out / f"{self.mode}-{self.n:02d}-{name}.png"
        self.pg.screenshot(path=str(f))
        self.note(f"screenshot {f.name}")
        return f

    def ev(self, js, arg=None):
        return self.pg.evaluate(js) if arg is None else self.pg.evaluate(js, arg)

    def until(self, js, timeout=90, poll=300):
        t = time.time()
        while time.time() - t < timeout:
            try:
                if self.pg.evaluate(js):
                    return True
            except Exception:  # noqa: BLE001
                pass
            self.pg.wait_for_timeout(poll)
        return False

    def visible(self, sel):
        try:
            loc = self.pg.locator(sel).first
            return loc.count() > 0 and loc.is_visible()
        except Exception:  # noqa: BLE001
            return False

    def press(self, sel, timeout=60000):
        """real click (desktop) or real tap (phone) at the centre of a visible element"""
        self.pg.wait_for_selector(sel, state="visible", timeout=timeout)
        loc = self.pg.locator(sel).first
        # bring it into view without waiting for "stable" (pulsing buttons never are)
        loc.evaluate("(e)=>{const r=e.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight||r.left<0||r.right>innerWidth)e.scrollIntoView({block:'center',inline:'center'})}")
        box = loc.bounding_box()
        x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        if self.mob:
            self.pg.touchscreen.tap(x, y)
        else:
            self.pg.mouse.click(x, y)
        self.note(f"press {sel} @ {int(x)},{int(y)}")

    def tap_xy(self, x, y):
        if self.mob:
            self.pg.touchscreen.tap(x, y)
        else:
            self.pg.mouse.click(x, y)

    def text(self, sel):
        return self.ev("(s)=>{const e=document.querySelector(s);return e?e.textContent.replace(/\\s+/g,' ').trim():null}", sel)

    def daily(self):
        return self.ev("(window.__game.dailyKit||window.__game.daily).view()")

    def panel(self, root_sel):
        """the next-goal panel inside root_sel: text, progressbar values, inside-the-viewport check"""
        return self.ev("""(s)=>{const r=document.querySelector(s),ng=r&&r.querySelector('.cz-ng');if(!ng)return null;const bar=ng.querySelector('[role=progressbar]'),b=ng.getBoundingClientRect();
          return {txt:ng.innerText.replace(/\\s+/g,' ').trim(),now:bar&&bar.getAttribute('aria-valuenow'),max:bar&&bar.getAttribute('aria-valuemax'),vt:bar&&bar.getAttribute('aria-valuetext'),
          box:[Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom)],vw:innerWidth,vh:innerHeight,inX:b.left>=0&&b.right<=innerWidth+1}}""", root_sel)

    def toasts(self):
        return self.ev("window.__toasts.slice()")

    def clipboard(self):
        return self.ev("navigator.clipboard.readText().catch(e=>'ERR '+e)")

    def legacy(self):
        return self.ev("(k)=>localStorage.getItem(k)", "cozyplay." + self.slug)

    def kit(self):
        return self.ev("(k)=>JSON.parse(localStorage.getItem(k))", "cozyplay.daily." + self.slug)

    def ff(self, ms):
        self.pg.clock.fast_forward(int(ms))
        self.note(f"clock +{ms / 3600e3:.2f} h -> {self.ev('new Date().toISOString()')}")

    def finish(self, extra=None):
        try:
            self.b.close()
            self.p.stop()
        finally:
            self.srv.shutdown()
        res = {"slug": self.slug, "mode": self.mode, "t0": self.t0, "passed": sum(c["ok"] for c in self.checks),
               "failed": [c for c in self.checks if not c["ok"]], "console": self.errors,
               "known_swiftshader_perf_warnings": len(self.known), "checks": self.checks, "log": self.log, **(extra or {})}
        (self.out / f"{self.mode}-result.json").write_text(json.dumps(res, indent=1, ensure_ascii=False))
        print(json.dumps({"slug": self.slug, "mode": self.mode, "passed": res["passed"], "failed": len(res["failed"]), "console": self.errors,
                          "known_swiftshader_perf_warnings": len(self.known)}, ensure_ascii=False), flush=True)
        sys.exit(1 if res["failed"] or self.errors else 0)
