# REA-WP-02 Attempt-04 execution plan

1. Byte-copy Attempt-03 handoff artifacts (immutable Attempt-01..03 paths untouched).
2. Apply fixture coverage and evidence `fixture_id` corrections (`scripts/apply_attempt04_corrections.py`).
3. Extend validator + negative controls (`scripts/validate_handoff.py`, `scripts/run_negative_controls.py`).
4. Reuse discovery/runtime substantiation from Attempt-03 (`scripts/discovered_behavior_check.py` re-run for revision lock only).
5. Build manifest and publish commits A (artifacts) and B (`handoff-commit.json`).