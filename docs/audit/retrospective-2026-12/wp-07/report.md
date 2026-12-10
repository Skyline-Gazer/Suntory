# REA-WP-07 — Audit-06 historical CI/QA evidence forensics

Cutoff: `2026-12-08T14:56:40Z`. Baseline B: `5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd`.

historical_verdict records the workflow/receipt outcome on the tested tree only; present_audit_verdict records this REA-WP-07 disposition; qualification != product PASS.

## Coverage

- Total rows: **1093**
- CONTROL: 3
- JOB: 621
- OWNER_ACCEPT: 109
- QA_RECEIPT: 31
- RERUN: 3
- RUN: 326

## Historical verdict distribution

- HISTORICAL_PASS: 470
- HISTORICAL_PASS_CONTRADICTED: 41
- HISTORICAL_PASS_UNVERIFIED: 582

## Present audit verdict distribution

- REA_VERIFIED_PASS: 3
- UNVERIFIED: 41
- VERIFIED: 3
- VERIFIED_STATIC: 1046

## Evidence type distribution

- ci: 947
- independent_rerun: 3
- owner_acceptance: 109
- reported: 3
- static: 31

## Targeted reruns

Three reruns: wp-01 CI raw digest, gh run count (326), G06 qa-receipt digest at base.

## TDD classification

`NOT_VERIFIED_ORDER` for audit-only generators; §14 historical exception does not extend to REA WP-07.

## Limitations

- Per-job `log_sha256` left `NOT_RETRIEVED` (jobs API only; logs not bulk-downloaded).
- Artifacts not enumerated per run (`NOT_RETRIEVED`).
- Applicability references G06; no requirement-to-assertion re-derivation.
