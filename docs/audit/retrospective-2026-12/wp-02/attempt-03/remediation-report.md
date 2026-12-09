# REA-WP-02 Attempt-03 remediation report (R1–R8)

## R1 — Fixture definitions

- **Artifact:** `fixtures/fixture-register.jsonl`, `fixtures/fixture-to-features.tsv`
- **Check:** `python3 scripts/validate_handoff.py` → `fixtures_present`
- **Count:** 6 fixture records with explicit feature mapping

## R2 — Observable baseline contracts

- **Artifact:** `matrices/03-observable-contracts.tsv`
- **Check:** validator → `observable_contracts_count` (82 rows)
- **Count:** 82 IDs with precondition, action, expected observable, tolerance, and source

## R3 — Runtime evidence or blockers

- **Artifact:** `matrices/05-runtime-classification.tsv`, `runtime/build-log-summary.json`, `runtime/reuse-register.json`
- **Check:** validator → `runtime_classifications`; no empty `runtime_class` cells
- **Counts:** RUNTIME_OBSERVED=5 (F-13,F-68,F-74,F-75,F-76, dist REUSED); STATIC_CONTRACT_ONLY=77; RUNTIME_BLOCKED=0

## R4 — Meaningful source anchors

- **Artifact:** `matrices/02-baseline-anchors.tsv`, `evidence.jsonl`
- **Check:** validator → `anchor_one_row_per_id`, `observed_not_line_count`, no `firefly_path=src`
- **Counts:** 82 primary anchor rows; F-66 motion dimensions in observable + observed fields; F-81 anchors `.github/workflows/build.yml`

## R5 — Discovery completeness

- **Artifact:** `scripts/discovered_behavior_check.py`, `runtime/discovered-behavior-check.json`, `delta-register.jsonl`
- **Check:** revision fail-closed; `EV-WP02-META-A03-0001` in `evidence.jsonl`; validator `discovery_check` and `delta_evidence_resolves`
- **Domains:** 10 Audit-01 domains enumerated with counts; conclusion computed `NO_ADDITIVE_STABLE_IDS`

## R6 — Evidence integrity and validator

- **Artifact:** `scripts/validate_handoff.py`, `runtime/negative-controls.json`
- **Check:** `run_negative_controls.py` (untampered exit 0; tamper cases nonzero)

## R7 — F-73 and F-81 documentation anchors

- **F-73:** `matrices/03-observable-contracts.tsv` row F-73 — no migration guide in pinned tree (finding recorded)
- **F-81:** row F-81 — `scripts/check-doc-links.mjs` absent; CI contract anchored to `build.yml`

## R8 — Reuse with substantiation

- **Artifact:** `runtime/reuse-register.json`
- **Items:** Firefly `dist/` tree reused (same SHA, lockfile digest, applicability re-verified)

## Residue finding

- **Artifact:** `evidence/residue/` — Attempt-02 `manifest.json` digest drift at contractor intake (see `RESIDUE-NOTE.md`)

## Model / harness

- **Artifact:** `runtime/runtime-facts.json`

## Preflight

- **Artifact:** `runtime/preflight-disk.json`