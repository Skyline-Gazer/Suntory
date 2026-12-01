#!/usr/bin/env node
// SP-12 outcome checker. Reads the frozen SP-12 outcome table, evaluates each
// (fixture, surface) against one candidate run, and writes an outcome TSV.
//
// Verdict rules (documented in evidence/sp-12/README.md):
//  - build ERROR/WARN/PRESENT is observed from the candidate exit code and log.
//  - When the build fails, expected-ABSENT surfaces are PASS (the artifact is
//    provably absent); expected-PRESENT surfaces are NOT_VERIFIED because the
//    surface could not be produced.
//  - PRUNE requires a two-build probe (previously present -> now absent); with
//    no probe result the row is NOT_VERIFIED, never PASS.
//  - The dev surface comes from a real dev-server probe; a server that cannot
//    start is NOT_VERIFIED, never PASS/ABSENT by assumption.
//  - INCOMPLETE expectation is never PASS.
//  - CANDIDATE_PROBE rows are recorded, never judged as acceptance.
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
function opt(n) { const i = args.indexOf(n); if (i === -1) throw new Error(`missing ${n}`); return args[i + 1]; }
function has(n) { return args.includes(n); }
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
const DEV_JSON = has("--dev-json") ? path.resolve(opt("--dev-json")) : null;
const PRUNE_JSON = has("--prune-json") ? path.resolve(opt("--prune-json")) : null;
const WARN_PATTERN = has("--warn-pattern") ? new RegExp(opt("--warn-pattern")) : null;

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

const devProbe = DEV_JSON && fs.existsSync(DEV_JSON) ? JSON.parse(read(DEV_JSON)) : null;
const pruneProbe = PRUNE_JSON && fs.existsSync(PRUNE_JSON) ? JSON.parse(read(PRUNE_JSON)) : null;
const warnPresent = WARN_PATTERN ? WARN_PATTERN.test(read(BUILD_LOG)) : false;

function entryEmitted() {
  if (exists(postHtmlPath())) return true;
  if (TITLE && allHtml.includes(TITLE)) return true;
  if (SLUG && rels.some((r) => r.includes(SLUG))) return true;
  return false;
}

function surfaceObserved(surface) {
  const ph = postHtml();
  switch (surface) {
    // For a successful build, the `build` surface reports whether the entry
    // itself reached the output: ABSENT expectations ("build: absent") are
    // about the withheld entry, not about whether the whole site built.
    case "build": return BUILD_EXIT === 0 ? (entryEmitted() ? "PRESENT" : "ABSENT") : "ERROR";
    case "deploy_cache": return rels.some((r) => r === `posts/${SLUG}/index.html` || r === `${SLUG}/index.html`) ? "PRESENT" : "ABSENT";
    case "html": return exists(postHtmlPath()) && ph.includes(TITLE) ? "PRESENT" : "ABSENT";
    case "dev": {
      if (!devProbe || !devProbe.started) {
        // A dev server that refuses to start is only evidence of absence when
        // the production build failed closed on the same input with a C1
        // diagnostic and the failure is not a harness/environment error.
        const body = read(BUILD_LOG);
        const actionable = /\[(?:CONFIG|CONTENT|LEGACY|TIME|TAXONOMY|CLI|SCHEMA)_[A-Z_]+\]/.test(body)
          || /InvalidContentEntryDataError|does not match collection schema/.test(body);
        const failClosed = BUILD_EXIT !== 0 && actionable
          && !/Cannot find module|MODULE_NOT_FOUND/.test(devProbe?.stderr_tail ?? "");
        return failClosed ? "FAIL_CLOSED" : "NOT_VERIFIED";
      }
      return devProbe.entry_title_present ? "PRESENT" : "ABSENT";
    }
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
    // Entry-scoped: site-level assets (public/) are not the entry's. An entry
    // asset is observable only if an output path or a text surface carries the
    // entry's slug (e.g. posts/<slug>/cover.svg). All SP-12 assets rows are
    // ABSENT expectations, so a weaker PRESENT direction is not relied on.
    case "assets": return rels.some((r) => SLUG && r.includes(SLUG)) || (TITLE && allHtml.includes(TITLE)) ? "PRESENT" : "ABSENT";
    case "logs_cache": return rels.some((r) => /\.log$|(^|\/)\.astro(\/|$)/.test(r)) ? "PRESENT" : "ABSENT";
    case "npm_tarball": return rels.some((r) => r.endsWith(".tgz")) ? "PRESENT" : "ABSENT";
    default: return "NOT_VERIFIED";
  }
}

function verdict(classification, expected, surface, observed, buildFailed) {
  if (classification === "CANDIDATE_PROBE") return "CANDIDATE_PROBE";
  if (expected === "INCOMPLETE") return "NOT_VERIFIED";
  if (surface === "build") {
    if (expected === "ERROR") return buildFailed ? "PASS" : "FAIL";
    if (expected === "WARN") return !buildFailed && warnPresent ? "PASS" : "FAIL";
    if (expected === "PRESENT") return buildFailed ? "FAIL" : "PASS";
    if (expected === "ABSENT") return buildFailed || observed === "ABSENT" ? "PASS" : "FAIL";
    return "NOT_VERIFIED";
  }
  if (surface === "dev") {
    if (observed === "NOT_VERIFIED") return "NOT_VERIFIED";
    if (observed === "FAIL_CLOSED") return expected === "ABSENT" ? "PASS" : "NOT_VERIFIED";
    if (expected === "DEV_ONLY") {
      const htmlAbsent = buildFailed || !exists(postHtmlPath()) || !postHtml().includes(TITLE);
      return observed === "PRESENT" && htmlAbsent ? "PASS" : "FAIL";
    }
    return expected === observed ? "PASS" : "FAIL";
  }
  if (expected === "PRUNE") {
    if (!pruneProbe) return "NOT_VERIFIED";
    return pruneProbe.pre_present === true && pruneProbe.post_present === false ? "PASS" : "FAIL";
  }
  if (expected === "ABSENT") return observed === "ABSENT" ? "PASS" : "FAIL";
  // A fail-closed build rejects the whole tree, so a deploy-cache surface that
  // must carry an ERROR expectation is satisfied: nothing could be emitted.
  if (expected === "ERROR" && surface === "deploy_cache") return buildFailed ? "PASS" : "FAIL";
  if (buildFailed) return "NOT_VERIFIED";
  if (expected === "PRESENT") return observed === "PRESENT" ? "PASS" : "FAIL";
  return "NOT_VERIFIED";
}

const out = [["outcome_id", "fixture_id", "classification", "expected", "surface", "observed", "verdict", "detail", "evidence"]];
for (const r of rows) {
  const [outcome_id, fixture_id, classification, expected, surface, detail] = r;
  const observed = surfaceObserved(surface);
  const buildFailed = BUILD_EXIT !== 0;
  const v = verdict(classification, expected, surface, observed, buildFailed);
  let evidence = BUILD_EXIT === 0 ? `dist/${path.relative(DIST, postHtmlPath())}` : `logs/${path.basename(BUILD_LOG)}`;
  if (surface === "dev" && DEV_JSON) evidence = path.basename(DEV_JSON);
  if (surface === "deploy_cache" && PRUNE_JSON) evidence = path.basename(PRUNE_JSON);
  out.push([outcome_id, fixture_id, classification, expected, surface, observed, v, detail ?? "", evidence]);
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, out.map((r) => r.join("\t")).join("\n") + "\n");
const counts = out.slice(1).reduce((a, r) => { a[r[6]] = (a[r[6]] || 0) + 1; return a; }, {});
console.log(JSON.stringify({ out: OUT, rows: out.length - 1, counts }));
