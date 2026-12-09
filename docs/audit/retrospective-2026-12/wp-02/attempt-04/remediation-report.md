# REA-WP-02 Attempt-04 remediation report

## Findings addressed

### QA-FIND-A03-FIXTURE-01 (blocking)

- **Change:** Added `FIX-A04-SRC-COMPONENTS`, `FIX-A04-DOC-FIREFLY-PINNED`, evaluable `feature_ids_rule` hooks (`config_rule_ids`, `pages_rule_ids`, `components_rule_ids`), and rebuilt `fixtures/fixture-to-features.tsv` (101 rows, 82 distinct IDs).
- **Check:** `scripts/validate_handoff.py` check `fixture_coverage_82`; artifact `runtime/fixture-coverage-check.json` reports `distinct_covered: 82`, `missing: []`.
- **F-24 / F-73 / F-78:** F-24 via `backgroundWallpaper.ts` register hint in CONFIG rule; F-73 via `FIX-A04-DOC-FIREFLY-PINNED`; F-78 via `FIX-A04-SRC-COMPONENTS`.

### QA-FIND-A03-FIXTURE-02 (process)

- **Change:** Reclassified every evidence row whose `fixture_id` did not match `evidence_path_scope` (including the 13 QA-listed IDs); synced shard evidence rows.
- **Check:** `scripts/validate_handoff.py` checks `evidence_fixture_unknown` and `evidence_fixture_scope`; log `runtime/fixture-reclassification.json` (83 rows: 82 feature rows + meta ID bump).

### Validator coverage (R3)

New mechanical checks and negative controls (each non-zero exit unless noted):

| Check | Negative control case | Command |
| --- | --- | --- |
| `fixture_coverage_82` | `fixture_coverage_gap` | `python3 scripts/run_negative_controls.py` |
| `fixture_rule_resolves_zero` | `fixture_rule_resolves_zero` | same |
| `evidence_fixture_unknown` | `evidence_unknown_fixture` | same |
| `evidence_fixture_scope` | `evidence_fixture_scope` | same |
| `fixture_locator_unresolved` | `fixture_locator_unresolved` | same |
| Untampered tree | `untampered` (exit 0) | same |

## Reuse table

See `runtime/reuse-table.tsv` for per-artifact byte identity against Attempt-03 producer tree (`bb7a22b03` / `b46cb2219`). Matrices, anchors, contracts, shards (except `fixture_id` fields), and runtime reuse registers remain byte-identical unless listed `no` with R1–R3 rationale.

## OD-08 D1 manifest realignment (A2)

- **Defect:** Producer A `manifest.json` digests were computed from working-tree bytes (CRLF on some TSV paths); 17/78 entries disagreed with committed LF blobs at A.
- **Fix:** `scripts/build_manifest.py` requires `--git-commit` and lists or hashes artifacts only via `git ls-tree` / `git show`; `scripts/verify_manifest_blobs.py` records 78/78 match at A2.
- **Why `validate_handoff.py` passed on A:** Default mode hashes the working tree, so manifest and validator agreed while both disagreed with git objects (same Attempt-02 D1 class).