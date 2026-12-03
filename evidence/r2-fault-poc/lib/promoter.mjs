// Single Authorized Promoter gate (N7 §6.2 layer 2) and comment fencing (layer 3).
// The gate is pure: it decides, it never pushes. The caller only pushes when
// decision === "PROMOTED".

export function parseTrailers(message) {
  const pick = (name) => {
    const re = new RegExp(`^${name}:\\s*(.+)$`, "m");
    const m = re.exec(message);
    return m ? m[1].trim() : null;
  };
  const epoch = pick("Suntory-Fence-Epoch");
  return {
    wp_id: pick("Suntory-WP-ID"),
    fence_epoch: epoch === null ? null : Number.parseInt(epoch, 10),
    lease_id: pick("Suntory-Lease-ID"),
    run_id: pick("Suntory-Run-ID"),
  };
}

/** Layer 3: returning zombie comments from a superseded epoch are ignored. */
export function fenceComment({ commentEpoch, activeEpoch }) {
  if (!Number.isInteger(commentEpoch)) return { decision: "COMMENT_EPOCH_INVALID" };
  if (commentEpoch < activeEpoch) return { decision: "STALE_COMMENT_FENCED" };
  return { decision: "COMMENT_ACCEPTED" };
}

/**
 * Layer 2: the six mandatory checks from the frozen contract.
 *
 * @param {object} p
 * @param {object} p.commit            {sha, message}
 * @param {object} p.checkpoint        parsed suntory.checkpoint/v2
 * @param {number} p.activeEpoch
 * @param {string} p.activeLease
 * @param {number[]} p.supersededEpochs
 * @param {object} p.hygiene           result of preCommitGate().checkpoint_scan
 * @param {object} p.canonical         {headSha, expectedOldSha|null}
 */
export function promoterGate({
  commit,
  checkpoint,
  activeEpoch,
  activeLease,
  supersededEpochs,
  hygiene,
  canonical,
}) {
  const checks = [];
  const add = (id, pass, code) => checks.push({ id, pass, code: pass ? "OK" : code });

  const trailers = parseTrailers(commit?.message ?? "");

  add(
    "1_trailer_fence_epoch_matches_active",
    trailers.fence_epoch === activeEpoch,
    "STALE_EPOCH_REJECTED",
  );
  add(
    "2_trailer_lease_matches_active",
    trailers.lease_id === activeLease,
    "LEASE_MISMATCH_REJECTED",
  );
  add(
    "3_active_epoch_not_superseded",
    !supersededEpochs.includes(activeEpoch),
    "SUPERSEDED_EPOCH_REJECTED",
  );
  add(
    "4_checkpoint_fence_matches_active",
    checkpoint?.fencing?.fence_epoch === activeEpoch &&
      checkpoint?.fencing?.lease_id === activeLease,
    "CHECKPOINT_FENCE_MISMATCH",
  );
  add(
    "5_canonical_no_conflicting_unreviewed_commits",
    canonical?.expectedOldSha == null || canonical.headSha === canonical.expectedOldSha,
    "CANONICAL_CONFLICT_REJECTED",
  );
  add(
    "6_secret_and_local_path_redaction",
    hygiene?.ok === true,
    "HYGIENE_REJECTED",
  );

  const failed = checks.find((c) => !c.pass);
  return {
    decision: failed ? failed.code : "PROMOTED",
    checks,
    trailers,
    active: { fence_epoch: activeEpoch, lease_id: activeLease, superseded_epochs: supersededEpochs },
  };
}
