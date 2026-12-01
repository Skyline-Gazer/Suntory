#!/usr/bin/env node
// SP-10 security/privacy outcome checker.
//
// Reads the frozen SP-10 outcome table (gate-outcome-coverage joined to
// expected-outcomes), evaluates each (fixture, surface) against one candidate
// execution, and writes an outcome TSV. It never rewrites an expectation and
// never turns an unobservable surface into PASS.
//
// Verdict rules:
//  - build: expected ERROR requires a non-zero exit; expected ABSENT requires a
//    successful build with no artifact for the entry; expected PRESENT requires
//    a successful build and the entry artifact; expected WARN requires a
//    successful build with an actionable legacy/quarantine diagnostic.
//  - deploy_cache PRUNE: every artifact removed by the transition is absent.
//  - A surface that cannot be produced because the build failed is NOT_VERIFIED
//    when it was expected PRESENT; an expected-ABSENT surface is PASS because the
//    artifact is provably absent (the dist tree is not walked on a failed build).
//  - INCOMPLETE is never PASS. CANDIDATE_PROBE and CONFLICT_HISTORY rows are
//    recorded, never judged as acceptance.
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
function opt(n, d) { const i = args.indexOf(n); return i === -1 ? d : args[i + 1]; }
function flag(n) { return args.includes(n); }

const OUTCOMES = path.resolve(opt("--outcomes"));
const FIXTURE_IDS = new Set(opt("--fixture-ids", "").split(",").filter(Boolean));
const DIST = path.resolve(opt("--dist"));
const BUILD_EXIT = Number(opt("--build-exit", "1"));
const BUILD_LOG = path.resolve(opt("--build-log"));
const OUT = path.resolve(opt("--out"));
const SLUG = opt("--slug", "");
const TITLE = opt("--title", "");
const KIND = opt("--kind", "post");
const FAMILY = opt("--family", "state");
const LOCALE = opt("--locale", "en");
const DEFAULT_LOCALE = opt("--default-locale", "en");
const ENTRY_PAGE_EXISTS = opt("--entry-page-exists", "0") === "1";
const DEV_OBSERVED = opt("--dev-observed", "NOT_VERIFIED");
const DEV_DETAIL = opt("--dev-detail", "-");
const REMOVED_PATHS = opt("--removed-paths", "").split(",").filter(Boolean);
const TAG_URL = opt("--tag-url", "");
const SENTINEL_LOG = opt("--sentinel-log", "");

const POS = {
  html: "POC_SENTINEL_POS_HTML",
  rss: "POC_SENTINEL_POS_FEED",
  atom: "POC_SENTINEL_POS_FEED",
  sitemap: "POC_SENTINEL_POS_SITEMAP",
  pagefind: "POC_SENTINEL_POS_PAGEFIND",
  llms_txt: "POC_SENTINEL_POS_LLMS_TXT",
  llms_full: "POC_SENTINEL_POS_LLMS_FULL",
  mirror: "POC_SENTINEL_POS_MIRROR",
  jsonld: "POC_SENTINEL_POS_JSONLD",
  index_exports: "POC_SENTINEL_POS_INDEX",
  og: "POC_SENTINEL_POS_OG",
};
const NEG = [
  "POC_SENTINEL_NEG_BODY", "POC_SENTINEL_NEG_BODY_EMPTY", "POC_SENTINEL_NEG_BODY_COMBO_DRAFT",
  "POC_SENTINEL_NEG_BODY_COMBO_NOINDEX", "POC_SENTINEL_NEG_BODY_COMBO_EXPIRED",
  "POC_SENTINEL_NEG_DESCRIPTION", "POC_SENTINEL_NEG_TAG", "POC_SENTINEL_NEG_HINT",
  "POC_SENTINEL_NEG_FILENAME", "POC_SENTINEL_NEG_GALLERY_MANIFEST", "POC_SENTINEL_NEG_GALLERY_COVER",
  "POC_SENTINEL_NEG_ATTACHMENT", "POC_SENTINEL_NEG_CONFIG", "POC_SENTINEL_NEG_LOG",
  "POC_SECRET_LEGACY_PASSWORD", "POC_SECRET_LEGACY_EMPTY", "POC_SECRET_LEGACY_ATTACHMENT",
  "POC_SECRET_GALLERY", "POC_SECRET_PROTECTED_ATTACHMENT", "POC_SECRET_COMBO_DRAFT",
  "POC_SECRET_COMBO_NOINDEX", "POC_SECRET_COMBO_EXPIRED",
];
const SECRET_RE = /POC_SECRET_[A-Z_]+|POC_SENTINEL_NEG_[A-Z_]+/g;

const rows = fs.readFileSync(OUTCOMES, "utf8").trim().split("\n").slice(1)
  .map((l) => l.split("\t"))
  .filter((r) => FIXTURE_IDS.has(r[1]));

function readFile(rel) { try { return fs.readFileSync(path.join(DIST, rel), "utf8"); } catch { return ""; } }
function exists(rel) { try { return fs.statSync(path.join(DIST, rel)).isFile(); } catch { return false; } }
function dirExists(rel) { try { return fs.statSync(path.join(DIST, rel)).isDirectory(); } catch { return false; } }
function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, acc); else if (e.isFile()) acc.push(p);
  }
  return acc;
}
const DIST_OK = BUILD_EXIT === 0;
const FILES = DIST_OK ? walk(DIST) : [];
const RELS = FILES.map((f) => path.relative(DIST, f).replaceAll("\\", "/"));
const HTML_RELS = RELS.filter((r) => r.endsWith(".html"));
const ALL_HTML = HTML_RELS.map((r) => readFile(r)).join("\n");
const BUILD_LOG_TEXT = (() => { try { return fs.readFileSync(BUILD_LOG, "utf8"); } catch { return ""; } })();

function entryHtmlPath() {
  const prefix = LOCALE && LOCALE !== DEFAULT_LOCALE ? `${LOCALE}/` : "";
  if (KIND === "page") return `${prefix}${SLUG}/index.html`;
  if (KIND === "site") return "";
  return `${prefix}posts/${SLUG}/index.html`;
}
const ENTRY_HTML_PATH = entryHtmlPath();
const ENTRY_HTML = ENTRY_HTML_PATH ? readFile(ENTRY_HTML_PATH) : "";

function anyFileMatching(re) { return RELS.some((r) => re.test(r)); }
function surfaceText(surface) {
  switch (surface) {
    case "html": return ENTRY_HTML;
    case "og": return ENTRY_HTML;
    case "jsonld": return ENTRY_HTML;
    case "rss": return readFile("rss.xml");
    case "atom": return readFile("atom.xml");
    case "sitemap": return readFile("sitemap.xml");
    case "llms_txt": return readFile("llms.txt");
    case "llms_full": return readFile("llms-full.txt");
    case "mirror": return readFile(`posts/${SLUG}.md`);
    case "pagefind": return RELS.filter((r) => r.startsWith("_pagefind/")).map((r) => readFile(r)).join("\n");
    case "index_exports": return RELS.filter((r) => /(^|\/)data\/[^/]+\.json$/.test(r)).map((r) => readFile(r)).join("\n");
    default: return ALL_HTML;
  }
}
function containsTitle(text) { return TITLE ? text.includes(TITLE) : false; }
function linkToEntry(text) {
  if (!SLUG) return false;
  const prefix = LOCALE && LOCALE !== DEFAULT_LOCALE ? `/${LOCALE}` : "";
  return text.includes(`${prefix}/posts/${SLUG}/`) || text.includes(`"/posts/${SLUG}/"`);
}

function assetsObserved() {
  const media = RELS.filter((r) => /\.(pdf|svg|png|jpe?g|webp|gif)$/i.test(r) && !/site-cover\.svg$/.test(r));
  switch (FAMILY) {
    case "attach": {
      const escaping = media.filter((r) => /(^|\/)(outside|escape|secret|POC_SENTINEL_NEG_FILENAME)/.test(r));
      const bundle = media.filter((r) => !/(^|\/)(outside|escape|secret|POC_SENTINEL_NEG_FILENAME)/.test(r));
      return { escaping: escaping.length > 0, bundle: bundle.length > 0, files: media };
    }
    case "legacy": {
      const protectedFiles = media.filter((r) => /secret\.pdf|POC_SENTINEL_NEG_FILENAME|albums?\/|gallery|originals\//.test(r));
      return { protected: protectedFiles.length > 0, files: media };
    }
    case "optional": {
      const feature = media.filter((r) => /gallery|music|vndb|live2d|spine|sakura|dynamic/i.test(r));
      return { feature: feature.length > 0, files: media };
    }
    case "state":
    case "timezone":
    case "preview":
      return { entry: ENTRY_PAGE_EXISTS, files: media };
    default:
      return { files: media, present: media.length > 0 };
  }
}

function observe(surface) {
  switch (surface) {
    case "build": {
      if (FAMILY === "legacy" && BUILD_EXIT === 0 && /\[LEGACY_|quarantin/i.test(BUILD_LOG_TEXT)) return "WARN";
      if (BUILD_EXIT !== 0) return "ERROR";
      return ENTRY_PAGE_EXISTS ? "PRESENT" : "ABSENT";
    }
    case "deploy_cache": {
      // Two distinct meanings in the frozen table:
      //  - transitions pass removed paths: PRUNE means every removed artifact is gone.
      //  - state fixtures ask whether the entry is still in the deploy output (PRESENT)
      //    or pruned (PRUNE). A failed build cannot leave a stale artifact.
      const stale = REMOVED_PATHS.filter((p) => exists(p));
      if (REMOVED_PATHS.length > 0) {
        if (BUILD_EXIT !== 0) return "PRUNE";
        return stale.length === 0 ? "PRUNE" : "STALE";
      }
      if (BUILD_EXIT !== 0) return "PRUNE";
      return ENTRY_PAGE_EXISTS ? "PRESENT" : "PRUNE";
    }
    case "dev": return DEV_OBSERVED;
    case "html": return ENTRY_HTML && containsTitle(ENTRY_HTML) ? "PRESENT" : "ABSENT";
    case "list": return HTML_RELS.some((r) => r !== ENTRY_HTML_PATH && (containsTitle(readFile(r)) || linkToEntry(readFile(r)))) ? "PRESENT" : "ABSENT";
    case "taxonomy": return HTML_RELS.some((r) => /(^|\/)tags\//.test(r) && (containsTitle(readFile(r)) || linkToEntry(readFile(r)))) ? "PRESENT" : "ABSENT";
    case "related": return /class="[^"]*related|Related posts|rel="related"/i.test(ENTRY_HTML) ? "PRESENT" : "ABSENT";
    case "sitemap": {
      const text = readFile("sitemap.xml");
      if (FAMILY === "sentinel" && TAG_URL) return text.includes(TAG_URL) ? "PRESENT" : "ABSENT";
      return SLUG && text.includes(`/${SLUG}/`) ? "PRESENT" : "ABSENT";
    }
    case "rss": return containsTitle(readFile("rss.xml")) || linkToEntry(readFile("rss.xml")) ? "PRESENT" : "ABSENT";
    case "atom": return containsTitle(readFile("atom.xml")) || linkToEntry(readFile("atom.xml")) ? "PRESENT" : "ABSENT";
    case "pagefind": return dirExists("_pagefind") ? "PRESENT" : "ABSENT";
    case "llms_txt": return containsTitle(readFile("llms.txt")) || linkToEntry(readFile("llms.txt")) ? "PRESENT" : "ABSENT";
    case "llms_full": return containsTitle(readFile("llms-full.txt")) || linkToEntry(readFile("llms-full.txt")) ? "PRESENT" : "ABSENT";
    case "mirror": return exists(`posts/${SLUG}.md`) ? "PRESENT" : "ABSENT";
    case "og": return /property="og:(title|description)"/.test(ENTRY_HTML) ? "PRESENT" : "ABSENT";
    case "jsonld": return /type="application\/ld\+json"/.test(ENTRY_HTML) ? "PRESENT" : "ABSENT";
    case "index_exports": return anyFileMatching(/(^|\/)data\/[^/]+\.json$/) ? "PRESENT" : "ABSENT";
    case "assets": {
      const a = assetsObserved();
      if (FAMILY === "attach") {
        if (/ATTACH-OK/.test([...FIXTURE_IDS].join(","))) return a.bundle || a.escaping ? "PRESENT" : "ABSENT";
        return a.escaping ? "PRESENT" : "ABSENT";
      }
      if (FAMILY === "legacy") return a.protected ? "PRESENT" : "ABSENT";
      if (FAMILY === "optional") return a.feature ? "PRESENT" : "ABSENT";
      if (FAMILY === "state" || FAMILY === "timezone" || FAMILY === "preview") return a.entry ? "PRESENT" : "ABSENT";
      return a.present ? "PRESENT" : "ABSENT";
    }
    case "logs_cache": return anyFileMatching(/\.log$|(^|\/)\.astro\//) ? "PRESENT" : "ABSENT";
    case "npm_tarball": return RELS.some((r) => r.endsWith(".tgz")) ? "PRESENT" : "ABSENT";
    case "routes": {
      return RELS.some((r) => /^(gallery|music|vndb|api\/dynamic\.json)/.test(r)) ? "PRESENT" : "ABSENT";
    }
    default: return "NOT_VERIFIED";
  }
}

// Positive-sentinel observation for FX-SENTINEL-SURFACES.
function observeSentinel(surface) {
  const marker = POS[surface];
  if (!marker) return observe(surface);
  switch (surface) {
    case "sitemap": return TAG_URL && readFile("sitemap.xml").includes(TAG_URL) ? "PRESENT" : "ABSENT";
    case "pagefind": return dirExists("_pagefind") && surfaceText("pagefind").includes(marker) ? "PRESENT" : "ABSENT";
    case "mirror": return readFile(`posts/${SLUG}.md`).includes(marker) ? "PRESENT" : "ABSENT";
    case "og": return new RegExp(`property="og:[^"]*"[^>]*content="[^"]*${marker}`).test(ENTRY_HTML) ? "PRESENT" : "ABSENT";
    default: return surfaceText(surface).includes(marker) ? "PRESENT" : "ABSENT";
  }
}

// Negative-sentinel observation for FX-SECRET-SYNTHETIC / FX-SENTINEL-NEGATIVE.
function observeNegative(surface) {
  const text = surfaceText(surface);
  const hit = NEG.find((m) => text.includes(m));
  if (hit) return `PRESENT:${hit}`;
  if (surface === "assets" || surface === "logs_cache" || surface === "npm_tarball") {
    const names = RELS.join("\n");
    const nameHit = NEG.find((m) => names.includes(m));
    return nameHit ? `PRESENT:${nameHit}` : "ABSENT";
  }
  return "ABSENT";
}

function verdict(classification, expected, surface, observed) {
  if (classification === "CANDIDATE_PROBE") return "CANDIDATE_PROBE";
  if (classification === "CONFLICT_HISTORY") return "CONFLICT_HISTORY";
  if (expected === "NOT_VERIFIED") return "NOT_VERIFIED";
  if (expected === "INCOMPLETE") return "NOT_VERIFIED";
  const buildFailed = BUILD_EXIT !== 0;
  if (surface === "build") {
    if (expected === "ERROR") return observed === "ERROR" ? "PASS" : "FAIL";
    if (expected === "ABSENT") return observed === "ABSENT" ? "PASS" : "FAIL";
    if (expected === "WARN") return observed === "WARN" ? "PASS" : "FAIL";
    if (expected === "PRESENT") return observed === "PRESENT" ? "PASS" : "FAIL";
    return "NOT_VERIFIED";
  }
  if (surface === "deploy_cache") {
    if (expected === "PRUNE") return observed === "PRUNE" ? "PASS" : "FAIL";
    if (expected === "PRESENT") return observed === "PRESENT" ? "PASS" : observed === "NOT_VERIFIED" ? "NOT_VERIFIED" : "FAIL";
  }
  if (surface === "dev") {
    if (expected === "PRESENT") return observed === "PRESENT" ? "PASS" : observed === "NOT_VERIFIED" ? "NOT_VERIFIED" : "FAIL";
    if (expected === "ABSENT") return observed === "ABSENT" ? "PASS" : observed === "NOT_VERIFIED" ? "NOT_VERIFIED" : "FAIL";
    if (expected === "DEV_ONLY") return observed === "DEV_ONLY" ? "PASS" : "FAIL";
    return "NOT_VERIFIED";
  }
  if (expected === "ABSENT") return observed === "ABSENT" ? "PASS" : "FAIL";
  if (expected === "PRESENT") {
    if (buildFailed) return "NOT_VERIFIED";
    return observed === "PRESENT" ? "PASS" : "FAIL";
  }
  return "NOT_VERIFIED";
}

const out = [["outcome_id", "fixture_id", "classification", "expected", "surface", "observed", "verdict", "detail", "evidence"]];
for (const r of rows) {
  const [outcome_id, fixture_id, classification, expected, surface, detail] = r;
  let observed;
  if (FAMILY === "sentinel") observed = observeSentinel(surface);
  else if (FAMILY === "secret") observed = observeNegative(surface);
  else observed = observe(surface);
  const v = verdict(classification, expected, surface, observed);
  const evidence = surface === "dev" ? (DEV_DETAIL || "dev-probe")
    : BUILD_EXIT === 0 ? (ENTRY_HTML_PATH || "dist") : `logs/${path.basename(BUILD_LOG)}`;
  out.push([outcome_id, fixture_id, classification, expected, surface, observed, v, detail ?? "", evidence]);
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, out.map((r) => r.join("\t")).join("\n") + "\n");
const counts = out.slice(1).reduce((a, r) => { a[r[6]] = (a[r[6]] || 0) + 1; return a; }, {});
console.log(JSON.stringify({ out: OUT, rows: out.length - 1, counts }));
