#!/usr/bin/env python3
"""Playwright test of the shared Next-goal component (src/games/_shared/nextgoal.js).

Serves the repo root, opens tests/shared/nextgoal.html at 1280x720 and 390x844 (touch), checks
content, ARIA, layout (no horizontal overflow, nothing clipped), text contrast, the live countdown tick
and destroy(); saves full-page screenshots. Exit 1 on any failure or console error.

  python3 tests/shared/test_nextgoal.py [out_dir]   (default dist/qc/v2-shared)
"""
import functools, http.server, json, pathlib, socketserver, sys, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dist" / "qc" / "v2-shared"
OUT.mkdir(parents=True, exist_ok=True)


def serve(d):
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a, **k):
            pass
    h = functools.partial(Quiet, directory=str(d))
    s = socketserver.ThreadingTCPServer(("127.0.0.1", 0), h)
    s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


CHECK_JS = r"""() => {
  const lum = (c) => { const m = c.match(/[\d.]+/g).map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const bgOf = (el) => { while (el) { const b = getComputedStyle(el).backgroundColor; if (b && !/rgba\(.*, 0\)$/.test(b) && b !== 'transparent') return b; el = el.parentElement; } return 'rgb(255,255,255)'; };
  const panels = [...document.querySelectorAll('.cz-ng')];
  const doc = document.documentElement;
  const out = { overflowX: doc.scrollWidth > doc.clientWidth + 1, n: panels.length, panels: [] };
  for (const p of panels) {
    const r = p.getBoundingClientRect();
    const bar = p.querySelector('[role=progressbar]');
    const minContrast = Math.min(...[...p.querySelectorAll('.cz-ng-name,.cz-ng-num,.cz-ng-sub,.cz-ng-chip b,.cz-ng-chip small,.cz-ng-h')].map((e) => ratio(getComputedStyle(e).color, bgOf(e))));
    const clipped = [...p.querySelectorAll('.cz-ng-chip,.cz-ng-row,.cz-ng-bar')].some((e) => { const q = e.getBoundingClientRect(); return q.right > r.right + 1 || q.left < r.left - 1; });
    out.panels.push({
      w: Math.round(r.width), left: Math.round(r.left), right: Math.round(r.right), labelled: !!document.getElementById(p.getAttribute('aria-labelledby')),
      role: p.getAttribute('role'), heading: p.querySelector('h3') && p.querySelector('h3').textContent,
      bar: bar && { now: bar.getAttribute('aria-valuenow'), max: bar.getAttribute('aria-valuemax'), text: bar.getAttribute('aria-valuetext'), label: bar.getAttribute('aria-label'), width: bar.firstElementChild.style.width },
      text: p.innerText.replace(/\s+/g, ' ').trim(), minContrast: Math.round(minContrast * 100) / 100, clipped,
    });
  }
  return out;
}"""


def run(page, tag, errors, fails):
    def expect(cond, msg):
        if not cond:
            fails.append(f"[{tag}] {msg}")
    page.wait_for_function("window.ready === true")
    page.wait_for_timeout(1200)  # let the bar animation finish
    page.screenshot(path=str(OUT / f"nextgoal-{tag}.png"), full_page=True)
    r = page.evaluate(CHECK_JS)
    (OUT / f"nextgoal-{tag}.json").write_text(json.dumps(r, indent=1, ensure_ascii=False))
    vw = page.viewport_size["width"]
    expect(r["n"] == 5, f"5 panels rendered, got {r['n']}")
    expect(not r["overflowX"], "page has horizontal overflow")
    for i, p in enumerate(r["panels"]):
        expect(p["role"] == "group" and p["labelled"] and p["heading"] == "Next goal", f"panel {i} group/heading")
        expect(p["left"] >= 0 and p["right"] <= vw, f"panel {i} outside viewport {p['left']}..{p['right']}")
        expect(not p["clipped"], f"panel {i} has a clipped child")
        expect(p["minContrast"] >= 4.5, f"panel {i} contrast {p['minContrast']} < 4.5")
    A, B, C, D, E = r["panels"]
    expect(A["bar"] and A["bar"]["now"] == "40" and A["bar"]["max"] == "120" and A["bar"]["text"] == "40 of 120 coins", f"A aria {A['bar']}")
    expect(A["bar"]["width"] == "33%", f"A bar width {A['bar']['width']}")
    expect("80 coins to go" in A["text"], "A remaining text")
    expect("Not played yet · 13h 14m left" in A["text"], f"A daily label: {A['text']}")
    expect("🔥 4-day streak" in A["text"] and "Play today to keep it" in A["text"], f"A streak at risk: {A['text']}")
    expect(B["bar"]["now"] == "360" and B["bar"]["width"] == "100%" and "Ready — open Upgrades" in B["text"], f"B done goal {B}")
    expect("Daily done ✓" in B["text"] and "Next challenge in 13h 14m" in B["text"], f"B daily done: {B['text']}")
    expect("🔥 7-day streak" in B["text"] and "1 freeze saved" in B["text"] and "7 more days to the 14-day reward" in B["text"], f"B streak: {B['text']}")
    expect(C["bar"] is None and "🔥 1-day streak" in C["text"] and "2 more days to the 3-day reward" in C["text"], f"C: {C['text']}")
    expect("🔥 30-day streak" in D["text"] and "2 freezes saved" in D["text"] and "Come back tomorrow" in D["text"], f"D: {D['text']}")
    expect("Play today to start a streak" in E["text"] and E["bar"]["text"] == "7 of 23", f"E: {E}")
    # live countdown: advance the fake clock 1h and wait for the 200 ms test tick
    page.evaluate("window.clock.t += 3600e3")
    page.wait_for_timeout(600)
    t = page.evaluate("document.querySelector('.cz-ng').innerText")
    expect("12h 14m left" in t, f"countdown did not tick: {t!r}")
    expect(page.evaluate("document.querySelector('.cz-ng-bar>i').style.width") == "33%", "bar width lost on tick")
    # destroy stops ticking; update() re-renders
    page.evaluate("window.ngs[0].destroy(); window.clock.t += 3600e3")
    page.wait_for_timeout(600)
    expect("12h 14m left" in page.evaluate("document.querySelector('.cz-ng').innerText"), "destroy() did not stop the tick")
    page.evaluate("window.ngs[0].update({goal:{name:'Wide Nozzle Lv 2',cur:120,max:120,doneText:'Ready to buy!'}})")
    expect("Ready to buy!" in page.evaluate("document.querySelector('.cz-ng').innerText"), "update() did not re-render")
    # reduced motion: transition disabled
    page.emulate_media(reduced_motion="reduce")
    expect(page.evaluate("getComputedStyle(document.querySelector('.cz-ng-bar>i')).transitionDuration") in ("0s", "0s, 0s"), "reduced motion not honoured")
    page.emulate_media(reduced_motion="no-preference")
    # a game's own CSS beats the component's (zero-specificity selectors)
    page.add_style_tag(content=".cz-ng-h{color:rgb(1, 2, 3)}")
    expect(page.evaluate("getComputedStyle(document.querySelector('.cz-ng-h')).color") == "rgb(1, 2, 3)", "game CSS could not override")
    return r


def main():
    srv = serve(ROOT)
    url = f"http://127.0.0.1:{srv.server_address[1]}/tests/shared/nextgoal.html"
    fails, errors = [], []
    with sync_playwright() as p:
        b = p.chromium.launch()
        for tag, ctx_args in (("desk-1280x720", dict(viewport={"width": 1280, "height": 720})),
                              ("mob-390x844", dict(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True))):
            ctx = b.new_context(**ctx_args)
            pg = ctx.new_page()
            pg.on("console", lambda m, t=tag: errors.append(f"[{t}] console.{m.type}: {m.text}") if m.type in ("error", "warning") else None)
            pg.on("pageerror", lambda e, t=tag: errors.append(f"[{t}] pageerror: {e}"))
            pg.route(lambda u: not u.startswith("http://127.0.0.1"), lambda r: (errors.append("external request " + r.request.url), r.abort()))
            pg.goto(url)
            run(pg, tag, errors, fails)
            ctx.close()
        b.close()
    srv.shutdown()
    res = {"fails": fails, "console_errors": errors, "shots": sorted(str(x) for x in OUT.glob("nextgoal-*.png"))}
    print(json.dumps(res, indent=1, ensure_ascii=False))
    (OUT / "nextgoal-result.json").write_text(json.dumps(res, indent=1, ensure_ascii=False))
    sys.exit(1 if fails or errors else 0)


if __name__ == "__main__":
    main()
