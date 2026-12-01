#!/usr/bin/env node
// SP-02 outcome checker. Reads the frozen SP-02 outcome table, evaluates each
// (fixture, surface) against one candidate build, and writes an outcome TSV.
//
// Verdict rules (documented in README):
//  - build/deploy_cache ERROR is observable from the build exit code.
//  - When the build fails, expected-ABSENT surfaces are PASS (the artifact is
//    provably absent); expected-PRESENT surfaces are NOT_VERIFIED because the
//    surface could not be produced, except `build` itself which is FAIL.
//  - INCOMPLETE expectation is never PASS.
//  - CANDIDATE_PROBE rows are recorded, never judged as acceptance.
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
function opt(n) { const i = args.indexOf(n); if (i === -1) throw new Error(`missing ${n}`); return args[i + 1]; }
const OUTCOMES = path.resolve(opt("--outcomes"));
const FIXTURE_IDS = new Set(opt("--fixture-ids").split(",").filter(Boolean));
const DIST = path.resolve(opt("--dist"));
const BUILD_EXIT = Number(opt("--build-exit"));
const BUILD_LOG = path.resolve(opt("--build-log"));
const OUT = path.resolve(opt("--out"));
const SLUG = opt("--slug");
const KIND = opt("--kind"); // post | page | none
const TITLE = opt("--title");
const LOCALE = opt("--locale");
const DEFAULT_LOCALE = opt("--default-locale");

const rows = fs.readFileSync(OUTCOMES, "utf8").trim().split("\n").slice(1)
  .map((l) => l.split("\t"))
  .filter((r) => FIXTURE_IDS.has(r[1]));

function exists(p) { try { return fs.statSync(p).isFile(); } catch { return false; } }
function read(p) { try { return fs.readFileSync(p, "utf8"); } catch { return ""; } }
function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, acc);
    else if (e.isFile()) acc.push(p);
  }
  return acc;
}
const FILES = BUILD_EXIT === 0 ? walk(DIST) : [];
const rels = FILES.map((f) => path.relative(DIST, f).replaceAll("\\", "/"));
const htmlFiles = FILES.filter((f) => f.endsWith(".html"));
const allHtml = htmlFiles.map(read).join("\n");

function postHtmlPath() {
  if (KIND === "page") return path.join(DIST, SLUG, "index.html");
  const prefix = LOCALE && LOCALE !== DEFAULT_LOCALE ? `${LOCALE}/` : "";
  return path.join(DIST, `${prefix}posts`, SLUG, "index.html");
}
function postHtml() { return read(postHtmlPath()); }

function surfaceObserved(surface) {
  const ph = postHtml();
  switch (surface) {
    case "build": return BUILD_EXIT === 0 ? "PRESENT" : "ERROR";
    case "deploy_cache": return BUILD_EXIT === 0 ? "PRESENT" : "ERROR";
    case "html": return exists(postHtmlPath()) && ph.includes(TITLE) ? "PRESENT" : "ABSENT";
    case "dev": return BUILD_EXIT === 0 ? "NOT_VERIFIED" : "ABSENT";
    case "list": return htmlFiles.some((f) => f !== postHtmlPath() && read(f).includes(TITLE)) ? "PRESENT" : "ABSENT";
    case "taxonomy": return htmlFiles.some((f) => f.includes(`${path.sep}tags${path.sep}`) && read(f).includes(TITLE)) ? "PRESENT" : "ABSENT";
    case "related": return /rel="related"|Related posts/i.test(ph) ? "PRESENT" : "ABSENT";
    case "sitemap": return read(path.join(DIST, "sitemap.xml")).includes(SLUG) ? "PRESENT" : "ABSENT";
    case "rss": return read(path.join(DIST, "rss.xml")).includes(TITLE) ? "PRESENT" : "ABSENT";
    case "atom": return read(path.join(DIST, "atom.xml")).includes(TITLE) ? "PRESENT" : "ABSENT";
    case "pagefind": return fs.existsSync(path.join(DIST, "_pagefind")) ? "PRESENT" : "ABSENT";
    case "llms_txt": return read(path.join(DIST, "llms.txt")).includes(TITLE) ? "PRESENT" : "ABSENT";
    case "llms_full": return read(path.join(DIST, "llms-full.txt")).includes(TITLE) ? "PRESENT" : "ABSENT";
    case "mirror": {
      const prefix = LOCALE && LOCALE !== DEFAULT_LOCALE ? `${LOCALE}/` : "";
      return exists(path.join(DIST, `${prefix}posts`, `${SLUG}.md`)) ? "PRESENT" : "ABSENT";
    }
    case "og": return /property="og:/.test(ph) ? "PRESENT" : "ABSENT";
    case "jsonld": return ph.includes("application/ld+json") ? "PRESENT" : "ABSENT";
    case "index_exports": return rels.some((r) => /(^|\/)(index|posts)\.json$/.test(r) && !r.startsWith("_astro/")) ? "PRESENT" : "ABSENT";
    case "assets": return rels.some((r) => /\.(svg|png|jpe?g|webp|gif|pdf|css|js|woff2?)$/i.test(r)) ? "PRESENT" : "ABSENT";
    case "logs_cache": return rels.some((r) => /\.log$|(^|\/)\.astro(\/|$)/.test(r)) ? "PRESENT" : "ABSENT";
    case "npm_tarball": return rels.some((r) => r.endsWith(".tgz")) ? "PRESENT" : "ABSENT";
    default: return "NOT_VERIFIED";
  }
}

function verdict(classification, expected, surface, observed) {
  if (classification === "CANDIDATE_PROBE") return "CANDIDATE_PROBE";
  if (expected === "INCOMPLETE") return "NOT_VERIFIED";
  const buildFailed = BUILD_EXIT !== 0;
  if (surface === "build") return expected === "ERROR" ? (buildFailed ? "PASS" : "FAIL") : (buildFailed ? "FAIL" : "PASS");
  if (surface === "deploy_cache" && expected === "ERROR") return buildFailed ? "PASS" : "FAIL";
  if (expected === "ABSENT") return observed === "ABSENT" ? "PASS" : "FAIL";
  if (buildFailed) return "NOT_VERIFIED";
  if (expected === "PRESENT") return observed === "PRESENT" ? "PASS" : "FAIL";
  return "NOT_VERIFIED";
}

const out = [["outcome_id", "fixture_id", "classification", "expected", "surface", "observed", "verdict", "detail", "evidence"]];
for (const r of rows) {
  const [outcome_id, fixture_id, classification, expected, surface, , detail] = r;
  const observed = surfaceObserved(surface);
  const v = verdict(classification, expected, surface, observed);
  const evidence = BUILD_EXIT === 0 ? `dist/${path.relative(DIST, postHtmlPath())}` : `logs/${path.basename(BUILD_LOG)}`;
  out.push([outcome_id, fixture_id, classification, expected, surface, observed, v, detail ?? "", evidence]);
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, out.map((r) => r.join("\t")).join("\n") + "\n");
const counts = out.slice(1).reduce((a, r) => { a[r[6]] = (a[r[6]] || 0) + 1; return a; }, {});
console.log(JSON.stringify({ out: OUT, rows: out.length - 1, counts }));
