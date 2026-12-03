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