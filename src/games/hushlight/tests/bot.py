"""Hushlight QA bot: steers with REAL keyboard input (arrow keys, WASD, E/Q/F/G/R/Space) and UI clicks.
window.__game.info() is only read to know where things are."""
import math, time, json
from collections import deque
from pathlib import Path

T0 = time.time()
LOG = []
OUT = Path("/tmp/qa/hushlight")


def log(*a):
    s = f"[{time.time() - T0:6.1f}s] " + " ".join(str(x) for x in a)
    print(s, flush=True); LOG.append(s)


class SoftLock(Exception):
    pass


def norm(a):
    return (a + math.pi * 3) % (math.pi * 2) - math.pi


class Bot:
    def __init__(self, s):
        self.s, self.pg = s, s.pg
        self.caught = 0
        self.banished_seen = 0
        self.shots = 0
        self.out = OUT

    # ---------- reading ----------
    def info(self):
        return self.s.info()

    def snap(self, name):
        p = self.out / f"{self.shots:02d}-{name}.png"; self.shots += 1
        self.pg.screenshot(path=str(p)); log("shot", p.name)

    # ---------- low level input ----------
    def hold(self, key, ms):
        self.pg.keyboard.down(key); self.pg.wait_for_timeout(int(ms)); self.pg.keyboard.up(key)

    def tap(self, key):
        self.pg.keyboard.press(key); self.pg.wait_for_timeout(250)

    def turn_to(self, yaw, tol=0.22, budget=10):
        for _ in range(budget):
            i = self.info(); d = norm(yaw - i["player"]["yaw"])
            if abs(d) <= tol:
                return True
            self.hold("ArrowLeft" if d > 0 else "ArrowRight", max(60, min(900, abs(d) / 2.2 * 1000 * 0.85)))
        return False

    def yaw_to(self, i, wx, wz):
        p = i["player"]; return math.atan2(-(wx - p["x"]), -(wz - p["z"]))

    # ---------- world model ----------
    def walkable(self, i, x, z):
        g = i["grid"]
        if z < 0 or z >= len(g) or x < 0 or x >= len(g[0]):
            return False
        c = g[z][x]
        if c == ".":
            return True
        if c == "D":
            k = 0
            for zz, row in enumerate(g):
                for xx, cc in enumerate(row):
                    if cc == "D":
                        if (xx, zz) == (x, z):
                            return k in i["doors"]
                        k += 1
        return False

    def cell_of(self, i):
        """Player cell; if the centre is inside a prop's cell, the nearest walkable neighbour."""
        p = i["player"]; c = (p["cx"], p["cz"])
        if self.walkable(i, *c):
            return c
        best = min(((x, z) for x in range(c[0] - 1, c[0] + 2) for z in range(c[1] - 1, c[1] + 2) if self.walkable(i, x, z)),
                   key=lambda q: math.hypot(q[0] * 2 + 1 - p["x"], q[1] * 2 + 1 - p["z"]), default=c)
        return best

    def path(self, i, goal_cells):
        p = i["player"]; start = self.cell_of(i); goals = set(goal_cells)
        q, prev = deque([start]), {start: None}
        while q:
            c = q.popleft()
            if c in goals:
                out = []
                while c != start:
                    out.append(c); c = prev[c]
                return out[::-1]
            for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                n = (c[0] + dx, c[1] + dz)
                if n not in prev and self.walkable(i, *n):
                    prev[n] = c; q.append(n)
        return None

    # ---------- survival ----------
    def guard(self):
        """Deal with the Hush, a flat torch, reading and being caught. Returns True if it acted."""
        st = self.s.state()
        if st == "reading":
            self.tap("KeyE"); return True
        if st == "caught":
            self.caught += 1; log("CAUGHT (#%d); clicking Wake up" % self.caught)
            self.snap("caught")
            self.pg.wait_for_selector("#wakeBtn", state="visible"); self.pg.click("#wakeBtn"); self.pg.wait_for_timeout(1800)
            return True
        if st != "playing":
            return False
        i = self.info(); p = i["player"]
        near = []
        for h in i["hush"]:
            if h["state"] in ("banished", "calm"):
                continue
            d = math.hypot(h["x"] - p["x"], h["z"] - p["z"])
            if d < (9.5 if not h["big"] else 5.0):
                near.append((d, h))
        if near:
            near.sort(key=lambda t: t[0]); d, h = near[0]
            if h["big"]:
                # the torch only slows the Great Hush: flash it when close, otherwise keep moving
                if d < 4.5 and i["charge"] >= 20 and time.time() - getattr(self, "last_flash", 0) > 3:
                    self.turn_to(self.yaw_to(i, h["x"], h["z"]), tol=0.3, budget=4)
                    self.last_flash = time.time()
                    log("flash at Great Hush d=%.1f" % d); self.tap("Space")
                    return True
                near = [t for t in near if not t[1]["big"]]
                if not near:
                    return False
                d, h = near[0]
            if not i["torchOn"] and i["charge"] > 4:
                self.tap("KeyF")
            yaw = self.yaw_to(i, h["x"], h["z"])
            self.turn_to(yaw, tol=0.18, budget=6)
            i = self.info()
            if len(near) > 1 or i["charge"] < 12 or d < 3.0:
                if i["charge"] >= 20 and time.time() - getattr(self, "last_flash", 0) > 3:
                    self.last_flash = time.time()
                    log("flash at Hush d=%.1f" % d); self.tap("Space")
            self.pg.wait_for_timeout(500)
            return True
        if i["charge"] < 35 or not i["torchOn"]:
            log("winding torch from %.0f%%" % i["charge"])
            self.pg.keyboard.down("KeyR")
            for _ in range(14):
                self.pg.wait_for_timeout(300)
                j = self.info()
                if j["charge"] >= 92 or any(hh["state"] == "hunt" for hh in j["hush"]):
                    break
            self.pg.keyboard.up("KeyR")
            if not self.info()["torchOn"]:
                self.tap("KeyF")
            return True
        return False

    # ---------- movement ----------
    def goto(self, goal_cells, label="", timeout=300):
        t0 = time.time(); tlog = t0
        while True:
            if time.time() - tlog > 12:
                tlog = time.time(); i = self.info(); p = i["player"]
                log(f"  .. {label}: at {p['cx']},{p['cz']} ({p['x']:.1f},{p['z']:.1f}) yaw={p['yaw']:.2f} charge={i['charge']:.0f} fps={i['fps']:.0f} hush=" +
                    ";".join(f"{h['state']}@{h['x']:.1f},{h['z']:.1f}" for h in i['hush']))
            if time.time() - t0 > timeout:
                raise SoftLock(f"goto {label} timed out")
            if self.guard():
                continue
            i = self.info()
            if i["state"] != "playing":
                self.pg.wait_for_timeout(300); continue
            pth = self.path(i, goal_cells)
            if pth is None:
                raise SoftLock(f"no path to {label} from {i['player']['cx']},{i['player']['cz']}")
            p = i["player"]
            if not pth:
                # centre on the goal cell
                sc = self.cell_of(i)
                cx, cz = sc[0] * 2 + 1, sc[1] * 2 + 1
                if math.hypot(cx - p["x"], cz - p["z"]) < 0.45:
                    return i
                tx, tz = cx, cz
            else:
                tx, tz = pth[0][0] * 2 + 1, pth[0][1] * 2 + 1
            yaw = self.yaw_to(i, tx, tz)
            if abs(norm(yaw - p["yaw"])) > 0.3:
                self.turn_to(yaw, tol=0.2, budget=4)
                continue
            dist = math.hypot(tx - p["x"], tz - p["z"])
            # extend through straight runs of the path (fewer stop/starts)
            if len(pth) > 1:
                dx, dz = pth[0][0] - p["cx"], pth[0][1] - p["cz"]
                k = 1
                while k < len(pth) and k < 4 and (pth[k][0] - pth[k - 1][0], pth[k][1] - pth[k - 1][1]) == (dx, dz):
                    k += 1
                if k > 1 and abs(norm(yaw - p["yaw"])) < 0.15:
                    dist = math.hypot(pth[k - 1][0] * 2 + 1 - p["x"], pth[k - 1][1] * 2 + 1 - p["z"]) - 0.6
            self.hold("KeyW", max(90, min(2200, dist / 3.0 * 1000)))

    def adjacent(self, i, x, z):
        return [(x + dx, z + dz) for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1)) if self.walkable(i, x + dx, z + dz)]

    def face_target(self, x, z, kind=None):
        for _ in range(8):
            i = self.info()
            self.turn_to(self.yaw_to(i, x * 2 + 1, z * 2 + 1), tol=0.2, budget=5)
            i = self.info()
            t = i["target"]
            if t and t["x"] == x and t["z"] == z:
                return i
            self.pg.wait_for_timeout(150)
        raise SoftLock(f"cannot target {x},{z}: prompt={i['prompt']!r} target={i['target']}")

    def set_mirror(self, x, z, want):
        k = f"{x},{z}"
        for attempt in range(6):
            i = self.info()
            if i["mirrors"].get(k) == want:
                return
            self.goto(self.adjacent(i, x, z), f"mirror {k}")
            if self.guard():
                continue
            self.face_target(x, z)
            self.tap("KeyE"); self.pg.wait_for_timeout(350)
            log(f"mirror {k} -> {self.info()['mirrors'].get(k)} (want {want})")
        raise SoftLock(f"mirror {k} never reached {want}")

    def take(self, x, z, label):
        for attempt in range(6):
            i = self.info()
            it = [t for t in i["items"] if t["x"] == x and t["z"] == z][0]
            if it["id"] in i["taken"]:
                return
            self.goto([(x, z)], label)
            if self.guard():
                continue
            i = self.info()
            if not (i["target"] and i["target"]["x"] == x and i["target"]["z"] == z):
                self.face_target(x, z)
            self.tap("KeyE"); self.pg.wait_for_timeout(500)
            if self.s.state() == "reading":
                self.snap("page"); self.tap("KeyE")
            log(f"took {label}: pages={self.info()['pages']} jars={self.info()['jars']} carried={self.info()['carried']}")
        raise SoftLock(f"could not take {label}")

    def place(self, x, z, want):
        k = f"{x},{z}"
        for attempt in range(4):
            i = self.info()
            if i["mirrors"].get(k):
                break
            self.goto(self.adjacent(i, x, z), f"stand {k}")
            if self.guard():
                continue
            self.face_target(x, z); self.tap("KeyE"); self.pg.wait_for_timeout(350)
        log(f"placed mirror on {k}: {self.info()['mirrors'].get(k)}")
        self.set_mirror(x, z, want)

    def latched(self):
        return len(self.info()["latched"])

    def exit_via(self, x, z, label):
        lvl = self.info()["level"]
        i = self.info()
        adj = self.adjacent(i, x, z)
        self.goto(adj, label)
        t0 = time.time()
        while self.info()["level"] == lvl:
            if time.time() - t0 > 40:
                raise SoftLock("exit " + label)
            if self.guard():
                continue
            i = self.info()
            self.turn_to(self.yaw_to(i, x * 2 + 1, z * 2 + 1), tol=0.25, budget=3)
            self.hold("KeyW", 400)
        self.pg.wait_for_timeout(1500)
        log("entered level", self.info()["levelId"])

    def choose(self, kind):
        i = self.info()
        sp = [s for s in i["specials"] if s["kind"] == kind][0]
        self.goto(self.adjacent(i, sp["x"], sp["z"]), "special " + kind)
        self.face_target(sp["x"], sp["z"])
        self.tap("KeyE"); self.pg.wait_for_timeout(300)
        self.snap(f"confirm-{kind}")
        self.tap("KeyE")
        self.pg.wait_for_selector("#endM:not(.hidden)", timeout=60000)
        self.pg.wait_for_timeout(1200)


