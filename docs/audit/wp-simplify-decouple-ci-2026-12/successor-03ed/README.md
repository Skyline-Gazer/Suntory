# #154 successor candidate 03ed and fail-closed closeout

WP-SIMPLIFY-DECOUPLE-CI / GATE-SIMPLIFY-DECOUPLE-CI. Stage-2 remains LOCKED. No activation, integration, CI cutover, release or deployment is authorized by this evidence.

## Candidate

The isolated successor is commit `03ed25f0d1d728abcc95a7a42796adc02ae2e185`, tree `087a2934fe93a4096ab7f9150ea2c03626386520`, with parent `a8bbb30e3f58a4df48a367c47e36264880d94108`. Its complete source diff changes only `R9_LOCK_SHA256` in `scripts/lib/consumer-contract.mjs`.

The new pin is `2378a83d26d8245a167d0c1f8dc4c2ba72ab2e926d7b2fd68c40474a36d25176`. It was independently recomputed from the current approved lock artifact. The historical pin `764a5a8f871c58a66078cdc87b004b4edb5980f9f52cf46cd0f2138161e24617` remains unchanged. The original dirty experimental worktree and all four protected dirty files remain unchanged at their recorded hashes.

The candidate is remotely retrievable at `refs/heads/ci/simplify-decouple-ci-r9-candidate-03ed` and appears in draft PR #166. It has not been merged.

## R9 qualification

The focused R9 suite ran 27 tests with 27 passes and no failures, cancellation or skips. It covered npm and pnpm upgrade and rollback, distinct same-version artifacts, installed identity and integrity fallback, user-tree preservation, package inventory and diagnostics, and OG PNG assertions. An independent negative control supplied an all-zero expected packing-lock digest and confirmed rejection of the incorrect digest.

The exact candidate packed-consumer matrix passed 8 of 8 cells and 105 of 105 checks. The cells cover npm and pnpm, `/` and `/blog/`, and `en` and `zh-cn`. The canonical clean-install tarball has SHA-256 `c5f5402e8d8173e8a6e604083a717a8fbd3efb58763c85e4afa2db08939736b7`, and the integration bundle has SHA-256 `c219983f2f0b8c4a1ae4b572577e7e76893c67a762684362b2192769fdf02410`.

A dependency-symlink contamination in one exploratory manual pack was detected and excluded from candidate identity. The focused local receipt is retained with that limitation explicitly recorded. Exact-source clean builds and candidate CI independently reproduce the canonical artifact.

The compact extract under `matrix/` preserves the exact-candidate run, verification, command ledger, selected candidate and cell evidence, manager summaries, consumer lockfiles, an original-to-published digest map and the unchanged canonical tarball. Text files replace private temporary and worktree roots with stable placeholders.

## DEP-COMPAT disposition

P-06 passes under active v3 section 2.3. The six npm root `extraneous` records are theme-triggered optional-bundling hoisting residue, not peer incompatibilities. They remain recorded, preserved and classified. They are not mislabelled as non-theme diagnostics and are not waived.

P-08 passes because there are zero unrelated non-theme dependency diagnostics while all six theme-attributable non-peer records remain visible in the classification table.

P-07 passes under active v3 sections 2.4 and 9 for the observed peer declaration and resolved versions. Both pinned package managers accept `tailwindcss@4.3.5` through their native peer semantics. Strict `node-semver` cannot parse the literal upstream `insiders` alternative, which is recorded as an analyzer limitation. The raw declaration is preserved and no diagnostic is suppressed. The separate runtime environment capture is identified as a runtime-derived capture rather than a direct install-subprocess snapshot.

P-15 fails under active v3 sections 5.3 and 9. An exact control commit removed only the `WP-L5-DEP-COMPAT` invocation from the existing workflow. CI still completed successfully. Because removal did not fail CI, the mandatory predicate is unmet and the Gate verdict must remain fail closed.

## Dependency drift

The candidate source dependency inputs are unchanged from `a8bbb30e3f58a4df48a367c47e36264880d94108`. A fresh npm resolution changed only Vite-nested patch dependencies. `rolldown` moved from `1.5.0` to `1.5.1`, `@oxc-project/types` moved from `0.162.0` to `0.163.0`, and sixteen `@rolldown/binding-*` packages moved from `1.5.0` to `1.5.1`. Vite remained `8.4.4`.

Previous candidate evidence is not transferred to the changed npm graph. The exact-candidate matrix is bound to the final candidate commit, tree, archive, lockfile and resolved graph. A later fresh npm install can resolve a different nested graph and would require new exact-input qualification. No dependency pin or resolver override was added.

## Resource closeout

The bounded `GATE-RESOURCE-CLOSEOUT` is independently verified **PASS** at the current cleanup checkpoint. The earlier phases document 26,559,700 KiB nominal reclaim across 92 removed targets. Directly measured before/after reclaim is 7,449,178,112 bytes: phase 2 contributed 4,110,548,992 bytes on tmpfs plus 84,807,680 bytes on ext4, and the captured phase 3 ext4 deletion contributed 3,253,821,440 bytes. Phase 1 and two phase 3 deletions without `df` snapshots are excluded from the measured total rather than reported as measured capacity.

The final report preserves the exact phase evidence, independent verifier rounds and GC verdict under `resource-closeout/`. It records every 113 in-scope retained top-level #154 environment or scratch entry with a reason, totaling 3,220,672 KiB. Those entries, shared dependency caches and active worktrees remain intentionally; broad final cleanup is deferred until #154 closeout. The report also records that `/tmp` is tmpfs and the qualification runner did not fail closed on the required ext4 placement. The prevention plan requires filesystem-placement enforcement, lifecycle-bound temporary-directory cleanup, isolated per-run dependency trees, immutable disk-backed dependency cache reuse and one verified pnpm tool copy without a new orchestration framework.

## Independent review and Gate boundary

The incumbent accountable Gate Owner remains `McClintock` for the sole acceptance gate `GATE-SIMPLIFY-DECOUPLE-CI`; Averroes remains the independent reviewer. The existing gate identities and jurisdictions are preserved. The independent review and addendum are recorded in `review/independent-review.md` and `review/independent-review-addendum.md`. The correction preserving the original private R9 receipt manifest while removing its invalid self-entry is bound under `review/r9-private-receipt-manifest/`.

The final accountable Gate Owner assessment in `review/gate-owner.md` is **FAIL CLOSED**. Candidate identity, R9 v1.2, P-06, P-07, P-08, the exact-candidate matrix and dependency-drift reconciliation pass within their recorded limits. Positive DEP-COMPAT execution in the retained candidate CI log is **UNVERIFIED**. Active DEP-COMPAT v3 P-15 **FAILS** because the exact removal control kept CI green. Task 5.2 remains open, and no OpenSpec task is advanced by this package.

The minimum next step is an Owner decision on either a narrow prospective P-15 contract amendment with bounded implementation in existing CI, or a deliberate revision of active P-15 semantics. Neither route is implemented here.
