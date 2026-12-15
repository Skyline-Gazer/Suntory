# Independent contract review of simplify-decouple-ci

**REVISION_REQUIRED · 2026-12-15 · pre-Apply · revision 1**

Scope is [#154](https://github.com/Skyline-Gazer/Suntory/issues/154), coordinated with [#53](https://github.com/Skyline-Gazer/Suntory/issues/53). This is a planning review for Owner decision. It neither activates amendments nor issues the WP acceptance verdict. The independent assessment follows the findings below. No implementation or historical qualification was performed. The planning snapshot preserves the proposal as reviewed, including its unresolved issues.

## Evidence boundary

Planning file coordinates below are relative to [the native change](openspec/changes/simplify-decouple-ci/). Read the metadata, proposal, design, both delta specs and all 26 tasks. Product references use [846b1fe79fca6178ae8c4431265a37987e243bdd](https://github.com/Skyline-Gazer/Suntory/tree/846b1fe79fca6178ae8c4431265a37987e243bdd), tree a4bff2ba1301ee5ecc9136d1a132b0c38d77d929. The single AGENTS.md change from #162 does not affect the measured inputs. Reviewer coordination included read-only GitHub checks by the parent.

At readback #163 was open and blocked with head e0977fd68ef81902a62806fef295f1549c1cbef2 and reported base 599e1e37468e6d06ba908e3171834166ea23eec4. Its [main spec](https://github.com/Skyline-Gazer/Suntory/blob/e0977fd68ef81902a62806fef295f1549c1cbef2/openspec/specs/node-runtime-compatibility/spec.md) matched the local input, SHA-256 fabf933400bb157f7ba7a7d0ff1bb85d7a88c3641386f16a056207184a84f6ab. It was absent from the frozen product commit. Proposal lines 23–29, design line 5 and task 1.1 correctly flag reconciliation. Check the actual delivered dev blob and activation records before dispatch. Reassess changes, including workspace binding drift, without treating a local file or PR test merge as delivery.

The effective branch rules at review required quality, Astro Check for Node.js 24 and Astro Build for Node.js 24, all from integration 15368. Strict up-to-date checks were false on dev and true on main. This is a dated observation, not a settings change.

## Findings and minimum corrections

1. **Blocking · stale base and pre-merge enforcement.** Design lines 23–25, 36, 40 and 78, CI delta lines 7–20 and 33–42, tasks 3.4, 5.1 and 6.1. A successful check at base B0 can remain green after dev advances to B1. Checking the parents at run time cannot enforce freshness at integration. App identity alone cannot prove that a candidate-controlled workflow invoked the trusted classifier or required tests. Specify the trusted revision of policy, expected suite inventory and actual enforcement point. Bind current base/head, tested merge parents/tree, attempt and producer at integration. Show that a base-only advance and a workflow deleting its own guard both block progression. If current protections cannot enforce that property, report the limitation for Owner decision before cutover. Do not silently change rulesets.

2. **Blocking · revision coverage.** Design lines 23, 40 and 63–64, runtime delta lines 4–20, tasks 5.4–5.5 and 6.1. Existing build.yml lines 9–11 cancel runs by ref. Two rapid dev pushes can cancel evidence for the first required integration. A broader push scope cannot retroactively create candidate proof. Separate supersedable feedback from exact-revision qualification. Define how to preserve or recover each required run and control, with no downstream PASS until the missing side is evidenced. Exercise consecutive pushes, a scope increase, a skipped packed step and wrong-revision results. Distinguish the tested PR merge, candidate and actual integration. Define the RC checkout and linkage across every job even if dispatch runs on another ref.

3. **High · classification must be deterministic.** Design lines 25–40 and 63–64, CI delta lines 8–16, tasks 3.1–3.2. Union and NUL-safe paths are sound. Endpoint diffs alone miss an intermediate package edit reverted in the same push. Define whether that history requires full scope, as the design promises, and test it. State that absent original or resulting blobs cannot satisfy the two-regular-file shortcut, and name initial allowlisted prose, excluded fixtures and metadata paths. Show an actual body-only input eligible for one build and a similar edit that changes feed or publication behavior. Test additions, deletions, both rename directions, mixed paths, mode/type changes, unknowns and failed comparisons. Default uncertainty to full coverage and fail on untrusted identity.

4. **High · explicit predicate ownership.** Design lines 46–52 and 61–70, tasks 1.2–1.3, 4.2–4.4 and 5.1–5.6. R9 §3.1 and DEP-COMPAT v3 §5.3/P-15 correctly need prospective activation before deleting the prescribed wrapper. Name a blocking owner and actual command for each retained cheap suite, including the nine grouped at line 50. Require nonempty expected results. Preserve R9 diagnostic codes and severities, P-14 four failure conditions, P-16 NC-1 through NC-3 with restoration, P-17 override evidence and rejection of guard removal. A green wrapper alone is insufficient. For R12 require each excluded surface to have its matching eligible control (wp-l5-r12-contract.md lines 33–37, 60). One invocation is sufficient if it proves these outcomes. Preserve the distinct R8.5 XML assertion, original telemetry and revision-specific R8.3 controls. Link each replacement to the applicable activation or a documented unchanged clause.

5. **High · real security and distribution evidence.** Design lines 50, 68–70 and 76, tasks 2.3–2.4, 4.3–4.4 and 5.3. Separate inexpensive publisher tests from I4E real builds. The helper at scripts/wp-l5-i4e-attachment-locale.test.mjs lines 39–45 calls the publisher directly. Require explicit packed, both-base and non-English-default build receipts and committed captures per docs/wp-l5-i4e-contract.md lines 166–192. Pin provenance rejection, containment, quarantine, client env/config guards, escaping and font path checks to actual required results. Reconcile link checker self-tests and scanner obligations against the applicable successor contracts. See the historical [static and security inventory](https://github.com/Skyline-Gazer/Suntory/blob/285233481ccf18f98cee4d7ff76a6973a0870149/docs/specs/2026-12-06-l5-implementation-readiness/02-draft-implementation-plan.md#L122-L125). Do not revive obsolete runtime requirements.

6. **High · sequencing and rollback.** Tasks 4.4 and 5.4 require results before 5.6 removes the old batch and before 6.1 supplies actual integration. Separate pre-cutover fixture parity, candidate enforcement, authorized integration and post-merge acceptance. Require a rollback exercise before removing the old path. Design lines 86–90 should specify how restored invocations remain valid under already activated amendments. Preserve activation history, restore the stronger coverage and stop if a necessary superseding amendment is missing.

7. **Simplification and measurement.** Design lines 7–13, 36, 47–57 and 92, tasks 4.1–4.3 and 6.2. Frozen work dominated the two observed jobs. The residual estimates are arithmetic, not end-to-end validation. Count nested builds and browser case IDs, rather than only top-level commands. Keep the intentional private-rejection fixture (scripts/r8-private.test.mjs lines 14–40) separate from a successful production build. R8 browser cases are unique. Only the R12 repeat can be dropped outright after parity. Avoid two manual entry points with separate input policy, duplicate audit triggers, new report frameworks and thin wrappers around the frozen batch. One tested classifier, one authoritative manual entry and native dependencies suffice. Measure matched runs including queue and startup. Do not make 60s/180s correctness gates.

## Task coverage and authority

| Tasks | Coverage | Remaining proof |
|---|---|---|
| 1.1–1.4 | Baseline, CBE, activation, protections | Delivered #163 bytes, applicability and enforceability |
| 2.1–2.4 | Action metadata, cache behavior, offline fonts | Explicit font approval criteria and unresolved-case disposition |
| 3.1–3.4 | Scope and required results | Trusted source, negative histories, stale base and guard removal |
| 4.1–4.4 | Browser inventory, build reuse and security | Per-surface controls and post-cutover execution counts |
| 5.1–5.6 | Package, RC, R8 and deletion | Exact receipt ownership and pre/post split |
| 6.1–6.4 | Integration, performance, review and verdict | Recovery, independent evidence and correct ordering |

Proposal line 27, design line 17 and tasks 1.1, 6.3–6.4 retain exactly one WP-SIMPLIFY-DECOUPLE-CI and GATE-SIMPLIFY-DECOUPLE-CI. Keep one accountable independent Gate Owner, separate independent review and all existing gate jurisdictions. These findings can be resolved inside the existing plan. Await Owner approval. No second gate or Apply authorization is implied.

## Reconciliation of the independent findings

**Blocking omission confirmed.** The prior findings on predicate ownership also require restoring the full P-01 through P-26 list. The [active table](https://github.com/Skyline-Gazer/Suntory/blob/846b1fe79fca6178ae8c4431265a37987e243bdd/docs/wp-l5-dep-compat-contract-v3.md#L332-L383) expressly includes P-18 through P-26. These cover range justification, regressions, suite reuse, conditional Family B evidence, frozen limitations, write scope, baseline, R9 separation and capacity. Tasks 1.2, 5.2 and 6.3 must account for evidence beyond the test file.

**Routing conflict confirmed.** src/config/siteConfig.ts line 353 selects full feeds. src/pages/rss.xml.ts lines 12–25 and src/utils/feed-utils.ts lines 248–301 consume rendered body content. Unchanged frontmatter cannot prove feed independence. Require an explicit applicable comparison or an approved narrower R8.5 clause. Prove that a real routine class remains.

**Interpretation for Owner review.** Account for tests/wp-l5-i4c.playwright.config.ts and its two specs, I4D and the separately exposed ML1 packed suite in the applicable inventory. Do not automatically expand the daily browser path. R12 outcome 7 does not prescribe a separate grep run. Document equivalent controls or activate a delta where semantics actually change. No new amendment is needed solely because the invocation count changes. Prove effective read-only permissions rather than inferring actual grants from an omitted permissions block. Keep any isolated generator diagnosis distinct from the required full offline production proof. Treat the reviewer's wording concern at design line 25 as a request to clarify complete checkout versus complete comparison. No change has been made to the reviewed bytes.

## Independent reviewer submission

Routing group `group/free-deepseek` (FREE_DeepSeek-V4.1). The independent reviewer had no implementation or acceptance role. The complete submission follows with Markdown trailing spaces normalized.

---

# Independent pre-Apply contract review for #154

**Recommendation: REVISION_REQUIRED**

This is an independent pre-Apply contract review recommendation. Gate adjudication remains with the accountable Gate Owner. No files were changed, no GitHub writes were made, no tests or qualification runs were executed, and no delegation occurred.

**Independence and inputs**

Independence is confirmed. CodeGraph was checked first because `.codegraph/` is present, then the relevant files were read directly. I read all current `openspec/changes/simplify-decouple-ci/{proposal.md,design.md,tasks.md,specs/ci-qualification/spec.md,specs/node-runtime-compatibility/spec.md}`, the main `openspec/specs/node-runtime-compatibility/spec.md`, the relevant workflows, contracts, activation records, and supporting scripts.

Local read-only inspection shows `e0977fd6` with parent `599e1e37` and local `dev` two commits behind `origin/dev`. This is consistent with the #163 relationship disclosed in `design.md:5`. Live GitHub readback remains with the parent.

## Findings requiring correction

1. **DEP-COMPAT scope is narrowed incorrectly.**
   `design.md:66` and `tasks.md:52` say to retain and verify `P-01 through P-17`. `docs/wp-l5-dep-compat-contract-v3.md:332-365` makes `P-01` through `P-26` mandatory, and `docs/wp-l5-dep-compat-contract-v3.md:367-383` requires the full Gate criteria and acceptance. `docs/contract-activation-dep-compat-2026-12-14.md:19-29` also records five binding P-17 duties. `scripts/wp-l5-dep-compat.test.mjs` covers only a subset, including P-04, P-05, P-10 through P-14, and P-16, with no P-17 through P-26 coverage.

   **Correction.** Replace the `P-01 through P-17` wording with `P-01 through P-26`, map every predicate to CI or independent Gate evidence, and carry all five P-17 activation duties into tasks 1.2, 5.2, and 6.3.

2. **Prospective amendment coverage is incomplete.**
   `design.md:59-70` presents draft clauses for R8, R9, DEP-COMPAT, R12, R7/I4A-E/ML1, PKG/performance, and Node/quality/safety. `tasks.md:25` only requires versioned R8, R9, and DEP-COMPAT deltas. The R12 outcome-7 replacement at `design.md:67` has no versioned delta or activation record. `docs/wp-l5-r12-contract-delta-v1.1.md:21-46` only adds write-scope entries. There is also no explicit security amendment or “no security amendment required” determination in `design.md:63-70`.

   **Correction.** Classify every clause in `design.md:63-70` as unchanged or requiring a versioned delta. Add every required delta and activation record to task 1.3. Provide exact R12 outcome-7 text and an explicit security position.

3. **I4C, I4D, and ML1 retention is promised but not wired into the proposed union.**
   `design.md:68` promises retention of I4C Pagefind, panzoom, and request deduplication, I4D email, Bilibili, and LQIP behavior, and ML1. However, `playwright.config.ts:7-30` registers only `features`, `wp-l5-i4a`, and `wp-l5-i4b`. Existing I4C browser specs are unregistered. `build.yml:209-246` omits I4C and I4D Node checks and ML1 built-artifact checks. `package.json:36` does not include `scripts/wp-l5-ml1-built-artifact.test.mjs` in `test:wp-l5-ml1`, while `package.json:37` exposes it separately and `build.yml` does not run `test:wp-l5-ml1-packed`.

   **Correction.** Inventory every applicable I4C, I4D, and ML1 suite, wire the browser projects and Node or packed checks into the union and qualification workflow, and reconcile the 60+5 browser inventory against the retained cases.

4. **R8.5 two-build evidence conflicts with the one-build routine path.**
   `design.md:64` requires `R8_COMPARE` for feed generation, date, visibility, route, locale, determinism, and build-input changes. Body-only post edits change feed content through `src/pages/rss.xml.ts:12-25`, `src/pages/atom.xml.ts:10-21`, and `src/utils/feed-utils.ts:248-301`, so they appear to trigger R8.5. Yet `specs/ci-qualification/spec.md:22-23` and `design.md:30` require routine product changes to execute one production build, while `tasks.md:55` says to share a valid consecutive pair across R8_COMPARE and budget measurements.

   **Correction.** Define the exact R8.5 applicability boundary and either classify feed-affecting body edits as qualifying, permitting the two-build comparison, or authorize a specific paired-evidence mechanism that preserves the one-build routine constraint. Keep `clock_leaks` and `clockLeakCount` semantics separate and verbatim per `docs/wp-l5-r8-contract-delta-v1.2.md:17-26`.

5. **Classifier task coverage misses required edge cases.**
   `design.md:25` requires the union of PR merge-base-to-head and base-to-actual-tested-merge-tree, verification of merge parents and current base and head, push before-to-after including intervening commits, NUL-delimited names, disabled rename detection, mode and type changes, symlinks, submodules, missing history, zero-before, truncation, empty comparisons, unknown paths as full scope, candidate non-self-exemption, and full qualification for workflow, policy, and test changes. `tasks.md:37-38` cover only a subset. `design.md:25` also contains the unclear literal `checkout`.

   **Correction.** Expand tasks 3.1 and 3.2 with controls for every listed condition, including actual tested merge-tree and push identity, both sides of renames, zero-before and truncated history, mode, type, symlink, and submodule changes, base-policy evaluation, and candidate non-self-exemption. Replace `checkout` with the intended term, likely `comparison`.

6. **Premerge and postmerge identity rules are not explicit enough in the task plan.**
   `design.md:5` says no synthetic merge counts as integration. `design.md:40`, `design.md:63`, and `specs/node-runtime-compatibility/spec.md:3-20` require separate candidate and integrated-dev evidence bound to exact revisions. `tasks.md:37`, `tasks.md:54`, and `tasks.md:60` do not explicitly state that premerge evidence is provisional, bound to the exact tested merge tree, unable to substitute for postmerge integrated-dev evidence, and that synthetic merges never count.

   **Correction.** Make these identity and no-substitution rules explicit in tasks 3.1, 3.2, 5.4, and 6.1 and in the acceptance evidence schema.

7. **Offline font validation and performance preservation need explicit task controls.**
   `design.md:76` requires offline root and packed builds after installation, separate accounting for GitHub card, cover, and other generator fetches, and no silent fallback or retry-as-success. `package.json:14` invokes `scripts/generate-github-card-data.ts` and `scripts/generate-vndb-covers.ts`. `src/config/siteConfig.ts:29` defaults `vndb` to false, yet the build script still invokes the generator. `tasks.md:33` only says to test with outbound traffic blocked. Also, `design.md:69` preserves the fingerprint check, ICR-OD-08=C, OUT-0425/0426, `SUNTORY_BUILD_INSTANT`, and blocking versus telemetry status. `build.yml:94-151` implements the fingerprint pre-check, and `scripts/perf-budget-gate.mjs:342-365` and `scripts/perf-budget-gate.mjs:409-461` implement registered-debt and telemetry behavior, but tasks 4.3, 5.5, and 5.6 do not explicitly require retaining them.

   **Correction.** Specify a deterministic stub or disable policy for external generators in the offline font test, name the exact notice and provenance updates such as `docs/asset-provenance.md` and any shipped `NOTICE`, and add explicit verification of the fingerprint pre-check, `SUNTORY_BUILD_INSTANT`, registered-debt exemptions, and telemetry and enforcement modes.

8. **Producer continuity is directionally sound but has a permissions gap.**
   `design.md:36`, `design.md:46`, and `design.md:70` preserve the three trusted producers and the three app-15368 contexts. `tasks.md:23`, `tasks.md:40`, and `tasks.md:60` verify identities and protections. However, `biome.yml:9-20` has no explicit `permissions: contents: read` block, while `design.md:23` requires read-only permissions and `build.yml:13-14` includes one.

   **Correction.** Add `permissions: contents: read` to `biome.yml` and explicitly require no new required context in tasks 5.1 and 6.1.

## Evaluation of the remaining requested axes

- **Mixed, unknown, rename, and deletion behavior.** `specs/ci-qualification/spec.md:8` and `specs/ci-qualification/spec.md:14-16`, together with `design.md:25` and `design.md:34`, require union classification, both sides of moves, unknown scope as full coverage, deleted package inputs broadening coverage, and failure on unverifiable identity. Tasks 3.1 and 3.2 cover the basic cases but need the expanded controls in finding 5.

- **Mandatory premerge and postmerge identity.** `specs/node-runtime-compatibility/spec.md:3-20` and `openspec/specs/node-runtime-compatibility/spec.md:31-40` require genuine Node 24 packed-step success separately at candidate and integrated dev revisions, with exact revision, run attempt, runtime, packed inputs, assertions, and step binding. They reject green jobs, skipped steps, ordinary site output, unrelated SHAs, Node 22 results, and incomplete evidence. The design aligns with this, but task wording needs the explicit no-substitution language in finding 6.

- **Producer continuity.** The design preserves the three producers, app 15368 contexts, and branch protections. The needed corrections are the `biome.yml` permissions and explicit no-new-required-context assertions in finding 8.

- **R8, R9, R12, DEP-COMPAT, and security amendments.** R8 has the two-build conflict in finding 4. R9’s native qualification dependency and clean install, upgrade, rollback, and distinct identity requirements align with `design.md:65` and `tasks.md:52`, but task 5.2 should explicitly preserve the prohibition on CI environment tricks that disable consumer E2E and the integrity fallback and user-data controls from `design.md:65`. R12 needs the outcome-7 delta in finding 2. DEP-COMPAT needs P-01 through P-26 in finding 1. Security needs an explicit amendment or no-change determination and the `biome.yml` permissions in findings 2 and 8.

- **Actual simplification.** The claimed redundancy is real. `build.yml:186-316` contains the 15-call `run_package_tests` batch at `build.yml:209-246`, the `/blog/` rebuild at `build.yml:248-255`, and the root build, determinism probe, and rebuild at `build.yml:275-315`. There is also an R12 grep rerun at `build.yml:180-181`, a separate R8 config at `build.yml:183-184`, and a final R8 rebuild at `build.yml:317-322`. Retiring these is genuine simplification consistent with `proposal.md:5`, `proposal.md:11`, and `design.md:7-13`, `design.md:46-52`. It becomes contract-ready only after the missing coverage above is wired, because deleting the frozen batch otherwise drops obligations.

- **Migration rollback and #163.** `design.md:5` and `proposal.md:29` disclose #163 and require reconciliation before Apply. Tasks 1.1, 1.3, 6.1, and 6.3 and the migration plan at `design.md:86-90` cover reconciliation, isolated rollback, restored coverage, and preserving failed receipts and activated history. One gap remains. There is no explicit merge-order or rollback rule for the #163 OpenSpec baseline itself if #163 lands with changed bytes or is reverted separately. Add a task to capture #163’s exact SHA, tree, and digest at Apply start, require reconciliation before applying the node spec delta, and define separate rollback of #163 OpenSpec changes from product, font, cache, and qualification reverts.

## All 26 tasks coverage

There are 26 checkboxes. Coverage is broad, but the following gaps must be closed.

- **1.1-1.4.** Expand task 1.3 beyond R8, R9, and DEP-COMPAT. Add explicit #163 baseline merge and rollback handling.
- **2.1-2.4.** Add the offline generator fetch policy and exact notice and provenance update paths.
- **3.1-3.4.** Expand classifier controls, clarify premerge evidence identity, and add biome permissions and no-new-context checks.
- **4.1-4.4.** Wire I4C, I4D, and ML1 suites, reconcile the 60+5 browser inventory, and explicitly preserve fingerprint and telemetry controls.
- **5.1-5.6.** Correct DEP-COMPAT to P-01 through P-26, resolve the R8.5 one-build conflict, add the R12 delta, and make candidate versus integrated-dev no-substitution explicit.
- **6.1-6.4.** Make the synthetic-merge prohibition and postmerge evidence explicit, and add the #163 OpenSpec rollback check.

## Minimal correction set

1. Replace `P-01 through P-17` with `P-01 through P-26` and map all 26 predicates plus the five P-17 duties.
2. Complete the amendment inventory for every clause in `design.md:63-70`, including R12 outcome 7 and an explicit security position.
3. Wire I4C, I4D, and ML1 coverage and reconcile the 60+5 browser inventory.
4. Resolve R8.5 two-build applicability against the one-build routine constraint.
5. Expand tasks 3.1 and 3.2 for every classifier edge case and fix the `design.md:25` typo.
6. Add explicit candidate-versus-integrated-dev identity and no-synthetic-merge rules to tasks 3.1, 5.4, and 6.1.
7. Add the offline generator stub or disable policy, exact notice updates, fingerprint and telemetry retention checks, `biome.yml` read-only permissions, and #163 OpenSpec rollback and reconciliation.

No local contract evidence makes this BLOCKED. The identified defects are actionable contract and task corrections. Gate adjudication and live GitHub readback remain with the authorized parent and Gate Owner.
