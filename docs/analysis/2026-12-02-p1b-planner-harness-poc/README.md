# B2-P1B — Planner & Harness Comparative PoC Preparation

Status: `P1B_BENCHMARK_PREPARATION_REVIEW_READY` — **CONDITIONAL** (see `blockers-and-release-checklist.md`).

Authority: PREPARATION_ONLY. Owner record: GitHub issue #28 comment 7332988422 (MC-19, PROTOCOL_FROZEN / EXECUTION_NOT_RELEASED) and comment 7333660230 (PREP-02 preflight checkpoint). Owner decisions: #15 comment 7331400326. No premium model inference was invoked during preparation; no benchmark arm was executed.

## Purpose

Prepare a reproducible, quota-aware comparative benchmark for Planner models (Sol vs Neon; optionally Astra) and Planning-to-Execution Handoff mechanisms, without executing it. All model invocation commands are documented but unexecuted.

## Deliverable index

| # | File | Covers |
|---|------|--------|
| 1 | `README.md` | this index |
| 2 | `runtime-capability-matrix.tsv` | PREP-02 installed capability audit (no inference) |
| 3 | `benchmark-protocol.md` | sealed-input methodology, isolation rules, experiment register |
| 4 | `frozen-input-manifest.json` | Gate A SHAs, authority cutoff, in-scope vs forbidden inputs |
| 5 | `planner-benchmark-prompt.md` | identical model-neutral bounded planning task prompt |
| 6 | `planner-output.schema.json` | expected structured Planner output schema |
| 7 | `scoring-rubric.md` | PREP-04 measurable scoring + hard disqualification conditions |
| 8 | `handoff-sandbox-spec.md` + `sandbox/` | PREP-05 isolated handoff sandbox + test assets |
| 9 | `overlays/benchmark-mode.yml`, `overlays/handoff-mode.yml` | PREP-06 isolated OMP config overlays |
| 10 | `recovery-mode-proposal.md` | Recovery Mode design (design only) |
| 11 | `runbooks.md` | EXP-01..EXP-06 exact commands + release prerequisites |
| 12 | `experiment-results.schema.json` | machine-readable results schema |
| 13 | `blockers-and-release-checklist.md` | remaining UNVERIFIED items + release gates |
| 14 | `SHA256SUMS` | digest ledger of this directory |
| — | `scripts/verify-gate-a.sh`, `scripts/build-input-pack.sh` | reproducible preparation + verification commands |
| — | `input-pack/` | sealed read-only snapshot manifest (files copied per frozen SHA) |

## Gate A — frozen input verification result (2026-12-02)

All six canonical SHAs verified present on `origin` (exact commit subjects in `frozen-input-manifest.json`; re-verify with `scripts/verify-gate-a.sh`):

- Product dev `f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2` — present
- Product main `9df2a1a2ebe895c277ea267434476acff7758fd6` — present
- Frozen research `2d3be761df75c10dbc72c2dbb0c8573941d47c70` — present
- Candidate source `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa` — present
- GLM Integrator baseline `9897f5a4645d01e748044de08f8b19358e5582c7` — present
- Neon Planner baseline `57ad83fd5d9d7cdc4b2f121983d218d436c1dab0` — present

Protected product refs (`main`, `dev` at the SHAs above) were not modified. Work delivered only on isolated branch `research/p1b-planner-harness-poc`.

## Hard boundaries honored

No premium inference; no benchmark execution; no production implementation; no changes to existing Agents; no global OMP config changes; no Round 1 task wakeups; no GitHub Project state changes; no product Gate acceptance; no frozen-input mutation; no quota exhaustion tests; no automatic dispatch upon quota reset.
