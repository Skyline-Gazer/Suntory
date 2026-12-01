#!/usr/bin/env node
// SP-06 MANDATORY_EXECUTION_INPUT probes (EXE-008..EXE-012).
// Records per-locale export surfaces, base-aware links, and transition export
// membership. Observed values come only from the built dist of the named site.
//
// Usage:
//   node check-execution-inputs.mjs --exe EXE-008 --dist DIR --build-exit N --log F --out TSV
//   node check-execution-inputs.mjs --exe EXE-009 --dist DIR --build-exit N --log F --out TSV
//   node check-execution-inputs.mjs --exe EXE-010 --dist DIR --build-exit N --log F --out TSV --expect a,b --forbid c
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i === -1 ? d : args[i + 1]; };
const EXE = opt("--exe");
const DIST = path.resolve(opt("--dist"));
const BUILD_EXIT = Number(opt("--build-exit", "1"));
const LOG = opt("--log", "/dev/null");
const OUT = path.resolve(opt("--out"));
const EXPECT = (opt("--expect", "") || "").split(",").filter(Boolean);
const FORBID = (opt("--forbid", "") || "").split(",").filter(Boolean);

const read = (rel) => { try { return fs.readFileSync(path.join(DIST, rel), "utf8"); } catch { return null; } };
const exists = (rel) => fs.existsSync(path.join(DIST, rel));
const files = [];
(function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, e.name);
    if (e.isDirectory()) walk(abs);
    else files.push(path.relative(DIST, abs).replaceAll("\\", "/"));
  }
})(DIST);
const logText = fs.existsSync(LOG) ? fs.readFileSync(LOG, "utf8") : "";
const code = (/\[((?:CONFIG|CONTENT|TAXONOMY|IDENTITY|CLI|TIME|LEGACY)_[A-Z_]+)\]/.exec(logText) ?? [null, "unknown"])[1];
const clean = (s) => String(s ?? "-").replace(/[\t\n]/g, " ");
const rows = [];
const add = (id, fixture, requirement, observed, verdict, detail, evidence) =>
  rows.push([id, fixture, requirement, observed, verdict, clean(detail), evidence]);

const links = (text) => [...(text ?? "").matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
const mirrorFiles = (locales, all) => all.filter((f) => /\.md$/.test(f) && /^posts\//.test(f) && f !== "README.md");

if (EXE === "EXE-008") {
  const requirement = "build every configured locale and record per-locale export surfaces";
  if (BUILD_EXIT !== 0) {
    add(EXE, "FX-LANG-MULTI-PREFIX", requirement, "ERROR", "FAIL",
      `required site did not build (exit=${BUILD_EXIT}, diagnostic ${code}); no per-locale export surface exists`, `logs/30-build-multi-en-ja.log`);
  } else {
    for (const locale of ["en", "ja"]) {
      const pre = locale === "en" ? "" : `${locale}/`;
      const llms = read(`${pre}llms.txt`);
      const full = read(`${pre}llms-full.txt`);
      const sitemap = read(`${pre}sitemap.xml`);
      const rss = read(`${pre}rss.xml`);
      const atom = read(`${pre}atom.xml`);
      const mirrors = files.filter((f) => f.startsWith(`${pre}posts/`) && f.endsWith(".md"));
      const wrongLocaleLinks = links(llms).filter((u) => {
        let p; try { p = new URL(u).pathname; } catch { return false; }
        return locale === "en" ? p.startsWith("/ja/") : !p.startsWith("/ja/");
      });
      const leaksOtherLocale = wrongLocaleLinks.length > 0;
      const ok = llms !== null && full !== null && sitemap !== null && rss !== null && atom !== null && !leaksOtherLocale;
      add(EXE, "FX-LANG-MULTI-PREFIX", `${requirement} [${locale}]`, ok ? "PRESENT" : "ABSENT", ok ? "PASS" : "FAIL",
        `locale=${locale} llms.txt=${llms !== null} llms-full.txt=${full !== null} sitemap.xml=${sitemap !== null} rss.xml=${rss !== null} atom.xml=${atom !== null} mirrors=${mirrors.length} crossLocaleLinks=${leaksOtherLocale}`,
        "inventories/multi-en-ja-diag-dist-files.txt");
      add(EXE, "FX-LANG-MULTI-PREFIX", `record ${locale} llms.txt membership`, "RECORDED", "PASS",
        `locale=${locale} links=[${links(llms).join(" ")}]`, `dist/${pre}llms.txt`);
    }
  }
}

if (EXE === "EXE-009") {
  const requirement = "record base-aware canonical, feed, sitemap and mirror links";
  if (BUILD_EXIT !== 0) {
    add(EXE, "FX-BASE-URLS", requirement, "ERROR", "FAIL",
      `required site did not build (exit=${BUILD_EXIT}, diagnostic ${code}); no base-aware surface exists`, `logs/30-build-base-blog.log`);
  } else {
    const page = read("posts/hello-world/index.html") ?? "";
    const canonical = /<link[^>]+rel="canonical"[^>]+href="([^"]+)"/i.exec(page)?.[1] ?? "none";
    const sitemap = read("sitemap.xml") ?? "";
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const rss = read("rss.xml") ?? "";
    const rssLinks = [...rss.matchAll(/<(?:link|atom:link)[^>]*(?:href="([^"]+)"|>([^<]+)<)/g)].map((m) => m[1] ?? m[2]);
    const llms = read("llms.txt") ?? "";
    const baseLess = [
      ...locs.filter((u) => !u.startsWith("https://poc.example.com/blog/")),
      ...links(llms).filter((u) => !u.startsWith("https://poc.example.com/blog/")),
      ...rssLinks.filter((u) => /^https?:\/\//.test(u) && !u.startsWith("https://poc.example.com/blog/")),
    ];
    const canonicalOk = canonical.startsWith("https://poc.example.com/blog/posts/hello-world/");
    const mirror = read("posts/hello-world.md");
    const ok = canonicalOk && locs.length > 0 && baseLess.length === 0 && mirror !== null;
    add(EXE, "FX-BASE-URLS", requirement, ok ? "PRESENT" : "ABSENT", ok ? "PASS" : "FAIL",
      `canonical=${canonical} sitemapLocs=${locs.length} baseLessUrls=${baseLess.length} llmsLinks=${links(llms).length} mirrorArtifact=${mirror !== null}`,
      "inventories/base-blog-diag-dist-files.txt");
    add(EXE, "FX-BASE-URLS", "record base-aware link inventory", "RECORDED", "PASS",
      `sitemapFirst=${locs[0] ?? "none"} llmsFirst=${links(llms)[0] ?? "none"} rssSelf=${rssLinks[0] ?? "none"}`, "dist/sitemap.xml,dist/llms.txt,dist/rss.xml");
  }
}

if (["EXE-010", "EXE-011", "EXE-012"].includes(EXE)) {
  const version = { "EXE-010": "v1", "EXE-011": "v2", "EXE-012": "v3" }[EXE];
  const fixture = { "EXE-010": "FX-TRANS-V1", "EXE-011": "FX-TRANS-V2", "EXE-012": "FX-TRANS-V3" }[EXE];
  const requirement = { "EXE-010": "record v1 export membership", "EXE-011": "record v2 export membership after rename/unlist", "EXE-012": "record v3 export membership after delete/noindex/private" }[EXE];
  if (BUILD_EXIT !== 0) {
    add(EXE, fixture, requirement, "ERROR", "FAIL",
      `${version} did not build (exit=${BUILD_EXIT}, diagnostic ${code}); no export membership exists`, `logs/30-build-trans-${version}.log`);
  } else {
    const llms = read("llms.txt") ?? "";
    const full = read("llms-full.txt") ?? "";
    const mirrors = mirrorFiles(null, files).map((f) => path.basename(f, ".md"));
    const llmsSlugs = links(llms).map((u) => (/\/([^/]+)\/$/.exec(u) ?? [])[1]).filter(Boolean);
    const mirrorSet = new Set(mirrors);
    const llmsSet = new Set(llmsSlugs);
    const fullLower = full.toLowerCase();
    const present = (s) => llmsSet.has(s) || mirrorSet.has(s) || fullLower.includes(s.replaceAll("-", " "));
    const missing = EXPECT.filter((s) => !present(s));
    const unexpected = FORBID.filter((s) => mirrorSet.has(s) || llmsSet.has(s));
    const ok = missing.length === 0 && unexpected.length === 0;
    add(EXE, fixture, requirement, ok ? "PRESENT" : "ABSENT", ok ? "PASS" : "FAIL",
      `${version} llms=[${[...llmsSet].join(" ")}] mirrors=[${mirrors.join(" ")}] expected=[${EXPECT.join(" ")}] missing=[${missing.join(" ")}] forbiddenPresent=[${unexpected.join(" ")}]`,
      `inventories/trans-${version}-dist-files.txt`);
    add(EXE, fixture, `record ${version} llms-full membership`, "RECORDED", "PASS",
      `${version} llms-full titles=[${[...full.matchAll(/^# (.+)$/gm)].map((m) => m[1]).join(" | ")}]`, "dist/llms-full.txt");
  }
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, "contract_id\tfixture_id\trequirement\tobserved\tverdict\tdetail\tevidence\n" +
  rows.map((r) => r.map(clean).join("\t")).join("\n") + "\n");
console.log(`${EXE}: ${rows.length} rows -> ${path.relative(process.cwd(), OUT)}`);
for (const r of rows) console.log(`  ${r[4]}\t${r[2]}\t${r[3]}`);
