# WP-R03 current-validity analysis

> Per-group validity against `dev` @ `c8b3c13495d969da621df49d4135c0ec080cb7b3`.

## Sampling (remediation r2)

SR-COMMIT-50 / SR-PATH-30 / SR-WP06-WEAK were **not executed** in round 1. Per GATE-R03 remediation, all
**2,043** register rows that previously carried `group_validity=SAMPLED` are now `NOT_VERIFIED` (command:
`python3 docs/reports/r03-remediation-r2-apply.py` → `sampled_to_not_verified 2043`).

## Dev-tree spot checks (commands)

| Claim | Command | Result |
| --- | --- | --- |
| Swup absent on `dev` | `gh api repos/Skyline-Gazer/Suntory/git/trees/c8b3c134…?recursive=1 --jq '[.tree[].path\|select(test("swup";"i"))]\|length'` | `0` |
| Swup absent in dependencies | `gh api repos/Skyline-Gazer/Suntory/contents/package.json?ref=c8b3c1349 \| base64 -d \| grep -i swup` | no output |
| Demo `siteConfig` still present | `gh api …/siteConfig.ts?ref=c8b3c1349 \| base64 -d \| grep -E 'title\|subtitle\|site_url'` | `Firefly`, `Demo site`, `https://firefly.cuteleaf.cn` |
| Router/a11y landmark work landed | `gh pr view 113 -R Skyline-Gazer/Suntory --json state` | `MERGED` (retired Swup, RH-28 landmarks) |
| Feed identity WP-11A | `gh pr view 112 -R Skyline-Gazer/Suntory --json state` | `MERGED` |
| Component a11y spec on `dev` | `gh api …/src/components/features/Accessibility.spec.ts?ref=c8b3c1349 --jq .path` | file exists; `tests/site/Accessibility.spec.ts` **not** present (404) |
| DELETED EncryptedSurfaces anchor | `gh api …/git/trees/c8b3c134…?recursive=1 --jq 'map(select(test("EncryptedSurfaces")))'` | `[]` |

**No row marked `RESOLVED` without dev-tree or frozen receipt evidence.** `ART:0013`, `TC:0081`–`TC:0083`
cite `94cd3b0ce:…/wp-06/evidence.jsonl` plus absent `EncryptedSurfaces.spec.ts` on `dev@c8b3c134`. Eight
`R2-IMPL:B2-*` rows use `group_validity=VERIFIED_RECEIPT` (frozen `wp-05/qa-receipt-v2.json` verdict).
`MERGE:0050` artifacts verified on `dev@c8b3c134` (`gh api contents` for PR #102 touched paths); class
`QUALITY_GATE_GAP` (merge-push CI invocation), not an unverified must-fix defect.

## Group verdicts (summary)

| group_id | validity | notes |
| --- | --- | --- |
| `R03G-WP05-COMMIT` | `NOT_VERIFIED` | Commit-authority inventory (`NON_WP_EDIT`); not product defects — `HISTORICAL_LIMITATION`. |
| `R03G-WP05-PATH` | `NOT_VERIFIED` | Path-delta inventory (`NON_WP_EDIT`). |
| `R03G-WP05-L5` | `NOT_VERIFIED` | Two L5-IMPL bookkeeping rows; fold targets `L5-WP-01` / `L5-WP-11C`. |
| `R03G-WP06-WEAKENED` | `NOT_VERIFIED` | 12 weakened assertions; full replay not run. |
| `R03G-WP06-DELETED` | `VERIFIED_DEV` | Four DELETED rows; encrypted-surface spec absent on current `dev` (see table). |
| `R03G-WP08-FUNC-DEMO` | `VERIFIED_PRESENT` | Demo strings still in `siteConfig.ts` on `dev`. |
| `R03G-WP08-A11Y-GAP` | `VERIFIED_PRESENT` | Stage-2 admission closed 2026-12-08 (#15 `7514999735`); residual axe gaps are **product** QUALITY_GATE_GAP on merged WP-11B, not admission blockers. |
| `R03G-WP08-PERF` | `NOT_VERIFIED` | Swup-specific perf findings **superseded** on `dev` by PR #113; non-Swup perf debt remains deferrable (Issue #15 / L5-WP-11C). |
| (other groups) | unchanged | Prior `NOT_VERIFIED` / `ACCEPTED_LIMITATION` / `INVALID` classes retained — see register. |

## Owner class legend

Uses authorized set: `MUST_FIX_CURRENT_DEFECT`, `ADMISSION_BLOCKER`, `DESIGN_BEHAVIOR_DEVIATION`,
`QUALITY_GATE_GAP`, `FOLD_INTO_EXISTING_WP`, `RESOLVED`, `DUPLICATE`, `INVALID`,
`HISTORICAL_LIMITATION`, `ACCEPTED_LIMITATION`, `DEFERRED_NON_BLOCKING`, plus explicit `NOT_VERIFIED` sampling remainders
and `VERIFIED_RECEIPT` / `VERIFIED_DEV` / `VERIFIED_PRESENT` for evidenced current-validity judgments.

**Rule G-R03-NON-WP-EDIT:** `R03G-WP05-COMMIT` and `R03G-WP05-PATH` rows are audit bookkeeping (`bookkeeping_class=NON_WP_EDIT`);
`fold_target_wp` is null and `disposition_class=HISTORICAL_LIMITATION`.