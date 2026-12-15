# Simplify and decouple CI implementation plan

> **For agentic workers:** After explicit Apply authorization, use Superpowers executing-plans. Track work here.

**Goal:** Remove redundant execution while preserving mandatory evidence for #154 and the existing #53 browser coverage.

**Architecture:** Keep the three trusted producers. Use native job dependencies, conservative scope outputs, one routine site and independent qualification.

**Tech Stack:** Node 24, pnpm 12.23.0, Astro, node:test, Playwright Chromium and GitHub Actions.

**Spec:** [CI](specs/ci-qualification/spec.md), [runtime delta](specs/node-runtime-compatibility/spec.md) and [design](design.md).

## Global Constraints

One WP and one acceptance gate. No bypass, release, deployment, main promotion, lifecycle advancement or #158 change. Use markd3ng and 219239532+markd3ng@users.noreply.github.com for subsequent local commits. Keep each independently verified change in a focused Conventional Commit. Delegate only through group/free-deepseek if available under the approved routing constraints. Preserve original receipts. Use isolated fixtures for controls. For behavior changes record the intended failing assertion before correction, then targeted green evidence. Do not manufacture RED for existing behavior.

## Review Focus

Watch for renamed package files hidden in docs, silent success from skipped dependencies, lost browser projects, root outputs substituted for packed ones and warm caches hiding network access. Each has a control below.

## 1. Establish the applicable contract

- [ ] 1.1 Confirm the Owner-appointed independent Gate Owner and separate reviewer, role separation and existing gate identities. Compare git ls-remote origin refs/heads/dev, #162 and #163 to the design. Verify the accepted capability digest and reconcile drift before dispatch. Run node scripts/verify-workspace-binding.mjs with the documented worktree and applicable readiness inputs. Stop on mismatches.
- [ ] 1.2 Read the activation records and referenced contract revisions in design.md. Compare approved digests with sha256sum. Match every build.yml invocation, browser ID and inherited obligation to a retained assertion or authorized exclusion in the #154 review. Resolve external dispatch clauses before altering coverage.
- [ ] 1.3 Prepare versioned prospective R8, R9 and DEP-COMPAT deltas under docs/ using the design clauses. Include any additional confirmed cadence or invocation conflict. Obtain exact-byte approval and separate activation records before affected cutovers. Verify the old contracts, historical evidence and gate IDs are unchanged with git diff and digest comparison.
- [ ] 1.4 Capture read-only effective branch requirements and trusted producer identities for dev and main. Verify the three expected names and app 15368. Record matched baseline samples using Actions job and step metadata per design. Reuse accepted receipts and label unavailable measurements.

## 2. Qualify inputs independently

- [ ] 2.1 Reproduce the cache warning from retained job 152370571723 annotations. Resolve actions/cache v6.1.0 and verify upstream action.yml at 55cc8345863c7cc4c66a329aec7e433d2d1c52a9. Check all workflow uses including composite children and runner support. Stop on tag drift or unsupported dependencies.
- [ ] 2.2 Replace the affected build.yml pin and any other confirmed Node 20 actions with reviewed Node 24 full SHAs. Compare action inputs and permissions. On actual affected runs verify cold miss, prefix restore, save, read-only and stale cases. Require no suppressed warnings, no stale output and no Node 20 annotation. Do not invoke deployment.
- [ ] 2.3 Capture license, transfer and package sizes, actual fonts, glyphs and desktop/mobile comparisons for the three configured families. Demonstrate the clean-cache post-install offline failure with network attribution. Compare approved exact npm package files against the required weights and subsets before changing dependencies.
- [ ] 2.4 If qualified, update only relevant package.json dependencies, pnpm-lock.yaml, src/config/fontConfig.ts, astro.config.mjs and needed asset notices. Test pnpm build and packed starter builds at both bases after installation with outbound traffic blocked. Require local font requests only, no missing glyphs or unapproved visual/byte regressions. Remove one font in a disposable copy and require a detectable failure. Preserve the original source on unresolved licensing or feasibility.

## 3. Prove routing and required reporting

- [ ] 3.1 Add table-driven tests in scripts/ci-scope.test.mjs over temporary Git histories. Cover AGENTS.md, ordinary prose, shipped README, demo content, changed frontmatter, package-only, mixed, deleted, renamed, unusual names, workflow edits, missing before, unknown paths and RC selection. Verify node --test scripts/ci-scope.test.mjs exposes incorrect exclusions.
- [ ] 3.2 Implement the smallest path comparison helper in scripts/ci-scope.mjs consumed by build.yml. Emit only validated scope and reason outputs. Verify the suite, including NUL-safe comparisons, no user-supplied shell evaluation, full fallback and failure on unverified identity. Do not introduce a routing service or policy engine.
- [ ] 3.3 Extend scripts/node-runtime.test.mjs with failing local-call, missing setup, wrong runtime and altered matrix fixtures. Resolve only known local callees, check actual runtime jobs and retain all existing drift controls. Verify node --test scripts/node-runtime.test.mjs in bounded qualification.
- [ ] 3.4 Wire the scope output and required result checks in build.yml, preserving biome.yml coverage. Verify asset-provenance.yml consumers before consolidating audit and its PNG control. Keep the old mandatory path authoritative until parity. In controlled PRs require explicit NOT APPLICABLE reasons, and reject failed scope, missing audit, cancelled needs, wrong app, stale head or falsely successful empty results.

## 4. Reuse production and browser output

- [ ] 4.1 Record pnpm exec playwright test --list and the separate -c scripts/r8-playwright.config.mjs --list inventory. Compare project, browser, fixture and title identities to the measured 60 + 5. Demonstrate R12 duplication and detect a deliberately omitted R8 case.
- [ ] 4.2 Register R8 in playwright.config.ts, remove redundant R12 and R8 invocations from build.yml and retire scripts/r8-playwright.config.mjs after reference checks. Verify the union once with one preview and no CI acceptance retries. Require all expected cases, individual R12 outcomes, machine-readable results, retained sanitized traces and screenshots. Reject duplicate IDs, missing projects, zero tests and flaky passes.
- [ ] 4.3 Bind one pnpm build output to existing root checks and preview. Verify build command count, matching dist inventory before and after tests and unchanged Pagefind, discovery, locale and disabled-feature behavior. Exercise private rejection, hidden and eligible fixtures, quarantine, security regressions and broken navigation. Require each negative to fail its intended assertion.
- [ ] 4.4 Preserve the asset rejection and run pnpm check:links, pnpm test:security, pnpm astro check, pnpm type-check and Biome on their applicable paths. Confirm documentation uses no site or browser and routine product uses one site, no frozen batch and no duplicate cases.

## 5. Separate qualification and delete redundant work

- [ ] 5.1 Add .github/workflows/qualification.yml for read-only native calls and manual immutable candidates, with the complete RC entry in build.yml. Test removed invocation, missing file, skipped suite, mismatched artifact, partial RC and wrong SHA controls. Require Build failure on every mandatory gap before removing run_package_tests.
- [ ] 5.2 Verify scripts/package-boundary.test.mjs and scripts/content-publication-consistency.test.mjs under real CI. Check R9 inventory, npm/pnpm clean installs at / and /blog/, distinct prior/next identity, upgrade and rollback hashes and diagnostics. Verify scripts/wp-l5-dep-compat.test.mjs P-01 through P-17 with strict peers, MDX and negative controls. Reject suppression or skipped consumers.
- [ ] 5.3 Verify scripts/base-path.test.mjs, scripts/llms-exports.test.mjs and scripts/wp-l5-i4e-attachment-locale.test.mjs against the distinct outputs in the design. Check both bases, non-English default, physical attachment locations, containment, locale separation and genuine packing. Record why each remaining build is distinct.
- [ ] 5.4 On applicable candidate and integrated revisions verify the named bash scripts/r8-packed-test.sh CI step, tarball digest and positive counts. In disposable copies use R8_PACKED_DIST with node --test scripts/r8-publication.test.mjs. Require wrong canonical and foreign URN to fail R8.3 and R8.1 respectively. Reject root-only substitution.
- [ ] 5.5 Share a valid consecutive pair across R8_COMPARE and budget measurements. Verify identical feed inventories and separate clockLeakCount semantics. Inject wall-clock drift and a doubled prefix, require intended failures, and verify telemetry thresholds and enforcement modes are unchanged.
- [ ] 5.6 Remove duplicate diagnostics, dist restoration, redundant rebuilds and the frozen batch only after approved replacement evidence. Compare the design mapping with actual commands and counts. Update docs/ci.md and affected consumer guidance. Verify pnpm check:links and git diff --check.

## 6. Independent acceptance

- [ ] 6.1 Use authorized positive and negative PRs and separately authorized integrated evidence to verify actual head/base, tested tree, push identity, required checks, no waiting contexts and unchanged protections. Confirm the independent complete non-publishing RC path. Exercise rollback in isolation and prove restored coverage.
- [ ] 6.2 Report comparable docs, routine and package observations per design, including queue, cache state, sample counts, latency, retries and execution counts. Explain misses against 60s and 180s. Enforce correctness and counts independently of elapsed time.
- [ ] 6.3 Independent reviewer reconciles raw evidence against every scenario and mapped contract, including #53 coverage and exclusions. Verify openspec validate simplify-decouple-ci --strict and record unresolved gaps under #154.
- [ ] 6.4 Accountable Gate Owner issues the sole WP verdict with PASS, FAIL or UNVERIFIED per predicate and separate applicability reasons. Require complete independent support for PASS. Keep unresolved work under the same gate.
