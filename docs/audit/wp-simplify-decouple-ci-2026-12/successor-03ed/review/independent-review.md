# Independent review of successor 03ed and resource closeout

Reviewer: Averroes, independent reviewer for `GATE-SIMPLIFY-DECOUPLE-CI`.

Scope: read-only review of the `successor-03ed` evidence at commit `2b70e6857fc6104e26741abd51e6609e576fb99c`, together with the corrected resource-closeout pair identified below. No qualification replay, builds, product edits, activation, GitHub-state changes, cutover or final Gate verdict were performed. The existing group/free-deepseek appointment continued without subdelegation or routing failure.

Overall disposition: **FAIL CLOSED** because active DEP-COMPAT v3 predicate P-15 is not met. No overall #154 PASS is supportable. Component findings are recorded separately below.

## Reviewed identities

- Candidate commit `03ed25f0d1d728abcc95a7a42796adc02ae2e185`
- Candidate tree `087a2934fe93a4096ab7f9150ea2c03626386520`
- Parent `a8bbb30e3f58a4df48a367c47e36264880d94108`
- Corrected resource-closeout JSON SHA-256 `d94e7191f0383ab32ccc15a2ca0616d4ca1a9a01b8dda3506049c0d2f55bb743`
- Corrected resource-closeout Markdown SHA-256 `82e9c4e72f6d5820b9cf84d9e495c862c48f54fefa23f60b86e02256eac2e977`
- Preserved round-1 Gibbs verification SHA-256 `dfe7898955286e81d1eaee8a62b0dbbbea8c868bafdddc0efd08f3ef797199ce`

The superseded `e6c3…` and `62c3…` resource-closeout bytes were excluded from the substantive review.

## Component findings

### 1. Candidate identity, diff and preserved source state — PASS

The candidate has exactly one changed file, `scripts/lib/consumer-contract.mjs`, with one insertion and one deletion. `R9_LOCK_SHA256` changes from `9e4cc5c6…` to `2378a83d26d8245a167d0c1f8dc4c2ba72ab2e926d7b2fd68c40474a36d25176`. The historical pin `764a5a8f…` is unchanged.

The four protected dirty-file hashes independently match `candidate-identity.json` `/protected_original_worktree/dirty_file_sha256`. The exact-candidate archive and canonical tarball are bound in `candidate-identity.json` `/canonical_artifact` and `tarball-reconciliation.json` `/canonical_artifact`. The canonical tarball SHA-256 is `c5f5402e8d8173e8a6e604083a717a8fbd3efb58763c85e4afa2db08939736b7`, with integration bundle SHA-256 `c219983f2f0b8c4a1ae4b572577e7e76893c67a762684362b2192769fdf02410`.

All 66 entries in the committed `successor-03ed/SHA256SUMS` verify. The exact-candidate matrix records 8 cells and 105 passing checks with no failures.

### 2. R9 active-v1.2 evidence — PASS on substantive predicates, UNVERIFIED as a closed private receipt set

The active R9 basis is the base contract plus v1.1 and v1.2, whose approved hashes are recorded in `r9-qualification-summary.json` `/active_contract_basis`. The v1.3 proposal is correctly treated as prospective and inactive.

The focused R9 run has 27 tests, 27 passes, zero failures, zero cancellations and zero skips, as recorded in `r9-qualification-summary.json` `/focused_local_run`. Its stdout SHA-256 is `66f099534b6b265e6fc6f4b893e879deb90dc61dab78ef45d21d6430fae67536`. The run covers npm and pnpm clean installs, upgrade and rollback, artifact distinctness, installed identity, user-tree preservation, inventory and diagnostics, and OG PNG assertions.

The incorrect-lock-digest negative control is present in `r9-qualification-summary.json` `/negative_control`. It observed the correct lock digest, supplied an all-zero expected digest, and reported `CONTROL_PASSED: incorrect packing lock digest rejected`.

For v1.2 item 3, the retained log records `onlyPrior=[]`, the next-only path set, alternative `b`, the product-member hashing method, and divergent fingerprints for `dist/integration/index.js`. The candidate implementation obtains the packed paths and member fingerprints directly from the tarball with `tar`, and independently compares next-only installed files against tarball member hashes. This satisfies the item 3 independent next-artifact check for the observed run.

The noncanonical tarball limitation is material and correctly disclosed in `tarball-reconciliation.json` `/noncanonical_artifacts`. The focused local run emitted SHA-256 `2fda3bea8de3d0bb1fc7febbac08a7768e0cc4917382834a6c23e08445c6bc09`, which differs from the canonical tarball only in `package/dist/integration/index.js` because of dependency-symlink contamination. It is transition and integrity evidence for exact candidate source, and is not candidate artifact identity. Clean matrix and CI evidence separately establish the canonical tarball.

Receipt defect: `/home/ian/workspace/suntory-continuity/154-final/r9-successor/SHA256SUMS` contains an invalid self-entry with the empty-file digest `e3b0c442…`, while its actual SHA-256 is `c4121017fb529a07a43d75dfa1926226d07b44f7da1cd7937098639eff836860`. The other 73 entries verify. This does not alter the substantive run hashes, but the private bundle is not a valid self-checking receipt manifest until corrected.

### 3. DEP-COMPAT P-06 and P-08 under active v3 — PASS

The active v3 contract hash is `d271e92dc37a809d29a1e1d573079ffc06e1f745dade307b04f98dadf028ba64`, and the activation record hash is `975c311e98ae75d6488d009589b6f4eb0ed3b6b1aa0c70cc17ec877b5d539fb8`.

`p06-p08-disposition.json` `/graph_results` records zero invalid, missing, overridden or peer-missing records for both managers. npm has six root `extraneous` records. `/theme_attributable_non_peer_records` and `/classification` preserve and classify those six as theme-triggered optional-bundling hoisting residue, with no peer incompatibility and no waiver. pnpm has zero extraneous records.

P-06 is peer-diagnostic specific under active v3 §2.3, so these six non-peer records do not create a theme-attributable peer diagnostic. P-08 is satisfied because there are zero unrelated non-theme diagnostics and the six theme-attributable non-peer records are disclosed rather than ignored. The inactive v3.2 proposal is not relied on.

### 4. DEP-COMPAT P-07 under active v3 — PASS with stated evidence limitations

The exact-candidate npm and pnpm installs exit 0 under strict peer enforcement and the official registry. `p07-analysis.json` `/strict_install_and_graph_evidence` matches the retained commands and exits.

The raw npm consumer lockfile records `@tailwindcss/typography@0.5.20` with peer declaration `tailwindcss: >=3.0.0 || >=4.0.0 || insiders`, and the resolved graph contains `tailwindcss@4.3.5`. The pnpm lockfile records the same declaration, and the pnpm graph resolves `tailwindcss@4.3.5` under the typography node. The complete manager graphs, effective configurations, raw diagnostics, commands and exits are retained.

Strict node-semver cannot parse the literal `insiders` token, which is an analyzer limitation and is preserved rather than stripped. The pinned npm and pnpm native peer semantics accept the observed resolution, and both strict installs succeeded with no peer-missing graph result. This provides a machine-checkable compatibility result from the raw declarations and graphs.

The environment evidence is a runtime-derived capture, as disclosed in `p07-analysis.json` `/environment_capture_note`, rather than a direct install-subprocess snapshot. The archived runner source hash matches the run receipt and shows the install environment inherits the process environment with explicit `PATH`, temporary-directory and npm-cache overrides. This is sufficient for the relevant-environment evidence while remaining a limitation of direct process-level capture.

### 5. Dependency drift and invalidation — PASS

`dependency-drift.json` `/npm_graph/lockfile_delta` records 18 changed npm lock entries under `node_modules/vite/node_modules/`, with Vite remaining at `8.4.4`. Independent comparison of the retained earlier and final lockfiles confirms 18 changed entries, zero additions and zero removals. The final npm lock SHA-256 is `c06edaa0498a29eb55c169c5bb40dc3779e759d8d56405f40278a92bceb072de`, and the earlier lock SHA-256 is `dcb2304ff190055839906a1f97cdc3ed2cf2e487458503e227feb7116360b0c0`.

The pnpm lock SHA-256 `ac3e33a5c909f1043428059e522ffdbf9229dc450efb712208e0e58e585401cd` is identical across the retained runs, with the normalized graph equality recorded in `/pnpm_graph/normalized_equality`. Candidate source dependency inputs are unchanged.

`dependency-drift.json` `/applicability_and_invalidation` correctly rejects inheritance of earlier candidate evidence. The final matrix is freshly bound to candidate `03ed`, its tree, archive, npm lock and captured graph. A later fresh npm install may resolve a different Vite-nested patch set and would require new exact-input qualification. No override or resolver pin was introduced.

### 6. Exact-candidate CI and P-15 negative control — job success PASS, P-15 FAIL, positive DEP-COMPAT execution UNVERIFIED

Positive run `49823116393` is bound to head `03ed25f0…`, completed with conclusion `success`, and its containing Build step concluded `success`. This is valid evidence that the exact-candidate CI job completed successfully.

The retained positive log does not by itself prove that the DEP-COMPAT test executed. Its single `WP-L5-DEP-COMPAT` occurrence is workflow source text printed by the shell. The retained log does not contain the executed `+ node --import tsx --test scripts/wp-l5-dep-compat.test.mjs` line or the test summary, and `p15-ci-evidence.json` `/candidate_positive_execution/note` explicitly summarizes rather than publishes the raw candidate log. The positive execution limb is therefore **UNVERIFIED** from the retained evidence.

The removal control is definitive. `p15-control.diff` removes only the three-line `WP-L5-DEP-COMPAT` invocation. Control commit `cd24a205e3698abe8eec7b687e09e95b41cfa5d2` has parent `03ed25f0…`, tree `533ce75a61a1483ae48801bf37da77cd6c6e4b57`, and that exact diff. Run `49823275333` completed with conclusion `success` and no DEP-COMPAT invocation in the control workflow or downloaded log.

Active DEP-COMPAT v3 §5.3 and §9 P-15 require that removal fails CI. The control remained green. **P-15 is FAIL**, and the overall Gate remains fail closed. The retained evidence correctly states this boundary.

### 7. Corrected resource closeout — PASS on report accuracy and cleanup accounting, UNVERIFIED on final independent verification and publication binding

The corrected pair fixes all three discrepancies preserved in `independent-verification-round1.json` `/discrepancies`: the root-change arithmetic is now `-3,890,970,624` bytes, `/tmp/s154-r9-successor` is classified as retained historical qualification scratch, and `/tmp/s154-rehearsal` and `/tmp/tmp.q9QCXRIDmD` are included.

`resource-closeout.json` `/retained_qualification_and_scratch_entries` contains 81 entries summing to `3,220,444` KiB, matching `/retained_total_environment_kib`. The five shared and worktree resources sum to `3,810,340` KiB. The phases record 92 targets, `26,559,700` KiB nominal reclaim and `7,449,178,112` bytes directly measured reclaim. Phase 1 and the two Phase 3 deletions without `df` captures are correctly excluded from measured totals. The three phase sidecar SHA files verify.

All three Phase 3 target paths are absent. The protected dirty hashes match. The report correctly separates nominal accounting from direct measurements, preserves retained scratch entries, identifies tmpfs acceptance as the accumulation root cause, and proposes bounded prevention controls without claiming authorization for broad future cleanup.

Final verification is not yet published. At this review cutoff, `resource-closeout/independent-verification.json` is absent. The corrected Markdown still states that this file records the independent verifier verdict. The entire `resource-closeout/` directory is untracked relative to commit `2b70e685…`, and the corrected files are not yet in the committed `successor-03ed/SHA256SUMS`. This is a publication and verification gap, not an arithmetic defect in the corrected report.

## Boundaries and minimum required corrections

1. **P-15 blocker:** satisfy active DEP-COMPAT v3 §5.3 and §9 by an authorized correction or narrow Owner-approved amendment that makes removal fail CI. Preserve the current FAIL and fail-closed boundary until then. No waiver or inherited PASS is permissible.
2. **Positive P-15 evidence:** retain a compact exact-candidate log excerpt or immutable raw-log reference that proves the DEP-COMPAT test actually executed, beyond the workflow source echo.
3. **Resource publication:** have Gibbs verify the corrected `d94e…` and `82e9…` bytes and publish the final `independent-verification.json`, then bind the corrected report, round-1 preservation record and final verification in a successor commit and manifest. Do not use the superseded pair.
4. **Private R9 receipt hygiene:** regenerate the private `r9-successor/SHA256SUMS` without a self-entry, or bind it with an external digest. Preserve the noncanonical tarball limitation and never present `2fda3bea…` as the canonical candidate artifact.
5. **Task tracking:** task 5.2 remains open because P-15 is unmet. The component results above do not authorize activation, cutover, merge or an overall #154 PASS.

