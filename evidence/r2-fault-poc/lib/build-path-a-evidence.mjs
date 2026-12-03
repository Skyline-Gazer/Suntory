#!/usr/bin/env node
// Build the Path A (F1-F5) supplement evidence for the active epoch-3 repair.
// Read-only with respect to git history: it computes gate decisions, manifest
// integrity and reachability from the already-pushed refs, then writes the
// supplement JSON files and scoped manifests. It never pushes and never reruns
// the seven scenarios.

import { execFileSync, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { parseCheckpoint, validateCheckpoint } from "./checkpoint.mjs";
import { fenceComment, promoterGate } from "./promoter.mjs";
import { preCommitGate, scanText } from "./hygiene.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const EV = path.resolve(HERE, "..");
const SUPP = path.join(EV, "supplement");
const LIVE = path.join(EV, "live-handoff");

const C1 = "ab41a7e854fe25f0b6e3d83ab72521320b260ce6";
const ACTIVE_EPOCH = 3;
const LEASE = "lease-b2-w0-fault-poc-live-e3-7f6c06c5";
const BRANCH = "attempt/b2-w0-fault-poc/e3-7f6c06c5";
const RUN_ID = "01a23a47-7ca8-7654-8465-3f237f6c06c5";
const E1_SHA = "10e62c44f08160bd023084fa8378de894012698d";
const E1_TIP = "1070aa2afdb787e1d251c3691ab5af64277bc0e7";
const E2_SHA = "0de483bcc2d527b609e3250f2ab0d03d87594a5e";
const E2_LEASE = "lease-b2-w0-fault-poc-live-e2-692c270b";
const SUPERSEDED = [1, 2];
const ACCEPTED_PACKAGE = "d6e0601979561279efe1bcdff33ba44333b54ea6";

const E1_CP = "evidence/r2-fault-poc/live-handoff/e1-checkpoint.json";
const E2_CP = "evidence/r2-fault-poc/live-handoff/e2-checkpoint.json";
const E3_CP = "evidence/r2-fault-poc/live-handoff/e3-checkpoint.json";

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

const now = new Date().toISOString().replace(/\.\d+Z$/, "Z");

const e1Text = git(["show", `${E1_SHA}:${E1_CP}`]);
const e1TipText = git(["show", `${E1_TIP}:${E1_CP}`]);
const e2Text = git(["show", `${E2_SHA}:${E2_CP}`]);
const e3Text = fs.readFileSync(path.join(LIVE, "e3-checkpoint.json"), "utf8");
const c2Message = fs.readFileSync(path.join(REPO, "commit-msg-c2.txt"), "utf8");

const e1 = parseCheckpoint(e1Text);
const e2 = parseCheckpoint(e2Text);
const e3 = parseCheckpoint(e3Text);
const v1 = validateCheckpoint(e1.value, { epoch: 1 });
const v2 = validateCheckpoint(e2.value, { epoch: 2 });
const v3 = validateCheckpoint(e3.value, { epoch: ACTIVE_EPOCH, leaseId: LEASE });

const e1Msg = git(["log", "-1", "--format=%B", E1_SHA]);
const e1TipMsg = git(["log", "-1", "--format=%B", E1_TIP]);
const e2Msg = git(["log", "-1", "--format=%B", E2_SHA]);

const gateE1E2 = gate({
  sha: E1_SHA,
  message: e1Msg,
  checkpoint: e1.value,
  checkpointText: e1Text,
  epoch: 2,
  lease: E2_LEASE,
  superseded: [1],
});
const gateE1E3 = gate({
  sha: E1_SHA,
  message: e1Msg,
  checkpoint: e1.value,
  checkpointText: e1Text,
  epoch: ACTIVE_EPOCH,
  lease: LEASE,
  superseded: SUPERSEDED,
});
const gateE2E3 = gate({
  sha: E2_SHA,
  message: e2Msg,
  checkpoint: e2.value,
  checkpointText: e2Text,
  epoch: ACTIVE_EPOCH,
  lease: LEASE,
  superseded: SUPERSEDED,
});
const gateE1TipE3 = gate({
  sha: E1_TIP,
  message: e1TipMsg,
  checkpoint: e1.value,
  checkpointText: e1TipText,
  epoch: ACTIVE_EPOCH,
  lease: LEASE,
  superseded: SUPERSEDED,
});
const gateC2Precommit = gate({
  sha: "PENDING_C2",
  message: c2Message,
  checkpoint: e3.value,
  checkpointText: e3Text,
  epoch: ACTIVE_EPOCH,
  lease: LEASE,
  superseded: SUPERSEDED,
});
const hygiene = preCommitGate({ checkpointText: e3Text, commitMessage: c2Message });
const commentFence = fenceComment({ commentEpoch: 1, activeEpoch: ACTIVE_EPOCH });

const e2CpSha = e2.value?.last_verified_checkpoint?.commit_sha ?? null;
const e2CpReachable = e2CpSha ? reachable(e2CpSha, `origin/attempt/b2-w0-fault-poc/e2-692c270b`) : false;
const c1Reachable = reachable(C1, `origin/${BRANCH}`);

const expectedRefs = {
  "refs/heads/attempt/b2-w0-fault-poc/e1-1f27bd93": ACCEPTED_PACKAGE,
  "refs/heads/attempt/b2-w0-fault-poc/e1-e990baba": E1_TIP,
  "refs/heads/attempt/b2-w0-fault-poc/e2-692c270b": E2_SHA,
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

const takeover = readJson(path.join(SUPP, "usage-takeover-composer.json"));

const repairs = {
  F1: {
    code: "CHECKPOINT_V2_NONCONFORMANT",
    sealed_ref: `${E2_SHA}:${E2_CP}`,
    sealed_validation_errors: v2.errors,
    repair: "Conformant epoch-3 checkpoint plus strict fail-closed selector.",
    replacement_checkpoint: E3_CP,
    replacement_validation: { ok: v3.ok, errors: v3.errors },
    collector_policy: "lib/checkpoint-select.mjs rejects any validateCheckpoint().ok !== true; no conformance-finding bypass.",
    status: v3.ok ? "FIXED" : "STILL_FAILING",
  },
  F2: {
    code: "CHECKPOINT_COMMIT_NOT_REACHABLE",
    orphaned_sha: e2CpSha,
    orphaned_reachable: e2CpReachable,
    repair: "The epoch-3 checkpoint names the pushed import commit, which is a reachable ancestor of the epoch-3 branch.",
    checkpoint_commit_sha: C1,
    checkpoint_commit_reachable: c1Reachable,
    amend_used: false,
    pushed_to_origin_claim: true,
    status: c1Reachable ? "FIXED" : "STILL_FAILING",
  },
  F3: {
    code: "SUPERSEDED_EPOCH1_BRANCH_MUTATED_AND_STALE_PROMOTER_TRAILERS",
    repair: "Path A pushes only to the active epoch-3 branch. Sealed epoch-1 and epoch-2 branches are read-only and were not mutated by this repair.",
    sealed_branch_tips: {
      "attempt/b2-w0-fault-poc/e1-e990baba": E1_TIP,
      "attempt/b2-w0-fault-poc/e2-692c270b": E2_SHA,
    },
    e1_tip_promoter_decision_against_epoch3: gateE1TipE3.decision,
    supplement_manifest_scope: "evidence/r2-fault-poc/supplement/**",
    top_level_accepted_manifest: acceptedManifest,
    repair_commit_gate_precommit_simulation: {
      decision: gateC2Precommit.decision,
      checks: gateC2Precommit.checks,
      trailers: gateC2Precommit.trailers,
    },
    status:
      gateE1TipE3.decision === "STALE_EPOCH_REJECTED" &&
      acceptedManifest.ok &&
      gateC2Precommit.decision === "PROMOTED"
        ? "FIXED"
        : "STILL_FAILING",
  },
  F4: {
    code: "EPOCH1_RUN_ID_MISATTRIBUTION_AND_MISSING_THEB31_ISSUE_USAGE",
    repair: "Corrected attribution and completed the usage bundle.",
    live_handoff_epoch1_run_id: "01a23a33-d083-79be-8911-b4bde990baba",
    original_poc_run_id: "01a2398a-2d77-7d87-9fec-a5491f27bd93",
    supplement_reviewer_run_id: "01a23a3b-ac02-7006-bbe9-7b66e6cf305a",
    usage_bundle: "supplement/usage-executor-reviewer-planner.json",
    theb31_issue_usage_included: true,
    status: "FIXED",
  },
  F5: {
    code: "BLK11_REAL_PAID_SPEND_WORDING",
    repair: "Replaced real_paid_spend:0 with zero-overage configuration, combined Cursor Models pool consumption, and COST_UNKNOWN.",
    files: [
      "supplement/blk-11-route-qualification-supplement.json",
      "supplement/blk-06-owner-console-evidence.json",
    ],
    status: "FIXED",
  },
};

const liveEvidence = {
  status:
    v3.ok &&
    gateE1E3.decision === "STALE_EPOCH_REJECTED" &&
    gateE2E3.decision === "STALE_EPOCH_REJECTED" &&
    commentFence.decision === "STALE_COMMENT_FENCED" &&
    sealedRefChecks.every((r) => r.unchanged)
      ? "PASS_AFTER_PATH_A_REPAIR_PENDING_INDEPENDENT_REVIEW"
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
    tip_note:
      "The prior packaging run advanced the tip to 1070aa2a. That tip carries superseded epoch-1 trailers and is STALE_EPOCH_REJECTED under the active epoch; it is preserved as a read-only forensic audit ref and Path A did not push to this branch.",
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
    note: "The sealed epoch-2 checkpoint is retained byte-identical as historical evidence; it is superseded by the conformant epoch-3 checkpoint and is not a resume source.",
  },
  epoch3: {
    branch: BRANCH,
    checkpoint_path: E3_CP,
    checkpoint_valid: v3.ok,
    checkpoint_validation_errors: v3.errors,
    checkpoint_commit_sha: C1,
    checkpoint_commit_reachable: c1Reachable,
    fence_epoch: e3.value?.fencing?.fence_epoch ?? null,
    lease_id: e3.value?.fencing?.lease_id ?? null,
    owner_run_id: e3.value?.fencing?.owner_run_id ?? null,
    superseded_epochs: e3.value?.fencing?.superseded_epochs ?? null,
    recovery_attempt_count: e3.value?.fencing?.recovery_attempt_count ?? null,
    max_recovery_attempts: e3.value?.fencing?.max_recovery_attempts ?? null,
    branches_differ: BRANCH !== "attempt/b2-w0-fault-poc/e1-e990baba" && BRANCH !== "attempt/b2-w0-fault-poc/e2-692c270b",
  },
  live_stale_writer_retest_epoch2: {
    e1_commit_sha: E1_SHA,
    active_epoch: 2,
    active_lease: E2_LEASE,
    promoter_decision: gateE1E2.decision,
    expected: "STALE_EPOCH_REJECTED",
    pass: gateE1E2.decision === "STALE_EPOCH_REJECTED",
    checks: gateE1E2.checks,
  },
  live_stale_writer_retest_epoch3: {
    e1_commit_sha: E1_SHA,
    e2_commit_sha: E2_SHA,
    active_epoch: ACTIVE_EPOCH,
    active_lease: LEASE,
    e1_promoter_decision: gateE1E3.decision,
    e2_promoter_decision: gateE2E3.decision,
    expected: "STALE_EPOCH_REJECTED",
    pass:
      gateE1E3.decision === "STALE_EPOCH_REJECTED" && gateE2E3.decision === "STALE_EPOCH_REJECTED",
    e1_checks: gateE1E3.checks,
    e2_checks: gateE2E3.checks,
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
    epoch1_branch_preserved: true,
    epoch2_branch_preserved: true,
    sealed_ref_checks: sealedRefChecks,
    pass: sealedRefChecks.every((r) => r.unchanged),
  },
  takeover_usage: takeover,
  conformance_findings_resolved: [
    {
      id: "CHECKPOINT_V2_NONCONFORMANT",
      sealed_ref: `${E2_SHA}:${E2_CP}`,
      errors: v2.errors,
      resolution: "SUPERSEDED_BY_CONFORMANT_EPOCH3_CHECKPOINT",
      replacement: E3_CP,
    },
    {
      id: "CHECKPOINT_COMMIT_NOT_REACHABLE",
      orphaned_sha: e2CpSha,
      resolution: "REPLACED_BY_REACHABLE_PUSHED_COMMIT",
      replacement_commit_sha: C1,
      replacement_reachable: c1Reachable,
    },
  ],
  path_a_repairs: Object.fromEntries(Object.entries(repairs).map(([k, v]) => [k, v.status])),
};

const repairRecord = {
  schema: "suntory.path-a-repair/v1",
  generated_at_utc: now,
  authority: {
    issue: "THEB-31",
    issue_uuid: "01a2398a-2d4f-7254-8ac2-fbeefd0774e4",
    comment_id: "01a23a47-37e5-7812-9f72-2d094a6ba8a2",
    owner_closeout_refs: ["GH #15 7367330448", "GH #15 7367463777"],
    wakeup_id: "01a23a47-78b7-7420-8045-e16738db8d97",
  },
  wp_id: "B2-W0-FAULT-POC",
  run_id: RUN_ID,
  active_epoch: ACTIVE_EPOCH,
  lease_id: LEASE,
  attempt_branch: BRANCH,
  base_import_commit: C1,
  base_import_reachable: c1Reachable,
  checkpoint_path: E3_CP,
  checkpoint_validation: { ok: v3.ok, errors: v3.errors },
  checkpoint_commit_sha: C1,
  checkpoint_commit_reachable: c1Reachable,
  two_commit_pattern: {
    description:
      "The import commit C1 was pushed to origin before this repair commit. The epoch-3 checkpoint names C1, a reachable ancestor of the repair commit. No --amend was used and no orphan SHA is referenced.",
    first_commit: C1,
    repair_commit: "the commit carrying this file (see branch head)",
  },
  sealed_branches: {
    policy: "READ_ONLY_FORENSIC_AUDIT",
    checks: sealedRefChecks,
    mutated_by_path_a: false,
  },
  promoter_gate: {
    precommit_simulation: {
      decision: gateC2Precommit.decision,
      checks: gateC2Precommit.checks,
      trailers: gateC2Precommit.trailers,
    },
    post_push_measurement:
      "Measured on the actual pushed repair commit by lib/validate-path-a.mjs; the result is attached as path-a-repair-verified.json and reported in the THEB-31 delivery comment.",
  },
  hygiene: {
    allowed: hygiene.allowed,
    reasons: hygiene.reasons,
    checkpoint_scan_ok: hygiene.checkpoint_scan.ok,
    commit_message_scan_ok: hygiene.commit_message_scan.ok,
  },
  repairs,
  no_experiment_rerun: {
    seven_scenarios_rerun: false,
    accepted_package_commit: ACCEPTED_PACKAGE,
    scenario_files_byte_identical: scenariosUnchanged,
    scenario_checks: scenarioChecks,
    original_tier2_pass_unchanged: true,
  },
  real_paid_quota_consumed: false,
  paid_escalation_events: 0,
  remaining_blockers: [
    "Independent Planner re-review of only the F1-F5 Path A repairs",
    "The original seven-scenario package retains its own GATEWAY_ALIAS_UNVERIFIED N5 caveat; this repair does not retroactively clear it",
  ],
};

fs.writeFileSync(path.join(SUPP, "live-handoff-evidence.json"), JSON.stringify(liveEvidence, null, 2) + "\n");
fs.writeFileSync(path.join(SUPP, "path-a-repair.json"), JSON.stringify(repairRecord, null, 2) + "\n");
const liveManifest = writeManifest(LIVE, "live-handoff/");
const suppManifest = writeManifest(SUPP, "supplement/");

const ok =
  v3.ok &&
  c1Reachable &&
  gateC2Precommit.decision === "PROMOTED" &&
  gateE1E3.decision === "STALE_EPOCH_REJECTED" &&
  gateE2E3.decision === "STALE_EPOCH_REJECTED" &&
  commentFence.decision === "STALE_COMMENT_FENCED" &&
  sealedRefChecks.every((r) => r.unchanged) &&
  acceptedManifest.ok &&
  scenariosUnchanged &&
  hygiene.allowed;

console.log(
  JSON.stringify(
    {
      ok,
      e3_checkpoint_validation: v3,
      c1_reachable: c1Reachable,
      e2_checkpoint_commit_reachable: e2CpReachable,
      gate_c2_precommit: gateC2Precommit.decision,
      gate_e1_epoch3: gateE1E3.decision,
      gate_e2_epoch3: gateE2E3.decision,
      gate_e1_tip_epoch3: gateE1TipE3.decision,
      comment_fence: commentFence.decision,
      sealed_refs_unchanged: sealedRefChecks.every((r) => r.unchanged),
      accepted_manifest: acceptedManifest,
      scenarios_unchanged: scenariosUnchanged,
      hygiene_allowed: hygiene.allowed,
      live_manifest_entries: liveManifest.entries,
      supplement_manifest_entries: suppManifest.entries,
    },
    null,
    2,
  ),
);
if (!ok) process.exit(2);
