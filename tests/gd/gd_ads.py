#!/usr/bin/env python3
"""Ad-adapter contract, run against the SHIPPED _shared/ads.js of every GD package (window.CozyAds inside the real
game page, mock gdsdk from gdlib). python3 tests/gd/gd_ads.py [slug,slug]     evidence: dist/qc/gd/ads/

Calls go through the adapter API the games use (CozyAds.reward / interstitial); the game-level buttons are exercised
with real input in gd_e2e_camo.py and gd_e2e_oyd.py. Per package:
  complete   reward() -> true only after SDK_REWARDED_WATCH_COMPLETE; game paused+muted during the ad, resumed after
  skip       ad shown, closed before completion -> false, no "no ad" notice, next tap asks for a real ad again
  error      showAd rejects -> false, "No ad available right now. Try again later." shown; a tap during the next 30 s
             -> false WITHOUT any ad request; after a real 30 s wait the next tap requests a real ad again (and a
             completed one grants) - an error never makes a later reward free
  starterr   ad started then failed -> false + notice; the game is resumed
  noad       showAd resolves although nothing was shown -> false + notice
  midgame    interstitial() -> one showAd(); a second one within 60 s -> no request (rate limit); nothing granted
  sdkerror   SDK reports SDK_ERROR at boot -> 'no-sdk': reward() grants the bonus directly, never calls showAd
"""
import json, sys
from gdlib import GD, GAMES, ROOT

ONLY = sys.argv[1].split(",") if len(sys.argv) > 1 else GAMES
OUT = ROOT / "dist" / "qc" / "gd" / "ads"
g = GD(ONLY[0], OUT)
NOTE = "(()=>{const e=document.getElementById('gdNoAd');return e&&e.isConnected&&getComputedStyle(e).opacity!=='0'?e.textContent:''})()"


def boot(mode):
    pg = g.new_ctx(1280, 720, False, sdk="mock")
    pg.goto(g.base + "index.html?gdmode=" + mode)
    g.until("window.CozyAds && (window.__gdLog||[]).some(x=>x.startsWith('init:'))", 120)
    g.until("window.__game && (__game.state!=='loading')", 120)
    g.pg.wait_for_timeout(1500)
    return pg


def reward(mode):
    g.ev("(m)=>{window.__gdMode=m}", mode)
    s0, l0 = len(g.sdk()), len(g.alog())
    r = g.ev("CozyAds.reward('qa')")
    g.pg.wait_for_timeout(200)
    return r, [x[0] for x in g.sdk()[s0:]], g.alog()[l0:]


for slug in ONLY:
    g.serve(slug)
    e0 = len(g.errors)
    boot("complete")
    g.check("boot: SDK usable", "init:ads" in g.alog(), g.alog())
    r, s, a = reward("complete")
    g.check("complete: reward granted only after SDK_REWARDED_WATCH_COMPLETE; paused+muted during the ad, resumed after",
            r is True and "event:SDK_REWARDED_WATCH_COMPLETE" in s and a[:4] == ["showAd:rewarded", "pause", "watch-complete", "resume"] and a[-1] == "reward:granted", {"r": r, "sdk": s, "adapter": a})
    r, s, a = reward("skip")
    note = g.ev(NOTE)
    g.check("skip: closed before completion -> no reward, no 'no ad' notice", r is False and "event:SDK_REWARDED_WATCH_COMPLETE" not in s and a[-1] == "reward:skipped" and not note, {"r": r, "sdk": s, "adapter": a, "note": note})
    r, s, a = reward("complete")
    g.check("skip: the next tap asks for a real ad again (and a completed ad grants)", r is True and any(x.startswith("showAd:rewarded") for x in s), {"r": r, "sdk": s})
    r, s, a = reward("error")
    note = g.ev(NOTE)
    g.check("error: showAd rejected -> no reward + 'No ad available right now. Try again later.'", r is False and a[-1] == "reward:no-ad" and note == "No ad available right now. Try again later.", {"r": r, "sdk": s, "adapter": a, "note": note})
    r, s, a = reward("complete")
    g.check("error: a tap within 30 s -> no reward and NO ad request (an error never makes a later tap free)", r is False and not s and a == ["reward:no-ad-wait"], {"r": r, "sdk": s, "adapter": a})
    g.pg.wait_for_timeout(30300)
    r, s, a = reward("complete")
    g.check("error: after a real 30 s wait the next tap requests a real ad again; completed -> granted", r is True and any(x.startswith("showAd:rewarded") for x in s), {"r": r, "sdk": s, "adapter": a})
    r, s, a = reward("starterr")
    note = g.ev(NOTE)
    g.check("starterr: ad started then failed -> no reward, notice, game resumed", r is False and "pause" in a and "resume" in a and a[-1] == "reward:no-ad" and bool(note), {"r": r, "sdk": s, "adapter": a})
    g.pg.wait_for_timeout(30300)
    r, s, a = reward("noad")
    note = g.ev(NOTE)
    g.check("noad: promise resolved but no ad ever started -> no reward + notice", r is False and a[-1] == "reward:no-ad" and bool(note), {"r": r, "sdk": s, "adapter": a})
    g.ev("window.__gdMode='complete'")
    s0, l0 = len(g.sdk()), len(g.alog())
    g.ev("CozyAds.interstitial('qa')"); g.ev("CozyAds.interstitial('qa2')")
    s, a = [x[0] for x in g.sdk()[s0:]], g.alog()[l0:]
    g.check("midgame: one showAd(), paused/resumed around it; a second within 60 s is not requested", sum(x.startswith("showAd:interstitial") for x in s) == 1 and "midgame:rate-limited" in a and "pause" in a and "resume" in a, {"sdk": s, "adapter": a})
    g.ctx.close()
    boot("sdkerror")
    r, s, a = reward("complete")
    g.check("sdkerror at boot: 'no-sdk' -> bonus granted directly, showAd never called", "init:no-sdk" in g.alog() and r is True and not any(x.startswith("showAd") for x in s) and a == ["bonus:no-ad"], {"r": r, "sdk": s, "adapter": a})
    g.check("0 console errors", len(g.errors) == e0, g.errors[e0:])
    g.ctx.close()

g.finish("ads-" + ("all" if ONLY == GAMES else "-".join(ONLY)))
