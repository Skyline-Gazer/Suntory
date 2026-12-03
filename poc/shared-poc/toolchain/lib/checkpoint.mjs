export const CHECKPOINT_SCHEMA = "suntory.checkpoint/v2";

export function makeCheckpointValidator({ wpId, attemptBranchRe }) {
  const EXECUTION_DISPOSITIONS = [
    "PENDING", "RUNNING", "TERMINAL_COMPLETE", "TERMINAL_FAIL", "TERMINAL_BLOCKED",
    "TERMINAL_INCOMPLETE", "TERMINAL_CANCELLED", "NOT_RUN_CONDITIONAL",
  ];
  const EVIDENCE_ACCEPTANCE = ["NOT_SUBMITTED", "UNDER_REVIEW", "ACCEPTED", "REJECTED", "UNAVAILABLE"];
  const PRODUCT_GATE_VERDICTS = ["PENDING", "PASS", "FAIL", "NOT_VERIFIED", "NOT_APPLICABLE"];
  const RECOVERY_STATES = ["NONE", "CHECKPOINTED", "RECOVERING", "EXHAUSTED"];
  const NOT_RUN_REASON_CODES = [
    "UPSTREAM_E060_GATE_NOT_PASS", "CANDIDATE_DIGEST_UNCHANGED_FROM_POC7",
    "OWNER_DECISION_NOT_TRIGGERED", "CONDITION_FALSE", "SCOPE_CANCELLED",
  ];

  return function validateCheckpoint(cp, expected = {}) {
    const errors = [];
    const req = (cond, msg) => { if (!cond) errors.push(msg); };
    if (!cp || typeof cp !== "object" || Array.isArray(cp)) {
      return { ok: false, errors: ["CHECKPOINT_NOT_AN_OBJECT"] };
    }
    req(cp.schema_version === CHECKPOINT_SCHEMA, "SCHEMA_VERSION_MISMATCH");
    req(cp.wp_id === (expected.wpId ?? wpId), "WP_ID_MISMATCH");
    req(typeof cp.baseline_sha === "string" && /^[0-9a-f]{40}$/.test(cp.baseline_sha), "BAD_BASELINE_SHA");

    const f = cp.fencing;
    if (!f || typeof f !== "object") errors.push("MISSING_FENCING");
    else {
      req(Number.isInteger(f.fence_epoch) && f.fence_epoch >= 1, "BAD_FENCE_EPOCH");
      req(typeof f.lease_id === "string" && f.lease_id.length > 0, "MISSING_LEASE_ID");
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
      if (d.execution_disposition === "NOT_RUN_CONDITIONAL") {
        req(NOT_RUN_REASON_CODES.includes(d.not_run_reason_code), "MISSING_NOT_RUN_REASON_CODE");
      }
    }

    req(cp.runtime_hygiene?.secret_redaction_verified === true, "SECRET_REDACTION_NOT_VERIFIED");
    req(cp.runtime_hygiene?.contains_local_absolute_paths === false, "CONTAINS_LOCAL_ABSOLUTE_PATHS");
    return { ok: errors.length === 0, errors };
  };
}

export const validateToolchainCheckpoint = makeCheckpointValidator({
  wpId: "B2-W0-TOOLCHAIN",
  attemptBranchRe: /^attempt\/b2-w0-toolchain\/e(\d+)-[a-z0-9]+$/,
});