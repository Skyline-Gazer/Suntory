# REA-WP-03 Attempt-02 — Audit-02 remediation (GC-VER-01..10)

## Remediation scope

Corrects Attempt-01 producer `afd0fb1c` / tip `7b2e7ad` defects while leaving Attempt-01 artifacts immutable. Attempt-02 uses exact git-blob manifest digests, honest `verification_status` mix, verbatim `claim_quote` text, resolvable `evidence_commit_sha` + file paths with numeric/`jsonl-*` line ranges, extended `validate_handoff.py` with negative controls, and OD-08-complete manifest inventory.

## Verification status (Attempt-01 → Attempt-02)

| Status | Attempt-01 | Attempt-02 |
| --- | ---: | ---: |
| VERIFIED | 302 | 93 |
| UNVERIFIED | 1 | 210 |
| UNSUPPORTED / CONTRADICTED | 0 | 0 |

Families with zero `NO_FINDING` dispositions: none — 225 rows carry `OPEN-*`, `UNVERIFIED-*`, or related dispositions. Product/runtime/PoC-fidelity criteria remain **UNVERIFIED** per OD-02; static register and Owner-authority anchors are **VERIFIED** where quoted.

## Denominator arithmetic (GC-VER-09)

Disjoint merged coverage = **303** stable IDs across six shards. Family metrics in `registers/expected-ids.json` sum to **334** because **SP-CANONICAL (12)** overlaps **SP-REGISTER (16)** on SP-01..12 and **ICR-OD inventory (17)** is contained in **P2-OD-ICR-REGISTER (25)**; see `denominator_arithmetic` block for the equation and overlap notes.

## Effective authority

`ICR-OD-10` effective Owner option **D** remains anchored to `#15` comment `7468573713` (not superseded experiment B).

## Validator / TDD

Artifact digests in `manifest.json` are refreshed with `scripts/refresh_manifest_digests.py` over the git index (`--staged` before producer commit E) or committed tree (`--git-commit`); `validate_handoff.py --git-commit` never hashes the working tree.

`validation/tdd-capture.txt` (regenerated via `scripts/capture_tdd.py`) records RED — Attempt-02 validator against Attempt-01 tip `7b2e7ad` (38 failure entries, including `artifact_digest_committed_blob` and path/status checks); GREEN on producer E; 17 negative controls via `run_controls.py` (including `nc_artifact_digest_committed_blob` on committed blobs); positive control pass.

| Script | TDD class |
| --- | --- |
| `validate_handoff.py` | **DEMONSTRATED_TDD** |
| `run_controls.py` | **DEMONSTRATED_TDD** |
| `refresh_manifest_digests.py` | **NOT_VERIFIED_ORDER** (post-commit digest helper; behavior covered by `artifact_digest_committed_blob`) |
| `merge_shards.py`, `run_shard.py`, `build_register.py`, `write_handoff_commit.py`, `git_anchor.py` | **NOT_VERIFIED_ORDER** |

## QA

`attempt-02/qa-receipt.json` is reserved for Independent QA.