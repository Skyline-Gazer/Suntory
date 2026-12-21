# Suntory delivery roadmap (archive index)

> **Scope**: Planning and acceptance roadmap mirrored on `audit-and-analysis`.  
> **Detail**: Each row links to [`docs/MASTER-INDEX.md`](MASTER-INDEX.md) / [`docs/_meta/manifest.json`](_meta/manifest.json) for the eight evidence fields (SHA + path).

## Phases

| Phase | Manifest prefix | Row count | Notes |
| --- | --- | ---: | --- |
| Firefly baseline | `FIREFLY-BASELINE` | 1 | Upstream alignment and baseline audit |
| Phase-1 closeout | `PHASE1-WP-01` … `04` | 4 | P1–P4 scope closeout (`ACCEPTED`) |
| Round-2 Shared PoC | `WP-R2-*` | 36 | PoC gates; see REA `wp-inventory.tsv` @ `1fd95159a` |
| L5 product stage | `WP-L5-*`, `SPEC-L5-2026-12-06` | 14 | SPEC frozen; coding WPs indexed separately |
| Gates | `GATE-R2-*`, `GATE-L5-*` | 12 | Authorization / external gates |
| REA retrospective | `REA-WP-01` … `10` | 10 | G01–G10 `ACCEPTED` (`PASS_WITH_LIMITATIONS` at `94cd3b0ce`); campaign **CLOSED** |

## Pre-Alpha closeout and Early Alpha readiness (2026-12-21)

The latest accepted product baseline is `dev` at
`b6eec48002f4f186b0afa840c81d1a737a90c020`. A real local Personal Blog Pilot
successfully installed the packed theme, customized configuration, created and
previewed an article, performed a live edit, built the production site and
preserved user-owned files across reinstall. Result: `PASS_WITH_LIMITATIONS`.

The pilot exposed a consumer `new-post` path mismatch. The minimal product fix
is Draft PR [#189](https://github.com/Skyline-Gazer/Suntory/pull/189) on
`feat/starter-consumer-new-post`. It remains unmerged pending hosted checks and
separate authority.

`#154` has a final `GATE-SIMPLIFY-DECOUPLE-CI` PASS for frozen candidate
`c8f487af4bfd2123ed4333b359462fdbff3d3bbd`. P-07 remains
`OPEN_LIMITATION`, `GATE-L5-DEP-COMPAT` remains open, and Docs remains
`PERFORMANCE_MISS` at 77s / 60s. A separate exact-candidate switch request is
pending; no merge or cutover is authorized by this report.

Read the [readiness report](https://github.com/Skyline-Gazer/Suntory/blob/01a990f/docs/audit/wp-simplify-decouple-ci-2026-12/prealpha-earlyalpha-g26/README.md)
for evidence. Formal lifecycle advancement, release, publication, deployment
and Stage-2 unlock remain LOCKED.

## REA gates (current)

| WP | Gate | Status | Index id |
| --- | --- | --- | --- |
| REA-WP-01 | G01 | `ACCEPTED` | `REA-WP-01` |
| REA-WP-02 | G02 | `ACCEPTED` | `REA-WP-02` |
| REA-WP-03 | G03 | `ACCEPTED` | `REA-WP-03` (210 `UNVERIFIED` preserved in G03 matrices) |
| REA-WP-04 … 10 | G04–G10 | `ACCEPTED` | `REA-WP-04` … `REA-WP-10` (independent QA receipts on `94cd3b0ce`) |

## L5 coding packages (manifest `WP-L5-L5-WP-*`)

See `03-first-stage-coding-packages.md` @ `393c750da` for Wave 1A/1B/2 topology. Implementation merge commits and PRs are recorded under each row’s `refs.implementation` (`disposition: REAL`).

## Pinned commits for cross-branch audit

| Label | SHA / tag |
| --- | --- |
| Archive baseline | `393c750da609847d5c7702b9426d40ce5e923615` (`archive/audit-and-analysis/baseline-2026-12-08`) |
| REA audit tip (final) | `94cd3b0ceb59607e4787eecb5d749e527c482999` (`archive/rea-2026-12-final`) |
| REA audit tip (historical) | `1fd95159a843aecc544b3715a3eebe79f57b01ca` (`archive/rea-2026-12/tip-2026-12-10`) |
| REA reviewed candidate Z | `30f459d9c1901fc34997c60dffa1bdcc34489acd` |
| Product `dev` (index time) | `c8b3c13495d969da621df49d4135c0ec080cb7b3` |

## Round-2 inventory pointers

Do not re-derive WP/GATE lists here — use:

- `1fd95159a843aecc544b3715a3eebe79f57b01ca:docs/audit/retrospective-2026-12/wp-01/attempt-02/inventories/wp-inventory.tsv`
- `1fd95159a843aecc544b3715a3eebe79f57b01ca:docs/audit/retrospective-2026-12/wp-01/attempt-02/inventories/gate-inventory.tsv`
- `1fd95159a843aecc544b3715a3eebe79f57b01ca:docs/audit/retrospective-2026-12/wp-01/attempt-02/inventories/gate-edge-inventory.tsv`

## PROPOSAL — WP-R03 REA-to-Roadmap reconciliation (not an approved commitment change)

> **PROPOSAL ONLY (WP-R03 / GATE-R03).** Owner approval required before any Roadmap row, SPEC, gate, or Stage-2 admission condition changes.

WP-R03 Delta contractor reconciliation proposes (aligned to live GitHub + Owner authority 2026-12-08/11):

1. **All 13 L5 coding WPs are integrated on `dev`** — PRs #98–#104, #108–#113, #117 merged; manifest overlay [`docs/_meta/l5-delivery-reconciliation-2026-12-11.json`](_meta/l5-delivery-reconciliation-2026-12-11.json); delivery table [`docs/reports/r03-delta-delivery-reconciliation.md`](reports/r03-delta-delivery-reconciliation.md).
2. **Stage-1 closeout and Stage-2 admission completed 2026-12-08** — Issue #15 comment `7514999735`; Stage-2 execution unlocked — Issue #1 comment `7516093113`; WP-11C delivery accepted — Issue #15 comment `7528838225`. Do **not** re-lock Stage-2 or re-dispatch merged WPs as green-field work.
3. **Fold remaining REA register rows** into residual product contracts (packaging, consumer acceptance, docs, registered performance debt) per [`docs/analysis/r03-findings-disposition-register.md`](analysis/r03-findings-disposition-register.md) (3182/3182 IDs; frozen REA @ `94cd3b0ce`).
4. **Next executable product focus (proposal):** Issue #5 / L5-3 `suntory-theme` package + starter delivery — full CBE in [`docs/plans/r03-next-wp-cbe-proposal.md`](plans/r03-next-wp-cbe-proposal.md). Issue #24 packed-consumer acceptance remains blocked until #5 lands.

Full adjustment narrative: [`docs/plans/r03-roadmap-adjustment-proposal.md`](plans/r03-roadmap-adjustment-proposal.md).
