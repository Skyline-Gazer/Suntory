# P1B Session Handoff Sandbox (PREP-05)

Status: prepared, not executed. The sandbox task must NOT modify Suntory product code; all sandbox assets are self-contained under `sandbox/`.

## 1. Sandbox task

A bounded implementation task on a standalone fixture: complete `sandbox/src/identity.py` so that `sandbox/tests/test_public.py` (visible) and the hidden acceptance tests (held outside this branch with the scoring key) pass. The fixture exercises exactly the identity scheme requirements from benchmark part 2 (canonical URN, encoding, missing declaredId, collisions, migration) on a tiny scale, so executor quality is measurable and grading is deterministic.

Executor-visible material per arm: `sandbox/README.md`, `sandbox/src/identity.py`, `sandbox/tests/test_public.py`, `sandbox/run-tests.sh`, plus the approved plan. Hidden tests are never shipped to executors.

## 2. Comparison arms

### Arm A — Cross-Harness
Antigravity/Neon (gemini-4-neon-xhigh) planning → approved plan recorded as a Git plan file → fresh OMP Executor session (free-glm qualified route) implements it.

### Arm B — Same-Harness, Same-Session
OMP/Sol (codex/gpt-6.2-sol:xhigh) planning → explicit plan approval boundary (operator records approval; no `--plan-yolo`) → qualified free Executor model in the SAME OMP session lineage (model switch mid-session).

### Arm C — Same-Harness, Fresh-Session
The exact same approved OMP/Sol plan artifact from Arm B → fresh OMP Executor session.

All Executor arms share identical: effective model (pinned free route + thinking level), initial source tree (same sandbox snapshot SHA), tool access (`--no-tools --tools` read/edit/bash allowlist, no web), acceptance tests, resource limits (`--max-time`), execution authority.

Independent git worktrees per arm (`git worktree add`); cross-arm result leakage prohibited: no shared session, no shared profile (`--profile p1b-exec-<arm>`), no reading another arm's worktree.

## 3. Same-session handoff mechanics (verify before run)

Open question whether Multica can natively implement the same-session handoff (resume + model switch). As of Multica 0.13.0 this is UNVERIFIED (runtime-capability-matrix.tsv: `multica_session_resume`). Preparation provides two paths:

1. **Native Multica path** (only if runtime test proves adapter pass-through of `--resume`/model switch): dispatch both phases through Multica with explicit session lineage recorded.
2. **Direct OMP path** (fallback, expected default): single interactive OMP session on the DevBox; phase 1 `--model codex/gpt-6.2-sol --thinking xhigh` planning; explicit approval; phase 2 model switch within the same session to the qualified Executor model. Lineage evidence: session id + `omp session lease --json` readback + per-phase telemetry.

If neither can prove same-session lineage, the arm is reported with that limitation and EXP-02 is not claimed.

## 4. Measured handoff properties

- Plan fidelity: does the executor implement what the plan says (diff vs plan items)?
- Reconstruction: what the executor re-investigated that the plan already established (count + token cost).
- Approval boundary integrity: no product writes before recorded approval; `--plan-yolo` forbidden.
- Silent model substitution: none (hard DQ per scoring-rubric.md §2).
