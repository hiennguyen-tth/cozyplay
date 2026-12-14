#!/usr/bin/env python3
"""All 11 GD packages inside a cross-origin iframe (as on GameDistribution): a host page on another 127.0.0.1 port
embeds dist/gd/<slug>/index.html in an iframe of 960x540, then 800x600 (4:3), then 1280x720.
python3 tests/gd/gd_iframe.py      evidence: dist/qc/gd/iframe/
Checks per size: the game's largest canvas covers the whole iframe, the iframe document has no scroll (no cuts), and
the main play button is visible inside the iframe and reachable by a real mouse click (elementFromPoint hit test).
Mock gdsdk as in gdlib; every request of every frame recorded: only the game origin, the host page and
html5.api.gamedistribution.com."""
import functools, http.server, json, socketserver, threading
from gdlib import GD, GAMES, PLAY, ROOT, Quiet

OUT = ROOT / "dist" / "qc" / "gd" / "iframe"
g = GD(GAMES[0], OUT)
HOST = """<!doctype html><html><head><style>body{margin:0;background:#222}iframe{border:0;display:block}</style></head>
<body><iframe id=f allow="autoplay; fullscreen" src="%s"></iframe></body></html>"""
hd = OUT / "host"
hd.mkdir(parents=True, exist_ok=True)
hs = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(hd)))
hs.daemon_threads = True
threading.Thread(target=hs.serve_forever, daemon=True).start()
host = f"http://127.0.0.1:{hs.server_address[1]}/"
for slug in GAMES:
    g.serve(slug)
    (hd / f"{slug}.html").write_text(HOST % (g.base + "index.html?gdmode=complete"))
    e0, v0 = len(g.errors), len(g.violations)
    pg = g.new_ctx(1400, 900)
    pg.route(host + "**", lambda r: r.continue_())  # the host page (registered last = matched first)
    pg.goto(host + f"{slug}.html")
    # the host page itself is another origin: its own request is not a violation (removed below)
    fr = None
    for _ in range(240):
        fr = next((f for f in pg.frames if f.url.startswith(g.base)), None)
        if fr:
            try:
                if fr.evaluate("!!window.__game && __game.state!=='loading'"):
                    break
            except Exception:  # noqa: BLE001
                pass
        pg.wait_for_timeout(500)
    for w, h in ((960, 540), (800, 600), (1280, 720)):
        pg.evaluate("([w,h])=>{const f=document.getElementById('f');f.style.width=w+'px';f.style.height=h+'px'}", [w, h])
        pg.wait_for_timeout(1500)
        r = fr.evaluate("""(sel)=>{const cs=[...document.querySelectorAll('canvas')].map(c=>c.getBoundingClientRect()).sort((a,b)=>b.width*b.height-a.width*a.height);const c=cs[0],de=document.documentElement;
          let btn=null;if(sel){const e=document.querySelector(sel);if(e&&e.getClientRects().length){const b=e.getBoundingClientRect(),t=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
          btn={top:Math.round(b.top),bottom:Math.round(b.bottom),hit:!!t&&(t===e||e.contains(t))}}}
          return {vw:innerWidth,vh:innerHeight,canvas:c?[Math.round(c.left),Math.round(c.top),Math.round(c.width),Math.round(c.height)]:null,sw:de.scrollWidth,sh:de.scrollHeight,btn}}""", PLAY[slug])
        c = r["canvas"]
        ok = bool(c) and c[0] <= 1 and c[1] <= 1 and c[2] >= r["vw"] - 1 and c[3] >= r["vh"] - 1 and r["sw"] <= r["vw"] + 1 and r["sh"] <= r["vh"] + 1
        if PLAY[slug] and r["btn"]:
            ok = ok and r["btn"]["hit"] and r["btn"]["top"] >= 0 and r["btn"]["bottom"] <= r["vh"]
        g.check(f"iframe {w}x{h}: fills the iframe, no scroll, play button visible + clickable", ok and r["vw"] == w and r["vh"] == h, r)
        g.shot(f"iframe-{w}x{h}")
    if PLAY[slug]:
        bb = pg.locator("#f").bounding_box()
        b2 = fr.evaluate("(s)=>{const b=document.querySelector(s).getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2]}", PLAY[slug])
        pg.mouse.click(bb["x"] + b2[0], bb["y"] + b2[1])
        pg.wait_for_timeout(1500)
        if slug == "snow-globe":
            b3 = fr.evaluate("()=>{const e=document.querySelector('#ok');if(!e)return null;const b=e.getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2]}")
            if b3:
                pg.mouse.click(bb["x"] + b3[0], bb["y"] + b3[1]); pg.wait_for_timeout(1500)
        pg.wait_for_timeout(2500)
        st = fr.evaluate("__game.state")
        g.check("real click on Play inside the iframe starts the game", st not in ("title", "loading"), st)
        g.shot("iframe-playing")
    g.violations[v0:] = [v for v in g.violations[v0:] if not v["url"].startswith(host)]
    g.check("0 console errors", len(g.errors) == e0, g.errors[e0:])
    g.check("requests only to the game origin, the host page and html5.api.gamedistribution.com", len(g.violations) == v0, g.violations[v0:])
    g.ctx.close()
hs.shutdown()
g.finish("iframe")
