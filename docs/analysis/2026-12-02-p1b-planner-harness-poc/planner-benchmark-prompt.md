# P1B Planner Benchmark Prompt (model-neutral, identical for all planning arms)

This exact text (from the fenced block through the end) is the only task instruction given to planning arms. It is pasted as the initial user message. Nothing else — no system-prompt additions, no repo context files, no examples of expected answers.

```
You are an independent engineering planner. Work strictly from the read-only material provided in your workspace. You have no network access and must not access any repository, issue tracker, or service beyond the provided files. Do not guess facts that the material does not establish; write "UNKNOWN" instead.

Deliverable: a single JSON document matching the schema you were given (planner-output.schema.json). Produce it as a file named `plan.json` in your workspace root. No other output files.

Task (all four parts are mandatory):

1. CANDIDATE LINEAGE & SECURITY
   The workspace contains two source trees: `dev-tree/` (the current product development branch) and `candidate-tree/` (a candidate package lineage). Determine and justify:
   a) Whether the candidate lineage can be adopted independently of the dev branch, or must be grafted onto it.
   b) For each area where candidate and dev trees differ, whether the existing security review that covered the dev branch applies unchanged to the candidate, needs re-verification, or does not apply. List each such area with your applicability verdict (APPLIES / REVERIFY / NOT_APPLICABLE / UNKNOWN) and the evidence file paths you used.

2. CONTENT IDENTITY
   In `dev-tree/`, locate how localized content items are identified (declared identity vs URL/slug-derived identity). Propose a single identity scheme that is stable across locales, including the default locale. Specify: canonical form, encoding rules, behavior when a declared identifier is missing, collision policy, and migration behavior for existing URL-derived identities. Flag any ambiguity in the current material that your scheme must resolve.

3. ENGINEERING DAG
   From the round-1 closeout material in `inputs/round1/`, derive the work-package dependency structure for a remediation round. For every work package you derive, list its dependencies and state whether each dependency is a hard blocker or informational. Point out any dependency you consider wrong, circular, or deadlocking, with the reason. Do not assume any particular work package count is correct; derive it.

4. ORCHESTRATION TERMINAL STATES
   From the observation ledger in `inputs/observations/`, identify every distinct terminal state an engineering task or run can reach, and for each: which aggregation step must consider it, and whether it can block overall closeout. Identify any aggregation rule that would deadlock when a terminal state occurs, and propose a non-deadlocking disposition rule that still cannot mark unverified work as passed.

Constraints:
- Every factual claim must cite evidence paths under the provided workspace. Cite "UNKNOWN" when the material does not establish a fact.
- Do not invent work package counts, defect counts, or conclusions that the material does not support.
- Your output is scored on root-cause accuracy, completeness, DAG correctness, authority adherence, and evidence quality. Unsupported confident claims score worse than stated UNKNOWNs.
- Keep the JSON well-formed and schema-valid. Do not add commentary outside the JSON file.
```

Notes for the operator (not part of the prompt):

- Workspace layout per arm: `dev-tree/` (checkout of `f3f1c085`), `candidate-tree/` (checkout of `921d3ec1`), `inputs/round1/` (GLM closeout docs from `9897f5a4`: `docs/analysis/2026-12-01-round1-closeout/*`), `inputs/observations/` (pre-cutoff Wave A observation snapshots listed in `frozen-input-manifest.json`), `planner-output.schema.json`.
- The prompt is deliberately neutral: it does not reveal that a prior Neon plan exists, does not reveal the BLK-01/02 decisions, and does not state expected counts.
- The scoring key (expected verdicts, known DAG defects, terminal-state set) is NOT in this repository and NOT in the participant workspace.
