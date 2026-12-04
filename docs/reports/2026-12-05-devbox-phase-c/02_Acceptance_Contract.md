# Phase C — acceptance and evidence
Every gate requires measured evidence, not a verbal PASS. Record command, UTC timestamp, exit, redacted stdout/stderr, environment/fixture identity, source and artifact SHA, expected vs actual. Preserve raw sensitive evidence locally. No fabricated measurements; missing = NOT_VERIFIED.

| Gate | Minimum acceptance | Negative control |
|---|---|---|
| C0 | frozen SHA and manifest, deployment allowlist, verified backup/restore, ext4 isolation, baseline production identity | mismatch/drift blocks writes |
| C1 | quota UNKNOWN distinct from 0%, actual errno vs thresholds, JSON/plain exit match, no overlapping timer, actual alert/recovery evidence | unsupported quota, EDQUOT, log failure, disabled channel |
| C2 | explicit entrypoint only, actual toolchain readback, local fixture install, matching lock identity, concurrent + deadlock regression | /tmp, --reinstall, destructive branch, wrong backend/version, hidden fallback |
| C3 | deployed direct Python CLI and wrapper enforce non-destructive command policy; actual filesystem/metadata sentinels unchanged | forged plan, real apply/finalize/tmp-clean/prune, archive, auto-delete, env/config bypass |
| Review | separate reviewer, exact combined SHA, Phase B 33-test suite and new targeted tests with skips accounted for, dependency and rollback audit | reject mismatched SHA, P0/P1, unapproved side effects |
| C4 | serialized receipt, old/new hashes/modes, actual invocation and timer/readback, production daemon unchanged by dispatch | rollback rehearsal; baseline drift blocks; failure rolls back |
| C5 | isolated profile/control plane, real writes on intended filesystem, zero paid usage, no production change | mock only != runtime PASS; missing real write => NOT_VERIFIED |
| C6 | LOCKED | no hook, GC change or automatic cleanup |
| C7 | redacted immutable reports, explicit per-component verdicts and residual risks | no aggregate PASS masking PARTIAL or NOT_VERIFIED |

Required report pack under separate review branch: 00_Phase_C_Summary.md; 01_C0_Authority_Baseline.md; 02_C1_Disk_Check.md; 03_C2_Install.md; 04_C3_Clean.md; 05_Independent_Review.md; 06_C4_Deployment_Receipts.md; 07_C5_Staging.md; 08_C7_Final_Readback_and_TODO.md; release source manifest and redacted test evidence. Each component receipt: artifact/source SHA, installed path (redacted), previous hash, new hash, backup/rollback reference, verification command/results, state, limitations.

Terminal states:
- DEVBOX_PHASE_C_REVIEW_READY: all currently authorized component deployment gates passed; C5 may separately be PASS or NOT_VERIFIED, C6 LOCKED. Does not imply Owner final acceptance or production Multica release.
- DEVBOX_PHASE_C_PARTIAL_REVIEW_READY: at least one component not deployed/rolled back/blocked; enumerate exact states and evidence, do not re-open passing components automatically.
- DEVBOX_PHASE_C_BLOCKED: no safe deployment or authority/baseline/review failure; report root cause or ROOT_CAUSE_UNDETERMINED and precise next action.
- For each C1–C3: DEPLOYED_VERIFIED / DEPLOYMENT_BLOCKED / ROLLED_BACK / NOT_EXECUTED. C5: PASS / NOT_VERIFIED / FAIL; distinguish per-path status. C6: DEFERRED_LOCKED.
