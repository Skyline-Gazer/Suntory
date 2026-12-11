# REA-WP-09 execution plan

Principal: `orca_session_id:3cf67e37-2275-470f-aca7-90d8cb9c4b31`.

## Admission

| Input | Value |
| --- | --- |
| Governing baseline B | `5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd` |
| Admission tip (G08 QA r2) | `a3d4d0e589615f410bcf8678ee369dc2b9fe8d7f` |
| Firefly baseline | `5de25c40cf3778451107dd2508e869536dac27ad` |
| Cutoff UTC | `2026-12-08T14:56:40Z` |

## Shards

| Shard | Dimensions | Scenarios |
| --- | --- | --- |
| S1 | D1 Continuity | 8 |
| S2 | D2 timing, D3 FLIP | 10 |
| S3 | D4 history/scroll | 8 |
| S4 | D5 fallback, D6 focus | 8 |

## Isolation

- Candidate RO/build tree: `/home/ian/workspace/rea/rea-wp-08-source` @ B
- Firefly reference: `/home/ian/workspace/rea/rea-wp-02-scratch/rea-wp-02-test-firefly` @ `5de25c40`
- Preview ports: 4371 (Firefly), 4372 (candidate)

## Out of scope

G08 non-motion criteria; G06 test design replay; G07 historical CI corpus; PR #113 post-cutoff implementation.