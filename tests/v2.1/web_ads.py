#!/usr/bin/env python3
"""Website ads adapter (src/games/_shared/ads.js) honesty test on Camo Critter (website source build).
python3 tests/v2.1/web_ads.py
AdSense is replaced by a mock (admode=blocked: script never answers, like an ad blocker; nofill: API ready, but no ad is
shown -> nothing granted, 30 s 'No ad available', never a free reward later; viewed: API ready, the rewarded ad plays and is viewed). Real clicks on the pause-menu helper "+10 s"."""
import json, sys
from lib21 import make

MOCK = r"""(function(){var q=window.adsbygoogle||[],mode=new URLSearchParams(location.search).get('admode')||'nofill';window.__ab=[];
function h(o){__ab.push(o.type||'config');if(o.onReady)setTimeout(o.onReady,50);
if(o.type==='reward')setTimeout(function(){if(mode==='viewed'){o.beforeAd&&o.beforeAd();o.beforeReward(function(){setTimeout(function(){o.adViewed&&o.adViewed();o.afterAd&&o.afterAd();o.adBreakDone({breakStatus:'viewed'})},200)})}else o.adBreakDone&&o.adBreakDone({breakStatus:'frequencyCapped'})},100);
if(o.type==='next')setTimeout(function(){o.adBreakDone&&o.adBreakDone({breakStatus:'notReady'})},50)}
window.adsbygoogle={push:h};if(q.forEach)q.forEach(h);})();"""
OLD = "{stars:[3,2,3],skin:0,sound:false,music:false,blur:true,tut:true,dbest:{},ff:false,gift:[]}"
ok_all = True
for mode in ("blocked", "nofill", "viewed"):
    e = make("camo-critter", "desk", OLD, sub="web-ads")
    e.mode = "desk-" + mode
    if mode != "blocked":
        e.pg.route("https://pagead2.googlesyndication.com/**", lambda r: r.fulfill(status=200, content_type="application/javascript", body=MOCK))
    pg = e.pg
    pg.goto(e.base + "/camo-critter/index.html?admode=" + mode)
    e.until("window.__game && __game.state==='title'", 150)
    pg.wait_for_timeout(1200)
    e.press("#playBtn"); e.until("__game.state==='playing' && __game.level===3", 60); pg.wait_for_timeout(800)
    e.press("#pauseBtn"); e.until("__game.state==='paused'", 10); pg.wait_for_timeout(500)
    lab = e.text("#adTime"); t0 = e.ev("__game.time")
    e.press("#adTime"); pg.wait_for_timeout(4500)
    t1 = e.ev("__game.time"); lab1 = e.text("#adTime")
    if mode == "blocked":
        e.check("[blocked] label '🎁 Bonus' (no ad API) and +10 s granted without an ad", lab.startswith("🎁 Bonus") and t1 > t0 + 8, {"lab": lab, "t": [t0, t1]})
    elif mode == "nofill":
        e.check("[nofill] label 'Watch ad' while the API is ready", lab.startswith("▶ Watch ad"), lab)
        note = e.ev("(()=>{const n=document.getElementById('cozyNoAd');return n&&n.isConnected?n.textContent:''})()")
        e.check("[nofill] no ad shown -> NO reward, label stays '▶ Watch ad', 'No ad available right now', button disabled", abs(t1 - t0) < 1 and lab1.startswith("▶ Watch ad") and note.startswith("No ad available right now") and e.ev("document.getElementById('adTime').disabled"), {"lab": lab1, "t": [t0, t1], "note": note})
        e.ev("document.getElementById('adTime').disabled=false")  # force a tap through the held button
        n1 = len(e.ev("window.__ab")); e.press("#adTime"); pg.wait_for_timeout(1500)
        t2 = e.ev("__game.time")
        e.check("[nofill] second tap within 30 s grants nothing and asks for no ad", abs(t2 - t1) < 1 and "reward" not in e.ev("window.__ab")[n1:], {"t": [t1, t2], "ab": e.ev("window.__ab")[n1:]})
        pg.wait_for_timeout(30500)
        e.check("[nofill] after 30 s the button is enabled again, label '▶ Watch ad'", not e.ev("document.getElementById('adTime').disabled") and e.text("#adTime").startswith("▶ Watch ad"), e.text("#adTime"))
        n2 = len(e.ev("window.__ab")); e.press("#adTime"); pg.wait_for_timeout(4500); t3 = e.ev("__game.time")
        e.check("[nofill] next tap asks for a real ad again; unfilled -> still no reward", "reward" in e.ev("window.__ab")[n2:] and abs(t3 - t2) < 1, {"t": [t2, t3], "ab": e.ev("window.__ab")[n2:]})
    else:
        e.check("[viewed] label 'Watch ad', reward after the ad was viewed", lab.startswith("▶ Watch ad") and t1 > t0 + 8, {"lab": lab, "t": [t0, t1], "ab": e.ev("window.__ab")})
    e.shot("pause-after")
    e.b.close(); e.p.stop(); e.srv.shutdown()
    res = {"mode": mode, "checks": e.checks, "console": e.errors}
    (e.out / f"result-{mode}.json").write_text(json.dumps(res, indent=1, ensure_ascii=False))
    ok_all = ok_all and all(c["ok"] for c in e.checks) and not e.errors
    print(mode, "console:", e.errors)
sys.exit(0 if ok_all else 1)
