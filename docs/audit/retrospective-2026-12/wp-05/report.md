# REA-WP-05 — Audit-04 implementation and cumulative diff mapping

## Scope

REA-G05 / Issue #115 Revision 4 Audit-04: exhaustive disposition of product implementation changes from pinned origin (`9df2a1a2`) through frozen baseline **B** (`5e14fcfa`, cutoff `2026-12-08T14:56:40Z`). Audit-process outcomes only; no product acceptance verdict.

## Method

1. Verified upstream G01–G04 producer digests and ancestry at base `08b55414c`.
2. Froze denominators from WP-01 canonical inventories (`shard-plan.json` before execution).
3. Six disjoint shards (three commit bands, two path bands, meta bundle) with deterministic `run_shard.py`.
4. Merged with `merge_shards.py`; mechanical validation and controls under `scripts/`.

## Coverage (frozen denominators)

| Family | Denominator |
| --- | ---: |
| COMMIT | 3309 |
| PATH | 9318 |
| R2_WP_IMPL | 36 |
| L5_WP_IMPL | 13 |
| MERGE_PARENT_DIFF | 301 |
| PRODUCT_PATH | 199 |
| RENAMED | 310 |
| REVERTED | 3 |
| UNMERGED_CANDIDATE | 24 |
| CUMULATIVE_EFFECT | 261 |
| **Total matrix rows** | **13774** |

Product diff command: `git diff --name-status 9df2a1a2 5e14fcfa` (199 path lines).

## Upstream preservation

- **G03:** 93 VERIFIED / 210 UNVERIFIED / 0 CONTRADICTED — not reclassified; research UNVERIFIED rows remain evidence limitations.
- **G04:** 658 VERIFIED / 1 UNVERIFIED (`CROSS:G03-210-UNVERIFIED-PRESERVED`) — preserved read-only.
- **G01/G02/G04** receipt limitations retained as accepted inputs.

## Gap classes

Findings with non-empty `gap_class` include `CHANGE_WITHOUT_AUTHORITY`, `AUTHORITY_WITHOUT_CHANGE`, `CUMULATIVE_CONFLICT`, and `UNMERGED_CANDIDATE_IN_HISTORY` (see `registers/findings-register.jsonl`). Each row retains `evidence_id` and forward/backward mapping fields.

## Remediation round 1 (G05 rejection)

- Fixed `authority_maps.py` to parse `authority=` labels with balanced parentheses (454 rows: `authority_wp` corrected, 0 verdict/disposition changes).
- Ported WP-04 §14 capture/matcher fixed-point; closed validator fail-open paths; regenerated `validation.json` and `validation/controls-results.json` at producer commit.

## Limitations

- Authority for pre-Suntory orphan lineage and unattributed direct commits is classified via inventory heuristics; runtime equivalence is out of scope (G02/G08/G09).
- Post-cutoff merges #112/#113 are inventoried as UNMERGED relative to baseline B, not grafted onto product history at cutoff.
- Independent QA owns `qa-receipt.json` and gate verdict.