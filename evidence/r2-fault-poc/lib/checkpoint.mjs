// Validator for the controlling suntory.checkpoint/v2 contract.
// Cross-field invariants mirror the frozen governance contract:
//   docs/analysis/2026-12-02-round2-neon-planning-closeout/05-governance-and-recovery-contracts.md
// Any violation fails closed.

export const CHECKPOINT_SCHEMA = "suntory.checkpoint/v2";
export const WP_ID = "B2-W0-FAULT-POC";
export const ATTEMPT_BRANCH_RE = /^attempt\/b2-w0-fault-poc\/e(\d+)-[a-z0-9]+$/;

export const EXECUTION_DISPOSITIONS = [
  "PENDING",
  "RUNNING",
  "TERMINAL_COMPLETE",
  "TERMINAL_FAIL",
  "TERMINAL_BLOCKED",
  "TERMINAL_INCOMPLETE",
  "TERMINAL_CANCELLED",
  "NOT_RUN_CONDITIONAL",
];
export const TERMINAL_DISPOSITIONS = EXECUTION_DISPOSITIONS.slice(2);
export const EVIDENCE_ACCEPTANCE = [
  "NOT_SUBMITTED",
  "UNDER_REVIEW",
  "ACCEPTED",
  "REJECTED",
  "UNAVAILABLE",
];
export const PRODUCT_GATE_VERDICTS = ["PENDING", "PASS", "FAIL", "NOT_VERIFIED", "NOT_APPLICABLE"];
export const RECOVERY_STATES = ["NONE", "CHECKPOINTED", "RECOVERING", "EXHAUSTED"];
export const NOT_RUN_REASON_CODES = [
  "UPSTREAM_E060_GATE_NOT_PASS",
  "CANDIDATE_DIGEST_UNCHANGED_FROM_POC7",
  "OWNER_DECISION_NOT_TRIGGERED",
  "CONDITION_FALSE",
  "SCOPE_CANCELLED",
];

function isInt(v) {
  return Number.isInteger(v);
}

export function parseCheckpoint(text) {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch (e) {
    return { ok: false, error: `INVALID_JSON: ${e.message}` };
  }
}

/**
 * Validate a parsed checkpoint. `expected` optionally pins epoch/lease/wp.
 * Returns {ok, errors: string[]}.
 */
export function validateCheckpoint(cp, expected = {}) {
  const errors = [];
  const req = (cond, msg) => {
    if (!cond) errors.push(msg);
  };

  if (!cp || typeof cp !== "object" || Array.isArray(cp)) {
    return { ok: false, errors: ["CHECKPOINT_NOT_AN_OBJECT"] };
  }

  req(cp.schema_version === CHECKPOINT_SCHEMA, "SCHEMA_VERSION_MISMATCH");
  req(typeof cp.task_id === "string" && cp.task_id.length > 0, "MISSING_TASK_ID");
  req(cp.wp_id === (expected.wpId ?? WP_ID), "WP_ID_MISMATCH");
  req(typeof cp.baseline_sha === "string" && /^[0-9a-f]{40}$/.test(cp.baseline_sha), "BAD_BASELINE_SHA");

  const f = cp.fencing;
  if (!f || typeof f !== "object") {
    errors.push("MISSING_FENCING");
  } else {
    req(isInt(f.fence_epoch) && f.fence_epoch >= 1, "BAD_FENCE_EPOCH");
    req(typeof f.lease_id === "string" && f.lease_id.length > 0, "MISSING_LEASE_ID");
    req(typeof f.owner_run_id === "string" && f.owner_run_id.length > 0, "MISSING_OWNER_RUN_ID");
    req(typeof f.canonical_target_branch === "string" && f.canonical_target_branch.length > 0, "MISSING_CANONICAL_TARGET");
    req(Array.isArray(f.superseded_epochs), "SUPERSEDED_EPOCHS_NOT_ARRAY");
    req(isInt(f.recovery_attempt_count) && f.recovery_attempt_count >= 0, "BAD_RECOVERY_ATTEMPT_COUNT");
    req(isInt(f.max_recovery_attempts) && f.max_recovery_attempts >= 0, "BAD_MAX_RECOVERY_ATTEMPTS");

    const m = typeof f.attempt_branch === "string" ? ATTEMPT_BRANCH_RE.exec(f.attempt_branch) : null;
    req(Boolean(m), "BAD_ATTEMPT_BRANCH_PATTERN");
    if (m && isInt(f.fence_epoch)) {
      req(Number(m[1]) === f.fence_epoch, "ATTEMPT_BRANCH_EPOCH_MISMATCH");
    }

    if (isInt(f.fence_epoch) && Array.isArray(f.superseded_epochs)) {
      const want = Array.from({ length: Math.max(0, f.fence_epoch - 1) }, (_, i) => i + 1);
      req(
        JSON.stringify(f.superseded_epochs) === JSON.stringify(want),
        "SUPERSEDED_EPOCHS_NOT_MONOTONIC_CONTIGUOUS",
      );
    }
    if (isInt(f.recovery_attempt_count) && isInt(f.max_recovery_attempts)) {
      req(f.recovery_attempt_count <= f.max_recovery_attempts, "RECOVERY_ATTEMPTS_EXCEED_MAX");
    }
    if (expected.epoch !== undefined) req(f.fence_epoch === expected.epoch, "EXPECTED_EPOCH_MISMATCH");
    if (expected.leaseId !== undefined) req(f.lease_id === expected.leaseId, "EXPECTED_LEASE_MISMATCH");
  }

  const d = cp.disposition;
  if (!d || typeof d !== "object") {
    errors.push("MISSING_DISPOSITION");
  } else {
    req(EXECUTION_DISPOSITIONS.includes(d.execution_disposition), "BAD_EXECUTION_DISPOSITION");
    req(EVIDENCE_ACCEPTANCE.includes(d.evidence_acceptance), "BAD_EVIDENCE_ACCEPTANCE");
    req(PRODUCT_GATE_VERDICTS.includes(d.product_gate_verdict), "BAD_PRODUCT_GATE_VERDICT");
    req(RECOVERY_STATES.includes(d.recovery_state), "BAD_RECOVERY_STATE");

    if (d.execution_disposition === "NOT_RUN_CONDITIONAL") {
      req(NOT_RUN_REASON_CODES.includes(d.not_run_reason_code), "MISSING_NOT_RUN_REASON_CODE");
    }
    // NO_PASS_WITHOUT_ACCEPTED_EVIDENCE
    if (d.product_gate_verdict === "PASS") {
      req(d.execution_disposition === "TERMINAL_COMPLETE", "PASS_WITHOUT_TERMINAL_COMPLETE");
      req(d.evidence_acceptance === "ACCEPTED", "PASS_WITHOUT_ACCEPTED_EVIDENCE");
    }
    // Bounded exhaustion invariant
    if (d.recovery_state === "EXHAUSTED") {
      req(d.execution_disposition === "TERMINAL_BLOCKED", "EXHAUSTED_WITHOUT_TERMINAL_BLOCKED");
      req(d.product_gate_verdict === "NOT_VERIFIED", "EXHAUSTED_WITHOUT_NOT_VERIFIED");
    }
  }

  const lv = cp.last_verified_checkpoint;
  if (!lv || typeof lv !== "object") {
    errors.push("MISSING_LAST_VERIFIED_CHECKPOINT");
  } else {
    req(typeof lv.stage === "string" && lv.stage.length > 0, "MISSING_CHECKPOINT_STAGE");
    req(typeof lv.commit_sha === "string", "MISSING_CHECKPOINT_COMMIT_SHA");
    req(lv.pushed_to_origin === true, "CHECKPOINT_NOT_PUSHED");
    req(lv.commit_trailers_verified === true, "CHECKPOINT_TRAILERS_NOT_VERIFIED");
  }

  req(cp.runtime_hygiene && cp.runtime_hygiene.secret_redaction_verified === true, "SECRET_REDACTION_NOT_VERIFIED");
  req(
    cp.runtime_hygiene && cp.runtime_hygiene.contains_local_absolute_paths === false,
    "CONTAINS_LOCAL_ABSOLUTE_PATHS",
  );
  req(typeof cp.exact_next_safe_action === "string" && cp.exact_next_safe_action.length > 0, "MISSING_NEXT_SAFE_ACTION");

  return { ok: errors.length === 0, errors };
}
