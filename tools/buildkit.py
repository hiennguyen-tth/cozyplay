"""Build helpers shared by build.py (website) and tools/portal/build_portal.py (portal packages).

- v2_gate(text, target)        apply the /*<v2>*/ ... /*</v2>*/ and /*<jam>...</jam>*/ build flag (see build_portal.py)
- shared_closure(files)        the _shared/*.js modules a game really imports (transitively), from the game's own JS
- minify_tree(dir, skip)       minify shipped .js/.css in place with esbuild (node_modules/.bin/esbuild)

Sources in src/ are never touched: everything here works on build output only.
"""
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SHARED = ROOT / "src" / "games" / "_shared"
ESBUILD = ROOT / "node_modules" / ".bin" / "esbuild"

# ---- v2 gate --------------------------------------------------------------------------------------------------
# The OpenGame jam entries must stay frozen, so v2 code is wrapped in markers in the game sources:
#   JS/CSS:  /*<v2>*/ new code /*</v2>*/        and   /*<jam>original code</jam>*/
#   HTML:    <!--<v2>--> new markup <!--</v2>-->  and   <!--<jam>original markup</jam>-->
# Targets in V2_OFF drop the v2 blocks and restore the original code; every other target keeps v2.
V2_OFF = {"jam"}
V2_RE = (re.compile(r"/\*<v2>\*/.*?/\*</v2>\*/", re.S), re.compile(r"<!--<v2>-->.*?<!--</v2>-->", re.S))
V2_MARK_RE = re.compile(r"/\*</?v2>\*/|<!--</?v2>-->")
JAMBLK_RE = (re.compile(r"/\*<jam>(.*?)</jam>\*/", re.S), re.compile(r"<!--<jam>(.*?)</jam>-->", re.S))


def v2_gate(s, target):
    """Apply the v2 build flag to one text file (see V2_OFF). Must run BEFORE minification."""
    if "<v2>" not in s and "<jam>" not in s:
        return s
    if target in V2_OFF:
        for r in V2_RE:
            s = r.sub("", s)
        for r in JAMBLK_RE:
            s = r.sub(lambda m: m.group(1), s)
    else:
        for r in JAMBLK_RE:
            s = r.sub("", s)
        s = V2_MARK_RE.sub("", s)
    assert "<v2>" not in s and "</v2>" not in s and "<jam>" not in s and "</jam>" not in s, "unbalanced v2 markers"
    return s


# ---- shared-module closure ------------------------------------------------------------------------------------
IMPORT_RE = re.compile(r"""(?:from\s*|import\s*\(\s*|import\s+)['"]([^'"]+)['"]""")
# whole-line // comments and block comments that start a line (docs like "//   import { X } from '../_shared/x.js'")
_LINE_COMMENT = re.compile(r"^\s*//.*$", re.M)
_BLOCK_COMMENT = re.compile(r"^\s*/\*.*?\*/", re.S | re.M)


def code_imports(s):
    """Import specifiers of a JS module, ignoring imports that only appear in comments."""
    s = _BLOCK_COMMENT.sub("", _LINE_COMMENT.sub("", s))
    return IMPORT_RE.findall(s)


def shared_closure(texts, read_shared=None):
    """texts: JS sources of one game (already v2-gated for the target). Returns the sorted set of _shared file names
    the game imports, directly or through other _shared modules."""
    read_shared = read_shared or (lambda n: (SHARED / n).read_text(encoding="utf-8"))
    todo = [spec.rsplit("/", 1)[1] for t in texts for spec in code_imports(t) if "_shared/" in spec]
    seen = set()
    while todo:
        n = todo.pop()
        if n in seen:
            continue
        seen.add(n)
        for spec in code_imports(read_shared(n)):
            if spec.startswith("./") and "/" not in spec[2:]:
                todo.append(spec[2:])
            elif "_shared/" in spec:
                todo.append(spec.rsplit("/", 1)[1])
    return sorted(seen)


# ---- minification ---------------------------------------------------------------------------------------------
_MODULE_RE = re.compile(r"^\s*(?:import\s*[\w{*'\"]|export\b)", re.M)


def _esbuild(src, loader, esm):
    args = [str(ESBUILD), f"--loader={loader}", "--minify", "--charset=utf8", "--legal-comments=none", "--log-level=error"]
    if esm:
        # ES modules: top-level names are module-scoped, so they may be renamed; exports keep their names
        args.append("--format=esm")
    r = subprocess.run(args, input=src.encode("utf-8"), capture_output=True, check=False)
    if r.returncode:
        raise RuntimeError(r.stderr.decode("utf-8", "replace"))
    return r.stdout.decode("utf-8")


def minify_text(s, suffix):
    if suffix == ".css":
        return _esbuild(s, "css", False)
    # classic scripts (no import/export) keep their top-level names (they may be globals)
    return _esbuild(s, "js", bool(_MODULE_RE.search(s)))


def minify_tree(root, skip_dirs=("vendor",)):
    """Minify every .js/.css under root in place (except skip_dirs). Returns (bytes_before, bytes_after)."""
    root = Path(root)
    before = after = 0
    if not ESBUILD.exists():
        # e.g. a CI image without `npm install`: ship readable code rather than failing the deploy
        print(f"  WARNING: {ESBUILD} not found - skipping minification (run `npm install` to enable it)")
        return 0, 0
    for f in sorted(root.rglob("*")):
        if f.suffix not in (".js", ".css") or not f.is_file() or set(skip_dirs).intersection(f.relative_to(root).parts):
            continue
        s = f.read_text(encoding="utf-8")
        assert "<v2>" not in s and "<jam>" not in s, f"v2 markers must be gated before minifying: {f}"
        m = minify_text(s, f.suffix)
        before += len(s.encode("utf-8"))
        if len(m.encode("utf-8")) < len(s.encode("utf-8")):
            f.write_text(m, encoding="utf-8")
        after += f.stat().st_size
    return before, after
