# WP01-GIT — Git history and ref inventory (Audit-00)

Status: complete. Owner: principal. Gate: REA-G01.
Baseline B: `5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd` (tree `9a91e06e1928f55a2088b42f379e4abb22a133a6`).
Cutoff: `2026-12-08T14:56:40Z`.

## Method

- Frozen canonical ref set reconstructed from the as-of-cutoff `git ls-remote` snapshot
  (`dispatch/expected-ids/origin-ls-remote.raw.txt`, captured `2026-12-08T23:05:02+08:00`),
  not from mutable local refs. Synthetic `refs/pull/*/merge` refs are excluded.
- Pinned refs: `dispatch/expected-ids/pinned-refs.tsv`; pinned unique target SHAs:
  `dispatch/expected-ids/pinned-shas.txt` (204 unique targets across 269 refs).
- Commit inventory: `evidence/git-canonical/commits.tsv`; stats:
  `commit-stats.tsv`; path name-status: `paths-suntory-window.tsv`,
  `paths-post-import-window.tsv`; containment: `ref-commit-pairs.tsv`.
- Reproduce: `scripts/git-inventory-pinned.sh`, then `scripts/build_git_shard.py`
  and `scripts/build_git_evidence.py`.

## Coverage

| Dimension | Count |
| --- | --- |
| Canonical refs | 269 (94 branch incl. HEAD, 87 PR heads, 88 tags) |
| Canonical commits | 3309 |
| Product-lineage commits | 1879 |
| Product commits reachable from B | 1537 |
| Unmerged product-lineage commits | 342 |
| Orphan-legacy lineage commits | 1265 |
| Docs lineage commits | 163 |
| Archive-v3 lineage commits | 2 |
| Merge commits | 301 (product 232, orphan-legacy 68, docs 1) |
| Suntory window (post `9df2a1a2`) | 1836 |
| Post-import window (post `5de25c40`) | 1842 |
| Upstream Firefly history | 1467 |

Assigned IDs: `C-0001`..`C-3309` (100% covered), `R-0001`..`R-0269` (100% covered).
Evidence items: 3578 (`EV-WP01-GIT-00001`..`03578`).

## Lineage classification

Root commits in the canonical object graph:

| Root | Date | Lineage | Commits |
| --- | --- | --- | --- |
| `f456ab77833a857b9d63cd544c19eb45d9588c89` | 2025-10-11 | product | 1879 |
| `7a847becfd9924880a560162123544a65ffc5074` | 2026-11-28 | docs (independent pure-docs history) | 163 |
| `02b0a653142e6c04d63434ed57939fb504cda913` | 2023-10-18 | orphan-legacy (legacy markd3ng lineage) | 1265 |
| `4ba2e8931788e97baf6d94635ea211f507941b77` | 2026-12-07 | archive-v3 | 2 |

The four histories are disjoint (no commit carries more than one lineage). The
legacy lineage is reachable only via `refs/pull/10/head` and the archive tag
`archive/recovery/tmp-cleanup-20261205-7f79f46f`; it is not grafted onto product.

## Exceptions

- **Post-cutoff ref advance (D-WP01-RECON-0001..0004):** `refs/heads/dev` advanced
  from B to `e0e7868e` after the cutoff, via merge commits `c005c5bd` (PR #112) and
  `e0e7868e` (PR #113). These two commits are post-cutoff delta, excluded from the
  3309 baseline denominator and recorded in `dispatch/post-cutoff-delta.jsonl`.
- **Local-only tags excluded (D-WP01-RECON-0005):** `v0.1.0`–`v0.5.1` (KIRARI
  lineage, 2026-03..2026-10) exist only in the local clone, not on origin; excluded
  from the canonical denominator, not deleted.
- **Synthetic merge refs:** 4 `refs/pull/*/merge` refs were present in the snapshot
  (PR #88, #112, #113, #116) and are excluded from the canonical ref count.

## Limitations

- As-of-cutoff tips for refs other than those captured in the `ls-remote` snapshot
  cannot be reconstructed from a mutable clone; the snapshot is the authoritative
  cutoff record.
- Historical deletion/force-push state is not reconstructable beyond the snapshot;
  see RECON for availability disposition.
