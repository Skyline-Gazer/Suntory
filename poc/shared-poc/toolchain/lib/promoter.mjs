import { preCommitGate } from "./hygiene.mjs";

export function parseTrailers(message) {
  const pick = (name) => {
    const re = new RegExp(`^${name}:\\s*(.+)$`, "m");
    const m = re.exec(message);
    return m ? m[1].trim() : null;
  };
  const epochRaw = pick("Suntory-Fence-Epoch");
  const epochMatch = epochRaw && /^(\d+)$/.exec(epochRaw);
  return {
    wp_id: pick("Suntory-WP-ID"),
    fence_epoch: epochMatch ? Number.parseInt(epochMatch[1], 10) : null,
    lease_id: pick("Suntory-Lease-ID"),
    run_id: pick("Suntory-Run-ID"),
  };
}

export function promoterGate({
  commit,
  checkpoint,
  activeEpoch,
  activeLease,
  activeWpId,
  activeRunId,
  supersededEpochs,
  hygiene,
  canonical,
  actualAttemptBranch,
  actualCanonicalBranch,
}) {
  const checks = [];
  const add = (id, pass, code) => checks.push({ id, pass, code: pass ? "OK" : code });
  const trailers = parseTrailers(commit?.message ?? "");

  add("1_trailer_fence_epoch_matches_active", trailers.fence_epoch === activeEpoch, "STALE_EPOCH_REJECTED");
  add("2_trailer_lease_matches_active", trailers.lease_id === activeLease, "LEASE_MISMATCH_REJECTED");
  add("3_trailer_wp_id_matches", trailers.wp_id === activeWpId, "WP_ID_MISMATCH");
  add("4_trailer_run_id_matches", trailers.run_id === activeRunId, "RUN_ID_MISMATCH");
  add(
    "5_active_epoch_not_superseded",
    !supersededEpochs.includes(activeEpoch) && !supersededEpochs.includes(trailers.fence_epoch),
    "SUPERSEDED_EPOCH_REJECTED",
  );
  add(
    "6_checkpoint_fence_matches_active",
    checkpoint?.fencing?.fence_epoch === activeEpoch && checkpoint?.fencing?.lease_id === activeLease,
    "CHECKPOINT_FENCE_MISMATCH",
  );
  add(
    "7_canonical_no_conflicting_unreviewed_commits",
    canonical?.expectedOldSha == null || canonical.headSha === canonical.expectedOldSha,
    "CANONICAL_CONFLICT_REJECTED",
  );
  add(
    "8_secret_and_local_path_redaction",
    hygiene?.allowed === true,
    "HYGIENE_REJECTED",
  );
  if (typeof actualAttemptBranch === "string" && actualAttemptBranch.length > 0) {
    add(
      "9_checkpoint_attempt_branch_matches_actual",
      checkpoint?.fencing?.attempt_branch === actualAttemptBranch,
      "ATTEMPT_BRANCH_MISMATCH_REJECTED",
    );
  }
  if (typeof actualCanonicalBranch === "string" && actualCanonicalBranch.length > 0) {
    add(
      "10_checkpoint_canonical_branch_matches_actual",
      checkpoint?.fencing?.canonical_target_branch === actualCanonicalBranch,
      "CANONICAL_BRANCH_MISMATCH_REJECTED",
    );
  }

  const failed = checks.find((c) => !c.pass);
  return { decision: failed ? failed.code : "PROMOTED", checks, trailers };
}

export function verifyN7Promotion({
  checkpointText,
  commitMessage,
  checkpoint,
  activeEpoch,
  activeLease,
  activeWpId,
  activeRunId,
  canonical,
  actualAttemptBranch,
  actualCanonicalBranch,
}) {
  const gate = preCommitGate({ checkpointText, commitMessage });
  const hygiene = { allowed: gate.allowed, checkpoint_scan: gate.checkpoint_scan, commit_message_scan: gate.commit_message_scan };
  return promoterGate({
    commit: { message: commitMessage },
    checkpoint,
    activeEpoch,
    activeLease,
    activeWpId,
    activeRunId,
    supersededEpochs: checkpoint?.fencing?.superseded_epochs ?? [],
    hygiene,
    canonical: canonical ?? { headSha: null, expectedOldSha: null },
    actualAttemptBranch,
    actualCanonicalBranch,
  });
}