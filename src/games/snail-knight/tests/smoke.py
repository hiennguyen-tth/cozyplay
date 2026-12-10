import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from harness import Session, sync_playwright
out = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/qa/sk/smoke")
with sync_playwright() as pw:
    s = Session(pw)
    s.open(5000)
    s.shot(out / "title.png")
    print(s.info())
    s.click("#bRide"); s.pg.wait_for_timeout(2500)
    s.shot(out / "ride.png")
    print(s.info())
    print("ERRORS", s.errors)
    s.close()
