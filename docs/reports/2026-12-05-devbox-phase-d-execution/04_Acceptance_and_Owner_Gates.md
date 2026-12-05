# Acceptance and Owner gates
All evidence tied to immutable source/artifact/manifest, timestamps, commands, exit codes, redacted output, measured resource usage and status. Record skips, missing proof, actual failure rather than converting to pass. Independent reviewer reads exact frozen inputs, verifies isolated tests and negative controls; zero additional paid inference, no unavailable mechanism assumed. Deterministic self-check alone = REVIEW_PENDING. Maximum two same-root-cause corrective rounds then escalate, no repeated phase.

| Gate | Required result |
|---|---|
| D0 | baseline evidence and shared capacity ledger, independent A/B safe release decision |
| A1 | high-yield provenance/retention/actual writers/UID and Git proof; unresolved protected |
| A2 | frozen batch manifest SHA and conservative expected quota relief, approved-scope archive/restore rehearsal, exact future executor qualification or blocker |
| A3 | independent reviewer verdict, exact Owner decision packet; actual deletion still LOCKED |
| B1 | proven budget, verified real self-host control plane, isolated identity, zero paid calls/egress |
| B2 | real dispatch/concurrency, actual writes, exhaustion, retention and staging rollback; missing mandatory proof => NOT_VERIFIED |
| B3 | exact production delta/drain/canary/rollback plan, not deployed |
| D-Final | immutable report links, separate statuses, actual recovery and production state honestly recorded |

Report directory on separate review branch: 00_Summary.md; 01_D0_Baseline_and_Resource_Ledger.md; 02_A1_High_Value_Provenance.md; 03_A2_Batch_Manifest_Index.md; 04_A2_Archive_Restore_and_Executor.md; 05_A3_Recovery_Review_and_Owner_Packet.md; 06_B1_Staging_Provisioning.md; 07_B2_Runtime_E2E_and_Faults.md; 08_B3_Production_Routing_Proposal.md; 09_Independent_Review.md; 10_Final_Combine.md; plus redacted evidence/fixture manifest. Publish private raw hashes, not raw secrets/identifying paths. Read back exact branch, HEAD, report bytes and hash comparison; preserve original Phase D evidence.

Per-track verdicts:
- A: RECOVERY_BATCH_REVIEW_READY (at least one candidate with independently reviewed manifest, safe restoration proof, future executor and writer exclusion plan; no actual deletion), RECOVERY_REVIEW_PENDING, RECOVERY_NO_ELIGIBLE_BATCH, RECOVERY_BLOCKED. Record aggregate gross, conservative net expected, actual reclaimed and post-quota (normally no attributable recovery in this authorized scope).
- B: STAGING_ROUTING_QUALIFICATION_PASS (all mandatory E2E gates and independent review), STAGING_REVIEW_PENDING, STAGING_ROUTING_NOT_VERIFIED, STAGING_BLOCKED, STAGING_FAIL. Production ROUTING_LOCKED in every case.
- Terminal DEVBOX_PHASE_D_EXECUTION_REVIEW_READY only when A has at least one independently qualified batch for Owner review and B fully passes; otherwise DEVBOX_PHASE_D_EXECUTION_PARTIAL_REVIEW_READY with useful results, or DEVBOX_PHASE_D_EXECUTION_BLOCKED if neither can safely proceed. None means incident resolved.

## Remaining separate Owner decisions (not requested again until evidence ready)
A: exact individual manifest SHA, archive/restore destination, retained evidence policy, approved executor SHA, explicit quiescence window and destructive action. Must recheck drift and writer exclusion when actually executing. B: after full staging PASS and independent review, exact daemon-specific launcher/roots and reserve, scoped drain/restart window, canary and rollback. Do not combine authorizations or auto-release. Reviewer unavailable -> explicitly pending, no extra paid workaround. Later incident closure only after actual quota recovery (planning target >=4 GiB, verify representative workload) and actual production routing canary proving sustained headroom; no production authorization today.
