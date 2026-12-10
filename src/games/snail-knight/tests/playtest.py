#!/usr/bin/env python3
"""Full playtest with real input (mouse clicks on desktop, touch taps on the phone context, keyboard for Space/Esc).
Flow per viewport: title -> scripted first minute -> several forks/encounters/equips (one card left to auto-pick) ->
inn + Camp upgrade -> Atlas -> pause/settings -> leave to title -> reload (progress kept) -> rewind the save clock
by 3 h and reload (offline gain scroll, rewarded double) -> Daily Road to the end -> nickname + leaderboard -> title.
window.__game is only READ (info()) to know what is on screen; timeScale speeds game time because software WebGL
renders ~3 fps here (stated in the report). The one non-input step is rewinding the saved timestamp in localStorage
to stand in for 3 hours away; it is printed in the report.

  python3 src/games/snail-knight/tests/playtest.py [--sizes 1280x720,390x844] [--out /tmp/qa/sk/play]
"""
import argparse, json, sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from harness import Session, sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument("--sizes", default="1280x720,390x844")
ap.add_argument("--out", default="/tmp/qa/sk/play")
ap.add_argument("--forks", type=int, default=4)
A = ap.parse_args()
OUT = Path(A.out)
IGNORE = ("Failed to load resource", "GPU stall due to ReadPixels")
REPORT = {}


class Play:
    def __init__(self, s, tag):
        self.s, self.tag, self.n = s, tag, 0
        self.log = []
        self.counts = {"foe": 0, "fork": 0, "equip": 0, "sell": 0, "friend": 0, "inn": 0, "auto": 0, "perfect_attempts": 0}

    def shot(self, name):
        self.n += 1
        p = OUT / f"{self.tag}-{self.n:02d}-{name}.png"
        self.s.shot(p)
        return p

    def info(self):
        return self.s.info()

    def ts(self, v):
        self.s.pg.evaluate(f"window.__game.timeScale = {v}")

    def tap_xy(self, x, y):
        if self.s.mobile:
            self.s.pg.touchscreen.tap(x, y)
        else:
            self.s.pg.mouse.click(x, y)

    def ring(self, careful=False):
        """Tap the ring when it overlaps the target (real tap at the ring)."""
        try:
            self.s.wait_for("window.__game.info().ring", 8000, 20)
        except TimeoutError:
            return None
        if careful:
            self.ts(1)
        w, h = self.s.pg.viewport_size["width"], self.s.pg.viewport_size["height"]
        p0 = self.info()["stat"]["perfect"]
        while True:
            i = self.info()
            if not i["ring"]:
                break
            if abs(i["ringScale"] - 1) < (0.1 if careful else 0.15):
                self.tap_xy(w // 2, int(h * 0.42))
                break
            self.s.pg.wait_for_timeout(10)
        self.s.pg.wait_for_timeout(300)
        if careful:
            self.ts(8)
        return self.info()["stat"]["perfect"] > p0

    def handle_card(self, let_auto=False):
        i = self.info()
        if not i["card"]:
            return None
        self.s.pg.wait_for_timeout(400)
        i = self.info()
        if not i["card"]:
            return None
        if let_auto and i["card"][0] != "equip":
            t0 = i["playT"]
            self.shot("auto-countdown")
            self.s.wait_for("(() => { const i = window.__game.info(); return !i.card || i.card[0] === 'equip'; })()", 120000, 100)
            self.counts["auto"] += 1
            self.log.append(["left card alone -> auto-picked after", round(self.info()["playT"] - t0, 1), "game s"])
            return "auto"
        if i["card"][0] == "equip":
            better = self.s.pg.evaluate("!!document.querySelector('#card [data-k=eq].go')")
            if self.counts["equip"] < 3 or better:
                self.shot("loot")
                self.s.click("#card [data-k=eq]")
                self.counts["equip"] += 1
                self.s.pg.wait_for_timeout(500)
                self.shot("equipped")
            else:
                self.s.click("#card [data-k=sell]")
                self.counts["sell"] += 1
            return "loot"
        t = i["stop"]["t"]
        if t == "fork":
            k = self.counts["fork"] % len(i["card"])
            self.shot("fork")
            self.s.click(f"#card .opt[data-i='{k}']")
            self.counts["fork"] += 1
            self.s.pg.wait_for_timeout(600)
            self.shot("after-fork")
            return "fork"
        if t == "inn":
            self.ts(1)  # slow screenshots at timeScale 8 would let the inn's 9 s auto timer expire mid-test
            self.shot("inn")
            self.s.click("#card .opt[data-i='2']")  # Camp
            self.s.pg.wait_for_timeout(600)
            self.shot("camp")
            bought = self.s.pg.evaluate("[...document.querySelectorAll('#modal [data-u]')].filter(b => !b.disabled).map(b => b.dataset.u)")
            if bought:
                self.s.click(f"#modal [data-u='{bought[0]}']")
                self.s.pg.wait_for_timeout(400)
                self.log.append(["bought camp upgrade", bought[0], self.info()["up"]])
                self.shot("camp-bought")
            self.s.click("#modal .x")
            self.s.pg.wait_for_timeout(300)
            self.s.click("#card .opt[data-i='0']")  # Rest
            self.counts["inn"] += 1
            self.s.pg.wait_for_timeout(500)
            self.ts(8)
            return "inn"
        if t == "foe":
            self.counts["foe"] += 1
            if self.counts["foe"] in (2, 6):
                self.shot(f"foe-{i['stop']['id']}")
            idx = self.s.pg.evaluate("(() => { const b = document.querySelector('#card .opt.rec:not([disabled])') || document.querySelector('#card .opt:not([disabled])'); return +b.dataset.i; })()")
            k = i["card"][idx]
            self.s.click(f"#card .opt[data-i='{idx}']")
            if k in ("charge", "shell"):
                careful = self.counts["perfect_attempts"] < 2
                if careful:
                    self.counts["perfect_attempts"] += 1
                got = self.ring(careful)
                if careful:
                    self.log.append(["Perfect attempt at timeScale 1", got])
            self.s.pg.wait_for_timeout(300)
            if self.counts["foe"] in (2, 6):
                self.shot("foe-result")
            return "foe"
        # friendly stop: first option (or 'pass' for the merchant when buying is disabled)
        self.counts["friend"] += 1
        self.shot(f"stop-{t}")
        idx = self.s.pg.evaluate("+document.querySelector('#card .opt:not([disabled])').dataset.i")
        self.s.click(f"#card .opt[data-i='{idx}']")
        if t == "chest" or i["card"][idx] == "haggle":
            self.ring()
        return t


def run(w, h, mobile):
    tag = f"{w}x{h}"
    R = REPORT[tag] = {}
    with sync_playwright() as pw:
        s = Session(pw, w, h, mobile=mobile)
        P = Play(s, tag)
        s.open(4500)
        P.shot("title")
        s.click("#bRide")
        P.ts(4)
        t0 = time.time()
        # ride with real input until enough forks / an inn, with one card left to auto-pick
        left_auto = False
        while (P.counts["fork"] < A.forks or P.counts["inn"] < 1) and time.time() - t0 < 1500:
            i = P.info()
            if i["card"]:
                la = (not left_auto) and P.counts["fork"] >= 2 and i["card"][0] != "equip" and i["stop"] and i["stop"]["t"] == "foe"
                r = P.handle_card(let_auto=la)
                if la:
                    left_auto = True
                if P.counts["fork"] == 1 and r == "fork":
                    P.ts(8)
            elif i["modal"]:
                P.shot("unexpected-modal")
                s.click("#modal .pbtn")
            s.pg.wait_for_timeout(200)
        i = P.info()
        R["ride"] = {"wall_s": round(time.time() - t0), "game_s": round(i["playT"]), "dist_m": round(i["dist"]), "lv": i["lv"], "coins": i["coins"], "hp": round(i["hp"]),
                     "gear": i["gear"], "stat": i["stat"], "counts": P.counts, "atlas": i["atlas"], "up": i["up"]}
        P.shot("riding-late")
        # Atlas (HUD button), tabs
        s.click("#bAtlas2"); s.pg.wait_for_timeout(500); P.shot("atlas-biomes")
        s.click("#modal [data-t=f]"); s.pg.wait_for_timeout(300); P.shot("atlas-encounters")
        s.click("#modal [data-t=m]"); s.pg.wait_for_timeout(300); P.shot("atlas-landmarks")
        s.click("#modal .x"); s.pg.wait_for_timeout(300)
        # gear slot info
        s.click("#gearBar [data-slot=lance]"); s.pg.wait_for_timeout(300); P.shot("gear-info"); s.click("#modal .x")
        # pause -> settings -> how -> home (keyboard Esc on desktop, pause button on phone)
        if mobile:
            s.click("#bPause")
        else:
            s.pg.keyboard.press("Escape")
        s.pg.wait_for_timeout(400); P.shot("pause")
        s.click("#pSet"); s.pg.wait_for_timeout(300); P.shot("settings")
        s.click("#modal .x"); s.pg.wait_for_timeout(200)
        s.click("#bPause"); s.pg.wait_for_timeout(300)
        before = P.info()
        s.click("#pHome"); s.pg.wait_for_timeout(1200)
        P.shot("title-after-ride")
        # reload: progress kept
        s.pg.reload(); s.pg.wait_for_timeout(4500)
        after = P.info()
        R["reload_kept"] = {"dist_before": round(before["dist"], 1), "dist_after": round(after["dist"], 1), "lv": [before["lv"], after["lv"]], "coins": [before["coins"], after["coins"]], "modal_after_reload": after["modal"]}
        # offline: rewind the saved timestamp by 3 hours, reload
        # leave the game page first (its pagehide handler saves), then edit the save on another same-origin page
        s.pg.goto(s.url.split("snail-knight/")[0] + "snail-knight/README.md"); s.pg.wait_for_timeout(300)
        s.pg.evaluate("(() => { const k = 'cozyplay.snail-knight'; const v = JSON.parse(localStorage.getItem(k)); v.t -= 3 * 3600 * 1000; localStorage.setItem(k, JSON.stringify(v)); })()")
        s.pg.goto(s.url); s.pg.wait_for_timeout(5000)
        off = P.info()
        P.shot("away-scroll")
        txt = s.pg.inner_text("#modal .panel") if off["modal"] else ""
        coins_pre = off["coins"]
        if s.pg.query_selector("#awAd"):
            s.click("#awAd"); s.pg.wait_for_timeout(4200)
            P.shot("away-doubled")
        dbl = P.info()["coins"]
        s.click("#awOk"); s.pg.wait_for_timeout(500)
        R["offline"] = {"rewound_h": 3, "dist_before": round(after["dist"]), "dist_after": round(off["dist"]), "lv": [after["lv"], off["lv"]], "coins_after_scroll": coins_pre, "coins_after_double": dbl, "scroll_text": txt[:400]}
        # Daily Road
        P.shot("title-before-daily")
        s.click("#bDaily"); s.pg.wait_for_timeout(1500)
        P.shot("daily-intro")
        if P.info()["modal"]:
            s.click("#dGo")
        P.ts(6)
        t1 = time.time()
        while P.info()["state"] in ("playing", "event", "paused") and time.time() - t1 < 900:
            i = P.info()
            if i["card"]:
                P.handle_card()
            elif i["modal"] and i["state"] not in ("won", "lost"):
                s.click("#modal .pbtn")
            s.pg.wait_for_timeout(200)
        s.pg.wait_for_timeout(1500)
        i = P.info()
        R["daily"] = {"end_state": i["state"], "score": i["score"], "wall_s": round(time.time() - t1), "stat": i["stat"]}
        P.shot("daily-end")
        if s.pg.query_selector("#nick"):
            s.pg.fill("#nick", "QA Snail")  # typing into the input
            s.click("#nickOk"); s.pg.wait_for_timeout(600)
            P.shot("daily-nick-saved")
        s.click("#dLB"); s.pg.wait_for_timeout(1200); P.shot("leaderboard")
        rows = s.pg.inner_text("#cozy-lb ol")
        R["daily"]["leaderboard_rows"] = rows.replace("\n", " | ")[:200]
        s.click("#cozy-lb .x"); s.pg.wait_for_timeout(300)
        s.click("#dHome"); s.pg.wait_for_timeout(3500)
        P.shot("title-after-daily")
        R["title_after_daily"] = s.pg.inner_text("#title .dcard").replace("\n", " | ")
        R["log"] = P.log
        R["errors"] = [e for e in s.errors if not any(x in e for x in IGNORE)]
        R["ignored_harness_messages"] = len(s.errors) - len(R["errors"])
        R["shots"] = P.n
        s.close()


for sz in A.sizes.split(","):
    w, h = map(int, sz.split("x"))
    run(w, h, w < 600)
    print(json.dumps({sz: REPORT[sz]}, indent=1), flush=True)
(OUT / "report.json").write_text(json.dumps(REPORT, indent=1))
