# REA-WP-03 Attempt-02 — Audit-02 remediation (GC-VER-01..10)

## Remediation scope

Corrects Attempt-01 producer `afd0fb1c` / tip `7b2e7ad` defects while leaving Attempt-01 artifacts immutable. Attempt-02 uses exact git-blob manifest digests, honest `verification_status` mix, verbatim `claim_quote` text, resolvable `evidence_commit_sha` + file paths with numeric/`jsonl-*` line ranges, extended `validate_handoff.py` with negative controls, and OD-08-complete manifest inventory.

`jsonl-N-M` line ranges name **1-based inclusive JSONL record numbers** (one JSON value per non-empty line). `anchor_quote_in_range` searches the decoded record bodies (e.g. GitHub comment `body`) for `evidence_anchor_quote`; `claim_quote_in_range` applies the same whitespace-normalised 60-character prefix rule to `claim_quote` on `jsonl-*` rows; non-`.jsonl` paths or out-of-range indices fail the row.

`frozen-wp01-cutoff` is the sentinel `evidence_commit_sha` for rows anchored in `docs/audit/retrospective-2026-12/wp-01/attempt-02/raw/api-issue-comments.jsonl` as delivered at REA-WP-01 handoff commit `c6065984489456d3901028f0a256385adc7509c7` (the only commit touching that path). With `validate_handoff.py --git-commit`, `frozen_wp01_blob_unchanged` requires the producer-commit blob to match that pin; anchor, claim, and `source_ref_matches_record` reads use the producer-commit blob, not the working tree. For `jsonl-*` rows, `source_ref` must equal the cited record’s GitHub `html_url` (derived by `scripts/sync_jsonl_source_refs.py`).

## Verification status (Attempt-01 → Attempt-02)

| Status | Attempt-01 | Attempt-02 |
| --- | ---: | ---: |
| VERIFIED | 302 | 93 |
| UNVERIFIED | 1 | 210 |
| UNSUPPORTED / CONTRADICTED | 0 | 0 |

Families with zero `NO_FINDING` dispositions: none — **226** rows carry `OPEN-*`, `UNVERIFIED-*`, or related dispositions (matches `manifest.json` `disposition_counts` excluding `NO_FINDING`: 143+39+13+12+7+6+6). Product/runtime/PoC-fidelity criteria remain **UNVERIFIED** per OD-02; static register and Owner-authority anchors are **VERIFIED** where quoted.

## Denominator arithmetic (GC-VER-09)

Disjoint merged coverage = **303** stable IDs across six shards. Family metrics in `registers/expected-ids.json` sum to **334** because **SP-CANONICAL (12)** overlaps **SP-REGISTER (16)** on SP-01..12 and **ICR-OD inventory (17)** is contained in **P2-OD-ICR-REGISTER (25)**; see `denominator_arithmetic` block for the equation and overlap notes.

## Effective authority

`ICR-OD-10` effective Owner option **D** remains anchored to `#15` comment `7468573713` (not superseded experiment B).

## Validator / TDD

Artifact digests in `manifest.json` are refreshed with `scripts/refresh_manifest_digests.py` over the git index (`--staged` before producer commit E) or committed tree (`--git-commit`); `validate_handoff.py --git-commit` never hashes the working tree.

`validation/tdd-capture.txt` is generated only by `python3 docs/audit/retrospective-2026-12/wp-03/attempt-02/scripts/capture_tdd.py` on a clean tree at the producer output commit (the script runs `run_controls.py` first, so the transcript embeds `controls-results.json`); two successive runs must be byte-identical to the committed file. `validate_handoff.py` check `tdd_capture_byte_reproducible` regenerates with the same command (only `WP03_SKIP_TDD_GUARD=1` to avoid recursion) and compares to the committed capture. `validation/controls-results.json` is written only by `scripts/run_controls.py`; two successive runs on a clean tree at producer must match the committed JSON byte-for-byte. `validation/remediation-12-source-ref-report.txt` is stdout captured from `python3 docs/audit/retrospective-2026-12/wp-03/attempt-02/scripts/sync_jsonl_source_refs.py --dry-run` (first line records the command); two successive runs at the producer commit must match the committed file byte-for-byte. The capture records RED — Attempt-02 validator against wp-03 tree at Attempt-01 tip `7b2e7ad` (**38** named failures, order-stable with validator at `ab8c1c917`; stale hand-edited transcript at Q did not reproduce because later checks crashed on legacy `output_digest_sha256` strings); GREEN `validate_handoff.py --git-commit` on the current producer output commit; **29** negative controls via `run_controls.py` (including `nc_manifest_unlisted_handoff_file`, `nc_source_ref_matches_record`, `nc_frozen_wp01_blob_unchanged`, `nc_claim_quote_in_range`, and committed-blob digest controls); positive control pass. `manifest_artifact_inventory` requires every git-tracked handoff file except the four documented exclusions (`manifest.json`, `handoff-commit.json`, `qa-receipt.json`, `validation.json`) to appear in `manifest.json` `artifacts`.

| Script | Evidence class |
| --- | --- |
| `validate_handoff.py` | **RETROSPECTIVE_REGRESSION** — RED vs Attempt-01 @ `7b2e7ad` demonstrated after digest-reconciliation and fail-closed checks were added; not test-first at initial implementation. |
| `run_controls.py` | **RETROSPECTIVE_REGRESSION** — negative controls extended incrementally; count **29** at remediation 13 (adds `nc_manifest_unlisted_handoff_file` for manifest tree parity). |
| `sync_jsonl_source_refs.py` | **NOT_VERIFIED_ORDER** — idempotent data-fix generator for `jsonl-*` `source_ref`; a second `--dry-run` at the producer reports `rows_updated: 0`. |
| `capture_tdd.py` | **DEMONSTRATED_TDD** at remediation — RED `nc_subagent_execution_schema` observed before fail-closed fix; transcript regenerated by script only. |
| `refresh_manifest_digests.py` | **NOT_VERIFIED_ORDER** (post-commit digest helper; behavior covered by `artifact_digest_committed_blob`) |
| `merge_shards.py`, `run_shard.py`, `build_register.py`, `write_handoff_commit.py`, `git_anchor.py` | **NOT_VERIFIED_ORDER** |

## QA

`attempt-02/qa-receipt.json` is reserved for Independent QA.