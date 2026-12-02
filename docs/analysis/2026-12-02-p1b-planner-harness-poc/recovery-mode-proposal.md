# P1B Recovery Mode Proposal (DESIGN ONLY — PREP-06)

Not activated anywhere. Global settings untouched. This is a design for a future recovery lane, conditioned on the UNVERIFIED items in `blockers-and-release-checklist.md`.

## 1. Quota pool identity (explicit)

- Pool A: ChatGPT Plus subscription — Sol and Astra (Owner-confirmed shared pool). Harnesses OMP and Codex CLI both draw from it.
- Pool B: Antigravity — Neon (separate lane).
- Pool C: Magpie free routes (free-glm, free-deepseek, free-qwen, free-hy4) — no monetary spend; availability not guaranteed.
- Pool D: Cursor (Composer 2.5) — candidate lane, unqualified.

No same-pool model switch may be presented as quota recovery (within Pool A, Sol→Astra or Sol→Codex-CLI is optimization, not recovery). Recovery means moving to a DIFFERENT pool.

## 2. Recovery trigger classification

| Class | Detection | Action |
|---|---|---|
| Transient 429 / rate limit | provider error code | bounded backoff (≤3 retries), same pool |
| Quota exhausted | provider error + no usage endpoint (UNKNOWN allowance) | STOP; checkpoint; escalate to Owner. NEVER auto-switch pool A→A' |
| Auth/config error | provider auth error | STOP; no retry; report |
| Provider outage | repeated network failure | bounded retry, then checkpoint + Owner |
| Runtime failure | daemon/runtime offline | Multica rerun-task semantics; checkpoint resume |
| Real engineering FAIL | acceptance tests failed | NOT a recovery event; normal workflow send-back |

## 3. Checkpoint and recovery contract

- Checkpoint artifact: per-run JSON (session id, worktree path, SHA of last commit, remaining task list, telemetry snapshot, quota_pool_id). Schema mirrors `experiment-results.schema.json` checkpoint fields.
- Storage: outside public git history until sanitized; no secrets, no raw account data.
- Recovery actor: same agent type, NEW run, fenced ownership (§4), resumes from checkpoint + approved plan; never resumes silently mid-edit.

## 4. Duplicate-writer fencing (N7-aligned)

- One authorized writer per worktree: recovery claims the worktree via a lease file (`worktree/.p1b-lease` with run id + timestamp); a new writer MUST verify no live session owns it (`omp session lease --json`) and take over only after the stale lease is marked moved (`omp session moved`), which forks any later stale resume.
- Promotion: single authorized integrator merges from per-attempt branches; stale attempts are rejected by SHA comparison at merge time.
- No assumption of native atomic locks; stale-writer rejection is enforced by branch state, not by trust.

## 5. No-unauthorized-escalation rules

- Recovery may use only pre-approved qualified routes per class (documented in runbooks.md when released).
- No paid API or subscription overage, no model identity substitution, no duplicate writers, no infinite retry loops (every loop bounded and logged).
- UNKNOWN usage remains UNKNOWN.
