#!/usr/bin/env python3
"""Real-Chromium check of _shared/cloudsave.js against a fake CrazyGames SDK (the real SDK is not reachable here).
Verifies the Storage prototype patch mirrors cozyplay.* keys, ignores other keys and sessionStorage, and does not
create stray localStorage items.  python3 tests/shared/test_cloudsave_browser.py"""
import functools, http.server, json, pathlib, socketserver, sys, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a, **k):
        pass


JS = """async () => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('cozyplay.wash-3d', '{"coins":1}');
  const m = new Map([['cozyplay.wash-3d', '{"coins":50}'], ['cozyplay.__cs', JSON.stringify({'cozyplay.wash-3d': Date.now() + 1000})]]);
  window.CrazyGames = { SDK: { init: async () => {}, data: { getItem: (k) => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) } } };
  const { CloudSave } = await import('/src/games/_shared/cloudsave.js');
  const off = await CloudSave.init({});                       // default: disabled
  const r = await CloudSave.init({ enabled: true });
  const restored = localStorage.getItem('cozyplay.wash-3d');
  localStorage.setItem('cozyplay.wash-3d', '{"coins":77}');
  localStorage.setItem('not-ours', 'x'); sessionStorage.setItem('cozyplay.session', 'y');
  await new Promise((res) => setTimeout(res, 1800));
  return { off, r, restored, cloud: m.get('cozyplay.wash-3d'), cloudHasOther: m.has('not-ours') || m.has('cozyplay.session'),
           strayKeys: Object.keys(localStorage).filter((k) => /setItem|removeItem/.test(k)), session: sessionStorage.getItem('cozyplay.session') };
}"""

srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/tests/shared/nextgoal.html")
    res = pg.evaluate(JS)
    b.close()
srv.shutdown()
ok = (res["off"]["on"] is False and res["r"]["on"] is True and res["restored"] == '{"coins":50}' and res["cloud"] == '{"coins":77}'
      and not res["cloudHasOther"] and res["strayKeys"] == [] and res["session"] == "y" and not errs)
print(json.dumps({"ok": ok, **res, "errors": errs}))
sys.exit(0 if ok else 1)
