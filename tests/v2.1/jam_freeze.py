#!/usr/bin/env python3
"""Jam freeze proof: build the jam packages of the two OpenGame entries from the current source and compare every file
(SHA-256 of the uncompressed bytes, file list) with the frozen zips in src/static/dist. Exit 1 on any difference."""
import hashlib, json, pathlib, subprocess, sys, zipfile
ROOT = pathlib.Path(__file__).resolve().parents[2]
out = {"cmd": "python3 tools/portal/build_portal.py jam --games lanternfall,postcard-planet"}
r = subprocess.run([sys.executable, "tools/portal/build_portal.py", "jam", "--games", "lanternfall,postcard-planet"], cwd=ROOT, capture_output=True, text=True)
out["build_exit"] = r.returncode
ok = r.returncode == 0
for g in ("lanternfall", "postcard-planet"):
    a, b = zipfile.ZipFile(ROOT / "dist" / f"jam-{g}.zip"), zipfile.ZipFile(ROOT / "src" / "static" / "dist" / f"jam-{g}.zip")
    ha = {i.filename: hashlib.sha256(a.read(i)).hexdigest() for i in a.infolist() if not i.is_dir()}
    hb = {i.filename: hashlib.sha256(b.read(i)).hexdigest() for i in b.infolist() if not i.is_dir()}
    diff = sorted(k for k in set(ha) | set(hb) if ha.get(k) != hb.get(k))
    frozen_zip_sha = hashlib.sha256((ROOT / "src" / "static" / "dist" / f"jam-{g}.zip").read_bytes()).hexdigest()
    out[g] = {"files_built": len(ha), "files_frozen": len(hb), "identical": not diff, "diff": diff, "frozen_zip_sha256": frozen_zip_sha}
    ok = ok and not diff
st = subprocess.run(["git", "status", "--porcelain", "src/static/dist"], cwd=ROOT, capture_output=True, text=True).stdout
out["frozen_zips_unchanged_in_git"] = st.strip() == ""
ok = ok and out["frozen_zips_unchanged_in_git"]
out["ok"] = ok
(ROOT / "dist" / "qc" / "v2.1" / "jam").mkdir(parents=True, exist_ok=True)
(ROOT / "dist" / "qc" / "v2.1" / "jam" / "jam_freeze.json").write_text(json.dumps(out, indent=1))
print(json.dumps(out, indent=1))
sys.exit(0 if ok else 1)
