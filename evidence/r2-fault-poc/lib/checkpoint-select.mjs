// Strict active-epoch checkpoint selector for the live-handoff collector.
//
// Fail-closed policy (Path A F1): a checkpoint is accepted only when it fully
// validates against suntory.checkpoint/v2 for the expected epoch. A checkpoint
// whose fencing identity happens to look right but whose structure is
// incomplete (for example MISSING_NEXT_SAFE_ACTION) MUST be rejected; the
// collector must never downgrade that to a "conformance finding" and continue.

import { parseCheckpoint, validateCheckpoint } from "./checkpoint.mjs";

/**
 * @param {object} p
 * @param {string} p.text            raw checkpoint JSON
 * @param {number} p.activeEpoch     expected fence epoch
 * @param {string} [p.activeLease]   expected lease id, when known
 * @returns {{accepted:boolean, reason:string, checkpoint:object|null, validation:object|null}}
 */
export function selectCheckpoint({ text, activeEpoch, activeLease }) {
  const parsed = parseCheckpoint(text);
  if (!parsed.ok) {
    return { accepted: false, reason: parsed.error, checkpoint: null, validation: null };
  }
  const expected = { epoch: activeEpoch };
  if (activeLease) expected.leaseId = activeLease;
  const validation = validateCheckpoint(parsed.value, expected);
  if (!validation.ok) {
    return {
      accepted: false,
      reason: `CHECKPOINT_V2_NONCONFORMANT:${validation.errors.join(",")}`,
      checkpoint: parsed.value,
      validation,
    };
  }
  return {
    accepted: true,
    reason: "CONFORMANT_ACTIVE_EPOCH_CHECKPOINT",
    checkpoint: parsed.value,
    validation,
  };
}
