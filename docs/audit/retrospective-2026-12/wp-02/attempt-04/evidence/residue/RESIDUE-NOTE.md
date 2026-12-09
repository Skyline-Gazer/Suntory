# Attempt-02 manifest.json reproducibility residue

At WP-02 Attempt-03 contractor intake (2026-12-09), the audit worktree was detached at `65c7cdbf` with an uncommitted modification to `docs/audit/retrospective-2026-12/wp-02/attempt-02/manifest.json` caused by regenerated matrix digests in the working tree without a matching commit.

Files preserved here before `git restore`:

- `manifest-json.diff` — working tree vs index for attempt-02 manifest
- `manifest-json-committed.json` — blob at HEAD (`65c7cdbf`)
- `manifest-json-working-copy.json` — modified working copy if present

Finding: Attempt-02 handoff manifest digests are not reproducible from a clean checkout without re-running `build_manifest.py`; treat as evidence-integrity/process finding, not a product defect.