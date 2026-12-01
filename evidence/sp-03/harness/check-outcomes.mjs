#!/usr/bin/env node
// SP-03 binding-outcome checks against a built candidate site.
//
// Every check is PASS / FAIL / NOT_VERIFIED. A check that cannot run is never
// PASS. `mode` is BINDING for the frozen fixture run and DIAGNOSTIC for the
// `--register-free` probe (which exists only to observe SP-03 locale behaviour
// when the SP-04 free-tag construct blocks the build; diagnostic rows never
// decide the gate).
//
// Usage: node check-outcomes.mjs --site NAME --dist DIR --build-exit N --log FILE \
//          --out TSV [--mode BINDING|DIAGNOSTIC] [--peer-dist DIR] [--matrix FILE]
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
function opt(name, fallback) {
  const i = args.indexOf(name);
  return i === -1 ? fallback : args[i + 1];
}
const SITE = opt("--site");
const DIST = path.resolve(opt("--dist"));
const BUILD_EXIT = Number(opt("--build-exit", "1"));
const LOG = opt("--log", "/dev/null");
const OUT = path.resolve(opt("--out"));
const MODE = opt("--mode", "BINDING");
const PEER = opt("--peer-dist") ? path.resolve(opt("--peer-dist")) : null;
const MATRIX = opt("--matrix", null);

const rows = [];
function row(outcome, fixture, surface, expectation, observed, verdict, detail, evidence) {
  rows.push([outcome, fixture, surface, expectation, observed, verdict, detail, evidence, MODE]);
}
const clean = (s) => String(s ?? "-").replace(/[\t\n]/g, " ");

const file = (rel) => {
  try { return fs.readFileSync(path.join(DIST, rel), "utf8"); } catch { return null; }
};
const exists = (rel) => fs.existsSync(path.join(DIST, rel));
const logText = (() => { try { return fs.readFileSync(LOG, "utf8"); } catch { return ""; } })();
function diagnosticCode(text) {
  const codes = [...text.matchAll(/\[((?:CONFIG|CONTENT|TAXONOMY|IDENTITY|CLI|TIME)_[A-Z_]+)\]/g)].map((m) => m[1]);
  return codes[0] ?? "unknown";
}
const htmlFiles = [];
function walkHtml(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtml(abs);
    else if (entry.name.endsWith(".html")) htmlFiles.push(path.relative(DIST, abs).replaceAll("\\", "/"));
  }
}
walkHtml(DIST);

function langOf(rel) {
  const html = file(rel);
  if (html === null) return null;
  const m = /<html[^>]*\blang="([^"]*)"/i.exec(html);
  return m ? m[1] : null;
}
function alternatesOf(rel) {
  const html = file(rel);
  if (html === null) return null;
  return [...html.matchAll(/<link[^>]*rel="alternate"[^>]*hreflang="([^"]*)"[^>]*href="([^"]*)"/gi)].map((m) => ({ hreflang: m[1], href: m[2] }));
}
function titleOf(rel) {
  const html = file(rel);
  if (html === null) return null;
  const m = /<title>([^<]*)<\/title>/i.exec(html);
  return m ? m[1] : null;
}
function topDirs() {
  if (!fs.existsSync(DIST)) return [];
  return fs.readdirSync(DIST, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
}
function sitemapOf(rel) { return file(rel) ?? ""; }

// --- OUT-0326 / OUT-0327 : single-language site ---------------------------
if (SITE === "single-en") {
  if (BUILD_EXIT !== 0) {
    const cause = diagnosticCode(logText);
    row("OUT-0326", "FX-LANG-SINGLE", "build", "PRESENT", "ERROR", "FAIL",
      `astro build exited ${BUILD_EXIT} (diagnostic ${cause}); the single-language site does not build`, "logs/30-build-single-en.log");
    row("OUT-0327", "FX-LANG-SINGLE", "html", "PRESENT", "ABSENT", "NOT_VERIFIED",
      "no dist: the build failed, so no HTML surface exists to inspect", "logs/30-build-single-en.log");
  } else {
    row("OUT-0326", "FX-LANG-SINGLE", "build", "PRESENT", "PRESENT", "PASS",
      `astro build exit=0; ${htmlFiles.length} HTML files without any mandatory locale directory`, "logs/30-build-single-en.log");
    const hasHome = exists("index.html");
    const hasPost = exists("posts/hello-world/index.html");
    const localeDirs = topDirs().filter((d) => /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/.test(d));
    const extraLocaleJs = htmlFiles.some((rel) => /locale-switch|data-locale|switchLocale/i.test(file(rel) ?? ""));
    const langs = [...new Set(htmlFiles.map(langOf))];
    const ok = hasHome && hasPost && localeDirs.length === 0 && !extraLocaleJs && langs.length === 1 && langs[0] === "en";
    row("OUT-0327", "FX-LANG-SINGLE", "html", "PRESENT", ok ? "PRESENT" : "ABSENT", ok ? "PASS" : "FAIL",
      `home=${hasHome} post=${hasPost} top-level non-content dirs=[${localeDirs.join(",")}] locale-switch-JS=${extraLocaleJs} html-lang=[${langs.join(",")}]`,
      "inventories/single-en-dist-files.txt");
  }
}

// --- OUT-0328 / OUT-0331 / OUT-0332 / OUT-0333 : multi en(default)+ja ----
if (SITE === "multi-en-ja") {
  if (BUILD_EXIT !== 0) {
    const cause = diagnosticCode(logText);
    for (const [o, f, s, e] of [
      ["OUT-0328", "FX-LANG-MULTI-PREFIX", "html", "PRESENT"],
      ["OUT-0331", "FX-LANG-PARTIAL", "html", "PRESENT"],
      ["OUT-0332", "FX-LANG-PARTIAL", "sitemap", "ABSENT"],
      ["OUT-0333", "FX-LANG-ORPHAN", "html", "PRESENT"],
    ]) {
      row(o, f, s, e, "ABSENT", "NOT_VERIFIED", `astro build exited ${BUILD_EXIT} (diagnostic ${cause}); the required site does not build, so the surface cannot be observed`, "logs/30-build-multi-en-ja.log");
    }
  } else {
    const enLang = langOf("posts/hello-world/index.html");
    const jaLang = langOf("ja/posts/hello-world/index.html");
    const noEnPrefix = !topDirs().includes("en");
    const ok328 = enLang === "en" && jaLang === "ja" && noEnPrefix;
    row("OUT-0328", "FX-LANG-MULTI-PREFIX", "html", "PRESENT", ok328 ? "PRESENT" : "ABSENT", ok328 ? "PASS" : "FAIL",
      `en page=/posts/hello-world/ lang=${enLang}; ja page=/ja/posts/hello-world/ lang=${jaLang}; /en/ prefix present=${!noEnPrefix}`,
      "inventories/multi-en-ja-dist-files.txt");

    const noJaEnOnly = !exists("ja/posts/en-only/index.html");
    const enOnlyAlts = alternatesOf("posts/en-only/index.html") ?? [];
    const enOnlyNoJaAlt = !enOnlyAlts.some((a) => a.hreflang === "ja");
    const ok331 = noJaEnOnly && enOnlyNoJaAlt && exists("posts/en-only/index.html");
    row("OUT-0331", "FX-LANG-PARTIAL", "html", "PRESENT", ok331 ? "PRESENT" : "ABSENT", ok331 ? "PASS" : "FAIL",
      `en-only page present=${exists("posts/en-only/index.html")}; synthetic /ja/posts/en-only/=${!noJaEnOnly}; ja hreflang on en-only=${!enOnlyNoJaAlt}`,
      "dist/posts/en-only/index.html");

    const sm = sitemapOf("sitemap.xml");
    const fakeJaUrl = /<loc>[^<]*\/ja\/posts\/en-only\/<\/loc>/.test(sm);
    const enOnlyEntry = /<url><loc>([^<]*\/posts\/en-only\/)<\/loc>([\s\S]*?)<\/url>/.exec(sm);
    const fakeJaAlt = enOnlyEntry ? /hreflang="ja"/.test(enOnlyEntry[2]) : false;
    const ok332 = !fakeJaUrl && !fakeJaAlt && !exists("ja/posts/en-only/index.html");
    row("OUT-0332", "FX-LANG-PARTIAL", "sitemap", "ABSENT", ok332 ? "ABSENT" : "PRESENT", ok332 ? "PASS" : "FAIL",
      `sitemap /ja/posts/en-only/ url=${fakeJaUrl}; ja hreflang on en-only entry=${fakeJaAlt}; 404 route absent=${!exists("ja/posts/en-only/index.html")}`,
      "dist/sitemap.xml");

    const orphanJa = exists("ja/posts/ja-orphan/index.html");
    const noEnOrphan = !exists("posts/ja-orphan/index.html");
    const orphanAlts = alternatesOf("ja/posts/ja-orphan/index.html") ?? [];
    const noEnAlt = !orphanAlts.some((a) => a.hreflang === "en");
    const ok333 = orphanJa && noEnOrphan && noEnAlt;
    row("OUT-0333", "FX-LANG-ORPHAN", "html", "PRESENT", ok333 ? "PRESENT" : "ABSENT", ok333 ? "PASS" : "FAIL",
      `ja orphan page=${orphanJa}; synthetic /posts/ja-orphan/=${!noEnOrphan}; en hreflang on orphan=${!noEnAlt}`,
      "dist/ja/posts/ja-orphan/index.html");
  }
}

// --- OUT-0329 / OUT-0330 : default ja -------------------------------------
if (SITE === "multi-default-ja") {
  if (BUILD_EXIT !== 0) {
    const cause = diagnosticCode(logText);
    row("OUT-0329", "FX-LANG-DEFAULT-JA", "html", "PRESENT", "ABSENT", "NOT_VERIFIED", `astro build exited ${BUILD_EXIT} (diagnostic ${cause}); the required site does not build`, "logs/30-build-multi-default-ja.log");
    row("OUT-0330", "FX-LANG-DEFAULT-JA", "sitemap", "PRESENT", "ABSENT", "NOT_VERIFIED", `astro build exited ${BUILD_EXIT} (diagnostic ${cause}); the required site does not build`, "logs/30-build-multi-default-ja.log");
  } else {
    const jaLang = langOf("posts/hello-world/index.html");
    const enLang = langOf("en/posts/hello-world/index.html");
    const jaBody = /こんにちは|日本語/.test(file("posts/hello-world/index.html") ?? "");
    const noJaPrefix = !topDirs().includes("ja");
    const ok329 = jaLang === "ja" && enLang === "en" && jaBody && noJaPrefix;
    row("OUT-0329", "FX-LANG-DEFAULT-JA", "html", "PRESENT", ok329 ? "PRESENT" : "ABSENT", ok329 ? "PASS" : "FAIL",
      `default page=/posts/hello-world/ lang=${jaLang} ja-body=${jaBody}; en page=/en/posts/hello-world/ lang=${enLang}; /ja/ prefix present=${!noJaPrefix}`,
      "inventories/multi-default-ja-dist-files.txt");

    const rootSm = sitemapOf("sitemap.xml");
    const enSm = sitemapOf("en/sitemap.xml");
    const hasUnprefixedJa = /<loc>[^<]*\/posts\/hello-world\/<\/loc>/.test(rootSm);
    const hasPrefixedEn = /<loc>[^<]*\/en\/posts\/hello-world\/<\/loc>/.test(enSm);
    const peerRoot = PEER ? (() => { try { return fs.readFileSync(path.join(PEER, "sitemap.xml"), "utf8"); } catch { return ""; } })() : "";
    const peerJa = PEER ? (() => { try { return fs.readFileSync(path.join(PEER, "ja/sitemap.xml"), "utf8"); } catch { return ""; } })() : "";
    const peerHasUnprefixedEn = /<loc>[^<]*\/posts\/hello-world\/<\/loc>/.test(peerRoot);
    const peerHasPrefixedJa = /<loc>[^<]*\/ja\/posts\/hello-world\/<\/loc>/.test(peerJa);
    const redirectStub = htmlFiles.some((rel) => /http-equiv=["']refresh["']|window\.location\.(replace|assign|href)\s*=/i.test(file(rel) ?? ""));
    const redirectFile = exists("_redirects") || exists("vercel.json") || exists("netlify.toml");
    const ok330 = hasUnprefixedJa && hasPrefixedEn && peerHasUnprefixedEn && peerHasPrefixedJa && !redirectStub && !redirectFile;
    row("OUT-0330", "FX-LANG-DEFAULT-JA", "sitemap", "PRESENT", ok330 ? "PRESENT" : "ABSENT", ok330 ? "PASS" : "FAIL",
      `default-ja root sitemap unprefixed-ja=${hasUnprefixedJa} en sitemap prefixed-en=${hasPrefixedEn}; default-en peer root unprefixed-en=${peerHasUnprefixedEn} ja sitemap prefixed-ja=${peerHasPrefixedJa}; redirect stub=${redirectStub} redirect file=${redirectFile}`,
      "dist/sitemap.xml,dist/en/sitemap.xml");
  }
}

// --- OUT-0334 : cross-locale same slug ------------------------------------
if (SITE === "neg-cross-locale-slug") {
  if (BUILD_EXIT !== 0) {
    row("OUT-0334", "FX-LANG-CROSS-SLUG", "build", "PRESENT", "ERROR", "FAIL", `astro build exited ${BUILD_EXIT}; distinct pages with the same slug across locales were rejected`, "logs/30-build-neg-cross-locale-slug.log");
  } else {
    const en = exists("posts/cross/index.html");
    const ja = exists("ja/posts/cross/index.html");
    const enTitle = titleOf("posts/cross/index.html");
    const jaTitle = titleOf("ja/posts/cross/index.html");
    const distinct = enTitle !== null && jaTitle !== null && enTitle !== jaTitle;
    const ok = en && ja && distinct;
    row("OUT-0334", "FX-LANG-CROSS-SLUG", "build", "PRESENT", ok ? "PRESENT" : "ABSENT", ok ? "PASS" : "FAIL",
      `build exit=0; /posts/cross/=${en} title=${clean(enTitle)}; /ja/posts/cross/=${ja} title=${clean(jaTitle)}; distinct=${distinct}`,
      "inventories/neg-cross-locale-slug-dist-files.txt");
  }
}

// --- OUT-0337 / OUT-0338 : config errors ----------------------------------
if (SITE === "diag-duplicate-locale" || SITE === "diag-uppercase-locale") {
  const isDup = SITE === "diag-duplicate-locale";
  const outcome = isDup ? "OUT-0337" : "OUT-0338";
  const fixture = isDup ? "FX-CFG-DUP-LOCALE" : "FX-CFG-UPPER-LOCALE";
  const code = isDup ? "CONFIG_LOCALE_DUPLICATE" : "CONFIG_LOCALE_TAG";
  const codeSeen = logText.includes(code);
  const ok = BUILD_EXIT !== 0 && codeSeen;
  row(outcome, fixture, "build", "ERROR", ok ? "ERROR" : "PRESENT", ok ? "PASS" : "FAIL",
    `astro build exit=${BUILD_EXIT}; diagnostic ${code} present=${codeSeen}${codeSeen ? "" : ` (log: ${clean(logText.split("\n").filter(Boolean).slice(-1)[0])})`}`,
    `logs/30-build-${SITE}.log`);
}

// --- OUT-0354 / OUT-0496 : pagefind CJK isolation -------------------------
if (SITE === "cjk-zh-ja") {
  const hasIndex = exists("_pagefind/pagefind.js") || exists("_pagefind");
  const queries = MATRIX && fs.existsSync(MATRIX)
    ? fs.readFileSync(MATRIX, "utf8").split(/\r?\n/).filter((l) => l && !l.startsWith("query_id")).length
    : 0;
  if (!hasIndex) {
    row("OUT-0354", "FX-CJK", "pagefind", "PRESENT", "ABSENT", "FAIL",
      "no dist/_pagefind index: candidate C1 emits no search index, so no CJK query can return locale-scoped hits", "logs/30-build-cjk-zh-ja.log");
    row("OUT-0496", "FX-MATRIX-SEARCH-QUERIES", "pagefind", "PRESENT", "ABSENT", "FAIL",
      `frozen query matrix present and parsed (${queries} queries) but there is no candidate pagefind index to consume it against`, "frozen-rows/search-queries.tsv");
  } else {
    row("OUT-0354", "FX-CJK", "pagefind", "PRESENT", "PRESENT", "NOT_VERIFIED",
      "a _pagefind index exists but this harness has no query runner bound to it; isolation not proven", "dist/_pagefind");
    row("OUT-0496", "FX-MATRIX-SEARCH-QUERIES", "pagefind", "PRESENT", "PRESENT", "NOT_VERIFIED",
      `frozen query matrix present and parsed (${queries} queries) but isolation not proven`, "frozen-rows/search-queries.tsv");
  }
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, "outcome_id\tfixture_id\tsurface\texpectation\tobserved\tverdict\tdetail\tevidence\tmode\n" +
  rows.map((r) => r.map(clean).join("\t")).join("\n") + "\n");
console.log(`${SITE} ${MODE}: ${rows.length} outcomes -> ${path.relative(process.cwd(), OUT)}`);
for (const r of rows) console.log(`  ${r[5]}\t${r[0]}\t${r[2]}\t${r[3]}\t${r[4]}`);
