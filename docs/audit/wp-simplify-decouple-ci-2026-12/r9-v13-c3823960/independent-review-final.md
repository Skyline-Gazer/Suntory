# Candidate-bound independent QA — Suntory #154

**Document ID:** `suntory.s154.independent-qa.c3823960.final`  
**Reviewer:** Kierkegaard  
**Model routing:** `cursor/composer-2.5` (mandatory; per `role-routing.json`)  
**Session ID:** `01a28861-75c1-7990-b0bf-7373bea51f02`  
**Provider label in evidence:** `magpie`  
**Role:** Independent QA only — no implementation, no `GATE-SIMPLIFY-DECOUPLE-CI` verdict, no file edits.

---

## 1. Candidate identity

| Field | Value |
|--------|--------|
| Commit | `c3823960f381f29bdc0872d8e7395d9d0e66e93a` |
| Tree | `07bfa020e585cd38e7d05002a8e9f17fe4a4e084` |
| Parent | `ed25a772ad103a0a26cbc3b964306b3af0a224a2` |
| Product delta vs `57579463` | `docs/README.md`, `docs/contract-activation-r9-v1.3-2026-12-18.md` only |
| Branch / PR | `ci/s154-delivery` / #175 (unmerged) |
| Activation record | SHA-256 `260c329d96e9fc0fce96d071ec8c64e3d2be922a3c8425b3c03f9d4aaa90c75d` |
| R9 v1.3 (approved) | `9dec5309660603800c0b36033c7ddff04e93cc4f05e548ddd78718a5ac03cde9` |
| R9 v1.2 (preserved) | `232bba2168bf7efc4ed0bd26964cc773b83385e1c0d8804f9acc888b4c28995a` |

**Evidence package:** `/tmp/s154-audit-g23/docs/audit/wp-simplify-decouple-ci-2026-12/r9-v13-c3823960/`  
**Prior package (negative controls, peer follow-up, performance fixtures, NC GC receipts):** `delivery-57579463/`

---

## 2. Executive disposition

| Question | Independent QA answer |
|----------|------------------------|
| **Candidate-bound mechanical / hosted evidence (Layer B)** | **`PASS`** — run `50264692131` success at `c3823960`, merge tree `07bfa020`, counts verified in archived logs and `p15-proof.json`. |
| **R9 Outcome 1 under activated v1.3** | **`PASS`** — qualification delegation + Build `needs.qualification` on qualifying scope; `27/27` + `9/9`; R9-02/R9-03 consumer paths green in `qualification.log`. |
| **Task 5.2 close (OpenSpec / WP)** | **`HOLD`** — mandatory **P-07 `OPEN_LIMITATION`** under DEP-COMPAT Rev 3 §9 (no waiver route); **`GATE-SIMPLIFY-DECOUPLE-CI` not issued**; Layer C / cutover not in scope. |
| **Independent QA final for #154 closeout** | **`HOLD_PENDING_OWNER_P07_AND_GATE`** — mechanical acceptance is largely satisfied; **contract-complete PASS** requires **Owner policy on P-07** and **Euclid Gate**. |

This is **not** a Gate verdict and **not** authorization to merge, cutover, relax 60s/180s targets, release, deploy, or unlock Stage-2.

---

## 3. Hosted qualification — run `50264692131`

| Item | Recorded / verified |
|------|---------------------|
| Conclusion | `success` (`run-final.json`) |
| `head_sha` | `c3823960f381f29bdc0872d8e7395d9d0e66e93a` |
| PR test merge | `f8e6e74ad73357c1a70f34e73ba0ab97ee3be1a6` |
| Parents | `b6eec48002f4f186b0afa840c81d1a737a90c020`, `c3823960…` |
| Checked-out tree | `07bfa020e585cd38e7d05002a8e9f17fe4a4e084` (matches `p15-proof.json`) |
| Jobs | scope 9s · audit 8s · qualification **1523s** · check 38s · build **277s** · quality_release skipped |
| Sibling runs | `50264692122` (Code quality) success · `50264692211` success per `required-runs/` |

**Qualification log (`logs/qualification.log`):**

- I4C/I4D: **22** tests, **fail 0**
- base-path / llms: **16** tests, **fail 0**
- package-boundary: **27** pass, **fail 0**
- content-publication: **9** pass, **fail 0**
- R9-02 npm/pnpm clean consumer builds: **✔**
- R9-03 npm/pnpm upgrade/rollback: **✔**

**Build log (`logs/build.log`):**

- P-15: **24** tests, **fail 0**; proof `EXECUTED` at `c3823960` / `07bfa020` (`p15-proof.json`)
- Product behavior suites: **66** pass
- Content identity / private rejection: **17** pass
- Playwright: **71 passed** (1.8m)
- Root R8 script suite: **7** pass (tail of build log)
- No mandatory skip pattern observed on P-15 preflight (`EXECUTION_REQUIRED` / qualifying scope)

**Not credited:** `57579463` / run `50248032352` for Layer B (activation record Layer A; independent QA concurs).

---

## 4. P-15 / strict consumers (candidate-bound only)

From `p15-proof.json` — **do not** treat as cross-run equivalent to `57579463` graphs:

| Manager | Version | Nodes | Graph SHA-256 |
|---------|---------|------:|---------------|
| npm | 11.21.3 | 1643 | `310dc7ad3be330d587f8f20f68729bafad395913a88bc98f5bcd1330c900dbd3` |
| pnpm | 12.23.0 | 1550 | `8df761d6981b2ad3b4f290711632e11fcdb3920456734a6ac708cdb8a9361615` |
| Tarball | — | — | `c5f5402e8d8173e8a6e604083a717a8fbd3efb58763c85e4afa2db08939736b7` |

Tarball identity matches prior delivery candidate (docs-only tree delta does not change pack bytes). **Graph digests are fresh for `c3823960` only.**

`external_evidence.packed_matrix`: `SEPARATE_REVIEW_REQUIRED` — independent QA does not substitute external matrix linkage for in-run proof.

**P-15 negative controls (PRs #184–#187, runs `502546*`):** Still valid for **wiring** on evidence branches; unchanged `scripts/` vs `57579463`. **Not** re-run.

---

## 5. R9 — activated v1.3 + preserved v1.2

| Layer | Disposition |
|-------|-------------|
| **A** (adjudication rule) | **In force** on lineage; activation record **PASS** (`c3823960`). |
| **B** (this candidate) | **`PASS`** — hosted qual proves v1.3 invocation shape; Build blocked on qualification success when qualifying; tests + consumer E2E executed at **`c3823960`** identity. |
| **C** (cutover / delete legacy `run_package_tests` R9 in `build.yml`) | **Not satisfied** (expected) — no Owner integration tuple, parity rehearsal, or cutover in this candidate. |

**v1.2 obligations retained:** artifact distinctness / consumer outcomes evidenced in qual (R9-02/03); no waiver of historical `GATE-L5-R9` receipts.

---

## 6. Peer semantics / P-06 / P-08 / P-07

**Source:** `p07-peer-assessment.md`, `delivery-57579463/peer/followup.md` (product-identical pack), qual run above for Layer B host receipt.

| Predicate | Disposition |
|-----------|-------------|
| **P-06** | **`PASS`** — no theme-attributable peer diagnostic (follow-up; tarball unchanged). |
| **P-08** | **`PASS`** — six npm residues = one unique non-theme optional bundled hoisting set. |
| **P-17** | **`PASS`** — see §7. |
| **P-07** | **`OPEN_LIMITATION`** — see §8. |

---

## 7. P-17

Workflows, locks, manifests unchanged vs `57579463`; enumeration must include new activation docs only.

- Pre-existing `katex ^0.19.1` override: unchanged, non-participating in astro/MDX/satteri peer resolution (prior enumeration + peer follow-up).
- No new override/resolution/suppression in candidate diff.

**Independent QA:** **`PASS`** at tree `07bfa020` (docs-only activation; no new §6.1 path).

---

## 8. P-07 (mandatory — blocks contract-complete closeout)

**Classification:** **`OPEN_LIMITATION`** (unchanged from prior independent assessment).

- Raw `@tailwindcss/typography@0.5.20` range: `>=3.0.0 || >=4.0.0 || insiders` — **full range not Node-semver-parseable** (`insiders`).
- Stable arms satisfied by resolved **`tailwindcss@4.3.5`**; strict installs and hosted consumers **succeed** on `c3823960`.
- DEP-COMPAT Rev 3 §9: **P-07 mandatory**; **no** `PASS_WITH_LIMITATIONS` for P-07; Gate **may not waive**.
- Sanitized `peer-install-environment.json` (prior package) mitigates partial env evidence only.

**Neither independent QA nor Gate may:** delete/suppress token, edit upstream metadata, or claim raw-range **PASS**.

---

## 9. P-13 / P-14 / NC-1..NC-3

`scripts/check-dep-peer-compat.mjs` SHA-256 on candidate (`p15-proof.json` artifacts): `7bbc3c952f128038728aac6f20afe98aa4e4e80c92b001f832e8bebca95a4def` — **matches** `57579463` GC receipt basis.

| Control | Disposition |
|---------|-------------|
| P-13 / P-14 | **`PASS`** (inherit GC receipts from `delivery-57579463/controls-gc/` with **module/tree rebind** to `c3823960`; independent read of receipt semantics; not Gate). |
| NC-1..NC-3 + restoration | **`PASS`** (same; evidence-only NC PRs unchanged). |

No full-matrix rerun performed (authorized).

---

## 10. Performance

| Class | Run | Result | Target | Disposition |
|-------|-----|--------|--------|-------------|
| Documentation | `50253468098` | **87 s** | ≤ 60 s | **`PERFORMANCE_MISS`** (`performance-deviation-docs.md`) |
| Routine | `50253426841` | **189 s** | ≤ 180 s | **`PERFORMANCE_MISS`** (`performance-deviation-routine.md`) |

OpenSpec: objectives only — **no** automatic correctness failure. **No** rerun required for `c3823960` (workflow byte-identical to fixture era). Targets **unchanged**.

---

## 11. Task 5.2 — can it close?

Under **active contracts** (DEP-COMPAT §9, #154 design §9, activated R9 v1.3 Layer B):

| Criterion | Status |
|-----------|--------|
| Candidate-bound hosted qualifying + Build | **Satisfied** (`50264692131`) |
| R9 v1.3 Outcome 1 | **Satisfied** (independent QA) |
| P-04–P-06, P-08–P-16 (except P-07), P-17, NC, P-15 CI | **Satisfied or inherited with rebind** |
| **P-07 full §9 inventory** | **`OPEN_LIMITATION`** — **blocks** contract-complete PASS |
| Performance 60s/180s | **`PERFORMANCE_MISS`** — documented; not correctness FAIL |
| Layer C / cutover | **Open** (out of scope for this QA) |
| **`GATE-SIMPLIFY-DECOUPLE-CI`** | **Missing** (Euclid only) |

**Task 5.2 independent close:** **`NO` / `HOLD`.**

**Consolidated Owner decision required:** How to adjudicate **P-07** for mandatory DEP-COMPAT inventory (prospective exact-byte clarification/amendment vs. withhold closeout). Independent QA **cannot** resolve that without Owner policy; Gate **cannot** waive P-07.

---

## 12. Evidence that had to refresh (candidate change) — status

| Required refresh | Status |
|------------------|--------|
| Full qualifying hosted run at `c3823960` | **Done** — `50264692131` |
| P-15 proof + consumer graphs at `c3823960` | **Done** — `p15-proof.json` |
| R9 Layer B adjudication | **Done** (this review) |
| P-17 re-scan | **Done** (docs-only delta) |
| NC/P-13/P-14 | **Rebound** to unchanged `scripts/` |
| Peer follow-up | **Inherited** (same tarball); P-07 gap unchanged |
| Performance fixtures | **Inherited** (workflow unchanged) |

**Nothing further mandatory for independent QA** absent failed re-read of logs or new candidate SHA.

---

## 13. Limitations and preserved records

- All historical **FAIL / MISS / UNVERIFIED** on **`57579463`** under pre-activation v1.2 wiring conflict: **preserved**; not retrospectively cured.
- **`GATE-L5-R9`** historical authority and receipts: **preserved**, not rewritten.
- **Layer C:** merge/cutover/deletion of legacy R9 invocation in `build.yml`: **not authorized**.
- **Gate verdict:** explicitly **withheld** — Euclid **`GATE-SIMPLIFY-DECOUPLE-CI`** must address P-07 and integrated WP predicates.

---

## 14. Owner-only decisions (minimal)

1. **P-07:** Accept **`OPEN_LIMITATION`** for #154/DEP-COMPAT closeout with stable-arm + hosted consumer evidence only **or** require prospective contract clarification before Gate PASS on full §9 inventory.  
2. **Performance:** Acknowledge **87 s / 189 s** misses; keep **60 s / 180 s** as optimization goals (no target relaxation).  
3. **Gate:** Authorize Euclid to issue **`GATE-SIMPLIFY-DECOUPLE-CI`** on `c3823960` with explicit P-07 handling (no informal waiver).

---

## 15. Exact independent QA verdict (this document)

```
INDEPENDENT_QA_VERDICT: HOLD_PENDING_OWNER_P07_AND_GATE
MECHANICAL_CANDIDATE_BOUND: PASS
R9_LAYER_B_c3823960: PASS
P-07: OPEN_LIMITATION
PERFORMANCE: PERFORMANCE_MISS (docs + routine)
TASK_5_2_CLOSE: NO
GATE_VERDICT: NOT_ISSUED (Euclid / GATE-SIMPLIFY-DECOUPLE-CI)
```

**Evidence paths cited:**  
`r9-v13-c3823960/{README.md,run-final.json,jobs-final.json,p15-proof.json,logs/*.log,p07-peer-assessment.md,performance-deviation-*.md,required-runs/*}` · `delivery-57579463/{peer/,controls-gc/,measurements/,negative-controls/}`
