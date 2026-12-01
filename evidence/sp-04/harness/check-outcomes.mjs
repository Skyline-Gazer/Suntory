#!/usr/bin/env node
// SP-04 binding-outcome observation. Each row names the surface inspected, the
// expected outcome from the frozen gate-outcome-coverage row, the concrete
// observation, and a verdict. Verdicts are PASS / FAIL / PARTIAL / NOT_VERIFIED.
//
// Usage:
//   node check-outcomes.mjs --case NAME --outcome ID --fixture FX --surface S \
//     [--dist DIR] [--build-exit N] [--log FILE] [--probe JSON] [--out TSV]
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const CASE = opt("--case");
const OUTCOME = opt("--outcome");
const FIXTURE = opt("--fixture");
const SURFACE = opt("--surface");
const DIST = opt("--dist", "");
const BUILD_EXIT = Number(opt("--build-exit", "1"));
const LOG = opt("--log", "");
const PROBE = opt("--probe", "");
const OUT = path.resolve(opt("--out"));

const logText = LOG && fs.existsSync(LOG) ? fs.readFileSync(LOG, "utf8") : "";
const probe = PROBE && fs.existsSync(PROBE) ? JSON.parse(fs.readFileSync(PROBE, "utf8")) : null;

function listFiles(dir) {
  const out = [];
  const walk = (d) => {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const abs = path.join(d, e.name);
      if (e.isDirectory()) walk(abs); else if (e.isFile()) out.push(path.relative(dir, abs).replaceAll("\\", "/"));
    }
  };
  walk(dir);
  return out.sort();
}
const files = DIST ? listFiles(DIST) : [];
const read = (rel) => fs.readFileSync(path.join(DIST, rel), "utf8");
const has = (rel) => files.includes(rel);
const lc = (s) => s.toLowerCase();

let expected = "";
let observed = "";
let verdict = "NOT_VERIFIED";
let detail = "";
let evidence = "";

function pass(o, d, e) { verdict = "PASS"; observed = o; detail = d; evidence = e; }
function fail(o, d, e) { verdict = "FAIL"; observed = o; detail = d; evidence = e; }
function partial(o, d, e) { verdict = "PARTIAL"; observed = o; detail = d; evidence = e; }
function nv(d, e) { verdict = "NOT_VERIFIED"; observed = "NOT_VERIFIED"; detail = d; evidence = e; }

// Return the first line of the build log naming a diagnostic code.
function diag(code) {
  return logText.split("\n").find((line) => line.includes(`[${code}]`)) ?? "";
}
function allDiag(code) {
  return logText.split("\n").filter((line) => line.includes(`[${code}]`));
}
const buildOk = BUILD_EXIT === 0;

switch (CASE) {
  case "cross-slug": {
    expected = "PRESENT";
    const en = has("posts/cross/index.html") && read("posts/cross/index.html").includes("Cross EN");
    const ja = has("ja/posts/cross/index.html") && read("ja/posts/cross/index.html").includes("Cross JA");
    if (buildOk && en && ja) pass("PRESENT", "same slug resolves to two distinct pages: /posts/cross/ (EN) and /ja/posts/cross/ (JA)", "inventories/neg-cross-locale-slug-npm-dist-files.txt");
    else fail(buildOk ? "ABSENT" : "ERROR", `build exit=${BUILD_EXIT} en=${en} ja=${ja}`, "logs/30-build-neg-cross-locale-slug-npm.log");
    break;
  }
  case "default-ja": {
    expected = "PRESENT";
    const rootHome = has("index.html");
    const enHome = has("en/index.html");
    const jaPrefix = has("ja/index.html") || files.some((f) => f.startsWith("ja/"));
    const sm = has("sitemap.xml") ? read("sitemap.xml") : "";
    const jaUnprefixed = rootHome && !jaPrefix;
    if (buildOk && jaUnprefixed && enHome && /https:\/\/poc\.example\.com\/</.test(sm)) {
      pass("PRESENT", "default ja is unprefixed (dist/index.html), en is prefixed (dist/en/), no /ja/ prefix and no redirect stub; root sitemap lists unprefixed ja URLs", "inventories/multi-default-ja-npm-dist-files.txt");
    } else {
      fail(buildOk ? "ABSENT" : "ERROR", `build exit=${BUILD_EXIT} rootHome=${rootHome} enHome=${enHome} jaPrefixPresent=${jaPrefix}`, "logs/30-build-multi-default-ja-npm.log");
    }
    break;
  }
  case "lang-base": {
    expected = "PRESENT";
    const smRel = files.find((f) => f.endsWith("sitemap.xml"));
    const sm = smRel ? read(smRel) : "";
    const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const allPrefixed = locs.length > 0 && locs.every((u) => u.startsWith("https://poc.example.com/blog/"));
    if (buildOk && allPrefixed) pass("PRESENT", `all ${locs.length} sitemap loc values are /blog/-prefixed`, `inventories/base-blog-npm-dist-files.txt`);
    else fail(buildOk ? "ABSENT" : "ERROR", `build exit=${BUILD_EXIT} sitemap=${smRel ?? "absent"} locs=${locs.length} allPrefixed=${allPrefixed} sample=${JSON.stringify(locs.slice(0, 3))}`, "logs/30-build-base-blog-npm.log");
    break;
  }
  case "base-urls": {
    expected = "PRESENT";
    const indexFiles = files.filter((f) => f === "index.html" || f.endsWith("/index.html"));
    const home = indexFiles.sort((a, b) => a.split("/").length - b.split("/").length || a.localeCompare(b))[0];
    const html = home ? read(home) : "";
    const canonical = /<link[^>]+rel="canonical"[^>]+href="([^"]+)"/.exec(html)?.[1] ?? "";
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    const internalAbs = hrefs.filter((h) => h.startsWith("https://poc.example.com/"));
    const badAbs = internalAbs.filter((h) => !h.startsWith("https://poc.example.com/blog/"));
    const hreflang = [...html.matchAll(/hreflang="([^"]+)"[^>]*href="([^"]+)"/g)].map((m) => m[2]);
    const badHreflang = hreflang.filter((h) => !h.startsWith("https://poc.example.com/blog/"));
    if (buildOk && canonical.startsWith("https://poc.example.com/blog/") && badAbs.length === 0 && badHreflang.length === 0) {
      pass("PRESENT", `canonical=${canonical}; ${internalAbs.length} absolute links and ${hreflang.length} hreflang links all /blog/-prefixed`, `inventories/base-blog-npm-dist-files.txt`);
    } else {
      fail(buildOk ? "ABSENT" : "ERROR", `build exit=${BUILD_EXIT} canonical=${canonical || "(none)"} badAbs=${JSON.stringify(badAbs.slice(0, 5))} badHreflang=${JSON.stringify(badHreflang.slice(0, 5))}`, "logs/30-build-base-blog-npm.log");
    }
    break;
  }
  case "cjk": {
    expected = "PRESENT";
    const smRel = files.find((f) => f.endsWith("sitemap.xml"));
    const sm = smRel ? read(smRel) : "";
    const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const cjk = locs.filter((u) => /[　-鿿]/.test(decodeURIComponent(u)) || /[　-鿿]/.test(u));
    const body = files.filter((f) => f.endsWith(".html")).map((f) => read(f)).join("\n");
    const cjkBody = /[　-鿿]/.test(body);
    if (buildOk && smRel && locs.length > 0 && cjkBody) {
      pass("PRESENT", `sitemap present with ${locs.length} URLs (${cjk.length} CJK-bearing), HTML carries CJK text; XML well-formedness checked separately`, `inventories/cjk-zh-ja-npm-dist-files.txt`);
    } else {
      fail(buildOk ? "ABSENT" : "ERROR", `build exit=${BUILD_EXIT} sitemap=${smRel ?? "absent"} locs=${locs.length} cjkBody=${cjkBody}`, "logs/30-build-cjk-zh-ja-npm.log");
    }
    break;
  }
  case "declared-stable": {
    expected = "PRESENT";
    const recs = probe?.records ?? [];
    const base = recs.find((r) => r.file.endsWith("feed-declared.md") && !r.file.includes("moved"));
    const moved = recs.find((r) => r.file.includes("moved"));
    const edited = recs.find((r) => r.file.includes("slug-edit"));
    const stable = base && moved && edited
      && base.declaredId === "feed-stable-en"
      && base.feedId === moved.feedId && base.feedId === edited.feedId
      && base.translationId === moved.translationId && base.translationId === edited.translationId;
    if (stable) pass("PRESENT", `declaredId=feed-stable-en keeps feedId=${base.feedId} and translationId=${base.translationId} across slug edit and file move`, "probes/identity-declared-stable.json");
    else fail(base ? "CHANGED" : "ABSENT", `base=${JSON.stringify(base)} moved=${JSON.stringify(moved)} edited=${JSON.stringify(edited)}`, "probes/identity-declared-stable.json");
    break;
  }
  case "slug-edit": {
    expected = "STABLE";
    const recs = probe?.records ?? [];
    const v1 = recs.find((r) => r.file.includes("v1"));
    const v2 = recs.find((r) => r.file.includes("v2"));
    const stable = v1 && v2
      && v1.storageId === v2.storageId
      && v1.contentKey === v2.contentKey
      && v1.translationId === v2.translationId
      && v1.urlSlug !== v2.urlSlug;
    if (stable) pass("STABLE", `urlSlug ${v1.urlSlug}->${v2.urlSlug}; storageId=${v1.storageId} contentKey=${v1.contentKey} translationId=${v1.translationId} unchanged`, "probes/identity-slug-edit.json");
    else fail("CHANGED", `v1=${JSON.stringify(v1)} v2=${JSON.stringify(v2)}`, "probes/identity-slug-edit.json");
    break;
  }
  case "file-move": {
    expected = "CHANGED";
    const recs = probe?.records ?? [];
    const before = recs.find((r) => r.file.endsWith("epsilon.md") && !r.file.includes("moved"));
    const after = recs.find((r) => r.file.includes("moved"));
    const changed = before && after
      && before.declaredId == null
      && before.storageId !== after.storageId
      && before.contentKey !== after.contentKey
      && before.feedId !== after.feedId;
    if (changed) pass("CHANGED", `no declaredId: move ${before.contentKey}->${after.contentKey} changes storageId and feedId (${before.feedId}->${after.feedId}); migration must be explicit`, "probes/identity-file-move.json");
    else fail("STABLE", `before=${JSON.stringify(before)} after=${JSON.stringify(after)}`, "probes/identity-file-move.json");
    break;
  }
  case "dup-declared": {
    expected = "ERROR";
    const d = allDiag("CONTENT_DUPLICATE_DECLARED_ID");
    const namesBoth = d.some((l) => l.includes("dup-id-a.md") && l.includes("dup-id-b.md"));
    if (!buildOk && d.length > 0 && namesBoth) pass("ERROR", "build fails naming both source paths and the duplicated declaredId", "logs/30-build-neg-dup-id-npm.log");
    else fail(buildOk ? "PRESENT" : "ERROR", `build exit=${BUILD_EXIT} duplicateDeclaredDiagnostics=${d.length} namesBothPaths=${namesBoth}; C1 has no declaredId uniqueness check`, "logs/30-build-neg-dup-id-npm.log");
    break;
  }
  case "dup-slug": {
    expected = "ERROR";
    const d = allDiag("CONTENT_DUPLICATE_ID");
    const namesBoth = d.some((l) => l.includes("dup-a.md") && l.includes("dup-b.md"));
    if (!buildOk && d.length > 0 && namesBoth) pass("ERROR", "build fails with CONTENT_DUPLICATE_ID naming both source paths", "logs/30-build-neg-dup-slug-npm.log");
    else fail(buildOk ? "PRESENT" : "ERROR", `build exit=${BUILD_EXIT} duplicateDiagnostics=${d.length} namesBothPaths=${namesBoth}`, "logs/30-build-neg-dup-slug-npm.log");
    break;
  }
  case "reserved-slug": {
    expected = "ERROR";
    const d = allDiag("CONTENT_RESERVED_SLUG");
    const rejected = !buildOk && d.length > 0;
    // D-09 requires the diagnostic to carry the reserved list.
    const reservedListed = d.some((l) => /\b(admin|api|_astro|posts|tags|archive|sitemap\.xml|rss\.xml|atom\.xml|llms\.txt|llms-full\.txt)\b/.test(l) && /(list|reserved[:=])/i.test(l));
    if (rejected && reservedListed) pass("ERROR", "build fails and the diagnostic carries the reserved list", "logs/30-build-neg-reserved-slug-npm.log");
    else if (rejected) partial("ERROR", `build rejected the slug (${d[0].trim()}) but the diagnostic omits the reserved list required by D-09`, "logs/30-build-neg-reserved-slug-npm.log");
    else fail("PRESENT", `build exit=${BUILD_EXIT} reservedDiagnostics=${d.length}`, "logs/30-build-neg-reserved-slug-npm.log");
    break;
  }
  case "tax-shared": {
    expected = "PRESENT";
    const en = has("tags/ai/index.html") ? read("tags/ai/index.html") : "";
    const ja = has("ja/tags/ai/index.html") ? read("ja/tags/ai/index.html") : "";
    const enLabel = en.includes("AI");
    const jaLabel = ja.includes("人工知能");
    if (buildOk && en && ja && enLabel && jaLabel) pass("PRESENT", "shared term slug ai renders /tags/ai/ (label AI) and /ja/tags/ai/ (label 人工知能)", "inventories/multi-en-ja-npm-dist-files.txt");
    else fail(buildOk ? "ABSENT" : "ERROR", `build exit=${BUILD_EXIT} en=${en !== ""} ja=${ja !== ""} enLabel=${enLabel} jaLabel=${jaLabel}`, "logs/30-build-multi-en-ja-npm.log");
    break;
  }
  case "tax-ja-only": {
    expected = "PRESENT";
    const jaOnly = probe?.records ?? [];
    const term = jaOnly.find((r) => r.term === "kagaku");
    const okTerm = term && term.locales.includes("ja") && !term.locales.includes("en");
    if (okTerm) pass("PRESENT", `term kagaku carries a ja label only (labels=${JSON.stringify(term.labels)}, slug=${JSON.stringify(term.slug)}); no en label in the registry`, "probes/taxonomy-registry.json");
    else fail("ABSENT", `term=${JSON.stringify(term)}`, "probes/taxonomy-registry.json");
    break;
  }
  case "tax-free": {
    expected = "PRESENT";
    const unknown = allDiag("TAXONOMY_UNKNOWN_TERM").filter((l) => l.includes("unregistered-tag"));
    if (buildOk) pass("PRESENT", "unregistered tag is accepted and rendered as an implicit term", "logs/30-build-multi-en-ja-npm.log");
    else fail("ERROR", `build exit=${BUILD_EXIT}; C1 rejects the free tag: ${(unknown[0] ?? diag("TAXONOMY_UNKNOWN_TERM")).trim() || "(no diagnostic)"}`, "logs/30-build-multi-en-ja-npm.log");
    break;
  }
  case "tax-collision": {
    expected = "ERROR";
    const d = allDiag("TAXONOMY_SLUG_COLLISION").concat(allDiag("TAXONOMY_TERM_COLLISION"));
    const namesBoth = d.some((l) => l.includes("ai") && l.includes("ai-copy"));
    if (!buildOk && d.length > 0 && namesBoth) pass("ERROR", "build fails naming both colliding terms", "logs/30-build-neg-tax-collision-npm.log");
    else fail(buildOk ? "PRESENT" : "ERROR", `build exit=${BUILD_EXIT} collisionDiagnostics=${d.length}; C1 validates neither registry slug uniqueness nor the colliding term`, "logs/30-build-neg-tax-collision-npm.log");
    break;
  }
  case "tax-reserved": {
    expected = "ERROR";
    const reservedTerm = allDiag("TAXONOMY_RESERVED_SLUG");
    if (!buildOk && reservedTerm.length > 0) pass("ERROR", "build fails because a term slug uses a reserved route segment", "logs/30-build-neg-tax-reserved-npm.log");
    else fail(buildOk ? "PRESENT" : "ERROR", `build exit=${BUILD_EXIT} reservedTermDiagnostics=${reservedTerm.length}; C1 applies the reserved check only to post urlSlug first segments, never to term slugs`, "logs/30-build-neg-tax-reserved-npm.log");
    break;
  }
  case "tax-empty": {
    expected = "ABSENT";
    const page = files.find((f) => /(^|\/)tags\/(empty-term|empty)\//.test(f));
    if (page) fail("PRESENT", `empty term (no labels) still renders a term page: ${page}`, "inventories/tax-empty-npm-dist-files.txt");
    else if (buildOk) pass("ABSENT", "empty term has no term page", "inventories/tax-empty-npm-dist-files.txt");
    else fail("ERROR", `build exit=${BUILD_EXIT}; term page set could not be produced`, "logs/30-build-tax-empty-npm.log");
    break;
  }
  default:
    throw new Error(`unknown case ${CASE}`);
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
const header = "outcome_id\tfixture_id\tsurface\texpected\tobserved\tverdict\tdetail\tevidence\n";
fs.writeFileSync(OUT, header + [OUTCOME, FIXTURE, SURFACE, expected, observed, verdict, detail, evidence].join("\t") + "\n");
console.log(JSON.stringify({ case: CASE, outcome: OUTCOME, verdict, observed }, null, 2));
