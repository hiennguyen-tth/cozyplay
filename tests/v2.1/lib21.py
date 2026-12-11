"""v2.1 test helpers on top of tests/shared/e2e_daily_lib.py (same server, fake clock, real mouse/touch input).
Adds: API request recording, viewport-fit checks for result buttons, evidence under dist/qc/v2.1/<slug>/."""
import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "shared"))
from e2e_daily_lib import E2E, day_index, DAY, ROOT  # noqa: E402,F401


def make(slug, mode, legacy_js, t0="2026-12-09T10:45:30Z", sub=None):
    out = ROOT / "dist" / "qc" / "v2.1" / (sub or slug)
    e = E2E(slug, mode, legacy_js, out, t0)
    e.api = []

    def rec(route):
        r = route.request
        e.api.append({"m": r.method, "url": r.url.split("/api/", 1)[1], "body": r.post_data})
        route.fulfill(status=200, content_type="application/json", body=json.dumps({"ok": True, "rank": 4, "best": 1, "rows": [], "places": []}))
    e.pg.route("**/api/**", rec)
    return e


def in_view(e, sels):
    """bounding boxes of the given selectors; ok when fully inside the viewport without scrolling the page/modal"""
    return e.ev("""(ss)=>ss.map(s=>{const el=document.querySelector(s);if(!el)return {s,missing:true,ok:false};const r=el.getBoundingClientRect();
      const vis=!!el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden';
      return {s,vis,top:Math.round(r.top),bottom:Math.round(r.bottom),vh:innerHeight,ok:vis&&r.top>=0&&r.bottom<=innerHeight+0.5&&r.left>=0&&r.right<=innerWidth+0.5}})""", sels)


def press_in(e, sel):
    """real click/tap on an element inside a scrolling list: scroll it to the centre of its scroller first
    (E2E.press only scrolls when the element is outside the window, not when a scroll container clips it)"""
    e.ev("(s)=>document.querySelector(s).scrollIntoView({block:'center'})", sel)
    e.pg.wait_for_timeout(300)
    e.press(sel)


def spray(e, seconds, cy_frac=None):
    """real pointer drag over the screen centre (mouse on desktop, CDP touch on phones), as tests/shared/e2e_wash3d.py"""
    import math, time
    pg = e.pg
    vw, vh = pg.viewport_size["width"], pg.viewport_size["height"]
    cx, cy = vw * 0.5, vh * (cy_frac or (0.52 if e.mob else 0.55))
    pts = [(cx + math.cos(k * 0.5) * vw * 0.12, cy + math.sin(k * 0.65) * vh * 0.08) for k in range(400)]
    cdp = getattr(e, "cdp", None)
    if e.mob and cdp is None:
        cdp = e.cdp = e.ctx.new_cdp_session(pg)
    t = time.time(); k = 0
    if e.mob:
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": pts[0][0], "y": pts[0][1]}]})
    else:
        pg.mouse.move(*pts[0]); pg.mouse.down()
    while time.time() - t < seconds:
        k = (k + 1) % len(pts)
        if e.mob:
            cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": pts[k][0], "y": pts[k][1]}]})
        else:
            pg.mouse.move(*pts[k])
        pg.wait_for_timeout(60)
    if e.mob:
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    else:
        pg.mouse.up()


def seed_kit(e, slug, n, last_day, extra=None):
    """write a daily-kit save (cozyplay.daily.<slug>) before the first load only (setup helper, stated in each test)"""
    import json
    st = {"v": 1, "slug": slug, "n": n, "best": n, "last": last_day, "days": n, "freezes": 0, "used": [], "ms": {}, "claimed": {},
          "daily": None, "mig": "test", "skew": 0}
    st.update(extra or {})
    e.pg.add_init_script("if(!sessionStorage.getItem('seededKit')){sessionStorage.setItem('seededKit','1');localStorage.setItem(%s,%s);}"
                         % (json.dumps("cozyplay.daily." + slug), json.dumps(json.dumps(st))))
