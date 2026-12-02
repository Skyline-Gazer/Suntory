# Corrected Execution Plan & DAG Architecture (`B2-P1-A` Closeout)

> **Machine-Readable Source of Truth**: [`02-corrected-execution-dag.json`](02-corrected-execution-dag.json) (`suntory.b2-p1a.execution-dag/v2` — **36 work packages**, **9 first-class `external_gates`**, **9 waves `W0–W7` incl. conditional `W6B`**, **106 typed edges**).
> **Original Planning Input Preserved**: `docs/analysis/2026-12-02-round2-neon-planning/04-proposed-execution-dag.json` (`57ad83fd5d9d7cdc4b2f121983d218d436c1dab0`, untouched).
> **Authorization Mode**: `PLANNING_ONLY` — no W0/W1+ execution or task release authorized by this document.

## 1. Structural Corrections vs. Original `57ad83fd` DAG

| Dimension | Original `57ad83fd` (`v1`) | Corrected `B2-P1-A` (`v2`) | Finding Fixed |
| :--- | :--- | :--- | :---: |
| Work Packages / External Gates | 33 WPs / 0 first-class external gate nodes | **36 WPs** (+3 conditional `W6B` nodes) / **9 first-class `external_gates`** (`L0–L4`) | **N1, N3, N4** |
| W0 Qualification Downstream Gating | `B2-W0-GM-POC` and `B2-W0-FAULT-POC` had 0 outgoing edges (orphan sinks) | `B2-W0-ERRATA`, `B2-W0-GM-POC`, `B2-W0-FAULT-POC` (`hard`) + `B2-W0-TOOLCHAIN` (`informational` to L2, `hard` to W3/L3/W4) explicitly gate `GATE-AUTH-L2-W1-ENGINEERING-RELEASE` | **N1** |
| Authorization Ladder | Single 8-gate pre-start wall creating circular W0 creation dependency | Acyclic 6-level ladder (`L0` now → `L1` W0 sandbox → `L2` W1–W3 → `L3` `poc.7` freeze & W4–W5 → `L4` post-decision/`poc.9` freeze & overall PoC accept → `L5` permanently locked) | **N4** |
| Global Canary Redesign | Zero global `SP-01` Canary barrier | Preserved: **zero global `SP-01` Canary barrier**; all 13 W4 tasks launch concurrently once `GATE-AUTH-L3-POC7-DIGEST-FREEZE` + `B2-W0-TOOLCHAIN` pass | **N1** |
| Consolidation Convergence | `B2-W7-CONSOLIDATE` required `evidence_accepted=true` (deadlocks on `BLOCKED`/`CANCELLED`/`UNAVAILABLE`) | Triggers on **ANY terminal `execution_disposition`** (`TERMINAL_COMPLETE`, `TERMINAL_FAIL`, `TERMINAL_BLOCKED`, `TERMINAL_INCOMPLETE`, `TERMINAL_CANCELLED`, `NOT_RUN_CONDITIONAL` with reason code); strictly separates `execution_disposition`, `evidence_acceptance`, `product_gate_verdict`, `recovery_state`, and `candidate_identity` | **N2** |
| Router Candidate Evolution (`poc.9`) | Prose mention only; implicit PASS inheritance from `poc.7` | Explicit conditional Wave `W6B` (`B2-W6B-ROUTER-INTEGRATE` → `B2-W6B-QPKG-QUAL` → `GATE-AUTH-L4-POC9-DIGEST-FREEZE` → `B2-W6B-REGRESSION-GATES`) with `NO_DIGEST_INHERITANCE` & Single-Digest Uniformity in `B2-W7-FINAL-ACCEPT` | **N3** |
| Writer Isolation & Recovery | Shared mutable task branch + `--active`/`ls-remote` only | Isolated per-attempt branches `attempt/<wp>/e<epoch>-<run>` + monotonic `fence_epoch` / `lease_id` + Single Authorized Promoter + stale-writer rejection | **N7** |

## 2. Corrected Execution DAG (`suntory.b2-p1a.execution-dag/v2`)

```mermaid
flowchart TD
    L0["L0: GATE-AUTH-L0-PLAN-CORRECTION (NOW: Planning Only)"] --> L1["L1: GATE-AUTH-L1-W0-SANDBOX (Owner Auth after P1-A Review)"]

    L1 --> ERR["W0: B2-W0-ERRATA (BLK-01/02/OD-10 Binding)"]
    L1 --> TC["W0: B2-W0-TOOLCHAIN"]
    L1 --> PB["W0: B2-W0-PERF-BASE"]
    L1 --> GM["W0: B2-W0-GM-POC (BLK-07/08/N2)"]
    L1 --> FI["W0: B2-W0-FAULT-POC (N7/BLK-06/08)"]

    ERR -. "info" .-> TC
    ERR -. "info" .-> PB

    ERR --> L2["L2: GATE-AUTH-L2-W1-ENGINEERING-RELEASE (Owner Release)"]
    GM --> L2
    FI --> L2
    TC -. "info (hard at W3/W4)" .-> L2

    L2 --> W1["W1: 5 Disjoint Candidate Remediation WPs (BLK-01 from 921d3ec1)"]
    ERR --> W1
    W1 --> W2["W2: B2-W2-CANDIDATE-INTEGRATE (poc.7 & poc.8)"]
    W2 --> W3["W3: B2-W3-QPKG-QUAL"]
    TC --> W3

    W3 --> L3["L3: GATE-AUTH-L3-POC7-DIGEST-FREEZE (Owner Digest Freeze)"]
    TC --> L3

    L3 --> W4G["W4: Parallel SP-01..06, 08, 09-BASE, 10, 11, 12 (Zero Canary)"]
    L3 --> SP07B["W4: B2-W4-SP07-BASE"]
    L3 --> C3R["W4: B2-W4-C3-ROUTERS (4 Isolated Overlays)"]
    TC --> W4G
    TC --> SP07B
    TC --> C3R
    ERR --> C3R

    SP07B -. "cond E060: GATE_PASS" .-> SP07I["W5: B2-W5-SP07-INCR"]
    C3R --> OD10B["W5: B2-W5-OD10-BRIEF"]
    PB --> PERFP["W5: B2-W5-PERF-PROPOSAL"]
    W4G --> PERFP
    C3R --> PERFP

    SP07I -. "cond" .-> OD08B["W6: B2-W6-OD08-BRIEF"]
    OD08B --> OD08G["L4: GATE-OWNER-ICR-OD-08-RULING"]

    OD10B --> OD10G["L4: GATE-OWNER-ICR-OD-10-RULING"]
    PERFP --> PERFG["L4: GATE-OWNER-PERF-BUDGET-FREEZE"]

    OD10G -. "cond N3: if new digest" .-> W6B1["W6B: B2-W6B-ROUTER-INTEGRATE (poc.9)"]
    C3R -. "info (non-adopted ref)" .-> W6B1
    W6B1 -. "cond" .-> W6B2["W6B: B2-W6B-QPKG-QUAL"]
    TC --> W6B2
    W6B2 -. "cond" .-> L4P9["L4: GATE-AUTH-L4-POC9-DIGEST-FREEZE"]
    L4P9 -. "cond N3: zero PASS inheritance" .-> W6B3["W6B: B2-W6B-REGRESSION-GATES"]
    TC --> W6B3

    OD10G --> SP09F["W6: B2-W6-SP09-FINAL"]
    W4G --> SP09F
    L4P9 -. "cond N3" .-> SP09F

    W4G --> SP11B["W6: B2-W6-SP11-BUDGET-GATE"]
    PERFG -. "cond" .-> SP11B
    W6B3 -. "cond N3" .-> SP11B

    W4G -- "hard: ANY terminal disp (N2)" --> CONS["W7: B2-W7-CONSOLIDATE (Non-Deadlocking)"]
    SP07B -- "hard: ANY terminal disp (N2)" --> CONS
    C3R -- "hard: ANY terminal disp (N2)" --> CONS
    SP07I -. "cond: terminal or NOT_RUN" .-> CONS
    W6B1 -. "cond: terminal or NOT_RUN" .-> CONS
    W6B2 -. "cond: terminal or NOT_RUN" .-> CONS
    W6B3 -. "cond: terminal or NOT_RUN" .-> CONS
    SP09F -. "cond: terminal or NOT_RUN" .-> CONS
    SP11B -. "cond: terminal or NOT_RUN" .-> CONS

    CONS --> FIN["W7: B2-W7-FINAL-ACCEPT (Single-Digest Uniform PASS + 25/25 ODs)"]
    OD08G --> FIN
    OD10G --> FIN
    SP09F --> FIN
    SP11B --> FIN
    W6B3 -. "cond N3: required if poc.9" .-> FIN
    FIN --> OWNACC["L4: GATE-OWNER-OVERALL-POC-ACCEPTANCE (L5 Remains LOCKED)"]
```

## 3. Edge Type Semantics (Enforced by `V2_EDGE_SEMANTICS`)

1. **`hard` edge**: Target CANNOT start until source satisfies the edge's exact machine-readable `predicate`.
   - For standard engineering/gate edges: `execution_disposition == TERMINAL_COMPLETE && evidence_acceptance == ACCEPTED` (and `product_gate_verdict == PASS` where product gate acceptance is required).
   - For `B2-W7-CONSOLIDATE` edges (**N2**): `execution_disposition IN {TERMINAL_COMPLETE, TERMINAL_FAIL, TERMINAL_BLOCKED, TERMINAL_INCOMPLETE, TERMINAL_CANCELLED, NOT_RUN_CONDITIONAL}` — guaranteeing non-deadlocking closeout under negative outcomes, while NEVER converting missing/unaccepted evidence into `PASS`!
2. **`conditional` edge**: Target activates ONLY when its trigger condition evaluates `true` (e.g., `E060`: `B2-W4-SP07-BASE` achieves `GATE_PASS`; **N3**: `GATE-OWNER-ICR-OD-10-RULING` selects a router altering the `poc.7` candidate digest; Performance Budget: Owner freezes numerical thresholds). When the trigger condition evaluates `false`, the target MUST NOT hang indefinitely — it transitions deterministically to `execution_disposition = NOT_RUN_CONDITIONAL` with an explicit `not_run_reason_code` (`UPSTREAM_E060_GATE_NOT_PASS`, `CANDIDATE_DIGEST_UNCHANGED_FROM_POC7`, `OWNER_DECISION_NOT_TRIGGERED`, `CONDITION_FALSE`, or `SCOPE_CANCELLED`), unblocking `B2-W7-CONSOLIDATE` cleanly.
3. **`informational` edge**: Non-blocking provenance or alignment link (e.g., `B2-W0-ERRATA → B2-W0-TOOLCHAIN`, `B2-W0-TOOLCHAIN → GATE-AUTH-L2-W1-ENGINEERING-RELEASE`, `B2-W4-C3-ROUTERS → B2-W6B-ROUTER-INTEGRATE`). Never blocks scheduling readiness.

## 4. Critical Paths

- **`CP-1-PRIMARY`** (14 nodes): `GATE-AUTH-L0-PLAN-CORRECTION` → `GATE-AUTH-L1-W0-SANDBOX` → `B2-W0-ERRATA` → `GATE-AUTH-L2-W1-ENGINEERING-RELEASE` → `B2-W1-TAX-ID-LEGACY` → `B2-W2-CANDIDATE-INTEGRATE` → `B2-W3-QPKG-QUAL` → `GATE-AUTH-L3-POC7-DIGEST-FREEZE` → `B2-W4-SP07-BASE` → `B2-W5-SP07-INCR` → `B2-W6-OD08-BRIEF` → `GATE-OWNER-ICR-OD-08-RULING` → `B2-W7-FINAL-ACCEPT` → `GATE-OWNER-OVERALL-POC-ACCEPTANCE`.
- **`CP-2-ROUTER-NEW-CANDIDATE`** (17 nodes — conditional **N3** path if router adoption modifies candidate): `... → GATE-AUTH-L3-POC7-DIGEST-FREEZE → B2-W4-C3-ROUTERS → B2-W5-OD10-BRIEF → GATE-OWNER-ICR-OD-10-RULING → B2-W6B-ROUTER-INTEGRATE → B2-W6B-QPKG-QUAL → GATE-AUTH-L4-POC9-DIGEST-FREEZE → B2-W6B-REGRESSION-GATES → B2-W7-FINAL-ACCEPT → GATE-OWNER-OVERALL-POC-ACCEPTANCE`.
- **`CP-3-PERF-BUDGET`** (8 nodes): `GATE-AUTH-L0-PLAN-CORRECTION → GATE-AUTH-L1-W0-SANDBOX → B2-W0-PERF-BASE → B2-W5-PERF-PROPOSAL → GATE-OWNER-PERF-BUDGET-FREEZE → B2-W6-SP11-BUDGET-GATE → B2-W7-FINAL-ACCEPT → GATE-OWNER-OVERALL-POC-ACCEPTANCE`.

## 5. Wave Execution Summary & Disjoint Ownership Guarantees

- **Zero Concurrent File Overlap**: Every parallel wave (`W0`, `W1`, `W4`, `W5`, `W6`) uses strictly disjoint `owned_paths` and globally unique `canonical_branch` names (verified programmatically by `V6_WORKTREE_AND_OWNERSHIP_DISJOINTNESS`).
- **No Premature Adoption**: `B2-W4-C3-ROUTERS` builds 4 isolated experimental overlays under `poc/shared-poc/router-variants/**` atop read-only frozen `poc.7`; those overlays are **never** adopted directly into `poc.7` or product branches.
- **No Mixed-Digest Acceptance**: If `GATE-OWNER-ICR-OD-10-RULING` produces `poc.9`, all `poc.7` gate PASS verdicts are invalidated for final acceptance (`stale_for_final_acceptance = true`) and re-executed against frozen `poc.9` in `B2-W6B-REGRESSION-GATES` before `B2-W7-FINAL-ACCEPT` can pass.
