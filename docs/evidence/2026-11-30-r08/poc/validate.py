#!/usr/bin/env python3
"""R8 closeout validation: full publication-surface invariants across ALL five
build variants (A native-i18n, B serialize-links, C base-path, D per-locale,
E rename), per-locale feeds, HTML semantics, sensitive-value scans, artifact
existence. Checks tagged class="measured" (VERIFIED_RUNTIME); probe checks
tagged "measured_native_behavior" document library behavior, not contract."""
import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ORIGIN = "https://poc.example.com"
NS = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9", "x": "http://www.w3.org/1999/xhtml"}
ATOM = "{http://www.w3.org/2005/Atom}"
CE = "{http://purl.org/rss/1.0/modules/content/}encoded"
LEGAL_HREFLANG = {"en", "ja", "zh-Hans", "fr", "x-default"}
SECRET = "SECRET-PLAINTEXT-BODY-MUST-NOT-LEAK"
ENC_DESC = "MUST-NOT-APPEAR-IN-FEEDS"
RESULTS = []

LOCALE_FEED = {"en": "", "ja": "ja/", "zh-cn": "zh-cn/", "fr": "fr/"}
RSS_LANG = {"en": "en", "ja": "ja", "zh-cn": "zh-Hans", "fr": "fr"}
FEEDABLE = {"en": 5, "ja": 4, "zh-cn": 1, "fr": 0}


def check(name, ok, detail="", cls="measured"):
    RESULTS.append({"check": name, "ok": bool(ok), "detail": str(detail)[:400], "class": cls})


def parse(root, rel):
    return ET.parse(Path(root) / rel)


def sitemap_urls(root):
    out = {}
    for f in sorted(Path(root).glob("sitemap*.xml")):
        if f.name.endswith("-index.xml"):
            continue
        for u in parse(root, f.name).getroot().findall("sm:url", NS):
            loc = u.find("sm:loc", NS).text
            rec = out.setdefault(loc, {"alts": [], "lastmods": set(), "files": []})
            rec["files"].append(f.name)
            rec["alts"] += [(a.get("hreflang"), a.get("href")) for a in u.findall("x:link", NS)]
            lm = u.find("sm:lastmod", NS)
            if lm is not None:
                rec["lastmods"].add(lm.text)
    return out


def url_to_dist(url, root, base="/"):
    if not url.startswith(ORIGIN):
        return None
    path = url[len(ORIGIN):] or "/"
    if base != "/" and (path == base.rstrip("/") or path.startswith(base.rstrip("/") + "/")):
        path = path[len(base.rstrip("/")):] or "/"
    return Path(root) / (path.lstrip("/") + ("index.html" if path.endswith("/") else ""))


def validate_variant(label, root, base="/"):
    # 1. well-formedness of every XML artifact
    xmls = list(Path(root).rglob("*.xml"))
    bad = []
    for p in xmls:
        try:
            ET.parse(p)
        except Exception as e:
            bad.append(f"{p}:{e}")
    check(f"{label}: all {len(xmls)} XML artifacts well-formed", not bad, "; ".join(bad[:2]))

    # 2. sensitive-value scan across EVERY file
    hits_secret, hits_encdesc, hits_draft = [], [], []
    for p in Path(root).rglob("*"):
        if not p.is_file() or ".prerender" in str(p):
            continue
        try:
            t = p.read_text(encoding="utf-8", errors="replace")
        except Exception:
            continue
        if SECRET in t:
            hits_secret.append(str(p))
        if ENC_DESC in t:
            hits_encdesc.append(str(p))
        if "Draft body." in t:
            hits_draft.append(str(p))
    check(f"{label}: encrypted plaintext body absent from ALL artifacts", not hits_secret, hits_secret[:3])
    check(f"{label}: encrypted description absent from ALL artifacts", not hits_encdesc, hits_encdesc[:3])
    check(f"{label}: draft body absent from ALL artifacts", not hits_draft, hits_draft[:3])
    check(f"{label}: no draft page built", not any("draft-demo" in str(p) for p in Path(root).rglob("index.html")))

    # 3. sitemap invariants
    urls = sitemap_urls(root)
    dup = [u for u, d in urls.items() if len(d["files"]) != len(set(d["files"]))]
    check(f"{label}: no duplicate URLs across sitemap files", not dup, dup[:3])
    ineligible = [u for u in urls if any(s in u for s in ("draft-demo", "noindex-demo", "encrypted-demo"))]
    check(f"{label}: draft+noindex+encrypted excluded from sitemap", not ineligible, ineligible[:3])
    endpoints = [u for u in urls if re.search(r"(rss\.xml|atom\.xml|robots\.txt|sitemap|probe)", u)]
    check(f"{label}: no endpoints in sitemap", not endpoints, endpoints[:3])
    nonabs = [u for u in urls if not u.startswith(f"{ORIGIN}{base.rstrip('/')}")]
    check(f"{label}: sitemap URLs absolute and base-aware", not nonabs, nonabs[:3])
    missing = [u for u in urls if not (url_to_dist(u, root, base) and url_to_dist(u, root, base).exists())]
    check(f"{label}: every sitemap URL exists as built HTML", not missing, missing[:3])
    bad_lang = [(u, h) for u, d in urls.items() for h, _ in d["alts"] if h not in LEGAL_HREFLANG]
    check(f"{label}: hreflang values legal", not bad_lang, bad_lang[:3])
    bad_lm = [(u, lm) for u, d in urls.items() for lm in d["lastmods"] if not re.match(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$", lm or "")]
    check(f"{label}: lastmod W3C datetime format", not bad_lm, bad_lm[:2])
    xs = " ".join(p.read_text() for p in Path(root).glob("sitemap*.xml"))
    check(f"{label}: no priority/changefreq", "<priority>" not in xs and "<changefreq>" not in xs)
    dang = [(u, h) for u, d in urls.items() for _, h in d["alts"] if h not in urls]
    check(f"{label}: alternate closure (targets in sitemap)", not dang, dang[:3])
    nonrec = []
    for u, d in urls.items():
        for h, href in d["alts"]:
            if h == "x-default" or href == u:
                continue
            back = {ah for _, ah in urls.get(href, {}).get("alts", [])}
            if u not in back:
                nonrec.append((u, h, href))
    check(f"{label}: sitemap hreflang reciprocity", not nonrec, nonrec[:3])
    noself = [u for u, d in urls.items() if d["alts"] and u not in {h for _, h in d["alts"]}]
    check(f"{label}: self-reference in every alternates cluster", not noself, noself[:3])

    # 4. feeds per locale
    for loc, prefix in LOCALE_FEED.items():
        rf, af = Path(root) / f"{prefix}rss.xml", Path(root) / f"{prefix}atom.xml"
        if not rf.exists() or not af.exists():
            check(f"{label}/feeds[{loc}]: both feed artifacts exist", False, "missing files")
            continue
        rt = parse(root, f"{prefix}rss.xml").getroot()
        ch = rt.find("channel")
        items = ch.findall("item")
        lang = ch.find("language")
        check(f"{label}/rss[{loc}]: <language>={RSS_LANG[loc]}", lang is not None and lang.text == RSS_LANG[loc], lang.text if lang is not None else None)
        check(f"{label}/rss[{loc}]: item count={FEEDABLE[loc]}", len(items) == FEEDABLE[loc], len(items))
        raw = rf.read_text()
        check(f"{label}/rss[{loc}]: no lastBuildDate (contract default)", "<lastBuildDate>" not in raw)
        check(f"{label}/rss[{loc}]: no CDATA passthrough (entity-escaped content)", "<![CDATA[" not in raw)
        rel_links = [it.findtext("link") for it in items if (it.findtext("link") or "").startswith("/")]
        check(f"{label}/rss[{loc}]: item links absolute (contract form)", not rel_links, rel_links[:2])
        for it in items:
            g = it.find("guid")
            check(f"{label}/rss[{loc}]: guid isPermaLink=link", g is not None and g.get("isPermaLink") == "true" and g.text == it.findtext("link"))
            pd = it.find("pubDate")
            check(f"{label}/rss[{loc}]: pubDate RFC822", pd is not None and bool(re.match(r"^\w{3}, \d{2} \w{3} \d{4} \d{2}:\d{2}:\d{2} GMT$", pd.text or "")), pd.text if pd is not None else None)
            body = (it.findtext(CE) or "") + (it.findtext("description") or "")
            check(f"{label}/rss[{loc}]: no relative resource refs in content", not re.search(r'(href|src)="/(?!/)', body), body[:80])
        enc = [it for it in items if "password-protected" in (it.findtext(CE) or "")]
        check(f"{label}/rss[{loc}]: encrypted listed once with masked content", len(enc) == (1 if loc == "en" else 0), len(enc))
        for it in enc:
            check(f"{label}/rss[{loc}]: encrypted description emptied", (it.findtext("description") or "") in ("", None))
        check(f"{label}/rss[{loc}]: noindex/draft absent from feed", not any(("Noindex Demo" in (it.findtext("title") or "")) or ("Draft Demo" in (it.findtext("title") or "")) for it in items))
        at = parse(root, f"{prefix}atom.xml").getroot()
        xml_lang = at.get("{http://www.w3.org/XML/1998/namespace}lang")
        check(f"{label}/atom[{loc}]: xml:lang={RSS_LANG[loc]}", xml_lang == RSS_LANG[loc], xml_lang)
        feed_id = at.find(f"{ATOM}id").text
        self_h = [l.get("href") for l in at.findall(f"{ATOM}link") if l.get("rel") == "self"][0]
        expect_feed = f"{ORIGIN}{base.rstrip('/')}/{prefix}atom.xml"
        check(f"{label}/atom[{loc}]: feed id=self={expect_feed}", feed_id == self_h == expect_feed, f"id={feed_id}")
        upd = at.find(f"{ATOM}updated").text
        check(f"{label}/atom[{loc}]: updated RFC3339", bool(re.match(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$", upd)), upd)
        if FEEDABLE[loc] == 0:
            check(f"{label}/atom[{loc}]: empty feed deterministic epoch updated", upd == "1970-01-01T00:00:00.000Z", upd)
        else:
            check(f"{label}/atom[{loc}]: non-empty updated ≠ epoch", upd != "1970-01-01T00:00:00.000Z", upd)
        for e in at.findall(f"{ATOM}entry"):
            eid, elink = e.find(f"{ATOM}id").text, e.find(f"{ATOM}link").get("href")
            check(f"{label}/atom[{loc}]: entry id=link (permalink GUID)", eid == elink, eid)
            pub, up = e.find(f"{ATOM}published").text, e.find(f"{ATOM}updated").text
            check(f"{label}/atom[{loc}]: entry dates RFC3339", bool(re.match(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$", pub)) and bool(re.match(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$", up)), f"{pub} {up}")

    # 5. probe: measured native relative-link passthrough
    probe = Path(root) / "probe-rss.xml"
    if probe.exists():
        pt = ET.parse(probe).getroot()
        plink = pt.find("channel/item/link").text
        check(f"{label}/probe: native @astrojs/rss relative-link form", True,
              ("RELATIVE:" + plink) if plink.startswith("/") else ("ABSOLUTE:" + plink),
              cls="measured_native_behavior")

    # 6. HTML head semantics
    html_files = {str(p): p.read_text() for p in Path(root).rglob("index.html") if ".prerender" not in str(p)}

    def path_to_url(p):
        rel = p.removeprefix(f"{root}/").removesuffix("index.html")
        return f"{ORIGIN}{base.rstrip('/')}/{rel}"

    nonrec2, badcanonical, badog, missingrobots = [], [], [], []
    for p, html in html_files.items():
        url = path_to_url(p)
        m = re.search(r'<link rel="canonical" href="([^"]+)"', html)
        if not m or m.group(1) != url:
            badcanonical.append((p, m.group(1) if m else None, url))
        for h, href in re.findall(r'<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"', html):
            if h == "x-default":
                continue
            orel = href.removeprefix(ORIGIN + base.rstrip("/")).removeprefix("/")
            if not orel.endswith("/"):
                orel += "/"
            key = (f"{root}/{orel}index.html").replace("//", "/")
            other = html_files.get(key)
            back = [u for _, u in re.findall(r'<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"', other)] if other else []
            if url not in back:
                nonrec2.append((p, h, href, "no return"))
        mo = re.search(r'<meta property="og:locale" content="([^"]+)"', html)
        if not mo or "_" not in mo.group(1):
            badog.append((p, mo.group(1) if mo else None))
        if "noindex-demo" in url and 'content="noindex"' not in html:
            missingrobots.append(p)
        if "encrypted-demo" in url and 'content="noindex, noarchive"' not in html:
            missingrobots.append(p)
    check(f"{label}: canonical absolute self on every page", not badcanonical, badcanonical[:2])
    check(f"{label}: HTML hreflang reciprocity complete", not nonrec2, nonrec2[:3])
    check(f"{label}: og:locale underscore-territory form", not badog, badog[:2])
    check(f"{label}: protected pages built with robots meta", not missingrobots and Path(root, "noindex-demo/index.html").exists() and Path(root, "encrypted-demo/index.html").exists(), missingrobots[:2])

    # JSON-LD safety: block must parse exactly once; an unescaped </script>
    # would terminate it early and break json.loads (proof by construction).
    esc_path = Path(root) / "escaping-test/index.html"
    if esc_path.exists():
        esc = esc_path.read_text()
        ld_blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', esc, re.S)
        data = None
        if len(ld_blocks) == 1:
            try:
                data = json.loads(ld_blocks[0])
            except json.JSONDecodeError:
                pass
        check(f"{label}: JSON-LD single parseable block (no early </script> break)", data is not None, f"blocks={len(ld_blocks)}")
        if data is not None:
            check(f"{label}: JSON-LD headline round-trips injected </script> title", "<script>alert(1)</script>" in data.get("headline", ""), str(data.get("headline"))[:70])
            check(f"{label}: JSON-LD serialization has no raw < or &", "<" not in ld_blocks[0] and "&" not in ld_blocks[0])
    for prot in ("encrypted-demo", "noindex-demo"):
        pp = Path(root) / prot / "index.html"
        if pp.exists():
            check(f"{label}: {prot} page emits NO JSON-LD", "application/ld+json" not in pp.read_text())
    encp = Path(root) / "encrypted-demo/index.html"
    if encp.exists():
        check(f"{label}: encrypted page body masked", SECRET not in encp.read_text() and "password-protected" in encp.read_text())
    return urls, html_files


def main():
    roots = {
        "A_native_i18n": ("dist-a", "/"),
        "B_serialize_links": ("dist-b", "/"),
        "C_base_blog": ("dist-c", "/blog/"),
        "D_per_locale": ("dist-d", "/"),
        "E_rename": ("dist-e", "/"),
    }
    collected = {}
    for label, (root, base) in roots.items():
        if not Path(root).exists():
            check(f"{label}: dist snapshot exists", False, root)
            continue
        urls, html = validate_variant(label, root, base)
        collected[label] = (urls, html)

    # variant-specific semantics
    if "A_native_i18n" in collected:
        ua = collected["A_native_i18n"][0]
        clash = ua.get(f"{ORIGIN}/clash/", {"alts": []})
        clustered = {h for h, _ in clash["alts"]}
        check("A/native-i18n: path-shape WRONGLY clusters same-slug non-translations (k-clash-en/ja)",
              {"en", "ja"} <= clustered, sorted(clustered), cls="measured_native_behavior")
        ren = ua.get(f"{ORIGIN}/legacy-en-slug/", {"alts": []})
        check("A/native-i18n: path-shape MISSES different-slug real translations (k-renamed)",
              {h for h, _ in ren["alts"]} == set(), sorted({h for h, _ in ren["alts"]}), cls="measured_native_behavior")
        check("A/native-i18n: no x-default capability", not any(h == "x-default" for d in ua.values() for h, _ in d["alts"]))
        check("A/native-i18n: no per-page lastmod", not any(d["lastmods"] for d in ua.values()))

    for lab in ("B_serialize_links", "C_base_blog", "E_rename"):
        if lab in collected:
            ub = collected[lab][0]
            b = "/blog" if lab == "C_base_blog" else ""
            ren = lab == "E_rename"
            en_ren = f"{ORIGIN}/renamed-en-slug/" if ren else f"{ORIGIN}/legacy-en-slug/"
            ja_ren = f"{ORIGIN}/ja/renamed-ja-slug/"
            table = {
                f"{ORIGIN}/hello-world/": {"en": f"{ORIGIN}/hello-world/", "ja": f"{ORIGIN}/ja/hello-world/", "zh-Hans": f"{ORIGIN}/zh-cn/hello-world/", "x-default": f"{ORIGIN}/hello-world/"},
                en_ren: {"en": en_ren, "ja": ja_ren, "x-default": en_ren},
                ja_ren: {"en": en_ren, "ja": ja_ren, "x-default": en_ren},
                f"{ORIGIN}/clash/": {"en": f"{ORIGIN}/clash/"},
                f"{ORIGIN}/ja/clash/": {"ja": f"{ORIGIN}/ja/clash/"},
                f"{ORIGIN}/ja/ja-solo-post/": {"ja": f"{ORIGIN}/ja/ja-solo-post/"},
            }
            for path, expected in table.items():
                url = path.replace(ORIGIN, ORIGIN + b)
                got = {h: href for h, href in ub.get(url, {"alts": []})["alts"]}
                check(f"{lab}: translationKey cluster exact for {path}",
                      got == {k: v.replace(ORIGIN, ORIGIN + b) for k, v in expected.items()}, str(got)[:200])
            lm = ub.get(f"{ORIGIN}{b}/hello-world/", {"lastmods": set()})["lastmods"]
            check(f"{lab}: per-page lastmod from content dates", lm == {"2026-06-15T01:30:00.000Z"}, lm)

    if "D_per_locale" in collected:
        ud = collected["D_per_locale"][0]
        enf = {u for u, d in ud.items() if "sitemap-en-0" in d["files"]}
        jaf = {u for u, d in ud.items() if "sitemap-ja-0" in d["files"]}
        check("D/per-locale: en file has no prefixed URLs",
              not any(u.startswith(f"{ORIGIN}/ja") or u.startswith(f"{ORIGIN}/zh") or u.startswith(f"{ORIGIN}/fr") for u in enf), sorted(enf)[:2])
        check("D/per-locale: ja file only /ja/ URLs", all(u.startswith(f"{ORIGIN}/ja/") for u in jaf), sorted(jaf)[:2])
        robots = Path("dist-d/robots.txt").read_text()
        check("D/per-locale: robots lists four indexes", robots.count("Sitemap:") == 4, robots)
        check("D/per-locale: no /_astro/ disallow (candidate policy)", "Disallow" not in robots, robots)

    if "E_rename" in collected and "B_serialize_links" in collected:
        ue = collected["E_rename"][0]
        check("E/rename: new slug in sitemap", f"{ORIGIN}/renamed-en-slug/" in ue)
        check("E/rename: old slug absent from sitemap", f"{ORIGIN}/legacy-en-slug/" not in ue)

        def guids(root):
            rt = ET.parse(Path(root) / "rss.xml").getroot()
            return {i.findtext("title"): i.findtext("guid") for i in rt.find("channel").findall("item")}
        gb, ge = guids("dist-b"), guids("dist-e")
        t = "Renamed Cluster EN"
        check("E/rename: RSS GUID for renamed post CHANGES (reader duplicate risk)",
              t in gb and t in ge and gb[t] != ge[t], f"B={gb.get(t)} E={ge.get(t)}")

    ra = Path("dist-a/robots.txt").read_text()
    check("A: robots single sitemap-index line, no /_astro/ disallow", ra.count("Sitemap:") == 1 and "Disallow" not in ra, ra)
    rc = Path("dist-c/robots.txt").read_text()
    check("C: robots sitemap line base-aware", "https://poc.example.com/blog/sitemap-index.xml" in rc, rc)

    fails = [r for r in RESULTS if not r["ok"]]
    print(json.dumps({"total": len(RESULTS), "passed": len(RESULTS) - len(fails), "failed": len(fails)}, indent=1))
    for r in fails:
        print("FAIL:", r["check"], "->", r["detail"])
    Path("validation-results.json").write_text(json.dumps(RESULTS, indent=1, ensure_ascii=False))
    sys.exit(1 if fails else 0)


main()
