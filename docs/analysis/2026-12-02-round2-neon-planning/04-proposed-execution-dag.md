# Deliverable 4 — Proposed Execution DAG & Critical Path

> Provenance: Recovered verbatim from `THEB-26` Run 1 (`01a23462-23d4-72dc-991f-6b419306ef33`, comment `01a23476-ade2-76cf-acc9-45d443ca355c`, attachment `01a23476-a945-71e1-8c84-208750d0eb31`). Authorization: `PLANNING_ONLY` — does not authorize engineering execution.

## 4. Deliverable 4 — Proposed Execution DAG & Critical Path

- **Full machine-readable JSON DAG**: attached as `b2-p1-proposed-execution-dag.json` (validated acyclic, 33 nodes, 72 typed edges: `hard` / `conditional` / `informational`, zero intra-wave file overlap).
- **Canary Redesign**: Eliminates Round 1's 51-minute global `SP-01` serial Canary barrier. Infrastructure validation (`B2-W0-TOOLCHAIN`, `B2-W0-GM-POC`, `B2-W0-FAULT-POC`) and artifact qualification (`B2-W3-QPKG-QUAL`) are decoupled from `SP-01`. Once Owner freezes `poc.7`/`poc.8`, **all 13 Wave 4 tasks (`SP-01..SP-12` + `C3-ROUTERS`) release simultaneously** into native concurrency queues.
- **Primary Critical Path (`CP-1`)**: `Owner P1 Approval → B2-W0-ERRATA → B2-W1-TAX-ID-LEGACY → B2-W2-CANDIDATE-INTEGRATE → B2-W3-QPKG-QUAL (+ Owner Freeze) → B2-W4-SP07-BASE (GATE_PASS) → B2-W5-SP07-INCR → B2-W6-OD08-BRIEF (+ Owner ICR-OD-08) → B2-W7-FINAL-ACCEPT`.
- **Secondary Critical Path (`CP-2`)**: `... → B2-W3-QPKG-QUAL → B2-W4-C3-ROUTERS → B2-W5-OD10-BRIEF (+ Owner ICR-OD-10) → B2-W6-SP09-FINAL → B2-W7-FINAL-ACCEPT`.
- **Anti-Deadlock Guarantee**: `B2-W7-CONSOLIDATE` triggers on terminal evidence (PASS or FAIL) so Wave 4 failures never deadlock closeout as `THEB-24` did in Round 1, while `B2-W7-FINAL-ACCEPT` strictly enforces all-`GATE_ACCEPTANCE = PASS`.

- Machine-readable JSON DAG: [`04-proposed-execution-dag.json`](04-proposed-execution-dag.json) (`33` work packages across `W0-W7`, `72` typed edges, validated acyclic, zero intra-wave file overlap).

```mermaid
flowchart TD
    OWN["Owner P1 Approval + BLK-01/02/06 Rulings"] --> ERR["W0: B2-W0-ERRATA"]
    OWN --> TC["W0: B2-W0-TOOLCHAIN"]
    OWN --> PB["W0: B2-W0-PERF-BASE"]
    OWN --> GM["W0: B2-W0-GM-POC"]
    OWN --> FI["W0: B2-W0-FAULT-POC"]

    ERR --> W1A["W1: B2-W1-CONFIG-DIAG-SEC"]
    ERR --> W1B["W1: B2-W1-TAX-ID-LEGACY"]
    ERR --> W1C["W1: B2-W1-ATTACH-CONTAIN"]
    ERR --> W1D["W1: B2-W1-SURFACES-FEEDS-INDEX"]
    ERR --> W1E["W1: B2-W1-PAGEFIND"]

    W1A --> W2["W2: B2-W2-CANDIDATE-INTEGRATE"]
    W1B --> W2
    W1C --> W2
    W1D --> W2
    W1E --> W2

    W2 --> W3["W3: B2-W3-QPKG-QUAL + Owner Freeze"]
    TC --> W3

    W3 --> W4G["W4: Parallel Full Gates SP-01..06, 08, 09-BASE, 10, 11, 12"]
    W3 --> SP07B["W4: B2-W4-SP07-BASE"]
    W3 --> C3R["W4: B2-W4-C3-ROUTERS (ICR-OD-10 B)"]
    ERR --> C3R
    TC --> W4G
    TC --> SP07B
    TC --> C3R

    SP07B -- "hard: GATE_PASS (E060)" --> SP07I["W5: B2-W5-SP07-INCR"]
    C3R --> OD10B["W5: B2-W5-OD10-BRIEF"]
    PB --> PERFP["W5: B2-W5-PERF-PROPOSAL"]
    W4G --> PERFP
    C3R --> PERFP

    SP07I --> OD08B["W6: B2-W6-OD08-BRIEF"]
    OD10B --> SP09F["W6: B2-W6-SP09-FINAL"]
    PERFP -. "conditional: budget freeze" .-> SP11B["W6: B2-W6-SP11-BUDGET-GATE"]

    W4G --> CONS["W7: B2-W7-CONSOLIDATE (Any Terminal Evidence)"]
    SP07B --> CONS
    C3R --> CONS
    SP07I -. "conditional" .-> CONS
    SP09F -. "conditional" .-> CONS
    SP11B -. "conditional" .-> CONS

    CONS --> FIN["W7: B2-W7-FINAL-ACCEPT (All GATE_PASS + 25/25 ODs)"]
    OD08B --> FIN
    SP09F --> FIN
    SP11B --> FIN
```
