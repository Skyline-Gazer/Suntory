import crypto from "node:crypto";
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

export const validateLockfixCheckpoint = makeCheckpointValidator({
  wpId: "B2-W0-LOCKFIX",
  attemptBranchRe: /^attempt\/b2-w0-lockfix\/e(\d+)-[a-z0-9]+$/,
});

const LOCK_SCHEMA = "suntory.checkpoint-lock/v1";
export const CHECKPOINT_LOCK_INIT_GRACE_MS = 750;
const INIT_GRACE_MS = CHECKPOINT_LOCK_INIT_GRACE_MS;
const heldLocks = new Map();
const lockTestHooks = { pidAlive: null, renameFail: false };

/** @internal selftest fault injection only */
export function setCheckpointLockTestHooks(hooks = {}) {
  if (hooks.pidAlive !== undefined) lockTestHooks.pidAlive = hooks.pidAlive;
  if (hooks.renameFail !== undefined) lockTestHooks.renameFail = Boolean(hooks.renameFail);
}

/** @internal */
export function resetCheckpointLockTestHooks() {
  lockTestHooks.pidAlive = null;
  lockTestHooks.renameFail = false;
}

/** PID alive probe (MC-07): signal 0; EPERM is fail-closed alive — same family as bounded-server semantics. */
export function isPidAlive(pid) {
  if (typeof lockTestHooks.pidAlive === "function") return lockTestHooks.pidAlive(pid);
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    if (e?.code === "EPERM") return true;
    return false;
  }
}

export function checkpointLockPath(statePath) {
  return `${statePath}.lock`;
}

/** @deprecated directory-era helper — lock is a single file at this path */
export function checkpointLockDir(statePath) {
  return checkpointLockPath(statePath);
}

export function readLockRecord(lockFile) {
  try {
    const raw = fs.readFileSync(lockFile, "utf8");
    const rec = JSON.parse(raw);
    if (rec?.schema !== LOCK_SCHEMA) return { kind: "corrupt" };
    const pid = Number(rec.pid);
    const token = rec.token;
    if (!Number.isInteger(pid) || pid <= 0 || typeof token !== "string" || !token) return { kind: "corrupt" };
    return { kind: "ok", pid, token, record: rec };
  } catch (e) {
    if (e?.code === "EPERM") return { kind: "held", reason: "lock_read_eperm" };
    return { kind: "corrupt" };
  }
}

export function readLockOwnerPid(lockPath) {
  const rec = readLockRecord(lockPath);
  return rec.kind === "ok" ? rec.pid : null;
}

function busyWait(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    /* spin */
  }
}

function tryCreateLockExclusive(lockFile, token) {
  const self = process.pid;
  let fd;
  try {
    fd = fs.openSync(lockFile, "wx");
  } catch (e) {
    if (e?.code === "EEXIST") return { ok: false, exists: true };
    throw e;
  }
  const payload = JSON.stringify({
    schema: LOCK_SCHEMA,
    pid: self,
    token,
    acquired_at: new Date().toISOString(),
  });
  try {
    fs.writeFileSync(fd, payload);
    if (typeof fs.fsyncSync === "function") fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  const verify = readLockRecord(lockFile);
  if (verify.kind !== "ok" || verify.pid !== self || verify.token !== token) {
    try {
      fs.unlinkSync(lockFile);
    } catch {
      /* */
    }
    return { ok: false, exists: true };
  }
  return { ok: true, lockFile, token };
}

function tryRemoveStaleLockFile(lockFile, { expectedPid = null } = {}) {
  const cur = readLockRecord(lockFile);
  if (cur.kind === "held") return { ok: false, reason: "lock_held_by_live_writer" };
  if (cur.kind === "ok") {
    if (isPidAlive(cur.pid)) return { ok: false, reason: "lock_held_by_live_writer", owner_pid: cur.pid };
    if (expectedPid != null && cur.pid !== expectedPid) return { ok: false, reason: "lock_contended" };
    try {
      fs.unlinkSync(lockFile);
      return { ok: true };
    } catch (e) {
      if (e?.code === "ENOENT") return { ok: false, reason: "lock_contended" };
      return { ok: false, reason: "lock_unstealable" };
    }
  }
  try {
    const stat = fs.statSync(lockFile);
    const age = Date.now() - stat.mtimeMs;
    if (age < INIT_GRACE_MS) return { ok: false, reason: "lock_contended" };
    fs.unlinkSync(lockFile);
    return { ok: true, incomplete: true };
  } catch (e) {
    if (e?.code === "ENOENT") return { ok: false, reason: "lock_contended" };
    if (e?.code === "EPERM") return { ok: false, reason: "lock_held_by_live_writer" };
    return { ok: false, reason: "lock_unstealable" };
  }
}

/**
 * Acquire `${statePath}.lock` (exclusive file + token). One hold per process per state path.
 * @returns {{ ok: true, lockFile: string, token: string } | { ok: false, reason: string, owner_pid?: number }}
 */
export function acquireCheckpointLock(statePath, { maxAttempts = 24, retryDelayMs = 25 } = {}) {
  if (heldLocks.has(statePath)) {
    return { ok: false, reason: "lock_already_held_in_process" };
  }
  const lockFile = checkpointLockPath(statePath);
  const token = crypto.randomUUID();
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const created = tryCreateLockExclusive(lockFile, token);
    if (created.ok) {
      heldLocks.set(statePath, { token, lockFile });
      return { ok: true, lockFile, token };
    }

    const current = readLockRecord(lockFile);
    if (current.kind === "held") {
      return { ok: false, reason: "lock_held_by_live_writer" };
    }
    if (current.kind === "ok" && isPidAlive(current.pid)) {
      return { ok: false, reason: "lock_held_by_live_writer", owner_pid: current.pid };
    }

    const removed = tryRemoveStaleLockFile(lockFile, {
      expectedPid: current.kind === "ok" ? current.pid : null,
    });
    if (removed.ok) {
      const reclaimed = tryCreateLockExclusive(lockFile, token);
      if (reclaimed.ok) {
        heldLocks.set(statePath, { token, lockFile });
        return { ok: true, lockFile, token };
      }
    }

    if (attempt + 1 < maxAttempts) busyWait(retryDelayMs);
  }
  return { ok: false, reason: "lock_contended" };
}

/** Release only when this acquisition token still owns the lock file. */
export function releaseCheckpointLock(statePath, { token } = {}) {
  const held = heldLocks.get(statePath);
  if (!held) return { released: false, reason: "no_lock_held_in_process" };
  if (token != null && held.token !== token) {
    return { released: false, reason: "not_lock_owner" };
  }
  const lockFile = held.lockFile;
  const cur = readLockRecord(lockFile);
  if (cur.kind !== "ok" || cur.token !== held.token || cur.pid !== process.pid) {
    heldLocks.delete(statePath);
    return { released: false, reason: "not_lock_owner", owner_pid: cur.kind === "ok" ? cur.pid : null };
  }
  try {
    fs.unlinkSync(lockFile);
    heldLocks.delete(statePath);
    return { released: true };
  } catch {
    return { released: false, reason: "release_failed", owner_pid: cur.pid };
  }
}

export function atomicWriteText(file, data) {
  if (lockTestHooks.renameFail) throw new Error("rename_injected");
  const tmp = `${file}.tmp.${process.pid}.${crypto.randomBytes(8).toString("hex")}`;
  try {
    fs.writeFileSync(tmp, data, { flag: "wx" });
    fs.renameSync(tmp, file);
  } catch (e) {
    try {
      fs.unlinkSync(tmp);
    } catch {
      /* */
    }
    throw e;
  }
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
  if (typeof leaseId !== "string" || !leaseId.trim()) {
    return { decision: "REJECTED", reason: "missing_lease_id" };
  }

  let lock;
  try {
    lock = acquireCheckpointLock(statePath);
  } catch (e) {
    return { decision: "REJECTED", reason: "lock_acquire_error", detail: e?.message ?? String(e) };
  }
  if (!lock.ok) return { decision: "REJECTED", reason: lock.reason, owner_pid: lock.owner_pid };

  let priorBytes = null;
  let mintResult;
  try {
    if (fs.existsSync(statePath)) priorBytes = fs.readFileSync(statePath);

    const st = priorBytes ? JSON.parse(priorBytes.toString("utf8")) : null;
    const activeLease = st?.active_lease_id;
    const required = requiredLease ?? leaseId;

    if (st && activeLease && activeLease !== required) {
      mintResult = { decision: "REJECTED", reason: "stale_lease_rejected", active_lease_id: activeLease };
    } else if (!Number.isInteger(fenceEpoch) || fenceEpoch < 1) {
      mintResult = { decision: "REJECTED", reason: "invalid_fence_epoch" };
    } else if (st) {
      const activeEpoch = st.active_fence_epoch;
      if (Number.isInteger(activeEpoch) && fenceEpoch <= activeEpoch) {
        mintResult = { decision: "REJECTED", reason: "already_minted", active_fence_epoch: activeEpoch };
      } else if (leaseId === activeLease) {
        mintResult = { decision: "REJECTED", reason: "mint_requires_new_lease", active_lease_id: activeLease };
      }
    }

    if (!mintResult) {
      const next = {
        wp_id: wpId,
        active_fence_epoch: fenceEpoch,
        active_lease_id: leaseId,
        minted_at: new Date().toISOString(),
        events: [
          ...(st?.events ?? []),
          { at: new Date().toISOString(), event: "mint", fence_epoch: fenceEpoch, lease_id: leaseId },
        ],
      };
      atomicWriteText(statePath, `${JSON.stringify(next, null, 2)}\n`);
      mintResult = { decision: "ACCEPTED", state: next };
    }
  } catch (e) {
    if (priorBytes != null) {
      try {
        atomicWriteText(statePath, priorBytes.toString("utf8"));
      } catch {
        /* best-effort rollback */
      }
    }
    mintResult = { decision: "REJECTED", reason: "mint_failed", detail: e?.message ?? String(e) };
  }

  const releaseResult = releaseCheckpointLock(statePath, { token: lock.token });
  if (!releaseResult.released) {
    return {
      ...mintResult,
      decision: "REJECTED",
      reason: "lock_release_failed",
      prior_reason: mintResult.reason,
      release: releaseResult,
    };
  }
  if (mintResult.decision !== "ACCEPTED") return mintResult;
  return { ...mintResult, lock_released: true };
}