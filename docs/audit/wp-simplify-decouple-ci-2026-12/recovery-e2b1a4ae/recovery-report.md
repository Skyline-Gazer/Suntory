# S154 receipt recovery (read-only)

## Inputs
- inputs_all_match: **true**
- candidate: `e2b1a4ae47684fac51dd3716cba8b425ddfed830` / tree `3ba4681b27ca387902423de7d392a005fca70f3e`

## Original v1 summary (preserved, not modified)
- path: `s154-e2-npm-matrix-20261217/summary.json`
- sha256: `1d31b9700a59149b639f402a6ba87b7359e75cfa6a2ff063e89c5cc42d2022fe`
- all_checks_passed: **false**
- failure: `UNCLASSIFIED_ERROR` — Cannot read properties of undefined (reading 'site')
- cells in summary.json: **0** (empty aggregate: **true**)
- disposition codes: **UNCLASSIFIED_ERROR_READING_SITE, EMPTY_AGGREGATE_CELLS_IN_SUMMARY**

## Recovery verifier (separate)
- v1 four-cell scoped observation: **true** (4/4)
- graph_matches_captured: **false**
  - captured: `a5c0a6c9ea55636f6faddbc4d67edca61d46eb5f3580903f3c328c53a2203a0e`
  - observed: `4c62139d6396637de657e71504051cd2af28f64d71018a6f7369d5f94a40255a`
- verifier codes: **GRAPH_CAPTURE_MISMATCH**

## Aggregate
- overall matrix: **FAIL** (original summary failures and verifier graph mismatch tracked separately)
