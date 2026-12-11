# WP-R03 QA readiness (GATE-R03 independent review)

## Frozen candidate (verify before review)

| Field | Value |
| --- | --- |
| Branch | `audit-and-analysis` |
| Delta tip commit | *(set by external receipt after push — do not require in-repo self-SHA)* |
| Register JSONL | `docs/analysis/r03-findings-disposition-register.jsonl` |

Confirm remote tip:

```sh
git ls-remote origin refs/heads/audit-and-analysis
git show "$(git ls-remote origin refs/heads/audit-and-analysis | awk '{print $1}')":docs/analysis/r03-findings-disposition-register.jsonl | sha256sum
```

Prior register artifact (historical, pre-Delta mapping): commit `38d49832625cbbd1b7446eecaaa3217743d7a3c3`, JSONL sha256 `174741cf67c79c2332722692dc5b0e6574feafb74f2d447ab31f242e281021c2`.

## Inputs (frozen REA)

- REA archive @ `94cd3b0ceb59607e4787eecb5d749e527c482999`
- Findings index: `git show 94cd3b0ce:docs/audit/retrospective-2026-12/consolidated/findings-index.tsv`
- Contractor register: `docs/analysis/r03-findings-disposition-register.jsonl` @ delta tip
- Delta reconciliation: `docs/reports/r03-delta-delivery-reconciliation.md`
- Mapping verify: `docs/reports/r03-register-mapping-verify.json`

## Reproduce coverage counts

```sh
bash docs/reports/r03-coverage-verify.sh
python3 docs/reports/r03-evidence-ref-verify.py --fail-on-unresolved
```

## Checks

1. Every `finding_key` from the index appears exactly once in the JSONL.
2. Spot-read `r03-current-validity-analysis.md` and `r03-delta-delivery-reconciliation.md` for Owner-aligned Stage-2 state.
3. Confirm Roadmap **PROPOSAL** section does not treat merged L5 WPs as unstarted work.
4. `docs/reports/r03-negative-controls.json`: NC-01/02 FAIL on bad predicate inputs; NC-03..06 each **FAIL** on bad fixtures and **PASS** on `delivered_artifact`.
5. `acceptance_gate_ref` present on all 626 L5 fold rows per `r03-register-mapping-verify.json`.