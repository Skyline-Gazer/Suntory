# WP #154 task 1.4 supplemental handoff rehearsal

- Fixture: `s154-handoff` (isolated copy). All commits, refs, attempts, reviews, authorizations, clearances, and deferrals are synthetic. No real approval, real signature, platform lock, product change, GitHub write, or historical replay is represented.
- Named synthetic integrator: `synthetic-integrator-154`. Independent reviewers: `synthetic-reviewer-154a` and `synthetic-reviewer-154b`. Synthetic Owner: `synthetic-owner-154` (no signature).
- Runtime: Node `v24.22.3`, Git `git version 2.53.0`. Actual UTC timestamps: `2026-12-16T01:50:05.897Z` through `2026-12-16T01:50:07.103Z`.
- Machine-readable receipts: `receipts.json`. Hash-chained serialized record: `control/serialization/ledger.json`. Final disposition: `control/serialization/final-disposition.json`.

## Baseline and fixture-local refs

- Stable baselines: `B0` `a728dab9ae22df16b57f9483e7f77ffd35f5bb78` and `B1` `154966c79b464cb86656b20cb1f8104af8105830`. Trusted policy blob `60d6a32787bdb8e3776a3a1d6738086c6ef4edf8`, guard blob `19c4720840da1936059e5251d683a73ca2623554`, app `15368`, contexts `quality`, `Astro Check for Node.js 24`, `Astro Build for Node.js 24`.
- The copied protected heads `refs/heads/dev` and `refs/heads/main` remain at `B0`. The rehearsal uses fixture-local `refs/rehearsal/handoff/dev-tip` as the live destination ref; no protected branch was changed.
- Candidate heads: A (qualifying) `feed8bdfbfc1944e0debd0888d3c2462fccf2a18`; docs `96c32f70cfd6e9e03fe0851bccb42eefe38395a5`; routine `a5c69b861d4c822c14e32b3f2c63285b57ba5d01`; uncertain `0716544eb5703dc98edeadc0c0c835cce29db6c5`.

## Operated controls

| Seq | Actual UTC timestamp | Operation | Decision | Record hash (prefix) |
| ---: | --- | --- | --- | --- |
| 1 | `2026-12-16T01:50:05.897Z` | `initialize_handoff_fixture` | `BASELINE_INITIALIZED` | `519a1fabba5ad0c3` |
| 2 | `2026-12-16T01:50:06.267Z` | `independent_refusal_uncertain_evidence` | `REFUSE_UNCERTAIN_EVIDENCE` | `e54c4ac9b723a53d` |
| 3 | `2026-12-16T01:50:06.341Z` | `open_serialized_window_and_destination_deferral` | `SERIALIZED_WINDOW_OPEN_DESTINATION_WIDE_DEFERRAL_ACTIVE` | `5be3a243b987e79e` |
| 4 | `2026-12-16T01:50:06.449Z` | `defer_docs_request` | `DEFERRED_DESTINATION_WIDE` | `70227332c6ff83d6` |
| 5 | `2026-12-16T01:50:06.525Z` | `defer_routine_request` | `DEFERRED_DESTINATION_WIDE` | `1b2287c10b0babce` |
| 6 | `2026-12-16T01:50:06.614Z` | `refuse_stale_clearance_after_cancelled_attempt_2` | `REFUSE_STALE_CLEARANCE_CANCELLED_ATTEMPT_2` | `22e6c4749a5151a0` |
| 7 | `2026-12-16T01:50:06.681Z` | `intervening_base_advance_and_stale_tuple_refusal` | `REFUSE_BASE_ADVANCED_STALE_TUPLE` | `d1dbe2f8f2d71022` |
| 8 | `2026-12-16T01:50:06.747Z` | `reconcile_changed_base_and_attempt_3_reauthorization` | `CLEARANCE_GRANTED_AFTER_RECONCILIATION_AND_CHANGED_BASE` | `34fc3be0e558d554` |
| 9 | `2026-12-16T01:50:06.890Z` | `serialized_local_ref_integration` | `SERIALIZED_LOCAL_REF_INTEGRATION_VERIFIED` | `2e3bca600cc22a3f` |
| 10 | `2026-12-16T01:50:07.044Z` | `verify_integration_and_release_destination_deferral` | `INTEGRATION_VERIFIED_AND_DEFERRAL_RELEASED` | `7de06ca24f72c72c` |
| 11 | `2026-12-16T01:50:07.103Z` | `record_final_disposition` | `SYNTHETIC_HANDOFF_COMPLETE_INTEGRATION_VERIFIED_DEFERRAL_RELEASED` | `429be9075f51415f` |

## Key outcomes

- **Uncertain evidence refused independently.** `synthetic-reviewer-154a` refused the uncertain PR because the latest attempt status was `unknown` and review closure was missing, even though a synthetic green claim was present. Clearance was withheld (`REFUSE_UNCERTAIN_EVIDENCE`).
- **Destination-wide deferral included docs and routine.** The active window deferred all classes `documentation`, `routine`, `qualifying`, and `release-candidate`. Both the docs request (head `96c32f70cfd6e9e03fe0851bccb42eefe38395a5`, reviewed merge `f5dcd24b889db30a6fd10616d6b44587d15cf283`) and routine request (head `a5c69b861d4c822c14e32b3f2c63285b57ba5d01`, reviewed merge `a7913906dc9a0027a2d77664803a4392461cc692`) were explicitly deferred and remained unintegrated.
- **Cancelled attempt 2 invalidated prior clearance.** Attempt 2 (`b07e58e219068e79504640de8428c6ec9dc32fe2`) was cancelled, so the attempt-1 clearance was refused with `REFUSE_STALE_CLEARANCE_CANCELLED_ATTEMPT_2`; the prior green attempt was not credited.
- **Changed base required reconciliation.** The fixture-local destination ref advanced from `B0` to `B1` (`154966c79b464cb86656b20cb1f8104af8105830`). A stale CAS update using expected old `B0` failed and the ref remained `B1`; the stale tuple was refused with `REFUSE_BASE_ADVANCED_STALE_TUPLE`.
- **Attempt 3 had fresh distinct review and synthetic Owner authorization.** Reconciled merge `M_A1` `49e01848b3c7c5ce2cbf2e6c1af11650bb9f891a` has ordered parents `[B1, feed8bdfbfc1944e0debd0888d3c2462fccf2a18]` and tree `bd4548fce4ad72ecf32435af9d4c06123a936ba1`. Attempt 3 `cae26b2a0c4290c423cae9763cdb645027bc2ecb` completed successfully. Fresh review `review-A-attempt-3` was closed by `synthetic-reviewer-154b` (distinct from `synthetic-reviewer-154a`), and fresh authorization `auth-A-attempt-3` was recorded by `synthetic-owner-154` with `signature: null`.
- **Actual local ref check and integration.** Immediately before integration, the live destination ref, head, reviewed merge, ordered parents, tree, policy/guard blobs, latest attempt 3, review closure, and authorization were re-read. CAS `git update-ref refs/rehearsal/handoff/dev-tip 49e01848b3c7c5ce2cbf2e6c1af11650bb9f891a 154966c79b464cb86656b20cb1f8104af8105830` succeeded; `refs/rehearsal/handoff/integrated/A` also points to `49e01848b3c7c5ce2cbf2e6c1af11650bb9f891a`. Protected heads remain `B0` and docs/routine remain unintegrated.
- **Deferral released after reconciliation and changed-base reauthorization.** The destination-wide deferral was released with `DEFERRAL_RELEASED_AFTER_RECONCILIATION_AND_CHANGED_BASE_REAUTHORIZATION`. Docs and routine are released from the deferral but were not integrated.

## Record chain and validation

- `control/serialization/ledger.json` (SHA-256 `fde00171fbc99e7a6277ed049ff87966ba67a2833622814be9136d5b28769e68`) contains 11 timestamped records. Each record hash is `sha256(canonical_json_without_record_hash)` and chains to `previous_record_hash`; the head record hash is `429be9075f51415fd966daa6db3bec81921b755910f5be84ef51f212f85e6633`.
- `receipts.json` (SHA-256 `bdb10b227bdbb32dc20d90ea846781bf8faffad2c2e10afdc1b1dd55cd6fa99a`) records all timestamps, record hashes, control-file digests, and scenario outcomes.
- Verification: ledger hash chain valid; timestamps strictly increasing UTC; all control records synthetic; all JSON parses; `git fsck --full --unreachable` passed with no unreachable objects; copied working tree clean; source fixture digests unchanged; no private absolute paths in evidence.

## Limits

- This is a local synthetic fixture and human handoff rehearsal only. It is not a platform lock, real Owner approval, real signature, real CI run, or product integration.
- Local Git ref compare-and-swap checks demonstrate fixture behavior only. They cannot prove GitHub Free atomicity, same-app substitution resistance, or freshness against real concurrent writers.
- No protected branch, workflow, contract, product file, or existing source fixture was modified.
