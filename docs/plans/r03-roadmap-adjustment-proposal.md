# WP-R03 Roadmap adjustment **PROPOSAL**

> **PROPOSAL ONLY** — Owner approval required to change Roadmap commitments, SPEC, or Stage-2 admission.

## Adjusted work order (preferred path)

1. **Close L5 Wave 1A gaps on `dev`** — merged WPs 01–04, 06; hold WP-05 on Issue #6 gate.
2. **Wave 1B trim chain** — L5-WP-07 → 08 → 09 → 10 (no open product PR for WP-07…10 on `dev`; Issue #3).
3. **Stage-2 parallel** — L5-WP-11A (identity/feeds) || L5-WP-11B (router/a11y); then **L5-WP-11C** convergence.
4. **REA hygiene (non-code)** — close UNVERIFIED evidence gaps via gate receipts, not new product phases.

## Fold map (remediation groups → existing WP)

| Register group | Absorbed by |
| --- | --- |
| R03G-WP08-FUNC-DEMO | L5-WP-03 demo scrub |
| R03G-WP08-A11Y-GAP | L5-WP-11B |
| R03G-WP08-PERF | L5-WP-11C (deferrable per Issue #15; Swup retired on `dev` via PR #113) |
| R03G-WP06-ASSERT-GAP | L5-WP-06 + Stage-2 specs |
| R03G-WP05-COMMIT/PATH | **None** — `HISTORICAL_LIMITATION` / `NON_WP_EDIT` bookkeeping |
| R03G-WP03-* | L5-WP-11A/B + accepted errata |

## New work packages

**Count: 0** new product WPs. REA-to-Roadmap reconciliation does not add a Post-REA phase;
residual items fold into existing L5 WPs and REA gate hygiene.

## Stage-2 admission blockers (current `dev`)

- Demo `siteConfig` identity still present (`G08:func:0003` — `gh api …/siteConfig.ts?ref=c8b3c1349`).
- Residual WP-08 a11y **criterion** gaps until L5-WP-11B expands site E2E (`Accessibility.spec.ts` under `src/components/features/` exists; site harness path still absent).
- Provisional L5 gates on WP-11A/B/C require Owner promotion per SPEC-L5.

## Baseline consistency (D4)

- Indexed `dev` @ `c8b3c134` matches contractor tree `7d226053cf518270ccd88b937584f142dbe6d09b`.
- **PR #112 (WP-11A / feed identity) and PR #113 (WP-11B router + Swup retirement) are MERGED** on `dev` (`gh pr view 112/113 --json state`).
- Open product PRs: `#124, #123, #122, #121, #116, #88` (`gh pr list --state open`); none is WP-11A/B or Wave 1B WP-07…10 implementation.
- Asset provenance remediation (#6 / L5-WP-05) partially landed via PR #14 on `dev`; wallpaper/demo URLs remain tracked under L5-WP-03/05.