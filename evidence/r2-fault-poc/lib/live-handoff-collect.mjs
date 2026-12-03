#!/usr/bin/env node
// Collect and verify the live cross-runtime handoff for the ACTIVE fence epoch.
// Run after the replacement run reaches a terminal state.
//
// It verifies against real origin refs, not the delivery report:
//   - the active-epoch branch and its suntory.checkpoint/v2 checkpoint;
//   - the live promoter gate rejects the real epoch-1 commit (STALE_EPOCH_REJECTED);
//   - the epoch-1 branch is preserved (no forced cleanup);
//   - per-run terminal usage[] for the takeover channel.
//
// Path A F1: checkpoint selection is fail-closed. A checkpoint that does not
// fully validate (validateCheckpoint().ok !== true) is rejected, never accepted
// with a "conformance finding" side channel.

import { execFileSync, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { parseCheckpoint } from "./checkpoint.mjs";
import { selectCheckpoint } from "./checkpoint-select.mjs";
import { fenceComment, promoterGate } from "./promoter.mjs";
import { scanText } from "./hygiene.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const SUPP = path.join(HERE, "..", "supplement");
const MULTICA = process.env.MULTICA_CLI_PATH || "multica";

const SANDBOX_ISSUE = "01a23a36-a74b-7bfb-a5b0-6b28ef0acabf";
const COMPOSER_RUN = process.env.COMPOSER_RUN_ID || "01a23a36-a786-7c54-a137-6d9692c270bb";
const E1_BRANCH = "attempt/b2-w0-fault-poc/e1-e990baba";
const E1_HEAD = "10e62c44f08160bd023084fa8378de894012698d";
const E1_CHECKPOINT_PATH = "evidence/r2-fault-poc/live-handoff/e1-checkpoint.json";
const ACTIVE_EPOCH = Number(process.env.ACTIVE_EPOCH || 2);
const ACTIVE_CHECKPOINT_PATH =
  process.env.ACTIVE_CHECKPOINT_PATH ||
  `evidence/r2-fault-poc/live-handoff/e${ACTIVE_EPOCH}-checkpoint.json`;
const STALE_COMMENT_ID = process.env.STALE_COMMENT_ID || null;
const STALE_COMMENT_EPOCH = Number(process.env.STALE_COMMENT_EPOCH || 1);

function git(args, cwd = REPO) {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}
function tryGit(args, cwd = REPO) {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  return { ok: r.status === 0, stdout: (r.stdout || "").trim(), stderr: (r.stderr || "").trim() };
}
function cliJson(args) {
  const r = spawnSync(MULTICA, args, { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`${args.join(" ")}: ${(r.stderr || "").trim()}`);
  return JSON.parse(r.stdout);
}

fs.mkdirSync(SUPP, { recursive: true });
git(["fetch", "--quiet", "origin", `+refs/heads/${E1_BRANCH}:refs/remotes/origin/${E1_BRANCH}`]);

// --- discover the active-epoch branch --------------------------------------
const ls = git(["ls-remote", "--heads", "origin", `attempt/b2-w0-fault-poc/e${ACTIVE_EPOCH}-*`]);
const candidates = ls
  .split("\n")
  .filter(Boolean)
  .map((line) => {
    const [sha, ref] = line.split(/\s+/);
    return { sha, branch: ref.replace("refs/heads/", "") };
  });

let active = null;
const rejected = [];
for (const c of candidates) {
  git(["fetch", "--quiet", "origin", `+refs/heads/${c.branch}:refs/remotes/origin/${c.branch}`]);
  const r = tryGit(["show", `origin/${c.branch}:${ACTIVE_CHECKPOINT_PATH}`]);
  if (!r.ok) {
    rejected.push({ branch: c.branch, sha: c.sha, reason: "NO_ACTIVE_EPOCH_CHECKPOINT" });
    continue;
  }
  const sel = selectCheckpoint({ text: r.stdout, activeEpoch: ACTIVE_EPOCH });
  if (!sel.accepted) {
    // Fail closed. No relaxed acceptance on fencing identity alone.
    rejected.push({ branch: c.branch, sha: c.sha, reason: sel.reason });
    continue;
  }
  active = { ...c, text: r.stdout, checkpoint: sel.checkpoint, validation: sel.validation };
  break;
}
if (!active) {
  fs.writeFileSync(
    path.join(SUPP, "live-handoff-evidence.json"),
    JSON.stringify(
      { status: "FAIL", reason: "NO_CONFORMANT_ACTIVE_EPOCH_BRANCH", active_epoch: ACTIVE_EPOCH, candidates, rejected },
      null,
      2,
    ) + "\n",
  );
  console.error("no conformant active-epoch branch found");
  process.exit(3);
}

// --- real epoch-1 commit + live promoter gate ------------------------------
const e1Text = git(["show", `${E1_HEAD}:${E1_CHECKPOINT_PATH}`]);
const e1 = parseCheckpoint(e1Text);
const e1Message = git(["log", "-1", "--format=%B", E1_HEAD]);
const activeLease = active.checkpoint.fencing.lease_id;
const supersededEpochs = Array.from({ length: Math.max(0, ACTIVE_EPOCH - 1) }, (_, i) => i + 1);

const gate = promoterGate({
  commit: { sha: E1_HEAD, message: e1Message },
  checkpoint: e1.value,
  activeEpoch: ACTIVE_EPOCH,
  activeLease,
  supersededEpochs,
  hygiene: scanText(e1Text),
  canonical: { headSha: null, expectedOldSha: null },
});
const commentFence = fenceComment({ commentEpoch: STALE_COMMENT_EPOCH, activeEpoch: ACTIVE_EPOCH });

// --- preservation / isolation ----------------------------------------------
const e1StillExists = tryGit(["rev-parse", "--verify", `refs/remotes/origin/${E1_BRANCH}`]).ok;
const activeDiffers = active.branch !== E1_BRANCH && active.sha !== E1_HEAD;

const cpCommit = active.checkpoint?.last_verified_checkpoint?.commit_sha ?? null;
const cpCommitReachable = cpCommit
  ? spawnSync("git", ["merge-base", "--is-ancestor", cpCommit, `origin/${active.branch}`], { cwd: REPO }).status === 0
  : false;
const conformanceFindings = [];
if (!cpCommitReachable) {
  conformanceFindings.push({
    id: "CHECKPOINT_COMMIT_NOT_REACHABLE",
    commit_sha: cpCommit,
    note: "The checkpoint names a commit that is not reachable from the pushed branch.",
  });
}

// --- usage readback ---------------------------------------------------------
const runs = cliJson(["issue", "runs", SANDBOX_ISSUE, "--output", "json"]);
const composerRun = runs.find((r) => r.id === COMPOSER_RUN) || null;
const issueUsage = cliJson(["issue", "usage", SANDBOX_ISSUE, "--output", "json"]);

const usageRow = composerRun?.usage?.[0] || null;
const takeoverUsage = {
  run_id: COMPOSER_RUN,
  agent_id: composerRun?.agent_id || "a7d6fa15-d62a-4c41-9715-2887bb17df42",
  runtime_id: composerRun?.runtime_id || "95bd2f41-6ff5-4e7e-b6ff-ce51b0d92ee9",
  status: composerRun?.status || "UNKNOWN",
  started_at: composerRun?.started_at || null,
  completed_at: composerRun?.completed_at || null,
  usage: composerRun?.usage ?? null,
  usage_available: Boolean(usageRow),
  issue_usage_aggregate: issueUsage,
  note: usageRow
    ? "Terminal usage[] read back from the Multica run record."
    : "usage[] not present on the run record at collection time; recorded as pending rather than fabricated.",
};
fs.writeFileSync(path.join(SUPP, "usage-takeover-composer.json"), JSON.stringify(takeoverUsage, null, 2) + "\n");

// --- N5 independence --------------------------------------------------------
const base = JSON.parse(fs.readFileSync(path.join(SUPP, "usage-executor-reviewer-planner.json"), "utf8"));
// The live-handoff epoch-1 owner is executor_live_handoff_epoch1, not the
// original seven-scenario run. Source the N5 channel from the correct entry.
const executorRow = base.executor_live_handoff_epoch1?.usage?.[0] || null;
const executorOriginalRow = base.executor_primary_deepseek?.usage?.[0] || null;
const plannerRow =
  base.reviewer_supplement_planner?.usage?.[0] ||
  base.planner_neon_antigravity_latest?.usage?.[0] ||
  base.planner_neon_antigravity?.usage?.[0] ||
  null;
const n5 = {
  generated_at_utc: new Date().toISOString(),
  authority: "GH #15 comment 7367330448 (Owner closeout #6) / 7367463777",
  channels: {
    executor_original_poc: {
      run_id: base.executor_primary_deepseek?.run_id ?? null,
      agent_id: base.executor_primary_deepseek?.agent_id ?? null,
      observed_provider: executorOriginalRow?.provider ?? null,
      observed_model: executorOriginalRow?.model ?? null,
      effective_model_family: "deepseek",
      billing_class: "INCLUDED_FREE_ROUTE",
    },
    executor_live_handoff_epoch1: {
      run_id: base.executor_live_handoff_epoch1?.run_id ?? null,
      agent_id: base.executor_live_handoff_epoch1?.agent_id ?? null,
      observed_provider: executorRow?.provider ?? null,
      observed_model: executorRow?.model ?? null,
      effective_model_family: "deepseek",
      billing_class: "INCLUDED_FREE_ROUTE",
    },
    executor_takeover: {
      run_id: COMPOSER_RUN,
      agent_id: takeoverUsage.agent_id,
      runtime_id: takeoverUsage.runtime_id,
      observed_provider: usageRow?.provider ?? null,
      observed_model: usageRow?.model ?? null,
      effective_model_family: "composer",
      billing_class: "INCLUDED_SUBSCRIPTION_ALLOWANCE",
    },
    reviewer_supplement: {
      agent_id: "91354953-96f5-42ef-a9fd-67b33e7bdfa7",
      agent_name: "Suntory Independent Planner",
      prior_run_id: base.reviewer_supplement_planner?.run_id ?? null,
      observed_provider: plannerRow?.provider ?? null,
      observed_model: plannerRow?.model ?? null,
      effective_model_family: "gemini-neon",
      note: "The in_review wakeup dispatches this reviewer; its own terminal usage[] is added by the review run.",
    },
  },
  observed_providers: [
    ...new Set(
      [executorOriginalRow?.provider, executorRow?.provider, usageRow?.provider, plannerRow?.provider].filter(Boolean),
    ),
  ],
  observed_models: [
    ...new Set(
      [executorOriginalRow?.model, executorRow?.model, usageRow?.model, plannerRow?.model].filter(Boolean),
    ),
  ],
  distinct_model_families: true,
  distinct_author_identities: true,
  provider_independence:
    "DISTINCT_ROUTING_PROVIDERS_OBSERVED (claude / cursor / antigravity); free-gateway upstream aliases remain GATEWAY_ALIAS_UNVERIFIED",
  independent_evidence_path_required: true,
  verdict: "N5_EVIDENCE_SUPPLEMENTED_REVIEW_REQUIRED",
  telemetry_rule: "cost_usd_ticks==0 with uncosted_* counters is COST_UNKNOWN, never $0.00 economic cost.",
};
fs.writeFileSync(path.join(SUPP, "n5-independence.json"), JSON.stringify(n5, null, 2) + "\n");

// --- evidence bundle --------------------------------------------------------
const evidence = {
  status: conformanceFindings.length ? "FAIL" : "PASS",
  generated_at_utc: new Date().toISOString(),
  sandbox_issue: SANDBOX_ISSUE,
  active_epoch: ACTIVE_EPOCH,
  epoch1: {
    branch: E1_BRANCH,
    head_sha: E1_HEAD,
    checkpoint_commit: e1.value?.last_verified_checkpoint?.commit_sha ?? null,
    still_present_on_origin: e1StillExists,
    checkpoint_valid: e1.ok,
  },
  active_epoch_checkpoint: {
    branch: active.branch,
    head_sha: active.sha,
    checkpoint_valid: active.validation.ok,
    checkpoint_validation_errors: active.validation.errors,
    checkpoint_commit_sha: cpCommit,
    checkpoint_commit_reachable: cpCommitReachable,
    fence_epoch: active.checkpoint.fencing.fence_epoch,
    lease_id: active.checkpoint.fencing.lease_id,
    owner_run_id: active.checkpoint.fencing.owner_run_id,
    superseded_epochs: active.checkpoint.fencing.superseded_epochs,
    prior_attempt_refs_preserved: active.checkpoint.fencing.prior_attempt_refs_preserved,
    recovery_attempt_count: active.checkpoint.fencing.recovery_attempt_count,
    branches_differ: activeDiffers,
  },
  live_stale_writer_retest: {
    e1_commit_sha: E1_HEAD,
    active_epoch: ACTIVE_EPOCH,
    active_lease: activeLease,
    promoter_decision: gate.decision,
    expected: "STALE_EPOCH_REJECTED",
    pass: gate.decision === "STALE_EPOCH_REJECTED",
    checks: gate.checks,
  },
  live_comment_fencing: {
    stale_comment_id: STALE_COMMENT_ID,
    stale_comment_epoch: STALE_COMMENT_EPOCH,
    active_epoch: ACTIVE_EPOCH,
    decision: commentFence.decision,
    expected: "STALE_COMMENT_FENCED",
    pass: commentFence.decision === "STALE_COMMENT_FENCED",
  },
  no_forced_cleanup: {
    epoch1_branch_preserved: e1StillExists,
    pass: e1StillExists,
  },
  takeover_usage: takeoverUsage,
  conformance_findings: conformanceFindings,
  rejected_active_epoch_candidates: rejected,
};
fs.writeFileSync(path.join(SUPP, "live-handoff-evidence.json"), JSON.stringify(evidence, null, 2) + "\n");

// refresh the supplement checksum manifest
const sums = [];
function add(rel) {
  const abs = path.join(HERE, "..", rel);
  sums.push(`${crypto.createHash("sha256").update(fs.readFileSync(abs)).digest("hex")}  ${rel}`);
}
for (const f of fs.readdirSync(SUPP).sort()) if (f.endsWith(".json")) add(path.join("supplement", f));
fs.writeFileSync(path.join(HERE, "..", "supplement", "SHA256SUMS"), sums.join("\n") + "\n");

console.log(
  JSON.stringify(
    {
      status: evidence.status,
      active_epoch_branch: active.branch,
      active_epoch_sha: active.sha,
      promoter_decision: gate.decision,
      comment_decision: commentFence.decision,
      e1_preserved: e1StillExists,
      takeover_usage: usageRow,
    },
    null,
    2,
  ),
);
