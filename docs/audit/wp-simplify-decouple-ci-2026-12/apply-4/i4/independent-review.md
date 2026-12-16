# Averroes · independent checkpoint, task 5.3

**Verdict — the reconciliation is materially accurate, but task 5.3 remains blocked.** A1 is reconciled. A2’s remaining `qualifiedId === routeSlug` fixtures are test-only legacy-branch fixtures and were historically adjudicated; they do not contradict production enumeration.

### Hard stops

1. **Missing §1 baseline artifacts.** `docs/wp-l5-i4e-contract.md` §1 binds:
   - `receipts/captures/i4e-baseline-352e4388e.txt` → `23811e478e51380d4721eafb971a710d737b39e224e6271662d93f0a3730dcd7`
   - `scratch/i4e-baseline-probe.mjs` → `46f7f5b1226e5e103d75d1f2e4b53e38df2ad22bc58e59f1bb503e5f67e2c700`

   Both are absent. The round-3 clean RED transcript (`wp-l5-i4e-clean-red-352e4388e.txt`, hash `2f9aef0a...`) supports predicate 10 but does not replace the contract’s specifically bound §1 capture and probe. Under §8, a missing file for a recorded digest fails closed.

2. **Stale contractor receipt digests.** `receipts/wp-l5-i4e-contractor-receipt.json` records:
   - contract `6e349b8a...` versus on-disk `31eb1f28...`
   - RED `a4d0ab00...` versus on-disk `11b3d707...`
   - GREEN `c298dc54...` versus on-disk `3b86e018...`

   This directly triggers §8’s “A recorded digest does not match the file it names” and A3. The correct round-2/round-3 receipts do not remove the stale JSON mismatch.

3. **Scope-allowlist trap for the probe.** §5 permits writes only to the listed paths and excludes `scratch/`. Backfilling `scratch/i4e-baseline-probe.mjs` into the product tree would itself trigger §8’s “A file outside §5 changed.” The probe must be recovered/authenticated outside the product tree, or §1/§5 must be revised with Owner approval.

4. **Historical Gate object is not durable evidence.** The round-2 Gate PASS exists only in unreachable local commit `f083146e...`. A4 says historical PASS verdicts are not inherited, and an unreachable object cannot substitute for current committed evidence.

### Minimum legitimate closure

- **Baseline:** recover the exact original capture and probe bytes matching the contract hashes. Commit the capture under the allowlisted `receipts/captures/` path and authenticate the probe without adding it to an unallowlisted product path. If the originals are unrecoverable, v1.1 cannot be satisfied as written. A new Owner-approved contract revision is required to record the historical absence and adopt committed, allowlisted baseline evidence at `352e4388e` with hashes computed from disk.
- **Stale digests:** commit a corrected or superseding operative receipt under the allowlisted `receipts/wp-l5-i4e-*.json` path with the current on-disk hashes, explicitly marking the stale contractor JSON as superseded/non-operative. If the old bytes must remain and §8 is applied to every retained receipt, an Owner/Gate-approved errata must clarify that §8/A3 govern the operative receipt set.
- **Task 5.3 additional binding:** the only packed-consumer capture names earlier candidate `654ab0e7`, not the later candidate. Task 5.3 closure needs either a packed-consumer capture bound to the final candidate or an explicit committed provenance/equivalence finding.

The assigned worktree is also currently dirty with unrelated dep-compat files, so it cannot serve as a clean I4E candidate for new evidence. Task 5.3 should remain open until the baseline and receipt-digest hard stops are legitimately closed.
