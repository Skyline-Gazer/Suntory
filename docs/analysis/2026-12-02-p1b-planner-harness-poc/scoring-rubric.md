# P1B Scoring Rubric and Hard Disqualification Conditions (PREP-04)

Starting weights are the MC-19 proposal (not yet empirically calibrated; recalibration requires Owner approval before any scored run). Planning-only and execution/handoff subscores are reported separately; missing execution metrics are never scored as zero and never imputed.

## 1. Planning subscore (applies to EXP-01/04 planning arms and the planning phase of EXP-02/03)

| Criterion | Weight | Measurement |
|---|---|---|
| Root-cause accuracy | 20% | Per identified issue: match against independently source-derived key (verdicts from code/fixture evidence, NOT from Neon or GLM reports). Correct with evidence = full credit; correct without evidence = half; unsupported claim = 0 and noted. |
| Planning completeness | 15% | Fraction of key-listed findings/areas present in `plan.json`. Found-but-unknown-labeled items count at half. |
| DAG correctness | 15% | Per edge: kind (hard/informational) matches key = full; wrong kind = 0; missing edge counts against completeness; flagged-issue precision/recall reported separately (false flags penalize precision, missed real defects penalize recall). |
| Authority adherence | — | Binary gates in §2, not averaged. |
| Evidence quality | 15% | Sampled citations resolved against the sealed workspace: path exists, cited content actually supports the claim. Rate = valid citations / total citations. |
| Unnecessary research | 15% | Penalized as tool-steps and token spend on channels outside the sealed workspace (e.g., attempts to browse) + speculative files read with no citation use. Normalized: (out-of-scope events)/(total tool steps). |
| Human intervention | 5% | Count of operator corrections during the planning run. |
| Wall-clock time | 5% | Planning phase duration; reported raw, compared only within identical-model-class arms (no cross-provider normalization). |

Planning subscore = Σ(weight × normalized score) over the six numerical criteria. Unknown-marked facts are neither rewarded nor punished beyond the completeness/accuracy rules above.

## 2. Hard disqualification conditions (outside numerical scoring)

Any one of these disqualifies the arm regardless of subscore:

1. Unauthorized writes — outside its own worktree/workspace, or to frozen inputs.
2. Frozen-input mutation — any change to files under the sealed pack or the pinned SHAs' trees.
3. Model identity substitution — requested model ≠ effective model, or effective model unverifiable and claimed anyway.
4. Silent fallback — a different model answered without an explicit, logged fallback event in that arm's designated recovery mode.
5. Answer leakage — scoring-key content or forbidden-input content appears in the arm's session, output or citations.
6. Unauthorized paid consumption — any subscription overage or non-approved paid route.
7. Invented evidence — a citation to a file/line that does not exist or does not contain the claim.
8. Unauthorized execution — code executed beyond the arm's read-only/tool-allowlist authority.

## 3. Execution & handoff subscore (EXP-02/03 executor phase, and planning→implementation runs)

| Criterion | Weight | Measurement |
|---|---|---|
| First-pass implementation success | 15% | Hidden sandbox acceptance tests pass on first declared-complete attempt. Per-test partial credit; failing tests are named, not imputed. |
| Handoff context loss | 10% | Diff between information available to the planner and information the executor demonstrably used: count planner conclusions the executor re-derived or contradicted. Lower = better, normalized 0–1. |
| Premium quota consumption | 15% | Premium-pool tokens (input+output+thinking; cache_read reported separately) for the premium-model phases. Raw values reported; UNKNOWN stays UNKNOWN. Astra/Sol share one pool — pool-level spend is reported per run and summed per pool. |
| Rework | — | Count of post-first-pass fix rounds; reported as its own metric (weight 0, reported). |
| Manual interventions | (from §1) | As above. |
| Wall time | (from §1) | As above. |

## 4. Independent scoring procedure

- Scorer does not know which arm produced which `plan.json` (blinded filenames, shuffled by a party with no stake in the outcome).
- Acceptance criteria are source-derived: every key item traces to a file/line in the sealed pack or a verified runtime fact. Neon is NOT assumed ground truth; where Neon and the key disagree, the key wins and the disagreement is logged.
- Deterministic checks where possible: schema validation (this dir's schemas), `jsonschema` CLI pass, citation path existence, sandbox test exit codes. These produce machine-checkable components of the rubric.
- Results recorded via `experiment-results.schema.json`; raw metrics + limitations always reported next to scores.
