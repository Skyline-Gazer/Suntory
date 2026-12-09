# REA-WP-01 Attempt 02 — frozen correction plan

Status: FROZEN before execution (REA-OD-01). Target: targeted correction of
REA-WP-01 under the existing REA-G01 contract (Issue #115, Revision 4). This is
not a new WP or gate.

## Immutable inputs (verified before execution)

| Item | Value |
| --- | --- |
| Original producer commit | `6082759e0e5c680321aa3146c476b96cbdb5c692` |
| Failed QA receipt commit | `9baa855fe91c43e63eb67f9993ad9f1733d3f963` |
| Original manifest SHA-256 | `545415daab0498f155fbf46ca404c526ffe68dc5da49913af931aa33ac719fc3` |
| Original evidence SHA-256 | `2b619877ca616755425a0e71f6ca10f9f390f1150886c5a19183229bd22169f1` |
| Baseline B | `5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd` |
| B tree | `9a91e06e1928f55a2088b42f379e4abb22a133a6` |
| Cutoff (UTC) | `2026-12-08T14:56:40Z` |
| Audit branch | `audit/rea-2026-12` |
| Correction base | `9baa855f` (preserves Attempt 01 + failed QA receipt) |

## Write scope (exclusive)

Only:
- `docs/audit/retrospective-2026-12/wp-01/attempt-02/`
- `docs/audit/retrospective-2026-12/wp-01/shards/<shard_id>/attempt-02/`

No Attempt-01 artifact and no failed QA receipt is modified. No product code,
SPEC/PLAN, CI, Ruleset, B or cutoff change. No force-push.

## Shard decomposition (attempt-02)

| Shard | Attempt-02 correction responsibility |
| --- | --- |
| GIT | per-commit changed-path occurrences, merge-parent diffs, deleted/renamed/reverted inventory, active-writer identity, external-ref inventory |
| PR | non-PASS reconciliation of 22 non-merged PR rows; PR conversation-comment inventory is emitted as PRCOMMENT |
| PRCOMMENT | full inventory of the 394 previously omitted PR conversation comments |
| ISSUE | decision/requirement stable-ID inventory derived from issue records |
| CI | non-PASS reconciliation of 20 FAIL + 6 UNVERIFIED runs (historical outcomes preserved) |
| DOC | source-locator / exception reuse; WP/gate/decision/test cross-inventory anchors |
| RECON | first-class shard representation: coverage, exceptions, validation, contributor identity |

WP/gate inventories are derived from the pinned Round 2 DAG (`84e06ad5`) and the
L5 packages doc (`75e2350a`); decisions/requirements from issue records plus
pinned analysis docs; tests from the pinned tree and history.

## Expected ID sets (frozen)

- Reused Attempt 01 assigned IDs (verified): 3309 + 269 + 1843 + 600 + 326 + 3276 = 9623.
- New assigned IDs: PR conversation comments `PCC-<id>` = 394.
- New inventory entities: WP, gate, decision/requirement, test, active-writer,
  external-ref — counts computed from records, never hardcoded.
- Auxiliary evidence: Attempt 01 = 29 (20 LOC + 9 EXC); Attempt 02 adds only
  records that are themselves stable-ID-bearing.

## Method

1. Collect network evidence (GitHub API, external `git ls-remote`) into
   `attempt-02/raw/`; record capture timestamps and digests.
2. Deterministically build attempt-02 evidence + inventories from Attempt 01
   artifacts (by immutable path/digest), the pinned object database, and raw data.
3. Corrected validator + deterministic merge with real integrity checks and
   non-zero exit on failure.
4. Negative controls NC1–NC6 against the original validators (defects) and the
   corrected validators (rejection), plus missing-ID, conflicting-ID,
   invalid-schema and digest-mismatch controls.
5. Isolation receipts (OD-03/OD-10) before and after.
6. Publish the effective handoff; leave `attempt-02/qa-receipt.json` absent for
   the independent QA.

## STOP

No independent QA, no product change, no WP-02 dispatch, no self-acceptance.
