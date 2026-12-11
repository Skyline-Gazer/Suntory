# WP-R03 findings disposition register (narrative)

> **PROPOSAL / GATE-R03 evidence** — does not alter approved SPEC, gates, or Roadmap commitments.

Frozen REA evidence: `94cd3b0ceb59607e4787eecb5d749e527c482999` (`docs/audit/retrospective-2026-12/`).
Product baseline for validity spot-checks: `dev` @ `c8b3c13495d969da621df49d4135c0ec080cb7b3` (tree `7d226053cf518270ccd88b937584f142dbe6d09b`).

## Grouping rule **G-R03-BUCKET-v1**

Each finding maps to exactly one **bucket_key** = `(audit_wp, verdict, inventory_kind)` where `inventory_kind` is:

- Mechanical OD-09 splits for FAIL/UNVERIFIED/NOT_COMPARABLE/PRESERVED/NOT_APPLICABLE per `report.md` §6;
- REA-WP-05 `FINDING` splits: `COMMIT` (`C-*`), `PATH` (`P-*`), `CUMULATIVE_EFFECT`, `R2_WP_IMPL`, `L5_WP_IMPL`, `OTHER`;
- REA-WP-06 `FINDING` splits on `severity` column (`ASSERTION_GAP`, `WEAKENED`, `DELETED`, `ACTIVE`, …);
- REA-WP-03 `UNVERIFIED` splits on finding_key prefix (`BLK`, `ICR`, `RH`, `SEC`, `P2`, …).

Multiple **bucket_key** values may map to the same **group_id** (N:1). Each bucket belongs to exactly one group; **48** buckets → **25** groups. Register row count still equals **3182** finding IDs.

### Semantics (C1)

- **2965** rows `group_validity=NOT_VERIFIED` — not re-validated on current `dev` in this register pass.
- **217** rows with other `group_validity` values are **historical receipt**, **spot dev-tree**, or **accepted limitation** — not a blanket current-tree re-audit.

### Acceptance mapping (C3)

For rows with `fold_target_wp` ∈ L5-WP-* (626 rows):

- `audit_gate` / `gate_ref` — original REA audit gate (planning register field; not a separate approved product gate doc).
- `acceptance_gate_ref` — **effective contract anchor**, not invented `GATE-L5-*` ids:
  - Wave 1A packages: frozen spec section `75e2350a:docs/specs/2026-12-06-l5-implementation-readiness/03-first-stage-coding-packages.md#L5-WP-0x`.
  - Stage-2 packages: `PROVISIONAL_L5_GATE:` prefix on the same spec path (matches explicit spec marker).
- `acceptance_gate_status` — `FROZEN_PACKAGE_CONTRACT` or `PROVISIONAL_L5_GATE`.
- `acceptance_owner_ref` / `acceptance_merge_ref` — Issue #15 Owner comments and merged PR SHAs on `dev`.

Verification: `docs/reports/r03-register-mapping-verify.json` (`invented_GATE-L5_refs_remaining` must be 0).

### Evidence ref anchoring (C4 / r2)

47 rows had bare paths; all pinned in remediation r2 (`docs/reports/r03-evidence-ref-anchoring.json`):

- `docs/_meta/manifest.json` → `34116baae345c03fba592c8f07a4c1c43eb64fcb:docs/_meta/manifest.json` (2 rows; R02 tip — path absent at `393c750da`).
- `03-first-stage-coding-packages.md` → `75e2350a23ff10fd765d4845882fe490d080a7d6:…` (45 rows).

**G-R03-NON-WP-EDIT (remediation r2):** `R03G-WP05-COMMIT` and `R03G-WP05-PATH` are commit/path delta bookkeeping, not fold targets.
Those rows use `disposition_class=HISTORICAL_LIMITATION`, `bookkeeping_class=NON_WP_EDIT`, `fold_target_wp=null`,
and `gate_ref=audit_gate` (`REA-G05`).

Machine-readable register: [`r03-findings-disposition-register.jsonl`](./r03-findings-disposition-register.jsonl).

## Coverage

- Register rows: **3182** (command: `wc -l docs/analysis/r03-findings-disposition-register.jsonl`).
- Distinct `bucket_key` values: **48**; distinct `group_id` values: **25** (`python3 -c "…"` on register JSONL).

### Disposition class totals

| Class | Count |
| --- | ---: |
| `HISTORICAL_LIMITATION` | 2478 |
| `QUALITY_GATE_GAP` | 533 |
| `FOLD_INTO_EXISTING_WP` | 61 |
| `ACCEPTED_LIMITATION` | 55 |
| `DESIGN_BEHAVIOR_DEVIATION` | 27 |
| `RESOLVED` | 12 |
| `INVALID` | 11 |
| `DEFERRED_NON_BLOCKING` | 3 |
| `ADMISSION_BLOCKER` | 0 |

### `gate_ref` distribution (post r2)

| gate_ref | Count |
| --- | ---: |
| `REA-G05` | 2039 |
| `GATE-L5-06` | 545 |
| `GATE-R03` | 519 |
| `GATE-L5-11B` | 35 |
| `GATE-L5-11A` | 28 |
| `REA-G03` | 12 |
| `GATE-L5-11C` | 3 |
| `GATE-L5-03` | 1 |

> **`gate_ref` planning labels:** the six `GATE-L5-*` values above are historical register folds only; **product acceptance** is `acceptance_gate_ref` on the frozen L5 spec + Owner merge receipts (r2).

### Group totals (top 20)

| group_id | Count | primary_class |
| --- | ---: | --- |
| `R03G-WP05-COMMIT` | 1767 | `HISTORICAL_LIMITATION` |
| `R03G-WP06-ASSERT-GAP` | 530 | `QUALITY_GATE_GAP` |
| `R03G-WP05-PATH` | 262 | `HISTORICAL_LIMITATION` |
| `R03G-WP05-CUMUL` | 261 | `HISTORICAL_LIMITATION` |
| `R03G-WP03-P2` | 113 | `HISTORICAL_LIMITATION` |
| `R03G-WP07-UNVERIFIED` | 54 | `HISTORICAL_LIMITATION` |
| `R03G-WP03-RH` | 33 | `FOLD_INTO_EXISTING_WP` |
| `R03G-WP01-UNVERIFIED-LINEAGE` | 29 | `ACCEPTED_LIMITATION` |
| `R03G-WP03-OTHER` | 24 | `ACCEPTED_LIMITATION` |
| `R03G-WP01-FAIL-CI-HIST` | 20 | `HISTORICAL_LIMITATION` |
| `R03G-WP03-BLK` | 15 | `DESIGN_BEHAVIOR_DEVIATION` |
| `R03G-WP03-ICR` | 13 | `FOLD_INTO_EXISTING_WP` |
| `R03G-WP06-WEAKENED` | 12 | `DESIGN_BEHAVIOR_DEVIATION` |
| `R03G-WP03-SEC` | 12 | `FOLD_INTO_EXISTING_WP` |
| `R03G-NOT-APPLICABLE` | 11 | `INVALID` |
| `R03G-WP05-R2` | 8 | `RESOLVED` |
| `R03G-WP06-DELETED` | 4 | `RESOLVED` |
| `R03G-WP08-PERF` | 3 | `DEFERRED_NON_BLOCKING` |
| `R03G-WP08-A11Y-GAP` | 2 | `ADMISSION_BLOCKER` |
| `R03G-OD09-NOT-COMP` | 2 | `ACCEPTED_LIMITATION` |