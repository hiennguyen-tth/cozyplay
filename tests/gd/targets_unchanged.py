#!/usr/bin/env python3
"""Proof that adding the gd target changed nothing in the other builds.
Builds the website (build.py -> public/) and the crazygames, jam and itch portal packages twice: from a clean git
worktree of the accepted branch v2.1 and from the current tree, then compares every output file (SHA-256).
python3 tests/gd/targets_unchanged.py      -> dist/qc/gd/targets_unchanged.json, exit 1 on any difference"""
import hashlib, json, os, pathlib, shutil, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE = pathlib.Path("/tmp/cz-gd-v21-worktree")
TREES = ["public", "dist/crazygames", "dist/jam", "dist/itch"]


def run(cwd, *cmd):
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"{cmd} failed in {cwd}:\n{r.stdout[-2000:]}\n{r.stderr[-2000:]}")


def build(cwd):
    run(cwd, sys.executable, "build.py")
    run(cwd, sys.executable, "tools/portal/build_portal.py", "crazygames", "jam", "itch")
    out = {}
    for t in TREES:
        for f in sorted((cwd / t).rglob("*")):
            if f.is_file():
                out[str(f.relative_to(cwd))] = hashlib.sha256(f.read_bytes()).hexdigest()
    return out


if BASE.exists():
    subprocess.run(["git", "worktree", "remove", "--force", str(BASE)], cwd=ROOT)
    shutil.rmtree(BASE, ignore_errors=True)
run(ROOT, "git", "worktree", "add", "--detach", str(BASE), "v2.1")
try:
    os.symlink(ROOT / "node_modules", BASE / "node_modules")
    a = build(BASE)
    b = build(ROOT)
finally:
    subprocess.run(["git", "worktree", "remove", "--force", str(BASE)], cwd=ROOT)
# __pycache__/*.pyc under src/games/*/tests/ are untracked local files (gitignored), so a fresh worktree has none; build.py
# copies them into public/play/<slug>/tests/__pycache__/ when they exist (pre-existing website-build quirk, unrelated
# to gd). They are listed separately and not counted as differences.
PYC = lambda k: "/__pycache__/" in k  # noqa: E731
local_only = sorted(k for k in set(a) | set(b) if PYC(k))
a = {k: v for k, v in a.items() if not PYC(k)}
b = {k: v for k, v in b.items() if not PYC(k)}
diff = sorted(k for k in set(a) | set(b) if a.get(k) != b.get(k))
res = {"base": "v2.1 (git worktree)", "compared_files": len(set(a) | set(b)), "per_tree": {t: sum(k.startswith(t + "/") for k in b) for t in TREES},
       "different": diff, "excluded_untracked_pycache": local_only, "identical": not diff and len(a) == len(b)}
(ROOT / "dist" / "qc" / "gd").mkdir(parents=True, exist_ok=True)
(ROOT / "dist" / "qc" / "gd" / "targets_unchanged.json").write_text(json.dumps(res, indent=1))
print(json.dumps({k: v for k, v in res.items() if k != "different"} | {"different": diff[:20]}))
sys.exit(0 if res["identical"] else 1)
