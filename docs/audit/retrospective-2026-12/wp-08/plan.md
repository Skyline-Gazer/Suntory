# REA-WP-08 execution plan

Principal: `orca_session_id:04ccec49-db7f-4488-a0eb-6524f275c283`.

## Admission

| Input | Value |
| --- | --- |
| Governing baseline B | `5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd` |
| Admission tip | `2f7f1944f898f031d392583408660e2b321f8796` |
| Cutoff UTC | `2026-12-08T14:56:40Z` |

## Shard inventory

| Shard | Domain | Criterion prefix |
| --- | --- | --- |
| E1 | Function/config | `G08:func:*` (81 features + 3 cross-cutting) |
| E2 | Security + general a11y | `G08:sec:*`, `G08:a11y:*` |
| E3 | Performance + deploy | `G08:perf:*`, `G08:deploy:*` |

## Isolation

- Source RO: `/home/ian/workspace/rea/rea-wp-08-source` @ B
- Scratch builds: `wp-08/.scratch/rea-wp-08-test-E3`
- Firefly reference RO: `rea-wp-02-test-firefly` @ `5de25c40`

## Out of scope

F-66 motion matrix (WP-09), G06 assertion mapping, G07 historical CI corpus.