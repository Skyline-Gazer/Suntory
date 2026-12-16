# Independent review addendum: R9 receipt hygiene and final resource closeout

Reviewer: Averroes, independent reviewer for `GATE-SIMPLIFY-DECOUPLE-CI`.

Scope: focused, read-only addendum for the two remediable findings in `independent-review.md`. No qualification was rerun, and no product file, contract, protection, GitHub state or original review byte was changed. The existing group/free-deepseek appointment continued without subdelegation.

## Component dispositions

| Area | Verdict |
|---|---|
| R9 private receipt manifest external correction | **PASS** |
| Final resource closeout | **PASS at pre-publication scope** |
| Overall #154 independent disposition | **FAIL CLOSED** |

## 1. R9 private receipt hygiene — PASS

The preserved original, corrected manifest and correction report are:

- `review/r9-private-receipt-manifest/SHA256SUMS.original` — SHA-256 `c4121017fb529a07a43d75dfa1926226d07b44f7da1cd7937098639eff836860`
- `review/r9-private-receipt-manifest/SHA256SUMS.corrected` — SHA-256 `20be66e97ee3d1b61e38a2f77aae5190f3e4eb5edd20be2ffb7dcaa6f18d1b5f`
- `review/r9-private-receipt-manifest/correction.json` — SHA-256 `fc5fd481e21407804cdf1fc01932c7b853038242a326de801a978327b0541be4`

The original bytes remain unchanged and match the retained private `r9-successor/SHA256SUMS`. The invalid self-entry
`e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  ./SHA256SUMS`
is preserved rather than erased. The externally retained corrected manifest removes only that self-entry.

Independent recomputation against the retained private R9 receipt files verified all 73 corrected-manifest entries: 73 present, zero digest mismatches, zero missing paths, zero duplicates, and no path escape. `correction.json` accurately records the 74-line original, the 73-line corrected manifest, the removed self-entry, and the successful 73-entry verification. This resolves the earlier receipt-manifest gap without replacing the historical receipt bytes or rerunning qualification. The original invalid bytes remain explicitly identified as historical evidence rather than a valid self-checking manifest.

## 2. Final resource closeout — PASS at pre-publication scope

The final report and independent verification identities were independently recomputed:

- `resource-closeout/resource-closeout.json` — SHA-256 `dbd4bf8273d90d51c1517ae975f29b985924a6d4e9f59483ef04d0f4c081689c`
- `resource-closeout/resource-closeout.md` — SHA-256 `9c45c8c83d9bd7d4137daa90558fb21f482b79aa6e2b165c68bb11b45db8342d`
- `resource-closeout/independent-verification.json` — SHA-256 `ba0f3a7f01e9f5a898452a4cec1a1df721fd2a571a220b3e8c17008414cce130`

The final Gibbs verification binds those exact report digests, records `verdict: PASS`, `core_cleanup_invariants_verdict: PASS`, `report_integrity_verdict: PASS`, and no open discrepancies. Independent reading and live-state checks confirm:

- JSON and Markdown contain the same 113 unique retained entries with field parity and the same total, `3,220,672` KiB.
- Every one of the 113 retained paths currently exists and independently measures exactly the reported `du -sk` size.
- The root snapshot arithmetic is exact: `76738875392 - 80590716928 = -3851841536` bytes.
- The recorded removal set contains 92 distinct targets: 21 + 25 Phase 1, 43 Phase 2, and 3 Phase 3. All 92 are currently absent, with no duplicate paths across the phase inventories.
- The accounting separates `26,559,700` KiB nominal reclaim from `7,449,178,112` bytes directly measured reclaim. Unmeasured Phase 1 and Phase 3 deletions are not substituted into the measured total.
- All four protected dirty-file SHA-256 values still match. The five recorded worktrees retain the stated HEADs, and the shared caches and unrelated retained paths remain present.
- Phase evidence sidecars and the round-1, round-2 and round-3 Gibbs verifications remain preserved with their recorded digests:
  - round 1 `dfe7898955286e81d1eaee8a62b0dbbbea8c868bafdddc0efd08f3ef797199ce`
  - round 2 `23f7d438eba3c8eb3695d6b5eafeab84ebb04a6d4a98195e680c203d83eebc5b`
  - round 3 `c1bb79d610352ba2f5b4a52a2ee2e9235203b6b84586bac8e34a7fdfccf09209`

The final pair corrects the earlier incomplete retained array and closes the three discrepancies preserved in the earlier verification rounds. Its removal scope remains bounded to verified duplicates and three post-publication obsolete roots; retained qualification evidence and broad end-of-program cleanup remain deferred. This is a resource-cleanup PASS, not final resource destruction or task acceptance for #154.

## 3. Overall #154 disposition — FAIL CLOSED

Neither remedy changes the substantive Gate blockers recorded in the original independent review.

- Active DEP-COMPAT v3 predicate **P-15 remains FAIL**. Control commit `cd24a205e3698abe8eec7b687e09e95b41cfa5d2` removes the DEP-COMPAT invocation, but control CI run `49823275333` still completed successfully. Active v3 §5.3 and §9 require removal to fail CI.
- Positive exact-candidate DEP-COMPAT *execution* remains **UNVERIFIED**. Exact-candidate CI run `49823116393` completed successfully, but its retained positive log only echoes the workflow source and does not demonstrate execution of the DEP-COMPAT test command or test result.

Accordingly, the overall independent disposition remains **#154 FAIL CLOSED**. Task 5.2 remains open. No overall Gate PASS, activation, cutover, merge or authority beyond evidence review is supported. This addendum is an independent reviewer finding and does not issue the Gate Owner verdict.

## 4. Pre-publication and reachability boundary

At this review point the audit worktree is at commit `2b70e6857fc6104e26741abd51e6609e576fb99c`. The corrected R9 manifest package, final resource-closeout directory, final Gibbs verification and this addendum are local, pre-publication bytes and are not yet part of that commit's checked-in `successor-03ed/SHA256SUMS`. The original review remains unchanged at SHA-256 `51c21906cd5b752fad172541faae08da08659fc81fc4cab313e1920d5f80a36d`.

Publication and manifest binding must occur after this addendum. Those later bytes must be committed and bound without altering the reviewed evidence bytes. Remote branch reachability is not verified or claimed by this local review, and the PASS findings above apply only at this pre-publication local-state boundary.
