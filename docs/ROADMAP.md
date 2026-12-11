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