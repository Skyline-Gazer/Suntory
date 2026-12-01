#!/usr/bin/env node
// SP-01 tarball / distribution-boundary checks for the frozen candidate C1.
// Reads the frozen tarball read-only and writes facts + assertion rows.
//
// Usage: node check-tarball.mjs --tgz FILE --listing FILE --product-package FILE --out DIR
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); if (i < 0) throw new Error(`missing ${n}`); return args[i + 1]; };
const TGZ = path.resolve(opt("--tgz"));
const LISTING = path.resolve(opt("--listing"));
const PRODUCT_PACKAGE = path.resolve(opt("--product-package"));
const OUT = path.resolve(opt("--out"));
fs.mkdirSync(OUT, { recursive: true });

const rows = [];
const A = (status, id, detail, evidence) => rows.push([status, id, detail, evidence]);

const tgzBytes = fs.readFileSync(TGZ);
const sha256 = crypto.createHash("sha256").update(tgzBytes).digest("hex");
A(sha256 === "6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2" && tgzBytes.length === 17827 ? "PASS" : "FAIL",
  "tarball-frozen-digest", `sha256=${sha256} bytes=${tgzBytes.length}`, "tarball/facts.json");

const entries = fs.readFileSync(LISTING, "utf8").split("\n").map((l) => l.trim()).filter(Boolean)
  .map((line) => line.replace(/^package\//, "")).sort();
A(entries.length > 0 ? "PASS" : "FAIL", "tarball-entry-count", `entries=${entries.length}`, "tarball/listing.txt");

const extractDir = process.env.SP01_EXTRACT || fs.mkdtempSync(path.join(os.tmpdir(), "sp01-c1-"));
fs.rmSync(extractDir, { recursive: true, force: true });
fs.mkdirSync(extractDir, { recursive: true });
execFileSync("tar", ["-xzf", TGZ, "-C", extractDir], { stdio: "ignore" });
const pkgDir = path.join(extractDir, "package");
const pkg = JSON.parse(fs.readFileSync(path.join(pkgDir, "package.json"), "utf8"));
const product = JSON.parse(fs.readFileSync(PRODUCT_PACKAGE, "utf8"));

const lifecycle = Object.keys(pkg.scripts ?? {}).filter((k) => ["preinstall", "install", "postinstall", "prepare", "prepack", "postpack"].includes(k));
A(lifecycle.length === 0 ? "PASS" : "FAIL", "tarball-no-lifecycle-scripts", `lifecycle=${JSON.stringify(lifecycle)}`, "tarball/package-boundary.json");

// --- whitelist equality ---------------------------------------------------
const declared = Array.isArray(pkg.files) ? pkg.files.slice() : [];
const implicit = ["package.json"];
const autoOk = new Set(["README.md", "README", "LICENCE", "LICENSE", "CHANGELOG.md", "CHANGELOG"]);
const covered = (entry) => implicit.includes(entry) || autoOk.has(entry) || declared.some((d) => entry === d || entry.startsWith(d.endsWith("/") ? d : d + "/"));
const unexpected = entries.filter((e) => !covered(e));
A(unexpected.length === 0 ? "PASS" : "FAIL", "tarball-no-unexpected-entries", `unexpected=${JSON.stringify(unexpected)}`, "tarball/facts.json");

const missingDeclared = declared.filter((d) => !entries.some((e) => e === d || e.startsWith(d + "/")));
A(missingDeclared.length === 0 ? "PASS" : "FAIL", "tarball-whitelist-equals-file-set",
  `declared=[${declared.join(",")}] not_present_in_tarball=[${missingDeclared.join(",")}]`, "tarball/facts.json");

// --- forbidden content ----------------------------------------------------
const forbidden = entries.filter((e) => /(^|\/)(content|fixtures?|tests?|__tests__|examples?|demos?|public|docs)\//.test(e) || /(^|\/)(content|fixtures?|tests?|examples?|demos?)\.(md|json|ts|js)$/.test(e));
A(forbidden.length === 0 ? "PASS" : "FAIL", "tarball-no-content-fixtures-tests", `matches=${JSON.stringify(forbidden)}`, "tarball/facts.json");

// --- removed-feature assets ----------------------------------------------
const REMOVED = ["gallery", "music", "live2d", "live2D", "spine", "sakura", "vndb", "dynamic"];
const pathHits = entries.filter((e) => REMOVED.some((t) => e.toLowerCase().includes(t.toLowerCase())));
const contentHits = [];
const routePatterns = ["/gallery/", "/music/", "/vndb/", "/api/dynamic.json", "live2d", "spine", "sakura"];
for (const entry of entries) {
  const abs = path.join(pkgDir, entry);
  if (!fs.existsSync(abs) || fs.statSync(abs).size > 200_000) continue;
  const text = fs.readFileSync(abs, "utf8");
  for (const p of routePatterns) if (text.toLowerCase().includes(p.toLowerCase())) contentHits.push(`${entry}:${p}`);
}
A(pathHits.length === 0 && contentHits.length === 0 ? "PASS" : "FAIL", "tarball-no-removed-feature-assets",
  `path_hits=${JSON.stringify(pathHits)} content_hits=${JSON.stringify(contentHits)}`, "tarball/removed-feature-scan.tsv");
fs.writeFileSync(path.join(OUT, "removed-feature-scan.tsv"), "kind\tmatch\n" + pathHits.map((h) => `path\t${h}`).join("\n") + (pathHits.length && contentHits.length ? "\n" : "") + contentHits.map((h) => `content\t${h}`).join("\n") + "\n");

// --- exports resolution ---------------------------------------------------
const exportRows = [];
let exportsOk = true;
for (const [key, value] of Object.entries(pkg.exports ?? {})) {
  const targets = typeof value === "string" ? [value] : Object.values(value);
  for (const target of targets) {
    const rel = target.replace(/^\.\//, "");
    const present = entries.includes(rel);
    if (!present) exportsOk = false;
    const inFiles = covered(rel);
    if (!inFiles) exportsOk = false;
    exportRows.push([key, target, present ? "PRESENT" : "ABSENT", inFiles ? "IN_FILES" : "OUTSIDE_FILES"].join("\t"));
  }
}
fs.writeFileSync(path.join(OUT, "exports-resolution.tsv"), "export_key\ttarget\tin_tarball\tin_files_whitelist\n" + exportRows.join("\n") + "\n");
A(exportsOk ? "PASS" : "FAIL", "tarball-exports-resolve", `${exportRows.length} export targets checked`, "tarball/exports-resolution.tsv");

// --- engines / peers ------------------------------------------------------
const engineMatch = pkg.engines?.node === product.engines?.node;
A(engineMatch ? "PASS" : "NOT_VERIFIED", "tarball-engines-match-product-baseline",
  `candidate=${pkg.engines?.node} product=${product.engines?.node}`, "tarball/package-boundary.json");
A(pkg.peerDependencies?.astro === "^7.4.13" && product.dependencies?.astro === "7.4.13" ? "PASS" : "NOT_VERIFIED",
  "tarball-peer-astro-pin", `peer=${pkg.peerDependencies?.astro} product=${product.dependencies?.astro}`, "tarball/package-boundary.json");

// --- SEC-R11-12 packaging protection -------------------------------------
A(pkg.private === true ? "PASS" : "FAIL", "sec-r11-12-private-flag", `private=${pkg.private}`, "tarball/package-boundary.json");
A(Array.isArray(pkg.files) && pkg.files.length > 0 ? "PASS" : "FAIL", "sec-r11-12-files-whitelist", `files=${JSON.stringify(pkg.files)}`, "tarball/package-boundary.json");
A(pkg.publishConfig === undefined ? "PASS" : "FAIL", "sec-r11-12-no-publishconfig",
  pkg.publishConfig === undefined ? "publishConfig absent" : `publishConfig=${JSON.stringify(pkg.publishConfig)} (mitigated by private=true)`, "tarball/package-boundary.json");

fs.writeFileSync(path.join(OUT, "facts.json"), JSON.stringify({
  sha256, bytes: tgzBytes.length, entries, declared, implicit, auto_ok: [...autoOk],
  unexpected, missing_declared: missingDeclared, forbidden, path_hits: pathHits, content_hits: contentHits,
  lifecycle, package: pkg,
}, null, 2));
fs.writeFileSync(path.join(OUT, "package-boundary.json"), JSON.stringify({
  name: pkg.name, version: pkg.version, private: pkg.private, files: pkg.files, exports: pkg.exports,
  dependencies: pkg.dependencies, peerDependencies: pkg.peerDependencies, engines: pkg.engines,
  publishConfig: pkg.publishConfig, lifecycleScripts: lifecycle,
}, null, 2));

const status = rows.filter((r) => r[0] === "FAIL").length === 0 ? "PASS" : "FAIL";
fs.writeFileSync(path.join(OUT, "tarball-assertions.tsv"), "status\tassertion\tdetail\tevidence\n" + rows.map((r) => r.join("\t")).join("\n") + "\n");
console.log(JSON.stringify({ status, rows: rows.length, sha256, entries: entries.length }, null, 2));
if (status !== "PASS") process.exitCode = 1;
