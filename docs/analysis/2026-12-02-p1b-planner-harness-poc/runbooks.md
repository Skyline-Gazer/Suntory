# P1B Experiment Runbooks (EXP-01..EXP-06)

All commands are version-compatible with installed OMP 19.4.0 / Codex CLI 0.172.0 / Multica 0.13.0 and are DOCUMENTED BUT UNEXECUTED. Release prerequisites: §0 checklist passes, Owner confirms quota reset + model availability + no-overage config, and explicit Owner release per experiment. Hard boundaries from benchmark-protocol.md §7 apply to every run.

## §0 Pre-run leakage checklist (every arm)

1. Participant workspace contains only: `dev-tree/`, `candidate-tree/`, `inputs/round1/`, `inputs/observations/`, `planner-output.schema.json`, the prompt. `find <ws> -name '*.jsonl' -o -name 'SHA256SUMS' -o -name 'scoring*'` returns nothing outside expected files.
2. Participant trees carry no VCS metadata: `test ! -d <ws>/dev-tree/.git && test ! -d <ws>/candidate-tree/.git` (plain `git archive` exports; no `research/*` refs can exist).
3. Tool allowlist excludes web/browser/gh; profile is fresh: `--profile p1b-<arm> --no-skills --no-rules --no-context-files`.
4. Scoring key absent from workspace and from the arm's storage.
5. Telemetry capture active (log file for the run). Any failure → arm labeled OBSERVATIONAL or aborted.

## EXP-01 — Sol vs Neon planning quality (P0)

Prerequisites: quota reset confirmed; `codex/gpt-6.2-sol` accepts effort via OAuth route (runtime qualification, see blockers #B3); fresh Neon arm runner available (Antigravity CLI 1.5.21 observed on DevBox).

Sol arm (unexecuted):
```bash
WS=<abs workspace per §0>
omp --profile p1b-sol --config overlays/benchmark-mode.yml \
    --model codex/gpt-6.2-sol --thinking xhigh \
    --no-context-files --no-skills --no-rules \
    --no-tools --tools read,glob,grep,write \
    --session-dir "$WS/.p1b-sessions" --max-time 60m --no-title \
    -p "$(cat planner-benchmark-prompt.md)" 2>&1 | tee evidence/sol-run.log
```
Neon arm: identical workspace, identical prompt, run through the approved Antigravity/Neon route (`gemini-4-neon-xhigh`); commands per the route's own CLI, documented then. Stop condition: quota error → INCOMPLETE; never substitute.

## EXP-02 — Same-session handoff (P0)

Prerequisite: handoff mechanics qualification (blockers #B2). Two paths in handoff-sandbox-spec.md §3; default = direct OMP path:
```bash
WS=<sandbox workspace>
omp --profile p1b-exec-b --config overlays/handoff-mode.yml \
    --model codex/gpt-6.2-sol --thinking xhigh \
    --session-dir "$WS/.p1b-sessions" --no-context-files \
    --no-tools --tools read,glob,grep,write,edit,bash --max-time 90m
# phase 1: planning on sandbox task; SAVE plan; OPERATOR RECORDS APPROVAL
# phase 2, same session, after approval: switch model to qualified free Executor
# evidence: session id, omp session lease --json, per-phase telemetry
```

## EXP-03 — Same-session vs fresh-session (P0)
Arm C (fresh session, same approved plan):
```bash
git init "$WS/arm-c" && cp -r <repo>/docs/analysis/2026-12-02-p1b-planner-harness-poc/sandbox/* "$WS/arm-c/"  # fresh repo per arm from the sandbox snapshot
omp --profile p1b-exec-c --config overlays/handoff-mode.yml \
    --model <same executor model> --thinking <same level> \
    --session-dir "$WS/arm-c/.p1b-sessions" \
    --no-tools --tools read,glob,grep,write,edit,bash --max-time 90m \
    -p "Implement the approved plan at plan.md. Requirements: sandbox/README.md"
```
Arm A (cross-harness): Neon plan → fresh OMP Executor, identical executor flags. Acceptance: `sandbox/run-tests.sh` + hidden tests (held by scorer).

## EXP-04 — Astra vs Sol marginal planning (P1)

Only after EXP-01 and quota review. Sol arm command reused with `--model codex/gpt-6.2-astra` (272K context — verify prompt fits; Sol 6.2 is 500K).

## EXP-05 — Within-pool downgrade & usage-aware fallback (P1)

Synthetic trigger only: same sealed task, benchmark overlay with `retry.modelFallback` left ON and `retry.usageAwareFallback=true` in a SEPARATE overlay (not benchmark-mode.yml), logging requested vs effective route. Distinguishes model selection from actual quota recovery; no real quota depletion.

## EXP-06 — Cross-pool recovery (P1)

Synthetic fault injection (e.g., revoked-profile error) on a fenced sandbox run; recovery per recovery-mode-proposal.md; coordinate with W0 fault PoC; do not duplicate. No duplicate writer; stale-writer rejection verified by branch SHA comparison.

## Release prerequisites (all)

1. Blockers-and-release-checklist items B1–B6 resolved or explicitly waived by Owner.
2. §0 checklist passes for the arm.
3. Owner explicit release (per experiment, not batch).
4. Stop conditions from benchmark-protocol.md §7 armed.
