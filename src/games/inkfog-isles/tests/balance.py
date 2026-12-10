"""Balance + steering runs: one full voyage per seed with the pointer-only bot, fresh storage each run (rank 0 =
the base boat, same as the daily isle). Usage: python3 balance.py touch|mouse seed1,seed2,... [tag]
seed 'daily' = click "Chart today's isle"; other seeds use __game.startVoyage(seed) (debug start, fresh profile)."""
import json, sys
from harness import Session, sync_playwright, OUT
from bot import sail

mode, seeds = sys.argv[1], sys.argv[2].split(",")
tag = sys.argv[3] if len(sys.argv) > 3 else "bal"
touch = mode == "touch"
import os
TS = float(os.environ.get("TS", "3"))  # game-time multiplier; the bot's reaction lag in game time grows with it
W, H = (390, 844) if touch else (1280, 720)
rows = []
with sync_playwright() as pw:
    for sd in seeds:
        s = Session(pw, W, H, mobile=touch); s.open(1200)
        if sd == "daily":
            s.click("#bDaily", touch=touch)
        else:
            s.pg.evaluate(f"window.__game.startVoyage({int(sd)})")
        s.pg.evaluate(f"window.__game.timeScale = {TS}")
        s.wait_game(0.5)
        info = sail(s, touch, shot=lambda n: s.shot(f"{tag}-{mode}-{sd}-{n}"))
        s.pg.wait_for_function("window.__game.state === 'over' || window.__game.state === 'adrift'", timeout=120000)
        s.pg.wait_for_function("window.__game.state === 'over'", timeout=120000) if s.info()["state"] == "over" else None
        s.pg.wait_for_timeout(2500)
        i = s.info(); r = i["result"] or {}
        s.shot(f"{tag}-{mode}-{sd}-end")
        row = dict(seed=sd, island=i["name"], state=i["state"], docked="docked_oil" in info, coastPct=r.get("coastPct"),
                   landPct=r.get("landPct"), wonders=r.get("wonders"), casks=i["casksGot"], total=r.get("total"),
                   game_s=round(i["t"] or 0, 1), errors=len(s.errors), **info)
        print(json.dumps(row), flush=True); rows.append(row)
        s.close()
(OUT / f"{tag}-{mode}.json").write_text(json.dumps(rows, indent=1))
