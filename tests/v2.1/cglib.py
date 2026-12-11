"""CrazyGames-package test harness: serves dist/crazygames/<slug>/ (built by tools/portal/build_portal.py crazygames),
replaces https://sdk.crazygames.com/crazygames-sdk-v3.js with a logging mock, blocks every other external host.
Mock modes (URL ?czmode=): error = environment 'crazygames' but every ad request fails (like Basic Launch, ads off);
finish = ads play and finish; local = environment 'local' (no ads possible).
window.__sdk = [[call, ms since navigation], ...] (the SDK's view); window.__czLog = the adapter's own call log."""
import functools, http.server, json, pathlib, socketserver, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
MOCK = r"""(function(){var q=new URLSearchParams(location.search),mode=q.get('czmode')||'error',T=function(){return Math.round(performance.now())};
window.__sdk=[];var L=function(n){__sdk.push([n,T()])};
window.CrazyGames={SDK:{environment:mode==='local'?'local':'crazygames',
init:function(){L('init');return new Promise(function(r){setTimeout(r,30)})},
game:{loadingStart:function(){L('loadingStart')},loadingStop:function(){L('loadingStop')},gameplayStart:function(){L('gameplayStart')},gameplayStop:function(){L('gameplayStop')},happytime:function(){L('happytime')}},
ad:{hasAdblock:function(){return Promise.resolve(false)},requestAd:function(t,cb){L('requestAd:'+t);setTimeout(function(){if(mode==='finish'){cb.adStarted&&cb.adStarted();L('adStarted');setTimeout(function(){L('adFinished');cb.adFinished&&cb.adFinished()},300)}else{L('adError');cb.adError&&cb.adError('disabled')}},120)}}}};})();"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k):
        pass


class CG:
    def __init__(self, slug, w, h, mob=False, out=None):
        self.slug, self.mob = slug, mob
        self.out = pathlib.Path(out or ROOT / "dist" / "qc" / "v2.1" / "crazygames" / slug)
        self.out.mkdir(parents=True, exist_ok=True)
        self.srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT / "dist" / "crazygames" / slug)))
        self.srv.daemon_threads = True
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.base = f"http://127.0.0.1:{self.srv.server_address[1]}/"
        self.p = sync_playwright().start()
        self.b = self.p.chromium.launch(args=ARGS)
        self.errors, self.checks, self.n = [], [], 0
        self.new_ctx(w, h, mob)

    def new_ctx(self, w, h, mob=False, init=None):
        self.ctx = self.b.new_context(**(dict(viewport={"width": w, "height": h}, is_mobile=True, has_touch=True) if mob else dict(viewport={"width": w, "height": h})))
        self.mob = mob
        pg = self.pg = self.ctx.new_page()
        pg.set_default_timeout(90000)
        pg.on("console", lambda m: m.type in ("error", "warning") and "GL Driver Message" not in m.text and "sdk.crazygames" not in m.text and self.errors.append(f"{m.type}: {m.text}"))
        pg.on("pageerror", lambda e: self.errors.append(f"pageerror: {e}"))
        pg.route("https://sdk.crazygames.com/**", lambda r: r.fulfill(status=200, content_type="application/javascript", body=MOCK))
        pg.route("**/api/**", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps({"ok": True, "rows": [], "places": []})))
        pg.route(lambda u: not u.startswith(self.base) and "sdk.crazygames.com" not in u, lambda r: r.abort())
        if init:
            pg.add_init_script(init)
        return pg

    def check(self, name, cond, detail=""):
        d = detail if isinstance(detail, str) else json.dumps(detail, ensure_ascii=False)
        self.checks.append({"check": name, "ok": bool(cond), "detail": d})
        print(("PASS " if cond else "FAIL ") + name + (f"  [{d[:400]}]" if d else ""), flush=True)
        return bool(cond)

    def ev(self, js, arg=None):
        return self.pg.evaluate(js) if arg is None else self.pg.evaluate(js, arg)

    def until(self, js, timeout=90):
        import time
        t = time.time()
        while time.time() - t < timeout:
            try:
                if self.pg.evaluate(js):
                    return True
            except Exception:  # noqa: BLE001
                pass
            self.pg.wait_for_timeout(300)
        return False

    def shot(self, name):
        self.n += 1
        f = self.out / f"{self.n:02d}-{name}.png"
        self.pg.screenshot(path=str(f))
        return f

    def press(self, sel):
        self.pg.wait_for_selector(sel, state="visible")
        box = self.pg.locator(sel).first.bounding_box()
        x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        (self.pg.touchscreen.tap if self.mob else self.pg.mouse.click)(x, y)

    def sdk(self):
        return self.ev("window.__sdk.slice()")

    def order_ok(self, calls):
        """gameplay events: never two starts / two stops in a row, never a stop before the first start"""
        st, bad = None, []
        for c, t in calls:
            if c in ("gameplayStart", "gameplayStop"):
                if c == st or (st is None and c == "gameplayStop"):
                    bad.append([c, t])
                st = c
        return bad

    def fit(self, sels):
        return self.ev("""(ss)=>ss.map(s=>{const el=document.querySelector(s);if(!el)return {s,missing:true,ok:false};const r=el.getBoundingClientRect();
          const vis=!!el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden';const cx=r.left+r.width/2,cy=r.top+r.height/2;
          const top=document.elementFromPoint(cx,cy);return {s,top:Math.round(r.top),bottom:Math.round(r.bottom),vh:innerHeight,hit:!!top&&(top===el||el.contains(top)),
          ok:vis&&r.top>=0&&r.bottom<=innerHeight+0.5&&!!top&&(top===el||el.contains(top))}})""", sels)

    def finish(self, extra=None):
        res = {"slug": self.slug, "passed": sum(c["ok"] for c in self.checks), "failed": [c for c in self.checks if not c["ok"]], "console": self.errors, "checks": self.checks, **(extra or {})}
        tag = (extra or {}).get("tag", "run")
        (self.out / f"result-{tag}.json").write_text(json.dumps(res, indent=1, ensure_ascii=False))
        self.b.close(); self.p.stop(); self.srv.shutdown()
        print(json.dumps({"slug": self.slug, "tag": tag, "passed": res["passed"], "failed": len(res["failed"]), "console": self.errors}, ensure_ascii=False))
        import sys
        sys.exit(1 if res["failed"] or self.errors else 0)
