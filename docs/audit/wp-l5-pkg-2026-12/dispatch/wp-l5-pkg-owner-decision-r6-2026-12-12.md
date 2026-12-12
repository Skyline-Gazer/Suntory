# Owner Decision — WP-L5-PKG r6

Source: Orca room `WP-l5`, message `3d042719-dfe3-4f06-9546-02a8f882d1ee`, 2026-12-12. Reproduced
verbatim from the message as received; no editorial change.

---

## 1. Decision and authorization

ACCEPT the round-5 re-adjudication of GATE-L5-PKG as FAIL.

REJECT any waiver of P-06.

AUTHORIZE a bounded packaging correction as round 6 of the existing WP-L5-PKG under Contract-Based Engineering (CBE).

This decision extends the authorized implementation scope through a versioned PLAN delta. It does not change the SPEC, frozen acceptance predicates, or retained product behavior.

Maintain one WP, one acceptance gate, one accountable Contractor, and one independent Gate Owner.

## 2. Authoritative identities

- Repository: `Skyline-Gazer/Suntory`
- WP: `WP-L5-PKG`
- Gate: `GATE-L5-PKG`
- PR: #127
- Branch: `l5-pkg`
- Frozen contract: `dispatch/wp-l5-pkg-cbe-contract.md`
- Contract SHA-256: `9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418`
- Approved baseline: `9c37b6258ca350638e06474e722e28f36b4157af`
- Approved baseline tree: `f48fefab99fc55d182f12afed500eda28428445d`
- Applicable delta: `docs/wp-l5-pkg-contract-delta-r2.md`
- Failed r5 candidate: `f7517d19c601a7c9df1d746c0dcac6816b631f95`
- Failed tarball SHA-256 prefix: `5facbcab`
- Re-adjudication: `wp-l5-pkg-gate-readjudication-p06-2026-12-12-r5.json`
- Re-adjudication SHA-256 prefix: `15384999`

Resolve and verify complete authoritative digests. Truncated hashes are identification hints, not complete evidence identities.

Verify the Workspace Binding Record, candidate identity, effective Owner Decisions, runtime authorization, and existing executor state.

Before dispatch, GC must record the bounded Scope/PLAN Delta, including exact write scope, retained constraints, test plan, accountable executor, and acceptance evidence.

Preserve the frozen contract bytes and all existing approved amendments.

## 3. Preserve round 5

Preserve and archive append-only:

- Failed candidate and exact tarball.
- Original Gate receipt and superseded PASS_WITH_LIMITATIONS.
- Authoritative FAIL re-adjudication.
- GC's independent reproduction.
- D1–D7 evidence and the three accepted errata pointer corrections.

Round 5 remains FAIL. Do not erase, overwrite, or retrospectively convert its evidence into a PASS.

## 4. Bounded correction

Correct the packed theme's failure to build under the ordinary P-06 pnpm consumer procedure:

`Cannot find @takumi-rs/core-linux-x64-gnu`

during rendering of `/og/hello.png`.

Establish the actual root cause before selecting the implementation.

The repository lockfile already records `takumi-js@2.22.1`, `@takumi-rs/core@2.22.1`, and the platform-specific optional native packages.

Distinguish:

- Missing or omitted native dependency installation.
- Registry or optional-dependency resolution problems.
- Consumer dependency-version drift.
- Native-loader and module-resolution context.
- Astro/Vite SSR and prerender bundling.
- Workspace versus isolated-consumer behavior.
- Package-manager, platform, architecture, and libc differences.

Inspect the actual tarball, installed dependency graph, failing import context, and generated JavaScript.

Use the npm official Registry as required by `rules/safety.md`. Record relevant Registry, cache, optional-dependency, and resolution configuration. Preserve the original reproduction evidence if its environment differs.

Do not change the contracted consumer environment merely to obtain PASS.

Review the existing implementation, including:

- `package.json`
- `pnpm-lock.yaml`
- `scripts/build-theme-package.mjs`
- `src/pages/og/[...slug].ts`
- `src/lib/theme-dependencies.ts`
- `src/integration/theme-consumer.ts`
- Existing P-06 consumer verification tooling.

The existing `requireFromTheme()` mechanism is a relevant investigation path, not a mandated solution.

Apply the smallest correct package-side correction supported by actual evidence.

Necessary dependency-declaration, classification, package-generation, integration, native-loading, and directly affected regression-test changes are authorized within the bounded PLAN delta and retained P-04 requirements.

Necessary lockfile changes must be inspected for unintended dependency drift.

Upgrading, downgrading, or replacing dependency versions remains outside this authorization. Escalate only if demonstrably necessary.

Preserve:

- P-03 installation-script restrictions.
- P-04 dependency classification and adapter isolation.
- Approved package exports and inventory.
- Package-level `private: true`.
- Existing OG rendering behavior.
- D1–D7 corrections and retained publication semantics.
- All existing security boundaries.

No new packaging framework or unrelated refactoring.

## 5. Prohibited workarounds

Do not obtain P-06 PASS by:

- Manually installing additional consumer dependencies.
- Modifying the starter to supply dependencies that the theme must provide.
- Consumer-side overrides, package extensions, or uncontracted hoisting.
- Reusing repository node_modules, workspace links, or contaminated consumer lockfiles.
- Vendoring node_modules into the tarball.
- Introducing preinstall, install, postinstall, or prepare hooks.
- Disabling OG generation, removing routes, suppressing errors, or substituting placeholder output.
- Weakening assertions or substituting another package manager.
- Restricting supported environments without Owner approval.

The ordinary contracted consumer procedure must succeed.

## 6. TDD and implementation evidence

Dispatch one accountable Contractor in a separate authorized session.

TDD is mandatory for behavior-changing development, not an additional acceptance gate.

Establish genuine defect-specific RED against the failed r5 tarball using a clean isolated consumer.

Preserve and reuse independently reproducible existing RED evidence where its identity, assertions, and applicability are established. Demonstrate that the retained regression test detects the defect before implementation.

Record:

- Exact candidate, tree, and tarball SHA-256.
- Consumer manifest and fresh lockfile.
- Node, pnpm, OS, architecture, and libc.
- Relevant Registry and package-manager configuration.
- Resolved dependency versions and module-resolution evidence.
- Installation/build commands, exit statuses, and failure output.

Produce one corrected candidate and identified tarball.

Repeat the contracted P-06 consumer procedure under equivalent conditions.

GREEN requires successful ordinary installation and `pnpm run build`, without additional consumer remediation.

Verify that `/og/hello.png` is generated through the existing rendering behavior, is a decodable PNG, retains its existing 1200 × 630 dimensions, and is not a blank or placeholder substitute.

Preserve existing rendering and publication visibility behavior.

These are retained-behavior regression checks, not newly invented acceptance predicates.

Add durable regression coverage at the appropriate existing test layer. Prefer reuse of the actual consumer harness rather than embedding full consumer builds in static package-boundary tests.

Include appropriate positive and negative controls.

Verify applicable npm consumer and repository-native regressions.

Follow AGENTS.md, rules/quality.md, rules/safety.md, and the existing required CI policy.

## 7. Independent acceptance

Maintain the existing CBE mapping:

`WP-L5-PKG` → `GATE-L5-PKG`

Exactly one accountable Contractor and one independent Gate Owner.

Contractor-controlled native subagents do not create additional WPs or gates.

GC independently verifies material root-cause claims, evidence integrity, candidate identity, package contents, and representative consumer behavior.

GC verification is not another formal acceptance gate.

Dispatch a fresh independent Gate Owner who did not implement or repair the evaluated candidate.

Use an isolated product worktree with no modifications to the evaluated source. Perform necessary builds and consumer operations in isolated writable scratch directories.

Independently execute the complete authoritative P-01 through P-14 suite against the exact candidate, product tree, and identified tarball.

Apply all approved amendments, including Delta r2 for P-12 and P-13.

P-06 remains unchanged.

D1–D7 are not reopened as implementation work, but their applicable retained regression predicates remain mandatory.

No inherited historical PASS, partial gate acceptance, manual consumer remediation, or mandatory-condition waiver.

Verify required CI and its applicability to the exact acceptance candidate.

The Independent Gate Owner issues the authoritative Gate verdict. Any mandatory predicate failure precludes acceptance.

## 8. Runtime and failure handling

Use the latest explicitly authorized runtime applicable to each role. In the absence of a later applicable authorization, retain Contract Delta r2 §6.

Record actual execution identity.

No silent substitution, unauthorized fallback, paid API usage, paid features, or additional expenditure.

Do not duplicate active dispatches or permit overlapping writers.

Maintain HOLD for mandatory failures, missing evidence, unresolved required CI, identity mismatches, unauthorized execution, or material regressions.

Preserve failed attempts.

Correct remediable defects within the approved scope and obtain fresh independent acceptance against the resulting candidate.

Escalate only genuine contractual ambiguity, required scope expansion, dependency-version changes, authorization discrepancies, or external blockers requiring Owner action.

Do not repeat unchanged failures or manufacture PASS.

Material changes to the candidate, tarball, acceptance basis, or verification logic invalidate the corresponding evidence.

## 9. Closeout

Archive the Owner Decision, versioned PLAN delta, failed r5 records, root-cause analysis, RED/GREEN evidence, implementation receipt, candidate and tarball digests, independent Gate receipt, and CI evidence under the existing append-only `audit-and-analysis` policy.

Return one consolidated result containing:

1. Verified contract, WP, Gate, and runtime identities.
2. Failed r5 evidence and authoritative re-adjudication.
3. Established root cause and bounded correction.
4. Final candidate SHA/tree and exact tarball SHA-256.
5. Clean pnpm consumer RED/GREEN results.
6. Dependency-resolution and actual OG artifact evidence.
7. Required npm consumer and repository-native regression results.
8. Complete P-01 through P-14 dispositions.
9. Independent Gate verdict and receipt.
10. Required CI evidence.
11. Remaining findings and limitations.
12. Archive references and existing Firefly-Docs follow-up.
13. Merge-readiness recommendation.

Report `READY_FOR_OWNER_MERGE_DECISION` only if the complete independent Gate satisfies the authoritative contract, all required evidence is valid, required CI is green, and no material merge-blocking finding remains.

Otherwise report `NOT_READY` with precise blockers.

These are reporting states, not additional gates.

## 10. Final authorization boundary

Regardless of outcome:

- PR #127: HOLD.
- Merge authorization: NOT_GRANTED.
- Stage-2: LOCKED.

No unauthorized dependency-version changes, version bump, npm publication, deployment, protected-ref mutation, modification of another repository, or unrelated scope expansion.

No additional WP, Gate, governance role, approval layer, or retrospective audit.

Proceed autonomously within this authorization.

OFF-06 remains separate and unaffected.
