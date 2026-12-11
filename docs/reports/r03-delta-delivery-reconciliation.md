# WP-R03 Delta — delivery reconciliation & contract deltas

> **PROPOSAL / GATE-R03 evidence** on `audit-and-analysis`. Product `dev` @ `c8b3c13495d969da621df49d4135c0ec080cb7b3`.

## Execution identity

| Field | Value |
| --- | --- |
| Orca session | `orca_session_id:569ce1e3-68bd-40ec-a3bd-20ca72868f16` |
| Harness | `cursor` |
| Model | `composer-2.5` (observed; not provider-attested) |
| Repository | `Skyline-Gazer/Suntory` id `1476432871` (`gh api repos/Skyline-Gazer/Suntory --jq .id`) |

## Product refs (live)

| Ref | SHA | Command |
| --- | --- | --- |
| `dev` | `c8b3c13495d969da621df49d4135c0ec080cb7b3` | `git ls-remote origin refs/heads/dev` |
| dev tree | `7d226053cf518270ccd88b937584f142dbe6d09b` | `git rev-parse c8b3c134^{tree}` |
| `main` | `9df2a1a2ebe895c277ea267434476acff7758fd6` | `git ls-remote origin refs/heads/main` |
| main→dev ancestry | YES; ahead 86 / behind 0 | `git merge-base --is-ancestor main dev`; `git rev-list --count main..dev` |

## 13-WP status reconciliation

**Common Wave 1A QA anchor (WP-01/02/04/05/07/08/09):** frozen L5 package Independent QA criteria — `75e2350a:docs/specs/2026-12-06-l5-implementation-readiness/03-first-stage-coding-packages.md` § each WP; merge receipt = GitHub PR merge commit on `dev`; Stage-1 integration record — Issue #15 comment `7514999735`.

| WP | PR | Merge SHA | Ancestor of dev? | QA / receipt anchor | Owner acceptance | Residual product contract | Effective authority |
| --- | ---: | --- | --- | --- | --- | --- | --- |
| L5-WP-01 | #100 | `edd5bc9450c1d1b0e11c83b245653d544eff32cd` | YES | `75e2350a:…/03-first-stage-coding-packages.md#L5-WP-01`; PR #100 merge | `#15` `7507202524` (Wave 1A); `#15` `7514999735` | SEC-R11 folds → residual hardening in register | Merged + Stage-1 closeout |
| L5-WP-02 | #99 | `336dbe1a0c0f144196e6d2154b938433866f23c2` | YES | `75e2350a:…#L5-WP-02`; PR #99 merge | `#15` `7514999735` | PlantUML default-OFF delivered | Merged |
| L5-WP-03 | #98 | `a17ef58c972e53b9cedcddcc2b7571f000f5d613` | YES | `75e2350a:…#L5-WP-03`; PR #98 merge | `#15` `7514999735` | **`siteConfig.ts` out of WP-03 scope** — demo identity residual (B1) | Merged |
| L5-WP-04 | #101 | `3703835200d38fa0a8effd24f86adeb4069f716f` | YES | `75e2350a:…#L5-WP-04`; PR #101 merge | `#15` `7514999735` | BASE_URL / robots delivered | Merged |
| L5-WP-05 | #104 | `3fdbd34550ce35e64e556d80853fe2bd0a6d9113` | YES | `75e2350a:…#L5-WP-05`; PR #104 merge | `#6` `7484921967`; `#15` `7514999735` | Asset provenance landed; Issue #6 distribution gate open | Merged impl |
| L5-WP-06 | #102 | `47f6d13d09d8b72e9189b10c986b1c47195fbcd0` | YES | `75e2350a:…#L5-WP-06`; `94cd3b0ce:…/wp-06/qa-receipt.json`; PR #102 | `#15` `7514999735` | Harness + assertion gaps (`G09:D*` infra) | Merged harness |
| L5-WP-07 | #108 | `176e57366326a350e092e8383aaf2ada5463c278` | YES | `75e2350a:…#L5-WP-07`; PR #108 | `#15` `7514999735` | Gallery removal delivered | Merged |
| L5-WP-08 | #109 | `641ad5148bc3d989135639007a0c3daf783537e2` | YES | `75e2350a:…#L5-WP-08`; PR #109 | `#15` `7514999735` | Trim delivered | Merged |
| L5-WP-09 | #110 | `8ca5e4d44c5737230a3d221532dd9b18b76cb9b7` | YES | `75e2350a:…#L5-WP-09`; PR #110 | `#15` `7514999735` | Decorative removal delivered | Merged |
| L5-WP-10 | #111 | `a0babe4ad812cf56bb3e6237aa152c8657ec91c1` | YES | `75e2350a:…#L5-WP-10`; `94cd3b0ce:…/wp-10/qa-receipt.json`; PR #111 | `#15` `7514999735` | F-34 removed; `PublicationSurfaces.spec.ts` (B3) | Merged |
| L5-WP-11A | #112 | `c005c5bd5e574bf84d28cebd297f06da072f0a55` | YES | `PROVISIONAL_L5_GATE:75e2350a:…#L5-WP-11A`; PR #112 merge CI | `#15` `7514999735` | Feed identity; formal gate doc still PROVISIONAL in spec | Stage-2 + merged |
| L5-WP-11B | #113 | `e0e7868ee4dde2021a8fdd8922b96e06302ea591` | YES | `PROVISIONAL_L5_GATE:75e2350a:…#L5-WP-11B`; PR #113 | `#15` `7514999735` | Residual a11y/animation (B2, B5) | Merged |
| L5-WP-11C | #117 | `c8b3c13495d969da621df49d4135c0ec080cb7b3` | YES (dev HEAD) | `PROVISIONAL_L5_GATE:75e2350a:…#L5-WP-11C`; `c8b3c134:docs/performance-baseline.md` | `#15` `7528838225` | Registered perf debt (B4) | Merged + accepted |

**Per-row ancestry command:** `git merge-base --is-ancestor <merge_sha> c8b3c134` (all exit 0). **PR state:** `gh pr view <n> -R Skyline-Gazer/Suntory --json state,mergeCommit`.

## Scope B — contract deltas

### B1 Demo identity

| Item | Detail |
| --- | --- |
| Finding | `G08:func:0003` / demo Firefly strings in `src/config/siteConfig.ts` on `dev`. |
| Corrected artifact | `docs/plans/r03-roadmap-adjustment-proposal.md` — **not** Stage-2 admission blocker; WP-03 frozen scope excluded `siteConfig.ts`. |
| Evidence | `git show c8b3c134:src/config/siteConfig.ts`; WP-03 PR #98 merge scope in `03-first-stage-coding-packages.md`. |

### B2 Accessibility

| Item | Detail |
| --- | --- |
| Finding | `G08:a11y:003`, `G08:a11y:006` marked `ADMISSION_BLOCKER` in prior register. |
| Corrected artifact | Register rows → `QUALITY_GATE_GAP` + `disposition_note`; `src/components/features/Accessibility.spec.ts` present on `dev`; `tests/site/Accessibility.spec.ts` absent (expected). |
| Evidence | `git show c8b3c134:src/components/features/Accessibility.spec.ts`; `git cat-file -e c8b3c134:tests/site/Accessibility.spec.ts` → missing; Stage-2 closeout `#15` `7514999735`. |

### B3 Encryption test replacement

| Item | Detail |
| --- | --- |
| Finding | WP-10 required `EncryptedSurfaces.spec.ts` → `PublicationSurfaces.spec.ts`. |
| Corrected artifact | `R03G-WP06-DELETED` rows `VERIFIED_DEV`; F-34 removal via PR #111. |
| Evidence | `git show c8b3c134:src/components/features/PublicationSurfaces.spec.ts`; tree has no `EncryptedSurfaces` (`git ls-tree -r c8b3c134 \| rg EncryptedSurfaces` → empty). |

### B4 Performance and determinism

| Item | Detail |
| --- | --- |
| Finding | WP-11C Performance_Budget=B ceilings vs registered debt (critical CSS, post HTML median/max, scale-300 proxy, determinism, clock leak). |
| Corrected artifact | Narrative in `docs/plans/r03-roadmap-adjustment-proposal.md`; cite `git show c8b3c134:docs/performance-baseline.md` + `scripts/perf-budget-gate.mjs`. |
| Evidence | PR #117 merged; CI telemetry ≠ silent PASS on full scale-300 wall clock without external fixture. |

### B5 Animation and navigation continuity

| Item | Detail |
| --- | --- |
| Finding | `G09:D2:0003` (mobile exit animation), `G09:D4:0003` (hash anchor position). |
| Corrected artifact | Register retains fold to L5-WP-06 harness + documents WP-11B product ownership for `@view-transition` (PR #113). |
| Evidence | Register rows `G09:D2:0003`, `G09:D4:0003`; Swup absent on `dev` tree. |

## Scope C — register integrity (Delta)

| ID | Finding | Corrected artifact | Command / receipt |
| --- | --- | --- | --- |
| C1 | 217 non-`NOT_VERIFIED` rows are **not** full dev re-validation | Unchanged counts; clarified in `r03-findings-disposition-register.md` | `python3 -c "Counter group_validity"` on JSONL |
| C2 | Bucket↔group documented as 1:1 | Fixed to **N:1** (48 buckets → 25 groups) | `r03-findings-disposition-register.md` |
| C3 | 626 fold rows; 14 had `gate_ref=REA-G*` | Added `acceptance_gate_ref` on all 626; `gate_ref` kept as audit gate | `docs/reports/r03-delta-apply-mapping.py` → `r03-register-mapping-verify.json` |
| C4 | QA readiness self-SHA | `r03-qa-readiness.md` uses external receipt binding for delta tip | This file + `suntory-continuity/receipts/` |

### Corrected disposition counts (`group_validity`)

| Value | Count |
| --- | ---: |
| NOT_VERIFIED | 2965 |
| ACCEPTED_LIMITATION | 190 |
| INVALID | 11 |
| VERIFIED_RECEIPT | 8 |
| VERIFIED_DEV | 5 |
| VERIFIED_PRESENT | 3 |

`ADMISSION_BLOCKER` disposition_class count: **0** (was 2).

## Residual contracts (owner + closure)

| Item | Owner | Closure |
| --- | --- | --- |
| Issue #5 package/starter | Product Owner | Published `suntory-theme` boundaries + starter per SPEC-L5; gate TBD |
| Issue #24 consumer A–J | Product Owner | After #5; packed-consumer acceptance |
| Demo siteConfig branding | Owner / Firefly-Docs | Explicit amendment or docs track; not WP-03 rework |
| WP-11C perf debt | WP-11C / stabilization | Scale-300 measurement or registered exception with Owner sign-off |
| Governance PRs #116/#121/#124 | Owner | Merge when authorized; not product WP |

## PR #116 / #121 / #124 (merge suggestion only)

| PR | Role | Suggestion |
| --- | --- | --- |
| #116 | CBE 1:1 binding rules | Merge after Owner approval; no conflict with L5 delivery state |
| #121 | Central audit archive | Owner-retained; do not merge in this Delta |
| #124 | Workspace binding (R01) | Deferred per Owner 2026-12-11; RECOVERY_READY separate from this WP |

**CI:** `gh pr checks <n> -R Skyline-Gazer/Suntory` (not re-run in this Delta).