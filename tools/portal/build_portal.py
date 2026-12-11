#!/usr/bin/env python3
"""Build self-contained portal packages of the CozyPlay games.

  python3 tools/portal/build_portal.py [target ...] [--games slug,slug]

Targets
  crazygames  CrazyGames SDK v3 ads/events, leaderboards via cozyplay-games.pages.dev
  jam         no ads at all, no external scripts (OpenGame jam). v2 code OFF (frozen entries)
  itch        like jam (ad-free, bundled legal page, no share link) but with v2 code ON. Opt-in target

Each package has index.html at its root, three.js vendored (only the files the game
uses), relative paths only. Output: dist/<target>/<slug>/ and dist/<target>-<slug>.zip

Only the _shared modules a game actually imports (transitively, after the v2 gate) are packaged, so
_shared/cloudsave.js (not wired into any game yet) ships nowhere.
crazygames and itch packages have their own JS/CSS minified with esbuild (vendor/three untouched);
jam packages are never minified (the frozen OpenGame entries must stay byte-identical). --no-minify skips it.
"""
import json, re, shutil, sys, zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from buildkit import IMPORT_RE, V2_OFF, v2_gate, shared_closure, minify_tree  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "src" / "games"
THREE = ROOT / "node_modules" / "three"
HERE = Path(__file__).resolve().parent
SITE = json.loads((ROOT / "site.json").read_text())
ORIGIN = SITE["base_url"].rstrip("/")
SKIP = {"README.md", "content.json", "thumb-src.png", "thumb.webp", "preview.html", "preview.js", "PLAN.md"}
SKIP_SUFFIX = {".mjs", ".py", ".md"}
SKIP_DIRS = {".git", "tests", "__pycache__"}  # a game's own git history / QA scripts never ship
# games built only for the jam target (not on the CozyPlay site / CrazyGames)
JAM_ONLY = ["hushlight"]
TEXT = {".html", ".js", ".css", ".json", ".svg"}
# a share-link literal: 'https://<origin>/slug/', 'https://<origin>/'+SLUG+'/' or `https://<origin>/${SLUG}/`
# (Privacy/Terms links and API bases are left alone)
SHARE_URL_RE = re.compile(r"""(['"`])""" + re.escape(ORIGIN) + r"""/(?!privacy-policy/|terms/|api)[\w${}-]*/?\1(?:\s*\+\s*SLUG\s*\+\s*(['"])/\2)?""")
JAM_SHARE = {"lanternfall": "https://opengame.io/g/tmchk58a3b", "postcard-planet": "https://opengame.io/g/is8zcksrqv"}
ALLOWED_ORIGIN_RE = re.compile(re.escape(ORIGIN) + r"""(?:/privacy-policy/|/terms/|/api['/]|['"];)""")
METRICS_STUB = ("// Portal build: usage metrics are disabled here (no network code). See docs/v2/SHARED_KIT.md.\n"
                "export const METRICS_ENABLED = false;\n"
                "export const EVENTS = {};\n"
                "export const returnBucket = () => null;\n"
                "export const blockedReason = () => 'portal-build';\n"
                "export function createMetrics() { return { blocked: 'portal-build', start: () => false, ev: () => false }; }\n")
# v2 gate (owner-approved v2 roadmap): see tools/buildkit.py. The OpenGame jam entries must stay frozen until the
# jam closes, so the `jam` target (V2_OFF) drops the v2 blocks and restores the original code; every other target
# (crazygames, itch) and the website keep v2.
# `itch` = the ad-free jam-style package WITH v2 (no OpenGame share link). Opt-in: not a default target.
JAMLIKE = {"jam", "itch"}
# owner decision "compact the code and accept the overage": minify shipped game JS/CSS, never for jam
MINIFY = {"crazygames", "itch"}
NO_MINIFY = "--no-minify" in sys.argv


def legal_html():
    """Privacy Policy + Terms bundled into jam packages (no ads, no external scripts)."""
    parts = []
    for anchor, name in (("privacy", "privacy-policy"), ("terms", "terms")):
        raw = (ROOT / "src" / "pages" / f"{name}.html").read_text(encoding="utf-8")
        m = re.match(r"^\s*<!--(\{.*?\})-->", raw, re.S)
        meta = json.loads(m.group(1))
        body = raw[m.end():].strip().replace("{{EMAIL}}", SITE["contact_email"]).replace("{{SITE}}", SITE["site_name"])
        body = body.replace('href="/contact/"', f'href="mailto:{SITE["contact_email"]}"')
        parts.append(f'<section id="{anchor}"><h1>{meta["h1"]}</h1><p><i>{meta.get("lead", "")}</i></p>{body}</section>')
    note = ("<p><b>This copy of the game shows no ads and has no payments.</b> Sections below about advertising "
            "and cookies apply only to the CozyPlay website, not to this game package.</p>")
    return ("<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">"
            f"<title>{SITE['site_name']} – Privacy &amp; Terms</title><style>body{{font:15px/1.6 system-ui,sans-serif;max-width:760px;margin:0 auto;padding:20px;color:#222}}"
            "h1{font-size:1.5em;margin-top:1.6em}h2{font-size:1.15em}</style></head><body>"
            + note + "".join(parts) + "</body></html>")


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
        if SKIP_DIRS.intersection(f.relative_to(gdir).parts) or f.name.startswith("."):
            continue
        if "landmarks" in f.parts and f.name.startswith("preview"):
            continue
        dest = out / f.relative_to(gdir)
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(f, dest)
    # shared modules live inside the package: only the ones the game imports (transitively), resolved on the
    # v2-gated code of this target, so the frozen jam entries get exactly ads.js + leaderboard.js as submitted and
    # unwired modules (cloudsave.js) ship nowhere.
    for f in out.rglob("*"):
        if f.suffix in TEXT:
            s = f.read_text(encoding="utf-8")
            g = v2_gate(s, target)
            if g != s:
                f.write_text(g, encoding="utf-8")
    shared = shared_closure([f.read_text(encoding="utf-8") for f in out.rglob("*.js")])
    assert "cloudsave.js" not in shared, (slug, "cloudsave.js is not wired into any game yet")
    if shared:
        sh = out / "_shared"
        sh.mkdir()
        for name in shared:
            if name == "ads.js":
                shutil.copy2(HERE / ("ads-crazygames.js" if target == "crazygames" else "ads-none.js"), sh / "ads.js")
            elif name == "leaderboard.js":
                lb = (SRC / "_shared" / "leaderboard.js").read_text(encoding="utf-8")
                lb, n = re.subn(r"const API = '/api';", f"const API = '{ORIGIN}/api';", lb)
                assert n == 1, "leaderboard API constant not found"
                (sh / "leaderboard.js").write_text(lb, encoding="utf-8")
            elif name == "metrics.js":
                # usage metrics never run in portal packages: a no-op stub with the same exports (no network code)
                (sh / name).write_text(METRICS_STUB, encoding="utf-8")
            else:
                shutil.copy2(SRC / "_shared" / name, sh / name)
    if target in JAMLIKE:
        (out / "legal.html").write_text(legal_html(), encoding="utf-8")

    addons = set()
    for f in out.rglob("*"):
        if f.suffix not in TEXT:
            continue
        s = f.read_text(encoding="utf-8")
        o = s
        s = v2_gate(s, target)
        if f.parent == out:
            s = s.replace("'../_shared/", "'./_shared/").replace('"../_shared/', '"./_shared/')
        elif f.parent.parent == out:
            s = s.replace("'../../_shared/", "'../_shared/")
        addons.update(re.findall(r"three/addons/([\w/.-]+\.js)", s))
        if f.name == "api.js" and slug == "postcard-planet":
            s = s.replace("const BASE = '/api/pp';", f"const ORIGIN = '{ORIGIN}';\nconst BASE = ORIGIN + '/api/pp';")
            s = s.replace("? u : null);", "? (u[0] === '/' ? ORIGIN + u : u) : null);", 1)
            assert "ORIGIN + u" in s
        # jam builds never show ads: label bonuses honestly. CrazyGames builds keep "Watch ad"
        # because the SDK may play a rewarded ad once the game reaches Full Launch.
        if target != "crazygames":
            s = s.replace("▶ Watch ad: ", "🎁 Bonus: ").replace("Watch ad: ", "Bonus: ")
        if f.name == "index.html" and f.parent == out:
            s = re.sub(r'"three":"[^"]+"', '"three":"./vendor/three/build/three.module.js"', s)
            s = re.sub(r'"three/addons/":"[^"]+"', '"three/addons/":"./vendor/three/examples/jsm/"', s)
            assert "./vendor/three/build/three.module.js" in s, slug
            extra = "<style>body{-webkit-user-select:none;-moz-user-select:none;-ms-user-select:none;user-select:none}</style>\n"
            if target in JAMLIKE and (target != "jam" or slug not in JAM_SHARE):
                extra = ("<script>window.CZ_PORTAL='jam';document.documentElement.classList.add('cz-portal')</script>\n"
                         "<style>.cz-portal [data-share],.cz-portal [data-ugc]{display:none!important}</style>\n" + extra)
            if target == "crazygames":
                # CZ_PORTAL flag: games skip off-site sharing and photo uploads; CSS hides those buttons
                # CZ_INIT: SDK init + loadingStart() run here, before the game's modules (three.js etc.) are fetched,
                # so loadingStart/loadingStop (sent by ads.js when the game calls Ads.init()) bracket the real load
                extra = ('<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>\n'
                         "<script>window.CZ_INIT=(function(){var S=window.CrazyGames&&window.CrazyGames.SDK;if(!S)return Promise.resolve(false);"
                         "return Promise.resolve().then(function(){return S.init()}).then(function(){try{S.game.loadingStart()}catch(e){}return true}).catch(function(){return false})})();</script>\n"
                         "<script>window.CZ_PORTAL='crazygames';document.documentElement.classList.add('cz-portal')</script>\n"
                         "<style>.cz-portal [data-share],.cz-portal [data-ugc]{display:none!important}</style>\n" + extra)
            s = s.replace('<script type="importmap">', extra + '<script type="importmap">', 1).replace("<script type=importmap>", extra + "<script type=importmap>", 1)
            assert extra in s, slug
        if target in JAMLIKE and f.suffix in {".js", ".html"}:
            # jam builds link to the bundled, ad-free legal page instead of the ad-supported website
            s = s.replace(f"{ORIGIN}/privacy-policy/", "legal.html#privacy").replace(f"{ORIGIN}/terms/", "legal.html#terms")
        if target == "crazygames" and f.suffix == ".js":
            # no off-site share URL may ship to CrazyGames (external links are not allowed)
            s = SHARE_URL_RE.sub("''", s)
        if target in JAMLIKE and f.suffix == ".js":
            # jam builds never point players at the ad-supported website: OpenGame entries share
            # their own OpenGame page; other jam builds (itch.io etc.) drop off-site sharing
            link = JAM_SHARE.get(slug) if target == "jam" else None
            s = SHARE_URL_RE.sub(f"'{link}'" if link else "''", s)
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
            if target in JAMLIKE:
                assert "googlesyndication" not in s and "crazygames-sdk" not in s, f
    assert not (out / "_shared" / "cloudsave.js").exists()
    if target in MINIFY and not NO_MINIFY:
        # after every string rewrite/assert above (they match source quoting); vendor/three is left as shipped
        b, a = minify_tree(out, skip_dirs=("vendor",))
        print(f"  minified {slug}: own JS+CSS {b:,} -> {a:,} bytes")
    z = ROOT / "dist" / f"{target}-{slug}.zip"
    with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for f in sorted(out.rglob("*")):
            if f.is_file():
                zf.write(f, f.relative_to(out).as_posix())
    size = sum(f.stat().st_size for f in out.rglob("*") if f.is_file())
    print(f"{target:11s} {slug:16s} {size/1024:7.0f} KB raw  {z.stat().st_size/1024:6.0f} KB zip  addons={len(addons)}")


def main():
    args = [a for a in sys.argv[1:] if a != "--no-minify"]
    games = SITE["games"]
    if "--games" in args:
        i = args.index("--games")
        games = args[i + 1].split(",")
        del args[i:i + 2]
    targets = args or ["crazygames", "jam"]
    explicit = "--games" in sys.argv
    for t in targets:
        for g in games + ([s for s in JAM_ONLY if s not in games] if t == "jam" and not explicit else []):
            if g in JAM_ONLY and t != "jam":
                print(f"skip {t} {g} (jam-only game)")
                continue
            build(t, g)


if __name__ == "__main__":
    main()
