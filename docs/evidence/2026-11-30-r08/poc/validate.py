#!/usr/bin/env python3
"""R8 PoC validation: XML standards + semantic invariants across 4 build variants.
Run from the PoC root after building dist-a/b/c/d snapshots."""
import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

NS = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9", "x": "http://www.w3.org/1999/xhtml"}
ATOM = "{http://www.w3.org/2005/Atom}"
RESULTS = []
ORIGIN = "https://poc.example.com"
LEGAL_HREFLANG = {"en", "ja", "zh-Hans", "fr", "x-default"}

def check(name, ok, detail=""):
    RESULTS.append({"check": name, "ok": bool(ok), "detail": detail})

def parse_xml(path):
    return ET.parse(path)

def wellformed_all(root, label):
    bad = []
    for p in sorted(Path(root).rglob("*.xml")):
        try:
            ET.parse(p)
        except Exception as e:
            bad.append(f"{p}: {e}")
    check(f"{label}: all XML well-formed", not bad, "; ".join(bad) or f"{len(list(Path(root).rglob('*.xml')))} files parsed")

def sitemap_urls(root):
    out = {}
    for f in sorted(Path(root).glob("sitemap*.xml")):
        if f.name.endswith("-index.xml"):
            continue
        t = parse_xml(f)
        for u in t.getroot().findall("sm:url", NS):
            loc = u.find("sm:loc", NS).text
            alts = [(a.get("hreflang"), a.get("href")) for a in u.findall("x:link", NS)]
            lm = u.find("sm:lastmod", NS)
            out[loc] = {"alts": alts, "lastmod": lm.text if lm is not None else None, "file": f.name}
    return out

def url_to_dist(url, root, url_base="/"):
    """Map absolute URL to the dist file that must exist for it.
    Astro's `base` is URL-level: /blog/ URLs still map to dist-root files."""
    if not url.startswith(ORIGIN):
        return None
    path = url[len(ORIGIN):] or "/"
    if url_base != "/" and (path == url_base.rstrip("/") or path.startswith(url_base.rstrip("/") + "/")):
        path = path[len(url_base.rstrip("/")):] or "/"
    if path.endswith("/"):
        path += "index.html"
    return Path(root) / path.lstrip("/")

def check_link_existence(urls, root, label, url_base="/"):
    missing = []
    for loc in urls:
        f = url_to_dist(loc, root, url_base)
        if f is None or not f.exists():
            missing.append(loc)
    check(f"{label}: every sitemap URL exists as built HTML", not missing, f"missing: {missing}" if missing else f"{len(urls)} URLs verified")

def main():
    roots = {"A_native_i18n": "dist-a", "B_serialize_links": "dist-b", "C_base_blog": "dist-c", "D_per_locale": "dist-d"}

    for label, root in roots.items():
        wellformed_all(root, label)
        urls = sitemap_urls(root)
        check_link_existence(urls.keys(), root, label, "/blog/" if label == "C_base_blog" else "/")

        # No feed/robots/sitemap endpoints ever listed
        leaked = [u for u in urls if re.search(r"(rss\.xml|atom\.xml|robots\.txt|sitemap)", u)]
        check(f"{label}: sitemap contains no endpoints (rss/atom/robots/sitemap)", not leaked, str(leaked) or "endpoints excluded")

        # No draft/noindex pages
        ineligible = [u for u in urls if "draft-demo" in u or "noindex-demo" in u]
        check(f"{label}: draft + noindex excluded from sitemap", not ineligible, str(ineligible) or "excluded")

        # hreflang legality + closure + reciprocity
        bad_lang = [(loc, h) for loc, d in urls.items() for h, _ in d["alts"] if h not in LEGAL_HREFLANG]
        check(f"{label}: hreflang values legal (ISO 639-1 [+15924/3166] or x-default)", not bad_lang, str(bad_lang) or "all legal")
        dangling = [(loc, href) for loc, d in urls.items() for _, href in d["alts"] if href not in urls]
        check(f"{label}: no dangling alternate hrefs (closure over sitemap URL set)", not dangling, str(dangling) or "closed")
        nonrecip = []
        for loc, d in urls.items():
            for h, href in d["alts"]:
                if h == "x-default" or href == loc:
                    continue
                back = {hh for hh, _ in urls.get(href, {}).get("alts", [])}
                # back page must list loc's URL among its alternates (or be self-consistent)
                back_alt_urls = {ah for _, ah in urls.get(href, {}).get("alts", [])}
                if loc not in back_alt_urls and loc != href:
                    nonrecip.append((loc, h, href))
        check(f"{label}: reciprocal hreflang (each alternate links back)", not nonrecip, str(nonrecip[:3]) or "reciprocal")

        # lastmod format (W3C datetime) when present
        bad_lm = [(loc, d["lastmod"]) for loc, d in urls.items() if d["lastmod"] and not re.match(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$", d["lastmod"])]
        check(f"{label}: lastmod is valid W3C datetime", not bad_lm, str(bad_lm) or "valid")

        # priority/changefreq must not exist (Google ignores them; we omit)
        x = " ".join(p.read_text() for p in Path(root).glob("sitemap*.xml"))
        check(f"{label}: no priority/changefreq emitted", "<priority>" not in x and "<changefreq>" not in x)

    # ---- Variant-specific ----
    ua = sitemap_urls("dist-a")
    hello = ua.get(f"{ORIGIN}/hello-world/", {})
    check("A: hello-world cluster alternates exactly en+ja+zh-Hans", sorted(h for h, _ in hello["alts"]) == ["en", "ja", "zh-Hans"], str(hello["alts"]))
    check("A: native mode emits no x-default", not any("x-default" in [h for h, _ in d["alts"]] for d in ua.values()))
    check("A: en-only-post has NO alternates (no phantom)", not ua[f"{ORIGIN}/en-only-post/"]["alts"])
    check("A: ja-solo-post has NO alternates (no phantom)", not ua[f"{ORIGIN}/ja/ja-solo-post/"]["alts"])
    check("A: no lastmod in native mode (site-wide only option unused)", not any(d["lastmod"] for d in ua.values()))

    ub = sitemap_urls("dist-b")
    check("B: hello-world lastmod = 2026-06-15T01:30:00.000Z (frontmatter updated)", ub[f"{ORIGIN}/hello-world/"]["lastmod"] == "2026-06-15T01:30:00.000Z", ub[f"{ORIGIN}/hello-world/"]["lastmod"])
    check("B: en-only-post lastmod = published", ub[f"{ORIGIN}/en-only-post/"]["lastmod"] == "2026-04-10T12:00:00.000Z")
    b_alts = sorted(ub[f"{ORIGIN}/hello-world/"]["alts"])
    check("B: serialize links exact cluster + x-default->en", b_alts == [("en", f"{ORIGIN}/hello-world/"), ("ja", f"{ORIGIN}/ja/hello-world/"), ("x-default", f"{ORIGIN}/hello-world/"), ("zh-Hans", f"{ORIGIN}/zh-cn/hello-world/")], str(b_alts))
    check("B: ja-solo-post self-link only", ub[f"{ORIGIN}/ja/ja-solo-post/"]["alts"] == [("ja", f"{ORIGIN}/ja/ja-solo-post/")])

    uc = sitemap_urls("dist-c")
    check("C: all sitemap URLs under /blog/", all(u.startswith(f"{ORIGIN}/blog/") for u in uc))
    robots = Path("dist-c/robots.txt").read_text()
    check("C: robots Sitemap line includes base path", "Sitemap: https://poc.example.com/blog/sitemap-index.xml" in robots, robots)
    rss_c = Path("dist-c/rss.xml").read_text()
    check("C: RSS item links carry base path", f"{ORIGIN}/blog/hello-world/" in rss_c)
    html_c = Path("dist-c/hello-world/index.html").read_text()
    check("C: HTML canonical carries base path", f'<link rel="canonical" href="{ORIGIN}/blog/hello-world/">' in html_c)
    check("C: HTML feed discovery carries base path", f'href="{ORIGIN}/blog/rss.xml"' in html_c)

    ud = sitemap_urls("dist-d")
    en_urls = {u for u in ud if ud[u]["file"] == "sitemap-en-0.xml"}
    ja_urls = {u for u in ud if ud[u]["file"] == "sitemap-ja-0.xml"}
    check("D: en sitemap isolated (no prefixed URLs)", not any(u.startswith(f"{ORIGIN}/ja") or u.startswith(f"{ORIGIN}/zh") or u.startswith(f"{ORIGIN}/fr") for u in en_urls))
    check("D: ja sitemap isolated", all(u.startswith(f"{ORIGIN}/ja/") or u == f"{ORIGIN}/ja/" for u in ja_urls))
    idx = parse_xml("dist-d/sitemap-en-index.xml")
    child = idx.getroot().find("sm:sitemap/sm:loc", NS)
    check("D: per-locale index lists its own child sitemap", child is not None and child.text == f"{ORIGIN}/sitemap-en-0.xml")
    robots_d = Path("dist-d/robots.txt").read_text()
    check("D: robots lists all four per-locale indexes", robots_d.count("Sitemap:") == 4)

    # ---- Feed semantics (variant A representative) ----
    for loc, prefix in [("en", ""), ("ja", "ja/"), ("zh-cn", "zh-cn/"), ("fr", "fr/")]:
        rf = Path(f"dist-a/{prefix}rss.xml")
        rt = parse_xml(rf).getroot()
        check(f"A/rss[{loc}]: root is rss 2.0", rt.tag == "rss" and rt.get("version") == "2.0")
        lang = rt.find("channel/language")
        expect = {"en": "en", "ja": "ja", "zh-cn": "zh-Hans", "fr": "fr"}[loc]
        check(f"A/rss[{loc}]: <language> = {expect}", lang is not None and lang.text == expect, lang.text if lang is not None else "missing")
        items = rt.findall("channel/item")
        if loc == "fr":
            check("A/rss[fr]: empty feed has zero items", len(items) == 0)
            check("A/rss[fr]: empty feed well-formed with channel metadata", rt.find("channel/title") is not None)
        else:
            n_expect = {"en": 4, "ja": 2, "zh-cn": 1}[loc]  # encrypted included & masked
            check(f"A/rss[{loc}]: item count = {n_expect}", len(items) == n_expect, f"{len(items)}")
        for it in items:
            guid = it.find("guid")
            link = it.find("link")
            check(f"A/rss[{loc}]: guid isPermaLink=true and equals link", guid is not None and guid.get("isPermaLink") == "true" and guid.text == link.text)
        raw = rf.read_text()
        check(f"A/rss[{loc}]: no lastBuildDate emitted (absence documented)", "<lastBuildDate>" not in raw)
        check(f"A/rss[{loc}]: no CDATA in content:encoded (entity-escaped text)", "<![CDATA[" not in raw)

    rss_a = Path("dist-a/rss.xml").read_text()
    check("A/rss: XML special chars escaped in title/description/content", "&amp; &lt;Tags&gt;" not in rss_a and "A &amp; B &lt;Tags&gt;" in rss_a)
    check("A/rss: CJK + emoji survive as UTF-8", "中文" in rss_a and "🎉" in rss_a)
    check("A/rss: encrypted masked, plaintext body absent", "SECRET-PLAINTEXT" not in rss_a and "🔒" in rss_a)
    check("A/rss: draft + noindex absent", "Draft Demo" not in rss_a and "Noindex Demo" not in rss_a)

    for loc, prefix, xlang in [("en", "", "en"), ("ja", "ja/", "ja"), ("zh-cn", "zh-cn/", "zh-Hans"), ("fr", "fr/", "fr")]:
        af = Path(f"dist-a/{prefix}atom.xml")
        root = parse_xml(af).getroot()
        check(f"A/atom[{loc}]: xml:lang={xlang}", root.get(f"{{http://www.w3.org/XML/1998/namespace}}lang") == xlang, root.get(f"{{http://www.w3.org/XML/1998/namespace}}lang"))
        feed_id = root.find(f"{ATOM}id").text
        self_href = None
        for l in root.findall(f"{ATOM}link"):
            if l.get("rel") == "self":
                self_href = l.get("href")
        expect_self = f"{ORIGIN}/{prefix}atom.xml"
        check(f"A/atom[{loc}]: feed id = self = {expect_self}", feed_id == expect_self and self_href == expect_self, f"id={feed_id} self={self_href}")
        upd = root.find(f"{ATOM}updated").text
        ok_rfc = re.match(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$", upd)
        check(f"A/atom[{loc}]: RFC3339 updated ({upd})", bool(ok_rfc))
        if loc == "fr":
            check("A/atom[fr]: empty feed updated = deterministic epoch", upd == "1970-01-01T00:00:00.000Z", upd)
        else:
            for e in root.findall(f"{ATOM}entry"):
                eid = e.find(f"{ATOM}id").text
                elink = [l.get("href") for l in e.findall(f"{ATOM}link") if l.get("rel") == "alternate"][0]
                check(f"A/atom[{loc}]: entry id == alternate link (stable GUID)", eid == elink)

    # ---- HTML semantics (variant A) ----
    html_files = {str(p): p.read_text() for p in Path("dist-a").rglob("index.html")}
    hw = html_files["dist-a/hello-world/index.html"]
    check("A/html: canonical absolute self", f'<link rel="canonical" href="{ORIGIN}/hello-world/">' in hw)
    for h, href in [("en", f"{ORIGIN}/hello-world/"), ("ja", f"{ORIGIN}/ja/hello-world/"), ("zh-Hans", f"{ORIGIN}/zh-cn/hello-world/"), ("x-default", f"{ORIGIN}/hello-world/")]:
        check(f"A/html: head hreflang {h} -> {href}", f'hreflang="{h}" href="{href}"' in hw)
    check("A/html: html lang=en", '<html lang="en"' in hw)
    ja_page = html_files["dist-a/ja/hello-world/index.html"]
    check("A/html[ja]: html lang=ja", '<html lang="ja"' in ja_page)
    zh_page = html_files["dist-a/zh-cn/hello-world/index.html"]
    check("A/html[zh]: html lang=zh-Hans (script form)", '<html lang="zh-Hans"' in zh_page)
    solo = html_files["dist-a/ja/ja-solo-post/index.html"]
    check("A/html[ja-solo]: NO hreflang cluster beyond self (reciprocal-only policy)", 'hreflang="en"' not in solo and 'hreflang="zh' not in solo)

    # HTML hreflang reciprocity: for every page, every alternate href must list this page back
    def parse_links(html):
        return re.findall(r'<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"', html)
    nonrecip = []
    def path_to_url(p):
        rel = p.removeprefix("dist-a/").removesuffix("index.html")
        return f"{ORIGIN}/{rel}"
    for path, html in html_files.items():
        url = path_to_url(path)
        for h, href in parse_links(html):
            if h == "x-default":
                continue
            other_path = href.removeprefix(ORIGIN + "/")
            if not other_path.endswith("/"):
                other_path += "/"
            other_html = html_files.get(("dist-a/" + other_path + "index.html").replace("//", "/"))
            if other_html is None:
                nonrecip.append((path, h, href, "target HTML missing"))
            elif url not in [u for _, u in parse_links(other_html)]:
                nonrecip.append((path, h, href, "no return link"))
    check("A/html: full head-level hreflang reciprocity", not nonrecip, str(nonrecip[:4]) or "all reciprocal")

    # JSON-LD matches visible content
    m = re.search(r'<script type="application/ld\+json">(.*?)</script>', hw, re.S)
    ld = json.loads(m.group(1))
    h1 = re.search(r"<h1>(.*?)</h1>", hw).group(1)
    check("A/html: JSON-LD parses; headline matches visible h1; inLanguage matches html lang", ld["@type"] == "BlogPosting" and ld["headline"] == h1 and ld["inLanguage"] == "en", f"headline={ld['headline']} h1={h1}")
    check("A/html: JSON-LD dateModified = updated frontmatter", ld["dateModified"] == "2026-06-15T01:30:00.000Z", ld["dateModified"])

    # Feed discovery present on all post/home pages
    missing_disc = [p for p, h in html_files.items() if 'type="application/rss+xml"' not in h or 'type="application/atom+xml"' not in h]
    check("A/html: RSS+Atom autodiscovery on every page", not missing_disc, str(missing_disc[:3]) or "present")

    # og:locale present
    check("A/html: og:locale emitted", 'property="og:locale" content="en"' in hw and 'property="og:locale" content="ja"' in html_files["dist-a/ja/hello-world/index.html"])

    # robots discovery (variant A)
    check("A/robots: single sitemap-index line", Path("dist-a/robots.txt").read_text().count("Sitemap:") == 1)

    # Summary
    fails = [r for r in RESULTS if not r["ok"]]
    print(json.dumps({"total": len(RESULTS), "passed": len(RESULTS) - len(fails), "failed": len(fails)}, indent=1))
    for r in fails:
        print("FAIL:", r["check"], "->", r["detail"])
    Path("validation-results.json").write_text(json.dumps(RESULTS, indent=1, ensure_ascii=False))
    sys.exit(1 if fails else 0)

main()
