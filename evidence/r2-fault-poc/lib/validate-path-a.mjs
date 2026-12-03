#!/usr/bin/env node
// Post-push verification of the Path A (F1-F5) repair on the active epoch-3
// branch. Read-only: it never pushes and never reruns the seven scenarios.
//
// It measures the things the reviewer asked for on the real pushed refs:
//   - the epoch-3 checkpoint validates and is accepted by the strict selector;
//   - the sealed epoch-2 checkpoint is rejected by the same strict selector;
//   - the checkpoint commit is a reachable ancestor on origin;
//   - the actual repair commit passes promoterGate() with PROMOTED;
//   - the sealed and protected refs are unchanged;
//   - the accepted top-level manifest still verifies;
//   - the seven scenario result files are byte-identical to the accepted package.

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

const BRANCH = "attempt/b2-w0-fault-poc/e3-7f6c06c5";
const E3_CP = "evidence/r2-fault-poc/live-handoff/e3-checkpoint.json";
const E2_CP = "evidence/r2-fault-poc/live-handoff/e2-checkpoint.json";
const ACTIVE_EPOCH = 3;
const LEASE = "lease-b2-w0-fault-poc-live-e3-7f6c06c5";
const SUPERSEDED = [1, 2];
const ACCEPTED_PACKAGE = "d6e0601979561279efe1bcdff33ba44333b54ea6";

const expectedRefs = {
  "refs/heads/attempt/b2-w0-fault-poc/e1-1f27bd93": ACCEPTED_PACKAGE,
  "refs/heads/attempt/b2-w0-fault-poc/e1-e990baba": "1070aa2afdb787e1d251c3691ab5af64277bc0e7",
  "refs/heads/attempt/b2-w0-fault-poc/e2-692c270b": "0de483bcc2d527b609e3250f2ab0d03d87594a5e",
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
function verifyManifestFromTree(treeish, basePrefix, manifestPath) {
  const text = git(["show", `${treeish}:${manifestPath}`]);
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
    const r = spawnSync("git", ["show", `${treeish}:${basePrefix}${row.file}`], { cwd: REPO });
    if (r.status !== 0) {
      failures.push({ file: row.file, reason: "MISSING" });
      continue;
    }
    if (sha256(r.stdout) !== row.hash) failures.push({ file: row.file, reason: "HASH_MISMATCH" });
  }
  return { manifest: manifestPath, entries: rows.length, failures, ok: failures.length === 0 };
}

git(["fetch", "--quiet", "origin", `+refs/heads/${BRANCH}:refs/remotes/origin/${BRANCH}`]);
const head = git(["rev-parse", `origin/${BRANCH}`]);
const headMessage = git(["log", "-1", "--format=%B", `origin/${BRANCH}`]);

const e3Text = git(["show", `${head}:${E3_CP}`]);
const e2Text = git(["show", `0de483bcc2d527b609e3250f2ab0d03d87594a5e:${E2_CP}`]);
const e3 = parseCheckpoint(e3Text);
const e2 = parseCheckpoint(e2Text);

const selectE3 = selectCheckpoint({ text: e3Text, activeEpoch: ACTIVE_EPOCH, activeLease: LEASE });
const selectE2UnderE3 = selectCheckpoint({ text: e2Text, activeEpoch: ACTIVE_EPOCH });
const selectE2UnderE2 = selectCheckpoint({ text: e2Text, activeEpoch: 2 });
const v3 = validateCheckpoint(e3.value, { epoch: ACTIVE_EPOCH, leaseId: LEASE });

const cpCommit = e3.value?.last_verified_checkpoint?.commit_sha ?? null;
const cpCommitReachable = cpCommit ? reachable(cpCommit, `origin/${BRANCH}`) : false;

const gateHead = promoterGate({
  commit: { sha: head, message: headMessage },
  checkpoint: e3.value,
  activeEpoch: ACTIVE_EPOCH,
  activeLease: LEASE,
  supersededEpochs: SUPERSEDED,
  hygiene: scanText(e3Text),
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

const acceptedManifest = verifyManifestFromTree(head, "evidence/r2-fault-poc/", "evidence/r2-fault-poc/SHA256SUMS");
const supplementManifest = verifyManifestFromTree(
  head,
  "evidence/r2-fault-poc/",
  "evidence/r2-fault-poc/supplement/SHA256SUMS",
);
const liveManifest = verifyManifestFromTree(
  head,
  "evidence/r2-fault-poc/",
  "evidence/r2-fault-poc/live-handoff/SHA256SUMS",
);

const scenarioFiles = fs.readdirSync(path.join(EV, "results")).filter((f) => /^scenario-\d+\.json$/.test(f)).sort();
const scenarioChecks = scenarioFiles.map((f) => {
  const current = sha256(gitBuf(["show", `${head}:evidence/r2-fault-poc/results/${f}`]));
  const accepted = sha256(gitBuf(["show", `${ACCEPTED_PACKAGE}:evidence/r2-fault-poc/results/${f}`]));
  return { file: `results/${f}`, byte_identical_to_accepted: current === accepted };
});

const checks = {
  epoch3_checkpoint_valid: v3.ok,
  epoch3_checkpoint_selected: selectE3.accepted,
  epoch2_checkpoint_rejected_by_strict_selector_under_epoch3: !selectE2UnderE3.accepted,
  epoch2_checkpoint_rejected_by_strict_selector_under_epoch2: !selectE2UnderE2.accepted,
  checkpoint_commit_reachable: cpCommitReachable,
  promoter_gate_on_pushed_head: gateHead.decision,
  promoter_gate_promoted: gateHead.decision === "PROMOTED",
  sealed_and_protected_refs_unchanged: sealedRefChecks.every((r) => r.unchanged),
  accepted_top_level_manifest_ok: acceptedManifest.ok,
  supplement_manifest_ok: supplementManifest.ok,
  live_handoff_manifest_ok: liveManifest.ok,
  scenarios_byte_identical_to_accepted: scenarioChecks.every((s) => s.byte_identical_to_accepted),
  hygiene_ok: scanText(e3Text).ok && scanText(headMessage).ok,
};

const ok = Object.entries(checks).every(([k, v]) =>
  k === "promoter_gate_on_pushed_head" ? v === "PROMOTED" : v === true,
);

const result = {
  schema: "suntory.path-a-verified/v1",
  generated_at_utc: new Date().toISOString().replace(/\.\d+Z$/, "Z"),
  issue: "THEB-31",
  run_id: "01a23a47-7ca8-7654-8465-3f237f6c06c5",
  branch: BRANCH,
  pushed_head_sha: head,
  checks,
  detail: {
    epoch3_checkpoint_validation: v3,
    strict_selector_epoch3: selectE3,
    strict_selector_epoch2_under_epoch3: { accepted: selectE2UnderE3.accepted, reason: selectE2UnderE3.reason },
    strict_selector_epoch2_under_epoch2: { accepted: selectE2UnderE2.accepted, reason: selectE2UnderE2.reason },
    checkpoint_commit_sha: cpCommit,
    checkpoint_commit_reachable: cpCommitReachable,
    promoter_gate: { decision: gateHead.decision, checks: gateHead.checks, trailers: gateHead.trailers },
    sealed_ref_checks: sealedRefChecks,
    accepted_top_level_manifest: acceptedManifest,
    supplement_manifest: supplementManifest,
    live_handoff_manifest: liveManifest,
    scenario_checks: scenarioChecks,
  },
  overall: ok ? "PASS" : "FAIL",
};

fs.writeFileSync(OUT, JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result, null, 2));
if (!ok) process.exit(2);
