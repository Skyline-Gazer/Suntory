#!/usr/bin/env node
// SP-01 binding-outcome observation for the scope fixtures.
// Every verdict names the surface it inspected and the concrete observation.
//
// Usage: node check-outcomes.mjs --outcome-set optional-off|removed-features \
//          --dist DIR --build-exit N --log FILE --cache DIR --expect-html TEXT \
//          --out TSV
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const SET = opt("--outcome-set");
const DIST = path.resolve(opt("--dist"));
const BUILD_EXIT = Number(opt("--build-exit", "1"));
const LOG = path.resolve(opt("--log"));
const LOG_EV = "logs/" + path.basename(LOG);
const CACHE = opt("--cache", "");
const EXPECT_HTML = opt("--expect-html", "");
const OUT = path.resolve(opt("--out"));

const rows = [];
const rec = (outcome, fixture, surface, expected, observed, verdict, detail, evidence) =>
  rows.push([outcome, fixture, surface, expected, observed, verdict, detail, evidence]);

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
const files = listFiles(DIST);
const disabledTokens = ["gallery", "live2d", "spine", "sakura", "vndb", "music"];
const routeTokens = ["gallery/", "music/", "vndb/", "api/dynamic.json"];

const assetHits = files.filter((f) => disabledTokens.some((t) => f.toLowerCase().includes(t)));
const routeHits = files.filter((f) => routeTokens.some((t) => f.toLowerCase().startsWith(t) || f.toLowerCase().includes("/" + t)));
const htmlRefs = [];
for (const f of files.filter((x) => /\.(html|js|css|xml|txt|md)$/.test(x))) {
  const text = fs.readFileSync(path.join(DIST, f), "utf8");
  for (const t of ["/gallery/", "/music/", "/vndb/", "/api/dynamic.json"]) {
    if (text.includes(t)) htmlRefs.push(`${f}:${t}`);
  }
}

const logText = fs.existsSync(LOG) ? fs.readFileSync(LOG, "utf8") : "";
const logHits = logText.split("\n").filter((line) => disabledTokens.some((t) => line.toLowerCase().includes(t)));
const cacheHits = [];
if (CACHE && fs.existsSync(CACHE)) {
  for (const f of listFiles(CACHE)) {
    const text = fs.readFileSync(path.join(CACHE, f), "utf8");
    if (disabledTokens.some((t) => text.toLowerCase().includes(t))) cacheHits.push(f);
  }
}

const pagefind = files.filter((f) => /(^|\/)_?pagefind(\/|\.|$)/i.test(f));
const buildOk = BUILD_EXIT === 0;

if (SET === "optional-off") {
  rec("OUT-0394", "FX-OPTIONAL-DEFAULT-OFF", "build", "PRESENT", buildOk ? "PRESENT" : "ABSENT", buildOk ? "PASS" : "FAIL",
    `build exit=${BUILD_EXIT}`, LOG_EV);
  const html = "posts/public/index.html";
  const htmlPresent = files.includes(html) && fs.readFileSync(path.join(DIST, html), "utf8").includes(EXPECT_HTML);
  rec("OUT-0395", "FX-OPTIONAL-DEFAULT-OFF", "html", "PRESENT", htmlPresent ? "PRESENT" : "ABSENT", htmlPresent ? "PASS" : "FAIL",
    `dist/${html} ${htmlPresent ? "contains" : "missing or lacks"} "${EXPECT_HTML}"`, `inventories/${SET}-dist-files.txt`);
  const assetsAbsent = assetHits.length === 0 && htmlRefs.length === 0;
  rec("OUT-0396", "FX-OPTIONAL-DEFAULT-OFF", "assets", "ABSENT", assetsAbsent ? "ABSENT" : "PRESENT", assetsAbsent ? "PASS" : "FAIL",
    `asset_path_hits=${JSON.stringify(assetHits)} html_refs=${JSON.stringify(htmlRefs)}`, `inventories/${SET}-asset-scan.json`);
  const logsAbsent = logHits.length === 0 && cacheHits.length === 0;
  rec("OUT-0397", "FX-OPTIONAL-DEFAULT-OFF", "logs_cache", "ABSENT", logsAbsent ? "ABSENT" : "PRESENT", logsAbsent ? "PASS" : "FAIL",
    `log_hits=${JSON.stringify(logHits)} cache_hits=${JSON.stringify(cacheHits)}`, `inventories/${SET}-log-cache-scan.json`);
  rec("OUT-0398", "FX-OPTIONAL-DEFAULT-OFF", "pagefind", "PRESENT", pagefind.length ? "PRESENT" : "ABSENT", pagefind.length ? "PASS" : "FAIL",
    `pagefind_paths=${JSON.stringify(pagefind)}`, `inventories/${SET}-dist-files.txt`);
  rec("OUT-0399", "FX-OPTIONAL-DEFAULT-OFF", "routes", "NOT_VERIFIED", "NOT_VERIFIED", "NOT_VERIFIED",
    "zero external requests requires runtime network observation; not observable from static build output", "-");
}

if (SET === "removed-features") {
  rec("OUT-0400", "FX-REMOVE-ABSENCE", "build", "PRESENT", buildOk ? "PRESENT" : "ABSENT", buildOk ? "PASS" : "FAIL",
    `build exit=${BUILD_EXIT}`, LOG_EV);
  const html = "posts/public/index.html";
  const htmlPresent = files.includes(html) && fs.readFileSync(path.join(DIST, html), "utf8").includes(EXPECT_HTML);
  rec("OUT-0401", "FX-REMOVE-ABSENCE", "html", "PRESENT", htmlPresent ? "PRESENT" : "ABSENT", htmlPresent ? "PASS" : "FAIL",
    `dist/${html} ${htmlPresent ? "contains" : "missing or lacks"} "${EXPECT_HTML}"`, `inventories/${SET}-dist-files.txt`);
  const routesAbsent = routeHits.length === 0 && htmlRefs.length === 0;
  rec("OUT-0402", "FX-REMOVE-ABSENCE", "routes", "ABSENT", routesAbsent ? "ABSENT" : "PRESENT", routesAbsent ? "PASS" : "FAIL",
    `route_paths=${JSON.stringify(routeHits)} html_refs=${JSON.stringify(htmlRefs)}`, `inventories/${SET}-asset-scan.json`);
  const assetsAbsent = assetHits.length === 0;
  rec("OUT-0403", "FX-REMOVE-ABSENCE", "assets", "ABSENT", assetsAbsent ? "ABSENT" : "PRESENT", assetsAbsent ? "PASS" : "FAIL",
    `asset_path_hits=${JSON.stringify(assetHits)}`, `inventories/${SET}-dist-files.txt`);
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, "outcome_id\tfixture_id\tsurface\texpected\tobserved\tverdict\tdetail\tevidence\n" + rows.map((r) => r.join("\t")).join("\n") + "\n");
fs.writeFileSync(path.join(path.dirname(OUT), `${SET}-asset-scan.json`), JSON.stringify({ files: files.length, assetHits, routeHits, htmlRefs, pagefind }, null, 2));
fs.writeFileSync(path.join(path.dirname(OUT), `${SET}-log-cache-scan.json`), JSON.stringify({ logHits, cacheHits }, null, 2));
fs.writeFileSync(path.join(path.dirname(OUT), `${SET}-dist-files.txt`), files.join("\n") + "\n");
console.log(JSON.stringify({ set: SET, outcomes: rows.length, failures: rows.filter((r) => r[5] === "FAIL").length }, null, 2));
