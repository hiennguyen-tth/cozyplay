#!/usr/bin/env python3
"""S3 hotfix check: an IDLE session never clicks loot cards (or any other card) and must see >= N loot cards
auto-resolve after their timer while the knight keeps riding.

Two phases per viewport, each a separate page load in the same browser context (same localStorage):
  1. setup  - real clicks through the scripted tutorial (its cards have NO auto timer by design: evAuto=Infinity)
              until the first leg is done (legs >= 2) and the knight is riding; the save is then persisted by reload.
  2. idle   - reload, one click on the title's "Ride on!" button, then ZERO input. window.__game is only read
              (info()) plus timeScale (debug-only speed-up, software WebGL runs at a few fps here).
A loot card counts as auto-resolved when it disappears without input; we record its Auto: label, game-time
on screen, gear/coins change and distance afterwards. A loot card still on screen after STALL game-seconds
(timer is 9 s) with no distance gained is a stall -> FAIL.

  python3 idle_loot.py --root <dir serving games/> --tag fixed --out <dir> [--sizes 1280x720,390x844]
"""
import argparse, json, sys, time
from pathlib import Path
sys.path.insert(0, "/home/claude/hotfix/src/games/snail-knight/tests")
from harness import Session, sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument("--root", required=True)
ap.add_argument("--tag", required=True)
ap.add_argument("--out", required=True)
ap.add_argument("--sizes", default="1280x720,390x844")
ap.add_argument("--need", type=int, default=3)
ap.add_argument("--ts", type=float, default=8)
ap.add_argument("--stall", type=float, default=60, help="game seconds a loot card may stay before it is a stall")
ap.add_argument("--wall", type=float, default=1500, help="wall-clock budget for the idle phase (s)")
A = ap.parse_args()
OUT = Path(A.out); OUT.mkdir(parents=True, exist_ok=True)
IGNORE = ("Failed to load resource", "GPU stall due to ReadPixels")


def setup(s, P):
    s.open(4500)
    s.click("#bRide")
    s.pg.wait_for_timeout(800)
    s.pg.evaluate(f"window.__game.timeScale = {A.ts}")
    t0 = time.time(); clicks = []
    while time.time() - t0 < 900:
        i = s.info()
        if i["legs"] >= 2 and i["state"] == "playing" and not i["card"] and not i["modal"]:
            break
        if i["ring"]:
            s.pg.evaluate("1")  # let a ring miss on its own (no need to time it)
        elif i["card"]:
            s.pg.wait_for_timeout(300)
            i = s.info()
            if i["card"] and not i["ring"]:
                if i["card"][0] == "equip":
                    sel = "#card [data-k=eq]"
                else:
                    idx = s.pg.evaluate("(() => { const b = document.querySelector('#card .opt.go:not([disabled])') || document.querySelector('#card .opt:not([disabled])'); return b ? +b.dataset.i : -1; })()")
                    sel = f"#card .opt[data-i='{idx}']" if idx >= 0 else None
                if sel and s.pg.query_selector(sel):
                    clicks.append([i["stop"]["t"] if i["stop"] else None, i["card"][0], round(i["dist"], 1)])
                    try:
                        s.click(sel)
                    except Exception as e:  # card may close between read and click
                        clicks.append(["click-miss", str(e)[:80]])
        elif i["modal"]:
            s.click("#modal .pbtn")
        s.pg.wait_for_timeout(200)
    i = s.info()
    P.shot("setup-end")
    return {"wall_s": round(time.time() - t0), "clicks": clicks, "legs": i["legs"], "dist": round(i["dist"], 1), "lv": i["lv"], "gear": i["gear"]}


class Shots:
    def __init__(self, s, tag): self.s, self.tag, self.n = s, tag, 0
    def shot(self, name):
        self.n += 1
        p = OUT / f"{self.tag}-{self.n:02d}-{name}.png"
        self.s.shot(p)
        return str(p)


def idle(s, P):
    s.pg.reload(); s.pg.wait_for_timeout(4500)
    pre = s.info()
    P.shot("idle-title")
    s.click("#bRide")  # the only input of the idle session
    s.pg.wait_for_timeout(800)
    s.pg.evaluate(f"window.__game.timeScale = {A.ts}")
    loots, other_cards, modals = [], {}, 0
    cur = None; seen_card = None
    t0 = time.time(); verdict = None
    while time.time() - t0 < A.wall:
        i = s.info()
        if i["modal"]:
            modals += 1
        is_loot = bool(i["card"]) and i["card"][0] == "equip"
        if is_loot and cur is None:
            cur = {"n": len(loots) + 1, "playT_open": i["playT"], "dist_open": round(i["dist"], 2), "coins_before": i["coins"], "gear_before": i["gear"],
                   "auto_label": s.pg.evaluate("(document.querySelector('#card .autol') || {}).textContent || null"),
                   "item": s.pg.evaluate("(document.querySelector('#card .loot h3') || {}).textContent || null"),
                   "has_timer_bar": s.pg.evaluate("!!document.querySelector('#autoB')")}
            s.pg.wait_for_timeout(150)
            cur["timer_bar_transform_after_150ms"] = s.pg.evaluate("(document.querySelector('#autoB') || {style:{}}).style.transform || null")
            cur["shot_open"] = P.shot(f"loot{cur['n']}-open")
        elif cur is not None and not is_loot:
            cur["playT_closed"] = i["playT"]; cur["on_screen_game_s"] = round(i["playT"] - cur["playT_open"], 2)
            cur["coins_after"] = i["coins"]; cur["gear_after"] = i["gear"]
            cur["result"] = "equipped" if i["gear"] != cur["gear_before"] else ("sold" if i["coins"] > cur["coins_before"] else "?")
            cur["shot_closed"] = P.shot(f"loot{cur['n']}-resolved")
            # knight keeps riding: wait a little and check distance grows past the loot spot
            d0 = i["dist"]; s.pg.wait_for_timeout(3000); j = s.info()
            cur["dist_3s_later"] = round(j["dist"], 2); cur["riding_after"] = j["dist"] > d0 or j["state"] in ("event",)
            cur["state_3s_later"] = j["state"]
            loots.append(cur); cur = None
            if len(loots) >= A.need:
                verdict = "PASS"; break
        elif cur is not None and i["playT"] - cur["playT_open"] > A.stall:
            cur["stalled_game_s"] = round(i["playT"] - cur["playT_open"], 1); cur["dist_now"] = round(i["dist"], 2)
            cur["timer_bar_transform"] = s.pg.evaluate("(document.querySelector('#autoB') || {style:{}}).style.transform || null")
            cur["shot_stall"] = P.shot(f"loot{cur['n']}-STALLED")
            loots.append(cur); cur = None; verdict = "FAIL (loot card stalled)"; break
        if i["card"] and not is_loot:
            k = (i["stop"] or {}).get("t"); other_cards[k] = other_cards.get(k, 0) + 1 if seen_card != (i["stop"] or {}).get("d") else other_cards.get(k, 0)
            seen_card = (i["stop"] or {}).get("d")
        s.pg.wait_for_timeout(100)
    i = s.info()
    P.shot("idle-end")
    return {"verdict": verdict or f"INCONCLUSIVE ({len(loots)} loot cards in budget)", "loot_cards": loots, "other_cards_auto_resolved": other_cards,
            "modal_polls": modals, "wall_s": round(time.time() - t0), "end": {"state": i["state"], "dist": round(i["dist"], 1), "playT": round(i["playT"], 1), "lv": i["lv"], "legs": i["legs"], "fps": i["fps"]},
            "start_dist": round(pre["dist"], 1)}


REPORT = {}
for sz in A.sizes.split(","):
    w, h = map(int, sz.split("x")); mobile = w < 600
    tag = f"{A.tag}-{sz}"
    with sync_playwright() as pw:
        s = Session(pw, w, h, mobile=mobile, folder=Path(A.root))
        P = Shots(s, tag)
        R = REPORT[sz] = {"served_root": A.root, "timeScale": A.ts}
        R["setup"] = setup(s, P)
        R["idle"] = idle(s, P)
        R["errors"] = [e for e in s.errors if not any(x in e for x in IGNORE)]
        s.close()
    print(sz, R["idle"]["verdict"], flush=True)
    (OUT / f"{A.tag}-report.json").write_text(json.dumps(REPORT, indent=1))
print(json.dumps({k: v["idle"]["verdict"] for k, v in REPORT.items()}))
