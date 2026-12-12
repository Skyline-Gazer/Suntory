# Suntory delivery roadmap (archive index)

> **Scope**: Planning and acceptance roadmap mirrored on `audit-and-analysis`. This file on `dev` is an index only; it does not import archive trees into product history.
> **Detail**: Each manifest row’s eight evidence fields live on the archive branch. Use the pinned archive URLs below — not relative paths — because [`docs/MASTER-INDEX.md`](https://github.com/Skyline-Gazer/Suntory/blob/bbbd0ecfd28e0b45e5cb5d74096bc6ce0a768cf7/docs/MASTER-INDEX.md) and [`docs/_meta/manifest.json`](https://github.com/Skyline-Gazer/Suntory/blob/bbbd0ecfd28e0b45e5cb5d74096bc6ce0a768cf7/docs/_meta/manifest.json) are **archive references**, not files on `dev`.

## Terminology (integration ≠ acceptance)

| Term | Meaning on product branches |
| --- | --- |
| Implementation completion | Code or docs landed in a branch or PR. |
| **Integration** | Merge commit on `dev` (`3f4dd47018bd36d5c76ef538493213addcc37ece` at reconciliation time). |
| Independent verification | QA / review receipts against frozen contracts (often on `audit-and-analysis`). |
| Contract acceptance | Owner-authorized acceptance recorded in Issue #15 / gate receipts — not implied by merge alone. |
| Stage admission / lifecycle / release | Separate Owner decisions; `main`, npm publication, and production deployment remain **unauthorized** unless explicitly recorded. |

## Phases

| Phase | Manifest prefix | Row count | Notes |
| --- | --- | ---: | --- |
| Firefly baseline | `FIREFLY-BASELINE` | 1 | Upstream alignment and baseline audit |
| Phase-1 closeout | `PHASE1-WP-01` … `04` | 4 | P1–P4 scope closeout (`ACCEPTED`) |
| Round-2 Shared PoC | `WP-R2-*` | 36 | PoC gates; see REA `wp-inventory.tsv` @ `1fd95159a` |
| L5 product stage | `WP-L5-*`, `SPEC-L5-2026-12-06` | 14 | SPEC frozen; 13 coding WPs **integrated** on `dev` (see below) |
| L5 packaging | `WP-L5-PKG` | 1 | Independent `GATE-L5-PKG` round 6 **PASS** at `6d307fa042d2698ec6de7f6473c08cc12aff9a37`. **Integrated** on `dev` at merge `3d915d8e4fe65afa9c8385c7d0608a2a83dc1c1d` ([PR #127](https://github.com/Skyline-Gazer/Suntory/pull/127)). |
| Gates | `GATE-R2-*`, `GATE-L5-*` | 12 | Authorization / external gates |
| REA retrospective | `REA-WP-01` … `10` | 10 | G01–G10 `ACCEPTED` (`PASS_WITH_LIMITATIONS` @ `94cd3b0ce`); campaign **CLOSED** |

## REA gates (archive manifest)

| WP | Gate | Status | Index id |
| --- | --- | --- | --- |
| REA-WP-01 | G01 | `ACCEPTED` | `REA-WP-01` |
| REA-WP-02 | G02 | `ACCEPTED` | `REA-WP-02` |
| REA-WP-03 | G03 | `ACCEPTED` | `REA-WP-03` (210 `UNVERIFIED` preserved in G03 matrices) |
| REA-WP-04 … 10 | G04–G10 | `ACCEPTED` | `REA-WP-04` … `REA-WP-10` (independent QA receipts on `94cd3b0ce`) |

## L5 coding packages (`L5-WP-01` … `10`, `11A`, `11B`, `11C`)

Wave topology (archive baseline): [`docs/specs/2026-12-06-l5-implementation-readiness/03-first-stage-coding-packages.md`](https://github.com/Skyline-Gazer/Suntory/blob/393c750da609847d5c7702b9426d40ce5e923615/docs/specs/2026-12-06-l5-implementation-readiness/03-first-stage-coding-packages.md). On **`dev`**, all **13** L5 coding work packages are **integrated** (merge commits on `dev`; PRs #98–#104, #108–#113, #117). That status is **integration**, not Stage-2 re-lock, independent re-verification of every REA finding on current `dev`, contract acceptance for residual debt, or release authorization.

Authoritative delivery table and residual contract notes (archive, R03 reconciliation pass):

- [`docs/reports/r03-delta-delivery-reconciliation.md`](https://github.com/Skyline-Gazer/Suntory/blob/bbbd0ecfd28e0b45e5cb5d74096bc6ce0a768cf7/docs/reports/r03-delta-delivery-reconciliation.md)
- Manifest overlay: [`docs/_meta/l5-delivery-reconciliation-2026-12-11.json`](https://github.com/Skyline-Gazer/Suntory/blob/bbbd0ecfd28e0b45e5cb5d74096bc6ce0a768cf7/docs/_meta/l5-delivery-reconciliation-2026-12-11.json)

Per-row `refs.implementation` on the archive manifest remain the implementation receipts (`disposition: REAL`).

## L5 packaging (`WP-L5-PKG`)

`WP-L5-PKG` **closed as integrated** on `dev`. The round-5 record retains its original **FAIL** verdict. Round 6 pinned `takumi-js` to `2.22.1`. The **PASS** applies only to round 6, as recorded in [`wp-l5-pkg-gate-receipt-2026-12-12-r6.json`](https://github.com/Skyline-Gazer/Suntory/blob/audit-and-analysis/docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-gate-receipt-2026-12-12-r6.json) (SHA-256 `1f698bb5…`) on `audit-and-analysis`.

The [Issue #5 closeout](https://github.com/Skyline-Gazer/Suntory/issues/5#issuecomment-7655473511) leaves the Firefly-Docs follow-up open as a separate item. Stage-2 remains **LOCKED**. No merge to `main`, npm publication, version bump or deployment occurred.

## WP-R03 accepted findings (archive register — not new `dev` requirements)

The accepted disposition register and reconciliation narrative are frozen on `audit-and-analysis` @ `bbbd0ecfd`. **Do not** treat register rows as verified against current `dev` unless the register itself says so (most grouped findings remain `NOT_VERIFIED` on current product tree).

- Narrative register: [`docs/analysis/r03-findings-disposition-register.md`](https://github.com/Skyline-Gazer/Suntory/blob/bbbd0ecfd28e0b45e5cb5d74096bc6ce0a768cf7/docs/analysis/r03-findings-disposition-register.md)
- Machine register: [`docs/analysis/r03-findings-disposition-register.jsonl`](https://github.com/Skyline-Gazer/Suntory/blob/bbbd0ecfd28e0b45e5cb5d74096bc6ce0a768cf7/docs/analysis/r03-findings-disposition-register.jsonl)
- Adjustment proposal (archive context): [`docs/plans/r03-roadmap-adjustment-proposal.md`](https://github.com/Skyline-Gazer/Suntory/blob/bbbd0ecfd28e0b45e5cb5d74096bc6ce0a768cf7/docs/plans/r03-roadmap-adjustment-proposal.md)

Stage-1 closeout and Stage-2 execution unlock are recorded in Owner comments on Issue #15 / Issue #1 (cited in the delivery reconciliation table on the archive). Do **not** re-lock Stage-2 or re-dispatch merged L5 WPs as green-field work based on this index alone.

## Pinned commits for cross-branch audit

| Label | SHA / tag |
| --- | --- |
| Archive tip (index + R03 register) | `bbbd0ecfd28e0b45e5cb5d74096bc6ce0a768cf7` (`audit-and-analysis`) |
| Archive baseline | `393c750da609847d5c7702b9426d40ce5e923615` (`archive/audit-and-analysis/baseline-2026-12-08`) |
| REA audit tip (final) | `94cd3b0ceb59607e4787eecb5d749e527c482999` (`archive/rea-2026-12-final`) |
| REA audit tip (historical) | `1fd95159a843aecc544b3715a3eebe79f57b01ca` (`archive/rea-2026-12/tip-2026-12-10`) |
| Product `dev` (reconciliation time) | `3f4dd47018bd36d5c76ef538493213addcc37ece` |

## Round-2 inventory pointers

Do not re-derive WP/GATE lists here — use:

- `1fd95159a843aecc544b3715a3eebe79f57b01ca:docs/audit/retrospective-2026-12/wp-01/attempt-02/inventories/wp-inventory.tsv`
- `1fd95159a843aecc544b3715a3eebe79f57b01ca:docs/audit/retrospective-2026-12/wp-01/attempt-02/inventories/gate-inventory.tsv`
- `1fd95159a843aecc544b3715a3eebe79f57b01ca:docs/audit/retrospective-2026-12/wp-01/attempt-02/inventories/gate-edge-inventory.tsv`