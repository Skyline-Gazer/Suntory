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

`#154` Revision 3 is integrated on `dev` at merge
`a744a04263ff7cea3004b538f64210554c8eb294`, and its 10/10 OpenSpec closeout
merged through PR [#191](https://github.com/Skyline-Gazer/Suntory/pull/191). The
personal-blog consumer follow-up in PR [#189](https://github.com/Skyline-Gazer/Suntory/pull/189)
merged at `26777b8e8aadc5ffcd4df40924f187435a8ac6a6`. Final `dev` is
`36cf3a64d47bc18cc317d6a419fae52f784e88e4`.

A final local Personal Blog Pilot used the merged product tree and passed packed
theme install, configuration, `new-post`, HTTP preview, production build, built
output inspection, and content retention across reinstall. Result:
`PASS_WITH_LIMITATIONS`.

The product is ready for controlled local Early Alpha use. Public Early Alpha
remains blocked by npm publication and the duplicated starter safe-path
implementation. P-07 remains `OPEN_LIMITATION`, `GATE-L5-DEP-COMPAT` remains
open, and Docs remains `PERFORMANCE_MISS` at 77s / 60s with the target unchanged.

Read the [closeout and readiness report](README.md). Formal lifecycle
advancement, `main`, release, publication, deployment and Stage-2 unlock remain
LOCKED.

## Issue #8 release readiness checkpoint (2026-12-22)

The Option A release candidate `39ced4b3af1af27aa109247f7dc4dfaa123d383a`
(tree `6e04a27f1f4b6a80f1970699d6d728fd6313a737`) remains **FAIL / HOLD**.
The artifact boundaries, safe-path parity, compatibility matrix and provenance
checks are implemented, but the exact-candidate hosted qualification run ended
as `cancelled` before R9/P-15, DEP-COMPAT, subpath and late compatibility
predicates completed. Independent QA returned FAIL and Euclid, the sole Gate
Owner, returned FAIL.

P-07 remains `OPEN_LIMITATION`, `GATE-L5-DEP-COMPAT` remains open, and Issue #6
historical source exposure remains an explicit limitation. Public Early Alpha
admission is blocked. Private product validation may continue. A fresh immutable
candidate with a complete hosted qualification run is required before another
release-readiness verdict. Merge, publication, release, deployment and lifecycle
transition remain LOCKED.

See the [release readiness record](audit/release-readiness-issue8-2026-12-22/README.md)
and [continuity checkpoint](audit/release-readiness-issue8-2026-12-22/continuity.md).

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
| Product `dev` (Pre-Alpha closeout) | `36cf3a64d47bc18cc317d6a419fae52f784e88e4` |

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
