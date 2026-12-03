import fs from "node:fs";
import path from "node:path";
import { scanText } from "./hygiene.mjs";

export const CHECKPOINT_SCHEMA = "suntory.checkpoint/v2";

const EXECUTION_DISPOSITIONS = [
  "PENDING", "RUNNING", "TERMINAL_COMPLETE", "TERMINAL_FAIL", "TERMINAL_BLOCKED",
  "TERMINAL_INCOMPLETE", "TERMINAL_CANCELLED", "NOT_RUN_CONDITIONAL",
];
const EVIDENCE_ACCEPTANCE = ["NOT_SUBMITTED", "UNDER_REVIEW", "ACCEPTED", "REJECTED", "UNAVAILABLE"];
const PRODUCT_GATE_VERDICTS = ["PENDING", "PASS", "FAIL", "NOT_VERIFIED", "NOT_APPLICABLE"];
const RECOVERY_STATES = ["NONE", "CHECKPOINTED", "RECOVERING", "EXHAUSTED"];
const AUTH_LEVELS = ["L0", "L1", "L2", "L3", "L4", "L5"];

export function makeCheckpointValidator({ wpId, attemptBranchRe }) {
  return function validateCheckpoint(cp, expected = {}) {
    const errors = [];
    const req = (cond, msg) => { if (!cond) errors.push(msg); };
    if (!cp || typeof cp !== "object" || Array.isArray(cp)) {
      return { ok: false, errors: ["CHECKPOINT_NOT_AN_OBJECT"] };
    }

    const serialized = JSON.stringify(cp);
    const hygiene = scanText(serialized);
    if (!hygiene.ok) errors.push("CHECKPOINT_CONTENT_SECRET_OR_LOCAL_PATH");

    req(cp.schema_version === CHECKPOINT_SCHEMA, "SCHEMA_VERSION_MISMATCH");
    req(typeof cp.task_id === "string" && cp.task_id.length > 0, "MISSING_TASK_ID");
    req(typeof cp.multica_issue_uuid === "string" && cp.multica_issue_uuid.length > 10, "MISSING_MULTICA_ISSUE_UUID");
    req(cp.wp_id === (expected.wpId ?? wpId), "WP_ID_MISMATCH");
    req(AUTH_LEVELS.includes(cp.authorization_level), "BAD_AUTHORIZATION_LEVEL");
    req(Array.isArray(cp.authority_refs) && cp.authority_refs.length > 0, "MISSING_AUTHORITY_REFS");
    req(typeof cp.baseline_sha === "string" && /^[0-9a-f]{40}$/.test(cp.baseline_sha), "BAD_BASELINE_SHA");

    const f = cp.fencing;
    if (!f || typeof f !== "object") errors.push("MISSING_FENCING");
    else {
      req(Number.isInteger(f.fence_epoch) && f.fence_epoch >= 1, "BAD_FENCE_EPOCH");
      req(f.max_recovery_attempts === 2, "MAX_RECOVERY_ATTEMPTS_NOT_2");
      req(typeof f.lease_id === "string" && f.lease_id.length > 0, "MISSING_LEASE_ID");
      req(typeof f.owner_run_id === "string" && /^[0-9a-f-]{36}$/.test(f.owner_run_id), "BAD_OWNER_RUN_ID");
      req(f.owner_run_id !== cp.multica_issue_uuid, "OWNER_RUN_ID_ISSUE_UUID_CONFUSION");
      req(typeof f.canonical_target_branch === "string" && f.canonical_target_branch.length > 0, "MISSING_CANONICAL_TARGET");
      const m = typeof f.attempt_branch === "string" ? attemptBranchRe.exec(f.attempt_branch) : null;
      req(Boolean(m), "BAD_ATTEMPT_BRANCH_PATTERN");
      if (m && Number.isInteger(f.fence_epoch)) req(Number(m[1]) === f.fence_epoch, "ATTEMPT_BRANCH_EPOCH_MISMATCH");
    }

    const d = cp.disposition;
    if (!d || typeof d !== "object") errors.push("MISSING_DISPOSITION");
    else {
      req(EXECUTION_DISPOSITIONS.includes(d.execution_disposition), "BAD_EXECUTION_DISPOSITION");
      req(EVIDENCE_ACCEPTANCE.includes(d.evidence_acceptance), "BAD_EVIDENCE_ACCEPTANCE");
      req(PRODUCT_GATE_VERDICTS.includes(d.product_gate_verdict), "BAD_PRODUCT_GATE_VERDICT");
      req(RECOVERY_STATES.includes(d.recovery_state), "BAD_RECOVERY_STATE");
      if (d.product_gate_verdict === "PASS") {
        req(d.execution_disposition === "TERMINAL_COMPLETE", "PASS_WITHOUT_TERMINAL_COMPLETE");
        req(d.evidence_acceptance === "ACCEPTED", "PASS_WITHOUT_ACCEPTED_EVIDENCE");
      }
    }

    const lv = cp.last_verified_checkpoint;
    if (!lv || typeof lv !== "object") errors.push("MISSING_LAST_VERIFIED_CHECKPOINT");
    else {
      req(typeof lv.commit_sha === "string" && /^[0-9a-f]{40}$/.test(lv.commit_sha), "BAD_CHECKPOINT_COMMIT_SHA");
      if (lv.pushed_to_origin === true) req(lv.commit_trailers_verified === true, "CHECKPOINT_TRAILERS_NOT_VERIFIED");
    }

    req(cp.runtime_hygiene?.secret_redaction_verified === true, "SECRET_REDACTION_NOT_VERIFIED");
    req(cp.runtime_hygiene?.contains_local_absolute_paths === false, "CONTAINS_LOCAL_ABSOLUTE_PATHS");
    req(typeof cp.exact_next_safe_action === "string" && cp.exact_next_safe_action.length > 0, "MISSING_NEXT_SAFE_ACTION");

    return { ok: errors.length === 0, errors };
  };
}

export const validateToolchainCheckpoint = makeCheckpointValidator({
  wpId: "B2-W0-TOOLCHAIN",
  attemptBranchRe: /^attempt\/b2-w0-toolchain\/e(\d+)-[a-z0-9]+$/,
});

/** PID alive probe (MC-07: signal 0 only — same semantics as bounded-server.mjs). */
export function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export function checkpointLockDir(statePath) {
  return `${statePath}.lock`;
}

function lockPidFile(lockDir) {
  return path.join(lockDir, "pid");
}

export function readLockOwnerPid(lockDir) {
  try {
    const raw = fs.readFileSync(lockPidFile(lockDir), "utf8").trim();
    const n = Number(raw);
    return Number.isInteger(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

/**
 * Claim exclusive writer lock: mkdir + pid file, then re-read to verify we won any steal race.
 * A missing pid file on EEXIST is contended (not stale) — never treat as dead owner.
 */
function tryClaimLockDir(lockDir) {
  const self = process.pid;
  try {
    fs.mkdirSync(lockDir);
  } catch (e) {
    if (e?.code === "EEXIST") return { ok: false, contended: true };
    throw e;
  }
  try {
    fs.writeFileSync(lockPidFile(lockDir), String(self), { flag: "wx" });
  } catch {
    try {
      fs.rmSync(lockDir, { recursive: true, force: true });
    } catch {
      /* */
    }
    return { ok: false, contended: true };
  }
  const owner = readLockOwnerPid(lockDir);
  if (owner !== self) return { ok: false, contended: true, owner };
  return { ok: true, owner: self };
}

function stealStaleLock(lockDir) {
  try {
    fs.rmSync(lockDir, { recursive: true, force: true });
  } catch {
    return { ok: false, reason: "lock_unstealable" };
  }
  const claimed = tryClaimLockDir(lockDir);
  if (!claimed.ok) return { ok: false, reason: claimed.contended ? "lock_contended" : "lock_unstealable" };
  return { ok: true, owner: claimed.owner };
}

/**
 * Acquire `${statePath}.lock` for checkpoint/coordinator writes.
 * @returns {{ ok: true, lockDir: string } | { ok: false, reason: string, owner_pid?: number }}
 */
export function acquireCheckpointLock(statePath, { maxAttempts = 8, retryDelayMs = 15 } = {}) {
  const lockDir = checkpointLockDir(statePath);
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const claimed = tryClaimLockDir(lockDir);
    if (claimed.ok) return { ok: true, lockDir };

    const owner = readLockOwnerPid(lockDir);
    if (owner === null) {
      if (attempt + 1 < maxAttempts) {
        busyWait(retryDelayMs);
        continue;
      }
      return { ok: false, reason: "lock_contended" };
    }

    if (isPidAlive(owner)) {
      if (owner === process.pid) return { ok: true, lockDir };
      return { ok: false, reason: "lock_held_by_live_writer", owner_pid: owner };
    }

    const stolen = stealStaleLock(lockDir);
    if (stolen.ok) return { ok: true, lockDir };
    if (stolen.reason === "lock_contended" && attempt + 1 < maxAttempts) {
      busyWait(retryDelayMs);
      continue;
    }
    return { ok: false, reason: stolen.reason ?? "lock_unstealable", owner_pid: owner };
  }
  return { ok: false, reason: "lock_contended" };
}

/** Release lock only when this process owns the pid file (never drop a live peer's lock). */
export function releaseCheckpointLock(statePath) {
  const lockDir = checkpointLockDir(statePath);
  if (!fs.existsSync(lockDir)) return { released: true };
  const owner = readLockOwnerPid(lockDir);
  if (owner !== process.pid) return { released: false, reason: "not_lock_owner", owner_pid: owner };
  try {
    fs.rmSync(lockDir, { recursive: true, force: true });
    return { released: true };
  } catch {
    return { released: false, reason: "release_failed", owner_pid: owner };
  }
}

function busyWait(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    /* spin */
  }
}

export function atomicWriteText(file, data) {
  const tmp = `${file}.tmp.${process.pid}`;
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
}

/**
 * Coordinator mint under an exclusive lock. Rejects writes when an active lease does not match.
 */
export function mintCoordinatorState({
  statePath,
  fenceEpoch,
  leaseId,
  wpId = "B2-W0-TOOLCHAIN",
  requiredLease,
}) {
  const lock = acquireCheckpointLock(statePath);
  if (!lock.ok) return { decision: "REJECTED", reason: lock.reason, owner_pid: lock.owner_pid };

  let priorBytes = null;
  try {
    if (fs.existsSync(statePath)) priorBytes = fs.readFileSync(statePath);

    const st = priorBytes ? JSON.parse(priorBytes.toString("utf8")) : null;
    const activeLease = st?.active_lease_id;
    const required = requiredLease ?? leaseId;

    if (st && activeLease && activeLease !== required) {
      return { decision: "REJECTED", reason: "stale_lease_rejected", active_lease_id: activeLease };
    }

    if (!Number.isInteger(fenceEpoch) || fenceEpoch < 1) {
      return { decision: "REJECTED", reason: "invalid_fence_epoch" };
    }

    if (st) {
      const activeEpoch = st.active_fence_epoch;
      if (Number.isInteger(activeEpoch) && fenceEpoch <= activeEpoch) {
        return { decision: "REJECTED", reason: "already_minted", active_fence_epoch: activeEpoch };
      }
      if (leaseId === activeLease) {
        return { decision: "REJECTED", reason: "mint_requires_new_lease", active_lease_id: activeLease };
      }
    }

    const next = {
      wp_id: wpId,
      active_fence_epoch: fenceEpoch,
      active_lease_id: leaseId,
      minted_at: new Date().toISOString(),
      events: [...(st?.events ?? []), { at: new Date().toISOString(), event: "mint", fence_epoch: fenceEpoch, lease_id: leaseId }],
    };

    atomicWriteText(statePath, `${JSON.stringify(next, null, 2)}\n`);
    return { decision: "ACCEPTED", state: next };
  } catch (e) {
    if (priorBytes != null) atomicWriteText(statePath, priorBytes.toString("utf8"));
    return { decision: "REJECTED", reason: "mint_failed", detail: e?.message ?? String(e) };
  } finally {
    releaseCheckpointLock(statePath);
  }
}