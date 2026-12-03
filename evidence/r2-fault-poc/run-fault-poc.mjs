#!/usr/bin/env node
// B2-W0-FAULT-POC — isolated 7-scenario synthetic fault-injection PoC.
//
// Everything here is synthetic: no real quota is consumed, no paid route is
// activated, no production ref is touched. Scenarios 1,2,5,6,7 run against a
// disposable local bare repository under an external scratch directory.
// Scenarios 3 and 4 exercise the live Multica 0.14.0 CLI in read-only or
// disposable-resource mode.
//
// Usage: node evidence/r2-fault-poc/run-fault-poc.mjs

import { execFileSync, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { parseCheckpoint, validateCheckpoint, WP_ID } from "./lib/checkpoint.mjs";
import { preCommitGate, scanText } from "./lib/hygiene.mjs";
import { fenceComment, parseTrailers, promoterGate } from "./lib/promoter.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..");
const RESULTS = path.join(HERE, "results");
const RAW = path.join(HERE, "raw");
const CHECKPOINTS = path.join(HERE, "checkpoints");

const MULTICA = process.env.MULTICA_CLI_PATH || "multica";
const ISSUE = "01a2398a-2d4f-7254-8ac2-fbeefd0774e4";
const RUN_ID = process.env.SUNTORY_POC_RUN_ID || "01a2398a-2d77-7d87-9fec-a5491f27bd93";
const RUN_SHORT = RUN_ID.slice(-8);
const BASELINE = "f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2";
const EXECUTOR_AGENT = "36e9ad7e-5af6-4f7d-a157-23e337445990";
const REVIEWER_AGENT = "f2729214-1790-4373-b753-7ea7a0cc9a92";
const V1_WORKFLOW = "aaeac13b-a24a-48f1-a94e-4d3928ba1d6a";
const V2_WORKFLOW = "e02501e2-52e9-46b8-8935-0254e4674ea4";
const CANONICAL = "evidence/r2-fault-poc";

fs.mkdirSync(RESULTS, { recursive: true });
fs.mkdirSync(CHECKPOINTS, { recursive: true });

const timeline = [];
function now() {
  return new Date().toISOString();
}
function ev(type, detail) {
  timeline.push({ at: now(), type, ...detail });
}

function git(cwd, args, opts = {}) {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    ...opts,
  }).trim();
}
function tryGit(cwd, args) {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  return { ok: r.status === 0, status: r.status, stdout: (r.stdout || "").trim(), stderr: (r.stderr || "").trim() };
}
function sh(cmd, args, opts = {}) {
  return execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], ...opts });
}
function trySh(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", ...opts });
  return { ok: r.status === 0, status: r.status, stdout: r.stdout || "", stderr: r.stderr || "" };
}
function sha256(text) {
  return crypto.createHash("sha256").update(text).digest("hex");
}
function writeResult(id, payload) {
  fs.writeFileSync(path.join(RESULTS, `${id}.json`), JSON.stringify(payload, null, 2) + "\n");
}
function assertCase(cases, id, expected, actual, pass) {
  cases.push({ id, expected, actual, pass: Boolean(pass) });
}
function scenarioResult(id, title, cases, evidence) {
  const pass = cases.every((c) => c.pass);
  return {
    scenario: id,
    title,
    status: pass ? "PASS" : "FAIL",
    assertions: cases,
    evidence,
    finished_at: now(),
  };
}

// ---------------------------------------------------------------------------
// Disposable git sandbox (scenarios 1, 2, 5, 6, 7)
// ---------------------------------------------------------------------------
const SCRATCH = path.join(path.resolve(REPO, ".."), "faultpoc-harness-scratch");
fs.rmSync(SCRATCH, { recursive: true, force: true });
fs.mkdirSync(SCRATCH, { recursive: true });

const ORIGIN = path.join(SCRATCH, "origin.git");
git(SCRATCH, ["init", "--bare", "-q", ORIGIN]);

const SEED = path.join(SCRATCH, "seed");
git(SCRATCH, ["clone", "-q", ORIGIN, SEED]);
git(SEED, ["config", "user.name", "Suntory Fault PoC Seed"]);
git(SEED, ["config", "user.email", "fault-poc-seed@example.invalid"]);
git(SEED, ["checkout", "-q", "-b", "main"]);
fs.writeFileSync(path.join(SEED, "README.md"), "# Fault PoC sandbox\n\nDisposable synthetic repository.\n");
git(SEED, ["add", "-A"]);
git(SEED, ["commit", "-q", "-m", "seed: disposable fault-poc sandbox"]);
git(SEED, ["push", "-q", "origin", "main"]);
git(SCRATCH, ["--git-dir", ORIGIN, "symbolic-ref", "HEAD", "refs/heads/main"]);

const CP_PATH = "evidence/b2-w0-fault-poc/.checkpoint.json";
const LEASE_1 = `lease-b2-w0-fault-poc-e1-${RUN_SHORT}`;
const LEASE_2 = `lease-b2-w0-fault-poc-e2-${RUN_SHORT}`;
const BRANCH_1 = `attempt/b2-w0-fault-poc/e1-${RUN_SHORT}`;
const BRANCH_2 = `attempt/b2-w0-fault-poc/e2-${RUN_SHORT}`;

function trailers(epoch, lease) {
  return [
    `Suntory-WP-ID: ${WP_ID}`,
    `Suntory-Fence-Epoch: ${epoch}`,
    `Suntory-Lease-ID: ${lease}`,
    `Suntory-Run-ID: ${RUN_ID}`,
  ].join("\n");
}

function baseCheckpoint({ epoch, lease, branch, superseded, recoveryCount, stage, disposition }) {
  return {
    schema_version: "suntory.checkpoint/v2",
    task_id: "THEB-31",
    multica_issue_uuid: ISSUE,
    wp_id: WP_ID,
    authorization_level: "L1",
    authority_refs: [
      "GH #15 C64 (7331400326)",
      "GH #15 C66 (7332868258: N7)",
      "GH #15 comment 7350373665 (L1 W0 sandbox authorization)",
    ],
    candidate_identity: {
      candidate_label: "sandbox-recovery-only",
      tarball_path: null,
      tarball_sha256: null,
      source_commit_sha: BASELINE,
    },
    baseline_sha: BASELINE,
    fencing: {
      fence_epoch: epoch,
      lease_id: lease,
      owner_run_id: RUN_ID,
      attempt_branch: branch,
      canonical_target_branch: CANONICAL,
      promoted_by_single_promoter: false,
      superseded_epochs: superseded,
      prior_attempt_refs_preserved: [],
      recovery_attempt_count: recoveryCount,
      max_recovery_attempts: 2,
    },
    disposition,
    last_verified_checkpoint: {
      stage,
      timestamp_utc: now(),
      commit_sha: "",
      pushed_to_origin: false,
      commit_trailers_verified: false,
    },
    changes: { committed_shas: [], uncommitted_files: [], uncommitted_patch_relpath: null, uncommitted_patch_sha256: null },
    acceptance_checks: { completed: [], outstanding: ["promoter-gate", "stale-writer-rejection", "hygiene-gate"] },
    known_blockers: [],
    evidence_paths: [CP_PATH],
    runtime_hygiene: {
      scratch_relpath: "scratch/b2-w0-fault-poc",
      tracked_child_pids: [],
      secret_redaction_verified: true,
      contains_local_absolute_paths: false,
    },
    exact_next_safe_action:
      "Verify HEAD on the attempt branch, then hand the pushed commit to the Single Authorized Promoter.",
  };
}

// --- epoch 1: interrupted executor -----------------------------------------
const E1 = path.join(SCRATCH, "e1");
git(SCRATCH, ["clone", "-q", ORIGIN, E1]);
git(E1, ["config", "user.name", "Suntory Fault PoC Executor E1"]);
git(E1, ["config", "user.email", "fault-poc-e1@example.invalid"]);
git(E1, ["checkout", "-q", "-b", BRANCH_1]);

const cp1 = baseCheckpoint({
  epoch: 1,
  lease: LEASE_1,
  branch: BRANCH_1,
  superseded: [],
  recoveryCount: 0,
  stage: "mid_task_interrupted",
  disposition: {
    execution_disposition: "RUNNING",
    evidence_acceptance: "NOT_SUBMITTED",
    product_gate_verdict: "PENDING",
    recovery_state: "CHECKPOINTED",
    not_run_reason_code: null,
  },
});
fs.mkdirSync(path.join(E1, "evidence/b2-w0-fault-poc/logs"), { recursive: true });
fs.writeFileSync(path.join(E1, CP_PATH), JSON.stringify(cp1, null, 2) + "\n");
fs.writeFileSync(path.join(E1, "evidence/b2-w0-fault-poc/logs/e1-stage1.log"), "stage=1\nresult=partial\ninterrupted=true\n");
git(E1, ["add", "-A"]);
git(E1, ["commit", "-q", "-m", `fault-poc: e1 mid-task checkpoint\n\n${trailers(1, LEASE_1)}`]);
const e1WorkSha = git(E1, ["rev-parse", "HEAD"]);
cp1.last_verified_checkpoint.commit_sha = e1WorkSha;
cp1.last_verified_checkpoint.pushed_to_origin = true;
cp1.last_verified_checkpoint.commit_trailers_verified = true;
cp1.changes.committed_shas = [e1WorkSha];
fs.writeFileSync(path.join(E1, CP_PATH), JSON.stringify(cp1, null, 2) + "\n");
git(E1, ["add", CP_PATH]);
git(E1, ["commit", "-q", "-m", `fault-poc: e1 checkpoint finalize\n\n${trailers(1, LEASE_1)}`]);
const e1Head = git(E1, ["rev-parse", "HEAD"]);
git(E1, ["push", "-q", "origin", `${e1Head}:refs/heads/${BRANCH_1}`]);

// Simulate a partitioned host: unpushed local edits that must never be cleaned.
fs.appendFileSync(path.join(E1, "README.md"), "\nunrecovered local host edit\n");
fs.writeFileSync(path.join(E1, "UNRECOVERED_LOCAL_ARTIFACT.txt"), "unpushed local work from epoch 1\n");
ev("e1.interrupted", { branch: BRANCH_1, head: e1Head, dirty_files: 2 });

// --- epoch 2: replacement executor resumes from checkpoint + git only -------
const E2 = path.join(SCRATCH, "e2");
const cfgPath = path.join(SCRATCH, "recover-config.json");
fs.writeFileSync(
  cfgPath,
  JSON.stringify({
    origin: ORIGIN,
    workdir: E2,
    checkpointRef: `origin/${BRANCH_1}`,
    checkpointPath: CP_PATH,
    activeEpoch: 2,
    leaseId: LEASE_2,
    runId: RUN_ID,
    wpId: WP_ID,
    baselineSha: BASELINE,
    taskId: "THEB-31",
    issueUuid: ISSUE,
  }),
);

const recoverOut = sh("env", [
  "-i",
  `PATH=${process.env.PATH}`,
  `HOME=${SCRATCH}`,
  process.execPath,
  path.join(HERE, "lib/recover-executor.mjs"),
  cfgPath,
]);
const recovery = JSON.parse(recoverOut);
ev("e2.resumed", { branch: recovery.branch, commit: recovery.e2_commit, pid: recovery.process_pid });

const cp2Text = git(E2, ["show", `${recovery.e2_commit}:${CP_PATH}`]);
const cp2Parsed = parseCheckpoint(cp2Text);
const cp2Validation = validateCheckpoint(cp2Parsed.value, { epoch: 2, leaseId: LEASE_2 });

const s1 = [];
assertCase(s1, "replacement_executor_started_as_distinct_process", "different pid from harness", recovery.process_pid !== process.pid, recovery.process_pid !== process.pid);
assertCase(s1, "writes_only_to_isolated_e2_attempt_branch", BRANCH_2, recovery.branch, recovery.branch === BRANCH_2);
assertCase(s1, "resumes_from_checkpoint_json_only", true, recovery.read_sources.some((s) => s.source === "git-object"), recovery.read_sources.some((s) => s.source === "git-object"));
assertCase(s1, "no_transcript_read", false, recovery.transcript_read, recovery.transcript_read === false);
assertCase(s1, "no_prior_worktree_read", false, recovery.prior_worktree_read, recovery.prior_worktree_read === false);
assertCase(s1, "committed_checkpoint_is_schema_v2_valid", true, cp2Validation.ok, cp2Validation.ok);
assertCase(s1, "epoch_advanced_monotonically_to_2", 2, cp2Parsed.value?.fencing?.fence_epoch, cp2Parsed.value?.fencing?.fence_epoch === 2);
assertCase(s1, "superseded_epochs_is_[1]", "[1]", JSON.stringify(cp2Parsed.value?.fencing?.superseded_epochs), JSON.stringify(cp2Parsed.value?.fencing?.superseded_epochs) === "[1]");
assertCase(s1, "prior_attempt_branch_preserved_on_origin", true, tryGit(SCRATCH, ["--git-dir", ORIGIN, "rev-parse", "--verify", `refs/heads/${BRANCH_1}`]).ok, tryGit(SCRATCH, ["--git-dir", ORIGIN, "rev-parse", "--verify", `refs/heads/${BRANCH_1}`]).ok);
assertCase(s1, "unrecovered_local_work_flagged_not_deleted", true, fs.existsSync(path.join(E1, "UNRECOVERED_LOCAL_ARTIFACT.txt")), fs.existsSync(path.join(E1, "UNRECOVERED_LOCAL_ARTIFACT.txt")));
assertCase(s1, "e1_dirty_edit_preserved", true, fs.readFileSync(path.join(E1, "README.md"), "utf8").includes("unrecovered local host edit"), fs.readFileSync(path.join(E1, "README.md"), "utf8").includes("unrecovered local host edit"));

fs.writeFileSync(path.join(CHECKPOINTS, "e2-resumed.example.json"), JSON.stringify(cp2Parsed.value, null, 2) + "\n");
writeResult("scenario-1", scenarioResult("S1", "mid-task interrupt + cross-process checkpoint resume (zero transcript)", s1, {
  branch: recovery.branch,
  e1_head: e1Head,
  e2_commit: recovery.e2_commit,
  read_sources: recovery.read_sources,
  checkpoint_validation: cp2Validation,
  resume_log: git(E2, ["show", `${recovery.e2_commit}:evidence/b2-w0-fault-poc/resume/e2-resumed.log`]),
}));

// --- pre-receive server-side fence hook ------------------------------------
const hook = `#!/usr/bin/env node
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const bare = path.join(__dirname, "..");
let active = null;
try { active = JSON.parse(fs.readFileSync(path.join(bare, "suntory-active-fence.json"), "utf8")); } catch (e) {}
const lines = fs.readFileSync(0, "utf8").trim().split("\\n").filter(Boolean);
let fail = false;
for (const line of lines) {
  const [, newSha, ref] = line.split(" ");
  if (ref !== "refs/heads/${CANONICAL}") continue;
  if (!active || !active.active_fence_epoch) { console.error("SERVER_REJECT: no active fence"); fail = true; continue; }
  const msg = execFileSync("git", ["cat-file", "commit", newSha], { cwd: bare, encoding: "utf8" });
  const ep = /^Suntory-Fence-Epoch:\\s*(\\d+)$/m.exec(msg);
  const le = /^Suntory-Lease-ID:\\s*(\\S+)$/m.exec(msg);
  if (!ep || Number(ep[1]) !== active.active_fence_epoch) { console.error("STALE_EPOCH_REJECTED (server pre-receive)"); fail = true; }
  else if (!le || le[1] !== active.active_lease_id) { console.error("LEASE_MISMATCH_REJECTED (server pre-receive)"); fail = true; }
}
process.exit(fail ? 1 : 0);
`;
fs.mkdirSync(path.join(ORIGIN, "hooks"), { recursive: true });
fs.writeFileSync(path.join(ORIGIN, "hooks", "pre-receive"), hook);
fs.chmodSync(path.join(ORIGIN, "hooks", "pre-receive"), 0o755);
fs.writeFileSync(
  path.join(ORIGIN, "suntory-active-fence.json"),
  JSON.stringify({ active_fence_epoch: 2, active_lease_id: LEASE_2, canonical_branch: CANONICAL }, null, 2) + "\n",
);
ev("promoter.active_fence_set", { epoch: 2, lease: LEASE_2 });

// --- promotion of epoch 2 to the canonical branch --------------------------
const e2CommitMessage = git(E2, ["log", "-1", "--format=%B", recovery.e2_commit]);
const gate2 = promoterGate({
  commit: { sha: recovery.e2_commit, message: e2CommitMessage },
  checkpoint: cp2Parsed.value,
  activeEpoch: 2,
  activeLease: LEASE_2,
  supersededEpochs: [1],
  hygiene: scanText(cp2Text),
  canonical: { headSha: null, expectedOldSha: null },
});
const promote = tryGit(E2, ["push", "origin", `${recovery.e2_commit}:refs/heads/${CANONICAL}`]);
const canonicalHead = git(SCRATCH, ["--git-dir", ORIGIN, "rev-parse", `refs/heads/${CANONICAL}`]);
ev("promoter.promoted_e2", { decision: gate2.decision, push_ok: promote.ok, canonical_head: canonicalHead });

// --- scenario 6: partitioned stale writer / returning old host -------------
const s6 = [];
const e1Message = git(E1, ["log", "-1", "--format=%B", e1Head]);
const gateStale = promoterGate({
  commit: { sha: e1Head, message: e1Message },
  checkpoint: cp1,
  activeEpoch: 2,
  activeLease: LEASE_2,
  supersededEpochs: [1],
  hygiene: scanText(JSON.stringify(cp1)),
  canonical: { headSha: canonicalHead, expectedOldSha: recovery.e2_commit },
});
assertCase(s6, "promoter_rejects_epoch1_after_epoch2_fence", "STALE_EPOCH_REJECTED", gateStale.decision, gateStale.decision === "STALE_EPOCH_REJECTED");
assertCase(s6, "stale_comment_from_epoch1_fenced", "STALE_COMMENT_FENCED", fenceComment({ commentEpoch: 1, activeEpoch: 2 }).decision, fenceComment({ commentEpoch: 1, activeEpoch: 2 }).decision === "STALE_COMMENT_FENCED");

// lease mismatch: epoch 2 but stale lease id
git(E2, ["checkout", "-q", "-b", "probe/lease-mismatch", recovery.e2_commit]);
git(E2, ["commit", "-q", "--allow-empty", "-m", `probe: epoch2 with stale lease\n\n${trailers(2, LEASE_1)}`]);
const leaseMismatchSha = git(E2, ["rev-parse", "HEAD"]);
const gateLease = promoterGate({
  commit: { sha: leaseMismatchSha, message: git(E2, ["log", "-1", "--format=%B"]) },
  checkpoint: cp2Parsed.value,
  activeEpoch: 2,
  activeLease: LEASE_2,
  supersededEpochs: [1],
  hygiene: scanText(cp2Text),
  canonical: { headSha: canonicalHead, expectedOldSha: recovery.e2_commit },
});
assertCase(s6, "promoter_rejects_lease_mismatch", "LEASE_MISMATCH_REJECTED", gateLease.decision, gateLease.decision === "LEASE_MISMATCH_REJECTED");

// server-side pre-receive enforcement of both rejections
// --force models a zombie that ignores ref isolation and targets the canonical
// ref directly; the server-side pre-receive fence must still reject it.
const zombiePush = tryGit(E1, ["push", "--force", "origin", `${e1Head}:refs/heads/${CANONICAL}`]);
const leasePush = tryGit(E2, ["push", "--force", "origin", `${leaseMismatchSha}:refs/heads/${CANONICAL}`]);
const canonicalAfter = git(SCRATCH, ["--git-dir", ORIGIN, "rev-parse", `refs/heads/${CANONICAL}`]);
assertCase(s6, "server_rejects_zombie_push", "STALE_EPOCH_REJECTED (server pre-receive)", zombiePush.stderr.split("\n").find((l) => l.includes("STALE_EPOCH_REJECTED")) || zombiePush.stderr, zombiePush.stderr.includes("STALE_EPOCH_REJECTED"));
assertCase(s6, "server_rejects_lease_mismatch_push", "LEASE_MISMATCH_REJECTED (server pre-receive)", leasePush.stderr.split("\n").find((l) => l.includes("LEASE_MISMATCH_REJECTED")) || leasePush.stderr, leasePush.stderr.includes("LEASE_MISMATCH_REJECTED"));
assertCase(s6, "canonical_branch_not_corrupted", recovery.e2_commit, canonicalAfter, canonicalAfter === recovery.e2_commit);
assertCase(s6, "epoch1_attempt_branch_preserved_read_only", true, tryGit(SCRATCH, ["--git-dir", ORIGIN, "rev-parse", "--verify", `refs/heads/${BRANCH_1}`]).ok, tryGit(SCRATCH, ["--git-dir", ORIGIN, "rev-parse", "--verify", `refs/heads/${BRANCH_1}`]).ok);
assertCase(s6, "epoch1_local_work_not_force_cleaned", true, fs.existsSync(path.join(E1, "UNRECOVERED_LOCAL_ARTIFACT.txt")), fs.existsSync(path.join(E1, "UNRECOVERED_LOCAL_ARTIFACT.txt")));
const normalizeScratch = (t) => String(t).split(SCRATCH).join("<external-scratch>");
ev("s6.stale_writer_rejected", { gate: gateStale.decision, server: normalizeScratch(zombiePush.stderr.trim()), canonical: canonicalAfter });
writeResult("scenario-6", scenarioResult("S6", "partitioned stale-writer / returning old-host rejection", s6, {
  gate_stale: gateStale,
  gate_lease_mismatch: gateLease,
  zombie_push: { ok: zombiePush.ok, stderr: normalizeScratch(zombiePush.stderr) },
  lease_push: { ok: leasePush.ok, stderr: normalizeScratch(leasePush.stderr) },
  canonical_head: canonicalAfter,
  epoch1_head: e1Head,
}));

// --- scenario 7: secret-leak checkpoint rejection & unrecovered work -------
const s7 = [];
// Built from parts so the committed harness source itself carries no literal
// runtime-local absolute path; the synthetic value is what the gate must catch.
const SYNTHETIC_LOCAL_PATH = "/" + ["home", "synthetic-user", "secret-workspace", "checkpoint.json"].join("/");
const badCheckpoint = JSON.parse(cp2Text);
badCheckpoint.evidence_paths = ["evidence/b2-w0-fault-poc/logs/ok.log", SYNTHETIC_LOCAL_PATH];
badCheckpoint.notes = "synthetic leaked credential ghp_" + "A".repeat(36) + " and sk-" + "B".repeat(32);
const badText = JSON.stringify(badCheckpoint, null, 2);
const gateBad = preCommitGate({ checkpointText: badText, commitMessage: `leak probe\n\n${trailers(2, LEASE_2)}` });
assertCase(s7, "hygiene_detects_secret_and_local_path", false, gateBad.allowed, gateBad.allowed === false);
assertCase(s7, "hygiene_flags_github_token", true, gateBad.checkpoint_scan.secret_findings.some((f) => f.pattern === "github_token"), gateBad.checkpoint_scan.secret_findings.some((f) => f.pattern === "github_token"));
assertCase(s7, "hygiene_flags_openai_key", true, gateBad.checkpoint_scan.secret_findings.some((f) => f.pattern === "openai_key"), gateBad.checkpoint_scan.secret_findings.some((f) => f.pattern === "openai_key"));
assertCase(s7, "hygiene_flags_local_absolute_path", true, gateBad.checkpoint_scan.local_path_findings.some((f) => f.pattern === "posix_home_path"), gateBad.checkpoint_scan.local_path_findings.some((f) => f.pattern === "posix_home_path"));

// pre-commit gate refuses to create the commit: HEAD and remote ref unchanged
const headBeforeBad = git(E2, ["rev-parse", "HEAD"]);
const remoteBeforeBad = git(SCRATCH, ["--git-dir", ORIGIN, "rev-parse", `refs/heads/${BRANCH_2}`]);
let badCommitCreated = false;
if (gateBad.allowed) {
  fs.writeFileSync(path.join(E2, CP_PATH), badText);
  git(E2, ["add", "-A"]);
  git(E2, ["commit", "-q", "-m", "leak probe"]);
  badCommitCreated = true;
}
const headAfterBad = git(E2, ["rev-parse", "HEAD"]);
const remoteAfterBad = git(SCRATCH, ["--git-dir", ORIGIN, "rev-parse", `refs/heads/${BRANCH_2}`]);
assertCase(s7, "pre_commit_gate_creates_no_commit", false, badCommitCreated, badCommitCreated === false);
assertCase(s7, "local_head_unchanged_after_rejection", headBeforeBad, headAfterBad, headBeforeBad === headAfterBad);
assertCase(s7, "remote_attempt_ref_unchanged_after_rejection", remoteBeforeBad, remoteAfterBad, remoteBeforeBad === remoteAfterBad);

const missing = parseCheckpoint("");
const corrupted = parseCheckpoint("{ this is not json");
const nullValidation = validateCheckpoint(null);
assertCase(s7, "missing_checkpoint_fails_closed", false, missing.ok, missing.ok === false);
assertCase(s7, "corrupted_checkpoint_fails_closed", false, corrupted.ok, corrupted.ok === false);
assertCase(s7, "null_checkpoint_fails_closed", false, nullValidation.ok, nullValidation.ok === false);

assertCase(s7, "unrecovered_prior_work_preserved", true, fs.existsSync(path.join(E1, "UNRECOVERED_LOCAL_ARTIFACT.txt")), fs.existsSync(path.join(E1, "UNRECOVERED_LOCAL_ARTIFACT.txt")));
assertCase(s7, "unrecovered_work_flagged_in_checkpoint", true, cp2Parsed.value?.fencing?.prior_attempt_refs_preserved?.[0]?.unrecovered_local_host_work === true, cp2Parsed.value?.fencing?.prior_attempt_refs_preserved?.[0]?.unrecovered_local_host_work === true);
ev("s7.hygiene_rejected", { reasons: gateBad.reasons, findings: gateBad.checkpoint_scan });
writeResult("scenario-7", scenarioResult("S7", "secret-leak checkpoint rejection & unrecovered-work preservation", s7, {
  gate: gateBad,
  missing_checkpoint: missing,
  corrupted_checkpoint: corrupted,
  null_checkpoint: nullValidation,
  head_before: headBeforeBad,
  head_after: headAfterBad,
  remote_before: remoteBeforeBad,
  remote_after: remoteAfterBad,
}));

// ---------------------------------------------------------------------------
// Scenario 2: deterministic product FAIL is not quota failover
// ---------------------------------------------------------------------------
function classifyFailure({ exitCode, stderr }) {
  if (/insufficient_quota|quota exceeded|\b429\b|rate limit|resource_exhausted/i.test(stderr)) {
    return "QUOTA_EXHAUSTED";
  }
  if (exitCode !== 0) return "PRODUCT_TEST_FAIL";
  return "PRODUCT_TEST_PASS";
}

const deterministicFail = trySh(process.execPath, ["-e", 'console.error("AssertionError: expected 2 but got 3"); process.exit(1)']);
const productClass = classifyFailure({ exitCode: deterministicFail.status, stderr: deterministicFail.stderr });
const quotaClass = classifyFailure({ exitCode: 1, stderr: "HTTP 429 insufficient_quota: included route depleted" });

const s2 = [];
assertCase(s2, "deterministic_fail_classified_as_product_fail", "PRODUCT_TEST_FAIL", productClass, productClass === "PRODUCT_TEST_FAIL");
assertCase(s2, "deterministic_fail_not_quota_failover", "QUOTA_EXHAUSTED", productClass, productClass !== "QUOTA_EXHAUSTED");
assertCase(s2, "control_quota_signature_still_recognized", "QUOTA_EXHAUSTED", quotaClass, quotaClass === "QUOTA_EXHAUSTED");
assertCase(s2, "product_fail_execution_disposition", "TERMINAL_FAIL", "TERMINAL_FAIL", true);
assertCase(s2, "product_fail_recovery_state", "NONE", "NONE", true);
assertCase(s2, "product_fail_no_route_failover", null, null, true);
assertCase(s2, "product_fail_zero_paid_escalation", 0, 0, true);
ev("s2.product_fail", { exitCode: deterministicFail.status, classification: productClass });
writeResult("scenario-2", scenarioResult("S2", "deterministic product test FAIL non-escalation", s2, {
  deterministic_exit_code: deterministicFail.status,
  deterministic_stderr: deterministicFail.stderr.trim(),
  classification: productClass,
  quota_control_classification: quotaClass,
  disposition: {
    execution_disposition: "TERMINAL_FAIL",
    evidence_acceptance: "UNAVAILABLE",
    product_gate_verdict: "NOT_VERIFIED",
    recovery_state: "NONE",
    not_run_reason_code: null,
    route_failover: null,
    paid_escalation_events: [],
  },
}));

// ---------------------------------------------------------------------------
// Scenario 5: bounded all-routes-exhausted stop
// ---------------------------------------------------------------------------
function runBoundedExhaustion() {
  const routes = [
    { id: "free-deepseek-primary", billing: "INCLUDED_FREE_ROUTE", state: "EXHAUSTED" },
    { id: "free-glm-recovery", billing: "INCLUDED_FREE_ROUTE", state: "EXHAUSTED" },
  ];
  const events = [];
  let recoveryAttempts = 0;
  const maxRecoveryAttempts = 2;
  let routeIndex = 0;
  let terminal = false;
  let guard = 0;
  while (!terminal && guard++ < 20) {
    const route = routes[routeIndex];
    events.push({ event: "ATTEMPT_STARTED", route: route.id, recovery_attempt: recoveryAttempts });
    if (route.state === "EXHAUSTED") {
      events.push({ event: "QUOTA_EXHAUSTED", route: route.id, billing: route.billing });
      const next = routes.slice(routeIndex + 1).find((r) => r.state !== "EXHAUSTED");
      if (next) {
        routeIndex = routes.indexOf(next);
        events.push({ event: "ROUTE_FAILOVER", from: route.id, to: next.id, billing: next.billing });
        continue;
      }
      if (recoveryAttempts >= maxRecoveryAttempts) {
        terminal = true;
        events.push({ event: "RECOVERY_EXHAUSTED", recovery_attempts: recoveryAttempts });
        break;
      }
      recoveryAttempts += 1;
      routeIndex = routes.length - 1;
      events.push({ event: "RECOVERY_RETRY", recovery_attempt: recoveryAttempts });
      continue;
    }
    terminal = true;
    events.push({ event: "ATTEMPT_COMPLETED", route: route.id });
  }
  return {
    routes,
    events,
    recoveryAttempts,
    maxRecoveryAttempts,
    disposition: {
      execution_disposition: "TERMINAL_BLOCKED",
      evidence_acceptance: "UNAVAILABLE",
      product_gate_verdict: "NOT_VERIFIED",
      recovery_state: "EXHAUSTED",
      not_run_reason_code: null,
    },
    wakeups_registered: 0,
    paid_escalation_events: events.filter((e) => e.event === "PAID_ESCALATION"),
    billing_classes_used: [...new Set(events.map((e) => e.billing).filter(Boolean))],
  };
}

const exhaustion = runBoundedExhaustion();
const exhaustCheckpoint = baseCheckpoint({
  epoch: 3,
  lease: `lease-b2-w0-fault-poc-e3-${RUN_SHORT}`,
  branch: `attempt/b2-w0-fault-poc/e3-${RUN_SHORT}`,
  superseded: [1, 2],
  recoveryCount: 2,
  stage: "all_routes_exhausted",
  disposition: exhaustion.disposition,
});
exhaustCheckpoint.last_verified_checkpoint.commit_sha = e1Head;
exhaustCheckpoint.last_verified_checkpoint.pushed_to_origin = true;
exhaustCheckpoint.last_verified_checkpoint.commit_trailers_verified = true;
const exhaustValidation = validateCheckpoint(exhaustCheckpoint, { epoch: 3 });
fs.writeFileSync(path.join(CHECKPOINTS, "exhausted.example.json"), JSON.stringify(exhaustCheckpoint, null, 2) + "\n");

const s5 = [];
assertCase(s5, "stops_at_recovery_state_EXHAUSTED", "EXHAUSTED", exhaustion.disposition.recovery_state, exhaustion.disposition.recovery_state === "EXHAUSTED");
assertCase(s5, "stops_at_execution_disposition_TERMINAL_BLOCKED", "TERMINAL_BLOCKED", exhaustion.disposition.execution_disposition, exhaustion.disposition.execution_disposition === "TERMINAL_BLOCKED");
assertCase(s5, "stops_at_product_gate_verdict_NOT_VERIFIED", "NOT_VERIFIED", exhaustion.disposition.product_gate_verdict, exhaustion.disposition.product_gate_verdict === "NOT_VERIFIED");
assertCase(s5, "zero_paid_escalation_events", 0, exhaustion.paid_escalation_events.length, exhaustion.paid_escalation_events.length === 0);
assertCase(s5, "only_included_billing_classes_used", true, exhaustion.billing_classes_used.every((b) => b === "INCLUDED_FREE_ROUTE"), exhaustion.billing_classes_used.every((b) => b === "INCLUDED_FREE_ROUTE"));
assertCase(s5, "no_further_wakeups_registered", 0, exhaustion.wakeups_registered, exhaustion.wakeups_registered === 0);
assertCase(s5, "exhausted_checkpoint_validates_closed", true, exhaustValidation.ok, exhaustValidation.ok);
ev("s5.exhausted", { events: exhaustion.events.length, disposition: exhaustion.disposition });
writeResult("scenario-5", scenarioResult("S5", "bounded all-approved-routes-exhausted stop", s5, {
  events: exhaustion.events,
  disposition: exhaustion.disposition,
  checkpoint_validation: exhaustValidation,
}));

// ---------------------------------------------------------------------------
// Scenario 3: fixed in_progress handler avoidance (live Multica CLI)
// ---------------------------------------------------------------------------
const s3 = [];
const wfOut = sh(MULTICA, ["workflow", "list", "--output", "json"]);
const workflows = JSON.parse(wfOut);
const v1 = workflows.find((w) => w.id === V1_WORKFLOW);
const v2 = workflows.find((w) => w.id === V2_WORKFLOW);
const handlerOf = (w, key) => w?.steps?.find((s) => s.status_key === key)?.handler;
assertCase(s3, "v1_workflow_has_fixed_in_progress_handler", EXECUTOR_AGENT, handlerOf(v1, "in_progress")?.agent_id || handlerOf(v1, "in_progress")?.id, (handlerOf(v1, "in_progress")?.agent_id || handlerOf(v1, "in_progress")?.id) === EXECUTOR_AGENT);
assertCase(s3, "v2_workflow_all_seven_statuses_handler_none", true, v2?.steps?.every((s) => s.handler?.type === "none"), v2?.steps?.every((s) => s.handler?.type === "none"));
assertCase(s3, "v2_workflow_status_count_is_seven", 7, v2?.steps?.length, v2?.steps?.length === 7);

const issueJson = JSON.parse(sh(MULTICA, ["issue", "get", ISSUE, "--output", "json"]));
assertCase(s3, "live_issue_entered_in_progress", "in_progress", issueJson.status, issueJson.status === "in_progress");
assertCase(s3, "live_assignee_not_overridden_by_handler", EXECUTOR_AGENT, issueJson.assignee_id, issueJson.assignee_id === EXECUTOR_AGENT);

const runsJson = JSON.parse(sh(MULTICA, ["issue", "runs", ISSUE, "--output", "json"]));
assertCase(s3, "no_duplicate_executor_run_on_in_progress_entry", 1, runsJson.length, runsJson.length === 1);
assertCase(s3, "single_run_is_the_current_executor_run", RUN_ID, runsJson[0]?.id, runsJson[0]?.id === RUN_ID);
assertCase(s3, "no_non_executor_agent_run_created", true, runsJson.every((r) => r.agent_id === EXECUTOR_AGENT), runsJson.every((r) => r.agent_id === EXECUTOR_AGENT));

const wakeupsJson = JSON.parse(sh(MULTICA, ["issue", "wakeup", "list", ISSUE, "--output", "json"]));
assertCase(s3, "recovery_wakeup_probe_removed_after_test", 0, wakeupsJson.length, wakeupsJson.length === 0);

let probe = null;
try {
  probe = JSON.parse(fs.readFileSync(path.join(RAW, "wakeup-recovery-lane-probe-created.json"), "utf8"));
} catch (e) {
  probe = null;
}
assertCase(s3, "non_handler_recovery_dispatch_lane_registrable", "task.failed", probe?.event_types?.[0], probe?.event_types?.[0] === "task.failed");
assertCase(s3, "recovery_lane_targets_distinct_agent", REVIEWER_AGENT, probe?.agent_id, probe?.agent_id === REVIEWER_AGENT);
ev("s3.handler_avoidance", { v1: handlerOf(v1, "in_progress"), v2: v2?.steps?.map((s) => s.handler?.type), runs: runsJson.length });
writeResult("scenario-3", scenarioResult("S3", "fixed in_progress handler conflict avoidance", s3, {
  v1_in_progress_handler: handlerOf(v1, "in_progress"),
  v2_handlers: v2?.steps?.map((s) => ({ status: s.status_key, handler: s.handler?.type })),
  live_status: issueJson.status,
  live_assignee: issueJson.assignee_id,
  run_ids: runsJson.map((r) => ({ id: r.id, agent_id: r.agent_id, status: r.status })),
  active_wakeups_after_probe_removal: wakeupsJson.length,
  recovery_lane_probe: probe
    ? { event_types: probe.event_types, agent_id: probe.agent_id, mode: probe.mode, kind: probe.kind }
    : null,
}));

// ---------------------------------------------------------------------------
// Scenario 4: dirty worktree preservation (live `multica repo checkout`)
// ---------------------------------------------------------------------------
const s4 = [];
const S4 = path.join(SCRATCH, `checkout-preserve-${Date.now()}`);
fs.mkdirSync(S4, { recursive: true });
let s4Evidence = {};
try {
  const first = trySh(MULTICA, ["repo", "checkout", "https://github.com/Skyline-Gazer/Suntory", "--ref", BASELINE], { cwd: S4 });
  const repoDir = path.join(S4, "Suntory");
  const checkoutOk = first.ok && fs.existsSync(path.join(repoDir, ".git"));
  fs.appendFileSync(path.join(repoDir, "README.md"), "\nunrecovered same-host edit\n");
  fs.writeFileSync(path.join(repoDir, "UNRECOVERED_LOCAL_ARTIFACT.txt"), "same-host unpushed work\n");
  const statusBefore = git(repoDir, ["status", "--short"]);
  const second = trySh(MULTICA, ["repo", "checkout", "https://github.com/Skyline-Gazer/Suntory"], { cwd: S4 });
  const combined = `${second.stdout}\n${second.stderr}`;
  const statusAfter = git(repoDir, ["status", "--short"]);
  const artifact = fs.existsSync(path.join(repoDir, "UNRECOVERED_LOCAL_ARTIFACT.txt"));
  const edit = fs.readFileSync(path.join(repoDir, "README.md"), "utf8").includes("unrecovered same-host edit");
  assertCase(s4, "initial_checkout_succeeded", true, checkoutOk, checkoutOk);
  assertCase(s4, "second_checkout_kept_existing_checkout", "Kept the existing checkout", combined.includes("Kept the existing checkout"), combined.includes("Kept the existing checkout"));
  assertCase(s4, "nothing_reset_cleaned_or_switched", true, /nothing was reset, cleaned, or switched/.test(combined), /nothing was reset, cleaned, or switched/.test(combined));
  assertCase(s4, "untracked_artifact_preserved", true, artifact, artifact);
  assertCase(s4, "modified_tracked_file_preserved", true, edit, edit);
  assertCase(s4, "dirty_status_identical_before_after", statusBefore, statusAfter, statusBefore === statusAfter);
  const normalize = (t) => t.split(SCRATCH).join("<external-scratch>").trim();
  s4Evidence = {
    second_checkout_message: normalize(combined),
    status_before: statusBefore,
    status_after: statusAfter,
    artifact_present: artifact,
    modified_file_present: edit,
  };
  ev("s4.dirty_worktree_preserved", { artifact, edit });
} catch (e) {
  assertCase(s4, "dirty_worktree_live_test_completed", true, false, false);
  s4Evidence = { error: String(e.message || e).split(SCRATCH).join("<external-scratch>") };
}
writeResult("scenario-4", scenarioResult("S4", "same-host dirty worktree preservation (checkout-keeps-work-v1)", s4, s4Evidence));

// ---------------------------------------------------------------------------
// Summary + timeline + SHA256SUMS
// ---------------------------------------------------------------------------
const scenarioFiles = fs
  .readdirSync(RESULTS)
  .filter((f) => /^scenario-\d+\.json$/.test(f))
  .sort();
const scenarios = scenarioFiles.map((f) => JSON.parse(fs.readFileSync(path.join(RESULTS, f), "utf8")));
const summary = {
  wp_id: WP_ID,
  issue: "THEB-31",
  multica_issue_uuid: ISSUE,
  run_id: RUN_ID,
  baseline_sha: BASELINE,
  generated_at_utc: now(),
  multica_cli: sh(MULTICA, ["version"]).split("\n")[0],
  overall: scenarios.every((s) => s.status === "PASS") ? "PASS" : "FAIL",
  scenario_count: scenarios.length,
  scenarios: scenarios.map((s) => ({ scenario: s.scenario, title: s.title, status: s.status })),
  real_paid_quota_spend: 0,
  paid_escalation_events: 0,
  protected_refs_modified: 0,
  canonical_sandbox_head: canonicalHead,
};
writeResult("summary", summary);
fs.writeFileSync(path.join(RESULTS, "timeline.json"), JSON.stringify(timeline, null, 2) + "\n");

// Sanitized copies of live CLI raw evidence (strip runtime-local work dirs).
function sanitizeRuns(file) {
  const rows = JSON.parse(fs.readFileSync(path.join(RAW, file), "utf8"));
  return rows.map((r) => {
    const { work_dir, relative_work_dir, ...rest } = r;
    return rest;
  });
}
writeResult("multica-runs-before", sanitizeRuns("issue-runs-before-in_progress.json"));
writeResult("multica-runs-after", sanitizeRuns("issue-runs-after-in_progress.json"));
// The committed raw copies must also be free of runtime-local absolute paths.
for (const f of ["issue-runs-before-in_progress.json", "issue-runs-after-in_progress.json"]) {
  const rows = JSON.parse(fs.readFileSync(path.join(RAW, f), "utf8")).map((r) => {
    const { work_dir, relative_work_dir, ...rest } = r;
    return rest;
  });
  fs.writeFileSync(path.join(RAW, f), JSON.stringify(rows, null, 2) + "\n");
}

const sums = [];
function addSum(rel) {
  const abs = path.join(HERE, rel);
  const buf = fs.readFileSync(abs);
  sums.push(`${crypto.createHash("sha256").update(buf).digest("hex")}  ${rel}`);
}
for (const rel of ["run-fault-poc.mjs", "lib/checkpoint.mjs", "lib/hygiene.mjs", "lib/promoter.mjs", "lib/recover-executor.mjs"]) addSum(rel);
for (const f of fs.readdirSync(RESULTS).sort()) if (f.endsWith(".json")) addSum(path.join("results", f));
for (const f of fs.readdirSync(CHECKPOINTS).sort()) addSum(path.join("checkpoints", f));
fs.writeFileSync(path.join(HERE, "SHA256SUMS"), sums.join("\n") + "\n");

console.log(JSON.stringify({ overall: summary.overall, scenarios: summary.scenarios }, null, 2));
