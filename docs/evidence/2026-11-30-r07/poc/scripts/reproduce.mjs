// Single reproduction entry for the R7 PoC closeout.
// Runs every acceptance scenario in a fresh CLI invocation, writes machine-readable
// results (exit codes, assertion counts, artifact SHA-256) under ./results/.
// No hardcoded temp paths: everything resolves relative to this file.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "results");
mkdirSync(OUT, { recursive: true });
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const node = process.execPath;
const astroBin = join(ROOT, "node_modules", ".bin", process.platform === "win32" ? "astro.cmd" : "astro");

function run(label, cmd, args, env = {}) {
  const r = spawnSync(cmd, args, { cwd: ROOT, env: { ...process.env, ...env }, encoding: "utf8", maxBuffer: 64e6 });
  const out = (r.stdout ?? "") + (r.stderr ?? "");
  writeFileSync(join(OUT, `${label}.log`), out);
  const m = out.match(/(\d+)\/(\d+) checks passed/);
  const result = { label, command: [cmd, ...args].join(" "), env, exit_code: r.status, assertions: m ? Number(m[2]) : null, passed: m ? Number(m[1]) : null };
  console.log(`RESULT ${label} exit=${r.status} assertions=${result.assertions ?? "n/a"} passed=${result.passed ?? "n/a"}`);
  return result;
}
function sha(p) { return createHash("sha256").update(readFileSync(p)).digest("hex"); }
function artifactHashes() {
  const out = {};
  const walk = (d) => readdirSync(d, { withFileTypes: true }).forEach((e) => {
    const p = join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(txt|md)$/.test(p)) out[relative(join(ROOT, "dist"), p)] = sha(p);
  });
  if (existsSync(join(ROOT, "dist"))) walk(join(ROOT, "dist"));
  return out;
}

const results = [];
// 0. deps + deterministic scale fixtures
results.push(run("00_install", npm, ["ci", "--no-audit", "--no-fund", "--registry=https://registry.npmjs.org"]));
results.push(run("01_scale", node, ["scripts/gen-scale.mjs"]));

// 1. root build + full validation
results.push(run("10_build_root", astroBin, ["build"]));
results.push(run("11_verify_root", node, ["tests/verify.mjs"]));
const rootHashes = artifactHashes();
writeFileSync(join(OUT, "artifacts-root.sha256"), Object.entries(rootHashes).map(([k, v]) => `${v}  ${k}`).sort().join("\n") + "\n");

// 2. determinism: byte-identical rebuild
results.push(run("12_rebuild", astroBin, ["build"]));
const secondHashes = artifactHashes();
writeFileSync(join(OUT, "artifacts-rebuild.sha256"), Object.entries(secondHashes).map(([k, v]) => `${v}  ${k}`).sort().join("\n") + "\n");
console.log(`RESULT determinism identical=${JSON.stringify(rootHashes) === JSON.stringify(secondHashes)}`);

// 3. base path
results.push(run("20_build_base", astroBin, ["build"], { POIC_BASE: "blog" }));
results.push(run("21_verify_base", node, ["tests/verify.mjs"], { POIC_BASE: "blog" }));

// 4. D6 prefixed default locale
results.push(run("30_build_prefix", astroBin, ["build"], { POIC_PREFIX: "1" }));
results.push(run("31_verify_prefix", node, ["tests/verify.mjs", "--prefix"], { POIC_PREFIX: "1" }));

// 5. disabled / 404-mode / fail-closed encryption
results.push(run("40_build_disabled", astroBin, ["build"], { POIC_DISABLE: "1" }));
const disabledArtifacts = existsSync(join(ROOT, "dist", "llms.txt")) || existsSync(join(ROOT, "dist", "llms-full.txt"));
console.log(`RESULT disabled artifacts emitted=${disabledArtifacts}`);
results.push(run("41_build_404mode", astroBin, ["build"], { POIC_404MODE: "1" }));
results.push(run("42_build_root_again", astroBin, ["build"]));
const nopass = join(ROOT, "src", "content", "posts", "encrypted-nopass.md");
writeFileSync(nopass, "---\ntitle: Broken Encryption\npublished: 2026-01-01\nencrypted: true\n---\nBODY-NEVER-EMITTED\n");
results.push(run("43_fail_closed", astroBin, ["build"]));
rmSync(nopass, { force: true });

// 6. stale output: rename then delete
rmSync(join(ROOT, "dist"), { recursive: true, force: true });
run("50_build_before_stale", astroBin, ["build"]);
const guide = join(ROOT, "src", "content", "posts", "guide.md");
const renamed = join(ROOT, "src", "content", "posts", "guide-renamed.md");
const guideText = readFileSync(guide, "utf8");
renameSync(guide, renamed);
run("51_build_after_rename", astroBin, ["build"]);
const idxAfter = readFileSync(join(ROOT, "dist", "llms.txt"), "utf8");
console.log(`RESULT stale_rename gone=${!existsSync(join(ROOT, "dist", "posts", "guide"))} listed=${idxAfter.includes("guide-renamed")}`);
rmSync(renamed, { force: true });
run("52_build_after_delete", astroBin, ["build"]);
const idxDeleted = readFileSync(join(ROOT, "dist", "llms.txt"), "utf8");
console.log(`RESULT stale_delete gone=${!idxDeleted.includes("guide-renamed")}`);
writeFileSync(guide, guideText);

// 7. final root build + hashes
results.push(run("60_final_build", astroBin, ["build"]));
results.push(run("61_final_verify", node, ["tests/verify.mjs"]));
const finalHashes = artifactHashes();
writeFileSync(join(OUT, "artifacts-final.sha256"), Object.entries(finalHashes).map(([k, v]) => `${v}  ${k}`).sort().join("\n") + "\n");
writeFileSync(join(OUT, "results.json"), JSON.stringify({
  generated: new Date().toISOString(),
  node: process.version,
  results,
  artifact_hashes: { root: rootHashes, rebuild: secondHashes, final: finalHashes },
}, null, 2) + "\n");
console.log(`RESULT written ${join(OUT, "results.json")}`);
