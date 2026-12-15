#!/usr/bin/env python3
"""All 11 GD packages (dist/gd/<slug>, real game IDs) at 1280x720 (mouse) and 390x844 (touch, DPR 2).
python3 tests/gd/gd_smoke.py [slug,slug]      evidence: dist/qc/gd/smoke/

Per game and size, with the logging mock gdsdk (gdlib.MOCK, mode 'complete'):
  1. boots with the real game ID in GD_OPTIONS, the adapter decides 'ads' (SDK usable);
  2. real click/tap on the game's main play button (camo-critter: a fresh player lands in Level 1) -> state leaves the title;
  3. the game fills the viewport (largest canvas covers it, no page scroll in either direction);
  4. nothing prohibited is visible (nickname inputs, share/UGC buttons, links, URL / nickname / privacy-policy text),
     navigator.share / clipboard / window.open never called;
  5. SDK_GAME_PAUSE (sent by the mock exactly as the GD SDK does at an ad break) -> the game's pause+mute hooks run;
     measured: WebGL frames rendered while paused (draw calls), a game progress value where the game keeps rendering
     while paused (PROBE), and the audio level at the AudioContext destination (only measurable when the game was
     making sound just before the pause - otherwise listed as 'unmeasured', never counted as a pass);
     SDK_GAME_START -> resume+unmute hooks run, frames move again;
  6. 0 console errors, 0 requests to any host other than this origin and html5.api.gamedistribution.com.
Then the same game with the SDK script BLOCKED (no SDK from the start): boots, reaches play, adapter decides 'no-sdk',
every visible "Watch ad" label reads "Bonus". The only allowed console error there is the blocked SDK script itself."""
import json, sys
from gdlib import GD, GAMES, PLAY, FIRST, ROOT

ONLY = sys.argv[1].split(",") if len(sys.argv) > 1 else GAMES
IDS = json.loads((ROOT / "tools" / "portal" / "gd_ids.json").read_text())
OUT = ROOT / "dist" / "qc" / "gd" / "smoke"
g = GD(ONLY[0], OUT)
rows, unmeasured = [], []


# game-specific progress values (read-only) for games that keep rendering while their simulation is paused
PROBE = {"camo-critter": "__game.time", "shout-hop": "__game.stats().time", "one-yank-dinner": "__game.info().t", "cat-cafe": "__game.stats().coins",
         "inkfog-isles": "__game.info().t", "wrap-the-moon": "__game.info().t"}


def moving(slug, ms=800):
    """(WebGL draw calls in ms, change of the game's progress probe in ms)"""
    pr = PROBE.get(slug)
    d0, p0 = g.ev("window.__draws"), (g.ev(pr) if pr else None)
    g.pg.wait_for_timeout(ms)
    d1, p1 = g.ev("window.__draws"), (g.ev(pr) if pr else None)
    return d1 - d0, (None if pr is None else round(abs((p1 or 0) - (p0 or 0)), 4))


def level(ms=1500):
    m = 0.0
    for _ in range(ms // 100):
        m = max(m, g.ev("window.__rms()")); g.pg.wait_for_timeout(100)
    return round(m, 5)


def reach_play(slug):
    ok = g.until("window.__game && (__game.state!=='loading')", 120)
    g.pg.wait_for_timeout(2500)
    st0 = g.ev("window.__game && __game.state")
    btn = PLAY[slug]
    if btn and g.visible(btn):
        g.press(btn)
    g.pg.wait_for_timeout(1200)
    if slug in FIRST and g.visible(FIRST[slug]):
        g.press(FIRST[slug])
    g.pg.wait_for_timeout(4000)
    st1 = g.ev("window.__game && __game.state")
    if slug == "camo-critter":
        played = st1 == "playing"
    elif slug == "snail-knight":  # snail-knight's state lives on window.__game (G) as .state too
        played = st1 not in (None, "title", "loading")
    else:
        played = st1 not in (None, "title", "loading") and (st1 != st0 or st0 is None)
    return ok, played, st0, st1


for slug in ONLY:
    g.serve(slug)
    for label, w, h, mob in (("1280x720", 1280, 720, False), ("390x844", 390, 844, True)):
        e0, v0 = len(g.errors), len(g.violations)
        pg = g.new_ctx(w, h, mob, sdk="mock")
        pg.goto(g.base + "index.html?gdmode=complete")
        ok, played, st0, st1 = reach_play(slug)
        g.check(f"{label}: boots and reaches play with real input", ok and played, {"before": st0, "after": st1})
        sdk = g.sdk() or []
        g.check(f"{label}: GD_OPTIONS.gameId is the real ID from gd_ids.json", sdk[:1] == [[f"loaded:gameId={IDS[slug]}", sdk[0][1]]] if sdk else False, sdk[:2])
        g.check(f"{label}: adapter: SDK usable at boot (labels stay 'Watch ad')", "init:ads" in g.alog(), g.alog())
        fit = g.ev("""(()=>{const cs=[...document.querySelectorAll('canvas')].map(c=>c.getBoundingClientRect()).sort((a,b)=>b.width*b.height-a.width*a.height);
          const r=cs[0];const de=document.documentElement;return {canvas:r?[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]:null,vw:innerWidth,vh:innerHeight,
          sw:de.scrollWidth,sh:de.scrollHeight,bw:document.body.scrollWidth,bh:document.body.scrollHeight}})()""")
        c = fit["canvas"]
        fits = bool(c) and c[0] <= 1 and c[1] <= 1 and c[2] >= fit["vw"] - 1 and c[3] >= fit["vh"] - 1 and fit["sw"] <= fit["vw"] + 1 and fit["sh"] <= fit["vh"] + 1
        g.check(f"{label}: fills the viewport, no page scroll (no cuts)", fits, fit)
        g.shot(f"{label}-play")
        bad = g.ev("window.__visibleBad()")
        g.check(f"{label}: nothing prohibited visible (nickname/share/links/URL text)", not bad, bad)
        # ---- SDK_GAME_PAUSE / SDK_GAME_START
        n0 = len(g.alog())
        mv0, lv0 = moving(slug), level()
        g.ev("window.__gdFire('SDK_GAME_PAUSE')")
        g.pg.wait_for_timeout(300)
        mv1, lv1 = moving(slug), level()
        st_p = g.ev("window.__game && __game.state")
        g.shot(f"{label}-sdk-paused")
        g.ev("window.__gdFire('SDK_GAME_START')")
        g.pg.wait_for_timeout(600)
        mv2 = moving(slug)
        new = g.alog()[n0:]
        m = {"draws_probe_before": mv0, "draws_probe_paused": mv1, "draws_probe_after": mv2, "audio_before": lv0, "audio_paused": lv1, "state_paused": st_p, "adapter": new}
        g.check(f"{label}: SDK_GAME_PAUSE runs the game's pause+mute hooks, SDK_GAME_START its resume+unmute hooks", new[:2] == ["pause", "resume"], m)
        # behaviour (not just hooks): no frames rendered, or a frozen progress value where the game keeps rendering while paused
        if mv0[0] > 0 and mv1[0] == 0:
            froze = True  # the game stopped rendering
        elif mv0[1] not in (None, 0):
            froze = mv1[1] == 0  # still renders, but its simulation stopped
        else:
            froze = None
        resumed = mv2[0] > 0 and (mv1[0] > 0 or mv2[1] is None or mv0[1] in (None, 0) or mv2[1] > 0)
        if froze is None:
            unmeasured.append({"slug": slug, "size": label, "what": "pause: the game keeps rendering while paused and no progress value moved before the pause", **m})
            print(f"N/A  [{slug}] {label}: pause behaviour not measurable here (keeps rendering, nothing progressing)")
        else:
            g.check(f"{label}: while SDK-paused the game is frozen (no frames rendered, or its progress value stops); moves again after SDK_GAME_START", froze and resumed, m)
        if lv0 > 0:
            g.check(f"{label}: audio playing before the pause is silent while SDK-paused", lv1 == 0, m)
        else:
            unmeasured.append({"slug": slug, "size": label, "what": "mute: no game audio playing before the pause (level 0)", **m})
            print(f"N/A  [{slug}] {label}: mute not measurable (no audio before the pause)")
        rows.append({"slug": slug, "size": label, **m})
        sc = g.ev("window.__shareCalls")
        g.check(f"{label}: navigator.share / clipboard / window.open never called", not sc, sc)
        g.check(f"{label}: 0 console errors", len(g.errors) == e0, g.errors[e0:])
        g.check(f"{label}: only same-origin + {'html5.api.gamedistribution.com'} requests", len(g.violations) == v0, g.violations[v0:])
        g.ctx.close()
    # ---- SDK blocked: no SDK from the start
    e0 = len(g.errors)
    pg = g.new_ctx(1280, 720, False, sdk="blocked")
    pg.goto(g.base + "index.html")
    ok, played, st0, st1 = reach_play(slug)
    g.until("(window.__gdLog||[]).some(x=>x.startsWith('init:'))", 15)
    errs = g.errors[e0:]
    known = [e for e in errs if "Failed to load resource" in e and "ERR_FAILED" in e]
    g.errors[e0:] = [e for e in errs if e not in known]
    lab = g.ev("({watch:(document.body.innerText.match(/Watch ad/g)||[]).length,bonus:(document.body.innerText.match(/Bonus:/g)||[]).length})")
    g.check("SDK blocked: boots and reaches play", ok and played, {"before": st0, "after": st1, "known_console": known})
    g.check("SDK blocked: adapter decides 'no-sdk' (bonuses granted directly, labelled 'Bonus')", "init:no-sdk" in g.alog() and lab["watch"] == 0, {"log": g.alog(), "labels": lab})
    g.check("SDK blocked: 0 console errors besides the blocked SDK script itself", len(g.errors) == e0 and len(known) <= 1, {"other": g.errors[e0:], "known": known})
    g.shot("blocked-play")
    g.ctx.close()

tag = "smoke-" + ("all" if ONLY == GAMES else "-".join(ONLY))
json.dump({"rows": rows, "unmeasured": unmeasured}, open(OUT / f"pause_measurements-{tag}.json", "w"), indent=1)
g.finish(tag, {"unmeasured": unmeasured})
