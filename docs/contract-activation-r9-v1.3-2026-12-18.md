# R9 v1.3 prospective activation for #154

The Owner approved the exact bytes of [R9 delta v1.3](wp-l5-r9-contract-delta-v1.3.md) with SHA-256
`9dec5309660603800c0b36033c7ddff04e93cc4f05e548ddd78718a5ac03cde9` and line count 11.
The pending header in v1.3 remains verbatim. This record does not edit v1.2 or v1.3.

Owner authorization for this prospective activation is carried by this record. Approved v1.3 bytes
were verified on disk against digest `9dec5309660603800c0b36033c7ddff04e93cc4f05e548ddd78718a5ac03cde9`.

## Layer A — activation in force (adjudication rule)

- From the commit adding this record forward on its lineage, v1.3 is the **in-force adjudication
  rule** for R9 Outcome 1 and the prescribed workflow restriction, replacing only frozen base
  [wp-l5-r9-contract.md](wp-l5-r9-contract.md) §3 outcome 1 to the extent stated in v1.3.
- Layer A does **not** depend on this record’s own integration, a prior Gate PASS, or hosted
  evidence from before this commit.
- **No retrospective credit** for revisions judged only under v1.2 wiring alone, including delivery
  candidate `57579463a7b72a82cf66c1a3466f5973d5ea1685` (tree
  `b4f60fa73221e7962dcefbb68f558c9a0ef7ed59`) or hosted run `50248032352`.
- **Preserves v1.2 artifact distinctness and all other v1.2 obligations.**
  [v1.2](wp-l5-r9-contract-delta-v1.2.md) SHA-256
  `232bba2168bf7efc4ed0bd26964cc773b83385e1c0d8804f9acc888b4c28995a` remains active via
  [contract-activation-2026-12-14.md](contract-activation-2026-12-14.md). v1.1 items 1, 2 and 4–11,
  v1.2 item 3, diagnostics, consumer installs, upgrade and rollback hashes, and historical evidence
  retain their original meaning.

## Layer B — candidate acceptance (#154)

For any candidate that includes this record (or descends from its activation commit), independent
QA and Euclid’s sole **`GATE-SIMPLIFY-DECOUPLE-CI`** verdict must adjudicate the candidate under
**activated v1.3 plus preserved v1.2 obligations**, including R9 Outcome 1 under the v1.3
invocation shape. Fresh, bound hosted qualification evidence at the **candidate’s** immutable
identity is a **candidate-acceptance** requirement. It is not a precondition for Layer A to be in
force on that lineage.

Expect qualification-scoped runs where `scripts/package-boundary.test.mjs` and
`scripts/content-publication-consistency.test.mjs` execute through
[qualification.yml](../.github/workflows/qualification.yml) with R9 consumer E2E enabled and Build
blocks on `needs.qualification.result`. This record grants neither QA sign-off nor any Gate verdict.

## Layer C — integration, cutover, and deletion

Before **authorized integration or CI cutover** to `dev` or `main`, and before **deletion or removal**
of the prior direct guarded `run_package_tests` R9 invocation in `build.yml` (task 5.6 scope):

- Separate explicit Owner authorization for the exact tuple (repository, PR, base, head, tested merge
  parents and tree, reviewed policy, and applicable evidence).
- Verified parity and successful rehearsal of v1.3 integration controls and rehearsed rollback
  (including permission to restore the stronger guarded invocation).

[P-15 prospective activation](contract-activation-dep-compat-p15-2026-12-17.md) and
[DEP-COMPAT v3](contract-activation-dep-compat-2026-12-14.md) remain as already authorized.
Unrelated inactive deltas (R8 v1.6, DEP-COMPAT v3.1) stay inactive unless separately activated.

## v1.2 to v1.3 reconciliation

| Topic | Active v1.2 (and base §3.1) | v1.3 after this activation |
| --- | --- | --- |
| Invocation | R9 contract tests execute in `build.yml` through the existing `run_package_tests` shape | Required Build in `build.yml` depends on native qualification running `scripts/package-boundary.test.mjs` and `scripts/content-publication-consistency.test.mjs` on applicable changes |
| Applicability | Applicability guards on the in-job batch | Same union of package, consumer, distribution, dependency, publication, uncertain scope and full RC; only independently reviewed proof of non-impact permits NOT APPLICABLE |
| Artifact distinctness | v1.2 §3 item 3 two-alternative form | Unchanged |
| Integration controls | Not in v1.2 text | v1.3 adds recheck, authorization, push verification and GitHub Free residual-risk wording |
| Rollback | Not explicit in v1.2 | Restoring the previous stronger guarded invocation is permitted; deletion requires verified parity and rehearsal of integration controls |

## Wiring attestation on lineage root `57579463` (informational, not a verdict)

On tree `b4f60fa73221e7962dcefbb68f558c9a0ef7ed59`, R9 Node tests are invoked only inside
[qualification.yml](../.github/workflows/qualification.yml) (`pnpm test:package-boundary` with
`SUNTORY_R9_CONSUMER_E2E=1`, `pnpm test:content-publication`).
[build.yml](../.github/workflows/build.yml) starts the qualification job when
`needs.scope.outputs.scope == 'qualifying'`, requires Build to depend on `needs.qualification`, and
treats non-qualifying scopes as skipped qualification with an explicit prerequisite check. Under
**Layer A**, that arrangement is the v1.3-aligned invocation shape for adjudication on descendants
of this activation commit. It does not retroactively satisfy v1.2-only wiring for `57579463` itself.

## Workflow dependency (no intrinsic circle)

No intrinsic circular dependency was identified. Qualification is triggered from `build.yml` when
scope is `qualifying`; qualification does not call back into Build or redefine scope classification.
R9 tests do not invoke P-15 proof scripts. Independent policy reads continue to use the trusted
base revision separately from candidate execution.

## Rollback boundary

Reverting or deactivating this record without restoring v1.2-only enforcement reopens the v1.2 §3
outcome 1 wiring requirement (direct guarded invocation in `build.yml`). Permitted rollback includes
restoring that stronger invocation while keeping v1.2 artifact distinctness and all historical
records. Preserve failed runs, prior Gate dispositions, and receipts. Never replace R9 receipts with
dependency-only qualification artifacts.

## Authority limits

This record grants no CI cutover, ruleset change, merge to `dev` or `main`, release, deployment,
lifecycle advancement, or Stage-2 unlock. **Issue #154** acceptance gates on Euclid’s sole
`GATE-SIMPLIFY-DECOUPLE-CI` verdict, including R9 Outcome 1 under activated v1.3. Historical
**`GATE-L5-R9`** authority, receipts, and prior dispositions are preserved and are not rewritten by
this activation. Task 5.2 and performance targets remain governed by their existing obligations.
