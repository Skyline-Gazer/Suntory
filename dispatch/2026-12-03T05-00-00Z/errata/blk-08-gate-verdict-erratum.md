# Erratum E-R2-007 — BLK-08 Gate Verdict value domain gains NOT_APPLICABLE (Owner supplemental decision)

- **Schema**: `suntory.errata.blk08-gate-verdict/v1.1`
- **Version**: 1.1 (2026-12-03, Epoch 3 of the Frozen Contract Pack)
- **Authority**: GH #15 comment 7367463777 (Owner supplemental decisions, item 1: "BLK-08 Gate Verdict domain: include NOT_APPLICABLE"), executed under L1 W0 bootstrap GH #15 comment 7350373665
- **Supersedes**: the `Gate Verdict` value domain as written in `05-governance-and-recovery-contracts.md` §2.2 (`PENDING`, `PASS`, `FAIL`, `NOT_VERIFIED`); non-overwriting — the frozen governance contract text is not modified, this erratum extends the value domain versioned.
- **Alignment**: the frozen DAG `state_model.product_gate_verdicts` (`02-corrected-execution-dag.json`) and governance §3.1 (`product_gate_verdict`) already include `NOT_APPLICABLE`; this erratum reconciles §2.2 (the Multica `Gate Verdict` select) with them. The Owner/admin sandbox property creation (comment 7367463777 item 3, select definition `ee31a73a-…`) already reflects the extended domain.

## 1. Extended value domain

`Gate Verdict` (BLK-08 structured property) accepts:

```
PENDING | PASS | FAIL | NOT_VERIFIED | NOT_APPLICABLE
```

`BLOCKED_QUOTA` remains prohibited inside `Gate Verdict` (quota/recovery is
`Recovery State`'s concern; exhausted recovery sets `Recovery State =
EXHAUSTED` and `Gate Verdict = NOT_VERIFIED`).

## 2. NOT_APPLICABLE usage rules (fail-closed)

1. `NOT_APPLICABLE` is valid ONLY when the gate genuinely does not apply to
   the work package — e.g. the gate is predicated on a conditional path that
   deterministically resolved `NOT_RUN_CONDITIONAL` with an explicit
   `not_run_reason_code`, or the gated artifact/surface does not exist in the
   work package's scope. The reason MUST be recorded (issue metadata or
   evidence comment) at the moment the verdict is set.
2. `NOT_APPLICABLE` is NEVER a substitute for `FAIL` or `NOT_VERIFIED`: a gate
   that applies but has missing/rejected/unavailable evidence stays
   `NOT_VERIFIED` (or `FAIL`); a gate that applies and ran with failing
   controls is `FAIL`.
3. `NOT_APPLICABLE` NEVER releases an applicable gate: it contributes no PASS
   credit; consolidation rules that count PASS gates are unaffected, and the
   DAG invariants (`no_pass_without_accepted_evidence`,
   `no_digest_inheritance`, non-deadlocking consolidation) are unchanged.
4. `PASS` semantics unchanged: strictly invalid unless
   `execution_disposition == TERMINAL_COMPLETE` AND
   `evidence_acceptance == ACCEPTED` AND candidate identity matches the
   frozen target digest.
5. Recovery separation unchanged: `Gate Verdict` remains strictly decoupled
   from `execution_disposition`, `evidence_acceptance`, and `Recovery State`
   (governance §3.1 four orthogonal dimensions + candidate identity).

## 3. Machine-readable domain

`contract-manifest.json` `gate_verdict_domain` records the frozen DAG state
model, the §3.1 domain, the pre-erratum §2.2 domain, the added value, and the
prohibited value. B2-W0-GM-POC (sandbox qualification of the five structured
properties) and B2-W7-CONSOLIDATE align to the extended domain; no historical
task or frozen contract text is mutated.
