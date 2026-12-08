# REA-WP-01 / RECON — coverage, reconciliation and independent checks

Owner: principal. Gate: REA-G01. Baseline B `5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd`.
Cutoff `2026-12-08T14:56:40Z`.

## 1. Coverage (authoritative, machine-checked)

Produced by `scripts/validate_shards.py`; see `coverage.tsv` and `validation.json`.

| Shard | Expected | Completed | Missing | Extra | Duplicates | Dangling evidence | OK |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| GIT commits | 3309 | 3309 | 0 | 0 | 0 | 0 | yes |
| GIT refs | 269 | 269 | 0 | 0 | 0 | 0 | yes |
| PR (PR+PRR+PRC) | 1843 | 1843 | 0 | 0 | 0 | 0 | yes |
| ISSUE (ISS+ISC) | 600 | 600 | 0 | 0 | 0 | 0 | yes |
| CI | 326 | 326 | 0 | 0 | 0 | 0 | yes |
| DOC | 3276 | 3276 | 0 | 0 | 0 | 0 | yes |

Zero unexplained gaps. Every matrix `evidence_id` resolves to a `shard-evidence.jsonl` item;
no duplicate evidence IDs within or across shards.

## 2. Denominator reconciliation

| Quantity | Count | Derivation |
| --- | ---: | --- |
| Canonical commits | 3309 | reachable from 204 pinned as-of-cutoff target SHAs |
| Product lineage | 1879 | root `f456ab77` |
| Orphan-legacy lineage | 1265 | root `02b0a653` (legacy markd3ng) |
| Docs lineage | 163 | root `7a847bec` |
| Archive-v3 lineage | 2 | root `4ba2e893` |
| Product = ancestors of B + unmerged | 1537 + 342 | 1879 |
| Canonical refs | 269 | 94 branch/HEAD + 87 PR heads + 88 tags |
| Pull requests | 87 | 65 merged + 18 closed-unmerged + 4 open |
| Issues (non-PR) | 29 | 2 closed + 27 open |
| Issue-thread comments | 571 | `/issues/comments` filtered to the 29 issues |
| PR conversation comments | 394 | `/issues/comments` filtered to PR numbers |
| `/issues/comments` total | 965 | 571 + 394 |
| PR review comments | 1155 | inline review comments |
| PR reviews | 601 | review submissions |
| PR changed files | 1059 | per-PR files endpoint |
| PR commits | 389 | per-PR commits endpoint |
| CI runs | 326 | 300 success + 20 failure + 4 cancelled + 1 startup_failure + 1 null |
| Unique doc/receipt paths | 3276 | canonical `docs/`, `case-studies/`, `dispatch/` |

All endpoint totals reconcile: 87 PR head refs = 87 API PRs; 571 + 394 = 965; 29 issues + 87 PRs = 116 issue/PR numbers.

## 3. Lineage roots (disjoint histories; no grafting)

| Root | Date | Lineage | Commits | Reachable via |
| --- | --- | --- | ---: | --- |
| `f456ab77` | 2025-10-11 | product | 1879 | product branches, B, open PR heads |
| `7a847bec` | 2026-11-28 | docs | 163 | `audit-and-analysis`, research/shared-PoC branches, docs handoffs |
| `02b0a653` | 2023-10-18 | orphan-legacy | 1265 | `refs/pull/10/head`, `archive/recovery/tmp-cleanup-20261205-7f79f46f` |
| `4ba2e893` | 2026-12-07 | archive-v3 | 2 | `archive/multica-v3-assets-*` tags |

No commit carries more than one lineage.

## 4. Exceptions and Principal reconciliation

The shard outputs are preserved as written; the following reconciliations are additive
and do not overwrite shard rows.

| ID | Subject | Disposition |
| --- | --- | --- |
| E1 | Local-only tags `v0.1.0`–`v0.5.1` (KIRARI lineage) | Excluded from canonical denominator; not deleted. `local-only-tags.txt`. |
| E2 | Post-cutoff `origin/dev` advance to `e0e7868e` | 2 new merge commits (`c005c5bd` PR #112, `e0e7868e` PR #113); post-cutoff delta only. `post-cutoff-delta.jsonl`. |
| E3 | PR #10 legacy lineage | Root `02b0a653`; classified `other`; closed-unmerged; not grafted. |
| E4 | 22 PR rows marked UNVERIFIED | These are non-merged PRs (18 closed + 4 open). Inventory fields are fully verified; only `merge_in_product_lineage` is N/A. Reconciled as inventory `VERIFIED_STATIC`, merge-lineage `NOT_APPLICABLE`. Original shard rows preserved. |
| E5 | DOC EXC-07 "unresolved ref" | Naming mismatch: snapshot uses `refs/heads/feat/...`; no ref is actually missing. Not a gap. |
| E6 | DOC EXC-09 "9 commits after B" | Only 2 are post-cutoff new commits; the other 7 are PR-head commits that existed at cutoff and are inside the 3309 set. |
| E7 | ISSUE report labels #3 register `VERIFIED_UNAVAILABLE` | Register is available and independently verified at comment `7273847004`: 58 KEEP + 15 OPTIONAL + 8 REMOVE + 1 DOC_ONLY = 82, plus 7 TODOs. Reconciled to `VERIFIED_STATIC`. |
| E8 | 4 synthetic `refs/pull/*/merge` refs | Excluded from canonical ref count. |
| E9 | Empty `prs.raw.json` from a failed GraphQL call | Removed; the REST `pulls.raw.json` snapshot is authoritative. |
| E10 | CI run on non-canonical SHA `8a092dce` | Orphan evidence (object exists, no canonical ref contains it); flagged, not a product verdict. |

## 5. Independent checks performed by the Principal

- CI: re-derived coverage from `shard-matrix.tsv` (326/326, 0 dup, 0 dangling) and verdict
  counts (300/20/6) independently of the subagent summary.
- ISSUE: re-read raw comment `7273847004` and confirmed the 82-ID disposition and 7 TODOs.
- PR: re-derived 1843/1843 coverage, disposition counts (65/18/4), and PR #10 lineage.
- DOC: re-derived 3276/3276 path coverage; spot-checked source locators (R1–R11 brief,
  P2 closeout, 82e06ad5 planning, L5 SPEC/PLAN, PoC evidence, performance proposal,
  dispatch receipts) against pinned SHAs.
- GIT: re-derived 3309/3309 and confirmed the four roots are disjoint.
- Compression: every gzipped raw snapshot expands to its recorded uncompressed SHA-256
  (`scripts/expand-raw.sh`, all 9 checks pass).

## 6. Availability and limitations

- As-of-cutoff state is reconstructed from the `git ls-remote` snapshot; later ref movement
  is post-cutoff delta (E2).
- CI job logs and artifacts are not retrieved at WP-01; only run metadata is inventoried.
  Log-level forensics belongs to REA-WP-07.
- Full PR bodies are preserved in the compressed raw snapshot; the matrices retain titles,
  dispositions and body digests.
- No product verdict is asserted. WP-01 is inventory and reconciliation only.
