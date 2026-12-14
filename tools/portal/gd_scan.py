#!/usr/bin/env python3
"""Static scan of GameDistribution packages (GD Quality Guidelines: no outgoing links/redirects, no analytics, no other
ad SDKs, no contact details or website URLs, no data collection).

  python3 tools/portal/gd_scan.py dist/gd-<slug>.zip ...      (or package directories)   -> JSON report, exit 1 on problems

Every text file in the package (all of it: game code, _shared, vendor/three, LICENSE) is read, in its shipped form.
Rules
  URL      any http:// / https:// (also JSON-escaped http:\\/\\/) and any quoted protocol-relative "//host.tld" must be the
           GD SDK URL or one of the XML namespace identifiers (XML_NS: required verbatim by createElementNS and SVG data
           URIs, never requested; the Playwright network test proves nothing goes there)
  TOKEN    no website/contact/ad-SDK/analytics/social markers (TOKENS below), no <a href, no target=_blank, no window.open
  NETWORK  no sendBeacon / XMLHttpRequest / WebSocket / EventSource / RTCPeerConnection / importScripts anywhere;
           fetch( only inside vendor/three (three.js FileLoader/ImageBitmapLoader: same-origin, given relative URLs by
           the game) - the game's own code has no fetch at all
"""
import json, re, sys, zipfile
from pathlib import Path

GD_SDK_URL = "https://html5.api.gamedistribution.com/main.min.js"
XML_NS = ("http://www.w3.org/2000/svg", "http://www.w3.org/1999/xhtml", "http://www.w3.org/1999/xlink")
TEXT = {".html", ".js", ".css", ".json", ".svg", ".txt", ".md", ""}
URL_RE = re.compile(r"https?:(?:\\?/){2}[^\s'\"`<>)\\]*", re.I)
PROTO_REL_RE = re.compile(r"""(?<![:\w])(['"`(])//[\w-]+(?:\.[\w-]+)+""")
TOKENS = [r"pages\.dev", r"cozyplay-games", r"googlesyndication", r"adsbygoogle", r"crazygames", r"google-analytics",
          r"googletagmanager", r"\bgtag\(", r"\bga\(\s*['\"]", r"analytics", r"mailto:", r"@gmail", r"facebook", r"twitter",
          r"instagram", r"tiktok", r"discord", r"youtube", r"itch\.io", r"opengame", r"jsdelivr", r"unpkg", r"googleapis",
          r"<a\s[^>]*href", r"target=[\"']?_blank", r"window\.open\(", r"\bopen\(\s*['\"]http"]
# Web Share API calls are not URLs or network calls; in the games they sit behind `if (window.CZ_PORTAL) return` and
# share no URL in gd builds (share URLs are stripped to ''). Counted for the report; the Playwright tests hook
# navigator.share and assert it is never called.
INFO = [r"navigator\.share\(", r"canShare\("]
NET = [r"sendBeacon", r"XMLHttpRequest", r"\bWebSocket\b", r"\bEventSource\b", r"RTCPeerConnection", r"importScripts"]


def _files(src):
    p = Path(src)
    if p.is_dir():
        for f in sorted(p.rglob("*")):
            if f.is_file():
                yield f.relative_to(p).as_posix(), f.read_bytes()
    else:
        with zipfile.ZipFile(p) as z:
            for i in z.infolist():
                if not i.is_dir():
                    yield i.filename, z.read(i)


def scan(src):
    """-> (problems, info). problems: list of [file, rule, snippet]."""
    problems, info = [], {"files": 0, "text_files": 0, "gd_sdk_url": 0, "xml_ns": {}, "vendor_fetch": 0, "index_at_root": False}
    for name, data in _files(src):
        info["files"] += 1
        if name == "index.html":
            info["index_at_root"] = True
        if Path(name).suffix.lower() not in TEXT and Path(name).name != "LICENSE":
            continue
        try:
            s = data.decode("utf-8")
        except UnicodeDecodeError:
            continue
        info["text_files"] += 1
        vendor = name.startswith("vendor/")
        for m in URL_RE.finditer(s):
            u = m.group(0).replace("\\/", "/")
            if u == GD_SDK_URL and name == "index.html":
                info["gd_sdk_url"] += 1
            elif u in XML_NS:
                info["xml_ns"][u] = info["xml_ns"].get(u, 0) + 1
            else:
                problems.append([name, "URL", s[max(0, m.start() - 40):m.end() + 20]])
        for m in PROTO_REL_RE.finditer(s):
            problems.append([name, "URL(protocol-relative)", s[max(0, m.start() - 40):m.end() + 20]])
        for t in TOKENS:
            for m in re.finditer(t, s, re.I):
                problems.append([name, "TOKEN " + t, s[max(0, m.start() - 40):m.end() + 40]])
        for t in INFO:
            n = len(re.findall(t, s))
            if n:
                info.setdefault("share_api_refs", {})[name] = info.get("share_api_refs", {}).get(name, 0) + n
        for t in NET:
            for m in re.finditer(t, s):
                problems.append([name, "NETWORK " + t, s[max(0, m.start() - 40):m.end() + 40]])
        for m in re.finditer(r"\bfetch\s*\(", s):
            if vendor:
                info["vendor_fetch"] += 1
            else:
                problems.append([name, "NETWORK fetch( in game code", s[max(0, m.start() - 40):m.end() + 40]])
    if not info["index_at_root"]:
        problems.append(["-", "index.html is not at the package root", ""])
    if info["gd_sdk_url"] != 1:
        problems.append(["index.html", f"GD SDK URL must appear exactly once in index.html (found {info['gd_sdk_url']})", ""])
    return problems, info


def scan_dir(d):
    return scan(d)[0]


if __name__ == "__main__":
    rep, bad = {}, False
    for a in sys.argv[1:]:
        p, i = scan(a)
        rep[a] = {"ok": not p, "problems": p, **i}
        bad = bad or bool(p)
    print(json.dumps(rep, indent=1, ensure_ascii=False))
    sys.exit(1 if bad else 0)
