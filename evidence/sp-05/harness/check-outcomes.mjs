#!/usr/bin/env node
// SP-05 binding/diagnostic outcome checks against built candidate sites.
//
// Every row is PASS / FAIL / NOT_VERIFIED (or CONFLICT for the frozen
// impossible row). A surface that cannot be observed is NOT_VERIFIED and never
// PASS. The BINDING run uses the strict fixture->C1 mapping; the DIAGNOSTIC run
// additionally registers the SP-04 free tags and drops SP-02 unknown keys so the
// SP-05 surfaces can be observed. Diagnostic rows never decide the gate.
//
// Usage:
//   node check-outcomes.mjs --site TAG --dist DIR --build-exit N --log FILE \
//     --out TSV --mode BINDING|DIAGNOSTIC --fixtures FX-A,FX-B \
//     [--peer-dist DIR] [--move-dist DIR] [--dev-tsv FILE]
import fs from "node:fs";
import path from "node:path";
import {
  readFile, existsDist, xmlWellFormed, sitemapLocs, sitemapAltHrefs, urlEntries,
  rssChannel, rssItems, atomEntries, canonicalOf, htmlAlternates, hasOgTitle,
  hasJsonLd, hasRelatedBlock, htmlLinks, listDist, allLocsUnder, baseLessUrls,
} from "./detect.mjs";

const args = process.argv.slice(2);
function opt(name, fallback) {
  const i = args.indexOf(name);
  return i === -1 ? fallback : args[i + 1];
}
const SITE = opt("--site");
const DIST = path.resolve(opt("--dist"));
const BUILD_EXIT = Number(opt("--build-exit", "1"));
const LOG = opt("--log", "");
const OUT = path.resolve(opt("--out"));
const MODE = opt("--mode", "BINDING");
const FIXTURES = new Set(String(opt("--fixtures", "")).split(",").filter(Boolean));
const PEER = opt("--peer-dist") ? path.resolve(opt("--peer-dist")) : null;
const MOVE = opt("--move-dist") ? path.resolve(opt("--move-dist")) : null;
const DEV_TSV = opt("--dev-tsv", null);
const EXPECTED = path.resolve(opt("--expected", path.join(path.dirname(new URL(import.meta.url).pathname), "..", "frozen-rows", "expected-outcomes-SP-05.tsv")));
const SITE_URL = "https://poc.example.com";
const BASE = opt("--base", "/");

const logText = LOG ? (readFile(LOG) ?? "") : "";
const diagCode = () => {
  const codes = [...logText.matchAll(/\[((?:CONFIG|CONTENT|TAXONOMY|IDENTITY|CLI|TIME)_[A-Z_]+)\]/g)].map((m) => m[1]);
  return codes[0] ?? "unknown";
};
const clean = (value) => String(value ?? "-").replace(/[\t\n]/g, " ");
const rel = (file) => (file ? path.relative(path.dirname(OUT), file).replaceAll("\\", "/") : "-");
const basePrefix = BASE === "/" ? "" : BASE.replace(/\/$/, "");
const postUrl = (slug) => `${SITE_URL}${basePrefix}/posts/${slug}/`;
const readDist = (d, p) => readFile(path.join(d, p));

const devMap = new Map();
if (DEV_TSV && fs.existsSync(DEV_TSV)) {
  for (const line of fs.readFileSync(DEV_TSV, "utf8").split(/\r?\n/)) {
    const [route, status, location] = line.split("\t");
    if (route && route !== "route") devMap.set(route, { status: Number(status), location: location ?? "" });
  }
}
function devState(slug) {
  if (!DEV_TSV) return "NOT_VERIFIED";
  const hit = [...devMap.entries()].find(([route]) => route === `/posts/${slug}/` || route === `/posts/${slug}`);
  if (!hit) return "NOT_VERIFIED";
  const { status, location } = hit[1];
  if (status === 200) return "PRESENT";
  if (status === 404) return "ABSENT";
  if ([301, 302, 307, 308].includes(status) && location.includes(`/posts/${slug}`)) return "PRESENT";
  return "NOT_VERIFIED";
}

const POST_SLUG = {
  "FX-STATE-PUBLIC": "hello-world",
  "FX-STATE-UNLISTED": "unlisted-post",
  "FX-STATE-NOINDEX": "noindex-post",
  "FX-STATE-DRAFT": "draft-post",
  "FX-STATE-SCHEDULED": "scheduled-post",
  "FX-STATE-EXPIRED": "expired-post",
  "FX-STATE-FUTURE-UNLISTED": "future-unlisted",
};

function tagPagesContain(dist, needle) {
  const dir = path.join(dist, "tags");
  if (!fs.existsSync(dir)) return false;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const html = readFile(path.join(dir, entry.name, "index.html"));
    if (html && html.includes(needle)) return true;
  }
  return false;
}

function stateObserved(surface, slug, dist, expectation) {
  const url = postUrl(slug);
  const html = readDist(dist, `posts/${slug}/index.html`);
  const sitemap = readDist(dist, "sitemap.xml") ?? "";
  const rss = readDist(dist, "rss.xml") ?? "";
  const atom = readDist(dist, "atom.xml") ?? "";
  const llms = readDist(dist, "llms.txt") ?? "";
  const llmsFull = readDist(dist, "llms-full.txt") ?? "";
  const index = readDist(dist, "index.html") ?? "";
  const archive = readDist(dist, "archive/index.html") ?? "";
  const files = listDist(dist);
  switch (surface) {
    case "build":
    case "html":
    case "index_exports":
    case "assets":
    case "deploy_cache":
      return { observed: html !== null ? "PRESENT" : "ABSENT", evidence: `dist/posts/${slug}/index.html` };
    case "dev":
      return { observed: devState(slug), evidence: DEV_TSV ? rel(DEV_TSV) : "-" };
    case "list":
      // internal links are base-aware relative hrefs, not absolute URLs
      return { observed: index.includes(`/posts/${slug}/`) || archive.includes(`/posts/${slug}/`) ? "PRESENT" : "ABSENT", evidence: "dist/index.html,dist/archive/index.html" };
    case "taxonomy":
      return { observed: tagPagesContain(dist, `/posts/${slug}/`) ? "PRESENT" : "ABSENT", evidence: "dist/tags/*/index.html" };
    case "related":
      return { observed: html && hasRelatedBlock(html) ? "PRESENT" : "ABSENT", evidence: `dist/posts/${slug}/index.html` };
    case "sitemap":
      return { observed: sitemapLocs(sitemap).includes(url) ? "PRESENT" : "ABSENT", evidence: "dist/sitemap.xml" };
    case "rss":
      return { observed: rssItems(rss).some((item) => item.link === url) ? "PRESENT" : "ABSENT", evidence: "dist/rss.xml" };
    case "atom":
      return { observed: atomEntries(atom).some((entry) => entry.link === url) ? "PRESENT" : "ABSENT", evidence: "dist/atom.xml" };
    case "pagefind": {
      const hasIndex = files.some((f) => f === "_pagefind/pagefind.js" || f.startsWith("_pagefind/"));
      if (!hasIndex) return { observed: "ABSENT", evidence: "dist/_pagefind" };
      const blob = files.filter((f) => f.startsWith("_pagefind/")).map((f) => readDist(dist, f) ?? "").join("\n");
      return { observed: blob.includes(url) ? "PRESENT" : "NOT_VERIFIED", evidence: "dist/_pagefind" };
    }
    case "llms_txt":
      return { observed: llms.includes(url) ? "PRESENT" : "ABSENT", evidence: "dist/llms.txt" };
    case "llms_full":
      return { observed: llmsFull.includes(url) ? "PRESENT" : "ABSENT", evidence: "dist/llms-full.txt" };
    case "mirror":
      return { observed: html !== null && existsDist(dist, `posts/${slug}.md`) ? "PRESENT" : "ABSENT", evidence: `dist/posts/${slug}.md` };
    case "og":
      return { observed: html && hasOgTitle(html) ? "PRESENT" : "ABSENT", evidence: `dist/posts/${slug}/index.html` };
    case "jsonld":
      return { observed: html && hasJsonLd(html) ? "PRESENT" : "ABSENT", evidence: `dist/posts/${slug}/index.html` };
    case "logs_cache": {
      const leak = files.filter((f) => /(^|\/)(\.astro|node_modules|\.cache)(\/|$)|\.log$/i.test(f));
      return { observed: leak.length === 0 ? "ABSENT" : "PRESENT", detail: leak.slice(0, 5).join(","), evidence: "dist inventory" };
    }
    case "npm_tarball": {
      const leak = files.filter((f) => /\.tgz$|(^|\/)package\.json$/.test(f));
      return { observed: leak.length === 0 ? "ABSENT" : "PRESENT", detail: leak.slice(0, 5).join(","), evidence: "dist inventory" };
    }
    default:
      return { observed: "NOT_VERIFIED", detail: `no probe defined for surface ${surface}`, evidence: "-" };
  }
}

function verdictFor(expectation, observed) {
  switch (expectation) {
    case "PRESENT": return observed === "PRESENT" ? "PASS" : "FAIL";
    case "ABSENT": return observed === "ABSENT" ? "PASS" : "FAIL";
    case "DEV_ONLY": return observed === "PRESENT" ? "PASS" : observed === "ABSENT" ? "FAIL" : "NOT_VERIFIED";
    case "PRUNE": return observed === "ABSENT" ? "PASS" : "FAIL";
    case "ERROR": return observed === "ERROR" ? "PASS" : "FAIL";
    case "CONFLICT": return "CONFLICT";
    case "STABLE": return observed === "STABLE" ? "PASS" : "FAIL";
    case "CHANGED": return observed === "CHANGED" ? "PASS" : "FAIL";
    default: return "NOT_VERIFIED";
  }
}

function findRssItem(xml, needle) {
  return rssItems(xml).find((item) => String(item.link ?? "").includes(needle));
}
function findAtomEntry(xml, needle) {
  return atomEntries(xml).find((entry) => String(entry.link ?? "").includes(needle));
}

// ---- per-fixture evaluators ------------------------------------------------
const results = [];
function emit(outcome, fixture, surface, expectation, observed, verdict, detail, evidence) {
  results.push({ outcome, fixture, surface, expectation, observed, verdict, detail, evidence });
}

function buildFailed() {
  return BUILD_EXIT !== 0;
}

function notVerified(outcome, fixture, surface, expectation, why) {
  let observed = "NOT_VERIFIED";
  let verdict = "NOT_VERIFIED";
  if (surface === "build" && expectation === "PRESENT") {
    observed = "ERROR";
    verdict = "FAIL";
  }
  emit(outcome, fixture, surface, expectation, observed, verdict, why, rel(LOG));
}

function evalState(row) {
  const slug = POST_SLUG[row.fixture];
  if (buildFailed()) {
    notVerified(row.outcome, row.fixture, row.surface, row.expectation,
      `astro build exited ${BUILD_EXIT} (${diagCode()}); the required site does not build, so ${row.surface} cannot be observed`);
    return;
  }
  const out = stateObserved(row.surface, slug, DIST, row.expectation);
  if (out.observed === "NOT_VERIFIED") {
    emit(row.outcome, row.fixture, row.surface, row.expectation, "NOT_VERIFIED", "NOT_VERIFIED", out.detail ?? "surface cannot be observed by this harness", out.evidence);
    return;
  }
  emit(row.outcome, row.fixture, row.surface, row.expectation, out.observed, verdictFor(row.expectation, out.observed),
    out.detail ? `${out.detail}` : `${row.surface}: observed ${out.observed} for /posts/${slug}/`, out.evidence);
}

function evalMarkdownExt(row) {
  if (buildFailed()) return notVerified(row.outcome, row.fixture, row.surface, row.expectation, `astro build exited ${BUILD_EXIT} (${diagCode()}); single-en does not build`);
  const slug = "markdown-extensions";
  const html = readDist(DIST, `posts/${slug}/index.html`);
  const rss = readDist(DIST, "rss.xml") ?? "";
  const md = readDist(DIST, `posts/${slug}.md`);
  if (row.surface === "html") {
    // The html expectation permits deterministic degradation; the literal
    // container text remaining visible is a degradation, not non-determinism.
    const rawContainer = /:::\s*(note|tip|warning|caution)/.test(html ?? "");
    const hasMathOrMermaid = /mermaid|math|katex|<pre/i.test(html ?? "");
    emit(row.outcome, row.fixture, "html", row.expectation, html !== null ? "PRESENT" : "ABSENT",
      html !== null && hasMathOrMermaid ? "PASS" : "FAIL",
      `page=${html !== null} literal-container-text-retained=${rawContainer} math-or-mermaid-degraded=${hasMathOrMermaid}`, `dist/posts/${slug}/index.html`);
    return;
  }
  if (row.surface === "rss") {
    const item = findRssItem(rss, `/posts/${slug}/`);
    const rawContainer = item ? /:::\s*(note|tip|warning|caution)/.test(item.raw) : false;
    const wf = xmlWellFormed(rss);
    emit(row.outcome, row.fixture, "rss", row.expectation, item ? "PRESENT" : "ABSENT",
      item && !rawContainer && wf.ok ? "PASS" : "FAIL",
      `item=${Boolean(item)} raw-container=${rawContainer} xml-wellformed=${wf.ok}`, "dist/rss.xml");
    return;
  }
  if (row.surface === "mirror") {
    const rawContainer = /:::\s*(note|tip|warning|caution)/.test(md ?? "");
    emit(row.outcome, row.fixture, "mirror", row.expectation, md !== null ? "PRESENT" : "ABSENT",
      md !== null && !rawContainer ? "PASS" : "FAIL",
      `mirror=${md !== null} raw-container=${rawContainer}`, `dist/posts/${slug}.md`);
  }
}

function evalLangBase(row) {
  if (buildFailed()) return notVerified(row.outcome, row.fixture, row.surface, row.expectation, `astro build exited ${BUILD_EXIT} (${diagCode()}); base-blog does not build`);
  const sitemap = readDist(DIST, "sitemap.xml") ?? "";
  const rss = readDist(DIST, "rss.xml") ?? "";
  if (row.surface === "sitemap") {
    const locs = sitemapLocs(sitemap);
    const alts = sitemapAltHrefs(sitemap);
    const under = allLocsUnder([...locs, ...alts], BASE);
    const wf = xmlWellFormed(sitemap);
    emit(row.outcome, row.fixture, "sitemap", row.expectation, under && wf.ok ? "PRESENT" : "ABSENT",
      under && wf.ok ? "PASS" : "FAIL",
      `locs=${locs.length} all-under-${BASE}=${under} xml-wellformed=${wf.ok}`, "dist/sitemap.xml");
    return;
  }
  const channel = rssChannel(rss);
  const links = rssItems(rss).map((item) => item.link).filter(Boolean);
  const all = [channel.link, channel.self, ...links].filter(Boolean);
  const under = all.length > 0 && allLocsUnder(all, BASE);
  const wf = xmlWellFormed(rss);
  emit(row.outcome, row.fixture, "rss", row.expectation, under && wf.ok ? "PRESENT" : "ABSENT",
    under && wf.ok ? "PASS" : "FAIL",
    `links=${all.length} all-under-${BASE}=${under} xml-wellformed=${wf.ok} channel=${clean(channel.link)}`, "dist/rss.xml");
}

function evalRobots(row) {
  if (buildFailed()) return notVerified(row.outcome, row.fixture, row.surface, row.expectation, `astro build exited ${BUILD_EXIT} (${diagCode()}); base-blog does not build`);
  const candidates = ["robots.txt", `${basePrefix.replace(/^\//, "")}/robots.txt`].filter(Boolean);
  const found = candidates.map((c) => ({ rel: c, text: readDist(DIST, c) })).find((x) => x.text !== null);
  const allowsAstro = found ? /Allow:\s*\/_astro\//.test(found.text) : false;
  const sitemapBase = found ? found.text.includes(`${SITE_URL}${basePrefix}/sitemap.xml`) : false;
  emit(row.outcome, row.fixture, "robots", row.expectation, found ? "PRESENT" : "ABSENT",
    found && allowsAstro && sitemapBase ? "PASS" : "FAIL",
    `robots=${found ? found.rel : "absent"} allow-_astro=${allowsAstro} base-aware-sitemap=${sitemapBase}`, "dist/robots.txt");
}

function evalBaseUrls(row) {
  if (buildFailed()) return notVerified(row.outcome, row.fixture, row.surface, row.expectation, `astro build exited ${BUILD_EXIT} (${diagCode()}); base-blog does not build`);
  if (row.surface === "html") {
    const html = readDist(DIST, "posts/hello-world/index.html");
    const canonical = html ? canonicalOf(html) : null;
    const alts = html ? htmlAlternates(html) : [];
    const links = html ? htmlLinks(html) : [];
    const canonicalOk = canonical !== null && canonical.startsWith(`${SITE_URL}${basePrefix}/`);
    const altsOk = alts.length > 0 && alts.every((a) => a.href.startsWith(`${SITE_URL}${basePrefix}/`));
    const internal = links.filter((l) => l.startsWith("/"));
    const linksOk = internal.length > 0 && internal.every((l) => l.startsWith(`${basePrefix}/`));
    const og = html ? hasOgTitle(html) : false;
    const ok = canonicalOk && altsOk && linksOk && og;
    emit(row.outcome, row.fixture, "html", row.expectation, html ? "PRESENT" : "ABSENT", ok ? "PASS" : "FAIL",
      `canonical=${clean(canonical)} canonical-ok=${canonicalOk} hreflang-ok=${altsOk} internal-links-ok=${linksOk} og=${og}`, "dist/posts/hello-world/index.html");
    return;
  }
  if (row.surface === "sitemap") {
    const sitemap = readDist(DIST, "sitemap.xml") ?? "";
    const locs = sitemapLocs(sitemap);
    const under = allLocsUnder(locs, BASE);
    const query = locs.some((l) => l.includes("?"));
    emit(row.outcome, row.fixture, "sitemap", row.expectation, under && !query ? "PRESENT" : "ABSENT",
      under && !query ? "PASS" : "FAIL", `locs=${locs.length} all-under-${BASE}=${under} query-url=${query}`, "dist/sitemap.xml");
    return;
  }
  // logs_cache: no base-less public URL may be cached/emitted anywhere in the deploy output.
  const files = listDist(DIST);
  const offenders = [];
  for (const f of files) {
    if (!/\.(html|xml|txt|json|md)$/.test(f)) continue;
    const hits = baseLessUrls(readDist(DIST, f) ?? "", SITE_URL, BASE);
    if (hits.length) offenders.push(`${f}:${hits[0]}`);
  }
  const logHits = baseLessUrls(logText, SITE_URL, BASE);
  emit(row.outcome, row.fixture, "logs_cache", row.expectation, offenders.length === 0 && logHits.length === 0 ? "ABSENT" : "PRESENT",
    offenders.length === 0 && logHits.length === 0 ? "PASS" : "FAIL",
    `base-less-urls-in-dist=${offenders.length}${offenders.length ? ` (${offenders.slice(0, 3).join(",")})` : ""} in-build-log=${logHits.length}`, "dist inventory,build log");
}

function evalCjkSitemap(row) {
  if (buildFailed()) return notVerified(row.outcome, row.fixture, row.surface, row.expectation, `astro build exited ${BUILD_EXIT} (${diagCode()}); cjk-zh-ja does not build`);
  const sitemap = readDist(DIST, "sitemap.xml") ?? "";
  const wf = xmlWellFormed(sitemap);
  const replacement = sitemap.includes("�");
  const locs = sitemapLocs(sitemap);
  const ok = wf.ok && !replacement && locs.length > 0;
  emit(row.outcome, row.fixture, "sitemap", row.expectation, ok ? "PRESENT" : "ABSENT", ok ? "PASS" : "FAIL",
    `xml-wellformed=${wf.ok}${wf.error ? ` (${wf.error})` : ""} utf8-replacement-char=${replacement} locs=${locs.length}`, "dist/sitemap.xml");
}

function evalCjkXml(row) {
  if (buildFailed()) return notVerified(row.outcome, row.fixture, row.surface, row.expectation, `astro build exited ${BUILD_EXIT} (${diagCode()}); multi-en-ja does not build`);
  const feedRel = row.surface === "rss" ? "rss.xml" : "atom.xml";
  const xml = readDist(DIST, feedRel) ?? "";
  const wf = xmlWellFormed(xml);
  const entry = row.surface === "rss" ? findRssItem(xml, "/posts/xml-escape/") : findAtomEntry(xml, "/posts/xml-escape/");
  const raw = entry?.raw ?? "";
  const injected = /<script[\s>]/i.test(raw);
  const escaped = /&lt;script&gt;/i.test(raw);
  const ok = Boolean(entry) && wf.ok && !injected && escaped;
  emit(row.outcome, row.fixture, row.surface, row.expectation, entry ? "PRESENT" : "ABSENT", ok ? "PASS" : "FAIL",
    `entry=${Boolean(entry)} xml-wellformed=${wf.ok} raw-script-element=${injected} escaped-script-text=${escaped}`, `dist/${feedRel}`);
}

function evalFeed(row, ctx = {}) {
  const { dist = DIST } = ctx;
  if (buildFailed() && ctx.strictBuild !== false) {
    return notVerified(row.outcome, row.fixture, row.surface, row.expectation, `astro build exited ${BUILD_EXIT} (${diagCode()}); ${SITE} does not build`);
  }
  const rss = readDist(dist, "rss.xml") ?? "";
  const atom = readDist(dist, "atom.xml") ?? "";
  switch (row.outcome) {
    case "OUT-0408": {
      const item = findRssItem(rss, "/posts/feed-declared/");
      const expectedId = "urn:post:feed-stable-en";
      const ok = item?.guid === expectedId && item?.isPermaLink === "false";
      emit(row.outcome, row.fixture, "rss", row.expectation, ok ? "STABLE" : (item?.guid ? "CHANGED" : "ABSENT"), ok ? "PASS" : "FAIL",
        `guid=${clean(item?.guid)} isPermaLink=${item?.isPermaLink} expected=${expectedId}`, "dist/rss.xml");
      return;
    }
    case "OUT-0409": {
      const entry = findAtomEntry(atom, "/posts/feed-declared/");
      const expectedId = "urn:post:feed-stable-en";
      const ok = entry?.id === expectedId;
      emit(row.outcome, row.fixture, "atom", row.expectation, ok ? "STABLE" : (entry?.id ? "CHANGED" : "ABSENT"), ok ? "PASS" : "FAIL",
        `atom-id=${clean(entry?.id)} expected=${expectedId}`, "dist/atom.xml");
      return;
    }
    case "OUT-0410": {
      const en = findRssItem(rss, "/posts/feed-declared/");
      const ja = findRssItem(readDist(dist, "ja/rss.xml") ?? "", "/ja/posts/feed-declared/");
      const ok = Boolean(en && ja && en.guid && ja.guid && en.guid !== ja.guid);
      emit(row.outcome, row.fixture, "rss", row.expectation, ok ? "PRESENT" : "ABSENT", ok ? "PASS" : "FAIL",
        `en-guid=${clean(en?.guid)} ja-guid=${clean(ja?.guid)} distinct=${Boolean(en && ja && en.guid !== ja.guid)}`, "dist/rss.xml,dist/ja/rss.xml");
      return;
    }
    case "OUT-0411": {
      const item = findRssItem(rss, "/posts/feed-fallback/");
      const peerItem = PEER ? findRssItem(readDist(PEER, "rss.xml") ?? "", "/posts/feed-fallback/") : null;
      const deterministic = item?.guid && peerItem?.guid === item.guid;
      const contentKeyDerived = item?.guid ? item.guid.includes("feed-fallback") : false;
      const ok = Boolean(item && item.guid && deterministic && contentKeyDerived);
      emit(row.outcome, row.fixture, "rss", row.expectation, ok ? "STABLE" : "CHANGED", ok ? "PASS" : "FAIL",
        `guid=${clean(item?.guid)} stable-across-rebuild=${Boolean(deterministic)} contentKey-derived=${contentKeyDerived}`, "dist/rss.xml" + (PEER ? ",peer rss.xml" : ""));
      return;
    }
    case "OUT-0389": {
      const item = findRssItem(rss, "/posts/legacy-guid/");
      const expectedId = "urn:post:feed-legacy-guid";
      const ok = item?.guid === expectedId && item?.isPermaLink === "false";
      emit(row.outcome, row.fixture, "rss", row.expectation, ok ? "STABLE" : (item?.guid ? "CHANGED" : "ABSENT"), ok ? "PASS" : "FAIL",
        `guid=${clean(item?.guid)} isPermaLink=${item?.isPermaLink} expected=${expectedId}`, "dist/rss.xml");
      return;
    }
    case "OUT-0412":
    case "OUT-0421": {
      const item = findRssItem(rss, "/posts/alpha-renamed/");
      const peer = PEER ? findRssItem(readDist(PEER, "rss.xml") ?? "", "/posts/alpha/") : null;
      const stable = Boolean(item?.guid && peer?.guid && item.guid === peer.guid);
      const linkChanged = Boolean(peer?.link && item?.link && peer.link !== item.link);
      const ok = stable && linkChanged;
      emit(row.outcome, row.fixture, "rss", row.expectation, ok ? "STABLE" : "CHANGED", ok ? "PASS" : "FAIL",
        `v1-guid=${clean(peer?.guid)} v2-guid=${clean(item?.guid)} stable=${stable} link-changed=${linkChanged}`, "dist/rss.xml,peer rss.xml");
      return;
    }
    case "OUT-0413": {
      const item = findRssItem(rss, "/posts/epsilon/");
      const moved = MOVE ? findRssItem(readDist(MOVE, "rss.xml") ?? "", "/posts/epsilon/") : null;
      const changed = Boolean(item?.guid && moved?.guid && item.guid !== moved.guid);
      emit(row.outcome, row.fixture, "rss", row.expectation, changed ? "CHANGED" : "STABLE", changed ? "PASS" : "FAIL",
        `original-guid=${clean(item?.guid)} moved-guid=${clean(moved?.guid)} changed=${changed} (no declaredId; identity is path-derived)`, "dist/rss.xml,move-probe rss.xml");
      return;
    }
    default:
      emit(row.outcome, row.fixture, row.surface, row.expectation, "NOT_VERIFIED", "NOT_VERIFIED", "no feed probe for this outcome", "-");
  }
}

function evalTransSitemap(row) {
  if (buildFailed()) return notVerified(row.outcome, row.fixture, row.surface, row.expectation, `astro build exited ${BUILD_EXIT} (${diagCode()}); ${SITE} does not build`);
  const sitemap = readDist(DIST, "sitemap.xml") ?? "";
  const locs = sitemapLocs(sitemap);
  const hasGamma = locs.some((l) => l.includes("/posts/gamma/"));
  const hasDelta = locs.some((l) => l.includes("/posts/delta/"));
  const hasBeta = locs.some((l) => l.includes("/posts/beta/"));
  const hasEpsilon = locs.some((l) => l.includes("/posts/epsilon/"));
  const ok = !hasGamma && !hasDelta && !hasBeta && hasEpsilon;
  emit(row.outcome, row.fixture, "sitemap", row.expectation, ok ? "ABSENT" : "PRESENT", ok ? "PASS" : "FAIL",
    `gamma=${hasGamma} delta=${hasDelta} beta=${hasBeta} epsilon=${hasEpsilon}`, "dist/sitemap.xml");
}

function evalCollision(row) {
  const ok = BUILD_EXIT !== 0;
  const code = diagCode();
  const fatalCollision = /\[[A-Z_]*COLLISION[A-Z_]*\]|feed[- ]id collision/i.test(logText);
  emit(row.outcome, row.fixture, "build", row.expectation, ok ? "ERROR" : "PRESENT", ok && fatalCollision ? "PASS" : "FAIL",
    `astro build exit=${BUILD_EXIT} collision-diagnostic=${fatalCollision} first-code=${code}${ok && !fatalCollision ? " (build failed for an unrelated reason)" : ""}${!ok ? " (duplicate declaredId accepted silently)" : ""}`,
    rel(LOG));
}

function evalTimezone(row) {
  if (buildFailed()) return notVerified(row.outcome, row.fixture, row.surface, row.expectation, `astro build exited ${BUILD_EXIT} (${diagCode()}); timezone-tokyo does not build`);
  const rss = readDist(DIST, "rss.xml") ?? "";
  const sitemap = readDist(DIST, "sitemap.xml") ?? "";
  const html = (slug) => readDist(DIST, `posts/${slug}/index.html`);
  switch (row.outcome) {
    case "OUT-0380": {
      const item = findRssItem(rss, "/posts/bare-date/");
      const ok = item?.pubDate === "Sat, 31 Oct 2026 15:00:00 GMT";
      emit(row.outcome, row.fixture, "build", row.expectation, ok ? "PRESENT" : "ABSENT", ok ? "PASS" : "FAIL",
        `bare 2026-11-01 in Asia/Tokyo -> rss pubDate=${clean(item?.pubDate)} expected Sat, 31 Oct 2026 15:00:00 GMT`, "dist/rss.xml");
      return;
    }
    case "OUT-0381": {
      const item = findRssItem(rss, "/posts/explicit-utc/");
      const ok = item?.pubDate === "Sun, 01 Nov 2026 00:00:00 GMT";
      emit(row.outcome, row.fixture, "build", row.expectation, ok ? "PRESENT" : "ABSENT", ok ? "PASS" : "FAIL",
        `explicit 2026-11-01T00:00:00Z -> rss pubDate=${clean(item?.pubDate)} expected Sun, 01 Nov 2026 00:00:00 GMT`, "dist/rss.xml");
      return;
    }
    case "OUT-0382": {
      const page = html("expiry-not-expired");
      emit(row.outcome, row.fixture, "html", row.expectation, page !== null ? "PRESENT" : "ABSENT", page !== null ? "PASS" : "FAIL",
        `expiresAt 2026-12-01 local end-of-day 2026-12-01T15:00:00Z is after build instant 2026-12-01T00:00:00Z; page present=${page !== null}`, "dist/posts/expiry-not-expired/index.html");
      return;
    }
    case "OUT-0383": {
      const page = html("expiry-expired");
      emit(row.outcome, row.fixture, "html", row.expectation, page === null ? "ABSENT" : "PRESENT", page === null ? "PASS" : "FAIL",
        `expiresAt 2026-11-30 local end-of-day 2026-11-30T15:00:00Z is before build instant; page present=${page !== null}`, "dist/posts/expiry-expired/index.html");
      return;
    }
    case "OUT-0384": {
      const present = sitemapLocs(sitemap).some((l) => l.includes("/posts/expiry-expired/"));
      emit(row.outcome, row.fixture, "sitemap", row.expectation, present ? "PRESENT" : "ABSENT", present ? "FAIL" : "PASS",
        `expired entry in sitemap=${present}`, "dist/sitemap.xml");
    }
  }
}

// ---- drive -----------------------------------------------------------------
const expectedLines = fs.readFileSync(EXPECTED, "utf8").split(/\r?\n/).filter(Boolean);
const header = expectedLines.shift().split("\t");
const idx = Object.fromEntries(header.map((name, i) => [name, i]));
const rows = expectedLines.map((line) => {
  const cols = line.split("\t");
  return { outcome: cols[idx.outcome_id], fixture: cols[idx.fixture_id], surface: cols[idx.surface], expectation: cols[idx.expectation], detail: cols[idx.detail] };
}).filter((row) => FIXTURES.has(row.fixture));

for (const row of rows) {
  if (row.expectation === "CONFLICT") {
    emit(row.outcome, row.fixture, row.surface, row.expectation, "CONFLICT", "CONFLICT",
      "frozen matrix and Owner OD-03 disagree; retained verbatim, never a pass or a fail", "frozen gate-outcome-coverage row");
    continue;
  }
  if (row.outcome === "OUT-0390") {
    emit(row.outcome, row.fixture, row.surface, row.expectation, "NOT_VERIFIED", "NOT_VERIFIED",
      "serializer-dependent legacy GUID migration requires the candidate serializer; approved frozen limitation", "gate-outcome-coverage.tsv");
    continue;
  }
  if (POST_SLUG[row.fixture]) { evalState(row); continue; }
  if (row.fixture === "FX-MARKDOWN-EXT") { evalMarkdownExt(row); continue; }
  if (row.fixture === "FX-LANG-BASE") { evalLangBase(row); continue; }
  if (row.fixture === "FX-ROBOTS-BASE") { evalRobots(row); continue; }
  if (row.fixture === "FX-BASE-URLS") { evalBaseUrls(row); continue; }
  if (row.fixture === "FX-CJK") { evalCjkSitemap(row); continue; }
  if (row.fixture === "FX-CJK-XML") { evalCjkXml(row); continue; }
  if (["FX-FEED-STABLE-ID", "FX-FEED-FALLBACK-ID", "FX-FEED-LEGACY-GUID", "FX-FEED-RENAME", "FX-FEED-MOVE", "FX-TRANS-V2"].includes(row.fixture)) {
    evalFeed(row, { peer: PEER, move: MOVE });
    continue;
  }
  if (row.fixture === "FX-TRANS-V3") { evalTransSitemap(row); continue; }
  if (row.fixture === "FX-FEED-COLLISION") { evalCollision(row); continue; }
  if (row.fixture.startsWith("FX-TZ-")) { evalTimezone(row); continue; }
  emit(row.outcome, row.fixture, row.surface, row.expectation, "NOT_VERIFIED", "NOT_VERIFIED", "no evaluator registered for this fixture", "-");
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
const outHeader = "outcome_id\tfixture_id\tsurface\texpectation\tobserved\tverdict\tdetail\tevidence\tmode\n";
fs.writeFileSync(OUT, outHeader + results.map((r) => [r.outcome, r.fixture, r.surface, r.expectation, r.observed, r.verdict, clean(r.detail), clean(r.evidence), MODE].join("\t")).join("\n") + "\n");
console.log(`${SITE} ${MODE}: ${results.length} rows -> ${path.relative(process.cwd(), OUT)}`);
for (const r of results) console.log(`  ${r.verdict}\t${r.outcome}\t${r.surface}\t${r.expectation}\t${r.observed}`);
