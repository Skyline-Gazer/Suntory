# REA-WP-02 / REA-G02 — Audit-01 Original Firefly baseline

## Scope

Reconstruct and disposition **original Firefly** (`5de25c40cf3778451107dd2508e869536dac27ad`) baseline behavior for all **82 Feature IDs**, independent of current Suntory SPEC. Consumes accepted **REA-G01** receipt (`qa-receipt-v2.json`, SHA-256 `9e025b2d8c316632d9cab14ec1a39be416a78852ac2e51b958c144dc84c1793c`).

## Method

1. Frozen denominator from git blob `cafde02e` (`final-feature-decision-matrix.tsv`).
2. Isolated Firefly worktree at pinned SHA; `devbox-install install` + `pnpm build` (exit 0, 40 HTML outputs, Pagefind index).
3. Per-feature static anchor probes from matrix code hints + `rg` fallbacks (`matrices/02-baseline-anchors.tsv`).
4. Eleven OD-10 shards merged to `evidence.jsonl` (82 rows, one per Feature ID).
5. Dynamic motion equivalence for **F-66** anchored statically; matrix scenarios explicitly deferred to **REA-WP-09** per REA scope partition.

## Coverage

| Metric | Value |
| --- | --- |
| Feature denominator | 82 |
| Features dispositioned | 82 |
| Coverage gaps | 0 |
| Evidence rows | 82 |
| VERIFIED_STATIC | 82 |
| UNVERIFIED (product criterion) | 0 |

UNVERIFIED rows indicate static anchors could not be confirmed from recorded hints; they are **not** inherited PASS (OD-07). Runtime/browser confirmation for applicable criteria is owned by REA-WP-08/09 where partitioned.

## Runtime blockers

| Class | Affected IDs | Notes |
| --- | --- | --- |
| None (toolchain) | — | Firefly baseline build succeeded at pinned SHA. |
| `BASELINE_STATIC_CONTRACT` | F-66 | Dynamic FLIP/Swup equivalence deferred to WP-09. |
| `DOC_ONLY_NO_RUNTIME` | F-73 | Documentation-only per Owner register. |

## Audit-process verdict (producer)

**Producer handoff complete** for G02 inventory: all 82 IDs dispositioned, fixtures/anchors recorded, blockers classified. **Independent QA** issues `qa-receipt.json` separately (OD-08).

## Isolation attestation

- No changes under `wp-01/`, product tree, baseline B, or cutoff.
- Write scope: `docs/audit/retrospective-2026-12/wp-02/` only (verified before commit).
- Discarded draft paths `rea-wp-02-claude-draft` and `scratch/contractor` were not used as input.

## Limitations

- No live GitHub API refetch (G01 carry-forward).
- No full browser scenario matrix in this WP (WP-08/09).
- Trim **REMOVE** IDs record original baseline presence where static anchors succeed; authorized removal is Suntory scope, not baseline denial.