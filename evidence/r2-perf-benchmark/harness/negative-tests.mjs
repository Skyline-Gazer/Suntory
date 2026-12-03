#!/usr/bin/env node
// Negative controls for B2-W0-PERF-BASE.
//
//  1. An injected external <script>/@font-face must be caught by the OUT-0399 probe,
//     while the same unmodified dist reports zero external requests.
//  2. A corrupted timing record and a failed build must abort aggregation with a
//     non-zero exit; a clean matrix must still aggregate successfully (control).
//
// Usage: node negative-tests.mjs --dist <astro-minimal dist>
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { ROOT, ensureDir, writeJson, readJson } from "../scripts/lib.mjs";

const results = { schema: "suntory.perf-negative-tests/v1", generated_at_utc: new Date().toISOString(), tests: [] };

function record(name, pass, detail, resultLabel = "PASS") {
  results.tests.push({ name, result: pass ? resultLabel : "FAIL", pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"} ${name}: ${JSON.stringify(detail)}`);
}

function runNode(script, args) {
  return spawnSync(process.execPath, [script, ...args], { cwd: ROOT, encoding: "utf8" });
}

function probe(dist, out, inject) {
  const args = ["harness/out0399-probe.mjs", "--dist", dist, "--label", inject ? "injected" : "clean", "--out", out];
  if (inject) args.push("--inject-external");
  const env = { ...process.env };
  if (!env.PLAYWRIGHT_PATH) env.PLAYWRIGHT_PATH = findPlaywright();
  return spawnSync(process.execPath, args, { cwd: ROOT, encoding: "utf8", env });
}

function findPlaywright() {
  const candidates = [
    path.resolve(ROOT, "../../node_modules/.pnpm/playwright@1.65.1/node_modules/playwright"),
    path.resolve(ROOT, "../../node_modules/playwright"),
  ];
  return candidates.find((c) => fs.existsSync(c)) ?? "";
}

function main() {
  const args = process.argv.slice(2);
  const i = args.indexOf("--dist");
  const dist = path.resolve(i === -1 ? "" : args[i + 1]);
  if (!fs.existsSync(path.join(dist, "index.html"))) throw new Error(`no index.html in ${dist}`);
  const negDir = path.join(ROOT, "results", "negative");
  ensureDir(negDir);

  // --- 1. OUT-0399 external-asset detection ---
  const cleanOut = path.join(negDir, "probe-clean.json");
  const clean = probe(dist, cleanOut, false);
  const cleanRec = readJson(cleanOut, {});
  record(
    "out0399-clean-dist-zero-external",
    clean.status === 0 && cleanRec.total_external_request_count === 0,
    { exit: clean.status, external: cleanRec.total_external_request_count },
  );

  const injectedOut = path.join(negDir, "probe-injected.json");
  const injected = probe(dist, injectedOut, true);
  const injectedRec = readJson(injectedOut, {});
  const urls = (injectedRec.external_requests ?? []).map((r) => r.url);
  const caughtScript = urls.some((u) => u.includes("cdn.invalid.example/out0399-tracker.js"));
  const caughtFont = urls.some((u) => u.includes("fonts.invalid.example/x.woff2"));
  record(
    "out0399-injected-external-script-and-font-detected",
    injected.status === 0 && injectedRec.total_external_request_count >= 2 && caughtScript && caughtFont,
    { exit: injected.status, external: injectedRec.total_external_request_count, caughtScript, caughtFont, urls },
    "DETECTED",
  );

  // --- 2. Aggregation fail-closed controls ---
  const tmp = path.join(negDir, "aggregate-fixture");
  const raw = path.join(tmp, "raw");
  fs.rmSync(tmp, { recursive: true, force: true });
  const good = {
    target: "hugo",
    target_label: "fixture",
    scale: 300,
    mode: "cold",
    exit_code: 0,
    wall_ms: 1200,
    time_elapsed_sec: 1.2,
    max_rss_kb: 100000,
    max_rss_mb: 97.7,
    dist: { total_bytes: 1000, file_count: 10, html_bytes: 500, html_files: 2, js_bytes: 0, css_bytes: 100, other_bytes: 400, by_ext: {} },
    corrupted: false,
    log: "fixture",
  };
  const writeRec = (mode, patch) => {
    const dir = path.join(raw, "scale-300");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `hugo-scale300-${mode}.json`), JSON.stringify({ ...good, mode, ...patch }, null, 2));
  };
  const agg = (dir) => spawnSync(process.execPath, ["scripts/aggregate.mjs", "--dir", dir, "--scales", "300", "--require-targets", "hugo", "--out-dir", path.join(tmp, "out")], { cwd: ROOT, encoding: "utf8" });

  writeRec("cold", {});
  writeRec("warm", { wall_ms: 900, time_elapsed_sec: 0.9 });
  const cleanAgg = agg(raw);
  record("aggregate-clean-matrix-succeeds", cleanAgg.status === 0, { exit: cleanAgg.status });

  writeRec("warm", { corrupted: true, time_elapsed_sec: null, max_rss_kb: null });
  const corruptAgg = agg(raw);
  record("aggregate-corrupted-timing-aborts-nonzero", corruptAgg.status !== 0, { exit: corruptAgg.status, stderr: corruptAgg.stderr.trim().split("\n").slice(-3) }, "DETECTED");

  writeRec("warm", { exit_code: 1 });
  const failedAgg = agg(raw);
  record("aggregate-failed-build-aborts-nonzero", failedAgg.status !== 0, { exit: failedAgg.status }, "DETECTED");

  writeRec("warm", {});
  fs.rmSync(path.join(raw, "scale-300", "hugo-scale300-cold.json"));
  const missingAgg = agg(raw);
  record("aggregate-missing-run-aborts-nonzero", missingAgg.status !== 0, { exit: missingAgg.status }, "DETECTED");

  const allPass = results.tests.every((t) => t.pass);
  results.status = allPass ? "ALL_PASS" : "FAILED";
  writeJson(path.join(negDir, "negative-tests.json"), results);
  console.log(`negative tests: ${results.status}`);
  process.exit(allPass ? 0 : 1);
}

main();
