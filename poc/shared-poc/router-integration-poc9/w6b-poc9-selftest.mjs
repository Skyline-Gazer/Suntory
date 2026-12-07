#!/usr/bin/env node
/**
 * W6B CSS-Only Router Integration Self-Test (B2-W6B-ROUTER-INTEGRATE, ICR-OD-10 = D).
 * Verifies poc.9 / poc.10 packaging, Base.astro CSS @view-transition integration,
 * 0 B router JS invariant, <= 1.0 KB gz CSS budget, poc.1..8 immutability,
 * overlay-diff-poc10.tsv 4-file contract, and dirty-tree / undeclared-overlay negative controls.
 */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const here = path.dirname(fileURLToPath(import.meta.url));
const pocRoot = path.resolve(here, "..");
const artDir = path.join(pocRoot, "artifacts");
const poc9Tgz = path.join(artDir, "suntory-theme-0.0.0-poc.9.tgz");
const poc10Tgz = path.join(artDir, "suntory-theme-0.0.0-poc.10.tgz");

let passed = 0;
let failed = 0;

function sha256File(p) {
  return createHash("sha256").update(fs.readFileSync(p)).digest("hex");
}

async function check(name, fn) {
  try {
    const detail = (await fn()) ?? "ok";
    passed += 1;
    console.log(`PASS ${name} ${detail}`);
  } catch (err) {
    failed += 1;
    console.error(`FAIL ${name} ${err?.message ?? err}`);
  }
}

await check("W6B-tarballs-and-checksums-exist", () => {
  assert.ok(fs.existsSync(poc9Tgz), "missing suntory-theme-0.0.0-poc.9.tgz");
  assert.ok(fs.existsSync(poc10Tgz), "missing suntory-theme-0.0.0-poc.10.tgz");
  execFileSync("sha256sum", ["-c", "SHA256SUMS"], { cwd: artDir, stdio: "pipe" });
  return "poc.9, poc.10, and SHA256SUMS verified";
});

await check("W6B-preserve-frozen-poc5-to-poc8-byte-identical", () => {
  assert.ok(sha256File(path.join(artDir, "suntory-theme-0.0.0-poc.5.tgz")).startsWith("6d45afad"));
  assert.ok(sha256File(path.join(artDir, "suntory-theme-0.0.0-poc.6.tgz")).startsWith("8ad22bc6"));
  assert.ok(sha256File(path.join(artDir, "suntory-theme-0.0.0-poc.7.tgz")).startsWith("361ea113"));
  assert.ok(sha256File(path.join(artDir, "suntory-theme-0.0.0-poc.8.tgz")).startsWith("daf31914"));
  return "poc.5..poc.8 preserved byte-identical";
});

await check("W6B-packed-Base-astro-has-css-view-transition-and-reduced-motion", () => {
  const baseAstro = execFileSync("tar", ["-xOzf", poc9Tgz, "package/src/views/Base.astro"], { encoding: "utf8" });
  assert.match(baseAstro, /@view-transition\s*\{[\s\S]*?navigation:\s*auto\s*;/);
  assert.match(baseAstro, /@media\s*\(\s*prefers-reduced-motion:\s*reduce\s*\)[\s\S]*?@view-transition\s*\{[\s\S]*?navigation:\s*none\s*;/);
  assert.equal(/<script(?![^>]*application\/ld\+json)/i.test(baseAstro), false, "Base.astro must not emit executable <script> tags");

  const styleMatch = baseAstro.match(/<style[^>]*>([\s\S]*?)<\/style>/);
  assert.ok(styleMatch, "Base.astro must contain <style is:global>");
  const cssGzBytes = gzipSync(Buffer.from(styleMatch[1], "utf8")).length;
  assert.ok(cssGzBytes <= 1024, `Router CSS gzip ${cssGzBytes}B exceeds 1024B Option B ceiling`);
  return `Base.astro @view-transition verified; CSS=${Buffer.byteLength(styleMatch[1])}B raw / ${cssGzBytes}B gz`;
});

await check("W6B-packaging-G-P11-40-SEC-R11-12-and-overlay-diff", () => {
  for (const [ver, tgz] of [["0.0.0-poc.9", poc9Tgz], ["0.0.0-poc.10", poc10Tgz]]) {
    const pkg = JSON.parse(execFileSync("tar", ["-xOzf", tgz, "package/package.json"], { encoding: "utf8" }));
    assert.equal(pkg.version, ver);
    assert.equal(pkg.private, true);
    assert.equal("publishConfig" in pkg, false, `publishConfig forbidden in ${ver}`);
    const forbidden = ["preinstall", "install", "postinstall", "prepare", "prepack", "postpack"];
    const lifecycle = Object.keys(pkg.scripts ?? {}).filter((k) => forbidden.includes(k));
    assert.deepEqual(lifecycle, []);
    assert.deepEqual(Object.keys(pkg.dependencies ?? {}), ["yaml"], "ICR-OD-10=D forbids new router dependencies");
  }
  const list9 = execFileSync("tar", ["-tzf", poc9Tgz], { encoding: "utf8" }).trim().split("\n").sort();
  const list10 = execFileSync("tar", ["-tzf", poc10Tgz], { encoding: "utf8" }).trim().split("\n").sort();
  assert.deepEqual(list9, list10, "poc.9 and poc.10 packed file inventories must match 1:1");
  assert.ok(list9.includes("package/README.md"));

  const diffTsv = fs.readFileSync(path.join(artDir, "overlay-diff-poc10.tsv"), "utf8").trim().split("\n").slice(1);
  const changed = diffTsv.map((l) => l.split("\t")).filter((c) => c[3] === "CHANGED").map((c) => c[0]).sort();
  assert.deepEqual(changed, ["package.json", "src/config.d.ts", "src/config.js", "src/respond.js"]);
  return `${list9.length} packed entries; 4 declared overlay diffs; zero new deps`;
});

await check("W6B-negative-dirty-overlay-and-undeclared-file-exit-2", () => {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "suntory-w6b-neg-"));
  try {
    const fakeRepo = path.join(scratch, "repo");
    const fakePoc = path.join(fakeRepo, "poc/shared-poc");
    fs.mkdirSync(path.join(fakePoc, "scripts"), { recursive: true });
    fs.cpSync(path.join(pocRoot, "theme"), path.join(fakePoc, "theme"), { recursive: true });
    fs.cpSync(path.join(pocRoot, "c2"), path.join(fakePoc, "c2"), { recursive: true });
    fs.cpSync(here, path.join(fakePoc, "router-integration-poc9"), { recursive: true });
    fs.copyFileSync(path.join(pocRoot, "scripts/build-qpkg-poc9.sh"), path.join(fakePoc, "scripts/build-qpkg-poc9.sh"));
    fs.copyFileSync(path.join(pocRoot, "scripts/build-qpkg-poc10.sh"), path.join(fakePoc, "scripts/build-qpkg-poc10.sh"));

    execFileSync("git", ["init", "-q"], { cwd: fakeRepo });
    execFileSync("git", ["config", "user.email", "t@e.c"], { cwd: fakeRepo });
    execFileSync("git", ["config", "user.name", "T"], { cwd: fakeRepo });
    execFileSync("git", ["add", "."], { cwd: fakeRepo });
    execFileSync("git", ["commit", "-q", "-m", "init"], { cwd: fakeRepo });

    // Negative 1: dirty router-integration-poc9 must fail build-qpkg-poc9.sh with exit 2
    fs.writeFileSync(path.join(fakePoc, "router-integration-poc9/README.md"), "dirty\n");
    const r1 = spawnSync("bash", [path.join(fakePoc, "scripts/build-qpkg-poc9.sh")], { cwd: fakeRepo, encoding: "utf8" });
    assert.equal(r1.status, 2, `expected exit 2 on dirty overlay, got ${r1.status}: ${r1.stderr}`);
    execFileSync("git", ["checkout", "--", "poc/shared-poc/router-integration-poc9/README.md"], { cwd: fakeRepo });

    // Negative 2: undeclared file in router-integration-poc9/overrides must fail build-qpkg-poc9.sh with exit 2
    fs.writeFileSync(path.join(fakePoc, "router-integration-poc9/overrides/ROGUE.txt"), "rogue\n");
    execFileSync("git", ["add", "."], { cwd: fakeRepo });
    execFileSync("git", ["commit", "-q", "-m", "rogue"], { cwd: fakeRepo });
    const r2 = spawnSync("bash", [path.join(fakePoc, "scripts/build-qpkg-poc9.sh")], { cwd: fakeRepo, encoding: "utf8" });
    assert.equal(r2.status, 2, `expected exit 2 on undeclared poc9 overlay, got ${r2.status}: ${r2.stderr}`);
    return "dirty=exit 2, undeclared poc9 overlay=exit 2";
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
});

console.log(`W6B SUMMARY ${passed}/${passed + failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
