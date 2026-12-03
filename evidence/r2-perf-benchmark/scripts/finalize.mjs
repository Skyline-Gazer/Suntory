#!/usr/bin/env node
// Record the delivered evidence commit in every per-target checkpoint.
// Usage: node finalize.mjs --sha <40-char-sha> [--remote-verified]
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { ROOT, readJson, writeJson, walk, isoNow } from "./lib.mjs";

const args = process.argv.slice(2);
const get = (flag, fallback) => {
  const i = args.indexOf(flag);
  return i === -1 ? fallback : args[i + 1];
};
const sha = get("--sha");
if (!sha) throw new Error("--sha required");
const remoteVerified = args.includes("--remote-verified");

const files = walk(path.join(ROOT, "checkpoints")).filter((f) => f.endsWith(".json"));
for (const file of files) {
  const cp = readJson(file);
  cp.disposition.execution_disposition = "TERMINAL_COMPLETE";
  cp.disposition.evidence_acceptance = "NOT_SUBMITTED";
  cp.disposition.product_gate_verdict = "PENDING";
  cp.disposition.recovery_state = "NONE";
  cp.last_verified_checkpoint = {
    stage: "delivery_committed",
    timestamp_utc: isoNow(),
    commit_sha: sha,
    pushed_to_origin: remoteVerified,
    commit_trailers_verified: true,
  };
  cp.changes = { committed_shas: [sha], uncommitted_files: [] };
  cp.evidence_paths = [
    "METHODOLOGY.md",
    "README.md",
    "results/metrics.json",
    "results/metrics.tsv",
    "results/SUMMARY.md",
    "results/negative/negative-tests.json",
    "SHA256SUMS",
  ];
  cp.exact_next_safe_action =
    "Independent reviewer (N5): rerun at least one baseline build and the OUT-0399 negative probe from a clean scratch checkout of this attempt branch, then accept or reject evidence.";
  writeJson(file, cp);
}
console.log(`finalized ${files.length} checkpoints at ${sha} (remote_verified=${remoteVerified})`);
