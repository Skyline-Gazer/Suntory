# Deliverable 3 — Revised Work-Package Specification (All 33 Work Packages, 14 Mandatory Fields)

> Provenance: Recovered verbatim from `THEB-26` Run 1 (`01a23462-23d4-72dc-991f-6b419306ef33`, comment `01a23476-ade2-76cf-acc9-45d443ca355c`, attachment `01a23476-a945-71e1-8c84-208750d0eb31`). Authorization: `PLANNING_ONLY` — does not authorize engineering execution.

## 3. Deliverable 3 — Revised Work-Package Specification (All 14 Required Fields)

All **33** proposed Round 2 work packages across 8 waves (`W0–W7`), with **100% mutually exclusive file ownership** verified against the 39 actual files of `poc/shared-poc/theme/`, are fully specified with all 14 mandatory fields (`id`, `engineering_objective`, `github_issue_and_authority_refs`, `input_baseline_sha`, `prerequisites` with `hard|conditional|informational`, `allowed_modification_scope`, `forbidden_modification_scope`, `expected_artifacts`, `acceptance_criteria`, `negative_tests`, `evidence_requirements`, `recommended_executor_capability`, `independent_reviewer_requirements`, `recovery_checkpoint_requirements`) in the companion machine-readable JSON artifact `b2-p1-proposed-execution-dag.json`.

### Summary Index of Proposed Work Packages (Zero-Overlap Ownership)

| Wave | Stable ID | Track | Hard / Conditional Prerequisites | Exclusive Code / Branch Ownership |
|---|---|---|---|---|
| **W0** | `B2-W0-ERRATA` | Governance | `hard`: Owner P1 approval + lineage/URN rulings | `task-dispatch`: `dispatch/<ts>/**` |
| **W0** | `B2-W0-TOOLCHAIN` | Infrastructure | `hard`: Owner Bootstrap auth; `info`: `B2-W0-ERRATA` | `chore/r2-poc-toolchain`: `poc/shared-poc/toolchain/**` |
| **W0** | `B2-W0-PERF-BASE` | Research | `hard`: Owner Bootstrap auth; `info`: `B2-W0-ERRATA` | `research/r2-perf-benchmark`: `evidence/r2-perf-benchmark/**` |
| **W0** | `B2-W0-GM-POC` | Platform Qual | `hard`: Owner sandbox issue approval | 1 sandbox GH+Multica issue + `evidence/r2-q-gm-poc` |
| **W0** | `B2-W0-FAULT-POC` | Platform Qual | `hard`: Owner sandbox approval | 1 sandbox Multica issue + `sandbox/r2-fault-injection-poc` |
| **W1** | `B2-W1-CONFIG-DIAG-SEC` | Remediation | `hard`: `B2-W0-ERRATA` | `src/config.js`, `src/config.d.ts`, `bin/cli.mjs`, `src/server-boundary.js`, `c2/overrides/src/config.*` |
| **W1** | `B2-W1-TAX-ID-LEGACY` | Remediation | `hard`: `B2-W0-ERRATA` | `src/taxonomy.js`, `src/content-tree.js`, `src/identity.js`, `src/collections.*`, `src/legacy.js` |
| **W1** | `B2-W1-ATTACH-CONTAIN` | Remediation | `hard`: `B2-W0-ERRATA` | `src/attachments.js` (new standalone module; `ICR-OD-05 = A`) |
| **W1** | `B2-W1-SURFACES-FEEDS-INDEX` | Remediation | `hard`: `B2-W0-ERRATA` | `src/publication.js`, `src/paths.js`, `src/respond.js`, `src/data.js`, `src/views/**`, `src/routes/*/index-export*`, `c2/overrides/src/respond.js` |
| **W1** | `B2-W1-PAGEFIND` | Remediation | `hard`: `B2-W0-ERRATA` | `src/search-pagefind.js` (new standalone module) |
| **W2** | `B2-W2-CANDIDATE-INTEGRATE` | Integration | `hard`: all 5 W1 WPs reviewed PASS | `index.js`, `index.d.ts`, `package.json`, `README.md`, `c2/overrides/package.json`, `scripts/build-qpkg-poc7/8.sh`, `artifacts/*-poc.[78].tgz` |
| **W3** | `B2-W3-QPKG-QUAL` | Qualification | `hard`: `B2-W2-CANDIDATE-INTEGRATE`, `B2-W0-TOOLCHAIN` (+ Owner Freeze Gate) | `qualification/r2-qpkg-poc7`: `docs/evidence/r2-qpkg-poc7/**` |
| **W4** | `B2-W4-SP01` .. `B2-W4-SP12` (12 parallel gates) | Shared PoC Gates | `hard`: `B2-W3-QPKG-QUAL` (Owner Freeze) + `B2-W0-TOOLCHAIN` (`poc.8` gates `SP-08` ONLY; **ZERO global Canary barrier**) | 12 isolated branches `r2/sp-01-poc` .. `r2/sp-12-poc`, `evidence/r2-sp-*/**` |
| **W4** | `B2-W4-C3-ROUTERS` | Router Exp (`ICR-OD-10 = B`) | `hard`: `B2-W0-ERRATA` (binding freeze) + `B2-W3-QPKG-QUAL` + `B2-W0-TOOLCHAIN` | `r2/c3-four-routers`: `poc/shared-poc/router-variants/{a,b,c,d}/**`, `evidence/r2-c3-routers/**` |
| **W5** | `B2-W5-SP07-INCR` | Incremental Exp (`AUTH-05`) | `hard`: `B2-W4-SP07-BASE` (`gate_verdict == PASS`, E060 non-bypassable) | `r2/sp-07-incr`: `evidence/r2-sp-07-incr/**` |
| **W5** | `B2-W5-OD10-BRIEF` | Decision Brief | `hard`: `B2-W4-C3-ROUTERS` (`evidence_accepted == true`) | Multica brief + GH `#15` checkpoint |
| **W5** | `B2-W5-PERF-PROPOSAL` | Research Brief | `hard`: `B2-W0-PERF-BASE`, `B2-W4-SP11`, `B2-W4-C3-ROUTERS` | `research/r2-perf-benchmark`: `docs/analysis/r2-performance-budget-proposal.md` |
| **W6** | `B2-W6-OD08-BRIEF` | Decision Brief | `hard`: `B2-W5-SP07-INCR` (`evidence_accepted == true`) | Multica brief + GH `#15` checkpoint |
| **W6** | `B2-W6-SP09-FINAL` | Final Gate | `hard`: Owner `ICR-OD-10` ruling + `B2-W4-SP09-BASE`; `conditional`: `B2-W4-C3-ROUTERS` (if non-MPA chosen) | `r2/sp-09-final`: `evidence/r2-sp-09-final/**` |
| **W6** | `B2-W6-SP11-BUDGET-GATE` | Final Gate | `hard`: `B2-W4-SP11`; `conditional`: Owner numerical budget freeze from `B2-W5-PERF-PROPOSAL` | `r2/sp-11-budget-gate`: `evidence/r2-sp-11-budget-gate/**` |
| **W7** | `B2-W7-CONSOLIDATE` | Consolidation | `hard`: all W4 tasks terminal (`evidence_accepted == true`, PASS or FAIL); `conditional`: W5/W6 if executed | `r2/closeout-consolidation`: `docs/analysis/r2-consolidation/**` |
| **W7** | `B2-W7-FINAL-ACCEPT` | Overall Gate | `hard`: `B2-W7-CONSOLIDATE` + all SP-01..12 `GATE_ACCEPTANCE == PASS` + all 25/25 ODs decided | `r2/final-poc-acceptance`: `docs/analysis/r2-final-acceptance/**` |

---

## Complete 14-Field Specification per Proposed Work Package

Generated deterministically from [`04-proposed-execution-dag.json`](04-proposed-execution-dag.json).

### `B2-W0-ERRATA` (Wave `W0` · Track `governance`)

- **Engineering objective**: Publish versioned Round 2 Frozen Contract Pack and non-overwriting authority errata (Q-SP dual-digest clarification, shared-poc-protocol.md §6 citation resolution, ICR-OD-10 A/B/C/D->(a)-(d) experimental binding freeze, resolved Feed URN grammar, and explicit poc.7 candidate source lineage).
- **GitHub Issue & authority refs**: `GH #15 C55/C57/C58/C64`, `GH #28 MC-09/MC-11`, `audit-and-analysis@2d3be761`, `Q-FIXTURE@0e108359`, `Q-SP@8559fc22`
- **Input baseline SHA**: `2d3be761df75c10dbc72c2dbb0c8573941d47c70`
- **Prerequisites & dependency type**: `OWNER_P1_APPROVAL_AND_CONTRACT_RULINGS` (`hard`: Owner approves P1 plan, candidate source lineage, and Feed URN grammar on GH #15)
- **Allowed modification scope**: `task-dispatch branch: dispatch/<utc-ts>/PROJECT.md, errata/, router-binding.json, contract-manifest.json`
- **Forbidden modification scope**: `main`, `dev`, `audit-and-analysis`, `research/*`, `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.[1-6].tgz`, `existing Round 1 evidence branches`
- **Expected artifacts**: Frozen Contract Pack directory on task-dispatch branch, SHA256SUMS, machine-readable router-binding.json, versioned errata TSV
- **Acceptance criteria**: Every cited digest independently recomputed against remote git blobs with zero mismatches; Both Q-SP fixture-spec digests explicitly labeled (spec_payload_digest=68eee1ec... and file_sha256=9d8975bf...); A/B/C/D -> (a)/(b)/(c)/(d) binding unambiguous and machine-readable; Zero mutations to frozen research branches or product branches
- **Negative tests**: Digest verification fails closed (exit != 0) when a single byte of any pinned blob is mutated; Missing referenced authority section triggers explicit FAIL rather than silent fallback
- **Evidence requirements**: dispatch commit SHA + remote ls-remote readback; digest verification log; SHA256SUMS
- **Recommended Executor capability**: Suntory Integrator (OMP/GLM baseline) or Planner-assisted synthesis (Antigravity/Neon) — deterministic docs/verification task
- **Independent Reviewer requirements**: Independent cross-provider review verifying every blob hash and confirming zero protected/frozen branch mutation
- **Recovery checkpoint requirements**: Checkpoint JSON after errata generation and prior to dispatch branch push; stateless resume from branch tip

### `B2-W0-TOOLCHAIN` (Wave `W0` · Track `infrastructure`)

- **Engineering objective**: Audit Round 1's 94 harness scripts (16,441 lines across 13 branches) and extract a minimal, pinned, self-tested shared PoC verification library (frozen digest check, packed npm/pnpm consumer runner, PID-tracked bounded server runner eliminating MC-07 pgrep self-match, unified OUT-0488 migration-message assertion fixing SP-08 vs SP-12 divergence, RC-11 non-legacy mirror probe for OUT-0360/SP-07 state surfaces, and deterministic TSV/SHA256SUMS generator).
- **GitHub Issue & authority refs**: `GH #28 MC-07/MC-16`, `GH #29 ST-CS-10/13 (C3)`, `GH #15 C64`
- **Input baseline SHA**: `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`
- **Prerequisites & dependency type**: `OWNER_P1_APPROVAL_AND_CONTRACT_RULINGS` (`hard`: Owner authorizes Round 2 Bootstrap toolchain qualification); `B2-W0-ERRATA` (`informational`: Align digest schema names with versioned errata)
- **Allowed modification scope**: `isolated branch chore/r2-poc-toolchain: poc/shared-poc/toolchain/**`, `docs/analysis/r2-harness-inventory.tsv`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/theme/**`, `poc/shared-poc/artifacts/**`, `all Round 1 sp-*-poc/evid branches`
- **Expected artifacts**: poc/shared-poc/toolchain/ (lib + self-tests), harness reuse inventory TSV (REUSE_AS_IS/EXTRACT_COMMON/KEEP_TASK_SPECIFIC/RETIRE_WITH_PROVENANCE), self-test & parity verification logs
- **Acceptance criteria**: 100% self-test PASS covering positive, negative, and failure-propagation cases; Unified OUT-0488 assertion fails on C1 poc.5 (reproducing SP-08 FAIL, rejecting SP-12 weak exit-code-only PASS); PID-tracked server helper never uses unanchored pgrep and cleans up child process tree cleanly; RC-11 mirror probe preserves OUT-0266 legacy fail-closed negative control while observing non-legacy downstream surfaces; Toolchain is strictly outside suntory-theme npm tarball files whitelist
- **Negative tests**: Mutated C1 byte triggers non-zero exit before consumer build; Missing mandatory assertion row fails aggregation (never silent PASS); Injected non-naming CONFIG_UNKNOWN_KEY fails OUT-0488 negative control; Simulated orphan background child process is detected and terminated by exact PID/PGID
- **Evidence requirements**: commit SHA + remote readback; self-test stdout/exit logs; parity comparison against Round 1 SP-01/SP-05/SP-08 outputs on immutable poc.5; SHA256SUMS
- **Recommended Executor capability**: High-reliability coding Executor (Claude Code + DeepSeek Flash or Cursor Composer 2.5 Standard)
- **Independent Reviewer requirements**: Independent cross-provider Reviewer re-running full self-test suite and negative controls in clean scratch
- **Recovery checkpoint requirements**: Checkpoint JSON after inventory TSV, after library implementation, and after self-test parity run

### `B2-W0-PERF-BASE` (Wave `W0` · Track `research`)

- **Engineering objective**: Design reproducible benchmark methodology and collect baseline build/output/runtime measurements for Firefly (dev@f3f1c085), Hugo baseline, Astro Minimal, and immutable C1 (poc.5) on matched content/environment with explicit comparability disclaimers (Owner Decision Performance Budget = A, Phase 1).
- **GitHub Issue & authority refs**: `GH #15 C64 (Decision 5)`, `GH #29 ST-CS-09`, `SP-11 THEB-18`
- **Input baseline SHA**: `f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2`
- **Prerequisites & dependency type**: `OWNER_P1_APPROVAL_AND_CONTRACT_RULINGS` (`hard`: Owner authorizes Round 2 execution); `B2-W0-ERRATA` (`informational`: Reference pinned contract pack)
- **Allowed modification scope**: `isolated branch research/r2-perf-benchmark: evidence/r2-perf-benchmark/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/theme/**`, `frozen research branches`
- **Expected artifacts**: benchmark methodology doc, reproducible benchmark scripts, baseline metrics TSV/JSON (Firefly, Hugo, Astro Minimal, C1 poc.5), expanded OUT-0399 runtime network probe harness
- **Acceptance criteria**: Matched synthetic corpus (including scale-300 non-free-tag-compatible baseline plus exact comparability notes); Captures cold/warm build wall clock, peak RSS, total dist bytes, HTML/JS/CSS bytes, and headless Chromium lab CWV + external network request count (OUT-0399); Explicitly marks numerical thresholds NOT_FROZEN (no unilateral budget adjudication)
- **Negative tests**: Injected external script/font request is caught by OUT-0399 runtime network probe; Corrupted timing run or failed build aborts benchmark aggregation (non-zero exit)
- **Evidence requirements**: commit SHA + remote readback; raw benchmark logs & machine specs; SHA256SUMS
- **Recommended Executor capability**: Coding Executor with Playwright/browser tooling on DevBox (Claude Code + DeepSeek Flash or Cursor Composer 2.5)
- **Independent Reviewer requirements**: Independent Reviewer reproducing at least 1 baseline benchmark run and negative probe check
- **Recovery checkpoint requirements**: Checkpoint JSON per target baseline (Firefly/Hugo/Astro Minimal/C1) so partial benchmark runs resume cleanly

### `B2-W0-GM-POC` (Wave `W0` · Track `platform-qualification`)

- **Engineering objective**: Execute Q-GM GitHub–Multica governance integration sandbox PoC on one dedicated approved test issue (read-only Project #19 schema check, stable metadata mapping, PR link + CI snapshot verification, bounded gh CLI writeback, replay/non-Owner negative controls).
- **GitHub Issue & authority refs**: `GH #28 MC-18 (C15)`, `GH #15 C64`
- **Input baseline SHA**: `f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2`
- **Prerequisites & dependency type**: `OWNER_P1_APPROVAL_AND_CONTRACT_RULINGS` (`hard`: Owner approves dedicated sandbox GitHub issue & Project #19 test scope)
- **Allowed modification scope**: `One Owner-designated sandbox GitHub issue + one Multica sandbox issue + evidence branch evidence/r2-q-gm-poc`
- **Forbidden modification scope**: `GH #1..#29`, `Project #19 production items`, `main`, `dev`, `existing Multica agents/workflows`
- **Expected artifacts**: Q-GM verification report, tested CLI command transcript, negative-control logs, rollback/disable runbook
- **Acceptance criteria**: Verifies GitHub issue <-> Project item <-> Multica issue UUID <-> PR <-> SHA traceability round-trip; Verifies PR auto-complete OFF prevents premature Done; Verifies idempotent writeback under duplicate trigger replay
- **Negative tests**: Non-Owner GitHub comment is rejected and triggers no transition; Duplicate webhook/sync replay creates zero duplicate Multica issues; Simulated gh API failure preserves local reconciliation queue without corrupting status
- **Evidence requirements**: sanitized CLI/API logs; sandbox issue links; commit SHA on evidence branch
- **Recommended Executor capability**: Suntory Integrator (OMP/GLM) or Antigravity/Neon
- **Independent Reviewer requirements**: Independent Reviewer verifying zero mutation to GH #1..#29 or production Project #19 items
- **Recovery checkpoint requirements**: Checkpoint JSON recording sandbox issue IDs before/after each negative test

### `B2-W0-FAULT-POC` (Wave `W0` · Track `platform-qualification`)

- **Engineering objective**: Execute isolated synthetic fault-injection PoC validating the model-independent checkpoint contract, task.failed wakeup routing, worktree uncommitted-change preservation, fixed workflow-handler conflict handling, and duplicate-writer prevention without depleting real paid quotas.
- **GitHub Issue & authority refs**: `GH #28 MC-17 (C8/C9)`, `GH #15 C64`
- **Input baseline SHA**: `f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2`
- **Prerequisites & dependency type**: `OWNER_P1_APPROVAL_AND_CONTRACT_RULINGS` (`hard`: Owner approves sandbox Multica issue and isolated test agent/route)
- **Allowed modification scope**: `One sandbox Multica issue + disposable branch sandbox/r2-fault-injection-poc + evidence/r2-fault-poc/**`
- **Forbidden modification scope**: `main`, `dev`, `existing Round 1 tasks`, `paid quota exhaustion`, `production agent configs`
- **Expected artifacts**: Fault-injection test report, sample valid checkpoint JSON artifacts, verified task.failed wakeup trace, recovery runbook
- **Acceptance criteria**: All 5 synthetic fault scenarios (mid-task cancel/crash, simulated quota error exit, reviewer unavailability, uncommitted dirty worktree recovery, all-routes-exhausted BLOCKED_QUOTA) pass; Replacement Executor resumes solely from checkpoint JSON + git branch/patch without original model transcript; Zero duplicate writers, zero lost committed/uncommitted checkpointed work, preserved reviewer independence
- **Negative tests**: Deterministic product test FAIL is NOT misclassified as quota failover; Stale wakeup firing while a replacement run is active is rejected/coalesced without spawning duplicate writer; Corrupted/missing checkpoint JSON fails closed to manual recovery instead of guessing
- **Evidence requirements**: Multica run IDs & timeline JSON; wakeup event logs; git worktree state snapshots; SHA256SUMS
- **Recommended Executor capability**: Paired test: primary free-tier Executor + distinct recovery Executor across runtimes
- **Independent Reviewer requirements**: Independent Reviewer verifying run timelines, no paid quota spend, and zero protected ref changes
- **Recovery checkpoint requirements**: Self-validating: every synthetic injection step writes and verifies the v1 checkpoint schema

### `B2-W1-CONFIG-DIAG-SEC` (Wave `W1` · Track `candidate-remediation`)

- **Engineering objective**: Repair config diagnostics (G-P11-42 OUT-0488 removed-key migration diagnostic naming removed keys; OUT-0431 deprecated-key WARN + build succeeds; OUT-0439 missing-schema exit 2 + 'run astro sync'), implement devPrivatePreview opt-in (OUT-0387, default off, prod fail-closed), add taxonomy config slug collision & reserved-segment checks (OUT-0348, OUT-0349), and add RH-33/G-P11-30 server-only config client-import boundary module.
- **GitHub Issue & authority refs**: `GH #5`, `GH #7`, `GH #16`, `GH #19`, `GH #22`, `GH #15 C64 (G-P11-42 A)`, `RC-08/RC-09/SP-04/SP-12`
- **Input baseline SHA**: `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`
- **Prerequisites & dependency type**: `B2-W0-ERRATA` (`hard`: Confirmed candidate source lineage & pinned contract pack)
- **Allowed modification scope**: `isolated worktree branch fix/r2-wp-config-diag-sec:`, `poc/shared-poc/theme/src/config.js`, `poc/shared-poc/theme/src/config.d.ts`, `poc/shared-poc/theme/bin/cli.mjs`, `poc/shared-poc/theme/src/server-boundary.js (new)`, `poc/shared-poc/c2/overrides/src/config.js`, `poc/shared-poc/c2/overrides/src/config.d.ts`, `poc/shared-poc/scripts/config-diag-selftest.mjs (new)`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/theme/src/taxonomy.js`, `src/content-tree.js`, `src/identity.js`, `src/publication.js`, `src/paths.js`, `src/respond.js`, `src/views/**`, `index.js`, `package.json`, `frozen tarballs`
- **Expected artifacts**: Committed changes on fix/r2-wp-config-diag-sec, config-diag-selftest.mjs passing report, RH-33 client-import guard module
- **Acceptance criteria**: OUT-0488: removed.music.enable / removed.gallery.enable fail closed with migration diagnostic explicitly naming the removed key; OUT-0431: known deprecated keys emit structured WARN with replacement and exit 0; OUT-0439: missing generated schema emits actionable 'run astro sync' diagnostic and exits 2; OUT-0387: devPrivatePreview defaults false; explicit opt-in exposes private preview in dev only, never in prod; OUT-0348/OUT-0349: same-locale term slug collision and reserved term segment fail closed naming colliding terms/segments; RH-33/G-P11-30: client bundle import of suntory-theme/config fails with explicit boundary error naming import & boundary
- **Negative tests**: devPrivatePreview=true during production build still excludes private content (fail-closed); Unknown non-deprecated/non-removed key still fails closed with value redaction; Secret env var injected in test never leaks into publicProjection output (G-P11-31b)
- **Evidence requirements**: commit SHA + remote readback; self-test stdout + exit codes; git diff --stat confirming exclusive file ownership
- **Recommended Executor capability**: High-reliability coding Executor (Claude Code + DeepSeek Flash or Cursor Composer 2.5 Standard)
- **Independent Reviewer requirements**: Independent cross-provider Reviewer checking exclusive file boundaries and re-executing self-tests
- **Recovery checkpoint requirements**: Checkpoint JSON before/after each sub-requirement (G-P11-42, OUT-0431/0439, OUT-0387, OUT-0348/0349, RH-33)

### `B2-W1-TAX-ID-LEGACY` (Wave `W1` · Track `candidate-remediation`)

- **Engineering objective**: Implement ICR-OD-06(a) optional taxonomy registry with implicit free-tag fallback (RC-01), fatal duplicate declaredId & per-locale feed-ID collision checks naming both source paths (RC-03), full reserved-segment list in OUT-0344 diagnostic, fix content-tree.js:92 double-locale urlId bug on non-default locales, and implement OD-02/05 per-entry legacy gallery quarantine WARN (OUT-0361) while preserving fail-closed rejection on legacy encrypted entries (OUT-0266).
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C37/C39/C40/C42/C64`, `GH #16`, `RC-01/RC-03/RC-04(OUT-0361)`
- **Input baseline SHA**: `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`
- **Prerequisites & dependency type**: `B2-W0-ERRATA` (`hard`: Confirmed candidate source lineage & Feed URN grammar)
- **Allowed modification scope**: `isolated worktree branch fix/r2-wp-tax-id-legacy:`, `poc/shared-poc/theme/src/taxonomy.js`, `poc/shared-poc/theme/src/content-tree.js`, `poc/shared-poc/theme/src/identity.js`, `poc/shared-poc/theme/src/collections.js`, `poc/shared-poc/theme/src/collections.d.ts`, `poc/shared-poc/theme/src/legacy.js`, `poc/shared-poc/scripts/tax-id-legacy-selftest.mjs (new)`
- **Forbidden modification scope**: `main`, `dev`, `src/config.js`, `src/publication.js`, `src/paths.js`, `src/respond.js`, `src/views/**`, `index.js`, `package.json`, `frozen tarballs`
- **Expected artifacts**: Committed changes on fix/r2-wp-tax-id-legacy, tax-id-legacy-selftest.mjs passing report
- **Acceptance criteria**: OUT-0347: unregistered free tags fall back deterministically to implicit term (slugified id, raw/normalized label) without TAXONOMY_UNKNOWN_TERM error; OUT-0342 & OUT-0414: duplicate declaredId and per-locale feedId collision fail closed naming both source file paths; OUT-0344: reserved slug diagnostic includes the full reserved segment list and enforces check on non-default locales too; content-tree.js urlIdFrom no longer doubles locale prefix (ja/ja/...) when frontmatter slug is omitted; OUT-0361: legacy gallery manifest/cover/metadata quarantined per-entry with actionable WARN while legacy encrypted entries still fail closed (OUT-0266)
- **Negative tests**: Non-string/empty tag entries still fail closed; Legacy password/encrypted/:::encrypt entry still fails closed with LEGACY_ENCRYPTED_FAIL_CLOSED; Non-default locale reserved slug (e.g., ja/admin.md) is rejected; Two files with identical declaredId in same locale fail with both paths named
- **Evidence requirements**: commit SHA + remote readback; self-test logs; git diff --stat verifying exclusive file ownership
- **Recommended Executor capability**: High-reliability coding Executor (Claude Code + DeepSeek Flash or Cursor Composer 2.5 Standard)
- **Independent Reviewer requirements**: Independent cross-provider Reviewer verifying ICR-OD-06(a), ICR-OD-09 feed-ID continuity, and OD-02/05 fail-closed invariants
- **Recovery checkpoint requirements**: Checkpoint JSON after taxonomy fallback, after identity/collision checks, and after legacy quarantine self-tests

### `B2-W1-ATTACH-CONTAIN` (Wave `W1` · Track `candidate-remediation`)

- **Engineering objective**: Implement Owner-approved ICR-OD-05 Option A: build-copy eligible Page Bundle attachments to /posts/<id>/<file> with strict lexical+realpath containment, protected/private/draft/legacy exclusion, traversal/absolute/percent-encoded local escape rejection (OUT-0369/0371/0373), output collision & stale-output cleanup, and contract-compliant contained internal symlink handling (OUT-0368/0377) without allowing escape symlinks (OUT-0378).
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C64 (ICR-OD-05 = A)`, `GH #22`, `SP-02-EVID@d62fbe56`, `SP-10-EVID@617e11b9`, `RC-04`
- **Input baseline SHA**: `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`
- **Prerequisites & dependency type**: `B2-W0-ERRATA` (`hard`: Confirmed candidate source lineage & pinned contract pack)
- **Allowed modification scope**: `isolated worktree branch fix/r2-wp-attach-contain:`, `poc/shared-poc/theme/src/attachments.js (new)`, `poc/shared-poc/scripts/attachments-selftest.mjs (new)`
- **Forbidden modification scope**: `main`, `dev`, `all existing theme src/*.js files (wired in W2)`, `index.js`, `package.json`, `frozen tarballs`
- **Expected artifacts**: Self-contained src/attachments.js (validate + publish + stale cleanup API), attachments-selftest.mjs passing all positive/negative/symlink/collision cases
- **Acceptance criteria**: Eligible leaf-bundle attachments copy deterministically to dist/posts/<id>/<file> (and locale-prefixed equivalents); OUT-0369/0371/0373: parent traversal (../), absolute (/etc/passwd), and percent-encoded (..%2F) local attachment references fail closed before build output; Private, draft, scheduled, expired, and legacy-protected entries copy zero attachment bytes; Contained internal symlink within bundle/content root resolves safely without double-counting (OUT-0368/0377) while escaping/root symlinks fail closed (OUT-0378); Output path collisions and stale previously-copied attachment artifacts are detected/cleaned
- **Negative tests**: Double-encoded %252e%252e%252f and backslash traversal fail closed; Symlink pointing outside bundle/content root fails closed with zero bytes copied; Protected/private bundle attachment produces 0 bytes in dist even if referenced; Two attachments targeting the same destination path fail closed with collision error
- **Evidence requirements**: commit SHA + remote readback; self-test output covering all 4 negative vectors; git diff --stat
- **Recommended Executor capability**: Security-strong coding Executor (Claude Code + DeepSeek Flash or Cursor Composer 2.5 Standard)
- **Independent Reviewer requirements**: Independent cross-provider security Reviewer re-running traversal, symlink-escape, and protected-exclusion negative controls
- **Recovery checkpoint requirements**: Checkpoint JSON after validator API, after build-copy API, and after security self-tests

### `B2-W1-SURFACES-FEEDS-INDEX` (Wave `W1` · Track `candidate-remediation`)

- **Engineering objective**: Fix public surface eligibility and missing contract surfaces: suppress JSON-LD on noindex/unlisted pages (OUT-0039/0059), emit OpenGraph og:* meta tags (OUT-0018/0038/0058), strip ::: directive containers from Markdown mirrors, prevent empty tag page generation (OUT-0350) by filtering tag routes on publication.list, align RSS/Atom feed identity & sentinel projection (OUT-0389/0408/0409/0476/0477), add canonical public index_exports projection (ICR-OD-07: OUT-0020/0040/0060/0484), and add deterministic related-posts projection (OUT-0010).
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C40 (OD-C: OD-03/ICR-OD-07/ICR-OD-09)/C64`, `RC-05/RC-10 + SP-10 missing surfaces`
- **Input baseline SHA**: `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`
- **Prerequisites & dependency type**: `B2-W0-ERRATA` (`hard`: Resolved Feed URN grammar (OUT-0389/0408 vs ICR-OD-09) and candidate source lineage)
- **Allowed modification scope**: `isolated worktree branch fix/r2-wp-surfaces-feeds-index:`, `poc/shared-poc/theme/src/publication.js`, `poc/shared-poc/theme/src/paths.js`, `poc/shared-poc/theme/src/respond.js`, `poc/shared-poc/theme/src/data.js`, `poc/shared-poc/theme/src/views/**`, `poc/shared-poc/theme/src/routes/default/index-export.json.js (new)`, `poc/shared-poc/theme/src/routes/locale/[locale]/index-export.json.js (new)`, `poc/shared-poc/c2/overrides/src/respond.js`, `poc/shared-poc/scripts/surfaces-selftest.mjs (new)`
- **Forbidden modification scope**: `main`, `dev`, `src/config.js`, `src/content-tree.js`, `src/taxonomy.js`, `src/identity.js`, `index.js`, `package.json`, `frozen tarballs`
- **Expected artifacts**: Committed surface/feed/index fixes on fix/r2-wp-surfaces-feeds-index, surfaces-selftest.mjs passing report
- **Acceptance criteria**: OUT-0039/0059: noindex and unlisted HTML pages emit ZERO application/ld+json script blocks; OUT-0018/0038/0058: HTML pages emit og:title, og:description, og:type, og:url metadata; Markdown mirror strips ::: container wrappers while keeping clean prose; OUT-0350: terms with zero publication.list-eligible posts produce NO /tags/<slug>/ page; OUT-0389/0408/0409/0476/0477: RSS & Atom conform to resolved ICR-OD-09 URN grammar with isPermaLink=false and pass sentinel projection; OUT-0020/0040/0060/0484: canonical public index_exports endpoint excludes private/draft/scheduled/expired/unlisted/noindex/raw internal fields; OUT-0010: deterministic related-posts section renders on public posts and excludes non-discoverable posts
- **Negative tests**: Private/draft/scheduled/expired post never appears in index_exports, related, rss, atom, llms, or mirror; Unlisted/noindex post never appears in related or index_exports and emits no JSON-LD; OUT-0049 historical conflict marker preserved untouched in frozen contracts
- **Evidence requirements**: commit SHA + remote readback; self-test output; git diff --stat confirming exclusive file ownership
- **Recommended Executor capability**: Coding Executor (Claude Code + DeepSeek Flash or Cursor Composer 2.5 Standard)
- **Independent Reviewer requirements**: Independent cross-provider Reviewer checking zero leakage into index_exports/related/feeds/OG/JSON-LD
- **Recovery checkpoint requirements**: Checkpoint JSON after views/OG/JSON-LD, after feeds/mirror, and after index_exports/related

### `B2-W1-PAGEFIND` (Wave `W1` · Track `candidate-remediation`)

- **Engineering objective**: Implement multilingual/CJK Pagefind search indexing hook module for suntory-theme candidate (RC-02: OUT-0398, OUT-0354, OUT-0496, OUT-0014, OUT-0479) honoring publication.search eligibility (excluding private/draft/noindex/unlisted via data-pagefind-ignore).
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C40/C41/C64`, `RC-02`
- **Input baseline SHA**: `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`
- **Prerequisites & dependency type**: `B2-W0-ERRATA` (`hard`: Confirmed candidate source lineage)
- **Allowed modification scope**: `isolated worktree branch fix/r2-wp-pagefind:`, `poc/shared-poc/theme/src/search-pagefind.js (new)`, `poc/shared-poc/scripts/pagefind-selftest.mjs (new)`
- **Forbidden modification scope**: `main`, `dev`, `all existing theme src/*.js files`, `index.js`, `package.json`, `frozen tarballs`
- **Expected artifacts**: Self-contained src/search-pagefind.js astro:build:done helper, pagefind-selftest.mjs verifying en/zh/ja indexing and exclusion
- **Acceptance criteria**: Produces dist/_pagefind (or configured Pagefind bundle) deterministically during astro build; CJK (zh/ja) and Latin tokens are indexed and queryable via Pagefind Node API; Pages marked data-pagefind-ignore (noindex/unlisted) produce zero hits in generated index; Works identically under npm and pnpm consumer installations without postinstall scripts
- **Negative tests**: Missing pagefind binary/API fails closed (non-zero build exit, never silent empty search); Injected noindex/unlisted page with sentinel token produces 0 Pagefind index matches
- **Evidence requirements**: commit SHA + remote readback; Pagefind CJK query & negative-exclusion logs; git diff --stat
- **Recommended Executor capability**: Coding Executor (Claude Code + DeepSeek Flash or Cursor Composer 2.5 Standard)
- **Independent Reviewer requirements**: Independent Reviewer running CJK + negative-exclusion test on clean scratch
- **Recovery checkpoint requirements**: Checkpoint JSON after module creation and after npm/pnpm CJK verification

### `B2-W2-CANDIDATE-INTEGRATE` (Wave `W2` · Track `candidate-integration`)

- **Engineering objective**: Integrate all 5 independently reviewed W1 branches on isolated branch poc/r2-candidate-poc7, wire index.js hooks (attachments, Pagefind, RH-33 Vite client-import guard, index_exports routes), remediate G-P11-40 (tarball files whitelist & README.md) and SEC-R11-12 (remove publishConfig.access=public), reconcile AUTH-08 candidate-surface security regressions (E103/E109/E232), and create non-destructive build scripts for 0.0.0-poc.7 and 0.0.0-poc.8.
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C58/C64`, `GH #18`, `GH #22`, `RC-06/G-P11-40/SEC-R11-12`
- **Input baseline SHA**: `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`
- **Prerequisites & dependency type**: `B2-W1-CONFIG-DIAG-SEC` (`hard`: Independent review PASS); `B2-W1-TAX-ID-LEGACY` (`hard`: Independent review PASS); `B2-W1-ATTACH-CONTAIN` (`hard`: Independent review PASS); `B2-W1-SURFACES-FEEDS-INDEX` (`hard`: Independent review PASS); `B2-W1-PAGEFIND` (`hard`: Independent review PASS)
- **Allowed modification scope**: `isolated integration branch poc/r2-candidate-poc7:`, `poc/shared-poc/theme/index.js`, `poc/shared-poc/theme/index.d.ts`, `poc/shared-poc/theme/package.json`, `poc/shared-poc/theme/README.md (new)`, `poc/shared-poc/c2/overrides/package.json`, `poc/shared-poc/scripts/build-qpkg-poc7.sh (new)`, `poc/shared-poc/scripts/build-qpkg-poc8.sh (new)`, `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.7.tgz (new)`, `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.8.tgz (new)`
- **Forbidden modification scope**: `main`, `dev`, `audit-and-analysis`, `research/shared-poc-candidates (original frozen ref)`, `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.[1-6].tgz`
- **Expected artifacts**: suntory-theme-0.0.0-poc.7.tgz + provenance-poc7.json, suntory-theme-0.0.0-poc.8.tgz + provenance-poc8.json + overlay-diff-poc8.tsv, AUTH-08 candidate-surface applicability & regression report
- **Acceptance criteria**: All 5 W1 commits merged cleanly with zero unreviewed ad-hoc edits; G-P11-40: npm pack file set matches files whitelist 1:1 including README.md, zero lifecycle scripts; SEC-R11-12: publishConfig removed, private:true retained; poc.5 (6d45afad...) and poc.6 (8ad22bc6...) preserved byte-identical; poc.7 vs poc.8 overlay diff contains ONLY declared upgrade-test files; RH-33 Vite plugin rejects client import of suntory-theme/config with explicit boundary diagnostic
- **Negative tests**: Adding undeclared file to C2 overlay fails build-qpkg-poc8.sh (exit 2); Dirty theme tree fails build-qpkg-poc7.sh (exit 2); Client import of suntory-theme/config fails consumer build with named boundary error
- **Evidence requirements**: integration commit SHA + remote readback; tarball SHA-256 & byte lengths; npm/pnpm smoke install logs; SHA256SUMS
- **Recommended Executor capability**: Suntory Integrator or Senior Coding Executor (Antigravity/Neon or Claude Code + DeepSeek Flash)
- **Independent Reviewer requirements**: Independent cross-provider Reviewer verifying merge integrity, untouched poc.5/poc.6 digests, and tarball contents
- **Recovery checkpoint requirements**: Checkpoint JSON after W1 merge, after wiring self-test, and after poc.7/poc.8 packing

### `B2-W3-QPKG-QUAL` (Wave `W3` · Track `qualification`)

- **Engineering objective**: Execute full Q-PKG qualification suite on suntory-theme-0.0.0-poc.7.tgz and 0.0.0-poc.8.tgz (installed parity, npm+pnpm parity, upgrade/rollback smoke, security boundary check, provenance verification) and submit for separate Owner Freeze before Wave 4 formal Gate runs.
- **GitHub Issue & authority refs**: `GH #15 C57/C64`, `GH #18`, `GH #22`, `GH #24`
- **Input baseline SHA**: `B2-W2-CANDIDATE-INTEGRATE:accepted_sha`
- **Prerequisites & dependency type**: `B2-W2-CANDIDATE-INTEGRATE` (`hard`: Independent review PASS); `B2-W0-TOOLCHAIN` (`hard`: Qualified shared toolchain available)
- **Allowed modification scope**: `isolated branch qualification/r2-qpkg-poc7: docs/evidence/r2-qpkg-poc7/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/theme/**`, `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.[1-8].tgz (read-only)`
- **Expected artifacts**: Q-PKG v2 qualification report, installed-parity & npm/pnpm lockfile hashes, Owner Freeze Request summary for GH #15
- **Acceptance criteria**: 100% Q-PKG qualification assertions PASS on both npm and pnpm consumers; Zero mutations to poc.5/poc.6/poc.7/poc.8 tarballs; Explicit Owner Freeze approval recorded on GH #15 before any W4 gate launches
- **Negative tests**: Tarball single-byte tamper detected and fails qualification; Installed-vs-tarball parity mismatch fails closed
- **Evidence requirements**: qualification branch SHA + remote readback; Owner Freeze comment URL on GH #15; SHA256SUMS
- **Recommended Executor capability**: Coding Executor (Claude Code + DeepSeek Flash or Cursor Composer 2.5 Standard)
- **Independent Reviewer requirements**: Independent Reviewer re-hashing tarballs and re-running parity/negative checks; STOP for Owner Freeze
- **Recovery checkpoint requirements**: Checkpoint JSON after npm qualification, after pnpm qualification, and at Owner Freeze handoff

### `B2-W4-SP01` (Wave `W4` · Track `poc-gate`)

- **Engineering objective**: Re-execute 100% of SP-01 binding obligations (install, packaging, distribution boundary, G-P11-40, SEC-R11-12, OUT-0398) on frozen poc.7 using qualified shared toolchain — decoupled from global Canary blocking.
- **GitHub Issue & authority refs**: `GH #15`, `GH #18`, `GH #22`, `shared-poc-register SP-01`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Prerequisites & dependency type**: `B2-W3-QPKG-QUAL` (`hard`: Owner Freeze of poc.7 recorded on GH #15); `B2-W0-TOOLCHAIN` (`hard`: Shared toolchain qualified)
- **Allowed modification scope**: `isolated branch r2/sp-01-poc: evidence/r2-sp-01/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-01-poc branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-01/ full evidence pack + outcome-coverage.tsv + gate-verdicts.tsv + SHA256SUMS
- **Acceptance criteria**: All SP-01 binding rows re-evaluated on poc.7 (no Round 1 PASS inheritance); G-P11-40, SEC-R11-12, OUT-0398 PASS; OUT-0399 explicitly handled per runtime probe/NOT_VERIFIED rule; 100% negative controls DETECTED
- **Negative tests**: Tampered poc.7 byte rejected; Missing _pagefind flips OUT-0398 to FAIL; Re-injected publishConfig:public flips SEC-R11-12 to FAIL
- **Evidence requirements**: branch SHA + remote readback; SHA256SUMS verified; typed gate_verdict vs evidence_accepted recorded
- **Recommended Executor capability**: Parallel Executor lane (Claude Code + DeepSeek Flash or Cursor Composer 2.5 Standard)
- **Independent Reviewer requirements**: Independent cross-provider Reviewer reproducing checks from frozen refs in fresh scratch
- **Recovery checkpoint requirements**: Checkpoint JSON after consumer install, after outcome checks, and before git push

### `B2-W4-SP02` (Wave `W4` · Track `poc-gate`)

- **Engineering objective**: Re-execute 100% of SP-02 binding obligations (124+ rows including Content Model, Schema, declaredId collision OUT-0342, and Owner-approved ICR-OD-05 Option A attachment containment OUT-0368/0369/0371/0373) on frozen poc.7.
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C64 (ICR-OD-05 = A)`, `GH #16`, `shared-poc-register SP-02`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Prerequisites & dependency type**: `B2-W3-QPKG-QUAL` (`hard`: Owner Freeze of poc.7); `B2-W0-TOOLCHAIN` (`hard`: Shared toolchain qualified)
- **Allowed modification scope**: `isolated branch r2/sp-02-poc: evidence/r2-sp-02/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-02-evid branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-02/ full evidence pack + ICR-OD-05 Option A probe & containment verification + SHA256SUMS
- **Acceptance criteria**: All 124 SP-02 binding rows re-evaluated on poc.7 (including previously-PASS rows); ICR-OD-05 Option A verified end-to-end; OUT-0342/0368/0369/0371/0373 PASS; All negative controls DETECTED
- **Negative tests**: Path traversal, absolute path, percent-encoded escape, and escaping symlink all rejected with 0 bytes copied outside target namespace
- **Evidence requirements**: branch SHA + remote readback; SHA256SUMS; separate evidence_accepted & gate_verdict fields
- **Recommended Executor capability**: Parallel Executor lane (Claude Code + DeepSeek Flash or Cursor Composer 2.5 Standard)
- **Independent Reviewer requirements**: Independent cross-provider Reviewer re-running attachment containment & negative controls in fresh scratch
- **Recovery checkpoint requirements**: Checkpoint JSON per fixture batch and before push

### `B2-W4-SP03` (Wave `W4` · Track `poc-gate`)

- **Engineering objective**: Re-execute 100% of SP-03 binding obligations (i18n, locale prefixing, translation identity, CJK Pagefind search) on frozen poc.7.
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C39/C64`, `shared-poc-register SP-03`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Prerequisites & dependency type**: `B2-W3-QPKG-QUAL` (`hard`: Owner Freeze of poc.7); `B2-W0-TOOLCHAIN` (`hard`: Shared toolchain qualified)
- **Allowed modification scope**: `isolated branch r2/sp-03-poc: evidence/r2-sp-03/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-03-poc branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-03/ full evidence pack + CJK search probe + SHA256SUMS
- **Acceptance criteria**: All 4 previously-unbuildable sites build cleanly on poc.7; All 13 SP-03 binding rows (including 7 previously cascaded NOT_VERIFIED) re-executed and evaluated; OUT-0354/0496 Pagefind CJK PASS
- **Negative tests**: Duplicate locale & uppercase locale still fail closed; Missing CJK search hit fails negative control
- **Evidence requirements**: branch SHA + remote readback; SHA256SUMS; typed verdicts
- **Recommended Executor capability**: Parallel Executor lane (Claude Code + DeepSeek Flash or Cursor Composer 2.5 Standard)
- **Independent Reviewer requirements**: Independent cross-provider Reviewer reproducing builds and CJK search checks
- **Recovery checkpoint requirements**: Checkpoint JSON after site builds and after outcome assertions

### `B2-W4-SP04` (Wave `W4` · Track `poc-gate`)

- **Engineering objective**: Re-execute 100% of SP-04 binding obligations (17 rows: Routing, Taxonomy implicit fallback OUT-0347, declaredId/slug/term collisions OUT-0342/0348, reserved segments OUT-0344/0349, empty term OUT-0350, continuity EXE-005..007) on frozen poc.7.
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C39/C64`, `GH #17`, `shared-poc-register SP-04`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Prerequisites & dependency type**: `B2-W3-QPKG-QUAL` (`hard`: Owner Freeze of poc.7); `B2-W0-TOOLCHAIN` (`hard`: Shared toolchain qualified)
- **Allowed modification scope**: `isolated branch r2/sp-04-poc: evidence/r2-sp-04/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-04-poc branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-04/ full evidence pack + 17/17 outcome-coverage.tsv + EXE-005..007 + SHA256SUMS
- **Acceptance criteria**: 17/17 binding rows re-executed on poc.7 (zero NOT_VERIFIED, zero PARTIAL); EXE-005/006/007 PASS; 5/5 negative controls DETECTED
- **Negative tests**: Duplicate declaredId, term slug collision, reserved post/term slug, and tamper controls all DETECTED
- **Evidence requirements**: branch SHA + remote readback; SHA256SUMS; typed verdicts
- **Recommended Executor capability**: Parallel Executor lane (Claude Code + DeepSeek Flash or Cursor Composer 2.5 Standard)
- **Independent Reviewer requirements**: Independent cross-provider Reviewer reproducing all 17 rows & 5 negative controls
- **Recovery checkpoint requirements**: Checkpoint JSON after site builds, after negative fixtures, and before push

### `B2-W4-SP05` (Wave `W4` · Track `poc-gate`)

- **Engineering objective**: Re-execute 100% of SP-05 binding obligations (169 frozen rows including 153 previously cascaded NOT_VERIFIED, RSS/Atom stable identity OUT-0389/0408/0409, feed collision OUT-0414, sitemap/hreflang/SEO) on frozen poc.7.
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C40/C64`, `shared-poc-register SP-05`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Prerequisites & dependency type**: `B2-W3-QPKG-QUAL` (`hard`: Owner Freeze of poc.7); `B2-W0-TOOLCHAIN` (`hard`: Shared toolchain qualified)
- **Allowed modification scope**: `isolated branch r2/sp-05-poc: evidence/r2-sp-05/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-05-poc branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-05/ full evidence pack + 169-row outcome-coverage.tsv + 10/10 controls + SHA256SUMS
- **Acceptance criteria**: All 167 binding rows re-executed row-by-row on poc.7 (no automatic PASS from build success); OUT-0049 conflict-history preserved as CONFLICT_HISTORY; 10/10 negative controls DETECTED
- **Negative tests**: Per-locale duplicate feed ID fails closed; Private/noindex post injected into feed/sitemap triggers negative control
- **Evidence requirements**: branch SHA + remote readback; SHA256SUMS; typed verdicts
- **Recommended Executor capability**: Parallel Executor lane (Claude Code + DeepSeek Flash or Cursor Composer 2.5 Standard)
- **Independent Reviewer requirements**: Independent cross-provider Reviewer reproducing binding checks and negative controls
- **Recovery checkpoint requirements**: Checkpoint JSON after consumer builds and after 169-row evaluation

### `B2-W4-SP06` (Wave `W4` · Track `poc-gate`)

- **Engineering objective**: Re-execute 100% of SP-06 binding obligations (65 rows including 61 previously cascaded NOT_VERIFIED: llms.txt, llms-full.txt, Markdown mirror without ::: containers, OG/JSON-LD, Pagefind, and RC-11 non-legacy mirror probe for OUT-0360) on frozen poc.7.
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C40/C64`, `shared-poc-register SP-06`, `RC-10/RC-11`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Prerequisites & dependency type**: `B2-W3-QPKG-QUAL` (`hard`: Owner Freeze of poc.7); `B2-W0-TOOLCHAIN` (`hard`: Shared toolchain + RC-11 mirror probe qualified)
- **Allowed modification scope**: `isolated branch r2/sp-06-poc: evidence/r2-sp-06/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-06-poc branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-06/ full evidence pack + accurate gate-verdicts.tsv counts + SHA256SUMS
- **Acceptance criteria**: All binding rows re-executed on poc.7; Diagnostic count accounting matches actual TSV rows exactly (fixing Round 1 55-vs-58 ledger drift); OUT-0049 conflict preserved; OUT-0266 fail-closed preserved alongside RC-11 mirror probe
- **Negative tests**: Legacy encrypted post still fails closed; Raw :::note in mirror triggers negative control
- **Evidence requirements**: branch SHA + remote readback; SHA256SUMS; typed verdicts
- **Recommended Executor capability**: Parallel Executor lane (Claude Code + DeepSeek Flash or Cursor Composer 2.5 Standard)
- **Independent Reviewer requirements**: Independent cross-provider Reviewer verifying byte-identical rerun and ledger count parity
- **Recovery checkpoint requirements**: Checkpoint JSON after consumer builds and after mirror/diagnostic checks

### `B2-W4-SP07-BASE` (Wave `W4` · Track `poc-gate`)

- **Engineering objective**: Re-execute 100% of SP-07-BASE binding obligations (50 binding rows including 36 previously cascaded NOT_VERIFIED, OUT-0498 scale-300 build & determinism L1/L2/L3, RC-11 non-legacy mirror probe for 16 state surfaces; preserve OUT-0425/0426 as CANDIDATE pending ICR-OD-08) on frozen poc.7.
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C64`, `shared-poc-register SP-07-BASE`, `E060`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Prerequisites & dependency type**: `B2-W3-QPKG-QUAL` (`hard`: Owner Freeze of poc.7); `B2-W0-TOOLCHAIN` (`hard`: Shared toolchain + RC-11 mirror probe qualified)
- **Allowed modification scope**: `isolated branch r2/sp-07-base-poc: evidence/r2-sp-07-base/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-07-poc branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-07-base/ full evidence pack + scale-300 determinism hashes + SHA256SUMS
- **Acceptance criteria**: All 50 binding rows re-executed on poc.7; OUT-0498 scale-300 builds cleanly and passes determinism; OUT-0425/0426 remain CANDIDATE (no premature ICR-OD-08 adjudication); Explicit GATE_ACCEPTANCE = PASS required to unlock B2-W5-SP07-INCR (E060)
- **Negative tests**: Modified input invalidates dist manifest hash; Legacy encrypted fixture still fails closed
- **Evidence requirements**: branch SHA + remote readback; SHA256SUMS; explicit gate_verdict=PASS property required before W5
- **Recommended Executor capability**: Parallel Executor lane (Claude Code + DeepSeek Flash or Cursor Composer 2.5 Standard)
- **Independent Reviewer requirements**: Independent cross-provider Reviewer reproducing repeat builds and determinism hashes in fresh scratch
- **Recovery checkpoint requirements**: Checkpoint JSON after base builds, after scale-300 repeat builds, and before push

### `B2-W4-SP08` (Wave `W4` · Track `poc-gate`)

- **Engineering objective**: Re-execute SP-08 Upgrade/Rollback (poc.7 -> poc.8 -> poc.7) on both npm and pnpm consumers and re-adjudicate release-blocking G-P11-42 including OUT-0488 removed-key migration diagnostic (Owner Decision G-P11-42 = A).
- **GitHub Issue & authority refs**: `GH #19`, `GH #15 C64 (G-P11-42 = A)`, `shared-poc-register SP-08`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_and_poc8_sha`
- **Prerequisites & dependency type**: `B2-W3-QPKG-QUAL` (`hard`: Owner Freeze of both poc.7 and poc.8 (poc.8 gates SP-08 ONLY)); `B2-W0-TOOLCHAIN` (`hard`: Shared toolchain with strict OUT-0488 naming assertion)
- **Allowed modification scope**: `isolated branch r2/sp-08-poc: evidence/r2-sp-08/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-08-poc branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-08/ full npm+pnpm upgrade/rollback & G-P11-42 evidence + SHA256SUMS
- **Acceptance criteria**: OUT-0486/0487/0488/0489 all PASS on both npm and pnpm; OUT-0488 explicitly verifies removed key names appear in migration error; User files/config hashes byte-identical across poc.7->poc.8->poc.7; force-backup scope explicitly tracked per AUTH-07 deferral / CLI scope
- **Negative tests**: 5/5 negative controls (tampered user file, non-naming unknown key error, extra mutated file outside manifest/lockfile, etc.) DETECTED
- **Evidence requirements**: branch SHA + remote readback; npm and pnpm full logs (Reviewer must verify BOTH npm and pnpm without frozen-lockfile env error!); SHA256SUMS
- **Recommended Executor capability**: Parallel Executor lane (Claude Code + DeepSeek Flash or Cursor Composer 2.5 Standard)
- **Independent Reviewer requirements**: Independent cross-provider Reviewer verifying BOTH npm and pnpm rounds cleanly (fixing Round 1 Reviewer pnpm scratch lockfile issue)
- **Recovery checkpoint requirements**: Checkpoint JSON after npm round and after pnpm round

### `B2-W4-SP09-BASE` (Wave `W4` · Track `poc-gate`)

- **Engineering objective**: Re-execute SP-09 minimum retained frontend navigation evidence on frozen poc.7 (including previously-unbuildable C-04 fixture now unblocked by RC-01 fix), explicitly keeping final SP-09-GATE parked until Owner selects final router under ICR-OD-10.
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C64`, `shared-poc-register SP-09 (C3 not min prereq)`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Prerequisites & dependency type**: `B2-W3-QPKG-QUAL` (`hard`: Owner Freeze of poc.7); `B2-W0-TOOLCHAIN` (`hard`: Shared toolchain qualified)
- **Allowed modification scope**: `isolated branch r2/sp-09-base: evidence/r2-sp-09-base/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-09-evid branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-09-base/ Playwright nav-probe results + C-04 build evidence + SHA256SUMS
- **Acceptance criteria**: C-04 fixture builds cleanly on poc.7; All 42 SP-09 assertions re-evaluated on poc.7; C1/poc.7 MPA baseline deltas recorded honestly without forging router behavior; 4 CANDIDATE_PROBE rows handed off cleanly to B2-W4-C3-ROUTERS
- **Negative tests**: Detector controls verify missing focus/scroll/theme controls fail accurately
- **Evidence requirements**: branch SHA + remote readback; Playwright logs & screenshots; SHA256SUMS
- **Recommended Executor capability**: Executor with Playwright headless browsers on DevBox
- **Independent Reviewer requirements**: Independent Reviewer checking C-04 build & browser probe parity (EVIDENCE_ACCEPTANCE only; SP-09-GATE awaits ICR-OD-10)
- **Recovery checkpoint requirements**: Checkpoint JSON after site build and after Playwright probe suite

### `B2-W4-SP10` (Wave `W4` · Track `poc-gate`)

- **Engineering objective**: Re-execute 100% of SP-10 Security & Privacy obligations (all 318 binding rows including ICR-OD-05 Option A attachment containment, legacy gallery quarantine OUT-0361, devPrivatePreview OUT-0387, Pagefind, OG, JSON-LD, index_exports, related, RSS/Atom sentinels) AND re-evaluate SP-10-SECURITY subgate with Q-SP v7 + AUTH-08 candidate-surface regressions on frozen poc.7.
- **GitHub Issue & authority refs**: `GH #5`, `GH #7`, `GH #15 C64 (ICR-OD-05 = A)`, `GH #22`, `shared-poc-register SP-10`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Prerequisites & dependency type**: `B2-W3-QPKG-QUAL` (`hard`: Owner Freeze of poc.7); `B2-W0-TOOLCHAIN` (`hard`: Shared toolchain qualified)
- **Allowed modification scope**: `isolated branch r2/sp-10-poc: evidence/r2-sp-10/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-10-evid branch`, `frozen inputs`, `Q-SP v7 frozen scanner`
- **Expected artifacts**: evidence/r2-sp-10/ full 324-row matrix + Q-SP v7 scan reports + AUTH-08 candidate regression evidence + SHA256SUMS
- **Acceptance criteria**: All 318 binding rows re-evaluated on poc.7 (zero Round 1 PASS inheritance); Q-SP v7 scan PASS with 0 forbidden/secret leaks across all required text surfaces; ICR-OD-05 Option A containment, OUT-0361, OUT-0387, index_exports, related, OG, JSON-LD, RSS/Atom sentinels verified; SP-10-SECURITY subgate explicitly adjudicated against poc.7 artifact (never inherited from dev source)
- **Negative tests**: 6+ negative controls including injected secret caught by Q-SP v7, traversal/encoded/absolute escape rejected, protected entry leak caught
- **Evidence requirements**: branch SHA + remote readback; Q-SP v7 raw JSON outputs; SHA256SUMS; typed gate_verdict & security_subgate_verdict
- **Recommended Executor capability**: Security-strong Executor (Claude Code + DeepSeek Flash or Cursor Composer 2.5 Standard)
- **Independent Reviewer requirements**: Independent cross-provider security Reviewer (candidate: Codex + GPT-6.2 Sol High or OMP/GLM) re-running Q-SP v7 and negative controls
- **Recovery checkpoint requirements**: Checkpoint JSON per fixture batch (37 fixtures) + pre-QSP + post-QSP

### `B2-W4-SP11` (Wave `W4` · Track `poc-gate`)

- **Engineering objective**: Re-execute 100% of SP-11 Performance & Accessibility binding obligations (OUT-0394..0399, OUT-0498 scale-300, RH-01, RH-28 cross-browser axe-core fixing/checking landmark-unique) on frozen poc.7, recording measurements for B2-W5-PERF-PROPOSAL while keeping numerical threshold comparisons NOT_VERIFIED until Owner budget freeze.
- **GitHub Issue & authority refs**: `GH #7`, `GH #15 C64 (Perf Budget A)`, `shared-poc-register SP-11`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Prerequisites & dependency type**: `B2-W3-QPKG-QUAL` (`hard`: Owner Freeze of poc.7); `B2-W0-TOOLCHAIN` (`hard`: Shared toolchain qualified)
- **Allowed modification scope**: `isolated branch r2/sp-11-poc: evidence/r2-sp-11/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-11-poc branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-11/ binding outcomes + scale-300 measurements + Chromium/Firefox/WebKit axe-core + OUT-0399 runtime probe + SHA256SUMS
- **Acceptance criteria**: OUT-0398 (Pagefind) and OUT-0498 (scale-300 binding build) PASS on poc.7; RH-01 PASS; RH-28 axe-core run on Chromium/Firefox/WebKit (disclosing axe!=WCAG); Numerical threshold adjudication remains NOT_VERIFIED until Owner freezes budgets
- **Negative tests**: 7/7 negative controls including missing-alt axe detection, disabled-feature asset injection, and external network request probe
- **Evidence requirements**: branch SHA + remote readback; raw metrics JSON feeding B2-W5-PERF-PROPOSAL; SHA256SUMS; Reviewer comment MUST be top-level or indexed unambiguously
- **Recommended Executor capability**: Executor with Playwright + axe-core on DevBox
- **Independent Reviewer requirements**: Independent Reviewer with Playwright/axe-core installed so NC5 is also independently reproduced (closing Round 1 NC5 Reviewer skip!)
- **Recovery checkpoint requirements**: Checkpoint JSON after binding builds, after scale-300, and after cross-browser axe-core

### `B2-W4-SP12` (Wave `W4` · Track `poc-gate`)

- **Engineering objective**: Re-execute 100% of SP-12 Diagnostics, Negative Controls & Security Subgate (215 rows: OUT-0431, OUT-0439, OUT-0387, unified strict OUT-0488, Q-SP v7, RH-33/G-P11-30 client-import rejection, G-P11-31a/b, AUTH-08 candidate regressions) on frozen poc.7.
- **GitHub Issue & authority refs**: `GH #7`, `GH #15 C64`, `GH #16`, `GH #22`, `shared-poc-register SP-12`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Prerequisites & dependency type**: `B2-W3-QPKG-QUAL` (`hard`: Owner Freeze of poc.7); `B2-W0-TOOLCHAIN` (`hard`: Shared toolchain with strict OUT-0488 check)
- **Allowed modification scope**: `isolated branch r2/sp-12-poc: evidence/r2-sp-12/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-12-evid branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-12/ 215-row matrix + security subgate report + Q-SP v7 verification + SHA256SUMS
- **Acceptance criteria**: 210/210 binding rows PASS including OUT-0431, OUT-0439, OUT-0387, strict OUT-0488; RH-33/G-P11-30 client import of suntory-theme/config fails naming import & boundary; SP-12-SECURITY-ACCEPTED explicitly adjudicated on poc.7
- **Negative tests**: All diagnostic & security negative controls DETECTED; candidate probes remain CANDIDATE_PROBE (never counted as acceptance)
- **Evidence requirements**: branch SHA + remote readback; SHA256SUMS; typed gate_verdict & security_subgate_verdict
- **Recommended Executor capability**: Security-strong Executor (Claude Code + DeepSeek Flash or Cursor Composer 2.5 Standard)
- **Independent Reviewer requirements**: Independent cross-provider Reviewer (candidate: Codex + GPT-6.2 Sol High or OMP/GLM) reproducing RH-33 and Q-SP v7 checks
- **Recovery checkpoint requirements**: Checkpoint JSON after diagnostics batch, after RH-33/G-P11-31 probes, and after Q-SP v7

### `B2-W4-C3-ROUTERS` (Wave `W4` · Track `router-experiment`)

- **Engineering objective**: Execute Owner-authorized ICR-OD-10 Option B: build four isolated experimental router variants atop frozen poc.7 using the frozen A/B/C/D -> (a)-(d) binding from B2-W0-ERRATA ((a) Swup+guards, (b) Astro ClientRouter+adapter, (c) Pure MPA, (d) MPA+native cross-doc View Transitions) and run identical controlled browser/lifecycle/state/scroll/focus/a11y/i18n/no-JS/resource-cost comparisons.
- **GitHub Issue & authority refs**: `GH #15 C64 (ICR-OD-10 = B)`, `GH #29 ST-CS-11`, `C3 THEB-20@22059b07`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Prerequisites & dependency type**: `B2-W0-ERRATA` (`hard`: Frozen A/B/C/D -> (a)-(d) experimental binding); `B2-W3-QPKG-QUAL` (`hard`: Frozen poc.7 common content/surface baseline); `B2-W0-TOOLCHAIN` (`hard`: Shared browser/measurement harness helpers)
- **Allowed modification scope**: `isolated branch r2/c3-four-routers: poc/shared-poc/router-variants/{a-swup,b-client-router,c-mpa,d-mpa-vt}/**`, `evidence/r2-c3-routers/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/theme/** (never mutate poc.7 core!)`, `Round 1 c3-router-compare branch`
- **Expected artifacts**: 4 distinguishable router overlay builds (distinct output tree hashes), Controlled 4-way comparison matrix TSV/MD, Playwright Chromium/Firefox/WebKit traces & resource telemetry, SHA256SUMS
- **Acceptance criteria**: All 4 router variants consume identical frozen poc.7 content/fixtures and produce provably distinct client/router outputs; Measures navigation transitions, lifecycle/listener leak across 8+ cycles, scroll/focus restoration, theme/state persistence, no-JS fallback, i18n switching, a11y, JS payload bytes, CWV, and Firefox VT compatibility; No router adoption or SPEC decision claimed (ICR-OD-10 final selection stays OPEN)
- **Negative tests**: Identical dist trees across variants fail the experiment (preventing Round 1 C3 identical-output non-comparison!); Private/unlisted links are never prefetched by Swup or ClientRouter; Listener growth check catches injected duplicate event listener
- **Evidence requirements**: branch SHA + remote readback; per-variant dist hashes proving distinguishability; cross-browser logs; SHA256SUMS
- **Recommended Executor capability**: Frontend/Playwright-strong Executor (Cursor Composer 2.5 Standard or Claude Code + DeepSeek Flash)
- **Independent Reviewer requirements**: Independent cross-provider Reviewer verifying identical content corpus, distinct router mechanics, and unbiased metrics
- **Recovery checkpoint requirements**: Checkpoint JSON per router variant (A/B/C/D) and after cross-browser comparison

### `B2-W5-SP07-INCR` (Wave `W5` · Track `poc-experiment`)

- **Engineering objective**: Execute AUTH-05 independent incremental build feasibility experiment on frozen poc.7 (E060 strictly enforced: starts ONLY after B2-W4-SP07-BASE achieves actual GATE_ACCEPTANCE = PASS).
- **GitHub Issue & authority refs**: `GH #15 C43/C64`, `E059/E060/E061/E062/E089/E090`, `THEB-12`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Prerequisites & dependency type**: `B2-W4-SP07-BASE` (`hard`: Actual GATE_ACCEPTANCE = PASS (verified gate_verdict == PASS, never merely status == done; E060 non-bypassable))
- **Allowed modification scope**: `isolated branch r2/sp-07-incr: evidence/r2-sp-07-incr/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-07-incr/ L1/L2/L3 cache-key & incremental correctness/performance evidence + OUT-0425/0426 observations + SHA256SUMS
- **Acceptance criteria**: Measures L1/L2/L3 invalidation correctness, stale artifact cleanup, and build speedup vs full rebuild on scale-300; Does NOT preemptively declare incremental build policy (ICR-OD-08 stays OPEN)
- **Negative tests**: Stale cross-page tag/archive/feed dependency mutation is detected if cache key misses transitive dependency
- **Evidence requirements**: branch SHA + remote readback; determinism diff between incremental and clean full build; SHA256SUMS
- **Recommended Executor capability**: Coding Executor (Claude Code + DeepSeek Flash or Cursor Composer 2.5 Standard)
- **Independent Reviewer requirements**: Independent cross-provider Reviewer verifying clean-vs-incremental byte parity and E060 prerequisite SHA
- **Recovery checkpoint requirements**: Checkpoint JSON after full baseline, after incremental probes, and before push

### `B2-W5-OD10-BRIEF` (Wave `W5` · Track `decision-brief`)

- **Engineering objective**: Synthesize independently reviewed B2-W4-C3-ROUTERS evidence into an Owner Decision Brief for final ICR-OD-10 router selection and post checkpoint to GH #15.
- **GitHub Issue & authority refs**: `GH #15 C64 (ICR-OD-10 = B)`, `ICR_25 ICR-OD-10`
- **Input baseline SHA**: `B2-W4-C3-ROUTERS:accepted_sha`
- **Prerequisites & dependency type**: `B2-W4-C3-ROUTERS` (`hard`: EVIDENCE_ACCEPTANCE = PASS with 4 distinguishable router implementations verified)
- **Allowed modification scope**: `Multica decision brief comment + GH #15 checkpoint comment (Owner-authorized writeback)`
- **Forbidden modification scope**: `Product branches`, `unilateral ICR-OD-10 adjudication`
- **Expected artifacts**: ICR-OD-10 Final Owner Decision Brief with 4-way comparative table & tradeoffs
- **Acceptance criteria**: Cites accepted C3-v2 SHA and per-variant metrics accurately; Uses continuous/re-armable Owner verification workflow (fixing Round 1 MC-05 once-wakeup flaw); Leaves ICR-OD-10 OPEN until explicit Owner ruling on GH #15
- **Negative tests**: Non-ruling Owner question comment does NOT close brief or consume wakeup permanently
- **Evidence requirements**: accepted C3-v2 SHA; GH #15 brief URL
- **Recommended Executor capability**: Suntory Independent Planner (Antigravity/Neon) or Suntory Integrator (OMP/GLM)
- **Independent Reviewer requirements**: Owner review & explicit ruling on GH #15
- **Recovery checkpoint requirements**: Stateless synthesis from accepted C3-v2 git branch

### `B2-W5-PERF-PROPOSAL` (Wave `W5` · Track `decision-brief`)

- **Engineering objective**: Combine B2-W0-PERF-BASE (Firefly, Hugo, Astro Minimal, C1), B2-W4-SP11 (poc.7), and B2-W4-C3-ROUTERS (4 routers) measurements into a quantified Performance Budget proposal for Owner approval and freeze (Performance Budget Decision = A).
- **GitHub Issue & authority refs**: `GH #15 C64 (Decision 5)`, `SP-11`, `RC-13`
- **Input baseline SHA**: `B2-W0-PERF-BASE:accepted_sha`
- **Prerequisites & dependency type**: `B2-W0-PERF-BASE` (`hard`: Baseline benchmarks accepted); `B2-W4-SP11` (`hard`: poc.7 SP-11 measurements accepted); `B2-W4-C3-ROUTERS` (`hard`: 4-router resource/runtime telemetry accepted)
- **Allowed modification scope**: `isolated branch research/r2-perf-benchmark: docs/analysis/r2-performance-budget-proposal.md`
- **Forbidden modification scope**: `main`, `dev`, `weakening approved feature/security/i18n/SEO/GEO obligations`
- **Expected artifacts**: Comparative benchmark report (Firefly/Hugo/Astro Minimal/C1/poc.7/4 routers), Proposed numerical budget table + measurement protocol for Owner freeze
- **Acceptance criteria**: Explicit functional comparability disclosures included; Zero trade-offs weakening security/i18n/SEO/GEO obligations; Thresholds marked PROPOSED until Owner freeze on GH #15
- **Negative tests**: Missing metric from any target recorded as UNKNOWN/NOT_VERIFIED rather than interpolated
- **Evidence requirements**: commit SHA + remote readback; all input SHAs cited; GH #15 proposal checkpoint
- **Recommended Executor capability**: Suntory Independent Planner (Antigravity/Neon) for comparative synthesis
- **Independent Reviewer requirements**: Independent Reviewer checking arithmetic, input SHAs, and comparability honesty; Owner freezes thresholds
- **Recovery checkpoint requirements**: Checkpoint JSON referencing all 3 upstream evidence SHAs

### `B2-W6-OD08-BRIEF` (Wave `W6` · Track `decision-brief`)

- **Engineering objective**: Synthesize independently reviewed B2-W5-SP07-INCR evidence into an Owner Decision Brief for ICR-OD-08 (incremental build default & --force removal) and request Owner ruling on GH #15.
- **GitHub Issue & authority refs**: `GH #15 C64`, `ICR_25 ICR-OD-08`, `E091`
- **Input baseline SHA**: `B2-W5-SP07-INCR:accepted_sha`
- **Prerequisites & dependency type**: `B2-W5-SP07-INCR` (`hard`: EVIDENCE_ACCEPTANCE = PASS)
- **Allowed modification scope**: `Multica decision brief comment + GH #15 checkpoint comment`
- **Forbidden modification scope**: `Product branches`, `unilateral ICR-OD-08 adjudication`
- **Expected artifacts**: ICR-OD-08 Owner Decision Brief covering options (a)/(b)/(c) with measured SP-07-INCR evidence
- **Acceptance criteria**: Preserves E060 rule that SP-07-BASE never depends on ICR-OD-08; Uses re-armable Owner verification workflow; Leaves ICR-OD-08 OPEN until verified Owner comment on GH #15
- **Negative tests**: Clarifying question comment does not close brief
- **Evidence requirements**: accepted SP-07-INCR SHA; GH #15 brief URL
- **Recommended Executor capability**: Suntory Integrator (OMP/GLM) or Planner (Antigravity/Neon)
- **Independent Reviewer requirements**: Owner review & explicit ruling on GH #15
- **Recovery checkpoint requirements**: Stateless synthesis from accepted SP-07-INCR git branch

### `B2-W6-SP09-FINAL` (Wave `W6` · Track `final-gate`)

- **Engineering objective**: Execute final SP-09 Gate Acceptance against the Owner-selected ICR-OD-10 router scheme (if Owner selects a non-MPA router, executes after bounded candidate integration of chosen router into poc.9 / verified build).
- **GitHub Issue & authority refs**: `GH #15 C64`, `E178`, `shared-poc-register SP-09`
- **Input baseline SHA**: `OWNER_ICR_OD_10_SELECTED_CANDIDATE_SHA`
- **Prerequisites & dependency type**: `B2-W5-OD10-BRIEF` (`hard`: Owner final ICR-OD-10 ruling verified on GH #15); `B2-W4-SP09-BASE` (`hard`: Minimum SP-09 evidence accepted); `B2-W4-C3-ROUTERS` (`conditional`: If Owner selects (a)/(b)/(d), chosen router overlay must be integrated and qualified first)
- **Allowed modification scope**: `isolated branch r2/sp-09-final: evidence/r2-sp-09-final/**`
- **Forbidden modification scope**: `main`, `dev`, `silently relaxing A-03..B-04 assertions without Owner contract ruling`
- **Expected artifacts**: evidence/r2-sp-09-final/ full SP-09 gate verdict + SHA256SUMS
- **Acceptance criteria**: All 42 SP-09 assertions re-evaluated against chosen router contract; Zero silent assertion relaxation
- **Negative tests**: Broken focus/scroll/no-JS control flips verdict to FAIL
- **Evidence requirements**: branch SHA + remote readback; Owner ICR-OD-10 GH #15 URL; SHA256SUMS
- **Recommended Executor capability**: Playwright-capable Executor (Claude Code + DeepSeek Flash or Cursor Composer 2.5 Standard)
- **Independent Reviewer requirements**: Independent cross-provider Reviewer re-running full SP-09 browser suite
- **Recovery checkpoint requirements**: Checkpoint JSON after build and after browser suite

### `B2-W6-SP11-BUDGET-GATE` (Wave `W6` · Track `final-gate`)

- **Engineering objective**: Adjudicate SP-11 numerical performance thresholds once Owner freezes budgets from B2-W5-PERF-PROPOSAL (or record explicit Owner 'measure-only' waiver).
- **GitHub Issue & authority refs**: `GH #15 C64 (Decision 5)`, `shared-poc-register SP-11`
- **Input baseline SHA**: `B2-W4-SP11:accepted_sha`
- **Prerequisites & dependency type**: `B2-W5-PERF-PROPOSAL` (`conditional`: Owner freezes numerical performance budgets (or explicit measure-only ruling) on GH #15); `B2-W4-SP11` (`hard`: SP-11 binding measurements accepted on target candidate)
- **Allowed modification scope**: `isolated branch r2/sp-11-budget-gate: evidence/r2-sp-11-budget-gate/**`
- **Forbidden modification scope**: `main`, `dev`, `modifying frozen SP-11 raw measurements`
- **Expected artifacts**: Threshold adjudication TSV comparing measured values against Owner-frozen budgets + SHA256SUMS
- **Acceptance criteria**: Every frozen threshold evaluated deterministically PASS/FAIL with zero silent waivers
- **Negative tests**: Synthetic budget violation triggers FAIL
- **Evidence requirements**: branch SHA + remote readback; Owner budget-freeze GH #15 URL
- **Recommended Executor capability**: Suntory Integrator or Coding Executor
- **Independent Reviewer requirements**: Independent Reviewer verifying numeric comparisons against frozen Owner table
- **Recovery checkpoint requirements**: Stateless adjudication from frozen inputs

### `B2-W7-CONSOLIDATE` (Wave `W7` · Track `consolidation`)

- **Engineering objective**: Non-deadlocking Terminal Evidence Consolidation: aggregates all Round 2 executed tasks as soon as every active Wave 4–6 task reaches ANY terminal evidence state (evidence_accepted=true, regardless of gate_verdict=PASS or FAIL), eliminating Round 1 MC-04 deadlock.
- **GitHub Issue & authority refs**: `GH #28 MC-04 (C13/C14)`, `GH #15 C60/C64`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Prerequisites & dependency type**: `B2-W4-SP01` (`hard`: terminal evidence_accepted=true (PASS or FAIL)); `B2-W4-SP02` (`hard`: terminal evidence_accepted=true (PASS or FAIL)); `B2-W4-SP03` (`hard`: terminal evidence_accepted=true (PASS or FAIL)); `B2-W4-SP04` (`hard`: terminal evidence_accepted=true (PASS or FAIL)); `B2-W4-SP05` (`hard`: terminal evidence_accepted=true (PASS or FAIL)); `B2-W4-SP06` (`hard`: terminal evidence_accepted=true (PASS or FAIL)); `B2-W4-SP07-BASE` (`hard`: terminal evidence_accepted=true (PASS or FAIL)); `B2-W4-SP08` (`hard`: terminal evidence_accepted=true (PASS or FAIL)); `B2-W4-SP09-BASE` (`hard`: terminal evidence_accepted=true (PASS or FAIL)); `B2-W4-SP10` (`hard`: terminal evidence_accepted=true (PASS or FAIL)); `B2-W4-SP11` (`hard`: terminal evidence_accepted=true (PASS or FAIL)); `B2-W4-SP12` (`hard`: terminal evidence_accepted=true (PASS or FAIL)); `B2-W4-C3-ROUTERS` (`hard`: terminal evidence_accepted=true (PASS or FAIL)); `B2-W5-SP07-INCR` (`conditional`: if SP-07-BASE passed and INCR ran); `B2-W6-SP09-FINAL` (`conditional`: if ICR-OD-10 decided and SP-09-FINAL ran); `B2-W6-SP11-BUDGET-GATE` (`conditional`: if Perf Budget frozen and gate ran)
- **Allowed modification scope**: `isolated branch r2/closeout-consolidation: docs/analysis/r2-consolidation/**`
- **Forbidden modification scope**: `main`, `dev`, `historical Round 1 reports`, `promoting EVIDENCE_ACCEPTANCE to GATE_ACCEPTANCE`
- **Expected artifacts**: Round 2 Consolidated Evidence Matrix (separating execution_status, evidence_accepted, gate_verdict), Root Cause Delta Register, Telemetry & Case Study #28/#29 metrics
- **Acceptance criteria**: Every comment thread expanded (never --roots-only without thread expansion, eliminating Round 1 THEB-18 miss!); Exact arithmetic parity across status counts, run counts, and token usage; Zero conflation of EVIDENCE_ACCEPTANCE with GATE_ACCEPTANCE
- **Negative tests**: Presence of any gate_verdict=FAIL blocks B2-W7-FINAL-ACCEPT while still permitting B2-W7-CONSOLIDATE to report cleanly
- **Evidence requirements**: commit SHA + remote readback; remote ls-remote of all Round 2 branches; GH #15 & #28 summary checkpoints
- **Recommended Executor capability**: Suntory Independent Planner (Antigravity/Neon) or Suntory Integrator (OMP/GLM)
- **Independent Reviewer requirements**: Cross-provider independent Reviewer (strictly DIFFERENT provider/model from Consolidator — fixing Round 1 THEB-25 GLM-reviews-GLM blindspot!)
- **Recovery checkpoint requirements**: Stateless aggregation reproducible from git branches + Multica CLI JSON

### `B2-W7-FINAL-ACCEPT` (Wave `W7` · Track `acceptance-gate`)

- **Engineering objective**: Final Confirm & Combine — Overall Shared PoC Acceptance Gate: verifies ALL required SP Gates (SP-01..SP-12 incl. security subgates & G-P11-42) have independent GATE_ACCEPTANCE = PASS AND all 25/25 product Owner Decisions (incl. ICR-OD-05/08/10) are adjudicated on GH #15.
- **GitHub Issue & authority refs**: `GH #15`, `E112..E134/E145`, `THEB-24`
- **Input baseline SHA**: `B2-W7-CONSOLIDATE:accepted_sha`
- **Prerequisites & dependency type**: `B2-W7-CONSOLIDATE` (`hard`: Consolidated matrix independently reviewed PASS); `B2-W6-OD08-BRIEF` (`hard`: Owner ICR-OD-08 ruling verified on GH #15); `B2-W6-SP09-FINAL` (`hard`: SP-09 GATE_ACCEPTANCE = PASS); `B2-W6-SP11-BUDGET-GATE` (`hard`: SP-11 Budget Gate PASS or explicit Owner waiver)
- **Allowed modification scope**: `isolated branch r2/final-poc-acceptance: docs/analysis/r2-final-acceptance/**`
- **Forbidden modification scope**: `main`, `dev`, `merging to protected branches`, `authorizing SPEC Freeze/Gate B/PLAN/Release`
- **Expected artifacts**: Overall Shared PoC Acceptance Dossier for Owner sign-off
- **Acceptance criteria**: 100% of required SP Gates have independent GATE_ACCEPTANCE = PASS on the SAME frozen candidate lineage; Zero open blocking security subgates (SP-10-SECURITY, SP-12-SECURITY, G-P11-42); All 25/25 original product ODs adjudicated on GH #15; Explicitly states SPEC Freeze, Gate B, PLAN, and Release still require separate Owner authorization
- **Negative tests**: Any single gate with evidence_accepted=true but gate_verdict=FAIL forces Overall PoC Acceptance to FAIL/BLOCKED
- **Evidence requirements**: commit SHA + remote readback; complete SHA ledger; GH #15 final acceptance dossier
- **Recommended Executor capability**: Suntory Integrator + Independent Cross-Provider Audit (Codex/GPT-6.2 Sol High or Antigravity/Neon)
- **Independent Reviewer requirements**: Independent cross-provider final audit + explicit Owner approval on GH #15
- **Recovery checkpoint requirements**: Stateless audit over accepted W4–W7 SHAs
