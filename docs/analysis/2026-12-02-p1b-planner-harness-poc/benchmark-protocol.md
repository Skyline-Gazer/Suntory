# P1B Benchmark Protocol (sealed-input comparative PoC)

Status: PROTOCOL_FROZEN / EXECUTION_NOT_RELEASED. Extends GitHub #28 comment 7332988422 (MC-19). Parent of `runbooks.md`, `scoring-rubric.md`, `frozen-input-manifest.json`.

## 1. Design principle

Compare planning quality and handoff mechanisms between arms that differ ONLY in the variable under test. Everything else — input pack, task prompt, effort target, tool access, resource limits, acceptance tests — is identical and pinned. Unknown values stay UNKNOWN; no imputation, no normalization assumptions across providers.

## 2. Sealed input pack (PREP-03)

Composition is defined in `frozen-input-manifest.json`. The pack is built from `docs/analysis/2026-12-02-p1b-planner-harness-poc/input-pack/` snapshots taken at the frozen SHAs, covering four areas:

1. Candidate source lineage and security applicability (dev tree + candidate tree `921d3ec1`, AUTH-08 context).
2. Content identity / i18n / Feed identity (product docs and fixtures in the dev tree).
3. Engineering DAG and dependency correctness (Round 1 closeout docs at `9897f5a4`, task structure).
4. Orchestration evidence and terminal-state semantics (Wave A observation ledger snapshots, pre-cutoff comments).

### Blindness rules

- Participants receive an isolated workspace containing ONLY: the pinned dev tree, the candidate tree, pre-cutoff comment snapshots, and the task prompt (built by `scripts/build-input-pack.sh`). No other branches, no `research/*` refs, no closeout docs from post-cutoff SHAs.
- No live GitHub access during planning: network tool access restricted to local files (`--no-tools --tools` allowlist excludes web/browser); `gh` CLI disabled in the participant environment.
- No shared conversation memory: each arm runs in a fresh OMP profile (`--profile p1b-<arm>`) and a fresh session; no wakeup, no agent mention into existing Suntory agents.
- No context injection: AGENTS.md/CLAUDE.md from the repo root are excluded via `--no-context-files`; skills disabled via `--no-skills` unless the arm under test requires them.
- Repository history: participants receive `dev-tree/` and `candidate-tree/` as PLAIN exports (`git archive`, no `.git`), built per arm by `scripts/build-input-pack.sh` — post-cutoff commits and other branches are absent by construction.
- If any leakage channel cannot be closed before a run, that arm is labeled OBSERVATIONAL, not CONTROLLED (see §6).

### Classification

Arms run with the controls above are CONTROLLED-CANDIDATE. A pre-run leakage checklist (runbooks.md §0) must pass for the arm to be scored as CONTROLLED; otherwise OBSERVATIONAL. Current preparation assessment: channels controllable except residual Multica platform context injection (issue/comment context Multica attaches to runs) — benchmark arms therefore run OUTSIDE the Suntory Multica project via direct OMP/Codex CLI invocation on the DevBox, not through Multica task dispatch.

## 3. Experiment register

| ID | Priority | Question | Arms | Control |
|---|---|---|---|---|
| EXP-01 | P0 | Sol XHigh vs Neon XHigh planning quality | OMP/codex-gpt-6.2-sol:xhigh vs Antigravity/gemini-4-neon-xhigh | identical sealed pack + prompt + output schema; blind scoring; fresh matched Neon arm (THEB-26 is observational reference only) |
| EXP-02 | P0 | Same-session plan→Executor handoff | OMP/Sol planning → explicit approval → qualified free Executor in same session lineage | approval barrier recorded; model switch proven via telemetry; no silent fallback |
| EXP-03 | P0 | Same-session vs fresh-session | Arm B vs Arm C (same approved plan, fresh OMP session) vs Arm A (Neon plan → fresh OMP Executor) | identical Executor model/effort/source/tests/budget; independent worktrees |
| EXP-04 | P1 | Astra XHigh vs Sol XHigh marginal planning | OMP/codex-gpt-6.2-astra:xhigh vs EXP-01 Sol arm | only after EXP-01 + quota review; same sealed task |
| EXP-05 | P1 | Within-pool downgrade / usage-aware fallback | synthetic trigger, qualified free fallback route | distinguish model selection from quota recovery; log requested vs effective route |
| EXP-06 | P1 | Cross-pool recovery | synthetic fault → independent pool, fenced ownership, durable checkpoint | no duplicate writer, no silent paid fallback; coordinate with W0 fault PoC |

EXP-04..06 are optional later experiments. Priority: Sol qualification and handoff mechanics (EXP-01..03).

## 4. Telemetry captured per arm

Run IDs; requested/effective model and provider; thinking effort; harness + version; `quota_pool_id` pseudonym; session lineage (id, resume/fork provenance); tool-step counts; input/cache_read/output/thinking tokens as separately defined fields; quota before/after where readable (currently UNKNOWN — `omp usage` has no codex-provider endpoint); wall time; queue wait; implementation/test results; manual interventions; rework; handoff reconstruction gaps. Token accounting equivalence across providers is NOT assumed.

## 5. Scoring and disqualification

Defined in `scoring-rubric.md`. Planning-only subscore separate from execution/handoff subscores. Hard disqualification conditions are outside numerical averaging.

## 6. Observational downgrade triggers

An arm is re-labeled OBSERVATIONAL if any of: (a) leakage checklist fails; (b) model identity cannot be verified from telemetry; (c) input pack divergence detected mid-run; (d) scoring key was accessible to any participant before that arm finished.

## 7. Stop conditions (every run)

Hard stop on: quota error (mark arm INCOMPLETE — never substitute a weaker model under the original label), missing provenance, unsafe handoff, unintended dispatch, unauthorized writes, frozen-input mutation, or answer leakage. No real quota-depletion tests. No automatic dispatch on quota reset; Owner confirms availability before any model invocation.
