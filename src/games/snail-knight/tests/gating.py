#!/usr/bin/env python3
"""N2/N1 checks. (1) Without ?debug=1 the debug helpers do not exist and timeScale is fixed at 1. (2) With ?debug=1 on
127.0.0.1 they exist. (3) In the jam and crazygames packages they do not exist even with ?debug=1 (CZ_PORTAL).
(4) Inn interstitial: counts calls to the ads adapter's interstitial() when the inn card is left to auto-pick
(expect 0) vs clicked (expect 1), on a save placed just before an inn. Output JSON to argv[1]."""
import json, sys, subprocess
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from harness import Session, sync_playwright, ROOT, serve, route, ARGS

OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
R = {}
PROBE = "(() => { const g = window.__game; return {debugDist: typeof g.debugDist, debugCoins: typeof g.debugCoins, choose: typeof g.choose, tap: typeof g.tap, timeScaleAfterSet: (g.timeScale = 7, g.timeScale)}; })()"
with sync_playwright() as pw:
    for tag, path in (("site-no-flag", "snail-knight/index.html"), ("site-debug-flag", "snail-knight/index.html?debug=1")):
        s = Session(pw, path=path); s.open(4000); R[tag] = s.pg.evaluate(PROBE); R[tag]["errors"] = [e for e in s.errors if "Failed to load" not in e and "GPU stall" not in e]; s.close()
    for target in ("jam", "crazygames"):
        s = Session(pw, folder=ROOT / "dist" / target / "snail-knight", path="index.html?debug=1"); s.open(4000)
        R[f"{target}-package-with-flag"] = s.pg.evaluate(PROBE); s.close()
    # inn interstitial: save just before an inn
    js = """import * as L from '%s/logic.js';
const st = L.newGame(777); st.dist = 600; st.legs = 3; st.lv = 4; st.hp = L.stats(st).hp; st.coins = 50;
st.stops = [{ d: 606, t: 'inn', cost: 30 }, L.makeFork(st, 640)]; st.si = 0; st.atlas.b = { meadow: 1 };
console.log(JSON.stringify({ st, t: Date.now(), set: { sfx: 0, mus: 0, auto: 0, rm: 0 }, daily: {}, streak: { n: 0, last: 0 }, tut: 1, esp: 0 }));""" % (ROOT / "src/games/snail-knight").as_posix()
    save = subprocess.run(["node", "--input-type=module", "-e", js], capture_output=True, text=True, check=True).stdout.strip()
    for mode in ("auto", "click"):
        s = Session(pw)
        s.ctx.add_init_script("try{localStorage.setItem('cozyplay.snail-knight', %s)}catch(e){}; window.__ints = 0; window.adsbygoogle = { push(o) { if (o && o.type === 'next') { window.__ints++; o.adBreakDone && o.adBreakDone({}); } } };" % json.dumps(save))
        s.open(4500)
        s.click("#bRide"); s.pg.evaluate("window.__game.timeScale = 4")
        s.wait_for("(() => { const i = window.__game.info(); return i.card && i.stop && i.stop.t === 'inn'; })()", 120000)
        s.shot(OUT / f"gating-inn-{mode}.png")
        if mode == "click":
            s.click("#card .opt[data-i='0']")
        s.wait_for("(() => { const i = window.__game.info(); return !i.card && i.state === 'playing'; })()", 120000)
        s.pg.wait_for_timeout(1500)
        R[f"inn-{mode}"] = {"interstitial_calls": s.pg.evaluate("window.__ints"), "inns": s.info()["stat"]["inns"]}
        s.close()
print(json.dumps(R, indent=1))
(OUT / "gating.json").write_text(json.dumps(R, indent=1))
