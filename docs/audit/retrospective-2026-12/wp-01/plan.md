# REA-WP-01 — Frozen execution plan (Audit-00 source inventory)

Status: FROZEN at dispatch. Contractor: principal execution session (REA-OD-01).
Contract: https://github.com/Skyline-Gazer/Suntory/issues/115 (REA Revision 4).
Gate: REA-G01.

## 1. Frozen inputs

| Item | Value |
| --- | --- |
| Baseline B | `5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd` |
| B tree | `9a91e06e1928f55a2088b42f379e4abb22a133a6` |
| B ref | `refs/remotes/origin/dev` (tip) |
| Cutoff (UTC) | `2026-12-08T14:56:40Z` |
| Audit branch | `audit/rea-2026-12` (base B) |
| Source worktree (read-only) | `/home/ian/workspace/rea/rea-wp-01-source` |
| Audit worktree (writable) | `/home/ian/workspace/rea/Suntory-rea-audit` |
| Output dir | `docs/audit/retrospective-2026-12/` |

Ancestry verified: `f456ab77` (product root) → `5de25c40` → `968208c` → `1f57a0d` → `9df2a1a2` → … → B.

## 2. Frozen denominators (canonical scope = origin heads + origin PR refs + origin tags)

| Dimension | Count | Basis |
| --- | --- | --- |
| Canonical refs | 269 | 181 origin refs (HEAD + 93 heads + 87 PR heads) + 88 origin tags |
| Canonical commits | 3309 | reachable from canonical refs |
| Product-lineage commits | 1537 | ancestors of B |
| Non-product canonical commits | 1772 | canonical − product (docs/research/candidate/archive lineages) |
| Commits only via tags | 128 | archive tags not reachable from heads |
| Commits only via PR refs | 0 | PR heads are reachable from heads/tags |
| Pull requests | 87 | 65 merged, 18 closed-unmerged, 4 open |
| Issues (non-PR) | 29 | 2 closed, 27 open |
| Issue comments (issue threads) | 571 | `/issues/comments` filtered to non-PR numbers |
| PR conversation comments | 394 | `/issues/comments` filtered to PR numbers |
| `/issues/comments` total | 965 | all issue+PR conversation comments |
| PR review comments | 1155 | inline review comments |
| PR reviews | 601 | review submissions |
| CI workflow runs | 326 | Actions API, all workflows |
| Canonical union paths | see evidence | all paths across canonical refs |

## 3. Lineage classification (no grafting)

| Lineage | Root | Members | Product? |
| --- | --- | --- | --- |
| Product | `f456ab77` (2025-10-11, "first commit") | main, dev, feat/*, fix/*, ci/*, docs/* (product), l5 worktrees | YES |
| Documentation | `7a847bec` (2026-11-28) | `audit-and-analysis` + docs handoff branches; pure docs (0 `src/` files) | NO (separate history, allowed by §13.1) |
| Research / candidate / archive | mixed, incl. orphan `4ba2e893` | R1–R11, scope-closeout, Shared PoC, attempt/*, archive/* tags | NO |
| Orphan PR #10 | `02b0a653` (2023-10-18, legacy markd3ng) | `refs/remotes/origin/pr/10` + one archive tag | NO (cross-lineage) |

Excluded from the canonical denominator: 8 local-only tags `v0.1.0`–`v0.5.1` (KIRARI lineage, 2026-03..2026-10, not present on origin). Recorded as a reconciliation exception, not deleted.

## 4. Shard decomposition (REA-OD-10)

Principal owns GIT and RECON. Four subagent shards run in parallel with disjoint write dirs and collision-free ID prefixes.

| Shard | Owner | Assigned ID set | Write scope | Outputs |
| --- | --- | --- | --- | --- |
| WP01-GIT | Principal | `C-0001`..`C-3309`, `R-0001`..`R-0269` | `shards/GIT/` | shard-matrix.tsv, shard-evidence.jsonl, shard-manifest.json, shard-report.md |
| WP01-PR | Subagent | `PR-<number>` (87), `PRR-<id>` (601), `PRC-<id>` (1155) | `shards/PR/` | same |
| WP01-ISSUE | Subagent | `ISS-<number>` (29), `ISC-<id>` (571) | `shards/ISSUE/` | same |
| WP01-CI | Subagent | `CI-<run_id>` (326) | `shards/CI/` | same |
| WP01-DOC | Subagent | `DOC-<seq>` (canonical doc/receipt artifacts) | `shards/DOC/` | same |
| WP01-RECON | Principal | reconciliation + coverage | `shards/RECON/` | coverage table, exceptions |

Rules:
- Subagents may not write outside their shard dir, may not touch refs/index/commits, may not write parent outputs or shared JSONL/TSV.
- Evidence IDs use `EV-WP01-<SHARD>-NNNN`; finding IDs `F-WP01-<SHARD>-NNNN`; delta IDs `D-WP01-<SHARD>-NNNN`.
- Stable source IDs (`C-*`, `R-*`, `PR-*`, `ISS-*`, `CI-*`, `DOC-*`) are never renamed.
- Every row must carry an evidence reference (raw file + row key + digest) per REA-OD-04.
- Non-PASS/UNVERIFIED rows must be preserved explicitly, never dropped.

## 5. Merge procedure (Principal, deterministic)

1. Validate each shard-matrix.tsv against its assigned ID set: exact coverage, no duplicates, no conflicting keys.
2. Reject dangling evidence references and digest mismatches.
3. Merge in fixed shard order GIT, PR, ISSUE, CI, DOC with stable sorting by ID.
4. Preserve all FAIL/UNVERIFIED rows.
5. Emit `evidence.jsonl` (schema-validated), `manifest.json`, `report.md` at `wp-01/`.
6. Finalizer recomputes all digests; shard manifests are re-verified against recomputed digests.

## 6. STOP / escalation (REA-OD-02)

STOP and escalate to Owner if: baseline drift, ancestry failure, unexplained coverage gap, invalid handoff, or a material inconsistency affecting integrity. `VERIFIED_UNAVAILABLE` requires documented exhaustion of refs/tags/PR refs/known SHAs/reflogs/receipts/archives/CI retention. Do not claim PASS without verifiable anchors.

## 7. Out of scope

No product changes, no SPEC/PLAN rewrites, no CI/Ruleset changes, no downstream WP dispatch, no independent QA (separate session), no REA-WP-02.
