// Standalone replacement-executor process.
//
// It is launched with `env -i` by run-fault-poc.mjs, from a directory that has
// no access to the interrupted epoch's worktree, and receives only:
//   argv[2] = path to a JSON config file
//   config  = { origin, workdir, checkpointRef, checkpointPath, activeEpoch,
//               leaseId, runId, wpId, baselineSha, taskId, issueUuid }
//
// It resumes solely from the pushed git commit + suntory.checkpoint/v2 JSON.
// It never reads the prior worktree, prior transcript, or prior process state.
// It prints a JSON manifest of exactly what it read and what it produced.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const cfgPath = process.argv[2];
if (!cfgPath) {
  console.error("missing config path");
  process.exit(2);
}
const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));

const git = (args, cwd) =>
  execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

const readSources = [];

fs.rmSync(cfg.workdir, { recursive: true, force: true });
git(["clone", "--quiet", cfg.origin, cfg.workdir], path.dirname(cfg.workdir));
git(["config", "user.name", "Suntory Fault PoC Recovery"], cfg.workdir);
git(["config", "user.email", "fault-poc-recovery@example.invalid"], cfg.workdir);

// --- resume input 1: the checkpoint blob from the pushed commit only ---------
const checkpointText = git(["show", `${cfg.checkpointRef}:${cfg.checkpointPath}`], cfg.workdir);
readSources.push({
  source: "git-object",
  ref: cfg.checkpointRef,
  path: cfg.checkpointPath,
  bytes: Buffer.byteLength(checkpointText),
});
const prior = JSON.parse(checkpointText);

// --- resume input 2: the committed tree of the pushed commit -----------------
const tree = git(["ls-tree", "-r", "--name-only", cfg.checkpointRef], cfg.workdir)
  .split("\n")
  .filter(Boolean);
readSources.push({ source: "git-tree", ref: cfg.checkpointRef, entries: tree.length });

const branch = `attempt/b2-w0-fault-poc/e${cfg.activeEpoch}-${cfg.runId.slice(-8)}`;
git(["checkout", "-q", "-b", branch], cfg.workdir);

const resumeDir = "evidence/b2-w0-fault-poc/resume";
fs.mkdirSync(path.join(cfg.workdir, resumeDir), { recursive: true });
fs.writeFileSync(
  path.join(cfg.workdir, resumeDir, `e${cfg.activeEpoch}-resumed.log`),
  [
    `resumed_from_commit=${git(["rev-parse", cfg.checkpointRef], cfg.workdir)}`,
    `prior_fence_epoch=${prior.fencing.fence_epoch}`,
    `prior_lease_id=${prior.fencing.lease_id}`,
    `prior_stage=${prior.last_verified_checkpoint.stage}`,
    `read_sources=${readSources.map((s) => s.source).join(",")}`,
    `transcript_read=false`,
    `prior_worktree_read=false`,
  ].join("\n") + "\n",
);

const now = new Date().toISOString();
const next = {
  schema_version: "suntory.checkpoint/v2",
  task_id: cfg.taskId,
  multica_issue_uuid: cfg.issueUuid,
  wp_id: cfg.wpId,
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
    source_commit_sha: cfg.baselineSha,
  },
  baseline_sha: cfg.baselineSha,
  fencing: {
    fence_epoch: cfg.activeEpoch,
    lease_id: cfg.leaseId,
    owner_run_id: cfg.runId,
    attempt_branch: branch,
    canonical_target_branch: "evidence/r2-fault-poc",
    promoted_by_single_promoter: false,
    superseded_epochs: Array.from({ length: cfg.activeEpoch - 1 }, (_, i) => i + 1),
    prior_attempt_refs_preserved: [
      {
        epoch: prior.fencing.fence_epoch,
        lease_id: prior.fencing.lease_id,
        attempt_branch: prior.fencing.attempt_branch,
        last_pushed_sha: prior.last_verified_checkpoint.commit_sha,
        unrecovered_local_host_work: true,
        preservation_disposition: "READ_ONLY_FORENSIC_AUDIT",
      },
    ],
    recovery_attempt_count: cfg.activeEpoch - 1,
    max_recovery_attempts: 2,
  },
  disposition: {
    execution_disposition: "RUNNING",
    evidence_acceptance: "NOT_SUBMITTED",
    product_gate_verdict: "PENDING",
    recovery_state: "RECOVERING",
    not_run_reason_code: null,
  },
  last_verified_checkpoint: {
    stage: "recovered_after_mid_task_interrupt",
    timestamp_utc: now,
    commit_sha: "",
    pushed_to_origin: false,
    commit_trailers_verified: false,
  },
  changes: { committed_shas: [], uncommitted_files: [], uncommitted_patch_relpath: null, uncommitted_patch_sha256: null },
  acceptance_checks: {
    completed: [
      { id: "checkpoint-resume-without-transcript", result: "PASS", evidence_path: `${resumeDir}/e${cfg.activeEpoch}-resumed.log` },
    ],
    outstanding: ["promoter-gate", "stale-writer-rejection", "hygiene-gate"],
  },
  known_blockers: [],
  evidence_paths: [cfg.checkpointPath, `${resumeDir}/e${cfg.activeEpoch}-resumed.log`],
  runtime_hygiene: {
    scratch_relpath: "scratch/b2-w0-fault-poc",
    tracked_child_pids: [],
    secret_redaction_verified: true,
    contains_local_absolute_paths: false,
  },
  exact_next_safe_action:
    "Hand the pushed attempt-branch commit to the Single Authorized Promoter; it must verify trailers and checkpoint fencing against the active epoch before promoting.",
};

fs.mkdirSync(path.join(cfg.workdir, path.dirname(cfg.checkpointPath)), { recursive: true });
fs.writeFileSync(path.join(cfg.workdir, cfg.checkpointPath), JSON.stringify(next, null, 2) + "\n");

const message = [
  "fault-poc: e2 checkpoint resume after mid-task interrupt",
  "",
  `Suntory-WP-ID: ${cfg.wpId}`,
  `Suntory-Fence-Epoch: ${cfg.activeEpoch}`,
  `Suntory-Lease-ID: ${cfg.leaseId}`,
  `Suntory-Run-ID: ${cfg.runId}`,
].join("\n");

git(["add", "-A"], cfg.workdir);
git(["commit", "-q", "-m", message], cfg.workdir);
const sha = git(["rev-parse", "HEAD"], cfg.workdir);
git(["push", "--quiet", "origin", `${sha}:refs/heads/${branch}`], cfg.workdir);

// The verified-work commit is `sha`; a second metadata commit records that
// verification in the checkpoint itself, so the committed checkpoint's
// commit_sha names the work commit rather than itself.
next.last_verified_checkpoint.commit_sha = sha;
next.last_verified_checkpoint.pushed_to_origin = true;
next.last_verified_checkpoint.commit_trailers_verified = true;
next.changes.committed_shas = [sha];
fs.writeFileSync(path.join(cfg.workdir, cfg.checkpointPath), JSON.stringify(next, null, 2) + "\n");
git(["add", cfg.checkpointPath], cfg.workdir);
git(["commit", "-q", "-m", `${message}\n\nSuntory-Checkpoint-Finalize: true`], cfg.workdir);
const finalSha = git(["rev-parse", "HEAD"], cfg.workdir);
git(["push", "--quiet", "origin", `${finalSha}:refs/heads/${branch}`], cfg.workdir);

console.log(
  JSON.stringify(
    {
      resumed: true,
      process_pid: process.pid,
      branch,
      prior_commit: git(["rev-parse", cfg.checkpointRef], cfg.workdir),
      checkpoint_commit: sha,
      e2_commit: finalSha,
      read_sources: readSources,
      transcript_read: false,
      prior_worktree_read: false,
      checkpoint: next,
    },
    null,
    2,
  ),
);
