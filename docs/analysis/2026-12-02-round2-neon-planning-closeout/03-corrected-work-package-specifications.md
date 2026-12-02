# Corrected Work-Package Specifications (B2-P1-A Closeout — 36 Work Packages & 9 External Gates)

> **Authority**: GH `#15` comments [`7331400326`](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7331400326), [`7332625189`](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7332625189), and [`7332868258`](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7332868258).
> **Supersedes**: `docs/analysis/2026-12-02-round2-neon-planning/03-work-package-specification.md` (preserved untouched at `57ad83fd5d9d7cdc4b2f121983d218d436c1dab0`).
> **Authorization Mode**: `PLANNING_ONLY` — documentation closeout only; does **not** authorize W0/W1+ execution, downstream task creation, or candidate freeze.
> **Source of Truth**: Generated deterministically from [`02-corrected-execution-dag.json`](02-corrected-execution-dag.json) (`suntory.b2-p1a.execution-dag/v2`).

## 1. External Authorization & Owner Decision Gates (9 First-Class DAG Nodes)

| Gate ID | Auth Level | Conditional? | Current Status | Authority Owner | Unlocks / Role |
| :--- | :---: | :---: | :--- | :--- | :--- |
| `GATE-AUTH-L0-PLAN-CORRECTION` | `L0` | No | `AUTHORIZED_NOW` | Owner (GH #15 C66 / THEB-26) | Documentation-only B2-P1-A correction and deterministic offline validation on isolated branch research/round2-neon-planning-closeout. Zero W0/W1+ execution, zero downstream Multica tasks, zero agent/runtime/ruleset edits. |
| `GATE-AUTH-L1-W0-SANDBOX` | `L1` | No | `LOCKED_PENDING_P1A_INDEPENDENT_REVIEW` | Owner (separate explicit comment on GH #15) | Authorizes W0 sandbox and qualification tasks ONLY (B2-W0-ERRATA, B2-W0-TOOLCHAIN, B2-W0-PERF-BASE, B2-W0-GM-POC, B2-W0-FAULT-POC) plus admin-only setup of BLK-07/BLK-08 sandbox preconditions. Has ZERO dependency on any W0 task output (eliminates N4 circularity). |
| `GATE-AUTH-L2-W1-ENGINEERING-RELEASE` | `L2` | No | `LOCKED_PENDING_W0_QUALIFICATION_AND_OWNER_RELEASE` | Owner (separate explicit comment on GH #15) | Explicit W0->W1 qualification and engineering release gate (N1 + N4). Requires independent review PASS on B2-W0-ERRATA, B2-W0-GM-POC, and B2-W0-FAULT-POC, verified active BLK-07 repository protection rulesets (with Owner-only bypass separated from shared DevBox agent credentials), verified BLK-08 production custom properties & recovery lane, and verified BLK-06 zero-overage subscription roster for any non-baseline route. |
| `GATE-AUTH-L3-POC7-DIGEST-FREEZE` | `L3` | No | `LOCKED_PENDING_W3_QPKG_AND_OWNER_FREEZE` | Owner (separate explicit comment on GH #15) | Separate Owner candidate digest freeze on GH #15 pinning exact immutable SHA-256 digests of suntory-theme-0.0.0-poc.7.tgz and suntory-theme-0.0.0-poc.8.tgz after independent B2-W3-QPKG-QUAL PASS and B2-W0-TOOLCHAIN PASS. Releases all 13 W4 tasks in parallel with ZERO global SP-01 Canary barrier. |
| `GATE-OWNER-ICR-OD-10-RULING` | `L4` | No | `OPEN_BY_DESIGN` | Owner (separate explicit comment on GH #15) | Owner final router architecture selection after independently accepted 4-router comparative evidence (B2-W5-OD10-BRIEF). Determines whether frozen poc.7 requires no candidate change (W6B resolves to NOT_RUN_CONDITIONAL) OR requires new candidate poc.9 (activating conditional Wave W6B under N3). |
| `GATE-AUTH-L4-POC9-DIGEST-FREEZE` | `L4` | Yes | `CONDITIONAL_LOCKED` | Owner (separate explicit comment on GH #15) | Conditional Owner digest freeze required whenever GATE-OWNER-ICR-OD-10-RULING produces a new candidate artifact (e.g., poc.9 / poc.10) differing from frozen poc.7. Unlocks mandatory zero-inheritance binding regression re-execution (B2-W6B-REGRESSION-GATES) and final SP-09/SP-11 gates on the new digest (N3). Resolves to NOT_RUN_CONDITIONAL if candidate digest is unchanged from poc.7. |
| `GATE-OWNER-PERF-BUDGET-FREEZE` | `L4` | Yes | `NOT_FROZEN_BY_DESIGN` | Owner (separate explicit comment on GH #15) | Owner numerical performance budget freeze (or explicit measure-only ruling) after B2-W5-PERF-PROPOSAL. Until frozen, SP-11 threshold comparisons remain NOT_VERIFIED. |
| `GATE-OWNER-ICR-OD-08-RULING` | `L4` | No | `OPEN_BY_DESIGN` | Owner (separate explicit comment on GH #15) | Owner incremental build policy ruling (ICR-OD-08) after B2-W6-OD08-BRIEF (strictly gated on E060: B2-W4-SP07-BASE GATE_PASS -> B2-W5-SP07-INCR). |
| `GATE-OWNER-OVERALL-POC-ACCEPTANCE` | `L4` | No | `LOCKED_PENDING_FINAL_ACCEPT` | Owner (separate explicit comment on GH #15) | Final Owner Shared PoC acceptance on GH #15 after B2-W7-FINAL-ACCEPT proves 100% single-digest binding GATE_PASS and 25/25 product ODs adjudicated. Strictly separate from Level L5 (SPEC Freeze, Gate B, PLAN, AUTH-07, general implementation, main/dev merge, Release), which remain LOCKED. |

## 2. Summary Index of All 36 Work Packages (Disjoint Ownership & Fenced Attempt Branches)

| Wave | Auth | Stable WP ID | Type | Review Tier | Canonical Branch | Exclusive `owned_paths` | Owner Decisions |
| :---: | :---: | :--- | :---: | :---: | :--- | :--- | :--- |
| `W0` | `L1` | `B2-W0-ERRATA` | `COORD` | `TIER_2_CRITICAL` | `task-dispatch` | `dispatch/**` | `BLK-01`, `BLK-02`, `ICR-OD-05`, `ICR-OD-10`, `Candidate_Remediation` |
| `W0` | `L1` | `B2-W0-TOOLCHAIN` | `EVIDENCE` | `TIER_2_CRITICAL` | `chore/r2-poc-toolchain` | `poc/shared-poc/toolchain/**`, `docs/analysis/r2-harness-inventory.tsv` | `BLK-02`, `G-P11-42`, `Candidate_Remediation` |
| `W0` | `L1` | `B2-W0-PERF-BASE` | `EVIDENCE` | `TIER_1_ROUTINE` | `research/r2-perf-benchmark` | `evidence/r2-perf-benchmark/**` | `Performance_Budget` |
| `W0` | `L1` | `B2-W0-GM-POC` | `EVIDENCE` | `TIER_2_CRITICAL` | `evidence/r2-q-gm-poc` | `evidence/r2-q-gm-poc/**` | `BLK-07`, `BLK-08` |
| `W0` | `L1` | `B2-W0-FAULT-POC` | `EVIDENCE` | `TIER_2_CRITICAL` | `evidence/r2-fault-poc` | `evidence/r2-fault-poc/**` | `BLK-06`, `BLK-08` |
| `W1` | `L2` | `B2-W1-CONFIG-DIAG-SEC` | `EVIDENCE` | `TIER_2_CRITICAL` | `fix/r2-wp-config-diag-sec` | `poc/shared-poc/theme/src/config.js`, `poc/shared-poc/theme/src/config.d.ts`, `poc/shared-poc/theme/bin/cli.mjs`, `poc/shared-poc/theme/src/server-boundary.js`, `poc/shared-poc/c2/overrides/src/config.js`, `poc/shared-poc/c2/overrides/src/config.d.ts`, `poc/shared-poc/scripts/config-diag-selftest.mjs` | `BLK-01`, `Candidate_Remediation`, `G-P11-42` |
| `W1` | `L2` | `B2-W1-TAX-ID-LEGACY` | `EVIDENCE` | `TIER_1_ROUTINE` | `fix/r2-wp-tax-id-legacy` | `poc/shared-poc/theme/src/taxonomy.js`, `poc/shared-poc/theme/src/content-tree.js`, `poc/shared-poc/theme/src/identity.js`, `poc/shared-poc/theme/src/collections.js`, `poc/shared-poc/theme/src/collections.d.ts`, `poc/shared-poc/theme/src/legacy.js`, `poc/shared-poc/scripts/tax-id-legacy-selftest.mjs` | `BLK-01`, `BLK-02`, `Candidate_Remediation` |
| `W1` | `L2` | `B2-W1-ATTACH-CONTAIN` | `EVIDENCE` | `TIER_2_CRITICAL` | `fix/r2-wp-attach-contain` | `poc/shared-poc/theme/src/attachments.js`, `poc/shared-poc/scripts/attachments-selftest.mjs` | `BLK-01`, `ICR-OD-05`, `Candidate_Remediation` |
| `W1` | `L2` | `B2-W1-SURFACES-FEEDS-INDEX` | `EVIDENCE` | `TIER_1_ROUTINE` | `fix/r2-wp-surfaces-feeds-index` | `poc/shared-poc/theme/src/publication.js`, `poc/shared-poc/theme/src/paths.js`, `poc/shared-poc/theme/src/respond.js`, `poc/shared-poc/theme/src/data.js`, `poc/shared-poc/theme/src/views/**`, `poc/shared-poc/theme/src/routes/default/index-export.json.js`, `poc/shared-poc/theme/src/routes/locale/[locale]/index-export.json.js`, `poc/shared-poc/c2/overrides/src/respond.js`, `poc/shared-poc/scripts/surfaces-selftest.mjs` | `BLK-01`, `BLK-02`, `Candidate_Remediation` |
| `W1` | `L2` | `B2-W1-PAGEFIND` | `EVIDENCE` | `TIER_1_ROUTINE` | `fix/r2-wp-pagefind` | `poc/shared-poc/theme/src/search-pagefind.js`, `poc/shared-poc/scripts/pagefind-selftest.mjs` | `BLK-01`, `Candidate_Remediation` |
| `W2` | `L2` | `B2-W2-CANDIDATE-INTEGRATE` | `EVIDENCE` | `TIER_2_CRITICAL` | `poc/r2-candidate-poc7` | `poc/shared-poc/theme/index.js`, `poc/shared-poc/theme/index.d.ts`, `poc/shared-poc/theme/package.json`, `poc/shared-poc/theme/README.md`, `poc/shared-poc/c2/overrides/package.json`, `poc/shared-poc/scripts/build-qpkg-poc7.sh`, `poc/shared-poc/scripts/build-qpkg-poc8.sh`, `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.7.tgz`, `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.8.tgz`, `poc/shared-poc/artifacts/provenance-poc7.json`, `poc/shared-poc/artifacts/provenance-poc8.json` | `BLK-01`, `Candidate_Remediation`, `G-P11-42` |
| `W3` | `L2` | `B2-W3-QPKG-QUAL` | `GATE` | `TIER_2_CRITICAL` | `qualification/r2-qpkg-poc7` | `docs/evidence/r2-qpkg-poc7/**` | `BLK-01`, `Candidate_Remediation` |
| `W4` | `L3` | `B2-W4-SP01` | `GATE` | `TIER_1_ROUTINE` | `r2/sp-01-poc` | `evidence/r2-sp-01/**` | `BLK-01`, `Candidate_Remediation` |
| `W4` | `L3` | `B2-W4-SP02` | `GATE` | `TIER_1_ROUTINE` | `r2/sp-02-poc` | `evidence/r2-sp-02/**` | `ICR-OD-05`, `Candidate_Remediation` |
| `W4` | `L3` | `B2-W4-SP03` | `GATE` | `TIER_1_ROUTINE` | `r2/sp-03-poc` | `evidence/r2-sp-03/**` | `Candidate_Remediation` |
| `W4` | `L3` | `B2-W4-SP04` | `GATE` | `TIER_1_ROUTINE` | `r2/sp-04-poc` | `evidence/r2-sp-04/**` | `BLK-02`, `Candidate_Remediation` |
| `W4` | `L3` | `B2-W4-SP05` | `GATE` | `TIER_1_ROUTINE` | `r2/sp-05-poc` | `evidence/r2-sp-05/**` | `BLK-02`, `Candidate_Remediation` |
| `W4` | `L3` | `B2-W4-SP06` | `GATE` | `TIER_1_ROUTINE` | `r2/sp-06-poc` | `evidence/r2-sp-06/**` | `Candidate_Remediation` |
| `W4` | `L3` | `B2-W4-SP07-BASE` | `GATE` | `TIER_1_ROUTINE` | `r2/sp-07-base-poc` | `evidence/r2-sp-07-base/**` | `Candidate_Remediation`, `ICR-OD-08` |
| `W4` | `L3` | `B2-W4-SP08` | `GATE` | `TIER_2_CRITICAL` | `r2/sp-08-poc` | `evidence/r2-sp-08/**` | `G-P11-42`, `Candidate_Remediation` |
| `W4` | `L3` | `B2-W4-SP09-BASE` | `EVIDENCE` | `TIER_1_ROUTINE` | `r2/sp-09-base` | `evidence/r2-sp-09-base/**` | `ICR-OD-10`, `Candidate_Remediation` |
| `W4` | `L3` | `B2-W4-SP10` | `GATE` | `TIER_2_CRITICAL` | `r2/sp-10-poc` | `evidence/r2-sp-10/**` | `BLK-01`, `BLK-02`, `ICR-OD-05`, `Candidate_Remediation` |
| `W4` | `L3` | `B2-W4-SP11` | `GATE` | `TIER_1_ROUTINE` | `r2/sp-11-poc` | `evidence/r2-sp-11/**` | `Performance_Budget`, `Candidate_Remediation` |
| `W4` | `L3` | `B2-W4-SP12` | `GATE` | `TIER_2_CRITICAL` | `r2/sp-12-poc` | `evidence/r2-sp-12/**` | `BLK-01`, `G-P11-42`, `Candidate_Remediation` |
| `W4` | `L3` | `B2-W4-C3-ROUTERS` | `EVIDENCE` | `TIER_2_CRITICAL` | `r2/c3-four-routers` | `poc/shared-poc/router-variants/**`, `evidence/r2-c3-routers/**` | `ICR-OD-10`, `Performance_Budget` |
| `W5` | `L3` | `B2-W5-SP07-INCR` | `EVIDENCE` | `TIER_1_ROUTINE` | `r2/sp-07-incr` | `evidence/r2-sp-07-incr/**` | `ICR-OD-08` |
| `W5` | `L3` | `B2-W5-OD10-BRIEF` | `COORD` | `TIER_2_CRITICAL` | `r2/brief-od10` | `docs/analysis/r2-brief-od10/**` | `ICR-OD-10` |
| `W5` | `L3` | `B2-W5-PERF-PROPOSAL` | `COORD` | `TIER_2_CRITICAL` | `research/r2-perf-proposal` | `docs/analysis/r2-performance-budget-proposal.md` | `Performance_Budget` |
| `W6` | `L3` | `B2-W6-OD08-BRIEF` | `COORD` | `TIER_2_CRITICAL` | `r2/brief-od08` | `docs/analysis/r2-brief-od08/**` | `ICR-OD-08` |
| `W6` | `L4` | `B2-W6-SP09-FINAL` | `GATE` | `TIER_2_CRITICAL` | `r2/sp-09-final` | `evidence/r2-sp-09-final/**` | `ICR-OD-10` |
| `W6` | `L4` | `B2-W6-SP11-BUDGET-GATE` | `GATE` | `TIER_2_CRITICAL` | `r2/sp-11-budget-gate` | `evidence/r2-sp-11-budget-gate/**` | `Performance_Budget` |
| `W7` | `L3` | `B2-W7-CONSOLIDATE` | `COORD` | `TIER_2_CRITICAL` | `r2/closeout-consolidation` | `docs/analysis/r2-consolidation/**` | `BLK-06`, `BLK-08` |
| `W7` | `L4` | `B2-W7-FINAL-ACCEPT` | `GATE` | `TIER_2_CRITICAL` | `r2/final-poc-acceptance` | `docs/analysis/r2-final-acceptance/**` | `ICR-OD-05`, `ICR-OD-08`, `ICR-OD-10`, `Candidate_Remediation`, `G-P11-42`, `Performance_Budget`, `BLK-01`, `BLK-02`, `BLK-06`, `BLK-07`, `BLK-08` |
| `W6B` | `L4` | `B2-W6B-ROUTER-INTEGRATE` | `EVIDENCE` | `TIER_2_CRITICAL` | `poc/r2-candidate-poc9` | `poc/shared-poc/router-integration-poc9/**`, `poc/shared-poc/scripts/build-qpkg-poc9.sh`, `poc/shared-poc/scripts/build-qpkg-poc10.sh`, `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.9.tgz`, `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.10.tgz`, `poc/shared-poc/artifacts/provenance-poc9.json`, `poc/shared-poc/artifacts/provenance-poc10.json` | `ICR-OD-10`, `BLK-01`, `Candidate_Remediation` |
| `W6B` | `L4` | `B2-W6B-QPKG-QUAL` | `GATE` | `TIER_2_CRITICAL` | `qualification/r2-qpkg-poc9` | `docs/evidence/r2-qpkg-poc9/**` | `ICR-OD-10`, `BLK-01`, `Candidate_Remediation` |
| `W6B` | `L4` | `B2-W6B-REGRESSION-GATES` | `GATE` | `TIER_2_CRITICAL` | `r2/poc9-binding-regression` | `evidence/r2-poc9-regression/**` | `ICR-OD-10`, `Candidate_Remediation`, `G-P11-42`, `ICR-OD-05`, `Performance_Budget` |

## 3. Complete Specifications (All 14 Mandatory Fields + Governance/Ownership/Fencing Extensions)

### `B2-W0-ERRATA` (Wave `W0` · Auth `L1` · Track `governance` · Type `COORD` · `TIER_2_CRITICAL`)

- **Engineering objective**: Publish versioned Round 2 Frozen Contract Pack and non-overwriting authority errata implementing accepted BLK-01=A (independent disposable poc.7 lineage from research/shared-poc-candidates@921d3ec18709e9ecc53c74bd5ee7469ee08a3baa + per-item AUTH-08 applicability matrix), accepted BLK-02=A (uniform locale-qualified Feed URN urn:post:<declaredId>:<locale> for all locales including default, specifying canonical BCP-47 lowercase locale normalization, RFC 8141 unambiguous encoding, missing declaredId policy without silent fallback redefinition, collision semantics, rename/move invariance, and non-overwriting Q-FIXTURE migration mapping), Q-SP dual-digest labels (68eee1ec payload vs 9d8975bf file), shared-poc-protocol.md §6 resolution, and frozen ICR-OD-10 A/B/C/D->(a)-(d) experimental router binding.
- **GitHub Issue & authority refs**: `GH #15 C55/C57/C58/C64 (7331400326)`, `GH #15 C66 (7332868258: BLK-01=A, BLK-02=A)`, `GH #28 MC-09/MC-11`, `audit-and-analysis@2d3be761`, `Q-FIXTURE@0e108359`, `Q-SP@8559fc22`
- **Owner Decision refs**: `BLK-01`, `BLK-02`, `ICR-OD-05`, `ICR-OD-10`, `Candidate_Remediation`
- **Input baseline SHA**: `2d3be761df75c10dbc72c2dbb0c8573941d47c70`
- **Candidate lineage**: `governance-contract-only`
- **Canonical promoted branch**: `task-dispatch` (Executor isolated attempt branch: `attempt/b2-w0-errata/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L1-W0-SANDBOX` (`hard` · predicate: `owner_l1_w0_sandbox_authorized` — Explicit Owner L1 W0 sandbox authorization required before creating or executing any W0 task)
- **Exclusive `owned_paths`**: `dispatch/**`
- **Allowed modification scope**: `task-dispatch branch: dispatch/<utc-ts>/PROJECT.md, errata/, router-binding.json, contract-manifest.json`
- **Forbidden modification scope**: `main`, `dev`, `audit-and-analysis`, `research/*`, `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.[1-6].tgz`, `existing Round 1 evidence branches`
- **Expected artifacts**: Frozen Contract Pack directory on task-dispatch branch; SHA256SUMS; machine-readable router-binding.json; versioned errata TSV
- **Acceptance criteria**: Every cited digest independently recomputed against remote git blobs with zero mismatches; Both Q-SP fixture-spec digests explicitly labeled (spec_payload_digest=68eee1ec... and file_sha256=9d8975bf...); A/B/C/D -> (a)/(b)/(c)/(d) binding unambiguous and machine-readable; Zero mutations to frozen research branches or product branches; BLK-01=A: AUTH-08 per-item applicability matrix distinguishes dev monolith fixes from suntory-theme candidate package obligations; BLK-02=A: versioned Feed URN errata specifies canonical locale normalization, unambiguous RFC 8141 encoding, missing declaredId policy, collision rules, rename/move invariance, and non-overwriting Q-FIXTURE supersession mapping
- **Negative tests**: Digest verification fails closed (exit != 0) when a single byte of any pinned blob is mutated; Missing referenced authority section triggers explicit FAIL rather than silent fallback; Missing declaredId or unescaped ':' inside declaredId fails Feed URN errata validation rather than silently redefining fallback identity; Any mutation attempt against frozen Q-FIXTURE@0e108359 or historical sp-*-poc/evid refs fails closed
- **Evidence requirements**: dispatch commit SHA + remote ls-remote readback; digest verification log; SHA256SUMS
- **Recommended Executor capability**: Suntory Integrator (OMP/GLM baseline) or Planner-assisted synthesis (Antigravity/Neon) — deterministic docs/verification task
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Independent cross-provider review verifying every blob hash and confirming zero protected/frozen branch mutation — must verify distinct effective underlying model family/provider (not harness label alone), distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Checkpoint JSON after errata generation and prior to dispatch branch push; stateless resume from branch tip [N7: write strictly to isolated attempt branch attempt/b2-w0-errata/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W0-TOOLCHAIN` (Wave `W0` · Auth `L1` · Track `infrastructure` · Type `EVIDENCE` · `TIER_2_CRITICAL`)

- **Engineering objective**: Audit Round 1's 94 harness scripts (16,441 lines across 13 branches) and extract a minimal, pinned, self-tested shared PoC verification library (frozen digest verification, packed npm/pnpm consumer runner, PID-tracked bounded server runner eliminating MC-07 pgrep self-match, unified strict OUT-0488 migration-message assertion, BLK-02=A uniform urn:post:<declaredId>:<locale> feed assertion helper, RC-11 non-legacy mirror probe, secret-redacting suntory.checkpoint/v2 validator, N7 promotion fence verifier, and deterministic TSV/SHA256SUMS generator).
- **GitHub Issue & authority refs**: `GH #28 MC-07/MC-16`, `GH #29 ST-CS-10/13 (C3)`, `GH #15 C64`, `GH #15 C66 (7332868258: BLK-02=A, N2, N7)`
- **Owner Decision refs**: `BLK-02`, `G-P11-42`, `Candidate_Remediation`
- **Input baseline SHA**: `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`
- **Candidate lineage**: `research/shared-poc-candidates@921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`
- **Canonical promoted branch**: `chore/r2-poc-toolchain` (Executor isolated attempt branch: `attempt/b2-w0-toolchain/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L1-W0-SANDBOX` (`hard` · predicate: `owner_l1_w0_sandbox_authorized` — Explicit Owner L1 W0 sandbox authorization required before toolchain extraction); `B2-W0-ERRATA` (`informational` · predicate: `non_blocking_schema_alignment` — Align errata digest labels and BLK-02 uniform URN grammar with shared toolchain verifier)
- **Exclusive `owned_paths`**: `poc/shared-poc/toolchain/**`, `docs/analysis/r2-harness-inventory.tsv`
- **Allowed modification scope**: `isolated branch chore/r2-poc-toolchain: poc/shared-poc/toolchain/**`; `docs/analysis/r2-harness-inventory.tsv`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/theme/**`, `poc/shared-poc/artifacts/**`, `all Round 1 sp-*-poc/evid branches`
- **Expected artifacts**: poc/shared-poc/toolchain/ (lib + self-tests); harness reuse inventory TSV (REUSE_AS_IS/EXTRACT_COMMON/KEEP_TASK_SPECIFIC/RETIRE_WITH_PROVENANCE); self-test & parity verification logs
- **Acceptance criteria**: 100% self-test PASS covering positive, negative, and failure-propagation cases; Unified OUT-0488 assertion fails on C1 poc.5 (reproducing SP-08 FAIL, rejecting SP-12 weak exit-code-only PASS); PID-tracked server helper never uses unanchored pgrep and cleans up child process tree cleanly; RC-11 mirror probe preserves OUT-0266 legacy fail-closed negative control while observing non-legacy downstream surfaces; Toolchain is strictly outside suntory-theme npm tarball files whitelist; Uniform urn:post:<declaredId>:<locale> feed verifier covers default and non-default locales per BLK-02=A without modifying frozen Q-FIXTURE; Includes secret-redacting suntory.checkpoint/v2 schema validator and N7 fence-epoch promotion verifier
- **Negative tests**: Mutated C1 byte triggers non-zero exit before consumer build; Missing mandatory assertion row fails aggregation (never silent PASS); Injected non-naming CONFIG_UNKNOWN_KEY fails OUT-0488 negative control; Simulated orphan background child process is detected and terminated by exact PID/PGID
- **Evidence requirements**: commit SHA + remote readback; self-test stdout/exit logs; parity comparison against Round 1 SP-01/SP-05/SP-08 outputs on immutable poc.5; SHA256SUMS
- **Recommended Executor capability**: High-reliability coding Executor (Claude Code + DeepSeek Flash or W0-qualified subscription-only W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified) Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Independent cross-provider Reviewer re-running full self-test suite and negative controls in clean scratch — must verify distinct effective underlying model family/provider (not harness label alone), distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Checkpoint JSON after inventory TSV, after library implementation, and after self-test parity run [N7: write strictly to isolated attempt branch attempt/b2-w0-toolchain/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W0-PERF-BASE` (Wave `W0` · Auth `L1` · Track `research` · Type `EVIDENCE` · `TIER_1_ROUTINE`)

- **Engineering objective**: Design reproducible benchmark methodology and collect baseline build/output/runtime measurements for Firefly (dev@f3f1c085), Hugo baseline, Astro Minimal, and immutable C1 (poc.5) on matched content/environment with explicit comparability disclaimers (Owner Decision Performance Budget = A, Phase 1).
- **GitHub Issue & authority refs**: `GH #15 C64 (Decision 5)`, `GH #29 ST-CS-09`, `SP-11 THEB-18`
- **Owner Decision refs**: `Performance_Budget`
- **Input baseline SHA**: `f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2`
- **Candidate lineage**: `comparative-baselines-only (dev@f3f1c085 + immutable poc.5)`
- **Canonical promoted branch**: `research/r2-perf-benchmark` (Executor isolated attempt branch: `attempt/b2-w0-perf-base/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L1-W0-SANDBOX` (`hard` · predicate: `owner_l1_w0_sandbox_authorized` — Explicit Owner L1 W0 sandbox authorization required before benchmark baseline collection); `B2-W0-ERRATA` (`informational` · predicate: `non_blocking_contract_reference` — Align benchmark corpus comparability notes with pinned contract pack)
- **Exclusive `owned_paths`**: `evidence/r2-perf-benchmark/**`
- **Allowed modification scope**: `isolated branch research/r2-perf-benchmark: evidence/r2-perf-benchmark/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/theme/**`, `frozen research branches`
- **Expected artifacts**: benchmark methodology doc; reproducible benchmark scripts; baseline metrics TSV/JSON (Firefly, Hugo, Astro Minimal, C1 poc.5); expanded OUT-0399 runtime network probe harness
- **Acceptance criteria**: Matched synthetic corpus (including scale-300 non-free-tag-compatible baseline plus exact comparability notes); Captures cold/warm build wall clock, peak RSS, total dist bytes, HTML/JS/CSS bytes, and headless Chromium lab CWV + external network request count (OUT-0399); Explicitly marks numerical thresholds NOT_FROZEN (no unilateral budget adjudication)
- **Negative tests**: Injected external script/font request is caught by OUT-0399 runtime network probe; Corrupted timing run or failed build aborts benchmark aggregation (non-zero exit)
- **Evidence requirements**: commit SHA + remote readback; raw benchmark logs & machine specs; SHA256SUMS
- **Recommended Executor capability**: Coding Executor with Playwright/browser tooling on DevBox (Claude Code + DeepSeek Flash or W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_1_ROUTINE / N5] Independent Reviewer reproducing at least 1 baseline benchmark run and negative probe check — requires distinct effective underlying model family/provider, distinct author identity, and independent clean-scratch rerun.
- **Recovery checkpoint requirements**: Checkpoint JSON per target baseline (Firefly/Hugo/Astro Minimal/C1) so partial benchmark runs resume cleanly [N7: write strictly to isolated attempt branch attempt/b2-w0-perf-base/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W0-GM-POC` (Wave `W0` · Auth `L1` · Track `platform-qualification` · Type `EVIDENCE` · `TIER_2_CRITICAL`)

- **Engineering objective**: Execute Q-GM GitHub–Multica governance sandbox PoC implementing BLK-07=A (layered repository protection verification against empirically verified CI contexts quality, Astro Check for Node.js 22/24, Astro Build for Node.js 22/24, exact frozen ref inventory, and Owner-only bypass separation from shared DevBox markd3ng admin credentials) and BLK-08=A (full native-first Multica governance with 5 structured properties WP ID, Acceptance Type [EVIDENCE/GATE/COORD], Gate Verdict [PENDING/PASS/FAIL/NOT_VERIFIED], Target Candidate, Recovery State [NONE/CHECKPOINTED/RECOVERING/EXHAUSTED], legacy THEB-3..24 wakeup/resource audit, and thin deterministic N2 terminal-state reconciliation negative controls) on one Owner-designated sandbox issue.
- **GitHub Issue & authority refs**: `GH #28 MC-18 (C15)`, `GH #15 C64 (7331400326)`, `GH #15 C66 (7332868258: BLK-07=A, BLK-08=A, N1, N2)`
- **Owner Decision refs**: `BLK-07`, `BLK-08`
- **Input baseline SHA**: `f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2`
- **Candidate lineage**: `sandbox-governance-only`
- **Canonical promoted branch**: `evidence/r2-q-gm-poc` (Executor isolated attempt branch: `attempt/b2-w0-gm-poc/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L1-W0-SANDBOX` (`hard` · predicate: `owner_l1_w0_sandbox_authorized` — Explicit Owner L1 sandbox issue authorization required for Q-GM PoC)
- **Exclusive `owned_paths`**: `evidence/r2-q-gm-poc/**`
- **Allowed modification scope**: `One Owner-designated sandbox GitHub issue + one Multica sandbox issue + isolated attempt branch promoted to evidence/r2-q-gm-poc: evidence/r2-q-gm-poc/**`
- **Forbidden modification scope**: `GH #1..#29`, `Project #19 production items`, `main`, `dev`, `existing Multica agents/workflows`
- **Expected artifacts**: Q-GM verification report; tested CLI command transcript; negative-control logs; rollback/disable runbook
- **Acceptance criteria**: Verifies GitHub issue <-> Project #19 item <-> Multica issue UUID <-> PR <-> SHA traceability round-trip on sandbox issue only; Verifies PR auto-complete OFF prevents premature Done and confirms allow_auto_merge=false on Suntory; BLK-07=A: Verifies exact GitHub ruleset specs (required CI contexts quality, Astro Check for Node.js 22/24, Astro Build for Node.js 22/24; frozen refs lock; isolated execution branches writable; Owner-only emergency bypass separated from shared DevBox agent credentials); BLK-08=A: Verifies all 5 native custom properties and strict separation of Recovery State from Gate Verdict plus legacy Round 1 wakeup/resource audit report; N2: Verifies terminal-state reconciliation detects TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, and NOT_RUN_CONDITIONAL without deadlocking consolidation
- **Negative tests**: Non-Owner GitHub comment is rejected and triggers no transition; Duplicate webhook/sync replay creates zero duplicate Multica issues or comments; Simulated gh API failure preserves local reconciliation queue without corrupting status; Shared DevBox agent credential attempting direct push/bypass to protected or frozen ref is rejected (never mistaken for Owner-only emergency bypass); Missing or REJECTED evidence attempting to set Gate Verdict=PASS is rejected (forced to NOT_VERIFIED or FAIL)
- **Evidence requirements**: sanitized CLI/API logs; sandbox issue links; commit SHA on evidence branch
- **Recommended Executor capability**: Suntory Integrator (OMP/GLM) or Antigravity/Neon
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Independent Reviewer verifying zero mutation to GH #1..#29 or production Project #19 items — must verify distinct effective underlying model family/provider (not harness label alone), distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Checkpoint JSON recording sandbox issue IDs before/after each negative test [N7: write strictly to isolated attempt branch attempt/b2-w0-gm-poc/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W0-FAULT-POC` (Wave `W0` · Auth `L1` · Track `platform-qualification` · Type `EVIDENCE` · `TIER_2_CRITICAL`)

- **Engineering objective**: Execute isolated 7-scenario synthetic fault-injection PoC on a single sandbox Multica issue validating N7 fenced recovery ownership (monotonic fence_epoch + lease_id + isolated per-attempt branches attempt/<wp>/e<epoch>-<run> + single authorized promotion + stale-writer and returning-old-host rejection + no forced cleanup of unrecovered work + secret-redaction check), BLK-08 fixed in_progress workflow-handler avoidance, BLK-06 subscription-only zero-overage CLI check and quota-pool verification for non-baseline candidate routes, and bounded exhaustion into Recovery State=EXHAUSTED / execution_disposition=TERMINAL_BLOCKED / Gate Verdict=NOT_VERIFIED with zero real paid quota spend.
- **GitHub Issue & authority refs**: `GH #28 MC-17 (C8/C9)`, `GH #15 C64 (7331400326)`, `GH #15 C66 (7332868258: BLK-06=B, BLK-08=A, N1, N6, N7)`
- **Owner Decision refs**: `BLK-06`, `BLK-08`
- **Input baseline SHA**: `f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2`
- **Candidate lineage**: `sandbox-recovery-only`
- **Canonical promoted branch**: `evidence/r2-fault-poc` (Executor isolated attempt branch: `attempt/b2-w0-fault-poc/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L1-W0-SANDBOX` (`hard` · predicate: `owner_l1_w0_sandbox_authorized` — Explicit Owner L1 sandbox authorization required for 7-scenario fault-injection PoC)
- **Exclusive `owned_paths`**: `evidence/r2-fault-poc/**`
- **Allowed modification scope**: `One sandbox Multica issue + disposable attempt branches attempt/b2-w0-fault-poc/e<epoch>-<run> promoted to evidence/r2-fault-poc: evidence/r2-fault-poc/**`
- **Forbidden modification scope**: `main`, `dev`, `existing Round 1 tasks`, `paid quota exhaustion`, `production agent configs`
- **Expected artifacts**: Fault-injection test report; sample valid checkpoint JSON artifacts; verified task.failed wakeup trace; recovery runbook
- **Acceptance criteria**: All 7 synthetic fault scenarios PASS (mid-task interrupt/checkpoint resume, deterministic product FAIL non-escalation, fixed in_progress handler avoidance, dirty worktree preservation, bounded all-routes-exhausted stop, partitioned stale-writer / old-host return rejection, secret-leak checkpoint rejection & unrecovered-work preservation); Replacement Executor writes strictly to isolated attempt/b2-w0-fault-poc/e<k+1>-<run> branch and resumes solely from suntory.checkpoint/v2 JSON + pushed git commit without original transcript; Single Authorized Promoter rejects any commit/comment with fence_epoch < active_fence_epoch or mismatched lease_id; prior attempt branch is preserved read-only without forced cleanup; BLK-06=B: Verifies actual model, auth, zero-overage setting, and quota-pool independence for any non-baseline candidate route (Cursor Composer 2.5 Standard / Codex Sol) before L2 release, recording unpriced Multica telemetry as UNKNOWN (never $0)
- **Negative tests**: Deterministic product test FAIL is NOT misclassified as quota failover; Returning stale writer from epoch k after epoch k+1 fenced handoff is rejected at promotion and comment layers (STALE_EPOCH_REJECTED) without corrupting canonical branch; Corrupted/missing checkpoint JSON or checkpoint containing secret token/local path fails closed; All-routes-exhausted state stops cleanly at Recovery State=EXHAUSTED, execution_disposition=TERMINAL_BLOCKED, Gate Verdict=NOT_VERIFIED with zero automatic paid escalation
- **Evidence requirements**: Multica run IDs & timeline JSON; wakeup event logs; git worktree state snapshots; SHA256SUMS
- **Recommended Executor capability**: Paired test: primary included-route Executor (zero incremental API spend) + distinct recovery Executor across runtimes
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Independent Reviewer verifying run timelines, no paid quota spend, and zero protected ref changes — must verify distinct effective underlying model family/provider (not harness label alone), distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Self-validating: every synthetic injection step writes and verifies the v1 checkpoint schema [N7: write strictly to isolated attempt branch attempt/b2-w0-fault-poc/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W1-CONFIG-DIAG-SEC` (Wave `W1` · Auth `L2` · Track `candidate-remediation` · Type `EVIDENCE` · `TIER_2_CRITICAL`)

- **Engineering objective**: Repair config diagnostics (G-P11-42 OUT-0488 removed-key migration diagnostic naming removed keys; OUT-0431 deprecated-key WARN + build succeeds; OUT-0439 missing-schema exit 2 + 'run astro sync'), implement devPrivatePreview opt-in (OUT-0387, default off, prod fail-closed), add taxonomy config slug collision & reserved-segment checks (OUT-0348, OUT-0349), and add RH-33/G-P11-30 server-only config client-import boundary module.
- **GitHub Issue & authority refs**: `GH #5`, `GH #7`, `GH #16`, `GH #19`, `GH #22`, `GH #15 C64 (G-P11-42 A)`, `RC-08/RC-09/SP-04/SP-12`
- **Owner Decision refs**: `BLK-01`, `Candidate_Remediation`, `G-P11-42`
- **Input baseline SHA**: `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`
- **Candidate lineage**: `disposable-poc7-from-921d3ec1`
- **Canonical promoted branch**: `fix/r2-wp-config-diag-sec` (Executor isolated attempt branch: `attempt/b2-w1-config-diag-sec/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L2-W1-ENGINEERING-RELEASE` (`hard` · predicate: `owner_l2_w1_engineering_release_authorized` — N1/N4: W1 candidate remediation requires qualified W0 gates and explicit Owner L2 engineering release); `B2-W0-ERRATA` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Pins BLK-01 independent lineage, AUTH-08 applicability & G-P11-42 contract errata)
- **Exclusive `owned_paths`**: `poc/shared-poc/theme/src/config.js`, `poc/shared-poc/theme/src/config.d.ts`, `poc/shared-poc/theme/bin/cli.mjs`, `poc/shared-poc/theme/src/server-boundary.js`, `poc/shared-poc/c2/overrides/src/config.js`, `poc/shared-poc/c2/overrides/src/config.d.ts`, `poc/shared-poc/scripts/config-diag-selftest.mjs`
- **Allowed modification scope**: `isolated worktree branch fix/r2-wp-config-diag-sec:`; `poc/shared-poc/theme/src/config.js`; `poc/shared-poc/theme/src/config.d.ts`; `poc/shared-poc/theme/bin/cli.mjs`; `poc/shared-poc/theme/src/server-boundary.js (new)`; `poc/shared-poc/c2/overrides/src/config.js`; `poc/shared-poc/c2/overrides/src/config.d.ts`; `poc/shared-poc/scripts/config-diag-selftest.mjs (new)`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/theme/src/taxonomy.js`, `src/content-tree.js`, `src/identity.js`, `src/publication.js`, `src/paths.js`, `src/respond.js`, `src/views/**`, `index.js`, `package.json`, `frozen tarballs`
- **Expected artifacts**: Committed changes on fix/r2-wp-config-diag-sec; config-diag-selftest.mjs passing report; RH-33 client-import guard module
- **Acceptance criteria**: OUT-0488: removed.music.enable / removed.gallery.enable fail closed with migration diagnostic explicitly naming the removed key; OUT-0431: known deprecated keys emit structured WARN with replacement and exit 0; OUT-0439: missing generated schema emits actionable 'run astro sync' diagnostic and exits 2; OUT-0387: devPrivatePreview defaults false; explicit opt-in exposes private preview in dev only, never in prod; OUT-0348/OUT-0349: same-locale term slug collision and reserved term segment fail closed naming colliding terms/segments; RH-33/G-P11-30: client bundle import of suntory-theme/config fails with explicit boundary error naming import & boundary
- **Negative tests**: devPrivatePreview=true during production build still excludes private content (fail-closed); Unknown non-deprecated/non-removed key still fails closed with value redaction; Secret env var injected in test never leaks into publicProjection output (G-P11-31b)
- **Evidence requirements**: commit SHA + remote readback; self-test stdout + exit codes; git diff --stat confirming exclusive file ownership
- **Recommended Executor capability**: High-reliability coding Executor (Claude Code + DeepSeek Flash or W0-qualified subscription-only W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified) Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Independent cross-provider Reviewer checking exclusive file boundaries and re-executing self-tests — must verify distinct effective underlying model family/provider (not harness label alone), distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Checkpoint JSON before/after each sub-requirement (G-P11-42, OUT-0431/0439, OUT-0387, OUT-0348/0349, RH-33) [N7: write strictly to isolated attempt branch attempt/b2-w1-config-diag-sec/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W1-TAX-ID-LEGACY` (Wave `W1` · Auth `L2` · Track `candidate-remediation` · Type `EVIDENCE` · `TIER_1_ROUTINE`)

- **Engineering objective**: Implement ICR-OD-06(a) optional taxonomy registry with implicit free-tag fallback (RC-01), BLK-02=A uniform locale-qualified feed identity normalization/collision checks (urn:post:<declaredId>:<locale> for all locales including default, canonical BCP-47 lowercase locale normalization, RFC 8141 encoding, fatal duplicate declaredId & normalized URN collision naming both source paths, without silently redefining missing declaredId fallback), full reserved-segment list in OUT-0344 diagnostic, fix content-tree.js:92 double-locale urlId bug on non-default locales, and implement OD-02/05 per-entry legacy gallery quarantine WARN (OUT-0361) while preserving fail-closed rejection on legacy encrypted entries (OUT-0266).
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C37/C39/C40/C42/C64`, `GH #16`, `RC-01/RC-03/RC-04(OUT-0361)`, `GH #15 C66 (7332868258: BLK-01=A, BLK-02=A)`
- **Owner Decision refs**: `BLK-01`, `BLK-02`, `Candidate_Remediation`
- **Input baseline SHA**: `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`
- **Candidate lineage**: `disposable-poc7-from-921d3ec1`
- **Canonical promoted branch**: `fix/r2-wp-tax-id-legacy` (Executor isolated attempt branch: `attempt/b2-w1-tax-id-legacy/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L2-W1-ENGINEERING-RELEASE` (`hard` · predicate: `owner_l2_w1_engineering_release_authorized` — N1/N4: W1 candidate remediation requires qualified W0 gates and explicit Owner L2 engineering release); `B2-W0-ERRATA` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Pins BLK-01 lineage & BLK-02 uniform urn:post:<declaredId>:<locale> normalization/collision errata)
- **Exclusive `owned_paths`**: `poc/shared-poc/theme/src/taxonomy.js`, `poc/shared-poc/theme/src/content-tree.js`, `poc/shared-poc/theme/src/identity.js`, `poc/shared-poc/theme/src/collections.js`, `poc/shared-poc/theme/src/collections.d.ts`, `poc/shared-poc/theme/src/legacy.js`, `poc/shared-poc/scripts/tax-id-legacy-selftest.mjs`
- **Allowed modification scope**: `isolated worktree branch fix/r2-wp-tax-id-legacy:`; `poc/shared-poc/theme/src/taxonomy.js`; `poc/shared-poc/theme/src/content-tree.js`; `poc/shared-poc/theme/src/identity.js`; `poc/shared-poc/theme/src/collections.js`; `poc/shared-poc/theme/src/collections.d.ts`; `poc/shared-poc/theme/src/legacy.js`; `poc/shared-poc/scripts/tax-id-legacy-selftest.mjs (new)`
- **Forbidden modification scope**: `main`, `dev`, `src/config.js`, `src/publication.js`, `src/paths.js`, `src/respond.js`, `src/views/**`, `index.js`, `package.json`, `frozen tarballs`
- **Expected artifacts**: Committed changes on fix/r2-wp-tax-id-legacy; tax-id-legacy-selftest.mjs passing report
- **Acceptance criteria**: OUT-0347: unregistered free tags fall back deterministically to implicit term (slugified id, raw/normalized label) without TAXONOMY_UNKNOWN_TERM error; OUT-0342 & OUT-0414: duplicate declaredId and per-locale feedId collision fail closed naming both source file paths; OUT-0344: reserved slug diagnostic includes the full reserved segment list and enforces check on non-default locales too; content-tree.js urlIdFrom no longer doubles locale prefix (ja/ja/...) when frontmatter slug is omitted; OUT-0361: legacy gallery manifest/cover/metadata quarantined per-entry with actionable WARN while legacy encrypted entries still fail closed (OUT-0266); BLK-02=A: identity generator emits canonical urn:post:<declaredId>:<locale> for default and non-default locales with deterministic RFC 8141 encoding and invariant behavior across file move/slug/defaultLocale changes
- **Negative tests**: Non-string/empty tag entries still fail closed; Legacy password/encrypted/:::encrypt entry still fails closed with LEGACY_ENCRYPTED_FAIL_CLOSED; Non-default locale reserved slug (e.g., ja/admin.md) is rejected; Two files with identical declaredId in same locale fail with both paths named
- **Evidence requirements**: commit SHA + remote readback; self-test logs; git diff --stat verifying exclusive file ownership
- **Recommended Executor capability**: High-reliability coding Executor (Claude Code + DeepSeek Flash or W0-qualified subscription-only W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified) Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_1_ROUTINE / N5] Independent cross-provider Reviewer verifying ICR-OD-06(a), ICR-OD-09 feed-ID continuity, and OD-02/05 fail-closed invariants — requires distinct effective underlying model family/provider, distinct author identity, and independent clean-scratch rerun.
- **Recovery checkpoint requirements**: Checkpoint JSON after taxonomy fallback, after identity/collision checks, and after legacy quarantine self-tests [N7: write strictly to isolated attempt branch attempt/b2-w1-tax-id-legacy/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W1-ATTACH-CONTAIN` (Wave `W1` · Auth `L2` · Track `candidate-remediation` · Type `EVIDENCE` · `TIER_2_CRITICAL`)

- **Engineering objective**: Implement Owner-approved ICR-OD-05 Option A: build-copy eligible Page Bundle attachments to /posts/<id>/<file> with strict lexical+realpath containment, protected/private/draft/legacy exclusion, traversal/absolute/percent-encoded local escape rejection (OUT-0369/0371/0373), output collision & stale-output cleanup, and contract-compliant contained internal symlink handling (OUT-0368/0377) without allowing escape symlinks (OUT-0378).
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C64 (ICR-OD-05 = A)`, `GH #22`, `SP-02-EVID@d62fbe56`, `SP-10-EVID@617e11b9`, `RC-04`
- **Owner Decision refs**: `BLK-01`, `ICR-OD-05`, `Candidate_Remediation`
- **Input baseline SHA**: `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`
- **Candidate lineage**: `disposable-poc7-from-921d3ec1`
- **Canonical promoted branch**: `fix/r2-wp-attach-contain` (Executor isolated attempt branch: `attempt/b2-w1-attach-contain/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L2-W1-ENGINEERING-RELEASE` (`hard` · predicate: `owner_l2_w1_engineering_release_authorized` — N1/N4: W1 candidate remediation requires qualified W0 gates and explicit Owner L2 engineering release); `B2-W0-ERRATA` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Pins BLK-01 lineage & ICR-OD-05 Option A strict containment spec)
- **Exclusive `owned_paths`**: `poc/shared-poc/theme/src/attachments.js`, `poc/shared-poc/scripts/attachments-selftest.mjs`
- **Allowed modification scope**: `isolated worktree branch fix/r2-wp-attach-contain:`; `poc/shared-poc/theme/src/attachments.js (new)`; `poc/shared-poc/scripts/attachments-selftest.mjs (new)`
- **Forbidden modification scope**: `main`, `dev`, `all existing theme src/*.js files (wired in W2)`, `index.js`, `package.json`, `frozen tarballs`
- **Expected artifacts**: Self-contained src/attachments.js (validate + publish + stale cleanup API); attachments-selftest.mjs passing all positive/negative/symlink/collision cases
- **Acceptance criteria**: Eligible leaf-bundle attachments copy deterministically to dist/posts/<id>/<file> (and locale-prefixed equivalents); OUT-0369/0371/0373: parent traversal (../), absolute (/etc/passwd), and percent-encoded (..%2F) local attachment references fail closed before build output; Private, draft, scheduled, expired, and legacy-protected entries copy zero attachment bytes; Contained internal symlink within bundle/content root resolves safely without double-counting (OUT-0368/0377) while escaping/root symlinks fail closed (OUT-0378); Output path collisions and stale previously-copied attachment artifacts are detected/cleaned
- **Negative tests**: Double-encoded %252e%252e%252f and backslash traversal fail closed; Symlink pointing outside bundle/content root fails closed with zero bytes copied; Protected/private bundle attachment produces 0 bytes in dist even if referenced; Two attachments targeting the same destination path fail closed with collision error
- **Evidence requirements**: commit SHA + remote readback; self-test output covering all 4 negative vectors; git diff --stat
- **Recommended Executor capability**: Security-strong coding Executor (Claude Code + DeepSeek Flash or W0-qualified subscription-only W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified) Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Independent cross-provider security Reviewer re-running traversal, symlink-escape, and protected-exclusion negative controls — must verify distinct effective underlying model family/provider (not harness label alone), distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Checkpoint JSON after validator API, after build-copy API, and after security self-tests [N7: write strictly to isolated attempt branch attempt/b2-w1-attach-contain/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W1-SURFACES-FEEDS-INDEX` (Wave `W1` · Auth `L2` · Track `candidate-remediation` · Type `EVIDENCE` · `TIER_1_ROUTINE`)

- **Engineering objective**: Fix public surface eligibility and missing contract surfaces on disposable poc.7 lineage (BLK-01=A): suppress JSON-LD on noindex/unlisted pages (OUT-0039/0059), emit OpenGraph og:* meta tags (OUT-0018/0038/0058), strip ::: directive containers from Markdown mirrors, prevent empty tag page generation (OUT-0350) by filtering tag routes on publication.list, emit BLK-02=A uniform urn:post:<declaredId>:<locale> across RSS and Atom feeds for ALL locales including default with isPermaLink=false and sentinel projection (OUT-0389/0408/0409/0476/0477), add canonical public index_exports projection (ICR-OD-07: OUT-0020/0040/0060/0484), and add deterministic related-posts projection (OUT-0010).
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C40 (OD-C: OD-03/ICR-OD-07/ICR-OD-09)/C64`, `RC-05/RC-10 + SP-10 missing surfaces`, `GH #15 C66 (7332868258: BLK-01=A, BLK-02=A)`
- **Owner Decision refs**: `BLK-01`, `BLK-02`, `Candidate_Remediation`
- **Input baseline SHA**: `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`
- **Candidate lineage**: `disposable-poc7-from-921d3ec1`
- **Canonical promoted branch**: `fix/r2-wp-surfaces-feeds-index` (Executor isolated attempt branch: `attempt/b2-w1-surfaces-feeds-index/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L2-W1-ENGINEERING-RELEASE` (`hard` · predicate: `owner_l2_w1_engineering_release_authorized` — N1/N4: W1 candidate remediation requires qualified W0 gates and explicit Owner L2 engineering release); `B2-W0-ERRATA` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Pins BLK-01 lineage & BLK-02 uniform Feed URN grammar across all locales)
- **Exclusive `owned_paths`**: `poc/shared-poc/theme/src/publication.js`, `poc/shared-poc/theme/src/paths.js`, `poc/shared-poc/theme/src/respond.js`, `poc/shared-poc/theme/src/data.js`, `poc/shared-poc/theme/src/views/**`, `poc/shared-poc/theme/src/routes/default/index-export.json.js`, `poc/shared-poc/theme/src/routes/locale/[locale]/index-export.json.js`, `poc/shared-poc/c2/overrides/src/respond.js`, `poc/shared-poc/scripts/surfaces-selftest.mjs`
- **Allowed modification scope**: `isolated worktree branch fix/r2-wp-surfaces-feeds-index:`; `poc/shared-poc/theme/src/publication.js`; `poc/shared-poc/theme/src/paths.js`; `poc/shared-poc/theme/src/respond.js`; `poc/shared-poc/theme/src/data.js`; `poc/shared-poc/theme/src/views/**`; `poc/shared-poc/theme/src/routes/default/index-export.json.js (new)`; `poc/shared-poc/theme/src/routes/locale/[locale]/index-export.json.js (new)`; `poc/shared-poc/c2/overrides/src/respond.js`; `poc/shared-poc/scripts/surfaces-selftest.mjs (new)`
- **Forbidden modification scope**: `main`, `dev`, `src/config.js`, `src/content-tree.js`, `src/taxonomy.js`, `src/identity.js`, `index.js`, `package.json`, `frozen tarballs`
- **Expected artifacts**: Committed surface/feed/index fixes on fix/r2-wp-surfaces-feeds-index; surfaces-selftest.mjs passing report
- **Acceptance criteria**: OUT-0039/0059: noindex and unlisted HTML pages emit ZERO application/ld+json script blocks; OUT-0018/0038/0058: HTML pages emit og:title, og:description, og:type, og:url metadata; Markdown mirror strips ::: container wrappers while keeping clean prose; OUT-0350: terms with zero publication.list-eligible posts produce NO /tags/<slug>/ page; BLK-02=A / OUT-0389/0408/0409/0476/0477: RSS & Atom emit uniform urn:post:<declaredId>:<locale> for all locales (including default) with isPermaLink=false, RFC 8141 encoding, and pass sentinel projection; OUT-0020/0040/0060/0484: canonical public index_exports endpoint excludes private/draft/scheduled/expired/unlisted/noindex/raw internal fields; OUT-0010: deterministic related-posts section renders on public posts and excludes non-discoverable posts
- **Negative tests**: Private/draft/scheduled/expired post never appears in index_exports, related, rss, atom, llms, or mirror; Unlisted/noindex post never appears in related or index_exports and emits no JSON-LD; OUT-0049 historical conflict marker preserved untouched in frozen contracts
- **Evidence requirements**: commit SHA + remote readback; self-test output; git diff --stat confirming exclusive file ownership
- **Recommended Executor capability**: Coding Executor (Claude Code + DeepSeek Flash or W0-qualified subscription-only W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified) Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_1_ROUTINE / N5] Independent cross-provider Reviewer checking zero leakage into index_exports/related/feeds/OG/JSON-LD — requires distinct effective underlying model family/provider, distinct author identity, and independent clean-scratch rerun.
- **Recovery checkpoint requirements**: Checkpoint JSON after views/OG/JSON-LD, after feeds/mirror, and after index_exports/related [N7: write strictly to isolated attempt branch attempt/b2-w1-surfaces-feeds-index/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W1-PAGEFIND` (Wave `W1` · Auth `L2` · Track `candidate-remediation` · Type `EVIDENCE` · `TIER_1_ROUTINE`)

- **Engineering objective**: Implement multilingual/CJK Pagefind search indexing hook module for suntory-theme candidate (RC-02: OUT-0398, OUT-0354, OUT-0496, OUT-0014, OUT-0479) honoring publication.search eligibility (excluding private/draft/noindex/unlisted via data-pagefind-ignore).
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C40/C41/C64`, `RC-02`
- **Owner Decision refs**: `BLK-01`, `Candidate_Remediation`
- **Input baseline SHA**: `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`
- **Candidate lineage**: `disposable-poc7-from-921d3ec1`
- **Canonical promoted branch**: `fix/r2-wp-pagefind` (Executor isolated attempt branch: `attempt/b2-w1-pagefind/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L2-W1-ENGINEERING-RELEASE` (`hard` · predicate: `owner_l2_w1_engineering_release_authorized` — N1/N4: W1 candidate remediation requires qualified W0 gates and explicit Owner L2 engineering release); `B2-W0-ERRATA` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Pins BLK-01 lineage & pinned contract pack)
- **Exclusive `owned_paths`**: `poc/shared-poc/theme/src/search-pagefind.js`, `poc/shared-poc/scripts/pagefind-selftest.mjs`
- **Allowed modification scope**: `isolated worktree branch fix/r2-wp-pagefind:`; `poc/shared-poc/theme/src/search-pagefind.js (new)`; `poc/shared-poc/scripts/pagefind-selftest.mjs (new)`
- **Forbidden modification scope**: `main`, `dev`, `all existing theme src/*.js files`, `index.js`, `package.json`, `frozen tarballs`
- **Expected artifacts**: Self-contained src/search-pagefind.js astro:build:done helper; pagefind-selftest.mjs verifying en/zh/ja indexing and exclusion
- **Acceptance criteria**: Produces dist/_pagefind (or configured Pagefind bundle) deterministically during astro build; CJK (zh/ja) and Latin tokens are indexed and queryable via Pagefind Node API; Pages marked data-pagefind-ignore (noindex/unlisted) produce zero hits in generated index; Works identically under npm and pnpm consumer installations without postinstall scripts
- **Negative tests**: Missing pagefind binary/API fails closed (non-zero build exit, never silent empty search); Injected noindex/unlisted page with sentinel token produces 0 Pagefind index matches
- **Evidence requirements**: commit SHA + remote readback; Pagefind CJK query & negative-exclusion logs; git diff --stat
- **Recommended Executor capability**: Coding Executor (Claude Code + DeepSeek Flash or W0-qualified subscription-only W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified) Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_1_ROUTINE / N5] Independent Reviewer running CJK + negative-exclusion test on clean scratch — requires distinct effective underlying model family/provider, distinct author identity, and independent clean-scratch rerun.
- **Recovery checkpoint requirements**: Checkpoint JSON after module creation and after npm/pnpm CJK verification [N7: write strictly to isolated attempt branch attempt/b2-w1-pagefind/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W2-CANDIDATE-INTEGRATE` (Wave `W2` · Auth `L2` · Track `candidate-integration` · Type `EVIDENCE` · `TIER_2_CRITICAL`)

- **Engineering objective**: Integrate all 5 independently reviewed W1 promoted branches on disposable candidate lineage poc/r2-candidate-poc7 branched strictly from research/shared-poc-candidates@921d3ec18709e9ecc53c74bd5ee7469ee08a3baa (BLK-01=A: do NOT graft onto dev@f3f1c085), wire index.js hooks (attachments, Pagefind, RH-33 Vite client-import guard, index_exports routes), remediate G-P11-40 (tarball files whitelist & README.md) and SEC-R11-12 (remove publishConfig.access=public), verify per-item AUTH-08 candidate-surface controls, and build suntory-theme-0.0.0-poc.7.tgz and 0.0.0-poc.8.tgz while preserving poc.5/poc.6 byte-identical.
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C58/C64`, `GH #18`, `GH #22`, `RC-06/G-P11-40/SEC-R11-12`, `GH #15 C66 (7332868258: BLK-01=A)`
- **Owner Decision refs**: `BLK-01`, `Candidate_Remediation`, `G-P11-42`
- **Input baseline SHA**: `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`
- **Candidate lineage**: `disposable-poc7-from-921d3ec1`
- **Canonical promoted branch**: `poc/r2-candidate-poc7` (Executor isolated attempt branch: `attempt/b2-w2-candidate-integrate/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `B2-W1-CONFIG-DIAG-SEC` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Merge independently reviewed config/diagnostic/RH-33 changes); `B2-W1-TAX-ID-LEGACY` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Merge independently reviewed taxonomy/identity/legacy changes); `B2-W1-ATTACH-CONTAIN` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Wire independently reviewed attachments containment module into index.js); `B2-W1-SURFACES-FEEDS-INDEX` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Merge independently reviewed surfaces/feeds/index_exports/related changes); `B2-W1-PAGEFIND` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Wire independently reviewed Pagefind search hook into index.js)
- **Exclusive `owned_paths`**: `poc/shared-poc/theme/index.js`, `poc/shared-poc/theme/index.d.ts`, `poc/shared-poc/theme/package.json`, `poc/shared-poc/theme/README.md`, `poc/shared-poc/c2/overrides/package.json`, `poc/shared-poc/scripts/build-qpkg-poc7.sh`, `poc/shared-poc/scripts/build-qpkg-poc8.sh`, `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.7.tgz`, `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.8.tgz`, `poc/shared-poc/artifacts/provenance-poc7.json`, `poc/shared-poc/artifacts/provenance-poc8.json`
- **Allowed modification scope**: `isolated integration branch poc/r2-candidate-poc7:`; `poc/shared-poc/theme/index.js`; `poc/shared-poc/theme/index.d.ts`; `poc/shared-poc/theme/package.json`; `poc/shared-poc/theme/README.md (new)`; `poc/shared-poc/c2/overrides/package.json`; `poc/shared-poc/scripts/build-qpkg-poc7.sh (new)`; `poc/shared-poc/scripts/build-qpkg-poc8.sh (new)`; `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.7.tgz (new)`; `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.8.tgz (new)`
- **Forbidden modification scope**: `main`, `dev`, `audit-and-analysis`, `research/shared-poc-candidates (original frozen ref)`, `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.[1-6].tgz`
- **Expected artifacts**: suntory-theme-0.0.0-poc.7.tgz + provenance-poc7.json; suntory-theme-0.0.0-poc.8.tgz + provenance-poc8.json + overlay-diff-poc8.tsv; AUTH-08 candidate-surface applicability & regression report
- **Acceptance criteria**: All 5 W1 commits merged cleanly with zero unreviewed ad-hoc edits; G-P11-40: npm pack file set matches files whitelist 1:1 including README.md, zero lifecycle scripts; SEC-R11-12: publishConfig removed, private:true retained; poc.5 (6d45afad...) and poc.6 (8ad22bc6...) preserved byte-identical; poc.7 vs poc.8 overlay diff contains ONLY declared upgrade-test files; RH-33 Vite plugin rejects client import of suntory-theme/config with explicit boundary diagnostic; BLK-01=A: branch lineage parent trace confirms disposable branch off 921d3ec18709e9ecc53c74bd5ee7469ee08a3baa with zero dev@f3f1c085 monolith graft
- **Negative tests**: Adding undeclared file to C2 overlay fails build-qpkg-poc8.sh (exit 2); Dirty theme tree fails build-qpkg-poc7.sh (exit 2); Client import of suntory-theme/config fails consumer build with named boundary error
- **Evidence requirements**: integration commit SHA + remote readback; tarball SHA-256 & byte lengths; npm/pnpm smoke install logs; SHA256SUMS
- **Recommended Executor capability**: Suntory Integrator or Senior Coding Executor (Antigravity/Neon or Claude Code + DeepSeek Flash)
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Independent cross-provider Reviewer verifying merge integrity, untouched poc.5/poc.6 digests, and tarball contents — must verify distinct effective underlying model family/provider (not harness label alone), distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Checkpoint JSON after W1 merge, after wiring self-test, and after poc.7/poc.8 packing [N7: write strictly to isolated attempt branch attempt/b2-w2-candidate-integrate/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W3-QPKG-QUAL` (Wave `W3` · Auth `L2` · Track `qualification` · Type `GATE` · `TIER_2_CRITICAL`)

- **Engineering objective**: Execute full Q-PKG qualification suite on suntory-theme-0.0.0-poc.7.tgz and 0.0.0-poc.8.tgz (installed parity, npm+pnpm parity, upgrade/rollback smoke, security boundary check, provenance verification) and submit for separate Owner Freeze before Wave 4 formal Gate runs.
- **GitHub Issue & authority refs**: `GH #15 C57/C64`, `GH #18`, `GH #22`, `GH #24`
- **Owner Decision refs**: `BLK-01`, `Candidate_Remediation`
- **Input baseline SHA**: `B2-W2-CANDIDATE-INTEGRATE:accepted_sha`
- **Candidate lineage**: `poc.7 + poc.8 (pre-freeze qualification)`
- **Canonical promoted branch**: `qualification/r2-qpkg-poc7` (Executor isolated attempt branch: `attempt/b2-w3-qpkg-qual/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `B2-W2-CANDIDATE-INTEGRATE` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Qualify packed poc.7 & poc.8 tarballs built on BLK-01 independent lineage); `B2-W0-TOOLCHAIN` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — N1: Qualified shared digest/parity helpers strictly required for Q-PKG)
- **Exclusive `owned_paths`**: `docs/evidence/r2-qpkg-poc7/**`
- **Allowed modification scope**: `isolated branch qualification/r2-qpkg-poc7: docs/evidence/r2-qpkg-poc7/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/theme/**`, `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.[1-8].tgz (read-only)`
- **Expected artifacts**: Q-PKG v2 qualification report; installed-parity & npm/pnpm lockfile hashes; Owner Freeze Request summary for GH #15
- **Acceptance criteria**: 100% Q-PKG qualification assertions PASS on both npm and pnpm consumers; Zero mutations to poc.5/poc.6/poc.7/poc.8 tarballs; Hands off exact poc.7 and poc.8 SHA-256 digests and provenance for separate Owner Freeze (GATE-AUTH-L3-POC7-DIGEST-FREEZE) on GH #15 before any W4 gate launches
- **Negative tests**: Tarball single-byte tamper detected and fails qualification; Installed-vs-tarball parity mismatch fails closed
- **Evidence requirements**: qualification branch SHA + remote readback; Owner Freeze comment URL on GH #15; SHA256SUMS
- **Recommended Executor capability**: Coding Executor (Claude Code + DeepSeek Flash or W0-qualified subscription-only W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified) Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Independent Reviewer re-hashing tarballs and re-running parity/negative checks; STOP for Owner Freeze — must verify distinct effective underlying model family/provider (not harness label alone), distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Checkpoint JSON after npm qualification, after pnpm qualification, and at Owner Freeze handoff [N7: write strictly to isolated attempt branch attempt/b2-w3-qpkg-qual/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W4-SP01` (Wave `W4` · Auth `L3` · Track `poc-gate` · Type `GATE` · `TIER_1_ROUTINE`)

- **Engineering objective**: Re-execute 100% of SP-01 binding obligations (install, packaging, distribution boundary, G-P11-40, SEC-R11-12, OUT-0398) on frozen poc.7 using qualified shared toolchain — decoupled from global Canary blocking.
- **GitHub Issue & authority refs**: `GH #15`, `GH #18`, `GH #22`, `shared-poc-register SP-01`
- **Owner Decision refs**: `BLK-01`, `Candidate_Remediation`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Candidate lineage**: `owner-frozen-poc7`
- **Canonical promoted branch**: `r2/sp-01-poc` (Executor isolated attempt branch: `attempt/b2-w4-sp01/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L3-POC7-DIGEST-FREEZE` (`hard` · predicate: `owner_frozen_poc7_digest_on_gh15` — N4: Owner-frozen poc.7 digest required (parallel release; zero global SP-01 Canary barrier)); `B2-W0-TOOLCHAIN` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Shared deterministic test toolchain)
- **Exclusive `owned_paths`**: `evidence/r2-sp-01/**`
- **Allowed modification scope**: `isolated branch r2/sp-01-poc: evidence/r2-sp-01/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-01-poc branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-01/ full evidence pack + outcome-coverage.tsv + gate-verdicts.tsv + SHA256SUMS
- **Acceptance criteria**: All SP-01 binding rows re-evaluated on poc.7 (no Round 1 PASS inheritance); G-P11-40, SEC-R11-12, OUT-0398 PASS; OUT-0399 explicitly handled per runtime probe/NOT_VERIFIED rule; 100% negative controls DETECTED
- **Negative tests**: Tampered poc.7 byte rejected; Missing _pagefind flips OUT-0398 to FAIL; Re-injected publishConfig:public flips SEC-R11-12 to FAIL
- **Evidence requirements**: branch SHA + remote readback; SHA256SUMS verified; typed gate_verdict vs evidence_accepted recorded
- **Recommended Executor capability**: Parallel Executor lane (Claude Code + DeepSeek Flash or W0-qualified subscription-only W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified) Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_1_ROUTINE / N5] Independent cross-provider Reviewer reproducing checks from frozen refs in fresh scratch — requires distinct effective underlying model family/provider, distinct author identity, and independent clean-scratch rerun.
- **Recovery checkpoint requirements**: Checkpoint JSON after consumer install, after outcome checks, and before git push [N7: write strictly to isolated attempt branch attempt/b2-w4-sp01/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W4-SP02` (Wave `W4` · Auth `L3` · Track `poc-gate` · Type `GATE` · `TIER_1_ROUTINE`)

- **Engineering objective**: Re-execute 100% of SP-02 binding obligations (124+ rows including Content Model, Schema, declaredId collision OUT-0342, and Owner-approved ICR-OD-05 Option A attachment containment OUT-0368/0369/0371/0373) on frozen poc.7.
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C64 (ICR-OD-05 = A)`, `GH #16`, `shared-poc-register SP-02`
- **Owner Decision refs**: `ICR-OD-05`, `Candidate_Remediation`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Candidate lineage**: `owner-frozen-poc7`
- **Canonical promoted branch**: `r2/sp-02-poc` (Executor isolated attempt branch: `attempt/b2-w4-sp02/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L3-POC7-DIGEST-FREEZE` (`hard` · predicate: `owner_frozen_poc7_digest_on_gh15` — N4: Owner-frozen poc.7 digest required (parallel release; zero global SP-01 Canary barrier)); `B2-W0-TOOLCHAIN` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Shared deterministic test toolchain)
- **Exclusive `owned_paths`**: `evidence/r2-sp-02/**`
- **Allowed modification scope**: `isolated branch r2/sp-02-poc: evidence/r2-sp-02/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-02-evid branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-02/ full evidence pack + ICR-OD-05 Option A probe & containment verification + SHA256SUMS
- **Acceptance criteria**: All 124 SP-02 binding rows re-evaluated on poc.7 (including previously-PASS rows); ICR-OD-05 Option A verified end-to-end; OUT-0342/0368/0369/0371/0373 PASS; All negative controls DETECTED
- **Negative tests**: Path traversal, absolute path, percent-encoded escape, and escaping symlink all rejected with 0 bytes copied outside target namespace
- **Evidence requirements**: branch SHA + remote readback; SHA256SUMS; separate evidence_accepted & gate_verdict fields
- **Recommended Executor capability**: Parallel Executor lane (Claude Code + DeepSeek Flash or W0-qualified subscription-only W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified) Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_1_ROUTINE / N5] Independent cross-provider Reviewer re-running attachment containment & negative controls in fresh scratch — requires distinct effective underlying model family/provider, distinct author identity, and independent clean-scratch rerun.
- **Recovery checkpoint requirements**: Checkpoint JSON per fixture batch and before push [N7: write strictly to isolated attempt branch attempt/b2-w4-sp02/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W4-SP03` (Wave `W4` · Auth `L3` · Track `poc-gate` · Type `GATE` · `TIER_1_ROUTINE`)

- **Engineering objective**: Re-execute 100% of SP-03 binding obligations (i18n, locale prefixing, translation identity, CJK Pagefind search) on frozen poc.7.
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C39/C64`, `shared-poc-register SP-03`
- **Owner Decision refs**: `Candidate_Remediation`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Candidate lineage**: `owner-frozen-poc7`
- **Canonical promoted branch**: `r2/sp-03-poc` (Executor isolated attempt branch: `attempt/b2-w4-sp03/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L3-POC7-DIGEST-FREEZE` (`hard` · predicate: `owner_frozen_poc7_digest_on_gh15` — N4: Owner-frozen poc.7 digest required (parallel release; zero global SP-01 Canary barrier)); `B2-W0-TOOLCHAIN` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Shared deterministic test toolchain)
- **Exclusive `owned_paths`**: `evidence/r2-sp-03/**`
- **Allowed modification scope**: `isolated branch r2/sp-03-poc: evidence/r2-sp-03/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-03-poc branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-03/ full evidence pack + CJK search probe + SHA256SUMS
- **Acceptance criteria**: All 4 previously-unbuildable sites build cleanly on poc.7; All 13 SP-03 binding rows (including 7 previously cascaded NOT_VERIFIED) re-executed and evaluated; OUT-0354/0496 Pagefind CJK PASS
- **Negative tests**: Duplicate locale & uppercase locale still fail closed; Missing CJK search hit fails negative control
- **Evidence requirements**: branch SHA + remote readback; SHA256SUMS; typed verdicts
- **Recommended Executor capability**: Parallel Executor lane (Claude Code + DeepSeek Flash or W0-qualified subscription-only W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified) Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_1_ROUTINE / N5] Independent cross-provider Reviewer reproducing builds and CJK search checks — requires distinct effective underlying model family/provider, distinct author identity, and independent clean-scratch rerun.
- **Recovery checkpoint requirements**: Checkpoint JSON after site builds and after outcome assertions [N7: write strictly to isolated attempt branch attempt/b2-w4-sp03/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W4-SP04` (Wave `W4` · Auth `L3` · Track `poc-gate` · Type `GATE` · `TIER_1_ROUTINE`)

- **Engineering objective**: Re-execute 100% of SP-04 binding obligations (17 rows: Routing, Taxonomy implicit fallback OUT-0347, declaredId/slug/term collisions OUT-0342/0348, reserved segments OUT-0344/0349, empty term OUT-0350, continuity EXE-005..007) on frozen poc.7.
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C39/C64`, `GH #17`, `shared-poc-register SP-04`
- **Owner Decision refs**: `BLK-02`, `Candidate_Remediation`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Candidate lineage**: `owner-frozen-poc7`
- **Canonical promoted branch**: `r2/sp-04-poc` (Executor isolated attempt branch: `attempt/b2-w4-sp04/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L3-POC7-DIGEST-FREEZE` (`hard` · predicate: `owner_frozen_poc7_digest_on_gh15` — N4: Owner-frozen poc.7 digest required (parallel release; zero global SP-01 Canary barrier)); `B2-W0-TOOLCHAIN` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Shared deterministic test toolchain)
- **Exclusive `owned_paths`**: `evidence/r2-sp-04/**`
- **Allowed modification scope**: `isolated branch r2/sp-04-poc: evidence/r2-sp-04/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-04-poc branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-04/ full evidence pack + 17/17 outcome-coverage.tsv + EXE-005..007 + SHA256SUMS
- **Acceptance criteria**: 17/17 binding rows re-executed on poc.7 (zero NOT_VERIFIED, zero PARTIAL); EXE-005/006/007 PASS; 5/5 negative controls DETECTED
- **Negative tests**: Duplicate declaredId, term slug collision, reserved post/term slug, and tamper controls all DETECTED
- **Evidence requirements**: branch SHA + remote readback; SHA256SUMS; typed verdicts
- **Recommended Executor capability**: Parallel Executor lane (Claude Code + DeepSeek Flash or W0-qualified subscription-only W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified) Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_1_ROUTINE / N5] Independent cross-provider Reviewer reproducing all 17 rows & 5 negative controls — requires distinct effective underlying model family/provider, distinct author identity, and independent clean-scratch rerun.
- **Recovery checkpoint requirements**: Checkpoint JSON after site builds, after negative fixtures, and before push [N7: write strictly to isolated attempt branch attempt/b2-w4-sp04/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W4-SP05` (Wave `W4` · Auth `L3` · Track `poc-gate` · Type `GATE` · `TIER_1_ROUTINE`)

- **Engineering objective**: Re-execute 100% of SP-05 binding obligations (169 frozen rows including 153 previously cascaded NOT_VERIFIED, RSS/Atom stable identity OUT-0389/0408/0409, feed collision OUT-0414, sitemap/hreflang/SEO) on frozen poc.7.
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C40/C64`, `shared-poc-register SP-05`
- **Owner Decision refs**: `BLK-02`, `Candidate_Remediation`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Candidate lineage**: `owner-frozen-poc7`
- **Canonical promoted branch**: `r2/sp-05-poc` (Executor isolated attempt branch: `attempt/b2-w4-sp05/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L3-POC7-DIGEST-FREEZE` (`hard` · predicate: `owner_frozen_poc7_digest_on_gh15` — N4: Owner-frozen poc.7 digest required (parallel release; zero global SP-01 Canary barrier)); `B2-W0-TOOLCHAIN` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Shared deterministic test toolchain + BLK-02 uniform URN verifier)
- **Exclusive `owned_paths`**: `evidence/r2-sp-05/**`
- **Allowed modification scope**: `isolated branch r2/sp-05-poc: evidence/r2-sp-05/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-05-poc branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-05/ full evidence pack + 169-row outcome-coverage.tsv + 10/10 controls + SHA256SUMS
- **Acceptance criteria**: All 167 binding rows re-executed row-by-row on poc.7 (no automatic PASS from build success); OUT-0049 conflict-history preserved as CONFLICT_HISTORY; 10/10 negative controls DETECTED
- **Negative tests**: Per-locale duplicate feed ID fails closed; Private/noindex post injected into feed/sitemap triggers negative control
- **Evidence requirements**: branch SHA + remote readback; SHA256SUMS; typed verdicts
- **Recommended Executor capability**: Parallel Executor lane (Claude Code + DeepSeek Flash or W0-qualified subscription-only W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified) Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_1_ROUTINE / N5] Independent cross-provider Reviewer reproducing binding checks and negative controls — requires distinct effective underlying model family/provider, distinct author identity, and independent clean-scratch rerun.
- **Recovery checkpoint requirements**: Checkpoint JSON after consumer builds and after 169-row evaluation [N7: write strictly to isolated attempt branch attempt/b2-w4-sp05/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W4-SP06` (Wave `W4` · Auth `L3` · Track `poc-gate` · Type `GATE` · `TIER_1_ROUTINE`)

- **Engineering objective**: Re-execute 100% of SP-06 binding obligations (65 rows including 61 previously cascaded NOT_VERIFIED: llms.txt, llms-full.txt, Markdown mirror without ::: containers, OG/JSON-LD, Pagefind, and RC-11 non-legacy mirror probe for OUT-0360) on frozen poc.7.
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C40/C64`, `shared-poc-register SP-06`, `RC-10/RC-11`
- **Owner Decision refs**: `Candidate_Remediation`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Candidate lineage**: `owner-frozen-poc7`
- **Canonical promoted branch**: `r2/sp-06-poc` (Executor isolated attempt branch: `attempt/b2-w4-sp06/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L3-POC7-DIGEST-FREEZE` (`hard` · predicate: `owner_frozen_poc7_digest_on_gh15` — N4: Owner-frozen poc.7 digest required (parallel release; zero global SP-01 Canary barrier)); `B2-W0-TOOLCHAIN` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Shared toolchain + RC-11 mirror probe)
- **Exclusive `owned_paths`**: `evidence/r2-sp-06/**`
- **Allowed modification scope**: `isolated branch r2/sp-06-poc: evidence/r2-sp-06/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-06-poc branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-06/ full evidence pack + accurate gate-verdicts.tsv counts + SHA256SUMS
- **Acceptance criteria**: All binding rows re-executed on poc.7; Diagnostic count accounting matches actual TSV rows exactly (fixing Round 1 55-vs-58 ledger drift); OUT-0049 conflict preserved; OUT-0266 fail-closed preserved alongside RC-11 mirror probe
- **Negative tests**: Legacy encrypted post still fails closed; Raw :::note in mirror triggers negative control
- **Evidence requirements**: branch SHA + remote readback; SHA256SUMS; typed verdicts
- **Recommended Executor capability**: Parallel Executor lane (Claude Code + DeepSeek Flash or W0-qualified subscription-only W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified) Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_1_ROUTINE / N5] Independent cross-provider Reviewer verifying byte-identical rerun and ledger count parity — requires distinct effective underlying model family/provider, distinct author identity, and independent clean-scratch rerun.
- **Recovery checkpoint requirements**: Checkpoint JSON after consumer builds and after mirror/diagnostic checks [N7: write strictly to isolated attempt branch attempt/b2-w4-sp06/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W4-SP07-BASE` (Wave `W4` · Auth `L3` · Track `poc-gate` · Type `GATE` · `TIER_1_ROUTINE`)

- **Engineering objective**: Re-execute 100% of SP-07-BASE binding obligations (50 binding rows including 36 previously cascaded NOT_VERIFIED, OUT-0498 scale-300 build & determinism L1/L2/L3, RC-11 non-legacy mirror probe for 16 state surfaces; preserve OUT-0425/0426 as CANDIDATE pending ICR-OD-08) on frozen poc.7.
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C64`, `shared-poc-register SP-07-BASE`, `E060`
- **Owner Decision refs**: `Candidate_Remediation`, `ICR-OD-08`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Candidate lineage**: `owner-frozen-poc7`
- **Canonical promoted branch**: `r2/sp-07-base-poc` (Executor isolated attempt branch: `attempt/b2-w4-sp07-base/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L3-POC7-DIGEST-FREEZE` (`hard` · predicate: `owner_frozen_poc7_digest_on_gh15` — N4: Owner-frozen poc.7 digest required (parallel release; zero global SP-01 Canary barrier)); `B2-W0-TOOLCHAIN` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Shared toolchain + RC-11 mirror probe)
- **Exclusive `owned_paths`**: `evidence/r2-sp-07-base/**`
- **Allowed modification scope**: `isolated branch r2/sp-07-base-poc: evidence/r2-sp-07-base/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-07-poc branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-07-base/ full evidence pack + scale-300 determinism hashes + SHA256SUMS
- **Acceptance criteria**: All 50 binding rows re-executed on poc.7; OUT-0498 scale-300 builds cleanly and passes determinism; OUT-0425/0426 remain CANDIDATE (no premature ICR-OD-08 adjudication); Explicit GATE_ACCEPTANCE = PASS required to unlock B2-W5-SP07-INCR (E060)
- **Negative tests**: Modified input invalidates dist manifest hash; Legacy encrypted fixture still fails closed
- **Evidence requirements**: branch SHA + remote readback; SHA256SUMS; explicit gate_verdict=PASS property required before W5
- **Recommended Executor capability**: Parallel Executor lane (Claude Code + DeepSeek Flash or W0-qualified subscription-only W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified) Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_1_ROUTINE / N5] Independent cross-provider Reviewer reproducing repeat builds and determinism hashes in fresh scratch — requires distinct effective underlying model family/provider, distinct author identity, and independent clean-scratch rerun.
- **Recovery checkpoint requirements**: Checkpoint JSON after base builds, after scale-300 repeat builds, and before push [N7: write strictly to isolated attempt branch attempt/b2-w4-sp07-base/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W4-SP08` (Wave `W4` · Auth `L3` · Track `poc-gate` · Type `GATE` · `TIER_2_CRITICAL`)

- **Engineering objective**: Re-execute SP-08 Upgrade/Rollback (poc.7 -> poc.8 -> poc.7) on both npm and pnpm consumers and re-adjudicate release-blocking G-P11-42 including OUT-0488 removed-key migration diagnostic (Owner Decision G-P11-42 = A).
- **GitHub Issue & authority refs**: `GH #19`, `GH #15 C64 (G-P11-42 = A)`, `shared-poc-register SP-08`
- **Owner Decision refs**: `G-P11-42`, `Candidate_Remediation`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_and_poc8_sha`
- **Candidate lineage**: `owner-frozen-poc7-and-poc8`
- **Canonical promoted branch**: `r2/sp-08-poc` (Executor isolated attempt branch: `attempt/b2-w4-sp08/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L3-POC7-DIGEST-FREEZE` (`hard` · predicate: `owner_frozen_poc7_and_poc8_digests_on_gh15` — N4: Owner-frozen poc.7 and poc.8 digests required (poc.8 gates SP-08 ONLY; no global Canary barrier)); `B2-W0-TOOLCHAIN` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Shared toolchain + strict OUT-0488 naming check (poc.8 gates SP-08 only))
- **Exclusive `owned_paths`**: `evidence/r2-sp-08/**`
- **Allowed modification scope**: `isolated branch r2/sp-08-poc: evidence/r2-sp-08/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-08-poc branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-08/ full npm+pnpm upgrade/rollback & G-P11-42 evidence + SHA256SUMS
- **Acceptance criteria**: OUT-0486/0487/0488/0489 all PASS on both npm and pnpm; OUT-0488 explicitly verifies removed key names appear in migration error; User files/config hashes byte-identical across poc.7->poc.8->poc.7; force-backup scope explicitly tracked per AUTH-07 deferral / CLI scope
- **Negative tests**: 5/5 negative controls (tampered user file, non-naming unknown key error, extra mutated file outside manifest/lockfile, etc.) DETECTED
- **Evidence requirements**: branch SHA + remote readback; npm and pnpm full logs (Reviewer must verify BOTH npm and pnpm without frozen-lockfile env error!); SHA256SUMS
- **Recommended Executor capability**: Parallel Executor lane (Claude Code + DeepSeek Flash or W0-qualified subscription-only W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified) Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Independent cross-provider Reviewer verifying BOTH npm and pnpm rounds cleanly (fixing Round 1 Reviewer pnpm scratch lockfile issue) — must verify distinct effective underlying model family/provider (not harness label alone), distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Checkpoint JSON after npm round and after pnpm round [N7: write strictly to isolated attempt branch attempt/b2-w4-sp08/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W4-SP09-BASE` (Wave `W4` · Auth `L3` · Track `poc-gate` · Type `EVIDENCE` · `TIER_1_ROUTINE`)

- **Engineering objective**: Re-execute SP-09 minimum retained frontend navigation evidence on frozen poc.7 (including previously-unbuildable C-04 fixture now unblocked by RC-01 fix), explicitly keeping final SP-09-GATE parked until Owner selects final router under ICR-OD-10.
- **GitHub Issue & authority refs**: `GH #5`, `GH #15 C64`, `shared-poc-register SP-09 (C3 not min prereq)`
- **Owner Decision refs**: `ICR-OD-10`, `Candidate_Remediation`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Candidate lineage**: `owner-frozen-poc7`
- **Canonical promoted branch**: `r2/sp-09-base` (Executor isolated attempt branch: `attempt/b2-w4-sp09-base/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L3-POC7-DIGEST-FREEZE` (`hard` · predicate: `owner_frozen_poc7_digest_on_gh15` — N4: Owner-frozen poc.7 digest required (parallel release; zero global SP-01 Canary barrier)); `B2-W0-TOOLCHAIN` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Shared toolchain)
- **Exclusive `owned_paths`**: `evidence/r2-sp-09-base/**`
- **Allowed modification scope**: `isolated branch r2/sp-09-base: evidence/r2-sp-09-base/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-09-evid branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-09-base/ Playwright nav-probe results + C-04 build evidence + SHA256SUMS
- **Acceptance criteria**: C-04 fixture builds cleanly on poc.7; All 42 SP-09 assertions re-evaluated on poc.7; C1/poc.7 MPA baseline deltas recorded honestly without forging router behavior; 4 CANDIDATE_PROBE rows handed off cleanly to B2-W4-C3-ROUTERS
- **Negative tests**: Detector controls verify missing focus/scroll/theme controls fail accurately
- **Evidence requirements**: branch SHA + remote readback; Playwright logs & screenshots; SHA256SUMS
- **Recommended Executor capability**: Executor with Playwright headless browsers on DevBox
- **Independent Reviewer requirements**: [TIER_1_ROUTINE / N5] Independent Reviewer checking C-04 build & browser probe parity (EVIDENCE_ACCEPTANCE only; SP-09-GATE awaits ICR-OD-10) — requires distinct effective underlying model family/provider, distinct author identity, and independent clean-scratch rerun.
- **Recovery checkpoint requirements**: Checkpoint JSON after site build and after Playwright probe suite [N7: write strictly to isolated attempt branch attempt/b2-w4-sp09-base/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W4-SP10` (Wave `W4` · Auth `L3` · Track `poc-gate` · Type `GATE` · `TIER_2_CRITICAL`)

- **Engineering objective**: Re-execute 100% of SP-10 Security & Privacy obligations (all 318 binding rows including ICR-OD-05 Option A attachment containment, legacy gallery quarantine OUT-0361, devPrivatePreview OUT-0387, Pagefind, OG, JSON-LD, index_exports, related, RSS/Atom sentinels) AND re-evaluate SP-10-SECURITY subgate with Q-SP v7 + AUTH-08 candidate-surface regressions on frozen poc.7.
- **GitHub Issue & authority refs**: `GH #5`, `GH #7`, `GH #15 C64 (ICR-OD-05 = A)`, `GH #22`, `shared-poc-register SP-10`
- **Owner Decision refs**: `BLK-01`, `BLK-02`, `ICR-OD-05`, `Candidate_Remediation`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Candidate lineage**: `owner-frozen-poc7`
- **Canonical promoted branch**: `r2/sp-10-poc` (Executor isolated attempt branch: `attempt/b2-w4-sp10/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L3-POC7-DIGEST-FREEZE` (`hard` · predicate: `owner_frozen_poc7_digest_on_gh15` — N4: Owner-frozen poc.7 digest required (parallel release; zero global SP-01 Canary barrier)); `B2-W0-TOOLCHAIN` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Shared toolchain + BLK-02 uniform URN verifier)
- **Exclusive `owned_paths`**: `evidence/r2-sp-10/**`
- **Allowed modification scope**: `isolated branch r2/sp-10-poc: evidence/r2-sp-10/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-10-evid branch`, `frozen inputs`, `Q-SP v7 frozen scanner`
- **Expected artifacts**: evidence/r2-sp-10/ full 324-row matrix + Q-SP v7 scan reports + AUTH-08 candidate regression evidence + SHA256SUMS
- **Acceptance criteria**: All 318 binding rows re-evaluated on poc.7 (zero Round 1 PASS inheritance); Q-SP v7 scan PASS with 0 forbidden/secret leaks across all required text surfaces; ICR-OD-05 Option A containment, OUT-0361, OUT-0387, index_exports, related, OG, JSON-LD, RSS/Atom sentinels verified; SP-10-SECURITY subgate explicitly adjudicated against poc.7 artifact (never inherited from dev source)
- **Negative tests**: 6+ negative controls including injected secret caught by Q-SP v7, traversal/encoded/absolute escape rejected, protected entry leak caught
- **Evidence requirements**: branch SHA + remote readback; Q-SP v7 raw JSON outputs; SHA256SUMS; typed gate_verdict & security_subgate_verdict
- **Recommended Executor capability**: Security-strong Executor (Claude Code + DeepSeek Flash or W0-qualified subscription-only W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified) Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Independent cross-provider security Reviewer (candidate: W0-qualified subscription-only Codex GPT-6.2 Sol (zero-overage verified) or OMP/GLM) re-running Q-SP v7 and negative controls — must verify distinct effective underlying model family/provider (not harness label alone), distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Checkpoint JSON per fixture batch (37 fixtures) + pre-QSP + post-QSP [N7: write strictly to isolated attempt branch attempt/b2-w4-sp10/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W4-SP11` (Wave `W4` · Auth `L3` · Track `poc-gate` · Type `GATE` · `TIER_1_ROUTINE`)

- **Engineering objective**: Re-execute 100% of SP-11 Performance & Accessibility binding obligations (OUT-0394..0399, OUT-0498 scale-300, RH-01, RH-28 cross-browser axe-core fixing/checking landmark-unique) on frozen poc.7, recording measurements for B2-W5-PERF-PROPOSAL while keeping numerical threshold comparisons NOT_VERIFIED until Owner budget freeze.
- **GitHub Issue & authority refs**: `GH #7`, `GH #15 C64 (Perf Budget A)`, `shared-poc-register SP-11`
- **Owner Decision refs**: `Performance_Budget`, `Candidate_Remediation`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Candidate lineage**: `owner-frozen-poc7`
- **Canonical promoted branch**: `r2/sp-11-poc` (Executor isolated attempt branch: `attempt/b2-w4-sp11/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L3-POC7-DIGEST-FREEZE` (`hard` · predicate: `owner_frozen_poc7_digest_on_gh15` — N4: Owner-frozen poc.7 digest required (parallel release; zero global SP-01 Canary barrier)); `B2-W0-TOOLCHAIN` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Shared toolchain)
- **Exclusive `owned_paths`**: `evidence/r2-sp-11/**`
- **Allowed modification scope**: `isolated branch r2/sp-11-poc: evidence/r2-sp-11/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-11-poc branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-11/ binding outcomes + scale-300 measurements + Chromium/Firefox/WebKit axe-core + OUT-0399 runtime probe + SHA256SUMS
- **Acceptance criteria**: OUT-0398 (Pagefind) and OUT-0498 (scale-300 binding build) PASS on poc.7; RH-01 PASS; RH-28 axe-core run on Chromium/Firefox/WebKit (disclosing axe!=WCAG); Numerical threshold adjudication remains NOT_VERIFIED until Owner freezes budgets
- **Negative tests**: 7/7 negative controls including missing-alt axe detection, disabled-feature asset injection, and external network request probe
- **Evidence requirements**: branch SHA + remote readback; raw metrics JSON feeding B2-W5-PERF-PROPOSAL; SHA256SUMS; Reviewer comment MUST be top-level or indexed unambiguously
- **Recommended Executor capability**: Executor with Playwright + axe-core on DevBox
- **Independent Reviewer requirements**: [TIER_1_ROUTINE / N5] Independent Reviewer with Playwright/axe-core installed so NC5 is also independently reproduced (closing Round 1 NC5 Reviewer skip!) — requires distinct effective underlying model family/provider, distinct author identity, and independent clean-scratch rerun.
- **Recovery checkpoint requirements**: Checkpoint JSON after binding builds, after scale-300, and after cross-browser axe-core [N7: write strictly to isolated attempt branch attempt/b2-w4-sp11/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W4-SP12` (Wave `W4` · Auth `L3` · Track `poc-gate` · Type `GATE` · `TIER_2_CRITICAL`)

- **Engineering objective**: Re-execute 100% of SP-12 Diagnostics, Negative Controls & Security Subgate (215 rows: OUT-0431, OUT-0439, OUT-0387, unified strict OUT-0488, Q-SP v7, RH-33/G-P11-30 client-import rejection, G-P11-31a/b, AUTH-08 candidate regressions) on frozen poc.7.
- **GitHub Issue & authority refs**: `GH #7`, `GH #15 C64`, `GH #16`, `GH #22`, `shared-poc-register SP-12`
- **Owner Decision refs**: `BLK-01`, `G-P11-42`, `Candidate_Remediation`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Candidate lineage**: `owner-frozen-poc7`
- **Canonical promoted branch**: `r2/sp-12-poc` (Executor isolated attempt branch: `attempt/b2-w4-sp12/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L3-POC7-DIGEST-FREEZE` (`hard` · predicate: `owner_frozen_poc7_digest_on_gh15` — N4: Owner-frozen poc.7 digest required (parallel release; zero global SP-01 Canary barrier)); `B2-W0-TOOLCHAIN` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Shared toolchain + strict OUT-0488 naming check)
- **Exclusive `owned_paths`**: `evidence/r2-sp-12/**`
- **Allowed modification scope**: `isolated branch r2/sp-12-poc: evidence/r2-sp-12/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-12-evid branch`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-12/ 215-row matrix + security subgate report + Q-SP v7 verification + SHA256SUMS
- **Acceptance criteria**: 210/210 binding rows PASS including OUT-0431, OUT-0439, OUT-0387, strict OUT-0488; RH-33/G-P11-30 client import of suntory-theme/config fails naming import & boundary; SP-12-SECURITY-ACCEPTED explicitly adjudicated on poc.7
- **Negative tests**: All diagnostic & security negative controls DETECTED; candidate probes remain CANDIDATE_PROBE (never counted as acceptance)
- **Evidence requirements**: branch SHA + remote readback; SHA256SUMS; typed gate_verdict & security_subgate_verdict
- **Recommended Executor capability**: Security-strong Executor (Claude Code + DeepSeek Flash or W0-qualified subscription-only W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified) Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Independent cross-provider Reviewer (candidate: W0-qualified subscription-only Codex GPT-6.2 Sol (zero-overage verified) or OMP/GLM) reproducing RH-33 and Q-SP v7 checks — must verify distinct effective underlying model family/provider (not harness label alone), distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Checkpoint JSON after diagnostics batch, after RH-33/G-P11-31 probes, and after Q-SP v7 [N7: write strictly to isolated attempt branch attempt/b2-w4-sp12/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W4-C3-ROUTERS` (Wave `W4` · Auth `L3` · Track `router-experiment` · Type `EVIDENCE` · `TIER_2_CRITICAL`)

- **Engineering objective**: Execute Owner-authorized ICR-OD-10 Option B: build four isolated experimental router variants atop frozen poc.7 using the frozen A/B/C/D -> (a)-(d) binding from B2-W0-ERRATA ((a) Swup+guards, (b) Astro ClientRouter+adapter, (c) Pure MPA, (d) MPA+native cross-doc View Transitions) and run identical controlled browser/lifecycle/state/scroll/focus/a11y/i18n/no-JS/resource-cost comparisons.
- **GitHub Issue & authority refs**: `GH #15 C64 (ICR-OD-10 = B)`, `GH #29 ST-CS-11`, `C3 THEB-20@22059b07`
- **Owner Decision refs**: `ICR-OD-10`, `Performance_Budget`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Candidate lineage**: `owner-frozen-poc7-plus-4-isolated-overlays`
- **Canonical promoted branch**: `r2/c3-four-routers` (Executor isolated attempt branch: `attempt/b2-w4-c3-routers/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L3-POC7-DIGEST-FREEZE` (`hard` · predicate: `owner_frozen_poc7_digest_on_gh15` — N4: Owner-frozen poc.7 digest required (parallel release; zero global SP-01 Canary barrier)); `B2-W0-TOOLCHAIN` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Shared browser/probe helpers); `B2-W0-ERRATA` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Freezes A/B/C/D -> (a)-(d) experimental router binding)
- **Exclusive `owned_paths`**: `poc/shared-poc/router-variants/**`, `evidence/r2-c3-routers/**`
- **Allowed modification scope**: `isolated branch r2/c3-four-routers: poc/shared-poc/router-variants/{a-swup,b-client-router,c-mpa,d-mpa-vt}/**`; `evidence/r2-c3-routers/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/theme/** (never mutate poc.7 core!)`, `Round 1 c3-router-compare branch`
- **Expected artifacts**: 4 distinguishable router overlay builds (distinct output tree hashes); Controlled 4-way comparison matrix TSV/MD; Playwright Chromium/Firefox/WebKit traces & resource telemetry; SHA256SUMS
- **Acceptance criteria**: All 4 router variants consume identical frozen poc.7 content/fixtures and produce provably distinct client/router outputs; Measures navigation transitions, lifecycle/listener leak across 8+ cycles, scroll/focus restoration, theme/state persistence, no-JS fallback, i18n switching, a11y, JS payload bytes, CWV, and Firefox VT compatibility; No router adoption or SPEC decision claimed (ICR-OD-10 final selection stays OPEN; experimental overlays are NOT adopted product and any selected router altering poc.7 triggers mandatory Wave W6B qualification & full regression per N3)
- **Negative tests**: Identical dist trees across variants fail the experiment (preventing Round 1 C3 identical-output non-comparison!); Private/unlisted links are never prefetched by Swup or ClientRouter; Listener growth check catches injected duplicate event listener
- **Evidence requirements**: branch SHA + remote readback; per-variant dist hashes proving distinguishability; cross-browser logs; SHA256SUMS
- **Recommended Executor capability**: Frontend/Playwright-strong Executor (W0-qualified subscription-only W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified) Standard (zero-overage verified) or Claude Code + DeepSeek Flash)
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Independent cross-provider Reviewer verifying identical content corpus, distinct router mechanics, and unbiased metrics — must verify distinct effective underlying model family/provider (not harness label alone), distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Checkpoint JSON per router variant (A/B/C/D) and after cross-browser comparison [N7: write strictly to isolated attempt branch attempt/b2-w4-c3-routers/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W5-SP07-INCR` (Wave `W5` · Auth `L3` · Track `poc-experiment` · Type `EVIDENCE` · `TIER_1_ROUTINE`)

- **Engineering objective**: Execute AUTH-05 independent incremental build feasibility experiment on frozen poc.7 (E060 strictly enforced: starts ONLY after B2-W4-SP07-BASE achieves actual GATE_ACCEPTANCE = PASS).
- **GitHub Issue & authority refs**: `GH #15 C43/C64`, `E059/E060/E061/E062/E089/E090`, `THEB-12`
- **Owner Decision refs**: `ICR-OD-08`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Candidate lineage**: `owner-frozen-poc7`
- **Canonical promoted branch**: `r2/sp-07-incr` (Executor isolated attempt branch: `attempt/b2-w5-sp07-incr/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `B2-W4-SP07-BASE` (`conditional` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED && product_gate_verdict == PASS` — E060 non-bypassable: runs ONLY when SP-07-BASE achieves GATE_ACCEPTANCE=PASS; otherwise resolves to NOT_RUN_CONDITIONAL (UPSTREAM_E060_GATE_NOT_PASS))
- **Exclusive `owned_paths`**: `evidence/r2-sp-07-incr/**`
- **Allowed modification scope**: `isolated branch r2/sp-07-incr: evidence/r2-sp-07-incr/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `frozen inputs`
- **Expected artifacts**: evidence/r2-sp-07-incr/ L1/L2/L3 cache-key & incremental correctness/performance evidence + OUT-0425/0426 observations + SHA256SUMS
- **Acceptance criteria**: Measures L1/L2/L3 invalidation correctness, stale artifact cleanup, and build speedup vs full rebuild on scale-300; Does NOT preemptively declare incremental build policy (ICR-OD-08 stays OPEN)
- **Negative tests**: Stale cross-page tag/archive/feed dependency mutation is detected if cache key misses transitive dependency
- **Evidence requirements**: branch SHA + remote readback; determinism diff between incremental and clean full build; SHA256SUMS
- **Recommended Executor capability**: Coding Executor (Claude Code + DeepSeek Flash or W0-qualified subscription-only W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified) Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_1_ROUTINE / N5] Independent cross-provider Reviewer verifying clean-vs-incremental byte parity and E060 prerequisite SHA — requires distinct effective underlying model family/provider, distinct author identity, and independent clean-scratch rerun.
- **Recovery checkpoint requirements**: Checkpoint JSON after full baseline, after incremental probes, and before push [N7: write strictly to isolated attempt branch attempt/b2-w5-sp07-incr/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W5-OD10-BRIEF` (Wave `W5` · Auth `L3` · Track `decision-brief` · Type `COORD` · `TIER_2_CRITICAL`)

- **Engineering objective**: Synthesize independently reviewed B2-W4-C3-ROUTERS evidence into an Owner Decision Brief for final ICR-OD-10 router selection and post checkpoint to GH #15.
- **GitHub Issue & authority refs**: `GH #15 C64 (ICR-OD-10 = B)`, `ICR_25 ICR-OD-10`
- **Owner Decision refs**: `ICR-OD-10`
- **Input baseline SHA**: `B2-W4-C3-ROUTERS:accepted_sha`
- **Candidate lineage**: `evidence-synthesis-only`
- **Canonical promoted branch**: `r2/brief-od10` (Executor isolated attempt branch: `attempt/b2-w5-od10-brief/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `B2-W4-C3-ROUTERS` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Requires independently accepted 4-router comparative evidence)
- **Exclusive `owned_paths`**: `docs/analysis/r2-brief-od10/**`
- **Allowed modification scope**: `isolated attempt branch promoted to r2/brief-od10: docs/analysis/r2-brief-od10/** + Owner-authorized GH #15 checkpoint comment`
- **Forbidden modification scope**: `Product branches`, `unilateral ICR-OD-10 adjudication`
- **Expected artifacts**: ICR-OD-10 Final Owner Decision Brief with 4-way comparative table & tradeoffs
- **Acceptance criteria**: Cites accepted C3-v2 SHA and per-variant metrics accurately; Uses continuous/re-armable Owner verification workflow (fixing Round 1 MC-05 once-wakeup flaw); Leaves ICR-OD-10 OPEN until explicit Owner ruling on GH #15; Explicitly states whether each router option (a)/(b)/(c)/(d) requires a new candidate artifact (poc.9) triggering mandatory Wave W6B qualification + full binding regression (N3)
- **Negative tests**: Non-ruling Owner question comment does NOT close brief or consume wakeup permanently
- **Evidence requirements**: accepted C3-v2 SHA; GH #15 brief URL
- **Recommended Executor capability**: Suntory Independent Planner (Antigravity/Neon) or Suntory Integrator (OMP/GLM)
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Owner review & explicit ruling on GH #15 — must verify distinct effective underlying model family/provider (not harness label alone), distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Stateless synthesis from accepted C3-v2 git branch [N7: write strictly to isolated attempt branch attempt/b2-w5-od10-brief/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W5-PERF-PROPOSAL` (Wave `W5` · Auth `L3` · Track `decision-brief` · Type `COORD` · `TIER_2_CRITICAL`)

- **Engineering objective**: Combine B2-W0-PERF-BASE (Firefly, Hugo, Astro Minimal, C1), B2-W4-SP11 (poc.7), and B2-W4-C3-ROUTERS (4 routers) measurements into a quantified Performance Budget proposal for Owner approval and freeze (Performance Budget Decision = A).
- **GitHub Issue & authority refs**: `GH #15 C64 (Decision 5)`, `SP-11`, `RC-13`
- **Owner Decision refs**: `Performance_Budget`
- **Input baseline SHA**: `B2-W0-PERF-BASE:accepted_sha`
- **Candidate lineage**: `evidence-synthesis-only`
- **Canonical promoted branch**: `research/r2-perf-proposal` (Executor isolated attempt branch: `attempt/b2-w5-perf-proposal/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `B2-W0-PERF-BASE` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Baseline measurements (Firefly/Hugo/Astro Minimal/C1 poc.5)); `B2-W4-SP11` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — poc.7 scale-300 & runtime metrics); `B2-W4-C3-ROUTERS` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — 4-router runtime & resource metrics)
- **Exclusive `owned_paths`**: `docs/analysis/r2-performance-budget-proposal.md`
- **Allowed modification scope**: `isolated attempt branch promoted to research/r2-perf-proposal: docs/analysis/r2-performance-budget-proposal.md`
- **Forbidden modification scope**: `main`, `dev`, `weakening approved feature/security/i18n/SEO/GEO obligations`
- **Expected artifacts**: Comparative benchmark report (Firefly/Hugo/Astro Minimal/C1/poc.7/4 routers); Proposed numerical budget table + measurement protocol for Owner freeze
- **Acceptance criteria**: Explicit functional comparability disclosures included; Zero trade-offs weakening security/i18n/SEO/GEO obligations; Thresholds marked PROPOSED until Owner freeze on GH #15
- **Negative tests**: Missing metric from any target recorded as UNKNOWN/NOT_VERIFIED rather than interpolated
- **Evidence requirements**: commit SHA + remote readback; all input SHAs cited; GH #15 proposal checkpoint
- **Recommended Executor capability**: Suntory Independent Planner (Antigravity/Neon) for comparative synthesis
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Independent Reviewer checking arithmetic, input SHAs, and comparability honesty; Owner freezes thresholds — must verify distinct effective underlying model family/provider (not harness label alone), distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Checkpoint JSON referencing all 3 upstream evidence SHAs [N7: write strictly to isolated attempt branch attempt/b2-w5-perf-proposal/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W6-OD08-BRIEF` (Wave `W6` · Auth `L3` · Track `decision-brief` · Type `COORD` · `TIER_2_CRITICAL`)

- **Engineering objective**: Synthesize independently reviewed B2-W5-SP07-INCR evidence into an Owner Decision Brief for ICR-OD-08 (incremental build default & --force removal) and request Owner ruling on GH #15.
- **GitHub Issue & authority refs**: `GH #15 C64`, `ICR_25 ICR-OD-08`, `E091`
- **Owner Decision refs**: `ICR-OD-08`
- **Input baseline SHA**: `B2-W5-SP07-INCR:accepted_sha`
- **Candidate lineage**: `evidence-synthesis-only`
- **Canonical promoted branch**: `r2/brief-od08` (Executor isolated attempt branch: `attempt/b2-w6-od08-brief/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `B2-W5-SP07-INCR` (`conditional` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — E091: ICR-OD-08 brief requires accepted SP-07-INCR evidence (resolves NOT_RUN_CONDITIONAL if SP-07-INCR did not run))
- **Exclusive `owned_paths`**: `docs/analysis/r2-brief-od08/**`
- **Allowed modification scope**: `isolated attempt branch promoted to r2/brief-od08: docs/analysis/r2-brief-od08/**`
- **Forbidden modification scope**: `Product branches`, `unilateral ICR-OD-08 adjudication`
- **Expected artifacts**: ICR-OD-08 Owner Decision Brief covering options (a)/(b)/(c) with measured SP-07-INCR evidence
- **Acceptance criteria**: Preserves E060 rule that SP-07-BASE never depends on ICR-OD-08; Uses re-armable Owner verification workflow; Leaves ICR-OD-08 OPEN until verified Owner comment on GH #15
- **Negative tests**: Clarifying question comment does not close brief
- **Evidence requirements**: accepted SP-07-INCR SHA; GH #15 brief URL
- **Recommended Executor capability**: Suntory Integrator (OMP/GLM) or Planner (Antigravity/Neon)
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Owner review & explicit ruling on GH #15 — must verify distinct effective underlying model family/provider (not harness label alone), distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Stateless synthesis from accepted SP-07-INCR git branch [N7: write strictly to isolated attempt branch attempt/b2-w6-od08-brief/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W6-SP09-FINAL` (Wave `W6` · Auth `L4` · Track `final-gate` · Type `GATE` · `TIER_2_CRITICAL`)

- **Engineering objective**: Execute final SP-09 Gate Acceptance against the exact Owner-selected ICR-OD-10 router architecture and final Owner-frozen candidate digest (frozen poc.7 if Pure MPA unchanged, OR Owner-frozen poc.9 after B2-W6B-ROUTER-INTEGRATE -> B2-W6B-QPKG-QUAL -> GATE-AUTH-L4-POC9-DIGEST-FREEZE per N3).
- **GitHub Issue & authority refs**: `GH #15 C64`, `E178`, `shared-poc-register SP-09`, `GH #15 C66 (7332868258: N3)`
- **Owner Decision refs**: `ICR-OD-10`
- **Input baseline SHA**: `FINAL_OWNER_FROZEN_CANDIDATE_SHA (poc.7 if digest unchanged OR poc.9 after GATE-AUTH-L4-POC9-DIGEST-FREEZE)`
- **Candidate lineage**: `final-owner-frozen-candidate (poc.7 if unchanged OR poc.9)`
- **Canonical promoted branch**: `r2/sp-09-final` (Executor isolated attempt branch: `attempt/b2-w6-sp09-final/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-OWNER-ICR-OD-10-RULING` (`hard` · predicate: `owner_icr_od10_ruling_recorded_on_gh15` — E178: requires Owner final ICR-OD-10 ruling on GH #15); `B2-W4-SP09-BASE` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Minimum SP-09 baseline evidence accepted); `GATE-AUTH-L4-POC9-DIGEST-FREEZE` (`conditional` · predicate: `if_new_candidate_required_then_owner_frozen_poc9_digest_on_gh15_else_not_run_conditional` — N3: When Owner router choice requires poc.9, SP-09-FINAL MUST execute on Owner-frozen poc.9 digest)
- **Exclusive `owned_paths`**: `evidence/r2-sp-09-final/**`
- **Allowed modification scope**: `isolated branch r2/sp-09-final: evidence/r2-sp-09-final/**`
- **Forbidden modification scope**: `main`, `dev`, `silently relaxing A-03..B-04 assertions without Owner contract ruling`
- **Expected artifacts**: evidence/r2-sp-09-final/ full SP-09 gate verdict + SHA256SUMS
- **Acceptance criteria**: All 42 SP-09 assertions re-evaluated against chosen router contract; Zero silent assertion relaxation; N3: Cites exact final frozen candidate SHA-256 digest (poc.7 if unchanged OR poc.9); zero inherited SP-09 PASS from experimental W4 overlays
- **Negative tests**: Broken focus/scroll/no-JS control flips verdict to FAIL
- **Evidence requirements**: branch SHA + remote readback; Owner ICR-OD-10 GH #15 URL; SHA256SUMS
- **Recommended Executor capability**: Playwright-capable Executor (Claude Code + DeepSeek Flash or W0-qualified subscription-only W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified) Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Independent cross-provider Reviewer re-running full SP-09 browser suite — must verify distinct effective underlying model family/provider (not harness label alone), distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Checkpoint JSON after build and after browser suite [N7: write strictly to isolated attempt branch attempt/b2-w6-sp09-final/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W6-SP11-BUDGET-GATE` (Wave `W6` · Auth `L4` · Track `final-gate` · Type `GATE` · `TIER_2_CRITICAL`)

- **Engineering objective**: Adjudicate SP-11 numerical performance thresholds once Owner freezes budgets via GATE-OWNER-PERF-BUDGET-FREEZE (or records explicit Owner measure-only waiver), strictly against measurements collected on the FINAL frozen candidate digest (poc.7 if unchanged, OR poc.9 regression measurements from B2-W6B-REGRESSION-GATES per N3).
- **GitHub Issue & authority refs**: `GH #15 C64 (Decision 5)`, `shared-poc-register SP-11`, `GH #15 C66 (7332868258: N3)`
- **Owner Decision refs**: `Performance_Budget`
- **Input baseline SHA**: `FINAL_OWNER_FROZEN_CANDIDATE_SP11_EVIDENCE_SHA`
- **Candidate lineage**: `final-owner-frozen-candidate (poc.7 if unchanged OR poc.9)`
- **Canonical promoted branch**: `r2/sp-11-budget-gate` (Executor isolated attempt branch: `attempt/b2-w6-sp11-budget-gate/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `B2-W4-SP11` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Measured poc.7 SP-11 baseline values accepted); `GATE-OWNER-PERF-BUDGET-FREEZE` (`conditional` · predicate: `owner_perf_budget_frozen_or_waiver_on_gh15` — Requires Owner freeze of numerical thresholds (or explicit measure-only ruling) on GH #15); `B2-W6B-REGRESSION-GATES` (`conditional` · predicate: `if_poc9_built_then_poc9_sp11_measurements_accepted_else_not_run_conditional` — N3: When poc.9 is built, SP-11 budget adjudication MUST use poc.9 measurements (never stale poc.7 metrics))
- **Exclusive `owned_paths`**: `evidence/r2-sp-11-budget-gate/**`
- **Allowed modification scope**: `isolated branch r2/sp-11-budget-gate: evidence/r2-sp-11-budget-gate/**`
- **Forbidden modification scope**: `main`, `dev`, `modifying frozen SP-11 raw measurements`
- **Expected artifacts**: Threshold adjudication TSV comparing measured values against Owner-frozen budgets + SHA256SUMS
- **Acceptance criteria**: Every frozen threshold evaluated deterministically PASS/FAIL with zero silent waivers; N3: If poc.9 was created, adjudicates strictly against poc.9 SP-11 measurements (never stale poc.7 metrics)
- **Negative tests**: Synthetic budget violation triggers FAIL
- **Evidence requirements**: branch SHA + remote readback; Owner budget-freeze GH #15 URL
- **Recommended Executor capability**: Suntory Integrator or Coding Executor
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Independent Reviewer verifying numeric comparisons against frozen Owner table — must verify distinct effective underlying model family/provider (not harness label alone), distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Stateless adjudication from frozen inputs [N7: write strictly to isolated attempt branch attempt/b2-w6-sp11-budget-gate/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W7-CONSOLIDATE` (Wave `W7` · Auth `L3` · Track `consolidation` · Type `COORD` · `TIER_2_CRITICAL`)

- **Engineering objective**: Non-deadlocking Terminal Evidence Consolidation (N2): triggers as soon as every scheduled W4 task reaches ANY terminal execution_disposition (TERMINAL_COMPLETE, TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, or NOT_RUN_CONDITIONAL) and every conditional W5/W6/W6B node reaches either a terminal executed disposition or NOT_RUN_CONDITIONAL with an explicit not_run_reason_code — WITHOUT requiring evidence_acceptance=ACCEPTED or product_gate_verdict=PASS. Records four orthogonal dimensions (execution_disposition, evidence_acceptance, product_gate_verdict, recovery_state) plus candidate_identity, and enforces N6 unpriced=UNKNOWN telemetry semantics.
- **GitHub Issue & authority refs**: `GH #28 MC-04 (C13/C14)`, `GH #15 C60/C64`, `GH #15 C66 (7332868258: N2, N5, N6)`
- **Owner Decision refs**: `BLK-06`, `BLK-08`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_sha`
- **Candidate lineage**: `audit-consolidation-all-executed-digests`
- **Canonical promoted branch**: `r2/closeout-consolidation` (Executor isolated attempt branch: `attempt/b2-w7-consolidate/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `B2-W4-SP01` (`hard` · predicate: `execution_disposition IN {TERMINAL_COMPLETE, TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, NOT_RUN_CONDITIONAL}` — N2 non-deadlocking terminal aggregation: triggers on ANY terminal execution_disposition regardless of evidence_acceptance or product_gate_verdict); `B2-W4-SP02` (`hard` · predicate: `execution_disposition IN {TERMINAL_COMPLETE, TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, NOT_RUN_CONDITIONAL}` — N2 non-deadlocking terminal aggregation: triggers on ANY terminal execution_disposition regardless of evidence_acceptance or product_gate_verdict); `B2-W4-SP03` (`hard` · predicate: `execution_disposition IN {TERMINAL_COMPLETE, TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, NOT_RUN_CONDITIONAL}` — N2 non-deadlocking terminal aggregation: triggers on ANY terminal execution_disposition regardless of evidence_acceptance or product_gate_verdict); `B2-W4-SP04` (`hard` · predicate: `execution_disposition IN {TERMINAL_COMPLETE, TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, NOT_RUN_CONDITIONAL}` — N2 non-deadlocking terminal aggregation: triggers on ANY terminal execution_disposition regardless of evidence_acceptance or product_gate_verdict); `B2-W4-SP05` (`hard` · predicate: `execution_disposition IN {TERMINAL_COMPLETE, TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, NOT_RUN_CONDITIONAL}` — N2 non-deadlocking terminal aggregation: triggers on ANY terminal execution_disposition regardless of evidence_acceptance or product_gate_verdict); `B2-W4-SP06` (`hard` · predicate: `execution_disposition IN {TERMINAL_COMPLETE, TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, NOT_RUN_CONDITIONAL}` — N2 non-deadlocking terminal aggregation: triggers on ANY terminal execution_disposition regardless of evidence_acceptance or product_gate_verdict); `B2-W4-SP07-BASE` (`hard` · predicate: `execution_disposition IN {TERMINAL_COMPLETE, TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, NOT_RUN_CONDITIONAL}` — N2 non-deadlocking terminal aggregation: triggers on ANY terminal execution_disposition regardless of evidence_acceptance or product_gate_verdict); `B2-W4-SP08` (`hard` · predicate: `execution_disposition IN {TERMINAL_COMPLETE, TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, NOT_RUN_CONDITIONAL}` — N2 non-deadlocking terminal aggregation: triggers on ANY terminal execution_disposition regardless of evidence_acceptance or product_gate_verdict); `B2-W4-SP09-BASE` (`hard` · predicate: `execution_disposition IN {TERMINAL_COMPLETE, TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, NOT_RUN_CONDITIONAL}` — N2 non-deadlocking terminal aggregation: triggers on ANY terminal execution_disposition regardless of evidence_acceptance or product_gate_verdict); `B2-W4-SP10` (`hard` · predicate: `execution_disposition IN {TERMINAL_COMPLETE, TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, NOT_RUN_CONDITIONAL}` — N2 non-deadlocking terminal aggregation: triggers on ANY terminal execution_disposition regardless of evidence_acceptance or product_gate_verdict); `B2-W4-SP11` (`hard` · predicate: `execution_disposition IN {TERMINAL_COMPLETE, TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, NOT_RUN_CONDITIONAL}` — N2 non-deadlocking terminal aggregation: triggers on ANY terminal execution_disposition regardless of evidence_acceptance or product_gate_verdict); `B2-W4-SP12` (`hard` · predicate: `execution_disposition IN {TERMINAL_COMPLETE, TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, NOT_RUN_CONDITIONAL}` — N2 non-deadlocking terminal aggregation: triggers on ANY terminal execution_disposition regardless of evidence_acceptance or product_gate_verdict); `B2-W4-C3-ROUTERS` (`hard` · predicate: `execution_disposition IN {TERMINAL_COMPLETE, TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, NOT_RUN_CONDITIONAL}` — N2 non-deadlocking terminal aggregation: triggers on ANY terminal execution_disposition regardless of evidence_acceptance or product_gate_verdict); `B2-W5-SP07-INCR` (`conditional` · predicate: `execution_disposition IN {TERMINAL_COMPLETE, TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, NOT_RUN_CONDITIONAL}` — N2: Included when executed or recorded with explicit NOT_RUN_CONDITIONAL reason); `B2-W6B-ROUTER-INTEGRATE` (`conditional` · predicate: `execution_disposition IN {TERMINAL_COMPLETE, TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, NOT_RUN_CONDITIONAL}` — N2: Included when triggered by ICR-OD-10 or recorded NOT_RUN_CONDITIONAL); `B2-W6B-QPKG-QUAL` (`conditional` · predicate: `execution_disposition IN {TERMINAL_COMPLETE, TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, NOT_RUN_CONDITIONAL}` — N2: Included when poc.9 qualified or recorded NOT_RUN_CONDITIONAL); `B2-W6B-REGRESSION-GATES` (`conditional` · predicate: `execution_disposition IN {TERMINAL_COMPLETE, TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, NOT_RUN_CONDITIONAL}` — N2: Included when poc.9 regressed or recorded NOT_RUN_CONDITIONAL); `B2-W6-SP09-FINAL` (`conditional` · predicate: `execution_disposition IN {TERMINAL_COMPLETE, TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, NOT_RUN_CONDITIONAL}` — N2: Included when executed or recorded NOT_RUN_CONDITIONAL); `B2-W6-SP11-BUDGET-GATE` (`conditional` · predicate: `execution_disposition IN {TERMINAL_COMPLETE, TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, NOT_RUN_CONDITIONAL}` — N2: Included when executed or recorded NOT_RUN_CONDITIONAL)
- **Exclusive `owned_paths`**: `docs/analysis/r2-consolidation/**`
- **Allowed modification scope**: `isolated branch r2/closeout-consolidation: docs/analysis/r2-consolidation/**`
- **Forbidden modification scope**: `main`, `dev`, `historical Round 1 reports`, `promoting EVIDENCE_ACCEPTANCE to GATE_ACCEPTANCE`
- **Expected artifacts**: Round 2 Consolidated Evidence Matrix separating execution_disposition, evidence_acceptance, product_gate_verdict, recovery_state, and candidate_identity; Explicit NOT_RUN_CONDITIONAL reason register and unavailable/rejected evidence inventory; Root Cause Delta Register; N6-compliant Telemetry & Case Study #28/#29 metrics (cost_usd_ticks=0 reported as UNKNOWN/UNPRICED, no unvalidated controlled-model claims)
- **Acceptance criteria**: Converges without deadlock even when one or more upstream tasks end in TERMINAL_FAIL, TERMINAL_BLOCKED (incl. Recovery State=EXHAUSTED), TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, or have evidence_acceptance IN {REJECTED, UNAVAILABLE, NOT_SUBMITTED}; Every comment thread expanded (never --roots-only without thread expansion) and stale fenced epochs ignored per N7; Zero conflation of execution_disposition, evidence_acceptance, recovery_state, and product_gate_verdict; missing/unaccepted evidence is NEVER reported as PASS; Exact arithmetic parity across counts and N6-compliant cost semantics (unpriced = UNKNOWN, never $0)
- **Negative tests**: Simulated W4 gate ending TERMINAL_BLOCKED + evidence_acceptance=UNAVAILABLE unblocks B2-W7-CONSOLIDATE while forcing product_gate_verdict=NOT_VERIFIED and blocking B2-W7-FINAL-ACCEPT; Simulated W4 gate ending TERMINAL_CANCELLED or TERMINAL_INCOMPLETE with REJECTED evidence unblocks B2-W7-CONSOLIDATE with explicit reason codes and blocks B2-W7-FINAL-ACCEPT; Any attempt to record product_gate_verdict=PASS with evidence_acceptance!=ACCEPTED fails validator immediately
- **Evidence requirements**: commit SHA + remote readback; remote ls-remote of all Round 2 branches; GH #15 & #28 summary checkpoints
- **Recommended Executor capability**: Suntory Independent Planner (Antigravity/Neon) or Suntory Integrator (OMP/GLM)
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Cross-provider independent Reviewer (strictly DIFFERENT provider/model from Consolidator — fixing Round 1 THEB-25 GLM-reviews-GLM blindspot!) — must verify distinct effective underlying model family/provider (not harness label alone), distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Stateless aggregation reproducible from git branches + Multica CLI JSON [N7: write strictly to isolated attempt branch attempt/b2-w7-consolidate/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W7-FINAL-ACCEPT` (Wave `W7` · Auth `L4` · Track `acceptance-gate` · Type `GATE` · `TIER_2_CRITICAL`)

- **Engineering objective**: Final Confirm & Combine — Overall Shared PoC Acceptance Gate (N2 + N3 + N5): verifies ALL required SP Gates (SP-01..SP-12 incl. SP-10-SECURITY, SP-12-SECURITY, G-P11-42, SP-09-FINAL, and SP-11-BUDGET-GATE or explicit Owner waiver) hold execution_disposition=TERMINAL_COMPLETE, evidence_acceptance=ACCEPTED, and product_gate_verdict=PASS on the EXACT SAME final Owner-frozen candidate digest (poc.7 if unchanged OR poc.9 after W6B full regression — ZERO inherited PASS across changed digests), AND all 25/25 product Owner Decisions (incl. ICR-OD-05/08/10) are adjudicated on GH #15.
- **GitHub Issue & authority refs**: `GH #15`, `E112..E134/E145`, `THEB-24`, `GH #15 C66 (7332868258: N2, N3, N4, N5)`
- **Owner Decision refs**: `ICR-OD-05`, `ICR-OD-08`, `ICR-OD-10`, `Candidate_Remediation`, `G-P11-42`, `Performance_Budget`, `BLK-01`, `BLK-02`, `BLK-06`, `BLK-07`, `BLK-08`
- **Input baseline SHA**: `B2-W7-CONSOLIDATE:accepted_sha`
- **Candidate lineage**: `single-uniform-final-frozen-candidate-digest (poc.7 OR poc.9; zero mixed-digest inheritance)`
- **Canonical promoted branch**: `r2/final-poc-acceptance` (Executor isolated attempt branch: `attempt/b2-w7-final-accept/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `B2-W7-CONSOLIDATE` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Consolidated evidence matrix independently reviewed PASS under Tier 2 Critical Review); `GATE-OWNER-ICR-OD-08-RULING` (`hard` · predicate: `owner_icr_od08_ruling_recorded_on_gh15` — All 25/25 product ODs adjudicated (incl. ICR-OD-08)); `GATE-OWNER-ICR-OD-10-RULING` (`hard` · predicate: `owner_icr_od10_ruling_recorded_on_gh15` — All 25/25 product ODs adjudicated (incl. ICR-OD-10)); `B2-W6-SP09-FINAL` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED && product_gate_verdict == PASS && candidate_digest == final_frozen_digest` — SP-09 GATE_ACCEPTANCE = PASS on exact final frozen candidate digest); `B2-W6-SP11-BUDGET-GATE` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED && (product_gate_verdict == PASS || owner_measure_only_waiver_on_gh15) && candidate_digest == final_frozen_digest` — SP-11 Budget Gate PASS (or explicit Owner measure-only ruling) on final frozen candidate digest); `B2-W6B-REGRESSION-GATES` (`conditional` · predicate: `if_poc9_required_then_(execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED && product_gate_verdict == PASS && all_binding_gates_match_poc9_digest)_else_not_run_conditional` — N3: Mandatory zero-inheritance single-digest binding regression PASS whenever router adoption creates a new candidate artifact (poc.9))
- **Exclusive `owned_paths`**: `docs/analysis/r2-final-acceptance/**`
- **Allowed modification scope**: `isolated branch r2/final-poc-acceptance: docs/analysis/r2-final-acceptance/**`
- **Forbidden modification scope**: `main`, `dev`, `merging to protected branches`, `authorizing SPEC Freeze/Gate B/PLAN/Release`
- **Expected artifacts**: Overall Shared PoC Acceptance Dossier for Owner sign-off
- **Acceptance criteria**: 100% of required SP Gates hold execution_disposition=TERMINAL_COMPLETE, evidence_acceptance=ACCEPTED, and product_gate_verdict=PASS on the EXACT SAME final frozen candidate SHA-256 digest (poc.7 if unchanged OR poc.9 + poc.10 if router adoption modified candidate; zero inherited PASS); Zero open blocking security subgates (SP-10-SECURITY, SP-12-SECURITY, G-P11-42); All 25/25 original product ODs adjudicated on GH #15; Tier 2 Critical Review independence verified by effective underlying model family, authorship, and independent evidence path (fail closed if unverified); Explicitly states Level L5 (SPEC Freeze, Gate B, PLAN, AUTH-07, general implementation, main/dev merge, Release) remains LOCKED and separately unauthorized
- **Negative tests**: Any single gate with evidence_acceptance!=ACCEPTED or product_gate_verdict!=PASS forces Overall PoC Acceptance to FAIL/BLOCKED; Any mixed-digest dossier (e.g., SP-09-FINAL on poc.9 paired with SP-01..08/10..12 PASS inherited from poc.7) fails closed (MIXED_CANDIDATE_DIGEST_REJECTED); Unverified underlying model/provider independence on Tier 2 Critical Review fails closed (REVIEW_INDEPENDENCE_UNVERIFIED)
- **Evidence requirements**: commit SHA + remote readback; complete SHA ledger; GH #15 final acceptance dossier
- **Recommended Executor capability**: Suntory Integrator + Independent Cross-Provider Audit (W0-qualified subscription-only Codex GPT-6.2 Sol (zero-overage verified) or Antigravity/Neon)
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Independent cross-provider final audit + explicit Owner approval on GH #15 — must verify distinct effective underlying model family/provider (not harness label alone), distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Stateless audit over accepted W4–W7 SHAs [N7: write strictly to isolated attempt branch attempt/b2-w7-final-accept/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W6B-ROUTER-INTEGRATE` (Wave `W6B` · Auth `L4` · Track `conditional-candidate-evolution` · Type `EVIDENCE` · `TIER_2_CRITICAL`)

- **Engineering objective**: Conditional N3 Router Candidate Integration: triggered ONLY IF GATE-OWNER-ICR-OD-10-RULING selects a router architecture requiring a candidate artifact change from frozen poc.7 (resolves to NOT_RUN_CONDITIONAL with reason CANDIDATE_DIGEST_UNCHANGED_FROM_POC7 if Pure MPA requires zero candidate mutation). Integrates ONLY the Owner-selected router mechanism in isolation atop frozen poc.7 lineage (never preselecting a router or treating W4 overlays as adopted product), preserving G-P11-40, SEC-R11-12, RH-33, and AUTH-08 candidate controls, and packs immutable suntory-theme-0.0.0-poc.9.tgz (plus poc.10 upgrade pair for SP-08) while preserving poc.5..poc.8 byte-identical.
- **GitHub Issue & authority refs**: `GH #15 C64 (7331400326: ICR-OD-10 = B, zero PASS inheritance)`, `GH #15 C66 (7332868258: N3, BLK-01=A)`, `GH #29 ST-CS-11`
- **Owner Decision refs**: `ICR-OD-10`, `BLK-01`, `Candidate_Remediation`
- **Input baseline SHA**: `B2-W3-QPKG-QUAL:owner_frozen_poc7_integration_sha`
- **Candidate lineage**: `disposable-poc9-from-owner-frozen-poc7-lineage`
- **Canonical promoted branch**: `poc/r2-candidate-poc9` (Executor isolated attempt branch: `attempt/b2-w6b-router-integrate/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-OWNER-ICR-OD-10-RULING` (`conditional` · predicate: `owner_icr_od10_requires_new_candidate_digest == true` — N3: Activates ONLY if Owner-selected router requires a candidate artifact change from frozen poc.7; otherwise NOT_RUN_CONDITIONAL (CANDIDATE_DIGEST_UNCHANGED_FROM_POC7)); `B2-W4-C3-ROUTERS` (`informational` · predicate: `non_blocking_reference_overlay_provenance` — N3: Experimental W4 overlays provide comparative reference only — never adopted directly as product without isolated integration)
- **Exclusive `owned_paths`**: `poc/shared-poc/router-integration-poc9/**`, `poc/shared-poc/scripts/build-qpkg-poc9.sh`, `poc/shared-poc/scripts/build-qpkg-poc10.sh`, `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.9.tgz`, `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.10.tgz`, `poc/shared-poc/artifacts/provenance-poc9.json`, `poc/shared-poc/artifacts/provenance-poc10.json`
- **Allowed modification scope**: `isolated attempt branch attempt/b2-w6b-router-integrate/e<epoch>-<run> promoted to poc/r2-candidate-poc9: poc/shared-poc/router-integration-poc9/**, poc/shared-poc/scripts/build-qpkg-poc9.sh, poc/shared-poc/scripts/build-qpkg-poc10.sh, poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.[9,10].tgz`
- **Forbidden modification scope**: `main`, `dev`, `audit-and-analysis`, `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.[1-8].tgz`, `unselected router overlays`
- **Expected artifacts**: suntory-theme-0.0.0-poc.9.tgz + provenance-poc9.json; suntory-theme-0.0.0-poc.10.tgz + provenance-poc10.json + overlay-diff-poc10.tsv; Router-adoption security & surface impact diff against frozen poc.7
- **Acceptance criteria**: Integrates strictly the exact router mechanism named in GATE-OWNER-ICR-OD-10-RULING on GH #15; Preserves poc.5, poc.6, poc.7, and poc.8 tarballs byte-identical; Maintains G-P11-40 files whitelist parity, SEC-R11-12 private:true / no publishConfig, and RH-33 client-import boundary; If GATE-OWNER-ICR-OD-10-RULING requires zero candidate artifact change, records NOT_RUN_CONDITIONAL with reason CANDIDATE_DIGEST_UNCHANGED_FROM_POC7
- **Negative tests**: Attempting execution without explicit Owner ICR-OD-10 ruling on GH #15 fails closed; Any byte mutation to poc.5..poc.8 fails build-qpkg-poc9.sh (exit 2); Prefetching private/unlisted links or leaking server config into client bundle fails negative control
- **Evidence requirements**: promoted commit SHA + remote ls-remote readback; poc.9 & poc.10 SHA-256 digests and byte lengths; SHA256SUMS
- **Recommended Executor capability**: Senior Coding Executor (Claude Code + DeepSeek Flash or W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Independent cross-provider Reviewer verifying exact Owner router scope, untouched poc.5..poc.8 digests, and tarball hygiene — must verify distinct effective underlying model family/provider, distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Checkpoint JSON after router integration, after self-tests, and after poc.9/poc.10 packing [N7: write strictly to isolated attempt branch attempt/b2-w6b-router-integrate/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W6B-QPKG-QUAL` (Wave `W6B` · Auth `L4` · Track `conditional-qualification` · Type `GATE` · `TIER_2_CRITICAL`)

- **Engineering objective**: Conditional N3 Q-PKG Qualification of poc.9/poc.10: independently qualifies suntory-theme-0.0.0-poc.9.tgz (and poc.10 upgrade pair) on npm and pnpm consumers (installed parity, G-P11-40, SEC-R11-12, RH-33, upgrade/rollback smoke, provenance) and submits exact SHA-256 digests for separate Owner Freeze (GATE-AUTH-L4-POC9-DIGEST-FREEZE) on GH #15 before any poc.9 regression gates run.
- **GitHub Issue & authority refs**: `GH #15 C64 (7331400326)`, `GH #15 C66 (7332868258: N3, N4)`
- **Owner Decision refs**: `ICR-OD-10`, `BLK-01`, `Candidate_Remediation`
- **Input baseline SHA**: `B2-W6B-ROUTER-INTEGRATE:accepted_sha`
- **Candidate lineage**: `poc.9 + poc.10 (pre-freeze qualification)`
- **Canonical promoted branch**: `qualification/r2-qpkg-poc9` (Executor isolated attempt branch: `attempt/b2-w6b-qpkg-qual/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `B2-W6B-ROUTER-INTEGRATE` (`conditional` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — N3: Independently qualify packed poc.9 (and poc.10) tarballs when built); `B2-W0-TOOLCHAIN` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Qualified shared verification toolchain required for poc.9 Q-PKG)
- **Exclusive `owned_paths`**: `docs/evidence/r2-qpkg-poc9/**`
- **Allowed modification scope**: `isolated attempt branch attempt/b2-w6b-qpkg-qual/e<epoch>-<run> promoted to qualification/r2-qpkg-poc9: docs/evidence/r2-qpkg-poc9/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/theme/**`, `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.[1-10].tgz (read-only)`
- **Expected artifacts**: Q-PKG v2 qualification report for poc.9/poc.10; npm + pnpm installed-parity & lockfile hashes; Owner Freeze Request summary for GATE-AUTH-L4-POC9-DIGEST-FREEZE on GH #15
- **Acceptance criteria**: 100% Q-PKG qualification assertions PASS on both npm and pnpm consumers for poc.9/poc.10; Zero mutations to poc.5..poc.10 tarballs; Explicit Owner Freeze approval (GATE-AUTH-L4-POC9-DIGEST-FREEZE) recorded on GH #15 before B2-W6B-REGRESSION-GATES launches
- **Negative tests**: Single-byte tamper on poc.9 tarball fails qualification closed; Installed-vs-tarball parity mismatch fails closed
- **Evidence requirements**: promoted branch SHA + remote ls-remote readback; Owner Freeze comment URL on GH #15; SHA256SUMS
- **Recommended Executor capability**: Coding Executor (Claude Code + DeepSeek Flash or W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Independent cross-provider Reviewer re-hashing poc.9/poc.10 tarballs and re-running npm+pnpm parity/negative checks; STOP for separate Owner Freeze — must verify distinct effective underlying model family/provider, distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Checkpoint JSON after npm qualification, after pnpm qualification, and at Owner Freeze handoff [N7: write strictly to isolated attempt branch attempt/b2-w6b-qpkg-qual/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].

### `B2-W6B-REGRESSION-GATES` (Wave `W6B` · Auth `L4` · Track `conditional-binding-regression` · Type `GATE` · `TIER_2_CRITICAL`)

- **Engineering objective**: Conditional N3 Zero-Inheritance Binding Regression Suite on Owner-frozen poc.9 (and poc.10): invalidates all prior poc.7 PASS verdicts for final acceptance whenever candidate digest changes, and re-executes ALL applicable binding Shared PoC gates (SP-01, SP-02, SP-03, SP-04, SP-05, SP-06, SP-07-BASE, SP-08 [poc.9->poc.10->poc.9 + G-P11-42], SP-10 [incl. SP-10-SECURITY + Q-SP v7], SP-11 [incl. scale-300 + cross-browser axe-core feeding B2-W6-SP11-BUDGET-GATE], SP-12 [incl. SP-12-SECURITY + RH-33], plus SP-07-INCR verification if incremental build interacts with router output) against the exact Owner-frozen poc.9 digest (can fan out internally per SP into isolated sub-paths evidence/r2-poc9-regression/sp-XX/ under separate Multica child tasks ONLY after L4 poc.9 freeze).
- **GitHub Issue & authority refs**: `GH #15 C64 (7331400326: zero PASS inheritance across new candidates)`, `GH #15 C66 (7332868258: N3, N2, N5)`
- **Owner Decision refs**: `ICR-OD-10`, `Candidate_Remediation`, `G-P11-42`, `ICR-OD-05`, `Performance_Budget`
- **Input baseline SHA**: `GATE-AUTH-L4-POC9-DIGEST-FREEZE:owner_frozen_poc9_and_poc10_sha`
- **Candidate lineage**: `owner-frozen-poc9-and-poc10 (zero inheritance from poc.7)`
- **Canonical promoted branch**: `r2/poc9-binding-regression` (Executor isolated attempt branch: `attempt/b2-w6b-regression-gates/e<epoch>-<run_short>`)
- **Prerequisites & dependency type**: `GATE-AUTH-L4-POC9-DIGEST-FREEZE` (`conditional` · predicate: `owner_frozen_poc9_digest_on_gh15` — N3: Runs ALL applicable binding Shared PoC regression gates against exact Owner-frozen poc.9 digest (zero inherited PASS from poc.7)); `B2-W0-TOOLCHAIN` (`hard` · predicate: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` — Shared verification toolchain required for poc.9 binding regression gates)
- **Exclusive `owned_paths`**: `evidence/r2-poc9-regression/**`
- **Allowed modification scope**: `isolated attempt branch attempt/b2-w6b-regression-gates/e<epoch>-<run> promoted to r2/poc9-binding-regression: evidence/r2-poc9-regression/**`
- **Forbidden modification scope**: `main`, `dev`, `poc/shared-poc/**`, `Round 1 sp-*-poc/evid branches`, `W4 poc.7 evidence branches evidence/r2-sp-*/** (preserve immutable!)`
- **Expected artifacts**: evidence/r2-poc9-regression/sp-{01..08,10,11,12}/ full re-executed binding gate packs on frozen poc.9 (+ poc.10 for SP-08); Digest-invalidation ledger proving zero inherited poc.7 PASS outcomes; SHA256SUMS
- **Acceptance criteria**: 100% of applicable binding gates (SP-01..SP-08, SP-10 incl. SP-10-SECURITY, SP-11, SP-12 incl. SP-12-SECURITY, G-P11-42) re-executed directly against exact Owner-frozen poc.9 SHA-256 digest (and poc.10 for SP-08); Zero inherited PASS records copied from poc.7 evidence; Preserves W4 poc.7 evidence branches completely untouched for audit provenance; Resolves cleanly to NOT_RUN_CONDITIONAL (reason: CANDIDATE_DIGEST_UNCHANGED_FROM_POC7) if no poc.9 candidate was required
- **Negative tests**: Any evidence row citing poc.7 digest instead of frozen poc.9 digest fails digest-uniformity validator (MIXED_CANDIDATE_DIGEST_REJECTED); Re-injected security or diagnostic regression on poc.9 flips corresponding SP-10/SP-12/SP-08 gate verdict to FAIL
- **Evidence requirements**: promoted branch SHA + remote ls-remote readback; per-gate candidate_identity digest ledger matching GATE-AUTH-L4-POC9-DIGEST-FREEZE; SHA256SUMS
- **Recommended Executor capability**: Parallel Executor lanes (Claude Code + DeepSeek Flash or W0-qualified subscription-only Cursor Composer 2.5 Standard (zero-overage verified))
- **Independent Reviewer requirements**: [TIER_2_CRITICAL / N5 fail-closed] Independent cross-provider Reviewers reproducing poc.9 security, upgrade/rollback, and binding checks from frozen poc.9 digest in fresh scratch — must verify distinct effective underlying model family/provider, distinct author identity, and independent clean-scratch evidence path; fail closed if unverified.
- **Recovery checkpoint requirements**: Checkpoint JSON per re-executed SP gate on poc.9 [N7: write strictly to isolated attempt branch attempt/b2-w6b-regression-gates/e<epoch>-<run_short> with monotonic fence_epoch + lease_id in suntory.checkpoint/v2 JSON & commit trailers; Single Authorized Promoter only; stale writers rejected; never force-clean unrecovered work; secret-redacted].
