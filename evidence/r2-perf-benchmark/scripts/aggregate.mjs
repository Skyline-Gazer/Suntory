#!/usr/bin/env node
// Validate raw benchmark records and emit the aggregated metrics table.
//
// This is deliberately fail-closed: a missing run, a non-zero exit, an unparsable
// timing, or an empty dist aborts aggregation with a non-zero exit code. A partially
// written or corrupted timing record must never be silently averaged into the result.
//
// Usage:
//   node aggregate.mjs [--dir results/raw] [--scales 30,300]
//                      [--require-targets firefly,hugo,astro-minimal,c1-poc5]
//                      [--allow-missing-scale 30]
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { ROOT, ensureDir, writeJson, readJson } from "./lib.mjs";

const TARGET_ORDER = ["firefly", "hugo", "astro-minimal", "c1-poc5"];

function validateRecord(rec, where) {
  const problems = [];
  if (!rec || typeof rec !== "object") return [`${where}: not an object`];
  if (rec.corrupted) problems.push(`${where}: marked corrupted`);
  if (rec.exit_code !== 0) problems.push(`${where}: exit_code=${rec.exit_code}`);
  if (!(rec.time_elapsed_sec > 0)) problems.push(`${where}: time_elapsed_sec=${rec.time_elapsed_sec}`);
  if (!(rec.max_rss_kb > 0)) problems.push(`${where}: max_rss_kb=${rec.max_rss_kb}`);
  if (!rec.dist || !(rec.dist.total_bytes > 0)) problems.push(`${where}: empty dist`);
  if (rec.dist && !(rec.dist.html_bytes > 0)) problems.push(`${where}: no HTML output`);
  return problems;
}

function main() {
  const args = process.argv.slice(2);
  const get = (flag, fallback) => {
    const i = args.indexOf(flag);
    return i === -1 ? fallback : args[i + 1];
  };
  const rawRoot = path.resolve(get("--dir", path.join(ROOT, "results", "raw")));
  const scales = get("--scales", "30,300").split(",").map(Number);
  const requiredTargets = get("--require-targets", TARGET_ORDER.join(",")).split(",");
  const allowMissingScale = new Set((get("--allow-missing-scale", "") || "").split(",").filter(Boolean).map(Number));
  const outDir = path.resolve(get("--out-dir", path.join(ROOT, "results")));

  const problems = [];
  const runs = [];
  for (const scale of scales) {
    for (const target of requiredTargets) {
      for (const mode of ["cold", "warm"]) {
        const file = path.join(rawRoot, `scale-${scale}`, `${target}-scale${scale}-${mode}.json`);
        if (!fs.existsSync(file)) {
          if (allowMissingScale.has(scale)) continue;
          problems.push(`missing run: ${path.relative(rawRoot, file)}`);
          continue;
        }
        const rec = readJson(file);
        problems.push(...validateRecord(rec, path.relative(rawRoot, file)));
        if (rec) runs.push(rec);
      }
    }
  }

  if (problems.length > 0) {
    const failed = { status: "ABORTED", generated_at_utc: new Date().toISOString(), problems, runs_seen: runs.length };
    ensureDir(outDir);
    writeJson(path.join(outDir, "aggregate-ABORTED.json"), failed);
    console.error(`aggregation ABORTED (${problems.length} problem(s)):`);
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }

  runs.sort((a, b) => TARGET_ORDER.indexOf(a.target) - TARGET_ORDER.indexOf(b.target) || a.scale - b.scale || (a.mode === "cold" ? -1 : 1));
  const byKey = new Map(runs.map((r) => [`${r.target}|${r.scale}|${r.mode}`, r]));
  const rows = runs.map((r) => {
    const cold = byKey.get(`${r.target}|${r.scale}|cold`);
    const warm = byKey.get(`${r.target}|${r.scale}|warm`);
    return {
      target: r.target,
      target_label: r.target_label,
      scale: r.scale,
      mode: r.mode,
      build_wall_ms: r.wall_ms,
      build_wall_sec: Math.round(r.wall_ms / 100) / 10,
      peak_rss_mb: r.max_rss_mb,
      dist_total_bytes: r.dist.total_bytes,
      dist_total_mib: Math.round((r.dist.total_bytes / 1048576) * 100) / 100,
      html_bytes: r.dist.html_bytes,
      js_bytes: r.dist.js_bytes,
      css_bytes: r.dist.css_bytes,
      other_bytes: r.dist.other_bytes,
      file_count: r.dist.file_count,
      html_files: r.dist.html_files,
      warm_over_cold: r.mode === "warm" && cold && cold.wall_ms > 0 ? Math.round((r.wall_ms / cold.wall_ms) * 1000) / 1000 : null,
      warm_saving_pct: r.mode === "warm" && cold && cold.wall_ms > 0 ? Math.round((1 - r.wall_ms / cold.wall_ms) * 1000) / 10 : null,
      exit_code: r.exit_code,
      log: r.log,
    };
  });

  const header = [
    "target",
    "scale",
    "mode",
    "build_wall_sec",
    "peak_rss_mb",
    "dist_total_bytes",
    "html_bytes",
    "js_bytes",
    "css_bytes",
    "file_count",
    "html_files",
    "warm_over_cold",
    "warm_saving_pct",
  ];
  const tsv = [header.join("\t"), ...rows.map((r) => header.map((h) => r[h] ?? "").join("\t"))].join("\n");

  const aggregate = {
    schema: "suntory.perf-baseline/v1",
    status: "COMPLETE",
    generated_at_utc: new Date().toISOString(),
    baseline_sha: "f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2",
    c1_candidate: { label: "poc.5", tarball_sha256: "6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2", source_ref: "921d3ec18709e9ecc53c74bd5ee7469ee08a3baa" },
    thresholds_status: "NOT_FROZEN",
    budget_adjudication: "NONE — measurements only; no numerical threshold is frozen or recommended",
    owner_decision: "Performance_Budget=A (research authorization only)",
    rows,
  };
  ensureDir(outDir);
  writeJson(path.join(outDir, "metrics.json"), aggregate);
  fs.writeFileSync(path.join(outDir, "metrics.tsv"), `${tsv}\n`);
  console.log(`aggregation COMPLETE: ${rows.length} runs -> results/metrics.json, results/metrics.tsv`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
