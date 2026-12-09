# REA-WP-01 — Corrected effective handoff (Attempt 02)

- WP: `REA-WP-01` (Audit-00 source inventory) — gate `REA-G01`
- Contract: [Issue #115](https://github.com/Skyline-Gazer/Suntory/issues/115), REA Revision 4 — CBE + P2 clarifications
- Correction base: `9baa855f` (preserves Attempt 01 and the independent QA FAIL receipt)
- Original producer: `6082759e0e5c680321aa3146c476b96cbdb5c692`
- Baseline B: `5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd`; tree `9a91e06e1928f55a2088b42f379e4abb22a133a6`
- Cutoff: `2026-12-08T14:56:40Z` (unchanged)
- Status: `PRODUCER_VALIDATED_PENDING_INDEPENDENT_QA`

This is a targeted correction of REA-WP-01 under the existing REA-G01 contract. It
is not a new WP, gate, product remediation or campaign restart. It does not
accept the gate: the independent QA receipt at
`attempt-02/qa-receipt.json` is reserved and absent.

## 1. Scope and write boundary

Writes are confined to:

- `docs/audit/retrospective-2026-12/wp-01/attempt-02/`
- `docs/audit/retrospective-2026-12/wp-01/shards/<shard_id>/attempt-02/`

No Attempt-01 artifact, no failed QA receipt, no product code, SPEC/PLAN, CI,
Ruleset, baseline or cutoff was modified. No force-push was used. Isolation
receipts: `attempt-02/isolation/preparation.json` and
`attempt-02/isolation/write-scope.json`.

## 2. Identity and authority reconciliation

- Original producer principal session identity was recorded in Attempt 01 only
  as the placeholder `principal-execution-session`. The actual principal
  session was recovered as `b000f893-6d2c-4aac-ac14-c2348f9153b2` from the
  authorized local Claude Code transcript whose first message is the WP-01
  Contractor dispatch and whose event span contains the producer commit time.
  The placeholder was not treated as proof.
- Recorded producing subagents: `a00fd4fbc936cf1a3` (PR),
  `a665a43cf9224c86a` (ISSUE), `a7bee858d6ef3f3a4` (CI),
  `a45ad9080901c12e5` (DOC).
- Prior independent QA: `8f95c2ba-61bb-4afb-a717-a4d620540f5c`, FAIL receipt
  commit `9baa855f`.
- Correction producer: `8f95c2ba-61bb-4afb-a717-a4d620540f5c` (a continuation of
  the prior QA session). Disclosed: this is permitted for a producer role, but
  this session cannot serve as the next independent QA. The next QA must be a
  fresh session independent of all six identities above.
- Authority basis: the Owner-issued Repair Round 1 dispatch received in this
  session. GC write-scope confirmation is asserted by the dispatch; no separate
  repository artifact independently confirms it. This is recorded honestly and
  is not used to claim acceptance.

## 3. Method

1. Independent present-day raw capture into `attempt-02/raw/` (GitHub API
   comments/refs/events/PRs/collaborators, plus `git ls-remote` over 10 external
   repositories), with capture-time digests.
2. Deterministic inventories from Attempt-01 artifacts by immutable
   path/commit/digest, the pinned object database and the raw captures:
   change paths and occurrences, merges and per-parent diffs, deleted / renamed
   / reverted changes, WPs, gates and edges, decisions/requirements, tests,
   active writers, external evidence.
3. Attempt-02 evidence: 394 PR conversation comments (`PCC-*`,
   `EV-WP01-PRCONV-*`), 14 inventory evidence items (`EV-WP01-INV-*`) and 4
   cutoff evidence items (`EV-WP01-CUTOFF-*`).
4. Corrected validator and deterministic merge with real integrity checks and
   actual exit-status propagation.
5. Negative controls in disposable copies against both the original Attempt-01
   validators and the corrected validator.
6. Isolation receipts before and at publication; complete effective source
   index; effective manifest without self-digest.

## 4. QA-F01 … QA-F07 closure

| Finding | Correction | Verification |
| --- | --- | --- |
| QA-F01 validator/merge integrity | Rewrote validation and merge: mandatory shard/artifact presence, exact expected/completed sets, real matrix→evidence resolution, global evidence-ID and per-inventory canonical-ID uniqueness, OD-04 schema, anchor/digest verification, non-PASS preservation, recomputed denominators, actual exit status, non-zero on failure | `attempt-02/validation.json` (exit 0, 0 failures); negative controls reproduce 6 original defects, corrected validator rejects 10/10 malformed inputs and accepts the valid baseline |
| QA-F02 394 omitted PR comments | Stable `PCC-<comment_id>` IDs, anchors, content digests, cutoff disposition, API cross-check | 394/394 in `attempt-02/evidence.jsonl`; `CUTOFF-0001`; denominator `PR_conversation_comments = 394` |
| QA-F03 57 non-PASS rows | 57-row reconciliation separating historical outcome, present inventory verification, contractual non-applicability, evidence limitation and unresolved defect; original verdicts preserved | `attempt-02/matrices/non-pass-reconciliation.tsv`; 20 FAIL, 6 CI UNVERIFIED, 22 PR UNVERIFIED, 9 N/A; none converted to PASS |
| QA-F04 RECON representation | RECON is a first-class shard with manifest, coordination semantics, coverage, validation and identity; 7 shard records reconciled | `shards/RECON/attempt-02/shard-manifest.json`; manifest `shards` has 7 records |
| QA-F05 denominator semantics | Assigned IDs, completed IDs, auxiliary evidence, process evidence and total evidence rows reported separately and recomputed from records | `matrices/denominators.json`; `matrices/coverage.tsv`; 10017 assigned = 10017 completed, 29 auxiliary, 18 process, 10064 effective rows |
| QA-F06 missing inventories | Complete change-path/merge/rename/revert, WP/gate/edge/decision/test/active-writer/external inventories with unique canonical IDs | `attempt-02/inventories/*`; `inventory-summary.json` |
| QA-F07 cutoff reconstruction | Frozen-vs-present API cross-check, 8m22s window event analysis, PR merge timing, external-ref limitation, post-cutoff separation | `attempt-02/cutoff/reconstruction.md`; `EV-WP01-CUTOFF-0001..0004` |

### Negative controls (exact outcomes)

`attempt-02/negative-controls/results.json` and `transcript.txt` record the exact
commands, outputs and exit codes in disposable copies outside the repository.

| Control | Original validator/merge | Corrected validator |
| --- | --- | --- |
| VALID baseline | accepts (exit 0) | accepts (exit 0) |
| NC1 missing PR shard | silently skips PR, exit 0 | exit 1 |
| NC2 duplicate evidence IDs | CI ok, merge exit 0 | exit 1 |
| NC3 tautological dangling | CI ok with empty evidence, exit 0 | exit 1 |
| NC4 bogus matrix→evidence ref | CI ok, exit 0 | exit 1 |
| NC5 schema deficit | merge exit 0, validation_exit_code hardcoded 0 | exit 1 |
| NC6 zero-evidence shard | PR accepted with 0 evidence, exit 0 | exit 1 |
| Missing ID | rejects (control) | exit 1 |
| Conflicting canonical ID | not applicable | exit 1 |
| Invalid schema value | not applicable | exit 1 |
| Anchor digest mismatch | not applicable | exit 1 |

Summary: `original_defects_confirmed = 6`, `corrected_rejections = 10`,
`baseline_valid_accepted = true`.

## 5. Effective handoff contents

- `attempt-02/manifest.json` — effective manifest (no self-digest)
- `attempt-02/evidence.jsonl` — 412 Attempt-02 evidence rows
- `attempt-02/source-index.tsv` — 25 reused Attempt-01 sources + 52 new
  Attempt-02 artifacts
- `attempt-02/inventories/` — 13 inventory files and summary
- `attempt-02/matrices/` — coverage, denominators, non-PASS reconciliation,
  finding→correction→verification
- `attempt-02/delta-register.jsonl` — 6 deltas (1 BREAKING_CORRECTION on
  denominator semantics, 5 ADDITIVE_DELTA)
- `attempt-02/negative-controls/` — results and transcript
- `attempt-02/isolation/` — preparation and write-scope receipts
- `attempt-02/identity-reconciliation.json`
- `attempt-02/cutoff/reconstruction.md`
- `attempt-02/scripts/` — collectors, builders, corrected validator, corrected
  merge, control runner, isolation and source-index tools
- `shards/<id>/attempt-02/` — Attempt-02 shard manifests and the PRCONV data
- Preserved unchanged: all Attempt-01 artifacts and the failed QA receipt

Effective evidence: 9652 Attempt-01 rows + 412 Attempt-02 rows = 10064 rows.
Assigned criterion IDs: 3309 commits + 269 refs + 1843 PR records + 600 issue
records + 326 CI runs + 3276 doc paths + 394 PR conversation comments = 10017,
all completed; 29 auxiliary (LOC/EXC) and 18 process-evidence items reported
separately.

## 6. Limitations (separate from unresolved defects)

1. The ref snapshot is 8m22s after the cutoff; no earlier as-of-cutoff ref
   snapshot exists, so the window is materially consistent but not provably
   empty.
2. External repository refs and present-day collaborator permissions are not
   historical facts; external refs are `UNVERIFIED` and preserved for WP-10.
3. The original producer principal identity is recovered from an authorized
   local transcript, not a repository-committed statement.
4. Present-day API bodies/labels were not substituted for the frozen snapshot.

No unresolved audit defect remains after these reconstruction attempts. None of
these limitations is converted into a PASS claim.

## 7. Proposed self-assessment (not acceptance)

`PROPOSED_PASS_WITH_LIMITATIONS_PENDING_INDEPENDENT_QA`. The producer does not
claim independent acceptance or G01 admission. GC owns independent
re-verification and downstream admission.

## 8. STOP

No `attempt-02/qa-receipt.json` was created. No independent QA was performed. No
product code, SPEC/PLAN, CI/Ruleset, baseline or cutoff was changed. No WP-02 was
dispatched. Publication is a fast-forward push of the correction commit to
`audit/rea-2026-12`; no force-push.

## 9. Reproduction

```
python3 attempt-02/scripts/collect_raw.py
python3 attempt-02/scripts/build_inventories.py
python3 attempt-02/scripts/build_evidence.py
python3 attempt-02/scripts/run_controls.py
python3 attempt-02/scripts/isolation_check.py prepare
python3 attempt-02/scripts/finalize_metadata.py
python3 attempt-02/scripts/isolation_check.py write-scope
python3 attempt-02/scripts/build_source_index.py
python3 attempt-02/scripts/merge_effective.py .
```
