# REA-WP-06 — Audit-05 test contracts and gate integrity

## Coverage

Total rows: 1214

| Family | Denominator |
| --- | ---: |
| ARTIFACT | 14 |
| TEST_CASE | 88 |
| CI_STEP | 4 |
| GATE_SCRIPT | 4 |
| MERGE_TREE | 57 |
| REQ_ASSERTION | 1044 |
| CONTROL | 3 |

## Method

Frozen denominators from product commit inventory (WP-01 product set), CI workflows at **B**, and G02/G03/G04 requirement registers (read-only).

## Limitations

- Assertion mapping for G03/G04 planning rows uses explicit N/A_BY_DESIGN for non-product gates; remaining gaps recorded as ASSERTION_GAP.
- Historical CI success is HISTORICAL_PASS only (OD-07).
- Independent QA owns gate verdict.

TDD classification is derived in validation/controls-results.json.
