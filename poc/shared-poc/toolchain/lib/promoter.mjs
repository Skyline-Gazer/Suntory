import { preCommitGate } from "./hygiene.mjs";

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

  add("1_trailer_fence_epoch_matches_active", trailers.fence_epoch === activeEpoch, "STALE_EPOCH_REJECTED");
  add("2_trailer_lease_matches_active", trailers.lease_id === activeLease, "LEASE_MISMATCH_REJECTED");
  add("3_active_epoch_not_superseded", !supersededEpochs.includes(activeEpoch), "SUPERSEDED_EPOCH_REJECTED");
  add(
    "4_checkpoint_fence_matches_active",
    checkpoint?.fencing?.fence_epoch === activeEpoch && checkpoint?.fencing?.lease_id === activeLease,
    "CHECKPOINT_FENCE_MISMATCH",
  );
  add(
    "5_canonical_no_conflicting_unreviewed_commits",
    canonical?.expectedOldSha == null || canonical.headSha === canonical.expectedOldSha,
    "CANONICAL_CONFLICT_REJECTED",
  );
  add("6_secret_and_local_path_redaction", hygiene?.ok === true, "HYGIENE_REJECTED");

  const failed = checks.find((c) => !c.pass);
  return { decision: failed ? failed.code : "PROMOTED", checks, trailers };
}

export function verifyN7Promotion({ checkpointText, commitMessage, checkpoint, activeEpoch, activeLease }) {
  const hygiene = preCommitGate({ checkpointText, commitMessage }).checkpoint_scan;
  return promoterGate({
    commit: { message: commitMessage },
    checkpoint,
    activeEpoch,
    activeLease,
    supersededEpochs: checkpoint?.fencing?.superseded_epochs ?? [],
    hygiene,
    canonical: { headSha: null, expectedOldSha: null },
  });
}