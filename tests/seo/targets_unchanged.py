#!/usr/bin/env python3
"""Proof that the SEO change touched only the website pages/metadata layer.
Builds the website (build.py -> public/) and ALL portal packages (crazygames, jam, itch, gd, playgama) twice: from a
clean git worktree of the base commit and from the current tree, then compares every output file (SHA-256) and every
file inside every portal zip.
  strict (must be identical): every portal tree + zip, and the website's game code public/play/**, public/assets/**,
                              public/dist/** (frozen jam zips etc.), public/promo/**, ads.txt, robots.txt, _headers
  expected to change:         the website HTML pages + sitemap.xml (metadata), plus new public/og/*.jpg share images
                              and the new IndexNow key file public/<32 hex>.txt
python3 tests/seo/targets_unchanged.py [base]  -> dist/qc/seo/targets_unchanged.json, exit 1 on any strict difference"""
import hashlib, json, os, pathlib, re, shutil, subprocess, sys, zipfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE_REV = sys.argv[1] if len(sys.argv) > 1 else "d7569ac"
BASE = pathlib.Path("/tmp/cz-seo-base-worktree")
PORTALS = ["crazygames", "jam", "itch", "gd", "playgama"]


def run(cwd, *cmd):
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"{cmd} failed in {cwd}:\n{r.stdout[-2000:]}\n{r.stderr[-2000:]}")


def build(cwd):
    shutil.rmtree(cwd / "dist", ignore_errors=True) if cwd != ROOT else None
    run(cwd, sys.executable, "build.py")
    run(cwd, sys.executable, "tools/portal/build_portal.py", *PORTALS)
    out = {}
    for t in ["public"] + [f"dist/{p}" for p in PORTALS]:
        for f in sorted((cwd / t).rglob("*")):
            if f.is_file() and "__pycache__" not in f.parts:
                out[str(f.relative_to(cwd))] = hashlib.sha256(f.read_bytes()).hexdigest()
    zips = {}
    for t in PORTALS:
        for z in sorted((cwd / "dist").glob(f"{t}-*.zip")):
            with zipfile.ZipFile(z) as zf:
                for i in zf.infolist():
                    if not i.is_dir():
                        zips[f"{z.name}:{i.filename}"] = hashlib.sha256(zf.read(i)).hexdigest()
    return out, zips


if BASE.exists():
    subprocess.run(["git", "worktree", "remove", "--force", str(BASE)], cwd=ROOT)
    shutil.rmtree(BASE, ignore_errors=True)
run(ROOT, "git", "worktree", "add", "--detach", str(BASE), BASE_REV)
try:
    os.symlink(ROOT / "node_modules", BASE / "node_modules")
    a, za = build(BASE)
    b, zb = build(ROOT)
finally:
    subprocess.run(["git", "worktree", "remove", "--force", str(BASE)], cwd=ROOT)
diff = sorted(k for k in set(a) | set(b) if a.get(k) != b.get(k))
zdiff = sorted(k for k in set(za) | set(zb) if za.get(k) != zb.get(k))


def expected(k):
    if not k.startswith("public/"):
        return False
    rel = k[len("public/"):]
    if (rel.startswith("og/") or re.fullmatch(r"[0-9a-f]{32}\.txt", rel)) and k not in a:
        return True  # new share images / IndexNow key file
    return rel == "sitemap.xml" or (rel.endswith(".html") and not rel.startswith(("play/", "assets/", "dist/", "promo/", "pp-admin/")))


strict = [k for k in diff if not expected(k)]
res = {"base": f"{BASE_REV} (git worktree)", "compared_files": len(set(a) | set(b)),
       "per_tree": {t: sum(k.startswith(t + "/") for k in b) for t in ["public"] + [f"dist/{p}" for p in PORTALS]},
       "compared_zip_entries": len(set(za) | set(zb)), "zips": sorted({k.split(":")[0] for k in zb}),
       "portal_and_game_code_identical": not strict and not zdiff,
       "unexpected_differences": strict, "different_zip_entries": zdiff,
       "expected_website_metadata_changes": [k for k in diff if expected(k)]}
(ROOT / "dist" / "qc" / "seo").mkdir(parents=True, exist_ok=True)
(ROOT / "dist" / "qc" / "seo" / "targets_unchanged.json").write_text(json.dumps(res, indent=1))
print(json.dumps(res, indent=1))
sys.exit(0 if res["portal_and_game_code_identical"] else 1)
