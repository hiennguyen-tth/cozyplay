#!/usr/bin/env python3
"""CozyPlay static site builder.

- src/games/<slug>/            -> public/play/<slug>/   (the game itself, iframed, noindex)
- src/games/<slug>/content.json -> public/<slug>/index.html (SEO landing page with the game embedded)
- src/games/_shared/            -> public/play/_shared/
- src/pages/<slug>.html          -> info pages (JSON header in an HTML comment, like our other sites)
- src/assets/*                   -> public/assets/
- src/static/*                   -> public/ (verification files etc.)
- functions/ stays at repo root (Cloudflare Pages Functions for /api/*)
- shipped game/site JS + CSS is minified with esbuild (tools/buildkit.py) after the v2 gate; src/ stays readable.
  Only the _shared modules the site's games import are published (cloudsave.js is not wired anywhere yet).
Run: python3 build.py            (python3 build.py --no-minify for a readable debug build)
"""
import datetime
import html
import json
import pathlib
import re
import shutil
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent / "tools"))
from buildkit import v2_gate, shared_closure, minify_tree  # noqa: E402

ROOT = pathlib.Path(__file__).parent
OUT = ROOT / "public"
GAMES_DIR = ROOT / "src" / "games"
CONFIG = json.loads((ROOT / "site.json").read_text(encoding="utf-8"))
BASE = CONFIG["base_url"].rstrip("/")
PUB = CONFIG["adsense_client"]
SITE = CONFIG["site_name"]
EMAIL = CONFIG["contact_email"]
TODAY = datetime.date.today().isoformat()
HEADER_RE = re.compile(r"^\s*<!--(\{.*?\})-->", re.S)
E = html.escape
SKIP = {"README.md", "content.json", "thumb-src.png", "preview.html", "preview.js", "PLAN.md"}
SKIP_SUFFIX = {".mjs", ".py", ".md"}

LOGO = ('<svg class="logo-mark" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">'
        '<stop offset="0" stop-color="#8b5cf6"/><stop offset=".5" stop-color="#ec4899"/><stop offset="1" stop-color="#fbbf24"/></linearGradient></defs>'
        '<rect x="2" y="2" width="28" height="28" rx="10" fill="url(#lg)"/>'
        '<path d="M11 21c0-3 2-5 5-5s5 2 5 5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>'
        '<circle cx="12.5" cy="12" r="1.8" fill="#fff"/><circle cx="19.5" cy="12" r="1.8" fill="#fff"/></svg>')


def load_games():
    games = []
    for slug in CONFIG["games"]:
        d = GAMES_DIR / slug
        cj = d / "content.json"
        if not (d / "index.html").exists() or not cj.exists():
            print(f"  ! skipping {slug} (not ready)")
            continue
        c = json.loads(cj.read_text(encoding="utf-8"))
        c["slug"] = slug
        c["thumb"] = (d / "thumb.webp").exists() and f"/play/{slug}/thumb.webp"
        games.append(c)
    return games


def load_pages():
    pages = []
    for f in sorted((ROOT / "src" / "pages").glob("*.html")):
        raw = f.read_text(encoding="utf-8")
        m = HEADER_RE.match(raw)
        meta = json.loads(m.group(1))
        meta["slug"] = f.stem
        meta["body"] = raw[m.end():].strip().replace("{{EMAIL}}", EMAIL).replace("{{SITE}}", SITE)
        pages.append(meta)
    return pages


def url_for(slug):
    return f"{BASE}/" if slug == "index" else f"{BASE}/{slug}/"


def card(g, big=False):
    accent = g.get("accent", "#8b5cf6")
    art = f'<img src="{g["thumb"]}" alt="" loading="lazy" width="480" height="300">' if g.get("thumb") else \
        f'<span class="card-art-t" aria-hidden="true">{E(g["name"])}</span>'
    return (f'<a class="gcard{" big" if big else ""}" href="/{g["slug"]}/" style="--a:{E(accent)}">'
            f'<span class="card-art">{art}<span class="shine" aria-hidden="true"></span>'
            f'<span class="play-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span></span>'
            f'<span class="card-b"><b>{E(g["name"])}</b><small>{E(g.get("tagline", ""))}</small>'
            f'<span class="chips"><span class="chip">{E(g.get("genre", "Casual"))}</span><span class="chip lb">🏆 Leaderboard</span></span></span></a>')


ADS_TAG = f'<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={PUB}" crossorigin="anonymous"></script>'


def head(title, desc, canonical, ld, robots="index,follow,max-image-preview:large", extra="", ads=True):
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{canonical}">
<meta name="google-adsense-account" content="{PUB}">
<meta name="robots" content="{robots}">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{canonical}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{SITE}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1b1433">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/site.css">
<script src="/assets/site.js" defer></script>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
{extra}
{ADS_TAG if ads else ""}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap bar">
  <a class="logo" href="/">{LOGO}<span>{SITE}</span></a>
  <nav class="nav" aria-label="Main"><a href="/#games">Games</a><a href="/#daily">Daily challenge</a><a href="/about/">About</a></nav>
</div></header>
<main id="main">
"""


def foot(games):
    links = "".join(f'<a href="/{g["slug"]}/">{E(g["name"])}</a>' for g in games)
    return f"""</main>
<footer class="foot"><div class="wrap">
  <div class="foot-g">
    <div><a class="logo" href="/">{LOGO}<span>{SITE}</span></a><p class="muted">{E(CONFIG["tagline"])}</p></div>
    <div><p class="fh">Games</p>{links}</div>
    <div><p class="fh">{SITE}</p><a href="/about/">About</a><a href="/contact/">Contact</a><a href="/privacy-policy/">Privacy Policy</a><a href="/terms/">Terms of Use</a></div>
  </div>
  <p class="muted small">© {TODAY[:4]} {SITE}. All games are free to play. Optional rewarded ads give in-game bonuses — you never have to watch one to keep playing.</p>
</div></footer>
<div class="bg-blobs" aria-hidden="true"><i></i><i></i><i></i></div>
</body>
</html>
"""


def home_html(games, pages):
    intro = next((p for p in pages if p["slug"] == "index"), None)
    ld = {"@context": "https://schema.org", "@type": "WebSite", "name": SITE, "url": BASE + "/", "description": CONFIG["tagline"]}
    feat = games[0] if games else None
    cards = "".join(card(g) for g in games)
    daily = "".join(f'<a class="dcard" href="/{g["slug"]}/#daily" style="--a:{E(g.get("accent", "#8b5cf6"))}"><b>{E(g["name"])}</b><small>Today\'s seeded challenge</small><span>Play →</span></a>' for g in games)
    hero_feat = card(feat, True) if feat else ""
    return head(f"{SITE} — Free Cozy 3D Games Online, No Download", intro["description"] if intro else CONFIG["tagline"], url_for("index"), ld) + f"""
<section class="hero"><div class="wrap hero-g">
  <div class="hero-t">
    <p class="kicker"><span class="dot"></span> New games · Global leaderboards · Daily challenges</p>
    <h1>Cozy <span class="grad">3D games</span> you can play right now</h1>
    <p class="lead">No downloads, no sign-up. Hide, hop, wash, build and run a cat café — then climb the worldwide leaderboard and beat today's daily challenge.</p>
    <div class="cta"><a class="btn" href="#games">Browse games</a><a class="btn ghost" href="#daily">Daily challenge</a></div>
    <p class="countdown" data-countdown>Next daily challenge in <b>--:--:--</b></p>
  </div>
  <div class="hero-card">{hero_feat}</div>
</div></section>
<div class="wrap content">
  <section id="games" class="sec reveal"><h2>All games</h2><div class="ggrid">{cards}</div></section>
  <section id="daily" class="sec reveal"><h2>🗓️ Daily challenges</h2><p class="muted">Every game has a daily seeded level — everyone in the world plays the same one today. Set a nickname and top the board before it resets at 00:00 UTC.</p><div class="dgrid">{daily}</div></section>
  {intro["body"] if intro else ""}
</div>
""" + foot(games)


def game_html(g, games):
    slug = g["slug"]
    ld = {"@context": "https://schema.org", "@type": "VideoGame", "name": g["name"], "url": url_for(slug),
          "description": g["description"], "genre": g.get("genre", "Casual"), "gamePlatform": "Web browser",
          "applicationCategory": "Game", "operatingSystem": "Any", "inLanguage": "en",
          "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
          "publisher": {"@type": "Organization", "name": SITE}}
    faq = g.get("faq", [])
    faq_ld = ""
    if faq:
        faq_ld = '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]}, ensure_ascii=False) + "</script>"
    steps = "".join(f"<li>{E(s)}</li>" for s in g.get("how_to_play", []))
    tips = "".join(f"<li>{E(s)}</li>" for s in g.get("tips", []))
    feats = "".join(f"<li>{E(s)}</li>" for s in g.get("features", []))
    about = "".join(f"<p>{E(p)}</p>" for p in re.split(r"\n\s*\n", g.get("about", "")) if p.strip())
    faqs = "".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in faq)
    others = "".join(card(o) for o in games if o["slug"] != slug)
    accent = g.get("accent", "#8b5cf6")
    poster = f'<img src="{g["thumb"]}" alt="" class="poster-img">' if g.get("thumb") else ""
    return head(g["title"], g["description"], url_for(slug), ld, extra=faq_ld) + f"""
<section class="ghero" style="--a:{E(accent)}"><div class="wrap">
  <nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span>{E(g["name"])}</nav>
  <h1>{E(g["name"])}</h1>
  <p class="lead">{E(g.get("tagline", ""))}</p>
  <div class="stage" id="stage" data-src="/play/{slug}/">
    {poster}
    <button class="playbtn" id="playbtn" type="button" aria-label="Play {E(g["name"])}"><span class="pb-ring"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg><b>Play now</b></button>
    <div class="stage-bar"><span class="chip">{E(g.get("genre", "Casual"))}</span><span class="chip">Free · No download</span><button class="fs" id="fs" type="button" aria-label="Fullscreen">⛶ Fullscreen</button></div>
  </div>
</div></section>
<div class="wrap content gcontent">
  <section class="sec reveal" id="daily"><h2>How to play</h2><ol class="steps">{steps}</ol></section>
  <section class="sec reveal two"><div><h2>Tips &amp; tricks</h2><ul class="ticks">{tips}</ul></div><div><h2>Features</h2><ul class="ticks">{feats}</ul></div></section>
  <section class="sec reveal"><h2>About {E(g["name"])}</h2>{about}</section>
  <section class="faq sec reveal"><h2>FAQ</h2>{faqs}</section>
  <section class="sec reveal"><h2>More games</h2><div class="ggrid">{others}</div></section>
</div>
""" + foot(games)


NO_AD_PAGES = {"404", "contact", "privacy-policy", "terms"}  # no publisher content worth ads; keeps AdSense "screens without content" policy


def page_html(p, games):
    ld = {"@context": "https://schema.org", "@type": "WebPage", "name": p["h1"], "url": url_for(p["slug"]), "description": p["description"]}
    robots = "noindex" if p.get("noindex") else "index,follow,max-image-preview:large"
    return head(p["title"], p["description"], url_for(p["slug"]), ld, robots, ads=p["slug"] not in NO_AD_PAGES) + f"""
<section class="ghero slim"><div class="wrap"><nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span>{E(p["h1"])}</nav><h1>{E(p["h1"])}</h1>{('<p class="lead">' + p["lead"] + '</p>') if p.get("lead") else ''}</div></section>
<div class="wrap content prose">{p["body"]}</div>
""" + foot(games)


def copy_game(slug):
    src, dst = GAMES_DIR / slug, OUT / "play" / slug
    for f in src.rglob("*"):
        if f.is_dir() or f.name in SKIP or f.suffix in SKIP_SUFFIX or "node_modules" in f.parts:
            continue
        t = dst / f.relative_to(src)
        t.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(f, t)
    # keep raw game pages out of search results (the landing page is the canonical one)
    idx = dst / "index.html"
    if idx.exists():
        h = idx.read_text(encoding="utf-8")
        if 'name="robots"' not in h:
            h = h.replace("<head>", f'<head>\n<meta name="robots" content="noindex,follow">\n<link rel="canonical" href="{url_for(slug)}">', 1)
            idx.write_text(h, encoding="utf-8")


def publish_code(games):
    """Website = v2 on: gate the game code, publish only the _shared modules the games import, then minify."""
    play = OUT / "play"
    for f in play.rglob("*"):
        if f.suffix in (".js", ".css", ".html"):
            s = f.read_text(encoding="utf-8")
            t = v2_gate(s, "website")
            if t != s:
                f.write_text(t, encoding="utf-8")
    shared = shared_closure([f.read_text(encoding="utf-8") for g in games for f in (play / g["slug"]).rglob("*.js")])
    assert "cloudsave.js" not in shared, "cloudsave.js is not wired into any game yet"
    (play / "_shared").mkdir(parents=True, exist_ok=True)
    for name in shared:
        shutil.copy2(GAMES_DIR / "_shared" / name, play / "_shared" / name)
    print("  _shared published:", ", ".join(shared))
    if "--no-minify" not in sys.argv:
        b, a = minify_tree(play)
        b2, a2 = minify_tree(OUT / "assets")
        print(f"  minified game JS+CSS {b:,} -> {a:,} bytes; site assets {b2:,} -> {a2:,} bytes")


def main():
    games = load_games()
    pages = load_pages()
    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(ROOT / "src" / "assets", OUT / "assets")
    static = ROOT / "src" / "static"
    if static.exists():
        shutil.copytree(static, OUT, dirs_exist_ok=True)
    for g in games:
        copy_game(g["slug"])
        t = OUT / g["slug"] / "index.html"
        t.parent.mkdir(parents=True, exist_ok=True)
        t.write_text(game_html(g, games), encoding="utf-8")
    (OUT / "index.html").write_text(home_html(games, pages), encoding="utf-8")
    for p in pages:
        if p["slug"] == "index":
            continue
        t = OUT / p["slug"] / "index.html"
        t.parent.mkdir(parents=True, exist_ok=True)
        t.write_text(page_html(p, games), encoding="utf-8")
    urls = [url_for("index")] + [url_for(g["slug"]) for g in games] + [url_for(p["slug"]) for p in pages if p["slug"] != "index" and not p.get("noindex")]
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    sm += "".join(f"  <url><loc>{u}</loc><lastmod>{TODAY}</lastmod></url>\n" for u in urls) + "</urlset>\n"
    (OUT / "sitemap.xml").write_text(sm, encoding="utf-8")
    (OUT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: {BASE}/sitemap.xml\n", encoding="utf-8")
    (OUT / "ads.txt").write_text(f"google.com, {PUB.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n", encoding="utf-8")
    (OUT / "404.html").write_text(page_html({"slug": "404", "title": f"Page not found — {SITE}", "description": "This page does not exist.",
                                             "h1": "Page not found", "lead": 'Head back to <a href="/">all games</a>.', "body": "", "noindex": True}, games), encoding="utf-8")
    publish_code(games)
    (OUT / "_headers").write_text("/play/*\n  Cache-Control: public, max-age=3600\n/assets/*\n  Cache-Control: public, max-age=86400\n/dist/*\n  Access-Control-Allow-Origin: *\n  Cache-Control: no-cache\n  X-Robots-Tag: noindex\n", encoding="utf-8")
    print(f"Built {len(games)} games, {len(pages)} pages -> {OUT}")


if __name__ == "__main__":
    main()
