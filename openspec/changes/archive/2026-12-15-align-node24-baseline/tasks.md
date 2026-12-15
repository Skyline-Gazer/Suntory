# Align Node 24 baseline implementation plan

> **For agentic workers:** After explicit authorization use Superpowers executing-plans or subagent-driven-development task by task.

**Goal:** Qualify one consistent Node 24 support boundary under #21.

**Architecture:** Keep existing CI producers. Exercise the runtime policy with Node tests and inspect real packed consumers and effective protections.

**Tech stack:** Node 24, pnpm 12.23.0, npm, Astro 7.4.14, GitHub Actions.

**Spec:** [Runtime delta](specs/node-runtime-compatibility/spec.md) and [design](design.md).

## Global Constraints

Node 24 only. No dependency churn, Node 22 replay, CI restructuring, release actions or lifecycle advancement. R8 v1.5 was activated prospectively in 490a73be. Integration requires all Owner conditions to pass. The approved main-only removal is conditional on §3 during authorized Apply. Keep all new tests and consumer qualification outside daily CI.

## Review Focus

Watch for an unproved minimum, localized setup drift, a different PR merge tree, a root-only R8 result and a substituted check producer. Exercise each below.

## 1. Establish authority and prospective scope

- [x] 1.1 Before implementation dispatch, verify the Project Owner has named one independent Gate Owner and a distinct reviewer. Neither may implement this candidate. Check separation from the implementer and ruleset operator. Run the repository workspace binding verifier per its documented inputs and stop on missing or mismatched evidence.
- [x] 1.2 Compare `sha256sum docs/wp-l5-r8-contract-delta-v1.4.md docs/wp-l5-r9-contract-delta-v1.2.md docs/wp-l5-dep-compat-contract-v3.md` to both 2026-12-14 activation records. Resolve any drift before relying on them.
- [x] 1.3 Prepare `docs/wp-l5-r8-contract-delta-v1.5.md` from the design clause and obtain approved-byte activation through the existing contract mechanism. Verify its digest, prospective effective point and unchanged historical files. Reject a draft that changes another predicate or gate.

## 2. Qualify the package and starter boundary

- [x] 2.0 Derive the earliest eligible stable Node 24 release using the design’s constraint intersection. Verify resolved package metadata against `pnpm-lock.yaml`, both manifests, tool versions and required APIs. Cite the limiting requirements and exclusions in existing evidence. Hold if the boundary is unknown.

- [x] 2.1 Add `scripts/node-runtime.test.mjs` using node:test. In a local test helper `assertRuntimePolicy(inputs)` check the actual runtime, root and starter engines, both bundler targets, operational guides and workflow selections. Run `node --test scripts/node-runtime.test.mjs` and confirm RED identifies the missing starter engines and stale guidance.
- [x] 2.2 Exercise isolated input copies with `assert.throws(() => assertRuntimePolicy(bad), error => error.message.includes(surface))` using each actual file name or runtime as the matcher. Cover missing or conflicting floors, an unjustified ceiling, synthetic 22/23 and below-floor versions, stale translations, a changed target and a second matrix leg. Confirm the valid lower-bound-only fixture passes and each mutation fails independently. A synthetic 25.x satisfies the engine floor but must fail official CI qualification.
- [x] 2.3 Prepare bounded qualification at the derived minimum and current 24.x with the pinned toolchain. Reuse matching evidence and execute only uncovered cells against the aligned candidate in 2.6. Use the existing DevBox install entry point for repository setup. Verify `pnpm build:package` and `SUNTORY_R9_CONSUMER_E2E=1 node --test --test-name-pattern=R9-02 scripts/package-boundary.test.mjs` (two clean npm/pnpm passes at both bases, no skips). Record exact versions and exit statuses. Follow the design stop condition on an incompatible floor.
- [x] 2.4 Set the same lower-bound-only candidate range in `package.json` and `starter/package.json`. Inspect the existing R9-05 tarball’s `package/package.json` in bounded qualification and assert its engines match the root. Reject a mismatched fixture without adding routine work. Verify with `node --test --test-name-pattern=R9-05 scripts/package-boundary.test.mjs` and require a nonzero executed test count.
- [x] 2.5 Align `README.md`, `README.en.md`, `CONTRIBUTING.md`, `docs/README.{ja,ko,zh-TW}.md`, `docs/{architecture,ci,code-groups,consumer-install}.md` and both setup examples in `src/content/posts/code-examples.md`. Verify localized parity and `pnpm check:links` success. Inspect remaining Node 22 mentions for historical or upstream scope.
- [x] 2.6 Run the runtime test only in bounded qualification. Compare `.github/workflows/build.yml` and the other daily workflows against the baseline. Confirm `node --test scripts/node-runtime.test.mjs` is green, both `node24` targets and existing 24-only jobs remain intact and no daily steps, installs, builds, matrix legs, triggers or contexts were added or changed. Complete 2.3 on the final packed candidate and record the minimum only after all applicable cells pass.

## 3. Verify protected contexts

- [x] 3.1 Read both `repos/Skyline-Gazer/Suntory/rules/branches/{dev,main}` endpoints and full `rulesets/{28984153,28763396}` via GET. Compare an offline removal diff with the design allowlist. Reject simulated loss of quality, a changed integration ID, weakened strictness or any dev change.
- [x] 3.2 Verify the three retained providers against applicable PR check runs and exact tested SHA. Use authorized positive and deliberately broken PR evidence. Confirm failure blocks progression and stale, absent or skipped checks cannot qualify. Stop on insufficient evidence.
- [x] 3.3 Only during authorized Apply after 3.1–3.2 pass, verify operator access and refresh the snapshot. Abort on drift. Remove only `Astro Check for Node.js 22` and `Astro Build for Node.js 22` from main ruleset 28763396 under the Owner’s conditional approval. Independently repeat 3.1 and 3.2 against live state. Require the exact allowed diff and no obsolete waiting contexts. Follow design rollback on drift.

## 4. Independent integration verification

- [x] 4.1 For the candidate and separately authorized integrated dev SHA, verify the named packed step through `gh run view <run-id> --job <job-id> --log` and Actions metadata. Match all design evidence fields. Reject sample substitutions of root-only output, retired runtime, skip, stale SHA or an unrelated attempt. Record missing evidence as UNVERIFIED.
- [x] 4.2 Where applicable observations are missing, obtain targeted Node 24 execution of `TMPDIR="$(mktemp -d)" R8_KEEP_WORK=1 bash scripts/r8-packed-test.sh` at the affected prospective revision. Require genuine packed R8.3 success in the identified CI step. Confirm a wrong canonical in `posts/hello/index.html` and a foreign URN in `ja/rss.xml` separately against disposable copies using `R8_PACKED_DIST` and `node --test scripts/r8-publication.test.mjs`. Require the intended assertion failure for each mutation and green unmodified output. Preserve commands, exits and original evidence. Dispose of retained scratch data under workspace policy.
- [x] 4.3 Independent review checks the actual diff, runtime results, protections and R8 applicability against every delta scenario. Verify #154/#53 handoff measurements against the linked jobs and absence of CI restructuring. Reference existing gate dispositions in the authorized #21/PR record.
- [x] 4.4 The designated Gate Owner issues one verdict. Require all mandatory observations and independent support for PASS. Keep FAIL or UNVERIFIED open for correction within this gate and preserve the existing R8 gate's separate jurisdiction.
