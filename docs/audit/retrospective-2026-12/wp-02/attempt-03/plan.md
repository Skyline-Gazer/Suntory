# REA-WP-02 Attempt-03 execution plan

1. Capture Attempt-02 manifest residue; restore worktree to `f91312fbd`.
2. Generate fixtures, observable contracts, deduplicated anchors, evidence, and shards (`scripts/generate_attempt03.py`).
3. Run discovery check with revision lock and domain enumeration (`scripts/discovered_behavior_check.py`).
4. Build manifest and run validator + negative controls.
5. Publish commits A (artifacts) and B (`handoff-commit.json`).