#!/usr/bin/env python3
"""Build self-contained portal packages of the CozyPlay games.

  python3 tools/portal/build_portal.py [target ...] [--games slug,slug]

Targets
  crazygames  CrazyGames SDK v3 ads/events, leaderboards via cozyplay-games.pages.dev
  jam         no ads at all, no external scripts (OpenGame jam, itch.io)

Each package has index.html at its root, three.js vendored (only the files the game
uses), relative paths only. Output: dist/<target>/<slug>/ and dist/<target>-<slug>.zip
"""
import json, re, shutil, sys, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "src" / "games"
THREE = ROOT / "node_modules" / "three"
HERE = Path(__file__).resolve().parent
SITE = json.loads((ROOT / "site.json").read_text())
ORIGIN = SITE["base_url"].rstrip("/")
SKIP = {"README.md", "content.json", "thumb-src.png", "thumb.webp", "preview.html", "preview.js", "PLAN.md"}
SKIP_SUFFIX = {".mjs", ".py", ".md"}
TEXT = {".html", ".js", ".css", ".json", ".svg"}
# a share-link literal: 'https://<origin>/slug/', 'https://<origin>/'+SLUG+'/' or `https://<origin>/${SLUG}/`
# (Privacy/Terms links and API bases are left alone)
SHARE_URL_RE = re.compile(r"""(['"`])""" + re.escape(ORIGIN) + r"""/(?!privacy-policy/|terms/|api)[\w${}-]*/?\1(?:\s*\+\s*SLUG\s*\+\s*(['"])/\2)?""")
ALLOWED_ORIGIN_RE = re.compile(re.escape(ORIGIN) + r"""(?:/privacy-policy/|/terms/|/api['/]|['"];)""")
IMPORT_RE = re.compile(r"""(?:from\s*|import\s*\(\s*|import\s+)['"]([^'"]+)['"]""")


def addon_closure(names):
    """Resolve three/addons files plus their relative imports."""
    todo, seen = list(names), set()
    while todo:
        rel = todo.pop()
        if rel in seen:
            continue
        seen.add(rel)
        f = THREE / "examples" / "jsm" / rel
        for spec in IMPORT_RE.findall(f.read_text(encoding="utf-8")):
            if spec.startswith("."):
                todo.append(str((Path(rel).parent / spec).as_posix()).replace("/./", "/"))
                todo[-1] = str(Path(todo[-1]).as_posix())
                # normalise "a/../b"
                parts = []
                for p in todo[-1].split("/"):
                    if p == "..":
                        parts.pop()
                    elif p and p != ".":
                        parts.append(p)
                todo[-1] = "/".join(parts)
            elif spec.startswith("three/addons/"):
                todo.append(spec[len("three/addons/"):])
    return sorted(seen)


def build(target, slug):
    out = ROOT / "dist" / target / slug
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    gdir = SRC / slug
    for f in gdir.rglob("*"):
        if f.is_dir() or f.name in SKIP or f.suffix in SKIP_SUFFIX:
            continue
        if "landmarks" in f.parts and f.name.startswith("preview"):
            continue
        dest = out / f.relative_to(gdir)
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(f, dest)
    # shared modules live inside the package
    sh = out / "_shared"
    sh.mkdir()
    shutil.copy2(HERE / ("ads-crazygames.js" if target == "crazygames" else "ads-none.js"), sh / "ads.js")
    lb = (SRC / "_shared" / "leaderboard.js").read_text(encoding="utf-8")
    lb, n = re.subn(r"const API = '/api';", f"const API = '{ORIGIN}/api';", lb)
    assert n == 1, "leaderboard API constant not found"
    (sh / "leaderboard.js").write_text(lb, encoding="utf-8")

    addons = set()
    for f in out.rglob("*"):
        if f.suffix not in TEXT:
            continue
        s = f.read_text(encoding="utf-8")
        o = s
        if f.parent == out:
            s = s.replace("'../_shared/", "'./_shared/").replace('"../_shared/', '"./_shared/')
        elif f.parent.parent == out:
            s = s.replace("'../../_shared/", "'../_shared/")
        addons.update(re.findall(r"three/addons/([\w/.-]+\.js)", s))
        if f.name == "api.js" and slug == "postcard-planet":
            s = s.replace("const BASE = '/api/pp';", f"const ORIGIN = '{ORIGIN}';\nconst BASE = ORIGIN + '/api/pp';")
            s = s.replace("? u : null);", "? (u[0] === '/' ? ORIGIN + u : u) : null);", 1)
            assert "ORIGIN + u" in s
        # no ads in jam builds nor in CrazyGames Basic Launch: label bonuses honestly
        s = s.replace("▶ Watch ad: ", "🎁 Bonus: ").replace("Watch ad: ", "Bonus: ")
        if f.name == "index.html" and f.parent == out:
            s = re.sub(r'"three":"[^"]+"', '"three":"./vendor/three/build/three.module.js"', s)
            s = re.sub(r'"three/addons/":"[^"]+"', '"three/addons/":"./vendor/three/examples/jsm/"', s)
            assert "./vendor/three/build/three.module.js" in s, slug
            extra = "<style>body{-webkit-user-select:none;-moz-user-select:none;-ms-user-select:none;user-select:none}</style>\n"
            if target == "crazygames":
                # CZ_PORTAL flag: games skip off-site sharing and photo uploads; CSS hides those buttons
                extra = ('<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>\n'
                         "<script>window.CZ_PORTAL='crazygames';document.documentElement.classList.add('cz-portal')</script>\n"
                         "<style>.cz-portal [data-share],.cz-portal [data-ugc]{display:none!important}</style>\n" + extra)
            s = s.replace('<script type="importmap">', extra + '<script type="importmap">', 1).replace("<script type=importmap>", extra + "<script type=importmap>", 1)
            assert extra in s, slug
        if target == "crazygames" and f.suffix == ".js":
            # no off-site share URL may ship to CrazyGames (external links are not allowed)
            s = SHARE_URL_RE.sub("''", s)
        if s != o:
            f.write_text(s, encoding="utf-8")
    # vendor three.js
    vb = out / "vendor" / "three" / "build"
    vb.mkdir(parents=True)
    for n in ("three.module.js", "three.core.js"):
        shutil.copy2(THREE / "build" / n, vb / n)
    for rel in addon_closure(addons):
        d = out / "vendor" / "three" / "examples" / "jsm" / rel
        d.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(THREE / "examples" / "jsm" / rel, d)
    shutil.copy2(THREE / "LICENSE", out / "vendor" / "three" / "LICENSE")
    # no absolute local paths may remain
    for f in out.rglob("*"):
        if f.suffix in {".html", ".js"} and "vendor" not in f.parts:
            s = f.read_text(encoding="utf-8")
            bad = re.findall(r"""(?:src|href)=["']/(?!/)[^"']*|fetch\(['"]/[^'"]*""", s)
            assert not bad, (f, bad)
            if target == "crazygames":
                left = [m.group(0) for m in re.finditer(re.escape(ORIGIN) + r".{0,14}", s) if not ALLOWED_ORIGIN_RE.match(s, m.start())]
                assert not left, (f, left)
            if target == "jam":
                assert "googlesyndication" not in s and "crazygames-sdk" not in s, f
    z = ROOT / "dist" / f"{target}-{slug}.zip"
    with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for f in sorted(out.rglob("*")):
            if f.is_file():
                zf.write(f, f.relative_to(out).as_posix())
    size = sum(f.stat().st_size for f in out.rglob("*") if f.is_file())
    print(f"{target:11s} {slug:16s} {size/1024:7.0f} KB raw  {z.stat().st_size/1024:6.0f} KB zip  addons={len(addons)}")


def main():
    args = sys.argv[1:]
    games = SITE["games"]
    if "--games" in args:
        i = args.index("--games")
        games = args[i + 1].split(",")
        del args[i:i + 2]
    targets = args or ["crazygames", "jam"]
    for t in targets:
        for g in games:
            build(t, g)


if __name__ == "__main__":
    main()
