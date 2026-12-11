# WP-R03 QA readiness (GATE-R03 independent review)

## Frozen candidate (verify before review)

| Field | Value |
| --- | --- |
| Branch | `audit-and-analysis` |
| Commit | `38d49832625cbbd1b7446eecaaa3217743d7a3c3` |
| Tree | `272e9d630ffe054f7765dd79159f1eadb2ec0868` |
| Register JSONL sha256 | `174741cf67c79c2332722692dc5b0e6574feafb74f2d447ab31f242e281021c2` |

Confirm remote: `git ls-remote origin refs/heads/audit-and-analysis` matches the commit above.

## Inputs (frozen REA)

- REA archive @ `94cd3b0ceb59607e4787eecb5d749e527c482999`
- Findings index: `git show 94cd3b0ce:docs/audit/retrospective-2026-12/consolidated/findings-index.tsv`
- Contractor register: `docs/analysis/r03-findings-disposition-register.jsonl` @ candidate commit

## Reproduce coverage counts

```sh
bash docs/reports/r03-coverage-verify.sh
```

## Checks

1. Every `finding_key` from the index appears exactly once in the JSONL.
2. Spot-read `r03-current-validity-analysis.md` for dev-tree and receipt-backed validity labels.
3. Confirm Roadmap **PROPOSAL** section in `docs/ROADMAP.md` does not delete commitments.
4. `docs/reports/r03-negative-controls.json`: NC-01/02 FAIL on bad predicate inputs; NC-03..06 each **FAIL** on
   bad fixtures and **PASS** on `delivered_artifact` (see `bad_fixture_output` vs `delivered_output`).