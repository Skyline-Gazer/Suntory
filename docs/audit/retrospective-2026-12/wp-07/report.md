# REA-WP-07 — Audit-06 historical CI/QA evidence forensics (G07-r2)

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
- HISTORICAL_PASS: 80
- HISTORICAL_PASS_UNVERIFIED: 1048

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

## Tree matches criterion (RUN+JOB)

- False: 40
- NOT_APPLICABLE: 827
- True: 80

## Delivery chain incident (G6 / Attempt-03)

Attempt-02 moved `audit/rea-2026-12` from `54ddebb7` to `13da6f78` with `git push --force-with-lease`.
The superseded tip remains on `archive/rea-wp07-r0` and in the object store.
GitHub ruleset `29173983` did not cover this ref at push time; it does before Attempt-03.
This handoff fast-forwards from `13da6f7873248c037ed8303202727a06d43a36b5` only.

## Manifest generators (P0 freeze)

`scripts/` are frozen in the P0 commit before producer output; the manifest artifact digests match the tip.

## Reproduction (no `WP07_*` env)

Run at the delivered tip; `HEAD` is the handoff commit `Z`.

```sh
git checkout "$(git rev-parse HEAD)"
python3 docs/audit/retrospective-2026-12/wp-07/scripts/freeze_denominators.py
for s in E1 E2 E3 E4; do python3 docs/audit/retrospective-2026-12/wp-07/scripts/run_shard.py $s; done
python3 docs/audit/retrospective-2026-12/wp-07/scripts/merge_shards.py
python3 docs/audit/retrospective-2026-12/wp-07/scripts/run_controls.py "$(git rev-parse HEAD)"
python3 docs/audit/retrospective-2026-12/wp-07/scripts/validate_handoff.py --root docs/audit/retrospective-2026-12/wp-07 --git-commit "$(git rev-parse HEAD)" --json-out docs/audit/retrospective-2026-12/wp-07/validation.json --require-handoff
git status --porcelain  # must be empty
```

## TDD classification

`NOT_VERIFIED_ORDER` for audit-only generators; §14 historical exception does not extend to REA WP-07.
