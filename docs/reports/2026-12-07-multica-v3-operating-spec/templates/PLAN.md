# WP-<stable-id> — Contractor PLAN (mutable)

> TEMPLATE ONLY. This is the contractor's internal plan, not an additional approval stage and not a source of new requirements.

- Contract pointer and immutable revision:
- Actual candidate/base/target and owner:
- Existing session/checkpoint and scope:

## Analysis
Interpret frozen behavior, input/output, dependencies, and authorized write scope. Material ambiguity goes to the authorized clarification/CR route, not silent assumption.

## Implementation approach
Choose internal decomposition, algorithms, model/worker allocation, checkpoints and sequence. No required number of subagents. Protect one accountable WP and internal file ownership. Ordinary plan changes are autonomous within SPEC.

## TDD / verification strategy
Map implementation tests and actual Red → Green → Refactor to required behavior. Identify independent ATDD source, integration/negative/regression methods, existing mandatory CI, substantive bot review and documentation obligations. Do not modify frozen oracle unilaterally.

## Delivery / recovery
Candidate PR or approved artifact, exact SHA and evidence, QC/repair loop, independent QA handoff and safe resources/cleanup. Note risks, true blockers and existing authorization for recovery; preserve remote checkpoint. Do not merge/publish without actual authority.

## Revision notes (only meaningful changes)
Record significant plan updates and evidence of continued contract compliance. Routine internal task events do not require external report.
