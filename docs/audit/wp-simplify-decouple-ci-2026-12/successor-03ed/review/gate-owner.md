# Gate Owner assessment: successor 03ed

Gate Owner: `McClintock`  
Independent reviewer: `Averroes`  
Sole acceptance gate: `GATE-SIMPLIFY-DECOUPLE-CI`  
Work package: `WP-SIMPLIFY-DECOUPLE-CI`

## Overall verdict

**FAIL CLOSED.**

The successor evidence supports several component findings, but active DEP-COMPAT v3 predicate P-15 is not met. The exact removal control stayed green after removing the mandatory `WP-L5-DEP-COMPAT` invocation. In addition, the retained positive CI evidence does not establish that the DEP-COMPAT test actually executed. Task 5.2 therefore remains open and must not be marked complete.

No acceptance, activation, integration, cutover, release, deployment, main promotion or lifecycle advancement is authorized by this assessment. This is an interim Gate Owner assessment of the local evidence package, not final #154 acceptance.

The existing gate ownership and identities are preserved: `GATE-SIMPLIFY-DECOUPLE-CI`, `GATE-L5-DEP-COMPAT`, `GATE-L5-R9` and `GATE-RESOURCE-CLOSEOUT`. No new gate, delegate or inherited PASS is recognized. `McClintock` remains the accountable Gate Owner for `GATE-SIMPLIFY-DECOUPLE-CI`, and `Averroes` remains the independent reviewer.

## Per-predicate and component findings

| Component or predicate | Verdict | Independent basis |
|---|---|---|
| Candidate identity, one-constant diff and protected dirty state | **PASS** | Candidate `03ed25f0d1d728abcc95a7a42796adc02ae2e185`, tree `087a2934fe93a4096ab7f9150ea2c03626386520`, changes only `R9_LOCK_SHA256` in `scripts/lib/consumer-contract.mjs`. The new value is `2378a83d26d8245a167d0c1f8dc4c2ba72ab2e926d7b2fd68c40474a36d25176`. The historical pin remains unchanged. The four protected dirty-file hashes remain preserved. See `candidate-identity.json` and `tarball-reconciliation.json`. |
| Exact-candidate packed-consumer matrix | **PASS** | Run `gen8-03ed-final2` completed 8 of 8 cells and 105 of 105 checks for npm and pnpm, `/` and `/blog/`, and `en` and `zh-cn`. The canonical tarball is `c5f5402e8d8173e8a6e604083a717a8fbd3efb58763c85e4afa2db08939736b7`, and the integration bundle is `c219983f2f0b8c4a1ae4b572577e7e76893c67a762684362b2192769fdf02410`. See `matrix/evidence/run.json` and `matrix/evidence/verification.json`. |
| Dependency drift and applicability | **PASS** | Candidate source dependency inputs are unchanged. A fresh npm install re-resolved only Vite-nested patch dependencies, with 18 changed lock entries, no additions and no removals. Vite remained `8.4.4`. The final exact-candidate npm lock is `c06edaa0498a29eb55c169c5bb40dc3779e759d8d56405f40278a92bceb072de`. Earlier candidate evidence was not inherited. A later fresh install may produce another graph and require new exact-input evidence. See `dependency-drift.json`. |
| R9 active v1.2 qualification | **PASS with recorded limitations** | Active R9 base plus v1.1 and v1.2 were used, with v1.3 treated as inactive. The focused run passed 27 of 27 tests with zero failures, cancellations or skips. The incorrect-lock-digest control rejected an all-zero expected digest. The corrected external receipt manifest now verifies all 73 retained entries. The focused local tarball is noncanonical because of a dependency-symlink path contamination and is used only as transition and integrity evidence. Canonical artifact identity rests on the clean exact-candidate matrix and CI. See `r9-qualification-summary.json`, `review/independent-review.md`, `review/independent-review-addendum.md` and `review/r9-private-receipt-manifest/correction.json`. |
| DEP-COMPAT P-06 | **PASS** | Under active v3 section 2.3, no theme-attributable invalid, missing or extraneous peer diagnostic exists. npm has zero invalid, missing, overridden or peer-missing diagnostics. Its six root extraneous records are theme-attributable optional-bundling residue and are preserved and classified without waiver. pnpm has zero diagnostics. See `p06-p08-disposition.json`. |
| DEP-COMPAT P-08 | **PASS** | There are zero unrelated non-theme dependency diagnostics. All six theme-attributable non-peer records remain disclosed and classified rather than ignored or mislabeled. See `p06-p08-disposition.json`. |
| DEP-COMPAT P-07 | **PASS with recorded limitation** | Both strict installs and complete graphs completed successfully. The raw `@tailwindcss/typography@0.5.20` declaration is preserved, including its non-semver `insiders` alternative. Pinned npm and pnpm native evaluators both accept `tailwindcss@4.3.5`, without token stripping or diagnostic suppression. Environment capture is runtime-derived rather than a direct install-subprocess snapshot, and that limitation is retained. See `p07-analysis.json`. |
| DEP-COMPAT positive CI execution limb | **UNVERIFIED** | Candidate CI run `49823116393` is bound to `03ed25f0` and succeeded, including its containing frozen-package step. However, the retained positive log only echoes workflow source text. It does not retain the executed DEP-COMPAT test command or test summary. See `p15-ci-evidence.json` and `review/independent-review.md`. |
| DEP-COMPAT P-15 | **FAIL** | Active v3 sections 5.3 and 9 require the check to run in existing CI and removal to fail CI. Control commit `cd24a205e3698abe8eec7b687e09e95b41cfa5d2` removes only the three-line `WP-L5-DEP-COMPAT` invocation. Its CI run `49823275333` still completed successfully with no DEP-COMPAT invocation. See `p15-control.diff`, `p15-ci-evidence.json` and `review/independent-review.md`. |
| Task 5.2 | **OPEN** | P-15 is a mandatory predicate of the applicable DEP-COMPAT acceptance surface. Component PASS findings cannot split or waive it. OpenSpec tracking must not mark Task 5.2 complete. |
| Bounded resource closeout | **PASS at bounded cleanup scope** | Existing `GATE-RESOURCE-CLOSEOUT` remains PASS only for the recorded cleanup and report-integrity scope. All 92 removal targets are absent, the nominal and directly measured reclaim totals are separated, retained evidence and protected worktrees remain present, and broad final cleanup remains deferred. This does not confer #154 acceptance or cure P-15. See `resource-closeout/resource-closeout.json`, `resource-closeout/independent-verification.json` and `resource-closeout/gate-resource-closeout-verdict.json`. |
| Activation, integration and cutover | **NONE AUTHORIZED OR ESTABLISHED** | Candidate `03ed25f0` remains an unmerged draft PR #166 candidate. No contract activation, protection change, CI cutover, merge or lifecycle advancement is evidenced or authorized. |

## Independent-review reconciliation

The independent review and addendum agree with the component findings above. `review/independent-review.md` SHA-256 is `51c21906cd5b752fad172541faee08da08659fc81fc4cab313e1920d5f80a36d`. `review/independent-review-addendum.md` SHA-256 is `423d623eda1ad8983670480d0d336b9b3342a6b8584f501b73805f02620e87f2`.

The addendum closes the private receipt-manifest hygiene gap and the final resource-closeout evidence gap at pre-publication scope. Neither correction alters P-15 or Task 5.2.

## Publication boundary

The prior published commit is `2b70e6857fc6104e26741abd51e6609e576fb99c`. Every path present in that publication matches the current local `successor-03ed` package byte-for-byte. The following current additions are not yet bound by that published package manifest or commit:

- `review/independent-review.md`
- `review/independent-review-addendum.md`
- `review/r9-private-receipt-manifest/*`
- `resource-closeout/*`
- this `review/gate-owner.md`

These additions must be published and digest-bound before external reliance. Their unpublished status does not change the fail-closed P-15 result.

## Remaining blockers

1. **P-15 removal requirement:** removing the DEP-COMPAT invocation did not fail CI.
2. **Positive execution proof:** the retained exact-candidate CI evidence does not demonstrate that `scripts/wp-l5-dep-compat.test.mjs` executed and passed.
3. **Task 5.2:** remains open because P-15 is unmet.
4. **Evidence publication:** the new review, corrected R9 manifest and resource-closeout files remain local and must be bound in the published evidence lineage.

## Minimum Owner decision

The Owner must choose between two explicit routes:

1. authorize a narrow prospective amendment to P-15 and bounded implementation in existing CI that makes deletion of the mandatory execution fail CI, while retaining compact proof of positive execution, or
2. deliberately revise the active P-15 semantics through an approved amendment and activation record.

No waiver, retrospective reinterpretation or inherited historical PASS is permitted on the current evidence. After either decision, a successor exact candidate must receive candidate-bound positive DEP-COMPAT execution evidence, a removal-negative CI run, independent review and a renewed Gate Owner assessment. Until then, `GATE-SIMPLIFY-DECOUPLE-CI` remains **FAIL CLOSED** and no activation tuple, cutover, integration or State-2 advancement is authorized.
