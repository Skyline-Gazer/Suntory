# REA-WP-02 Attempt-02 — Contractor remediation report

Attempt-01 artifacts under `docs/audit/retrospective-2026-12/wp-02/` and rejected QA receipt commit `51d088fcc3dec8c87eda8b279c9058b78dfaa02e` were **not modified**. All Attempt-02 deliverables live under `attempt-02/`.

## Defect remediation (D1–D9)

| ID | Remedy | Verification |
| --- | --- | --- |
| D1 | `build_manifest.py` hashes every artifact from committed bytes; manifest rebuilt after each content change. Post-commit verification: `git cat-file blob <commitA>:docs/audit/.../manifest.json` digest cross-check recorded in `runtime/validation.json` when QA runs `--git-commit`. | `validate_handoff.py` manifest digest/bytes checks; pre-commit `validate_handoff.py` exit 0. |
| D2 | `manifest.json` carries `output_commit_ref: handoff-commit.json` only; sibling `handoff-commit.json` added in commit B with `producer_output_commit`, `manifest_sha256`, `evidence_sha256`, parent relationship. | `git rev-parse B^` must equal producer commit A; no commit hash inside commit A tree files. |
| D3 | `scripts/reanchor_evidence.py` re-anchored 82 rows using pinned Firefly `5de25c40` with exact `path` + `line_range`; 0/82 empty line_range after remediation (`runtime/reanchor-summary.json`). | Validator `od04_line_range` + manual spot reads on Firefly tree. |
| D4 | F-34 primary anchor `src/utils/crypto-utils.ts` `1-47`; `observed` shows crypto import snippet; `BASELINE_PRESENT_TRIM_REMOVE` retained; `matrices/02-baseline-anchors.tsv` regenerated. | Grep EV-WP02-SECURITY-0061 in `evidence.jsonl`; matrix row F-34/crypto-utils. |
| D5 | `scripts/validate_handoff.py` checks digests, OD-04 schema, uniqueness, register alignment, shard merge equality, coverage, delta register; `run_negative_controls.py` tamper/truncate/dup/missing/coverage cases exit non-zero. | `runtime/negative-controls.json` (`untampered_exit_0: true`). |
| D6 | `isolation/attestation.json`: exclusive scratch `attempt-02-contractor`, TMPDIR policy; Attempt-01 build reused (no new build claimed). | Paths and reuse reference to Attempt-01 `build-log-summary.json`. |
| D7 | `scripts/discovered_behavior_check.py` bounded config inventory vs 82 register; `delta-register.jsonl` entry `CLOSED_NO_ADDITIONS` with log `runtime/discovered-behavior-check.json`. | Delta status substantive (method, scope, conclusion). |
| D8 | `manifest.json`: `attempt: 2`, supersedes Attempt-01 producer + rejected receipt SHAs, G01 receipt digest, shards, coverage counts, `qa_receipt_path` for attempt-02 QA only. | Schema fields present; self-exclusion note. |
| D9 | This report; remediation evidence paths above. | Independent QA receipt not authored by contractor. |

## Evidence row disposition vs Attempt-01

- **Reused unchanged (path/range/observed):** 3 rows (`runtime/reanchor-summary.json` `reused_unchanged`).
- **Re-anchored or corrected:** 79 rows (including F-34 and former empty `line_range` rows).
- **Reclassified:** 0 product verdict demotions; static disposition notes updated where anchors improved.
- Attempt-01 `evidence_id` values preserved.

## Validator and negative controls

```text
python3 scripts/validate_handoff.py --write-validation  → exit 0
python3 scripts/run_negative_controls.py               → exit 0, runtime/negative-controls.json
```

## Isolation

- Scratch: `/home/ian/workspace/rea/rea-wp-02-scratch/attempt-02-contractor`
- Firefly pin (read-only): `/home/ian/workspace/rea/rea-wp-02-scratch/rea-wp-02-test-firefly` @ `5de25c40`
- Build evidence: reused from Attempt-01 producer `13ce9ed3` (`runtime/build-log-summary.json`)

## Session / harness

`runtime/runtime-facts.json` records Cursor harness and `composer-2.5` dispatch binding.

## Limitations

Runtime/browser criteria for motion (F-66) and general UI remain partitioned to REA-WP-08/09; Attempt-02 supplies static anchors and explicit `BASELINE_STATIC_CONTRACT` for F-66 only.