# WP-R03 current-validity analysis

> Per-group validity against `dev` @ `c8b3c13495d969da621df49d4135c0ec080cb7b3`.

## Sampling rules

| Rule ID | Population | Sample | Method |
| --- | --- | --- | --- |
| SR-COMMIT-50 | R03G-WP05-COMMIT (1767 rows) | 50 keys | `hash(finding_id) mod 1767 < 50` — remainder `NOT_VERIFIED` |
| SR-PATH-30 | R03G-WP05-PATH (262 rows) | 30 keys | same deterministic hash |
| SR-WP06-WEAK | R03G-WP06-WEAKENED (12 rows) | 12 (full) | read `summary` disposition lines |

**No row marked `RESOLVED` without dev-tree or receipt evidence.**

## Group verdicts

| group_id | validity | notes |
| --- | --- | --- |
| `R03G-NOT-APPLICABLE` | `INVALID` | Index includes NOT_APPLICABLE rows for completeness; not open remediation. |
| `R03G-NOT-APPLICABLE` | `INVALID` | Index includes NOT_APPLICABLE rows for completeness; not open remediation. |
| `R03G-NOT-APPLICABLE` | `INVALID` | Index includes NOT_APPLICABLE rows for completeness; not open remediation. |
| `R03G-OD09-NOT-COMP` | `ACCEPTED_LIMITATION` | Mechanical OD-09 authorized_difference / not comparable populations. |
| `R03G-PRESERVED-UV` | `ACCEPTED_LIMITATION` | Inherited preservation row from upstream gate matrices. |
| `R03G-WP01-FAIL-CI-HIST` | `ACCEPTED_LIMITATION` | Report §6: 20 FAIL rows are historical CI inventory (classification runs), not live product defects. |
| `R03G-WP01-UNVERIFIED-LINEAGE` | `NOT_VERIFIED` | PR lineage UNVERIFIED rows; full replay against dev@ c8b3c134 disproportionate — gate receipt PASS_WITH_LIMITATIONS. |
| `R03G-WP03-BLK` | `NOT_VERIFIED` | WP-03 attempt-02 handoff BLK items accepted in matrices; Stage-2 identity/feed policy tracked under L5-WP-11A. |
| `R03G-WP03-ICR` | `NOT_VERIFIED` | ICR-OD decisions bind Stage-2 WPs 11A/11B/11C per SPEC-L5 §Wave 2. |
| `R03G-WP03-OTHER` | `NOT_VERIFIED` | Residual WP-03 UNVERIFIED handoff rows (210 total population). |
| `R03G-WP03-OTHER` | `NOT_VERIFIED` | Residual WP-03 UNVERIFIED handoff rows (210 total population). |
| `R03G-WP03-OTHER` | `NOT_VERIFIED` | Residual WP-03 UNVERIFIED handoff rows (210 total population). |
| `R03G-WP03-OTHER` | `NOT_VERIFIED` | Residual WP-03 UNVERIFIED handoff rows (210 total population). |
| `R03G-WP03-OTHER` | `NOT_VERIFIED` | Residual WP-03 UNVERIFIED handoff rows (210 total population). |
| `R03G-WP03-OTHER` | `NOT_VERIFIED` | Residual WP-03 UNVERIFIED handoff rows (210 total population). |
| `R03G-WP03-OTHER` | `NOT_VERIFIED` | Residual WP-03 UNVERIFIED handoff rows (210 total population). |
| `R03G-WP03-OTHER` | `NOT_VERIFIED` | Residual WP-03 UNVERIFIED handoff rows (210 total population). |
| `R03G-WP03-OTHER` | `NOT_VERIFIED` | Residual WP-03 UNVERIFIED handoff rows (210 total population). |
| `R03G-WP03-OTHER` | `NOT_VERIFIED` | Residual WP-03 UNVERIFIED handoff rows (210 total population). |
| `R03G-WP03-OTHER` | `NOT_VERIFIED` | Residual WP-03 UNVERIFIED handoff rows (210 total population). |
| `R03G-WP03-OTHER` | `NOT_VERIFIED` | Residual WP-03 UNVERIFIED handoff rows (210 total population). |
| `R03G-WP03-OTHER` | `NOT_VERIFIED` | Residual WP-03 UNVERIFIED handoff rows (210 total population). |
| `R03G-WP03-OTHER` | `NOT_VERIFIED` | Residual WP-03 UNVERIFIED handoff rows (210 total population). |
| `R03G-WP03-OTHER` | `NOT_VERIFIED` | Residual WP-03 UNVERIFIED handoff rows (210 total population). |
| `R03G-WP03-OTHER` | `NOT_VERIFIED` | Residual WP-03 UNVERIFIED handoff rows (210 total population). |
| `R03G-WP03-OTHER` | `NOT_VERIFIED` | Residual WP-03 UNVERIFIED handoff rows (210 total population). |
| `R03G-WP03-OTHER` | `NOT_VERIFIED` | Residual WP-03 UNVERIFIED handoff rows (210 total population). |
| `R03G-WP03-OTHER` | `NOT_VERIFIED` | Residual WP-03 UNVERIFIED handoff rows (210 total population). |
| `R03G-WP03-P2` | `ACCEPTED_LIMITATION` | Planning/candidate-surface deltas preserved UNVERIFIED at audit cutoff; not auto product defects. |
| `R03G-WP03-RH` | `NOT_VERIFIED` | RH-28 landmark/a11y/router items map to L5-WP-11B contract. |
| `R03G-WP03-SEC` | `NOT_VERIFIED` | SEC-R11 family already in L5-WP-01 scope. |
| `R03G-WP05-COMMIT` | `SAMPLED` | Commit authority gap inventory (NON_WP_EDIT); sample rule SR-COMMIT-50. |
| `R03G-WP05-CUMUL` | `NOT_VERIFIED` | Cumulative-effect inventory rows; audit bookkeeping not 1:1 product bugs. |
| `R03G-WP05-L5` | `SAMPLED` | L5-IMPL rows tie to manifest WP-L5 entries; sample 2/2 keys against dev open PRs #115 family. |
| `R03G-WP05-PATH` | `SAMPLED` | Path delta inventory; sample rule SR-PATH-30 (see validity doc). |
| `R03G-WP05-R2` | `NOT_VERIFIED` | R2 implementation rows reference accepted PoC merges; per-row merge replay not re-run. |
| `R03G-WP06-ACTIVE` | `NOT_VERIFIED` | Single ACTIVE artifact row — needs L5-WP-06 closure evidence. |
| `R03G-WP06-ASSERT-GAP` | `NOT_VERIFIED` | REA-WP-06 assertion gaps require test/CI evidence closure in L5-WP-06 and Stage-2 harness. |
| `R03G-WP06-DELETED` | `VERIFIED_DEV` | 4 DELETED dispositions: targets absent at audit judgment commit; dev@ c8b3c134 inherits deletion. |
| `R03G-WP06-WEAKENED` | `SAMPLED` | Weakened assertions; 12 rows — spot-check artifact still present at B. |
| `R03G-WP07-UNVERIFIED` | `ACCEPTED_LIMITATION` | CI run/job UNVERIFIED at audit time; REA-G07 PASS_WITH_LIMITATIONS. |
| `R03G-WP07-UNVERIFIED` | `ACCEPTED_LIMITATION` | CI run/job UNVERIFIED at audit time; REA-G07 PASS_WITH_LIMITATIONS. |
| `R03G-WP08-A11Y-GAP` | `VERIFIED_PRESENT` | skip-to-main / axe not executed in audit pass; Stage-2 blocked until L5-WP-11B Accessibility.spec.ts lands. |
| `R03G-WP08-FUNC-DEMO` | `VERIFIED_PRESENT` | Demo title/subtitle/site_url still in siteConfig.ts on dev@ c8b3c13495d969da621df49d4135c0ec080cb7b3: True. |
| `R03G-WP08-PERF` | `VERIFIED_PRESENT` | Perf FAIL rows; Swup chunks named in finding. Swup still in dev tree: True. Deferred per Issue #15 Pre-Alpha until L5-WP-11C. |
| `R03G-WP08-PERF` | `VERIFIED_PRESENT` | Perf FAIL rows; Swup chunks named in finding. Swup still in dev tree: True. Deferred per Issue #15 Pre-Alpha until L5-WP-11C. |
| `R03G-WP08-PERF` | `VERIFIED_PRESENT` | Perf FAIL rows; Swup chunks named in finding. Swup still in dev tree: True. Deferred per Issue #15 Pre-Alpha until L5-WP-11C. |
| `R03G-WP09` | `NOT_VERIFIED` | Runtime Playwright UNVERIFIED rows (2); fold into E2E harness WP. |

## Owner class legend

Uses authorized set: `MUST_FIX_CURRENT_DEFECT`, `ADMISSION_BLOCKER`, `DESIGN_BEHAVIOR_DEVIATION`,
`QUALITY_GATE_GAP`, `FOLD_INTO_EXISTING_WP`, `RESOLVED`, `DUPLICATE`, `INVALID`,
`HISTORICAL_LIMITATION`, `ACCEPTED_LIMITATION`, `DEFERRED_NON_BLOCKING`, plus explicit `NOT_VERIFIED` sampling remainders.
