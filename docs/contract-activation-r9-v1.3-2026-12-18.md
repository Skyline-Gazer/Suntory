# R9 v1.3 prospective activation for #154

The Owner approved the exact bytes of [R9 delta v1.3](wp-l5-r9-contract-delta-v1.3.md) with SHA-256
`9dec5309660603800c0b36033c7ddff04e93cc4f05e548ddd78718a5ac03cde9` and line count 11.
Those bytes were verified on the reviewed delivery candidate
`57579463a7b72a82cf66c1a3466f5973d5ea1685` (tree `b4f60fa73221e7962dcefbb68f558c9a0ef7ed59`).
The pending header in v1.3 remains verbatim. This record does not edit v1.2 or v1.3.

## Prerequisites (all required before enforcement)

- Separate explicit Owner authorization naming the exact integration or enforcement tuple
  (repository, PR if any, base, head, tested merge parents and tree, and applicable evidence).
- Independent reviewer closure on the candidate that carries this activation record and on the
  workflow wiring described below.
- Sole `GATE-L5-R9` verdict that adjudicates every mandatory predicate under v1.2 plus v1.3 at the
  candidate and, where applicable, on the actual integrated revision. No Gate PASS is granted by
  this file alone.
- Successful hosted qualification on at least one `qualifying`-scoped revision where
  `scripts/package-boundary.test.mjs` and `scripts/content-publication-consistency.test.mjs` run
  through `.github/workflows/qualification.yml` with R9 consumer E2E enabled, and Build blocks on
  `needs.qualification.result`.
- Verified parity and rehearsed rollback of the integration controls named in v1.3 before any
  deletion of the prior direct `run_package_tests` shape in `build.yml` (task 5.6 / cutover scope).
- [P-15 prospective activation](contract-activation-dep-compat-p15-2026-12-17.md) remains as
  authorized. [DEP-COMPAT v3](contract-activation-dep-compat-2026-12-14.md) and five duties remain
  in force. `16f804e4` is an ancestor of `57579463`. Unrelated inactive deltas (R8 v1.6, DEP-COMPAT
  v3.1) stay inactive unless separately activated.

## Effective boundary

- **Prospective only.** Takes effect for enforcement from the commit that adds this record forward.
  No retrospective PASS, waiver, or substitution for revisions judged only under active v1.2
  (including the `57579463` qualification delegation conflict recorded before activation).
- **Preserves v1.2 artifact distinctness and all other v1.2 obligations.**
  [v1.2](wp-l5-r9-contract-delta-v1.2.md) SHA-256
  `232bba2168bf7efc4ed0bd26964cc773b83385e1c0d8804f9acc888b4c28995a` remains active via
  [contract-activation-2026-12-14.md](contract-activation-2026-12-14.md). v1.3 replaces only the
  prescribed invocation shape and additive-only workflow restriction of frozen base
  [wp-l5-r9-contract.md](wp-l5-r9-contract.md) §3 outcome 1 (direct guarded
  `run_package_tests` in `build.yml`) to the extent stated in v1.3. v1.1 items 1, 2 and 4–11,
  v1.2 item 3, diagnostic exits, consumer installs, upgrade and rollback hashes, and historical
  evidence retain their original meaning.

## v1.2 to v1.3 reconciliation

| Topic | Active v1.2 (and base §3.1) | v1.3 after this activation |
| --- | --- | --- |
| Invocation | R9 contract tests execute in `build.yml` through the existing `run_package_tests` shape | Required Build in `build.yml` depends on native qualification running `scripts/package-boundary.test.mjs` and `scripts/content-publication-consistency.test.mjs` on applicable changes |
| Applicability | Applicability guards on the in-job batch | Same union of package, consumer, distribution, dependency, publication, uncertain scope and full RC; only independently reviewed proof of non-impact permits NOT APPLICABLE |
| Artifact distinctness | v1.2 §3 item 3 two-alternative form | Unchanged |
| Integration controls | Not in v1.2 text | v1.3 adds recheck, authorization, push verification and GitHub Free residual-risk wording |
| Rollback | Not explicit in v1.2 | Restoring the previous stronger guarded invocation is permitted; deletion requires verified parity and rehearsal of integration controls |

## Wiring attestation on candidate `57579463` (not a Gate verdict)

At the delivery candidate tree, R9 Node tests are invoked only inside
[qualification.yml](../.github/workflows/qualification.yml) (`pnpm test:package-boundary` with
`SUNTORY_R9_CONSUMER_E2E=1`, `pnpm test:content-publication`).
[build.yml](../.github/workflows/build.yml) starts the qualification job when
`needs.scope.outputs.scope == 'qualifying'`, requires Build to depend on `needs.qualification`, and
treats non-qualifying scopes as skipped qualification with an explicit prerequisite check. That
arrangement matches v1.3 invocation language once v1.3 is in force. Until this activation record is
integrated under the prerequisites above, frozen base §3 outcome 1 and active v1.2 still require the
direct guarded `run_package_tests` invocation in `build.yml`. Behavior under `qualifying` scope does
not by itself satisfy the still-active v1.2 wiring clause.

## Circular dependency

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
lifecycle advancement, or Stage-2 unlock. `GATE-L5-R9` retains sole gate authority. Task 5.2 and
performance targets remain governed by their existing obligations.
