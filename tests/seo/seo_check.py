#!/usr/bin/env python3
"""Static SEO check of a built site (no network).
  python3 seo_check.py <built-dir> <base-url> [--skip-prefix play/,dist/ ...]
For every indexable HTML page listed in sitemap.xml (and every page found on disk that is not noindex):
  - exactly one <title> (<= 60 chars), meta description (50..155 chars; CJK pages >= 20), exactly one <h1>
  - canonical == the page's own URL and listed in sitemap.xml; sitemap has <lastmod> (YYYY-MM-DD) per URL
  - og:title/og:description/og:image + twitter:card; og:image points at a file that exists in the build
  - every JSON-LD block parses; no aggregateRating/review anywhere (we have no real ratings)
  - hreflang alternates (if any) point at pages that exist and are reciprocal
  - every <img> has an alt attribute; titles are unique across pages
  - robots.txt names the sitemap
Exit 1 on any failure."""
import html, json, pathlib, re, sys
from urllib.parse import urlparse

root, base = pathlib.Path(sys.argv[1]), sys.argv[2].rstrip("/")
skip = tuple(x for a in sys.argv[3:] if not a.startswith("--") for x in a.split(","))
fails, pages = [], {}


def path_of(url):
    p = urlparse(url).path
    return root / (p.lstrip("/") + "index.html" if p.endswith("/") else p.lstrip("/"))


sm = (root / "sitemap.xml").read_text(encoding="utf-8")
locs = re.findall(r"<url><loc>([^<]+)</loc>(?:<lastmod>(\d{4}-\d{2}-\d{2})</lastmod>)?", re.sub(r"\s*\n\s*", "", sm))
for loc, lm in locs:
    if not lm:
        fails.append(f"sitemap: no lastmod for {loc}")
    if not path_of(loc).exists():
        fails.append(f"sitemap: {loc} has no file")
robots = (root / "robots.txt").read_text(encoding="utf-8")
if f"Sitemap: {base}/sitemap.xml" not in robots:
    fails.append("robots.txt does not name the sitemap")
sitemap_urls = {l for l, _ in locs}
titles = {}
for f in sorted(root.rglob("*.html")):
    rel = str(f.relative_to(root))
    if rel.startswith(skip) or rel.startswith("google") and "<html" not in f.read_text(errors="ignore")[:200]:
        continue
    s = f.read_text(encoding="utf-8")
    head = s.split("</head>", 1)[0]
    if re.search(r'<meta name="robots" content="[^"]*noindex', head) or rel == "404.html":
        continue
    url = base + "/" + (rel[:-len("index.html")] if rel.endswith("index.html") else rel)
    g = lambda p: [html.unescape(x) for x in re.findall(p, head, re.S)]
    t, d = g(r"<title>(.*?)</title>"), g(r'<meta name="description" content="([^"]*)"')
    cjk = bool(re.search(r"[\u3400-\u9fff]", "".join(t)))
    def bad(m): fails.append(f"{rel}: {m}")
    if len(t) != 1: bad(f"{len(t)} <title>")
    elif len(t[0]) > 60: bad(f"title {len(t[0])} chars: {t[0]}")
    else: titles.setdefault(t[0], []).append(rel)
    if len(d) != 1: bad(f"{len(d)} meta descriptions")
    elif len(d[0]) > 155 or len(d[0]) < (20 if cjk else 50): bad(f"description {len(d[0])} chars")
    h1 = len(re.findall(r"<h1\b", s))
    if h1 != 1: bad(f"{h1} <h1>")
    c = g(r'<link rel="canonical" href="([^"]*)"')
    if c != [url]: bad(f"canonical {c} != {url}")
    if url not in sitemap_urls: bad("not in sitemap.xml")
    for prop in ("og:title", "og:description", "og:image"):
        if not g(rf'property="{prop}" content="([^"]*)"'): bad(f"no {prop}")
    if 'name="twitter:card"' not in head: bad("no twitter:card")
    for img in g(r'property="og:image" content="([^"]*)"'):
        if img.startswith(base) and not path_of(img).exists(): bad(f"og:image missing file {img}")
    for b in re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S):
        try:
            json.loads(b)
        except Exception as e:
            bad(f"JSON-LD does not parse: {e}")
    if re.search(r"aggregateRating|\"review\"", s): bad("aggregateRating/review markup")
    for lang, href in re.findall(r'<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"', head):
        tp = path_of(href)
        if not tp.exists(): bad(f"hreflang {lang} -> missing {href}")
        elif url not in tp.read_text(encoding="utf-8").split("</head>")[0]: bad(f"hreflang {lang} -> {href} not reciprocal")
    for img in re.findall(r"<img\b[^>]*>", s):
        if " alt=" not in img: bad(f"img without alt: {img[:80]}")
    pages[rel] = url
for t, rs in titles.items():
    if len(rs) > 1: fails.append(f"duplicate title '{t}' on {rs}")
print(json.dumps({"pages_checked": len(pages), "sitemap_urls": len(sitemap_urls), "failures": fails}, ensure_ascii=False, indent=1))
sys.exit(1 if fails else 0)
