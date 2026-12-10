"""A 'competent player' bot that sails only by pointing (real CDP touch or real mouse hold), like a human on a
phone. No escape manoeuvres: a stuck event (moved < 2 m in 3 s of game time while steering) is counted, the bot
just moves on to its next waypoint. It hugs the coast, uses the spyglass, grabs casks it can see, and decides
when to go home from its own measured oil use per metre (it never reads hidden costs)."""
import math


class Pointer:
    def __init__(self, s, touch):
        self.s, self.touch, self.down = s, touch, False
        if touch:
            self.cdp = s.ctx.new_cdp_session(s.pg)

    def aim(self, i, tx, tz):
        b, sc = i["boat"], i["scr"]
        dx, dz = tx - b["x"], tz - b["z"]; d = math.hypot(dx, dz) or 1
        r = min(110, 60 + d * 4)  # never aim right on top of the boat (that means 'stop here')
        x, y = sc["x"] + dx / d * r, sc["y"] + dz / d * r
        if self.touch:
            self.cdp.send("Input.dispatchTouchEvent", {"type": "touchMove" if self.down else "touchStart", "touchPoints": [{"x": x, "y": y, "id": 7}]})
        else:
            self.s.pg.mouse.move(x, y)
            if not self.down:
                self.s.pg.mouse.down()
        self.down = True

    def release(self):
        if not self.down:
            return
        if self.touch:
            self.cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        else:
            self.s.pg.mouse.up()
        self.down = False


def ring(s):
    return s.pg.evaluate("""() => { const g = window.__game, pts = [];
      for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2; let r = 114;
        while (r > 10 && g.height(Math.sin(a) * r, Math.cos(a) * r) < -2.4) r -= 1;
        let rr = Math.min(108, r + 6); while (rr < 110 && g.height(Math.sin(a) * rr, Math.cos(a) * rr) > -1.5) rr += 1;
        pts.push([Math.sin(a) * rr, Math.cos(a) * rr]); }
      return pts; }""")


def sail(s, touch, shot=None, max_game_s=400):
    """Returns a dict of what happened. `shot(name)` is called at key moments."""
    shot = shot or (lambda n: None)
    p = Pointer(s, touch)
    pts = ring(s); n = len(pts)
    i = s.info(); hx, hz = i["harbor"]["x"], i["harbor"]["z"]
    oil0 = i["oil"]; travelled = 0.0; last = (i["boat"]["x"], i["boat"]["z"])
    idx, home, path, last_spy, chk_t, chk_pos = 1, False, [], 0, i["t"], last
    stuck, seen, info, spent_spy = 0, set(), {}, 0.0
    steps, t_first = 0, i["t"]
    seg = lambda a, b: math.hypot(a[0] - b[0], a[1] - b[1])
    while True:
        i = s.info()
        if i["state"] != "playing":
            break
        t, b = i["t"], i["boat"]; pos = (b["x"], b["z"])
        travelled += seg(pos, last); last = pos
        if t > max_game_s:
            info["timeout"] = True; break
        if i["found"] and "wonder" not in seen: seen.add("wonder"); shot("first-wonder")
        if i["low"] and "low" not in seen: seen.add("low"); shot("low-oil"); info["low_at"] = round(t, 1)
        if i["dockVisible"] and home:
            p.aim(i, hx, hz); s.wait_game(0.3)  # point at the dock so the released course keeps us in the ring
            p.release(); s.wait_game(0.2); shot("dock-button")
            if not s.info()["dockVisible"]:
                continue
            s.click("#bDock", touch=touch); info["docked_oil"] = i["oil"]; break
        if not home:
            # oil needed to get home either way round, from the bot's own measured burn per metre
            bpm = max(0.08, (oil0 - i["oil"] - spent_spy) / max(60.0, travelled))  # sailing burn only
            fwd = [pts[k % n] for k in range(idx, n)] + [[hx, hz - 9], [hx, hz]]
            back = [pts[k] for k in range(min(idx - 1, n - 1), -1, -1)] + [[hx, hz - 9], [hx, hz]]
            cost = lambda P: sum(seg(a, c) for a, c in zip([pos] + P[:-1], P))
            cf, cb = cost(fwd), cost(back)
            if i["oil"] < min(cf, cb) * bpm * 1.12 + 6:
                home = True; path = fwd if cf <= cb else back
                info.update(home_at=round(t, 1), home_oil=i["oil"], home_dir="forward" if cf <= cb else "back")
            elif idx >= n:
                home = True; path = [[hx, hz - 9], [hx, hz]]
        if home:
            tx, tz = path[0]
            if seg(pos, path[0]) < 6 and len(path) > 1:
                path.pop(0); continue
        else:
            tx, tz = pts[idx % n]
            if seg(pos, (tx, tz)) < 7:
                idx += 1; continue
            for c in i["casks"]:  # detour for casks the lamp has revealed
                if c["id"] not in i["casksTaken"] and seg(pos, (c["x"], c["z"])) < i["radius"] * 1.1:
                    tx, tz = c["x"], c["z"]; break
            if t - last_spy > 10 and i["oil"] > 40:
                last_spy = t; spent_spy += 5
                if touch:
                    p.release(); s.click("#bSpy", touch=True)
                else:
                    s.pg.keyboard.press("Space")
                if "spy" not in seen: seen.add("spy"); s.wait_game(0.6); shot("spyglass")
        if t - chk_t > 3:
            if seg(pos, chk_pos) < 2:
                stuck += 1; info.setdefault("stuck_at", []).append([round(b["x"], 1), round(b["z"], 1), round(t, 1)])
                info.setdefault("stuck_diag", []).append(dict(target=[round(tx, 1), round(tz, 1)], v=b["v"], h=b["h"], scr=i["scr"], home=home, idx=idx, state=i["state"]))
                shot(f"stuck-{stuck}")
                if home and len(path) > 1: path.pop(0)
                elif not home: idx += 1
            chk_t, chk_pos = t, pos
        p.aim(i, tx, tz); steps += 1
        s.wait_game(0.25)
    p.release()
    info.update(stuck=stuck, travelled=round(travelled), laps_waypoints=idx, game_s_per_decision=round((i["t"] - t_first) / max(1, steps), 2))
    return info
