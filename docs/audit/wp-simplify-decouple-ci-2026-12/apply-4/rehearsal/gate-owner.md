# McClintock, independent Gate Owner, GATE-SIMPLIFY-DECOUPLE-CI

## Initial assessment

**Task 1.4 Disposition**
The required task 1.4 operational cases reproduce from the raw fixture objects. The evidence supports the synthetic local rehearsal and the Owner-accepted procedural path. It does not establish platform enforcement or final gate acceptance.

Three evidence gaps remain before treating the bundle as complete proof of the final handoff process:

- The serialization controls have no timestamps, signatures, integrator identity, or explicit destination-wide deferral record.
- Cancellation recovery clears the attempt gate only. The authorization still references cancelled attempt 2, so renewed authorization and clearance for attempt 3 are not demonstrated.
- `baseline-jobs.json` contains Build job metadata only. The reported 41-second Check and 6-second quality measurements cannot be independently recomputed from that file.

**Operational Replay**
I recomputed these from Git objects and control JSON rather than using the reported decisions.

| Case | Recomputed object evidence | Result |
|---|---|---|
| Clean clearance | `B0 a728…`, `H 7a83…`, `M 1810…`, parents `[a728,7a83]`, tree `23d498…`, policy `60d6…`, guard `19c4…`. Attempt `ae0d…` has parent `M`, app `15368`, completed/success. Actual integration equals `M`. | Passed |
| Authorization mismatch | Reviewed `M 9ff3…` has tree `9a4e…`. Supplied authorization names tree `23d498…`. Matching control names the actual tree. | Passed refusal |
| Base advance | Reviewed base `a728…`; live destination is `1549…`, whose parent is `a728…` and tree is `458d…`. Existing green attempt and authorization remain bound to the old tuple. | Passed refusal |
| Green guard deletion | `M b84b…` has the reviewed parents and tree `65ea…`, but the trusted guard blob `19c4…` is absent. Same-app attempt `9c22…` reports success through `15368`. | Passed refusal |
| Cancelled latest attempt | Attempt 1 was green. Attempt 2 `d746…` is latest and cancelled. Attempt 3 `8b00…` is a complete success on the same immutable tuple. | Refusal passed. Recovery proves attempt-gate recovery only. |
| Concurrent qualifying integrations | A and B both begin on `B0 a728…`. Active A blocks B before release. A integrates at `f4ea…` with parents `[B0,H_A]`. B then receives new base `f4ea…`, `M 0e55…`, parents `[f4ea,H_B]`, and successful attempt 2. | Passed logical serialization and reconciliation |
| Post-read drift | Final read matches reviewed `M 95d4…`, tree `6403…`. Intervening push `c472…` changes the base. Actual integration `fb41…` has parents `[c472,H]` and tree `ff16…`. | Passed containment and dependent block |

All control-file SHA-256 values match their recorded bindings. Every attempt commit has the claimed reviewed merge as its parent and embeds matching base, head, merge, tree, app, status, and conclusion metadata. `git fsck --full --strict` exits successfully.

**Retained Evidence Comparison**
- All nine approved archive files verify at `43ff8784`.
- The `3227f759` branch snapshots show both rulesets active with `bypass_actors: []`, the exact branch conditions, `dev` strict false, `main` strict true, and the three required contexts from app `15368`.
- `43ff8784:baseline-jobs.json` contains four successful run-attempt-1 Build jobs with step metadata. Recomputed totals and frozen durations are `1493/1290`, `1439/1253`, `1188/1020`, and `1663/1476` seconds. The two matched design rows reproduce exactly. The #162 and #163 measurements are appropriately distinguished from matched end-to-end samples.
- The fixture is explicitly synthetic. It proves decision logic over local Git objects and control state. It cannot establish GitHub UI timing, API races, real authorization provenance, or platform guarantees.

No edits, remote actions, settings operations, qualification replay, activation, or final gate verdict occurred.

## Supplemental operational evidence

**Task 1.4 follow-up disposition: gaps closed within the approved synthetic/manual-handoff rehearsal scope.**

Verified independently:

- **Timed identity and record integrity:** 11 ledger records have valid canonical record hashes, a continuous previous-hash chain, strictly increasing UTC timestamps, and matching evidence-file digests. Apply-4 copies match the handoff fixture byte for byte.
- **Active tuple and Git objects:** `B0 → B1` is confirmed. Reconciled merge `49e01848…` has ordered parents `[B1, H]`, tree `bd4548fc…`, and the reviewed policy and guard blobs. The latest attempt is attempt 3 (`cae26b2a…`). The destination and integrated A refs point to `49e01848…`; docs and routine integrated refs remain absent; protected `dev` and `main` remain at `B0`.
- **Destination-wide deferral:** The active deferral covered `documentation`, `routine`, `qualifying`, and `release-candidate`. Docs and routine were explicitly deferred, then released without integration.
- **Cancellation recovery and renewal:** Attempt 2 is cancelled. The stale attempt-1 clearance and stale `B0` tuple were refused. Attempt 3 has a fresh distinct reviewer, fresh authorization ID, and an authorization hash bound to the fresh review, all for the reconciled `B1/H/M1/tree` tuple.
- **Integrated baseline timings:** Check job `152370571343` is **41 seconds** and quality job `152370569891` is **6 seconds**. Both report success from app `15368` at the same head `599e1e37…`. Build is independently confirmed at 1,439 seconds.

**Remaining gaps found:** None in this task 1.4 follow-up. `signature: null` is not a gap under the approved manual model.

**Limitations:** This establishes consistency of the local synthetic fixture and supplied job records only. It does not authenticate remote GitHub data, prove real wall-clock timing or platform atomicity, or establish a final gate result.
