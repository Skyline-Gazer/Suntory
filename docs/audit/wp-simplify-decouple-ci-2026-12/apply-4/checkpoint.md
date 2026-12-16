# Issue 154 · conditional Apply 4 · 2026-12-16

Stage-2 LOCKED. This checkpoint records partial verification, including failures. No activation, removal, candidate authorization, integration, or final verdict. The only acceptance gate remains GATE-SIMPLIFY-DECOUPLE-CI for WP-SIMPLIFY-DECOUPLE-CI. No historical gate is reopened.

## Revision bindings

See approval.md and bindings.txt for pre-edit verification. After local edits all three amendment digests still match. The only change to the six native files is tasks.md marking 1.4 and 5.4, now SHA-256 82149dcc4b3703fc2518d2504c08c03bc211bb24bf84cf06f5a6b6bce8df78c9. Strict OpenSpec validation passed, 10 of 26 complete. Local implementation revisions below are identifiers only. No product branch was pushed.

- f8dd11bee79f8a2a87aec9aca1fedb129d07343e adds reusable calls with pinned target checks. See target-controls.txt and runtime-tests.txt. Local controls alone cannot authenticate hosted runs.
- 2fc90de1306d677a3307196b0bb51a16eed0b462 uses one build instant for fingerprint and production. See fingerprint-cases.txt. No enforcement removed.
- 97991e5a19c598dbcaaf522f3ca8cbb19ea88d4c records 1.4 and 5.4. See rehearsal, handoff, integrated and archive baselines, and packed-review.md. Local operational rehearsal uses fixture identities and simulated timings. Actual candidate and integrated outcomes still required.
- 300b08f147da1848eef3e969a14713360a092f17 closes the numbered-page assertion gap identified in browser/review.md. See browser/pagination.md for targeted padded negative and unchanged positive. The earlier run of 71 unique cases and 83 root assertions binds to the earlier output only. browser/results.json is a projection omitting the canary excerpt. Trace and screenshot sanitation remain unproved.

## Fail-closed findings

- Task 5.3 BLOCKED. See i4/independent-review.md and i4/gate-owner.md. Request the narrow task-only historical reconciliation described by McClintock. It cannot establish literal I4E compliance, change that contract or waive current evidence. If literal compliance is required, recover originals or seek separate disposition. The two redacted-derivative files replace local home paths with [HOME]. Original hashes and local-only source are in i4/i4e-reconcile.md. The originals are not represented as remotely pinned. recovery.txt records the complete local object search.
- i4/follow-up.md resolves the two initial file-level failures in i4/report.md. i4/distinct.md records 16 additional passes and the pnpm configuration probe incident. The shared dependency tree was touched before the tests. The compatibility clone shares inodes, so store-check.txt cannot independently attest pre-probe bytes. Tracked manifests and lockfile matched. Use a fresh isolated frozen installation for candidate qualification.
- compare/ records one consecutive pair. All six XML files matched and mutations failed as intended. The local demo proxy exceeded the 30000 ms ceiling at 43845 ms. Telemetry failed. Strict diagnostics also reported HTML differences and a clock leak. This is neither a hosted result nor a scale-300 measurement. No threshold or debt change.
- docs-fixture.txt proves only a bounded documentation case. rollback/ proves restoration mechanics and refusal of an unbuilt replacement. Complete parity, actual replacement rollback, applicable qualification, hosted checks, evidence integrity and independent authorization remain outstanding. No local fixture substitutes for them.
- dep-compat/first.md describes the original missing graph evidence. A subsequent uncommitted diagnostic harness stopped on six npm graph problems despite a successful strict installation and zero graph exit. Task 5.2 remains open. No classification or exception is assumed. The private raw graph is excluded from this snapshot.
