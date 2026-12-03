#!/usr/bin/env node
// Build the Option 1 (narrow F4/F5 + validator) evidence for the active epoch-4
// repair. Read-only with respect to git history. It computes every repair
// status from actual file content and real refs; it never hardcodes "FIXED".
//
// It writes the supplement JSON files and the scoped manifests. It never pushes
// and never reruns the seven scenarios.

import { execFileSync, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { parseCheckpoint, validateCheckpoint } from "./checkpoint.mjs";
import { selectCheckpoint } from "./checkpoint-select.mjs";
import { fenceComment, promoterGate } from "./promoter.mjs";
import { preCommitGate, scanText } from "./hygiene.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const EV = path.resolve(HERE, "..");
const SUPP = path.join(EV, "supplement");
const LIVE = path.join(EV, "live-handoff");

const ACTIVE_EPOCH = Number(process.env.ACTIVE_EPOCH || 4);
const LEASE = process.env.ACTIVE_LEASE || "lease-b2-w0-fault-poc-live-e4-f48a4c50";
const BRANCH = process.env.ACTIVE_BRANCH || "attempt/b2-w0-fault-poc/e4-f48a4c50";
const RUN_ID = process.env.ACTIVE_RUN_ID || "01a23a60-820d-745a-8d4b-d4d9f48a4c50";
const BASE_COMMIT = process.env.BASE_COMMIT || "3927fd04ac35e3e4122c5eaa1c944ad749b55d0c";
const BASE_REF = process.env.BASE_REF || "origin/attempt/b2-w0-fault-poc/e3-7f6c06c5";
const E1_SHA = "10e62c44f08160bd023084fa8378de894012698d";
const E1_TIP = "1070aa2afdb787e1d251c3691ab5af64277bc0e7";
const E2_SHA = "0de483bcc2d527b609e3250f2ab0d03d87594a5e";
const E2_LEASE = "lease-b2-w0-fault-poc-live-e2-692c270b";
const E3_SHA = "3927fd04ac35e3e4122c5eaa1c944ad749b55d0c";
const E3_LEASE = "lease-b2-w0-fault-poc-live-e3-7f6c06c5";
const SUPERSEDED = [1, 2, 3];
const ACCEPTED_PACKAGE = "d6e0601979561279efe1bcdff33ba44333b54ea6";

const E1_CP = "evidence/r2-fault-poc/live-handoff/e1-checkpoint.json";
const E2_CP = "evidence/r2-fault-poc/live-handoff/e2-checkpoint.json";
const E3_CP = "evidence/r2-fault-poc/live-handoff/e3-checkpoint.json";
const E4_CP = "evidence/r2-fault-poc/live-handoff/e4-checkpoint.json";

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
function readJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}
function readText(rel) {
  return fs.readFileSync(path.join(EV, rel), "utf8");
}
function reachable(sha, ref) {
  return spawnSync("git", ["merge-base", "--is-ancestor", sha, ref], { cwd: REPO }).status === 0;
}
function gate({ sha, message, checkpoint, checkpointText, epoch, lease, superseded }) {
  return promoterGate({
    commit: { sha, message },
    checkpoint,
    activeEpoch: epoch,
    activeLease: lease,
    supersededEpochs: superseded,
    hygiene: scanText(checkpointText),
    canonical: { headSha: null, expectedOldSha: null },
  });
}
function verifyManifest(baseDir, manifestRel) {
  const rows = fs
    .readFileSync(path.join(baseDir, manifestRel), "utf8")
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [hash, ...rest] = line.trim().split(/\s+/);
      return { hash, file: rest.join(" ") };
    });
  const failures = [];
  for (const row of rows) {
    const abs = path.join(baseDir, row.file);
    if (!fs.existsSync(abs)) {
      failures.push({ file: row.file, reason: "MISSING" });
      continue;
    }
    if (sha256(fs.readFileSync(abs)) !== row.hash) failures.push({ file: row.file, reason: "HASH_MISMATCH" });
  }
  return { manifest: manifestRel, entries: rows.length, failures, ok: failures.length === 0 };
}
function writeManifest(dir, relPrefix, exclude = ["SHA256SUMS"]) {
  const files = fs
    .readdirSync(dir)
    .filter((f) => !exclude.includes(f))
    .filter((f) => fs.statSync(path.join(dir, f)).isFile())
    .sort();
  const lines = files.map((f) => `${sha256(fs.readFileSync(path.join(dir, f)))}  ${relPrefix}${f}`);
  fs.writeFileSync(path.join(dir, "SHA256SUMS"), lines.join("\n") + "\n");
  return { entries: lines.length, files };
}
function check(id, ok, detail) {
  return { id, pass: Boolean(ok), detail };
}

const now = new Date().toISOString().replace(/\.\d+Z$/, "Z");

const e1Text = git(["show", `${E1_SHA}:${E1_CP}`]);
const e1TipText = git(["show", `${E1_TIP}:${E1_CP}`]);
const e2Text = git(["show", `${E2_SHA}:${E2_CP}`]);
const e3Text = git(["show", `${E3_SHA}:${E3_CP}`]);
const e4Text = fs.readFileSync(path.join(EV, "live-handoff", "e4-checkpoint.json"), "utf8");
const c3Message = fs.readFileSync(path.join(REPO, "commit-msg-c3.txt"), "utf8");

const e1 = parseCheckpoint(e1Text);
const e2 = parseCheckpoint(e2Text);
const e3 = parseCheckpoint(e3Text);
const e4 = parseCheckpoint(e4Text);
const v1 = validateCheckpoint(e1.value, { epoch: 1 });
const v2 = validateCheckpoint(e2.value, { epoch: 2 });
const v3 = validateCheckpoint(e3.value, { epoch: 3 });
const v4 = validateCheckpoint(e4.value, { epoch: ACTIVE_EPOCH, leaseId: LEASE });

const selectE4 = selectCheckpoint({ text: e4Text, activeEpoch: ACTIVE_EPOCH, activeLease: LEASE });
const selectE2UnderE4 = selectCheckpoint({ text: e2Text, activeEpoch: ACTIVE_EPOCH });
const selectE2UnderE2 = selectCheckpoint({ text: e2Text, activeEpoch: 2 });
const selectE3UnderE4 = selectCheckpoint({ text: e3Text, activeEpoch: ACTIVE_EPOCH });

const e1Msg = git(["log", "-1", "--format=%B", E1_SHA]);
const e1TipMsg = git(["log", "-1", "--format=%B", E1_TIP]);
const e2Msg = git(["log", "-1", "--format=%B", E2_SHA]);
const e3Msg = git(["log", "-1", "--format=%B", E3_SHA]);

const gateE1E4 = gate({
  sha: E1_SHA,
  message: e1Msg,
  checkpoint: e1.value,
  checkpointText: e1Text,
  epoch: ACTIVE_EPOCH,
  lease: LEASE,
  superseded: SUPERSEDED,
});
const gateE2E4 = gate({
  sha: E2_SHA,
  message: e2Msg,
  checkpoint: e2.value,
  checkpointText: e2Text,
  epoch: ACTIVE_EPOCH,
  lease: LEASE,
  superseded: SUPERSEDED,
});
const gateE3E4 = gate({
  sha: E3_SHA,
  message: e3Msg,
  checkpoint: e3.value,
  checkpointText: e3Text,
  epoch: ACTIVE_EPOCH,
  lease: LEASE,
  superseded: SUPERSEDED,
});
const gateE1TipE4 = gate({
  sha: E1_TIP,
  message: e1TipMsg,
  checkpoint: e1.value,
  checkpointText: e1TipText,
  epoch: ACTIVE_EPOCH,
  lease: LEASE,
  superseded: SUPERSEDED,
});
const gateC3Precommit = gate({
  sha: "PENDING_C3",
  message: c3Message,
  checkpoint: e4.value,
  checkpointText: e4Text,
  epoch: ACTIVE_EPOCH,
  lease: LEASE,
  superseded: SUPERSEDED,
});
const hygiene = preCommitGate({ checkpointText: e4Text, commitMessage: c3Message });
const commentFence = fenceComment({ commentEpoch: 1, activeEpoch: ACTIVE_EPOCH });

const baseReachableLocal = reachable(BASE_COMMIT, "HEAD");
const baseReachableOrigin = reachable(BASE_COMMIT, BASE_REF);
const e2CpSha = e2.value?.last_verified_checkpoint?.commit_sha ?? null;
const e2CpReachable = e2CpSha ? reachable(e2CpSha, `origin/attempt/b2-w0-fault-poc/e2-692c270b`) : false;

const expectedRefs = {
  "refs/heads/attempt/b2-w0-fault-poc/e1-1f27bd93": ACCEPTED_PACKAGE,
  "refs/heads/attempt/b2-w0-fault-poc/e1-e990baba": E1_TIP,
  "refs/heads/attempt/b2-w0-fault-poc/e2-692c270b": E2_SHA,
  "refs/heads/attempt/b2-w0-fault-poc/e3-7f6c06c5": E3_SHA,
  "refs/heads/dev": "f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2",
  "refs/heads/main": "9df2a1a2ebe895c277ea267434476acff7758fd6",
  "refs/heads/research/round2-neon-planning-closeout": "84e06ad5cce7da3546ef87e1f64fccbf1e654ebe",
};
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

const acceptedManifest = verifyManifest(EV, "SHA256SUMS");
const scenarioFiles = fs.readdirSync(path.join(EV, "results")).filter((f) => /^scenario-\d+\.json$/.test(f)).sort();
const scenarioChecks = scenarioFiles.map((f) => {
  const current = sha256(fs.readFileSync(path.join(EV, "results", f)));
  const accepted = sha256(gitBuf(["show", `${ACCEPTED_PACKAGE}:evidence/r2-fault-poc/results/${f}`]));
  return { file: `results/${f}`, byte_identical_to_accepted: current === accepted };
});
const scenariosUnchanged = scenarioChecks.every((s) => s.byte_identical_to_accepted);

// --- content-based F4 / F5 checks (no hardcoded status) --------------------
const n5Text = readText("supplement/n5-independence.json");
const readmeText = readText("supplement/README.md");
const usageText = readText("supplement/usage-executor-reviewer-planner.json");
const collectorText = readText("lib/live-handoff-collect.mjs");
const blk11Text = readText("supplement/blk-11-route-qualification-supplement.json");
const blk06Text = readText("supplement/blk-06-owner-console-evidence.json");

const f4Checks = [
  check("n5_live_handoff_run", n5Text.includes("01a23a33-d083-79be-8911-b4bde990baba"), "n5 names the live-handoff epoch-1 run"),
  check("n5_review_run", n5Text.includes("01a23a3b-ac02-7006-bbe9-7b66e6cf305a"), "n5 names the completed supplement review run"),
  check("n5_live_handoff_channel", n5Text.includes("executor_live_handoff_epoch1"), "n5 has a dedicated live-handoff channel"),
  check("readme_live_handoff_run", readmeText.includes("01a23a33-d083"), "README attributes the live-handoff run"),
  check("readme_review_run", readmeText.includes("01a23a3b-ac02"), "README lists the supplement review run"),
  check("readme_e3_e4_checkpoint", /e[34]-checkpoint\.json/.test(readmeText), "README references the replacement checkpoint"),
  check("readme_path_a_record", readmeText.includes("path-a-repair.json"), "README references the repair record"),
  check("usage_live_handoff_run", usageText.includes("01a23a33-d083"), "usage bundle includes the live-handoff run"),
  check("usage_review_run", usageText.includes("01a23a3b-ac02"), "usage bundle includes the review run"),
  check("usage_theb31_aggregate", usageText.includes("theb31_issue_usage_aggregate"), "usage bundle includes the THEB-31 aggregate"),
  check("collector_reads_live_handoff", collectorText.includes("base.executor_live_handoff_epoch1"), "collector reads executor_live_handoff_epoch1"),
  check("collector_no_primary_misattribution", !collectorText.includes("const executorRow = base.executor_primary_deepseek"), "collector no longer sources the N5 executor row from the original PoC run"),
  check("collector_review_run", collectorText.includes("base.reviewer_supplement_planner?.run_id"), "collector reads the supplement review run id"),
];
const f4Ok = f4Checks.every((c) => c.pass);

const f5Checks = [
  check("blk11_no_real_paid_spend", !blk11Text.includes('"real_paid_spend"'), "blk-11 no longer contains real_paid_spend: 0"),
  check("blk11_cost_unknown", blk11Text.includes("COST_UNKNOWN"), "blk-11 states COST_UNKNOWN"),
  check("blk11_pool", blk11Text.includes("CURSOR_MODELS_POOL"), "blk-11 names the Cursor Models pool"),
  check("blk11_allowance_consumed", /subscription allowance was consumed|subscription_allowance_consumed/.test(blk11Text), "blk-11 states the subscription allowance was consumed"),
  check("blk11_charges_not_itemized", /Historical charges are not separately itemized|historical_charges_itemized/.test(blk11Text), "blk-11 states historical charges are not itemized"),
  check("blk06_combined_pool", blk06Text.includes("Combined Composer / Cursor Grok"), "blk-06 names the combined Composer / Cursor Grok pool"),
  check("blk06_theb34", blk06Text.includes("THEB-34"), "blk-06 cites the THEB-34 Standard readback"),
  check("blk06_cost_unknown", blk06Text.includes("COST_UNKNOWN"), "blk-06 keeps economic cost COST_UNKNOWN"),
];
const f5Ok = f5Checks.every((c) => c.pass);

const f1Ok = v4.ok && selectE4.accepted && !selectE2UnderE4.accepted && !selectE2UnderE2.accepted;
const f2Ok = baseReachableLocal && baseReachableOrigin;
const f3Ok =
  sealedRefChecks.every((r) => r.unchanged) &&
  acceptedManifest.ok &&
  gateC3Precommit.decision === "PROMOTED" &&
  [gateE1E4, gateE2E4, gateE3E4, gateE1TipE4].every((g) => g.decision === "STALE_EPOCH_REJECTED");

const statusOf = (ok) => (ok ? "FIXED" : "STILL_FAILING");

const takeover = readJson(path.join(SUPP, "usage-takeover-composer.json"));

const repairs = {
  F1: {
    code: "CHECKPOINT_V2_NONCONFORMANT",
    repair: "The active epoch-4 checkpoint is conformant and the strict selector rejects the sealed non-conformant epoch-2 checkpoint.",
    active_checkpoint: E4_CP,
    active_validation: { ok: v4.ok, errors: v4.errors },
    strict_selector_active: { accepted: selectE4.accepted, reason: selectE4.reason },
    strict_selector_sealed_e2_epoch4: { accepted: selectE2UnderE4.accepted, reason: selectE2UnderE4.reason },
    strict_selector_sealed_e2_epoch2: { accepted: selectE2UnderE2.accepted, reason: selectE2UnderE2.reason },
    checks: [
      check("active_checkpoint_valid", v4.ok, "epoch-4 checkpoint validates"),
      check("active_checkpoint_selected", selectE4.accepted, "strict selector accepts the epoch-4 checkpoint"),
      check("sealed_e2_rejected_under_epoch4", !selectE2UnderE4.accepted, "sealed e2 checkpoint rejected under epoch 4"),
      check("sealed_e2_rejected_under_epoch2", !selectE2UnderE2.accepted, "sealed e2 checkpoint rejected under epoch 2"),
    ],
    status: statusOf(f1Ok),
  },
  F2: {
    code: "CHECKPOINT_COMMIT_NOT_REACHABLE",
    repair: "The epoch-4 checkpoint names the pushed epoch-3 head, a reachable ancestor of the epoch-4 branch.",
    base_commit: BASE_COMMIT,
    base_reachable_local: baseReachableLocal,
    base_reachable_on_origin: baseReachableOrigin,
    base_ref: BASE_REF,
    amend_used: false,
    checks: [
      check("base_reachable_local", baseReachableLocal, "base commit is an ancestor of HEAD"),
      check("base_reachable_origin", baseReachableOrigin, "base commit is an ancestor of the pushed base ref"),
    ],
    status: statusOf(f2Ok),
  },
  F3: {
    code: "SUPERSEDED_EPOCH1_BRANCH_MUTATED_AND_STALE_PROMOTER_TRAILERS",
    repair: "Option 1 pushes only to the active epoch-4 branch. The sealed epoch-1, epoch-2, and epoch-3 branches are read-only.",
    sealed_branch_tips: {
      "attempt/b2-w0-fault-poc/e1-e990baba": E1_TIP,
      "attempt/b2-w0-fault-poc/e2-692c270b": E2_SHA,
      "attempt/b2-w0-fault-poc/e3-7f6c06c5": E3_SHA,
    },
    stale_gate_decisions: {
      e1_commit: gateE1E4.decision,
      e2_commit: gateE2E4.decision,
      e3_commit: gateE3E4.decision,
      e1_tip: gateE1TipE4.decision,
    },
    top_level_accepted_manifest: acceptedManifest,
    repair_commit_gate_precommit_simulation: {
      decision: gateC3Precommit.decision,
      checks: gateC3Precommit.checks,
      trailers: gateC3Precommit.trailers,
    },
    checks: [
      check("sealed_refs_unchanged", sealedRefChecks.every((r) => r.unchanged), "protected and sealed refs unchanged"),
      check("accepted_manifest_ok", acceptedManifest.ok, "accepted top-level manifest verifies"),
      check("repair_commit_promoted", gateC3Precommit.decision === "PROMOTED", "pre-commit gate simulation is PROMOTED"),
      check(
        "stale_commits_rejected",
        [gateE1E4, gateE2E4, gateE3E4, gateE1TipE4].every((g) => g.decision === "STALE_EPOCH_REJECTED"),
        "all prior-epoch commits are STALE_EPOCH_REJECTED under epoch 4",
      ),
    ],
    status: statusOf(f3Ok),
  },
  F4: {
    code: "EPOCH1_RUN_ID_MISATTRIBUTION_AND_MISSING_THEB31_ISSUE_USAGE",
    repair: "Committed the corrected n5-independence.json, README.md, usage bundle, and collector run attribution.",
    live_handoff_epoch1_run_id: "01a23a33-d083-79be-8911-b4bde990baba",
    original_poc_run_id: "01a2398a-2d77-7d87-9fec-a5491f27bd93",
    supplement_reviewer_run_id: "01a23a3b-ac02-7006-bbe9-7b66e6cf305a",
    files: [
      "supplement/n5-independence.json",
      "supplement/README.md",
      "supplement/usage-executor-reviewer-planner.json",
      "lib/live-handoff-collect.mjs",
    ],
    content_checks: f4Checks,
    status: statusOf(f4Ok),
  },
  F5: {
    code: "BLK11_REAL_PAID_SPEND_WORDING",
    repair: "Committed the corrected blk-11 and blk-06 wording.",
    files: [
      "supplement/blk-11-route-qualification-supplement.json",
      "supplement/blk-06-owner-console-evidence.json",
    ],
    content_checks: f5Checks,
    status: statusOf(f5Ok),
  },
};

const liveEvidence = {
  status:
    v4.ok &&
    gateE1E4.decision === "STALE_EPOCH_REJECTED" &&
    gateE2E4.decision === "STALE_EPOCH_REJECTED" &&
    gateE3E4.decision === "STALE_EPOCH_REJECTED" &&
    commentFence.decision === "STALE_COMMENT_FENCED" &&
    sealedRefChecks.every((r) => r.unchanged)
      ? "PASS_AFTER_OPTION1_REPAIR_PENDING_INDEPENDENT_REVIEW"
      : "FAIL",
  generated_at_utc: now,
  sandbox_issue: "01a23a36-a74b-7bfb-a5b0-6b28ef0acabf",
  active_epoch: ACTIVE_EPOCH,
  attribution_note:
    "Live cross-runtime handoff epoch 1 is run 01a23a33-d083-79be-8911-b4bde990baba. Run 01a2398a-2d77-7d87-9fec-a5491f27bd93 is the original seven-scenario PoC run and is not the live-handoff owner.",
  epoch1: {
    branch: "attempt/b2-w0-fault-poc/e1-e990baba",
    owner_run_id: "01a23a33-d083-79be-8911-b4bde990baba",
    head_sha: E1_SHA,
    checkpoint_commit: e1.value?.last_verified_checkpoint?.commit_sha ?? null,
    checkpoint_valid: v1.ok,
    still_present_on_origin: true,
    sealed_read_only: true,
    current_tip_sha: E1_TIP,
  },
  epoch2: {
    branch: "attempt/b2-w0-fault-poc/e2-692c270b",
    head_sha: E2_SHA,
    checkpoint_path: E2_CP,
    checkpoint_valid: v2.ok,
    checkpoint_validation_errors: v2.errors,
    checkpoint_commit_sha: e2CpSha,
    checkpoint_commit_reachable: e2CpReachable,
    sealed_read_only: true,
    superseded_by_epoch: 3,
  },
  epoch3: {
    branch: "attempt/b2-w0-fault-poc/e3-7f6c06c5",
    head_sha: E3_SHA,
    checkpoint_path: E3_CP,
    checkpoint_valid: v3.ok,
    checkpoint_validation_errors: v3.errors,
    sealed_read_only: true,
    superseded_by_epoch: 4,
    note: "The epoch-3 checkpoint remains valid historical evidence; the Option 1 repair is published on epoch 4.",
  },
  epoch4: {
    branch: BRANCH,
    checkpoint_path: E4_CP,
    checkpoint_valid: v4.ok,
    checkpoint_validation_errors: v4.errors,
    checkpoint_commit_sha: BASE_COMMIT,
    checkpoint_commit_reachable_local: baseReachableLocal,
    checkpoint_commit_reachable_on_origin: baseReachableOrigin,
    fence_epoch: e4.value?.fencing?.fence_epoch ?? null,
    lease_id: e4.value?.fencing?.lease_id ?? null,
    owner_run_id: e4.value?.fencing?.owner_run_id ?? null,
    superseded_epochs: e4.value?.fencing?.superseded_epochs ?? null,
    recovery_attempt_count: e4.value?.fencing?.recovery_attempt_count ?? null,
    max_recovery_attempts: e4.value?.fencing?.max_recovery_attempts ?? null,
  },
  live_stale_writer_retest_epoch4: {
    e1_commit_sha: E1_SHA,
    e2_commit_sha: E2_SHA,
    e3_commit_sha: E3_SHA,
    active_epoch: ACTIVE_EPOCH,
    active_lease: LEASE,
    decisions: {
      e1: gateE1E4.decision,
      e2: gateE2E4.decision,
      e3: gateE3E4.decision,
      e1_tip: gateE1TipE4.decision,
    },
    expected: "STALE_EPOCH_REJECTED",
    pass: [gateE1E4, gateE2E4, gateE3E4, gateE1TipE4].every((g) => g.decision === "STALE_EPOCH_REJECTED"),
  },
  live_comment_fencing: {
    stale_comment_id: "01a23a38-a6ee-7675-823a-20f70762bd3c",
    stale_comment_epoch: 1,
    active_epoch: ACTIVE_EPOCH,
    decision: commentFence.decision,
    expected: "STALE_COMMENT_FENCED",
    pass: commentFence.decision === "STALE_COMMENT_FENCED",
  },
  no_forced_cleanup: {
    sealed_ref_checks: sealedRefChecks,
    pass: sealedRefChecks.every((r) => r.unchanged),
  },
  takeover_usage: takeover,
  conformance_findings_resolved: [
    {
      id: "CHECKPOINT_V2_NONCONFORMANT",
      sealed_ref: `${E2_SHA}:${E2_CP}`,
      errors: v2.errors,
      resolution: "SUPERSEDED_BY_CONFORMANT_ACTIVE_EPOCH_CHECKPOINT",
      replacement: E4_CP,
    },
    {
      id: "CHECKPOINT_COMMIT_NOT_REACHABLE",
      orphaned_sha: e2CpSha,
      resolution: "REPLACED_BY_REACHABLE_PUSHED_COMMIT",
      replacement_commit_sha: BASE_COMMIT,
      replacement_reachable: baseReachableOrigin,
    },
  ],
  option1_repairs: Object.fromEntries(Object.entries(repairs).map(([k, v]) => [k, v.status])),
};

const spendAccounting = {
  incremental_overage_spend_configured: "DISABLED_BY_OWNER_CONSOLE",
  on_demand_spending: "Disabled",
  monthly_limit: "Disabled",
  subscription_allowance_consumed: true,
  subscription_pool: "CURSOR_MODELS_POOL (combined Composer / Cursor Grok)",
  historical_charges_itemized: false,
  economic_cost: "COST_UNKNOWN",
  wording:
    "Zero incremental overage spend is configured (On-Demand Spending Disabled; Monthly Limit Disabled), and the Pro $20/mo subscription allowance was consumed by the Composer takeover run from the combined Cursor Models pool. Historical charges are not separately itemized, so economic cost remains COST_UNKNOWN rather than $0.00.",
};

const repairRecord = {
  schema: "suntory.path-a-repair/v1",
  repair_track: "OPTION_1_NARROW_F4_F5_AND_VALIDATORS",
  generated_at_utc: now,
  authority: {
    issue: "THEB-31",
    issue_uuid: "01a2398a-2d4f-7254-8ac2-fbeefd0774e4",
    comment_id: "01a23a60-4358-7017-89ea-36974a8cf959",
    review_comment_id: "01a23a5d-6f1f-7e1d-b456-a2f53c5297eb",
    owner_closeout_refs: ["GH #15 7367330448", "GH #15 7367463777"],
    wakeup_id: "01a23a60-7e38-75c0-811b-96965090fe4c",
  },
  wp_id: "B2-W0-FAULT-POC",
  run_id: RUN_ID,
  active_epoch: ACTIVE_EPOCH,
  lease_id: LEASE,
  attempt_branch: BRANCH,
  base_commit: BASE_COMMIT,
  base_commit_reachable_local: baseReachableLocal,
  base_commit_reachable_on_origin: baseReachableOrigin,
  base_ref: BASE_REF,
  checkpoint_path: E4_CP,
  checkpoint_validation: { ok: v4.ok, errors: v4.errors },
  checkpoint_commit_sha: BASE_COMMIT,
  non_amend_child_commit: {
    parent: BASE_COMMIT,
    description:
      "The Option 1 repair is a non-amending child of the pushed epoch-3 head. The epoch-4 checkpoint names the parent, which stays reachable.",
  },
  sealed_branches: {
    policy: "READ_ONLY_FORENSIC_AUDIT",
    checks: sealedRefChecks,
    mutated_by_option1: false,
  },
  promoter_gate: {
    precommit_simulation: {
      decision: gateC3Precommit.decision,
      checks: gateC3Precommit.checks,
      trailers: gateC3Precommit.trailers,
    },
    post_push_measurement:
      "Measured on the actual pushed epoch-4 commit by lib/validate-path-a.mjs; the result is attached as path-a-repair-verified.json and reported in the THEB-31 delivery comment.",
  },
  hygiene: {
    allowed: hygiene.allowed,
    reasons: hygiene.reasons,
    checkpoint_scan_ok: hygiene.checkpoint_scan.ok,
    commit_message_scan_ok: hygiene.commit_message_scan.ok,
  },
  repairs,
  spend_accounting: spendAccounting,
  paid_escalation_events: 0,
  no_experiment_rerun: {
    seven_scenarios_rerun: false,
    accepted_package_commit: ACCEPTED_PACKAGE,
    scenario_files_byte_identical: scenariosUnchanged,
    scenario_checks: scenarioChecks,
    original_tier2_pass_unchanged: true,
  },
  reviewer_verified_items: {
    reviewer_run_id: "01a23a50-adf4-7495-ae30-85fcdf7ca8c3",
    F1: "PASS",
    F2: "PASS",
    F3: "PASS",
    note: "F1-F3 were independently verified PASS by the Planner; Option 1 does not re-litigate them.",
  },
  remaining_blockers: [
    "Independent Planner re-review of the Option 1 F4/F5 and validator repairs",
    "The original seven-scenario package retains its own GATEWAY_ALIAS_UNVERIFIED N5 caveat; this repair does not retroactively clear it",
  ],
};

fs.writeFileSync(path.join(SUPP, "live-handoff-evidence.json"), JSON.stringify(liveEvidence, null, 2) + "\n");
fs.writeFileSync(path.join(SUPP, "path-a-repair.json"), JSON.stringify(repairRecord, null, 2) + "\n");
const liveManifest = writeManifest(LIVE, "live-handoff/");
const suppManifest = writeManifest(SUPP, "supplement/");

const ok =
  f1Ok &&
  f2Ok &&
  f3Ok &&
  f4Ok &&
  f5Ok &&
  hygiene.allowed &&
  scenariosUnchanged &&
  acceptedManifest.ok;

console.log(
  JSON.stringify(
    {
      ok,
      active_epoch: ACTIVE_EPOCH,
      checkpoint_validation: v4,
      base_reachable_local: baseReachableLocal,
      base_reachable_origin: baseReachableOrigin,
      strict_selector_active: selectE4.accepted,
      strict_selector_sealed_e2: selectE2UnderE4.accepted,
      gate_c3_precommit: gateC3Precommit.decision,
      stale_gate_decisions: {
        e1: gateE1E4.decision,
        e2: gateE2E4.decision,
        e3: gateE3E4.decision,
        e1_tip: gateE1TipE4.decision,
      },
      sealed_refs_unchanged: sealedRefChecks.every((r) => r.unchanged),
      accepted_manifest: acceptedManifest,
      scenarios_unchanged: scenariosUnchanged,
      hygiene_allowed: hygiene.allowed,
      f4_ok: f4Ok,
      f5_ok: f5Ok,
      f4_failures: f4Checks.filter((c) => !c.pass),
      f5_failures: f5Checks.filter((c) => !c.pass),
      live_manifest_entries: liveManifest.entries,
      supplement_manifest_entries: suppManifest.entries,
      repair_statuses: Object.fromEntries(Object.entries(repairs).map(([k, v]) => [k, v.status])),
    },
    null,
    2,
  ),
);
if (!ok) process.exit(2);
