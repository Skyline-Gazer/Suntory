#!/usr/bin/env node
// Post-push verification of the Option 1 (narrow F4/F5 + validator) repair on
// the active epoch-4 branch. Read-only: it never pushes and never reruns the
// seven scenarios.
//
// It measures the reviewer's asks on the real pushed refs:
//   - the four corrected files are actually changed between base and head;
//   - F4/F5 content assertions pass on the committed files;
//   - the builder no longer hardcodes FIXED;
//   - the epoch-4 checkpoint validates, is selected, and names a reachable base;
//   - the actual repair commit passes promoterGate() with PROMOTED;
//   - sealed/protected refs and the accepted package are unchanged.

import { execFileSync, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { parseCheckpoint, validateCheckpoint } from "./checkpoint.mjs";
import { selectCheckpoint } from "./checkpoint-select.mjs";
import { promoterGate } from "./promoter.mjs";
import { scanText } from "./hygiene.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const EV = path.resolve(HERE, "..");
const OUT = process.env.OUT || path.join(REPO, "path-a-repair-verified.json");

const BRANCH = "attempt/b2-w0-fault-poc/e4-f48a4c50";
const BASE_COMMIT = "3927fd04ac35e3e4122c5eaa1c944ad749b55d0c";
const E4_CP = "evidence/r2-fault-poc/live-handoff/e4-checkpoint.json";
const E3_CP = "evidence/r2-fault-poc/live-handoff/e3-checkpoint.json";
const E2_CP = "evidence/r2-fault-poc/live-handoff/e2-checkpoint.json";
const ACTIVE_EPOCH = 4;
const LEASE = "lease-b2-w0-fault-poc-live-e4-f48a4c50";
const SUPERSEDED = [1, 2, 3];
const ACCEPTED_PACKAGE = "d6e0601979561279efe1bcdff33ba44333b54ea6";
const E2_SHA = "0de483bcc2d527b609e3250f2ab0d03d87594a5e";

const requiredChangedFiles = [
  "evidence/r2-fault-poc/supplement/n5-independence.json",
  "evidence/r2-fault-poc/supplement/README.md",
  "evidence/r2-fault-poc/supplement/blk-06-owner-console-evidence.json",
  "evidence/r2-fault-poc/supplement/blk-11-route-qualification-supplement.json",
  "evidence/r2-fault-poc/lib/live-handoff-collect.mjs",
  "evidence/r2-fault-poc/lib/build-path-a-evidence.mjs",
  "evidence/r2-fault-poc/lib/validate-path-a.mjs",
];

const expectedRefs = {
  "refs/heads/attempt/b2-w0-fault-poc/e1-1f27bd93": ACCEPTED_PACKAGE,
  "refs/heads/attempt/b2-w0-fault-poc/e1-e990baba": "1070aa2afdb787e1d251c3691ab5af64277bc0e7",
  "refs/heads/attempt/b2-w0-fault-poc/e2-692c270b": E2_SHA,
  "refs/heads/attempt/b2-w0-fault-poc/e3-7f6c06c5": BASE_COMMIT,
  "refs/heads/dev": "f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2",
  "refs/heads/main": "9df2a1a2ebe895c277ea267434476acff7758fd6",
  "refs/heads/research/round2-neon-planning-closeout": "84e06ad5cce7da3546ef87e1f64fccbf1e654ebe",
};

function git(args) {
  return execFileSync("git", args, { cwd: REPO, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}
function tryGit(args) {
  const r = spawnSync("git", args, { cwd: REPO, encoding: "utf8" });
  return { ok: r.status === 0, stdout: (r.stdout || "").trim(), stderr: (r.stderr || "").trim() };
}
function gitBuf(args) {
  return execFileSync("git", args, { cwd: REPO, stdio: ["ignore", "pipe", "pipe"] });
}
function sha256(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex");
}
function reachable(sha, ref) {
  return spawnSync("git", ["merge-base", "--is-ancestor", sha, ref], { cwd: REPO }).status === 0;
}
function show(treeish, file) {
  return git(["show", `${treeish}:${file}`]);
}
function verifyManifestFromTree(treeish, manifestPath) {
  const text = show(treeish, manifestPath);
  const rows = text
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [hash, ...rest] = line.trim().split(/\s+/);
      return { hash, file: rest.join(" ") };
    });
  const failures = [];
  for (const row of rows) {
    const r = spawnSync("git", ["show", `${treeish}:evidence/r2-fault-poc/${row.file}`], { cwd: REPO });
    if (r.status !== 0) {
      failures.push({ file: row.file, reason: "MISSING" });
      continue;
    }
    if (sha256(r.stdout) !== row.hash) failures.push({ file: row.file, reason: "HASH_MISMATCH" });
  }
  return { manifest: manifestPath, entries: rows.length, failures, ok: failures.length === 0 };
}
function contentChecks(prefix, files) {
  return files.map(({ id, file, includes, excludes }) => {
    const text = show("HEAD", `evidence/r2-fault-poc/${file}`);
    const missing = (includes || []).filter((s) => !text.includes(s));
    const present = (excludes || []).filter((s) => text.includes(s));
    return {
      id,
      file,
      pass: missing.length === 0 && present.length === 0,
      missing_includes: missing,
      present_excludes: present,
    };
  });
}

git(["fetch", "--quiet", "origin", `+refs/heads/${BRANCH}:refs/remotes/origin/${BRANCH}`]);
const head = git(["rev-parse", `origin/${BRANCH}`]);
const headMessage = git(["log", "-1", "--format=%B", `origin/${BRANCH}`]);

const e4Text = show(head, E4_CP);
const e3Text = show(BASE_COMMIT, E3_CP);
const e2Text = show(E2_SHA, E2_CP);
const e4 = parseCheckpoint(e4Text);
const e2 = parseCheckpoint(e2Text);
const e3 = parseCheckpoint(e3Text);

const v4 = validateCheckpoint(e4.value, { epoch: ACTIVE_EPOCH, leaseId: LEASE });
const selectE4 = selectCheckpoint({ text: e4Text, activeEpoch: ACTIVE_EPOCH, activeLease: LEASE });
const selectE2UnderE4 = selectCheckpoint({ text: e2Text, activeEpoch: ACTIVE_EPOCH });
const selectE2UnderE2 = selectCheckpoint({ text: e2Text, activeEpoch: 2 });
const selectE3UnderE4 = selectCheckpoint({ text: e3Text, activeEpoch: ACTIVE_EPOCH });

const cpCommit = e4.value?.last_verified_checkpoint?.commit_sha ?? null;
const cpCommitReachable = cpCommit ? reachable(cpCommit, `origin/${BRANCH}`) : false;

const gateHead = promoterGate({
  commit: { sha: head, message: headMessage },
  checkpoint: e4.value,
  activeEpoch: ACTIVE_EPOCH,
  activeLease: LEASE,
  supersededEpochs: SUPERSEDED,
  hygiene: scanText(e4Text),
  canonical: { headSha: null, expectedOldSha: null },
});

const lsRemote = tryGit(["ls-remote", "origin", ...Object.keys(expectedRefs)]);
const observedRefs = {};
for (const line of lsRemote.stdout.split("\n").filter(Boolean)) {
  const [sha, ref] = line.split(/\s+/);
  observedRefs[ref] = sha;
}
const sealedRefChecks = Object.entries(expectedRefs).map(([ref, expected]) => ({
  ref,
  expected,
  observed: observedRefs[ref] ?? null,
  unchanged: observedRefs[ref] === expected,
}));

const changedFiles = git(["diff", "--name-only", BASE_COMMIT, head]).split("\n").filter(Boolean);
const changedChecks = requiredChangedFiles.map((f) => ({ file: f, changed: changedFiles.includes(f) }));

const acceptedManifest = verifyManifestFromTree(head, "evidence/r2-fault-poc/SHA256SUMS");
const supplementManifest = verifyManifestFromTree(head, "evidence/r2-fault-poc/supplement/SHA256SUMS");
const liveManifest = verifyManifestFromTree(head, "evidence/r2-fault-poc/live-handoff/SHA256SUMS");

const scenarioFiles = fs.readdirSync(path.join(EV, "results")).filter((f) => /^scenario-\d+\.json$/.test(f)).sort();
const scenarioChecks = scenarioFiles.map((f) => {
  const current = sha256(gitBuf(["show", `${head}:evidence/r2-fault-poc/results/${f}`]));
  const accepted = sha256(gitBuf(["show", `${ACCEPTED_PACKAGE}:evidence/r2-fault-poc/results/${f}`]));
  return { file: `results/${f}`, byte_identical_to_accepted: current === accepted };
});

const f4Checks = contentChecks("F4", [
  {
    id: "n5_live_handoff_run",
    file: "supplement/n5-independence.json",
    includes: ["01a23a33-d083-79be-8911-b4bde990baba", "01a23a3b-ac02-7006-bbe9-7b66e6cf305a", "executor_live_handoff_epoch1"],
  },
  {
    id: "readme_runs_and_checkpoint",
    file: "supplement/README.md",
    includes: ["01a23a33-d083", "01a23a3b-ac02", "path-a-repair.json"],
  },
  {
    id: "usage_bundle",
    file: "supplement/usage-executor-reviewer-planner.json",
    includes: ["01a23a33-d083", "01a23a3b-ac02", "theb31_issue_usage_aggregate"],
  },
  {
    id: "collector_attribution",
    file: "lib/live-handoff-collect.mjs",
    includes: ["base.executor_live_handoff_epoch1", "base.reviewer_supplement_planner?.run_id"],
    excludes: ["const executorRow = base.executor_primary_deepseek"],
  },
]);
const f5Checks = contentChecks("F5", [
  {
    id: "blk11_wording",
    file: "supplement/blk-11-route-qualification-supplement.json",
    includes: ["COST_UNKNOWN", "CURSOR_MODELS_POOL", "subscription allowance was consumed"],
    excludes: ['"real_paid_spend"'],
  },
  {
    id: "blk06_wording",
    file: "supplement/blk-06-owner-console-evidence.json",
    includes: ["Combined Composer / Cursor Grok", "THEB-34", "COST_UNKNOWN"],
  },
]);

const builderText = show(head, "evidence/r2-fault-poc/lib/build-path-a-evidence.mjs");
const repairRecordText = show(head, "evidence/r2-fault-poc/supplement/path-a-repair.json");
const noHardcodedFixed = !builderText.includes('status: "FIXED"') && builderText.includes("statusOf(");
const spendWordingOk =
  !repairRecordText.includes("real_paid_quota_consumed") &&
  repairRecordText.includes("subscription_allowance_consumed") &&
  repairRecordText.includes("COST_UNKNOWN");

const checks = {
  required_files_changed: changedChecks.every((c) => c.changed),
  epoch4_checkpoint_valid: v4.ok,
  epoch4_checkpoint_selected: selectE4.accepted,
  sealed_e2_rejected_under_epoch4: !selectE2UnderE4.accepted,
  sealed_e2_rejected_under_epoch2: !selectE2UnderE2.accepted,
  sealed_e3_rejected_under_epoch4: !selectE3UnderE4.accepted,
  checkpoint_commit_reachable: cpCommitReachable,
  promoter_gate_on_pushed_head: gateHead.decision,
  promoter_gate_promoted: gateHead.decision === "PROMOTED",
  sealed_and_protected_refs_unchanged: sealedRefChecks.every((r) => r.unchanged),
  accepted_top_level_manifest_ok: acceptedManifest.ok,
  supplement_manifest_ok: supplementManifest.ok,
  live_handoff_manifest_ok: liveManifest.ok,
  scenarios_byte_identical_to_accepted: scenarioChecks.every((s) => s.byte_identical_to_accepted),
  f4_content_checks_ok: f4Checks.every((c) => c.pass),
  f5_content_checks_ok: f5Checks.every((c) => c.pass),
  no_hardcoded_fixed: noHardcodedFixed,
  spend_wording_ok: spendWordingOk,
  hygiene_ok: scanText(e4Text).ok && scanText(headMessage).ok,
};

const ok = Object.entries(checks).every(([k, v]) =>
  k === "promoter_gate_on_pushed_head" ? v === "PROMOTED" : v === true,
);

const result = {
  schema: "suntory.path-a-verified/v1",
  repair_track: "OPTION_1_NARROW_F4_F5_AND_VALIDATORS",
  generated_at_utc: new Date().toISOString().replace(/\.\d+Z$/, "Z"),
  issue: "THEB-31",
  run_id: "01a23a60-820d-745a-8d4b-d4d9f48a4c50",
  branch: BRANCH,
  pushed_head_sha: head,
  base_commit: BASE_COMMIT,
  checks,
  detail: {
    changed_files: changedChecks,
    all_changed_files: changedFiles,
    epoch4_checkpoint_validation: v4,
    strict_selector_epoch4: { accepted: selectE4.accepted, reason: selectE4.reason },
    strict_selector_e2_under_epoch4: { accepted: selectE2UnderE4.accepted, reason: selectE2UnderE4.reason },
    strict_selector_e2_under_epoch2: { accepted: selectE2UnderE2.accepted, reason: selectE2UnderE2.reason },
    strict_selector_e3_under_epoch4: { accepted: selectE3UnderE4.accepted, reason: selectE3UnderE4.reason },
    checkpoint_commit_sha: cpCommit,
    checkpoint_commit_reachable: cpCommitReachable,
    promoter_gate: { decision: gateHead.decision, checks: gateHead.checks, trailers: gateHead.trailers },
    sealed_ref_checks: sealedRefChecks,
    accepted_top_level_manifest: acceptedManifest,
    supplement_manifest: supplementManifest,
    live_handoff_manifest: liveManifest,
    scenario_checks: scenarioChecks,
    f4_content_checks: f4Checks,
    f5_content_checks: f5Checks,
    no_hardcoded_fixed: noHardcodedFixed,
    spend_wording_ok: spendWordingOk,
  },
  overall: ok ? "PASS" : "FAIL",
};

fs.writeFileSync(OUT, JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result, null, 2));
if (!ok) process.exit(2);
