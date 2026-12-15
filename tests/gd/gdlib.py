"""GameDistribution-package test harness: serves dist/gd/<slug>/ (built by tools/portal/build_portal.py gd) on its own
127.0.0.1 port, replaces https://html5.api.gamedistribution.com/main.min.js with a logging mock gdsdk and records EVERY
request the page makes (page.on('request'), all frames). Nothing leaves the machine: requests to any other host are
aborted and reported as violations.

Mock modes (URL ?gdmode=, or window.__gdMode at runtime):
  complete   showAd: SDK_GAME_PAUSE -> (rewarded: SDK_REWARDED_WATCH_COMPLETE) -> SDK_GAME_START -> resolve
  skip       showAd: SDK_GAME_PAUSE -> SDK_GAME_START -> resolve, no completion event (player closed the ad)
  error      showAd: AD_ERROR -> reject (no fill / rewarded not enabled)
  starterr   showAd: SDK_GAME_PAUSE -> AD_ERROR -> SDK_GAME_START -> reject (ad started, then failed)
  noad       showAd: resolve without any event (nothing was shown)
  sdkerror   the SDK sends SDK_ERROR at boot (e.g. ad blocker) - the game must treat this as "no SDK"
  blocked    the SDK script request is aborted (local testing / blocked SDK): "no SDK from the start"
window.__gdsdk = [[call, ms], ...] (the mock's view); window.__gdLog = the adapter's own log;
window.__gdHold = ms the mock keeps an ad "on screen" (default 400); window.__gdFire(name) sends any SDK event.
Init script extras: window.__shareCalls (navigator.share / clipboard.writeText calls, must stay empty),
window.__rms() (peak audio level at the AudioContext destination over the last analyser window),
window.__draws (WebGL draw calls so far: frames the game renders).
"""
import functools, http.server, json, pathlib, socketserver, sys, threading, time
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
GD_HOST = "html5.api.gamedistribution.com"
GD_SDK = f"https://{GD_HOST}/main.min.js"
GAMES = ["camo-critter", "wash-3d", "postcard-planet", "snow-globe", "cat-cafe", "lanternfall", "shout-hop", "snail-knight",
         "inkfog-isles", "one-yank-dinner", "wrap-the-moon"]
# main play button per game (same as tests/v2.1/cg_smoke.py); camo-critter: a fresh player lands straight in Level 1
PLAY = {"camo-critter": None, "wash-3d": "#bPlay", "postcard-planet": "#bPlay", "snow-globe": "#bPlay", "cat-cafe": "#bPlay",
        "lanternfall": "#bAdv", "shout-hop": "[data-a=tap]", "one-yank-dinner": "#bPlay", "inkfog-isles": "#bVoy",
        "snail-knight": "#bRide", "wrap-the-moon": "#bPlay"}
# first-visit dialogs to close with real input before the play button (snow-globe: "Name your village", a local
# cosmetic name for the globe's plate - stored on the device only, never sent)
FIRST = {"snow-globe": "#ok"}
MOCK = r"""(function(){var q=new URLSearchParams(location.search),M=function(){return window.__gdMode||q.get('gdmode')||'complete'},
T=function(){return Math.round(performance.now())};window.__gdsdk=[];var L=function(n){__gdsdk.push([n,T()])};
var O=window.GD_OPTIONS||window['GD_OPTIONS']||{};L('loaded:gameId='+O.gameId);
var ev=function(n){L('event:'+n);try{O.onEvent&&O.onEvent({name:n,message:n,status:'success'})}catch(e){L('onEvent-threw:'+e)}};
window.__gdFire=ev;
window.gdsdk={showAd:function(t){var m=M(),hold=window.__gdHold||400;L('showAd:'+(t||'interstitial')+':'+m);return new Promise(function(res,rej){setTimeout(function(){
 if(m==='error'){ev('AD_ERROR');rej(new Error('No ad'));return}
 if(m==='noad'){res();return}
 ev('SDK_GAME_PAUSE');
 setTimeout(function(){if(m==='starterr'){ev('AD_ERROR');ev('SDK_GAME_START');rej(new Error('ad error'));return}
  if(t==='rewarded'&&m==='complete')ev('SDK_REWARDED_WATCH_COMPLETE');ev('SDK_GAME_START');res()},hold)},100)})},
 preloadAd:function(){L('preloadAd');return Promise.resolve()},openConsole:function(){}};
setTimeout(function(){ev(M()==='sdkerror'?'SDK_ERROR':'SDK_READY')},40);})();"""
INIT = r"""(()=>{window.__shareCalls=[];try{Object.defineProperty(navigator,'share',{configurable:true,value:function(){__shareCalls.push(['share',[...arguments].map(x=>JSON.stringify(x))]);return Promise.resolve()}});}catch(e){}
try{if(navigator.clipboard)navigator.clipboard.writeText=function(t){__shareCalls.push(['clipboard',t]);return Promise.resolve()}}catch(e){}
const _open=window.open;window.open=function(u){__shareCalls.push(['open',String(u)]);return null};
window.__draws=0;for(const C of [window.WebGLRenderingContext,window.WebGL2RenderingContext]){if(!C)continue;for(const f of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements']){const o=C.prototype[f];if(o)C.prototype[f]=function(){window.__draws++;return o.apply(this,arguments)}}}
const AC=window.AudioContext||window.webkitAudioContext;window.__taps=[];
if(AC){const orig=AudioNode.prototype.connect;AudioNode.prototype.connect=function(d,...a){if(typeof AudioDestinationNode!=='undefined'&&d instanceof AudioDestinationNode){const c=d.context;let t=c.__tap;if(!t){t=c.__tap=c.createAnalyser();t.fftSize=2048;orig.call(t,d);__taps.push(t)}return orig.call(this,t,...a)}return orig.call(this,d,...a)}}
window.__rms=()=>{let m=0;for(const t of __taps){if(t.context.state!=='running')continue;const b=new Float32Array(t.fftSize);t.getFloatTimeDomainData(b);let s=0;for(const v of b)s+=v*v;m=Math.max(m,Math.sqrt(s/b.length))}return m};
// what a player can SEE: visible nickname inputs, share buttons, links (sampled by the tests)
window.__visibleBad=()=>{const vis=e=>!!e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none';const out=[];
 document.querySelectorAll('input').forEach(i=>{if(vis(i)&&/nick/i.test((i.placeholder||'')+(i.id||'')+(i.getAttribute('aria-label')||'')))out.push('nickname input #'+i.id)});
 document.querySelectorAll('[data-share],[data-ugc]').forEach(e=>{if(vis(e))out.push('share/ugc '+(e.id||e.textContent.trim().slice(0,30)))});
 document.querySelectorAll('a[href]').forEach(a=>{if(!/^blob:|^data:/.test(a.href)&&vis(a))out.push('link '+a.href)});
 const t=document.body?document.body.innerText:'';[/https?:\/\//i,/www\./i,/\.pages\.dev/i,/@\w+\.\w/,/nickname/i,/worldwide/i,/global (board|leaderboard)/i,/privacy policy/i].forEach(r=>{const m=t.match(r);if(m)out.push('text '+m[0])});
 return out};})();"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k):
        pass


class GD:
    def __init__(self, slug, out):
        self.slug = slug
        self.out = pathlib.Path(out)
        self.out.mkdir(parents=True, exist_ok=True)
        self.p = sync_playwright().start()
        self.b = self.p.chromium.launch(args=ARGS)
        self.srv = None
        self.errors, self.checks, self.n, self.requests, self.violations = [], [], 0, [], []
        self.serve(slug)

    def serve(self, slug):
        if self.srv:
            self.srv.shutdown()
        self.slug = slug
        self.srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT / "dist" / "gd" / slug)))
        self.srv.daemon_threads = True
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.base = f"http://127.0.0.1:{self.srv.server_address[1]}/"
        self.origin = self.base.rstrip("/")

    def new_ctx(self, w, h, mob=False, sdk="mock", init=None):
        """sdk: 'mock' = fulfil the GD SDK URL with MOCK, 'blocked' = abort it."""
        self.ctx = self.b.new_context(**(dict(viewport={"width": w, "height": h}, is_mobile=True, has_touch=True, device_scale_factor=2) if mob else dict(viewport={"width": w, "height": h})))
        self.mob = mob
        pg = self.pg = self.ctx.new_page()
        pg.set_default_timeout(90000)
        n0 = len(self.errors)
        self._err0 = n0
        pg.on("console", lambda m: m.type == "error" and self.errors.append(f"{self.slug}: console.error: {m.text}"))
        pg.on("pageerror", lambda e: self.errors.append(f"{self.slug}: pageerror: {e}"))

        def on_req(r):
            u = r.url
            rec = {"slug": self.slug, "url": u.split("?")[0][:200], "type": r.resource_type}
            self.requests.append(rec)
            if u.startswith(self.base) or u.startswith("data:") or u.startswith("blob:"):
                return
            if urlparse(u).hostname == GD_HOST:
                return
            self.violations.append(rec)
        pg.on("request", on_req)
        if sdk == "mock":
            pg.route(GD_SDK, lambda r: r.fulfill(status=200, content_type="application/javascript", body=MOCK))
        else:
            pg.route(GD_SDK, lambda r: r.abort())
        # anything else off-origin is aborted (and was already recorded as a violation by on_req)
        pg.route(lambda u: not u.startswith(self.base) and urlparse(u).hostname != GD_HOST, lambda r: r.abort())
        pg.add_init_script(INIT)
        if init:
            pg.add_init_script(init)
        return pg

    def check(self, name, cond, detail=""):
        d = detail if isinstance(detail, str) else json.dumps(detail, ensure_ascii=False, default=str)
        self.checks.append({"slug": self.slug, "check": name, "ok": bool(cond), "detail": d[:3000]})
        print(("PASS " if cond else "FAIL ") + f"[{self.slug}] {name}" + (f"  [{d[:300]}]" if d else ""), flush=True)
        return bool(cond)

    def ev(self, js, arg=None):
        return self.pg.evaluate(js) if arg is None else self.pg.evaluate(js, arg)

    def until(self, js, timeout=90):
        t = time.time()
        while time.time() - t < timeout:
            try:
                if self.pg.evaluate(js):
                    return True
            except Exception:  # noqa: BLE001
                pass
            self.pg.wait_for_timeout(250)
        return False

    def shot(self, name):
        self.n += 1
        f = self.out / f"{self.n:03d}-{self.slug}-{name}.png"
        self.pg.screenshot(path=str(f))
        return f

    def visible(self, sel):
        return self.ev("(s)=>{const e=document.querySelector(s);return !!e&&!!e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'}", sel)

    def press(self, sel):
        self.pg.wait_for_selector(sel, state="visible")
        box = self.pg.locator(sel).first.bounding_box()
        x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        (self.pg.touchscreen.tap if self.mob else self.pg.mouse.click)(x, y)

    def sdk(self):
        return self.ev("window.__gdsdk?window.__gdsdk.slice():null")

    def alog(self):
        return self.ev("(window.__gdLog||[]).slice()")

    def finish(self, tag, extra=None):
        res = {"tag": tag, "passed": sum(c["ok"] for c in self.checks), "failed": [c for c in self.checks if not c["ok"]],
               "console_errors": self.errors, "network_violations": self.violations,
               "requests_total": len(self.requests), "hosts": sorted({urlparse(r["url"]).netloc for r in self.requests}),
               "checks": self.checks, **(extra or {})}
        (self.out / f"result-{tag}.json").write_text(json.dumps(res, indent=1, ensure_ascii=False))
        (self.out / f"requests-{tag}.json").write_text(json.dumps(self.requests, indent=0, ensure_ascii=False))
        try:
            self.b.close(); self.p.stop()
        finally:
            if self.srv:
                self.srv.shutdown()
        print(json.dumps({"tag": tag, "passed": res["passed"], "failed": len(res["failed"]), "console_errors": len(self.errors),
                          "network_violations": len(self.violations), "requests": len(self.requests), "hosts": res["hosts"]}, ensure_ascii=False))
        sys.exit(1 if res["failed"] or self.errors or self.violations else 0)
