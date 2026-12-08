# REA-WP-01 — Audit-00 source inventory: report

Status: COMPLETE, submitted for independent QA (not self-accepted).
Contract: https://github.com/Skyline-Gazer/Suntory/issues/115 (REA Revision 4).
Gate: REA-G01. Contractor: principal execution session (REA-OD-01).

## 1. Scope executed

REA-WP-01 only: freeze the source inventory, refs, cutoff, stable IDs and
denominators; reconcile all available history, paths and exceptions against the
frozen baseline. No product verdict, no SPEC/PLAN change, no downstream WP, no
independent QA, no REA-WP-02.

- Baseline B: `5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd`, tree
  `9a91e06e1928f55a2088b42f379e4abb22a133a6`, tip of `origin/dev` at cutoff.
- Cutoff (UTC): `2026-12-08T14:56:40Z`.
- Ancestry verified: product root `f456ab77` → `5de25c40` → `968208c` →
  `1f57a0d` → `9df2a1a2` → … → B.
- Audit branch: `audit/rea-2026-12` (base B); output `docs/audit/retrospective-2026-12/wp-01/`.

## 2. Method

1. **Mechanical isolation (REA-OD-03).** Read-only source worktree
   `rea-wp-01-source` (chmod `a-w`; negative write control fails with EACCES);
   writable audit worktree `Suntory-rea-audit`; `GIT_OPTIONAL_LOCKS=0`; no ref/index
   mutation. Before/after receipts in `dispatch/isolation-*.{json,md}`.
2. **As-of-cutoff reconstruction.** Canonical refs and SHAs are pinned from the
   `git ls-remote` snapshot captured at `2026-12-08T23:05:02+08:00`, not from mutable
   local refs. 269 refs, 204 unique target SHAs.
3. **Deterministic collection.** Git inventory (`scripts/git-inventory-pinned.sh`),
   GitHub REST snapshots (PRs, reviews, review comments, issues, comments, CI runs,
   branches, tags), and artifact inventory (`scripts/artifact-inventory.sh`).
4. **Shard decomposition (REA-OD-10).** Principal owned GIT and RECON; four
   subagents produced PR, ISSUE, CI and DOC shards in disjoint directories with
   collision-free ID prefixes. Raw evidence was collected by the Principal; subagent
   summaries were not used in place of evidence.
   - `WP01-PR` — subagent session `a00fd4fbc936cf1a3`
   - `WP01-ISSUE` — subagent session `a665a43cf9224c86a`
   - `WP01-CI` — subagent session `a7bee858d6ef3f3a4`
   - `WP01-DOC` — subagent session `a45ad9080901c12e5`
   - `WP01-GIT`, `WP01-RECON` — Principal session
5. **Deterministic merge and validation.** `scripts/validate_shards.py` checks exact
   coverage, duplicates and dangling evidence; `scripts/merge_wp01.py` concatenates
   evidence and builds the manifest.

Reproduction scripts are under `scripts/`; raw snapshot digests (uncompressed and
stored) are in `dispatch/raw-digests.tsv`, expandable with `scripts/expand-raw.sh`.

## 3. Coverage and denominators

| Set | Assigned | Completed | Gaps |
| --- | ---: | ---: | ---: |
| Canonical commits (`C-0001`..`C-3309`) | 3309 | 3309 | 0 |
| Canonical refs (`R-0001`..`R-0269`) | 269 | 269 | 0 |
| PR + reviews + review comments | 1843 | 1843 | 0 |
| Issues + issue-thread comments | 600 | 600 | 0 |
| CI workflow runs | 326 | 326 | 0 |
| Unique doc/receipt paths | 3276 | 3276 | 0 |
| **Evidence items** | **9652** | **9652** | **0** |

Denominator split: canonical commits 3309 = product 1879 (B ancestors 1537 + unmerged
342) + orphan-legacy 1265 + docs 163 + archive-v3 2. Four disjoint roots; no grafting.

## 4. Findings (WP-01 scope only; no product verdict)

- **F-WP01-01 — Post-cutoff ref advance.** `origin/dev` advanced from B to
  `e0e7868e` after the cutoff via merge commits `c005c5bd` (PR #112) and `e0e7868e`
  (PR #113). Recorded as post-cutoff delta; excluded from baseline verdicts.
- **F-WP01-02 — Disconnected legacy lineage.** 1265 commits of the legacy markd3ng
  history (root `02b0a653`, 2023-10-18) are present in the canonical object graph via
  `refs/pull/10/head` and `archive/recovery/tmp-cleanup-20261205-7f79f46f`. They are
  not product ancestry and are classified `orphan-legacy`.
- **F-WP01-03 — Docs branch purity.** `audit-and-analysis` is an independent
  pure-docs history (root `7a847bec`, 66 commits, 0 `src/` files), consistent with
  `rules/project-rules.md` §13.1.
- **F-WP01-04 — Local-only tags.** `v0.1.0`–`v0.5.1` (KIRARI lineage) exist only in
  the local clone; excluded from the canonical denominator, not deleted.
- **F-WP01-05 — Synthetic merge SHAs.** Four open/closed PRs carry GitHub
  test-merge refs in `merge_commit_sha`; these are not real merges. Disposition keys
  on `merged_at`, not `merge_commit_sha`.
- **F-WP01-06 — Orphan CI evidence.** Two CI runs test `8a092dce`, which exists as an
  object but is reachable from no canonical ref.
- **F-WP01-07 — Register recovered.** Issue #3 comment `7273847004` contains the
  authoritative 82-ID register (58 KEEP, 15 OPTIONAL, 8 REMOVE, 1 DOC_ONLY) plus 7
  TODOs; independently recounted by the Principal.

## 5. Limitations (verified, not PASS)

- CI job logs and artifacts are not retrieved at WP-01; only run metadata is
  inventoried. Log-level forensics is assigned to REA-WP-07.
- Historical ref tips other than the cutoff snapshot cannot be reconstructed from a
  mutable clone; the snapshot is the authoritative cutoff record.
- PR bodies are preserved only in the compressed raw snapshot; matrices retain
  titles, dispositions and body digests.
- The 22 non-merged PR rows are inventory-verified but have no product merge; their
  merge-lineage field is reconciled as NOT_APPLICABLE (E4).

## 6. Artifacts

- `manifest.json` — WP manifest (coverage, digests, exceptions; no self-digest).
- `evidence.jsonl` — 9652 schema-valid items, unique IDs, stored/uncompressed digests.
- `delta-register.jsonl` — post-cutoff and reconciliation deltas.
- `plan.md`, `dispatch/freeze.json` — frozen plan and baseline/cutoff receipt.
- `dispatch/isolation-*.{json,md}` — mechanical isolation receipts.
- `dispatch/raw-digests.tsv` — raw snapshot digest table.
- `shards/GIT/`, `shards/PR/`, `shards/ISSUE/`, `shards/CI/`, `shards/DOC/`, `shards/RECON/`
  — shard matrices, evidence, manifests, reports.
- `scripts/` — deterministic collectors, validators, merge and expand scripts.

Storage note: `evidence.jsonl` is 9.5 MiB, above the 5 MiB management default in
`rules/project-rules.md` §13.10. It is retained inline because REA-OD-08 requires
`evidence.jsonl` as the machine-verifiable handoff and splitting it would break the
single-file determinism the QA must reproduce. Raw API snapshots are gzip-compressed
and digest-tabled; no necessary evidence was dropped for size.

## 7. REA-G01 self-assessment — PENDING INDEPENDENT QA

Against the G01 postcondition (freeze inventory, refs, cutoff, stable IDs and
denominators; reconcile all available history, paths and exceptions; unavailable
evidence is a limitation, not PASS):

- Inventory frozen with exact, machine-checked coverage and zero gaps.
- Baseline and cutoff frozen and ancestry verified.
- All endpoint totals reconcile (87 PRs; 571 + 394 = 965 comments; 29 + 87 = 116).
- Exceptions recorded and reconciled; no evidence invented.
- No product PASS claimed.

Proposed self-assessment: **PASS_WITH_LIMITATIONS**, pending independent QA in a
separate session. This is not a QA verdict and must not be treated as one.
