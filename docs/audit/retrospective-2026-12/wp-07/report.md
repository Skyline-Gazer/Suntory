# REA-WP-07 — Audit-06 historical CI/QA evidence forensics (G07-r1)

Cutoff: `2026-12-08T14:56:40Z`. Baseline B: `5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd`.

historical_verdict records the workflow/receipt outcome on the tested tree only; present_audit_verdict records this REA-WP-07 disposition; qualification != product PASS.

## Coverage

- Total rows: **1182**
- CONTROL: 5
- JOB: 621
- OWNER_COMMENT: 208
- PRODUCER_OUTPUT: 9
- QA_RECEIPT: 10
- RUN: 326
- STATIC_VERIFY: 3

## Historical verdict distribution

- HISTORICAL_FAIL: 41
- HISTORICAL_NOT_RUN: 13
- HISTORICAL_PASS: 833
- HISTORICAL_PASS_UNVERIFIED: 295

## Present audit verdict distribution

- UNVERIFIED: 54
- VERIFIED: 5
- VERIFIED_STATIC: 1123

## Evidence type distribution

- ci: 947
- control: 5
- owner_acceptance: 208
- static: 22

## Static verification (not reruns)

Three static checks: wp-01 CI raw digest, gh run count (326), G06 qa-receipt digest at G07 base.

## Log retrieval status

- runs_http_200: 325
- runs_other: 1

## Reproduction (no `WP07_*` env)

```sh
git checkout <Z>
python3 docs/audit/retrospective-2026-12/wp-07/scripts/freeze_denominators.py
for s in E1 E2 E3 E4; do python3 docs/audit/retrospective-2026-12/wp-07/scripts/run_shard.py $s; done
python3 docs/audit/retrospective-2026-12/wp-07/scripts/merge_shards.py
git status --porcelain  # must be empty
```

## TDD classification

`NOT_VERIFIED_ORDER` for audit-only generators; §14 historical exception does not extend to REA WP-07.
