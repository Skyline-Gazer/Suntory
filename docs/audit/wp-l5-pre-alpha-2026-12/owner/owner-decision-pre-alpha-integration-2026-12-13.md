# Owner Decision — Pre-Alpha Integration and Remaining Contract Closure

Source: Orca room `WP-l5`, received 2026-12-13. Reproduced verbatim from the message as received;
no editorial change. Extracted from the room delivery in the GC session transcript.

---


ACCEPT the consolidated progress report as an execution record, subject to the following Owner adjudications.

Contract-Based Engineering (CBE) remains the controlling execution principle.

## D-1 — Product integration: PARTIALLY AUTHORIZED

Authorize sequential integration into `dev`:

1. PR #130 — R7 — `d17b9ce45f7dd9bd3166a9b9bac03ba265e479c1`
2. PR #131 — R8 — `d8d6333041703981d3ef28c23fc88bef5d9cb87c`

PR #132 — R9 — `3c0d011fb9f47c5ff45827e26a7f2a259a96fe58` remains HOLD pending the bounded correction in D-1A.

Apply the D-2 visibility decision before integration.

All three candidates originated from `dev` at `d90c0e97a4c726f32178412b46ec7a6ca41f4295`, and all modify `.github/workflows/build.yml`.

For each integration:

- Verify current candidate identity, applicable independent receipts, required CI and actual base.
- Precompute the merge tree and use an expected-head guard.
- Preserve every previously accepted implementation and applicable CI invocation.
- Run affected integration regressions against the combined candidate.
- Verify the actual merged tree and required post-merge CI.

Do not infer combined-product acceptance from individually green branches.

Material implementation changes require fresh independent acceptance of affected contractual behavior.

Record actual integration identities and archive the evidence.

## D-1A — R9 bounded correction: AUTHORIZED

The R9 round-2 acceptance evidence contains a material test-harness defect requiring re-adjudication.

Observed at candidate `3c0d011fb`:

- `scripts/package-boundary.test.mjs`, R9-03, calls both packing functions with the same `packDir`.
- `scripts/lib/consumer-contract.mjs` returns the path derived from the package filename.
- Prior and next packages have the same package name and version, allowing the second packing operation to overwrite the first artifact.
- Both reported artifact digests are computed after the second packing operation.
- The upgrade/rollback test exercises npm only.
- The test does not rebuild after upgrade or rollback.

Consequently, the reported evidence does not establish that genuinely different artifacts were installed and subsequently rolled back.

Preserve the original round-2 receipts and evidence. Record the evidence defect and perform a formal re-adjudication. Do not continue relying on round-2 PASS for integration authorization.

AUTHORIZE one bounded R9 round-3 remediation under the existing WP-L5-R9 and GATE-L5-R9 identities.

Use a versioned contract/PLAN delta to bind the correction and updated acceptance evidence.

After R7/R8 integration, use:

- Prior artifact: the accepted pre-R7 packaging baseline.
- Next artifact: the actual integrated R7/R8 product, including the R9 harness correction where applicable.

Required correction:

1. Pack prior and next artifacts into separate isolated directories.
2. Record each artifact's commit, tree, SHA-256 and inventory immediately after packing.
3. Prove the two artifacts have genuinely different product contents, not merely different archive metadata.
4. Verify neither artifact is overwritten or modified during testing.
5. Exercise both npm and pnpm in separate clean consumer workspaces.
6. Seed and hash user-owned files before the first installation.
7. Install the prior artifact, build, upgrade to the next artifact, build, roll back to the prior artifact, and build again.
8. Verify the installed theme identity and distinguishing product contents at every transition. Do not assume package-manager exit zero proves the requested artifact was installed.
9. Verify user-owned content, configuration, assets and other contractually protected files remain unchanged at every step.
10. Permit only expected package-manager manifest and lockfile changes; do not classify those changes as user-content loss.
11. Include negative controls detecting artifact-path aliasing, incorrect installed artifact identity and user-data modification.

Retain the existing clean-install, diagnostics, package-boundary and CI obligations.

Use genuine RED/GREEN evidence for the harness correction.

Do not introduce a version bump, registry publication, artificial version changes or unrelated product modifications.

Do not claim published-version or semver compatibility solely from same-version local tarball transitions. Retain those broader qualification obligations under their existing lifecycle policy.

A fresh independent Gate Owner must evaluate the complete amended R9 contract at the exact new candidate. Obtain the applicable independent Review and required CI.

Upon independent acceptance and verified integration readiness, AUTHORIZE merging the corrected PR #132 into dev without another repetitive Owner approval.

## D-2 — noindex semantics: APPROVED

The normative visibility distinction is:

- `draft`: no production HTML route or public discovery.
- `unlisted`: direct HTML access remains available, but excluded from public listings, search and discovery.
- `noindex`: direct HTML access and ordinary on-site listings remain available, while excluded from indexing and designated export surfaces.

Noindex alone must not remove an otherwise eligible post from the homepage, pagination, archive, categories, tags or series.

Exclude noindex posts from:

- Sitemap.
- RSS and Atom.
- LLM exports.
- Per-page Markdown mirrors.
- Pagefind.
- `allPostMeta.json`.

Preserve required robots metadata.

When flags coexist, apply the most restrictive relevant behavior for each surface.

This decision supersedes the conflicting noindex interpretation of L5-WP-11A acceptance case 3.

Record an explicit amendment without rewriting historical contract or acceptance bytes.

Update affected predicates and tests only. Verify both allowed and excluded surfaces using positive and negative controls.

Do not introduce competing visibility implementations or restore legacy private/encryption functionality.

## D-3 — Multilingual scope: CONFIRMED

The approved multilingual product scope remains mandatory within Pre-Alpha.

The frozen SPEC already establishes this requirement. This decision confirms existing scope; it does not introduce a new architecture.

Single-locale starter configuration is a default, not a product capability restriction.

Complete and verify the approved topology:

- Configurable default and supported locales.
- Unprefixed default-locale content routes.
- Locale-prefixed non-default content routes.
- Locale-isolated content and discovery.
- Canonical URL and translation identity consistency.
- Locale-scoped RSS, Atom and LLM exports.
- Multilingual sitemap and reciprocal hreflang.
- No cross-locale content substitution.
- Retained single-locale zero-burden requirements.

Preserve the existing decision to defer separate per-locale sitemap splitting.

Do not equate locale-scoped export endpoints with complete multilingual content routing.

Verify the actual HTML routes, navigation, content isolation, discovery surfaces and packed-consumer behavior.

R7/R8 may integrate as accepted bounded deliverables without claiming completion of every multilingual requirement.

Where genuine topology gaps remain, authorize the smallest necessary residual deliverable using existing CBE conventions.

Do not reopen unrelated accepted WPs.

## D-4 — Issue #4: BOUNDED ANALYSIS AUTHORIZED

Perform targeted equivalence verification of the twelve remaining NOT_VERIFIED upstream candidates.

Classify each as:

- Already adopted.
- Equivalent behavior already implemented.
- Applicable and requiring adoption.
- Obsolete following approved trimming.
- Out of scope.
- Blocked by a material dependency.

Use actual upstream diffs, current product source and applicable behavioral evidence.

Do not repeat historical research or blindly cherry-pick upstream changes.

Implement already-approved applicable retained-product fixes under bounded contracts.

Return only genuinely unresolved adoption or scope decisions requiring Owner authority.

Preserve upstream attribution and provenance.

## D-5 — Firefly-Docs integration: CONDITIONALLY AUTHORIZED

Authorize preparation and conditional integration of the existing documentation PRs:

- #6 — `4d24eb978b9e1d87ea8a04de50a0cb50a608d7fe`
- #9 — `6c399a7eb28d3d1a2c92e933551d0302cbd93034`
- #10 — `eb3019d4c169184c4b2f2b81c8c2a90f030bfc0b`

Verify actual dependencies, candidate identities, draft status, independent acceptance and required documentation checks.

Reconcile overlapping edits.

Ensure documentation matches accepted integrated product behavior and does not describe unavailable or unpublished distribution paths as publicly available.

Verify applicable examples against actual packed consumers and cover supported documentation languages.

Merge into Firefly-Docs main only if:

- Applicable acceptance conditions are satisfied.
- Documentation accurately represents the product and its availability.
- The merge cannot trigger unauthorized public deployment.

Check actual repository workflows and connected deployment integrations. Absence of a GitHub Actions deployment workflow alone is insufficient proof.

If deployment cannot be separated from integration under existing controls, HOLD only the affected documentation merge.

Do not modify deployment settings, credentials or unrelated repositories without authorization.

## D-6 — Lifecycle advancement: HOLD

PRE-ALPHA remains active.

Preserve the historical Stage-2 admission and its scoped execution authorization for WP-11A/B/C.

Do not reopen historical admission or infer unrestricted execution authority.

Complete D-1 through D-5 and the existing mandatory Pre-Alpha completion conditions.

Retain the approved Alpha/Beta qualification boundaries, including Issue #24, Issue #53, asset distribution clearance and release readiness.

Do not promote deferred qualification work into new Pre-Alpha blockers without contractual authority.

Execute the existing final Pre-Alpha verification and closeout procedure once its prerequisites are satisfied.

Report readiness for the Owner lifecycle decision. Do not automatically enter Alpha.

## Execution principles

Maintain:

- One WP = one Gate.
- One accountable Contractor and one independent Gate Owner.
- Separate implementation and independent acceptance sessions.
- Genuine TDD for behavioral changes.
- Exact candidate identity.
- Machine-verifiable evidence.
- Fail-closed acceptance.

Continue with the currently authorized Cursor + composer-2.5 runtime.

Use native subagents for genuinely independent work. Serialize overlapping write scopes.

No additional governance framework, redundant QA campaign or unnecessary approval layer.

No paid features or unauthorized expenditure.

Reconcile the three incorrect worker-reported receipt digests against authoritative on-disk evidence.

Preserve superseded values, failed attempts and re-adjudications.

Archive accepted contracts, evidence, integration records and Owner decisions using the existing append-only archive policy and immutable references.

## Completion and reporting

Proceed autonomously within this authorization.

Do not stop for repetitive merge decisions already granted here.

Return one consolidated closeout report containing:

1. R7/R8 integration identities and post-merge verification.
2. R9 evidence re-adjudication, bounded correction, independent acceptance and integration.
3. Noindex amendment and affected acceptance results.
4. Multilingual topology completion status.
5. Issue #4 candidate dispositions and applicable adoption results.
6. Firefly-Docs integration or specific deployment blocker.
7. Archive integrity and remaining mandatory blockers.
8. Readiness against PRE_ALPHA_ENGINEERING_COMPLETE.

No Suntory main merge, npm publication, version bump, public deployment or lifecycle advancement.

Ordo and Officina remain separate and unaffected.

Proceed.