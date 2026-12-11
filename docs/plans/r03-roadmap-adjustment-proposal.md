# WP-R03 Roadmap adjustment **PROPOSAL** (Delta 2026-12-11)

> **PROPOSAL ONLY** — Owner deferred approving the prior Roadmap proposal (Owner decision 2026-12-11). This revision reconciles to live GitHub delivery and effective Owner authority; it does not merge governance PRs or change approved SPEC commitments.

## Authoritative delivery state (verified live)

- Product `dev` @ `c8b3c13495d969da621df49d4135c0ec080cb7b3` (tree `7d226053cf518270ccd88b937584f142dbe6d09b`); `main` is ancestor (`git merge-base --is-ancestor main dev`; ahead 86 / behind 0).
- **Stage-1 closeout** and **Stage-2 admission** completed **2026-12-08** (Issue #15 comment `7514999735`).
- **Stage-2 execution unlocked** (Issue #1 comment `7516093113`).
- **All 13 L5 coding WPs merged** — see [`docs/reports/r03-delta-delivery-reconciliation.md`](../reports/r03-delta-delivery-reconciliation.md).

## Adjusted work order (post-L5 integration)

1. **REA register hygiene (non-code, in flight)** — GATE-R03 Delta on `audit-and-analysis`; no second REA campaign.
2. **Residual product contracts** — registered performance debt (WP-11C telemetry ≠ original budget PASS), packaging/starter (Issue #5), Firefly-Docs independent merge track, Issue #24 consumer acceptance A–J after #5.
3. **Governance PRs** — #116 / #121 / #124 remain unmerged; merge recommendations stay outside product WP execution.

## Fold map (remediation groups → existing WP)

| Register group | Absorbed by | Notes |
| --- | --- | --- |
| R03G-WP08-FUNC-DEMO | **Owner/product decision** (not Stage-2 blocker) | WP-03 excluded `siteConfig.ts`; demo strings remain on `dev` |
| R03G-WP08-A11Y-GAP | L5-WP-11B residual | `src/components/features/Accessibility.spec.ts` on `dev`; axe gaps not admission blockers post 2026-12-08 |
| R03G-WP08-PERF | L5-WP-11C registered debt | Swup retired (#113); budgets tracked via `perf-budget-gate` + `docs/performance-baseline.md` |
| R03G-WP06-ASSERT-GAP | L5-WP-06 harness + Stage-2 specs | Assertion gaps ≠ re-implementation of merged WPs |
| R03G-WP05-COMMIT/PATH | **None** — `HISTORICAL_LIMITATION` / `NON_WP_EDIT` | |
| R03G-WP03-* | L5-WP-11A/B + accepted errata | |

## New work packages

**Count: 0** new numbered L5 WPs for merged trim/security/router work. **Next proposed executable WP:** Issue #5 packaging/starter (`docs/plans/r03-next-wp-cbe-proposal.md`).

## Residual product contracts (not Stage-2 admission blockers)

- Demo `siteConfig` Firefly branding — track under Firefly-Docs / packaging policy; **not** a Stage-2 re-admission gate (Owner Delta 2026-12-11).
- REA `G08:a11y:003` / `G08:a11y:006` — residual quality gaps on merged WP-11B tree; close via targeted a11y replay or registered debt, not WP re-dispatch.
- Performance Budget B ceilings — CI telemetry + registered exceptions per WP-11C; green CI ≠ silent PASS on post HTML median/max without scale-300 measurement.
- Animation/nav continuity (`G09:D2:0003`, `G09:D4:0003`) — WP-06 owns harness gaps; WP-11B owns `@view-transition` product behavior; Swup removal does not auto-close verification.

## Baseline consistency

- Indexed `dev` @ `c8b3c134` matches contractor tree `7d226053cf518270ccd88b937584f142dbe6d09b`.
- Manifest overlay updates stale `NOT_STARTED` / `IN_PROGRESS` L5 rows → `INTEGRATED_ON_DEV` with frozen `refs.*` preserved (`docs/_meta/l5-delivery-reconciliation-2026-12-11.json`).