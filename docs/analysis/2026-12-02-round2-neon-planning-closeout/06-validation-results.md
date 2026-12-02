# Deterministic Offline Validation Results (`B2-P1-A` Closeout)

> **Validation Scope**: **`OFFLINE_DETERMINISTIC_PLANNING_VALIDATION_ONLY`** (`live_w0_runtime_executed = false`).
> **Runtime Environment**: Node.js `v24.22.3` on Linux DevBox, zero external npm dependencies.
> **Validation Script**: [`scripts/validate-closeout.mjs`](scripts/validate-closeout.mjs) (reproducible read-only command: `node docs/analysis/2026-12-02-round2-neon-planning-closeout/scripts/validate-closeout.mjs`).
> **Machine-Readable Report**: [`06-validation-results.json`](06-validation-results.json).

---

## 1. Boundary Distinction: Executed Offline Validations vs. Future W0 Runtime Tests

To prevent any conflation of planning verification with live execution evidence:

- **Executed NOW (Offline Deterministic Planning & Contract Checks — `PASS`)**: Static graph/DAG proofs, bi-directional JSON/TSV integrity checks, authorization-level monotonicity proofs, deterministic state-machine simulations (N2 terminal consolidation, N3 candidate digest invalidation, N5 review independence, N7 fenced recovery & stale-writer rejection), concurrent path-ownership collision checks, N6 cost-semantics & hygiene linting, Markdown link verification (`node scripts/check-doc-links.mjs`), and SHA-256 preservation checks on original `57ad83fd` artifacts.
- **NOT Executed Yet (Future W0 Live Runtime Qualification — `NOT_YET_EXECUTED`, gated behind separate Owner `L1` approval)**:
  - Live GitHub ruleset deployment & DevBox credential negative test (`BLK-07`, `BLK-10` in `B2-W0-GM-POC`).
  - Live Multica `0.13.0` creation & testing of the 5 structured properties (`BLK-08`) and fixed `in_progress` workflow-handler recovery lane (`BLK-12` in `B2-W0-FAULT-POC`).
  - Live 7-scenario synthetic fault-injection execution with real Multica runs/wakeups (`B2-W0-FAULT-POC`).
  - Live Cursor Composer 2.5 Standard / Codex Sol CLI auth, zero-overage enforcement & quota-pool independence checks (`BLK-06`, `BLK-11`).
  - Live candidate remediation (`W1–W3`), `poc.7`/`poc.8` Q-PKG builds, and Wave 4–7 Shared PoC gate runs.

---

## 2. Executable Offline Validation Matrix (`11/11 PASS` · `2,283` Assertions)

| Check ID | Required Validation Area | Status | Assertions | Key Verified Metrics & Negative Tests |
| :--- | :--- | :---: | :---: | :--- |
| **`V1_DAG_ACYCLICITY_AND_INTEGRITY`** | DAG acyclicity & referential integrity | **`PASS`** | `1,369` | `45` total nodes (`36` WPs + `9` external gates), `106` edges, `9` waves, `3` critical paths; Kahn topological sort acyclic; 100% bi-directional sync between `edges[]` and `work_packages[].prerequisites[]`; negative tests caught synthetic cycle (`B2-W2-CANDIDATE-INTEGRATE -> B2-W0-ERRATA`) and dangling endpoint. |
| **`V2_EDGE_SEMANTICS`** | Hard, conditional & informational dependency semantics | **`PASS`** | `323` | `86` `hard`, `16` `conditional`, `4` `informational` edges with non-empty predicates & reasons; zero global `SP-01` Canary barrier (`SP-01` outgoing = `[B2-W7-CONSOLIDATE]`); verified `informational` edges never block (`B2-W0-TOOLCHAIN`), `hard` edges block (`W1` without `L2`), and false `conditional` edges resolve to `NOT_RUN_CONDITIONAL` (`SP-07-INCR`). |
| **`V3_AUTH_LEVELS_AND_W0_GATES`** | W0 release prerequisites & non-circular authorization boundaries (`N1`, `N4`) | **`PASS`** | `52` | `6` strictly monotonic authorization levels (`L0..L4` + locked `L5`); zero circularity (`GATE-AUTH-L1-W0-SANDBOX` has 0 W0 dependencies; negative test rejects circular W0→L1 edge); `5/5` W0 nodes have downstream dependents (`B2-W0-ERRATA`, `B2-W0-GM-POC`, `B2-W0-FAULT-POC` hard-gate `L2`; `B2-W0-TOOLCHAIN` hard-gates `W3`, `L3`, and all 13 `W4` tasks); all 7 `L5` post-PoC items locked. |
| **`V4_TERMINAL_CONSOLIDATION_CONVERGENCE`** | Terminal-state convergence under negative outcomes (`N2`) | **`PASS`** | `7` | `7` deterministic traces verified: all-PASS `poc.7` (with `W6B` `NOT_RUN_CONDITIONAL`), `TERMINAL_FAIL`, `TERMINAL_BLOCKED` + `EXHAUSTED` + `UNAVAILABLE`, `TERMINAL_INCOMPLETE` + `REJECTED`, `TERMINAL_CANCELLED` + `NOT_SUBMITTED`, negative test rejecting illegal `PASS` with `UNAVAILABLE` evidence (`MISSING_OR_UNACCEPTED_EVIDENCE_CANNOT_PASS`), and active `RUNNING` node waiting cleanly. |
| **`V5_CANDIDATE_DIGEST_INVALIDATION`** | Candidate digest changes & regression invalidation (`N3`) | **`PASS`** | `10` | Verified conditional `W6B` chain (`3` WPs + `GATE-AUTH-L4-POC9-DIGEST-FREEZE`); simulated `poc.7 -> poc.9` digest flip invalidated `12/12` prior `poc.7` gate `PASS` records; negative test caught mixed-digest dossier (`11 poc.9 + 1 stale poc.7`); full uniform `poc.9` regression accepted; immutable `poc.[1-6]` tarballs verified in forbidden scopes. |
| **`V6_WORKTREE_AND_OWNERSHIP_DISJOINTNESS`** | Worktree & file ownership conflicts | **`PASS`** | `226` | `36/36` globally unique `canonical_branch` names; isolated `attempt/*` pattern on all 36 WPs; **`516` concurrent WP pairs** verified with **0 `owned_paths` collisions** (including glob/prefix containment); zero writes to monolith `src/` or frozen `poc.[1-6].tgz`; negative test caught injected W1 collision on `poc/shared-poc/theme/src/config.js`. |
| **`V7_RECOVERY_FENCING_AND_STALE_WRITER`** | Recovery stale-writer rejection contract (`N7`) | **`PASS`** | `11` | `05-checkpoint-contract-v2.example.json` validated cleanly; `8` N7 state-machine scenarios verified: Epoch `1 -> 2` fenced handoff preserving Epoch 1 read-only (`unrecovered_local_host_work` flagged, zero forced cleanup), returning Epoch 1 writer rejected (`STALE_EPOCH_REJECTED`), direct Executor canonical bypass rejected (`UNAUTHORIZED_PROMOTER`), mismatched lease rejected (`LEASE_MISMATCH_REJECTED`), returning Epoch 1 comment ignored (`STALE_COMMENT_FENCED`), synthetic secret + local path checkpoint rejected (`CHECKPOINT_HYGIENE_REJECTED`), valid Epoch 2 Single Promoter promotion accepted, and bounded exhaustion at `max_recovery_attempts=2` halted at `Recovery State=EXHAUSTED` / `TERMINAL_BLOCKED` / `Gate Verdict=NOT_VERIFIED`. |
| **`V8_OWNER_DECISION_TRACEABILITY`** | Complete Owner Decision → WP → acceptance traceability | **`PASS`** | `235` | All `11/11` Owner Decisions (`ICR-OD-05`, `ICR-OD-10`, `Candidate_Remediation`, `G-P11-42`, `Performance_Budget`, `ICR-OD-08`, `BLK-01`, `BLK-02`, `BLK-06`, `BLK-07`, `BLK-08`) bi-directionally traced to valid WPs, exact GH `#15` authority comment IDs, and binding acceptance conditions; `01-n1-n7-disposition-matrix.tsv` verified (`1` header + `12` valid 8-column rows). |
| **`V9_REVIEW_INDEPENDENCE_N5`** | Effective model/provider review independence (`N5`) | **`PASS`** | `4` | Valid cross-model/provider pair passes; negative tests reject harness-only theater (distinct harnesses `claude` vs `omp` masking same `glm` family), fail closed on Tier 2 Critical with `GATEWAY_ALIAS_UNVERIFIED`, and reject non-independent scratch evidence paths. |
| **`V10_COST_SEMANTICS_N6`** | Normalized cost semantics & artifact hygiene (`N6`) | **`PASS`** | `14` | All closeout `.md`/`.json`/`.tsv` artifacts linted clean (zero runtime-local paths, zero side-effecting mentions, zero `cost_usd_ticks=0` conflated with zero added cost, zero `BLOCKED_QUOTA` inside `Gate Verdict`); `2` negative linter tests confirmed violation detection works. |
| **`V11_ORIGINAL_ARTIFACTS_INTACT`** | Original `57ad83fd` planning artifact preservation | **`PASS`** | `32` | Recomputed SHA-256 of all `15/15` files in `docs/analysis/2026-12-02-round2-neon-planning/` against original `SHA256SUMS` — 100% byte-identical. |

---

## 3. Repository Link & Checksum Verification Commands

Executed inside the isolated closeout worktree (`research/round2-neon-planning-closeout`):

```text
$ node docs/analysis/2026-12-02-round2-neon-planning-closeout/scripts/validate-closeout.mjs
SUMMARY: PASS | 11/11 checks passed | 2283 assertions | scope=OFFLINE_DETERMINISTIC_PLANNING_VALIDATION_ONLY | live_w0_runtime_executed=false

$ node scripts/check-doc-links.mjs
Link check passed: 51 Markdown files.

$ (cd docs/analysis/2026-12-02-round2-neon-planning && sha256sum -c SHA256SUMS)
15/15 OK (exit 0)

$ (cd docs/analysis/2026-12-02-round2-neon-planning-closeout && sha256sum -c SHA256SUMS)
13/13 OK (exit 0)
```
