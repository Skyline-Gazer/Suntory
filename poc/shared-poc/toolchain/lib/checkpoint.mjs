import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { scanText } from "./hygiene.mjs";
import { flockUnlockExclusive, tryFlockExclusive } from "./posix-flock.mjs";
import { parseStrictPositiveInt } from "./strict-int.mjs";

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
/** @deprecated grace-based unlink no longer used for lock correctness (flock holds during init). */
export const CHECKPOINT_LOCK_INIT_GRACE_MS = 750;
const heldLocks = new Map();
const LOCK_FILE_MODE = 0o600;
const STATE_FILE_MODE = 0o600;

const lockTestHooks = {
  renameFail: false,
  afterFlockAcquired: null,
  releaseMetadataFail: false,
  parentFsyncFail: false,
};

/** @internal selftest fault injection only */
export function setCheckpointLockTestHooks(hooks = {}) {
  if (hooks.renameFail !== undefined) lockTestHooks.renameFail = Boolean(hooks.renameFail);
  if (hooks.afterFlockAcquired !== undefined) lockTestHooks.afterFlockAcquired = hooks.afterFlockAcquired;
  if (hooks.releaseMetadataFail !== undefined) lockTestHooks.releaseMetadataFail = Boolean(hooks.releaseMetadataFail);
  if (hooks.parentFsyncFail !== undefined) lockTestHooks.parentFsyncFail = Boolean(hooks.parentFsyncFail);
}

/** @internal */
export function resetCheckpointLockTestHooks() {
  lockTestHooks.renameFail = false;
  lockTestHooks.afterFlockAcquired = null;
  lockTestHooks.releaseMetadataFail = false;
  lockTestHooks.parentFsyncFail = false;
}

/** Reject symlink lock/state aliases within the supported path boundary. */
export function assertCheckpointRealPaths(statePath) {
  const lockFile = checkpointLockPath(statePath);
  for (const p of [statePath, lockFile]) {
    try {
      const st = fs.lstatSync(p);
      if (st.isSymbolicLink()) {
        return { ok: false, reason: "symlink_path_rejected", path: p };
      }
    } catch (e) {
      if (e?.code !== "ENOENT") {
        return { ok: false, reason: "path_lstat_error", detail: e?.message ?? String(e) };
      }
    }
  }
  return { ok: true };
}

function fsyncFileBestEffort(filePath) {
  if (typeof fs.fsyncSync !== "function") return;
  const fd = fs.openSync(filePath, "r");
  try {
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
}

function fsyncParentDirBestEffort(filePath) {
  if (typeof fs.fsyncSync !== "function") return;
  const dir = path.dirname(filePath);
  const fd = fs.openSync(dir, "r");
  try {
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
}

/** PID alive probe (MC-07): signal 0; EPERM is fail-closed alive — same family as bounded-server semantics. */
export function isPidAlive(pid) {
  if (!Number.isSafeInteger(pid) || pid <= 0) return false;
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

function writeLockRecord(fd, lockFile, token) {
  const self = process.pid;
  const payload = JSON.stringify({
    schema: LOCK_SCHEMA,
    pid: self,
    token,
    acquired_at: new Date().toISOString(),
  });
  fs.ftruncateSync(fd, 0);
  fs.writeSync(fd, payload);
  if (typeof fs.fsyncSync === "function") fs.fsyncSync(fd);
  const verify = readLockRecord(lockFile);
  if (verify.kind !== "ok" || verify.pid !== self || verify.token !== token) {
    return false;
  }
  return true;
}


/**
 * Acquire `${statePath}.lock` (O_CREAT|O_RDWR + flock LOCK_EX|LOCK_NB + token record).
 * One hold per process per state path; kernel releases flock on process death.
 * @returns {{ ok: true, lockFile: string, token: string } | { ok: false, reason: string, owner_pid?: number }}
 */
export function acquireCheckpointLock(statePath, { maxAttempts = 24, retryDelayMs = 25 } = {}) {
  if (heldLocks.has(statePath)) {
    return { ok: false, reason: "lock_already_held_in_process" };
  }
  const pathOk = assertCheckpointRealPaths(statePath);
  if (!pathOk.ok) return { ok: false, reason: pathOk.reason, detail: pathOk.path ?? pathOk.detail };
  const lockFile = checkpointLockPath(statePath);
  const token = crypto.randomUUID();

  // Kernel flock is the sole authority: the persisted record is diagnostic only, never
  // gatekeeping (a stale or PID-reused record must not block an actually unlocked inode).
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    let fd;
    try {
      fd = fs.openSync(lockFile, "a+", LOCK_FILE_MODE);
      try {
        fs.fchmodSync(fd, LOCK_FILE_MODE);
      } catch {
        /* best-effort tight mode */
      }
    } catch (e) {
      return { ok: false, reason: "lock_acquire_error", detail: e?.message ?? String(e) };
    }

    try {
      const fl = tryFlockExclusive(fd);
      if (!fl.ok) {
        fs.closeSync(fd);
        if (!fl.wouldBlock) {
          return { ok: false, reason: "lock_acquire_error", errno: fl.errno };
        }
        if (attempt + 1 < maxAttempts) busyWait(retryDelayMs);
        continue;
      }

      if (typeof lockTestHooks.afterFlockAcquired === "function") {
        lockTestHooks.afterFlockAcquired();
      }

      if (!writeLockRecord(fd, lockFile, token)) {
        flockUnlockExclusive(fd);
        fs.closeSync(fd);
        if (attempt + 1 < maxAttempts) busyWait(retryDelayMs);
        continue;
      }

      heldLocks.set(statePath, { token, lockFile, fd, statePath });
      return { ok: true, lockFile, token };
    } catch (e) {
      try {
        flockUnlockExclusive(fd);
      } catch {
        /* */
      }
      try {
        fs.closeSync(fd);
      } catch {
        /* */
      }
      throw e;
    }
  }
  return { ok: false, reason: "lock_contended" };
}

/**
 * Release only when this acquisition token still owns the lock file. The lock path is
 * persistent: owner metadata is cleared while the flock is still held, then the flock is
 * dropped — the file is never unlinked, so one path always maps to one inode.
 */
function finalizeLockRelease(held) {
  let unlockError = null;
  const unlock = flockUnlockExclusive(held.fd);
  if (!unlock.ok) {
    unlockError = Object.assign(new Error(`flock_unlock_failed errno=${unlock.errno}`), { errno: unlock.errno });
  }
  try {
    fs.closeSync(held.fd);
  } catch (e) {
    if (!unlockError) unlockError = e;
  }
  heldLocks.delete(held.statePath);
  if (unlockError) {
    return {
      released: false,
      reason: "release_failed",
      detail: unlockError?.message ?? String(unlockError),
      errno: unlockError?.errno,
    };
  }
  return { released: true };
}

export function releaseCheckpointLock(statePath, { token } = {}) {
  const held = heldLocks.get(statePath);
  if (!held) return { released: false, reason: "no_lock_held_in_process" };
  if (typeof token !== "string" || !token) {
    return { released: false, reason: "missing_release_token" };
  }
  if (held.token !== token) {
    return { released: false, reason: "not_lock_owner" };
  }
  const lockFile = held.lockFile;
  if (held.fd == null) {
    heldLocks.delete(statePath);
    return { released: false, reason: "no_lock_held_in_process" };
  }
  const cur = readLockRecord(lockFile);
  if (cur.kind !== "ok" || cur.token !== held.token || cur.pid !== process.pid) {
    const fin = finalizeLockRelease({ ...held, statePath });
    return {
      ...fin,
      released: false,
      reason: "not_lock_owner",
      owner_pid: cur.kind === "ok" ? cur.pid : null,
    };
  }

  let metadataError = null;
  try {
    if (lockTestHooks.releaseMetadataFail) {
      const err = new Error("enospc_injected");
      err.code = "ENOSPC";
      throw err;
    }
    fs.ftruncateSync(held.fd, 0);
    fs.writeSync(
      held.fd,
      JSON.stringify({ schema: LOCK_SCHEMA, released: true, released_at: new Date().toISOString() }),
    );
    if (typeof fs.fsyncSync === "function") fs.fsyncSync(held.fd);
  } catch (e) {
    metadataError = e;
  }

  const fin = finalizeLockRelease({ ...held, statePath });
  if (!fin.released) return { ...fin, owner_pid: cur.pid };
  if (metadataError) {
    return {
      released: true,
      metadata_cleared: false,
      metadata_error: metadataError?.code ?? "metadata_write_failed",
      detail: metadataError?.message ?? String(metadataError),
    };
  }
  return { released: true, metadata_cleared: true };
}

/**
 * Atomic text commit: restrictive mode on temp, fsync temp, rename (last visible change), fsync parent.
 * @returns {{ committed: true, durability: "synced" | "unknown", durability_error?: string }}
 */
export function atomicWriteText(file, data) {
  const pathOk = assertCheckpointRealPaths(file);
  if (!pathOk.ok) {
    const err = new Error(pathOk.reason);
    err.code = pathOk.reason;
    throw err;
  }
  const tmp = `${file}.tmp.${process.pid}.${crypto.randomBytes(8).toString("hex")}`;
  // Always restrictive owner-only on commit (legacy 0444/0440 must not survive replacement).
  const targetMode = STATE_FILE_MODE;
  let committed = false;
  try {
    fs.writeFileSync(tmp, data, { flag: "wx", mode: targetMode });
    fs.chmodSync(tmp, targetMode);
    fsyncFileBestEffort(tmp);
    if (lockTestHooks.renameFail) throw new Error("rename_injected");
    fs.renameSync(tmp, file);
    committed = true;
    if (lockTestHooks.parentFsyncFail) {
      return { committed: true, durability: "unknown", durability_error: "parent_fsync_injected" };
    }
    try {
      fsyncParentDirBestEffort(file);
      return { committed: true, durability: "synced" };
    } catch (e) {
      return { committed: true, durability: "unknown", durability_error: e?.message ?? String(e) };
    }
  } catch (e) {
    if (!committed) {
      try {
        fs.unlinkSync(tmp);
      } catch {
        /* */
      }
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
  const pathOk = assertCheckpointRealPaths(statePath);
  if (!pathOk.ok) {
    return { decision: "REJECTED", reason: pathOk.reason, detail: pathOk.path ?? pathOk.detail };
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
    const epochIn = parseStrictPositiveInt(fenceEpoch);
    const activeEpochStored = st ? parseStrictPositiveInt(st.active_fence_epoch) : null;

    if (st && (!activeLease || typeof activeLease !== "string" || !activeLease.trim())) {
      mintResult = { decision: "REJECTED", reason: "missing_active_lease" };
    } else if (st && activeLease && activeLease !== required) {
      mintResult = { decision: "REJECTED", reason: "stale_lease_rejected", active_lease_id: activeLease };
    } else if (epochIn == null) {
      mintResult = { decision: "REJECTED", reason: "invalid_fence_epoch" };
    } else if (st && activeEpochStored == null) {
      mintResult = { decision: "REJECTED", reason: "invalid_stored_fence_epoch" };
    } else if (st) {
      if (epochIn <= activeEpochStored) {
        mintResult = { decision: "REJECTED", reason: "already_minted", active_fence_epoch: activeEpochStored };
      } else if (leaseId === activeLease) {
        mintResult = { decision: "REJECTED", reason: "mint_requires_new_lease", active_lease_id: activeLease };
      }
    }

    if (!mintResult) {
      const next = {
        wp_id: wpId,
        active_fence_epoch: epochIn,
        active_lease_id: leaseId,
        minted_at: new Date().toISOString(),
        events: [
          ...(st?.events ?? []),
          { at: new Date().toISOString(), event: "mint", fence_epoch: epochIn, lease_id: leaseId },
        ],
      };
      const writeOutcome = atomicWriteText(statePath, `${JSON.stringify(next, null, 2)}\n`);
      mintResult = { decision: "ACCEPTED", state: next, write: writeOutcome };
    }
  } catch (e) {
    if (priorBytes != null && !fs.existsSync(statePath)) {
      try {
        atomicWriteText(statePath, priorBytes.toString("utf8"));
      } catch {
        /* best-effort rollback only when commit did not land */
      }
    } else if (priorBytes != null) {
      const cur = fs.readFileSync(statePath);
      if (!cur.equals(priorBytes)) {
        mintResult = {
          decision: "ACCEPTED",
          reason: "committed_despite_error",
          detail: e?.message ?? String(e),
          write: { committed: true, durability: "unknown" },
        };
      }
    }
    if (!mintResult) {
      mintResult = { decision: "REJECTED", reason: "mint_failed", detail: e?.message ?? String(e) };
    }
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
  return {
    ...mintResult,
    lock_released: true,
    release: releaseResult,
  };
}