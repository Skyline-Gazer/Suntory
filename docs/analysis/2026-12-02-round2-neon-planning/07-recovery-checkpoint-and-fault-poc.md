# Deliverable 7 — Quota Exhaustion, Fault Recovery & Isolated Fault-Injection PoC

> Provenance: Recovered verbatim from `THEB-26` Run 1 (`01a23462-23d4-72dc-991f-6b419306ef33`, comment `01a23476-ade2-76cf-acc9-45d443ca355c`, attachment `01a23476-a945-71e1-8c84-208750d0eb31`). Authorization: `PLANNING_ONLY` — does not authorize engineering execution.

## 7. Deliverable 7 — Quota Exhaustion, Fault Recovery & Isolated Fault-Injection PoC

### 7.1 Multica 0.13.0 Native Fault-Recovery Capability Audit (Verified vs. Proposed)

| Mechanism | Status | Verified Behavior / Limitation (Multica 0.13.0) |
|---|---|---|
| Transient infra/network retry | `VERIFIED_NATIVE` | Run records show `max_attempts: 2`; docs confirm bounded retry for transient infra/network failures, **explicitly excluding** quota/auth/config/model errors. |
| Failed `in_progress` rollback to `todo` | `VERIFIED_NATIVE` | `references/issues.md:334-336`: failed issue-triggered run with no active retry may roll `in_progress → todo`. |
| Workdir & uncommitted work preservation (`checkout-keeps-work-v1`) | `VERIFIED_NATIVE` | `references/runtimes.md:69-85`: re-running `multica repo checkout` NEVER resets/cleans uncommitted changes, untracked files, or unpushed commits; only fetches remote refs. |
| `task.failed` / `task.cancelled` event wakeups targeting a **different** agent | `VERIFIED_NATIVE` | `multica issue wakeup events` confirms `task.failed`, `task.cancelled`, `task.deferred`, `task.waiting_local_directory` with `--agent-id <backup-agent>` and `--filter-agent-id <primary-agent>`. |
| `issue rerun-task` / `issue cancel-task` | `VERIFIED_NATIVE` | `rerun-task` repeats with the **original agent** even if reassigned (`--fresh` does NOT switch agents!); `cancel-task` interrupts in-flight daemon process. |
| Terminal report durability queue | `VERIFIED_NATIVE` | `daemon status` tracks `pending_terminal_report_count` / `failed_terminal_report_count` (daemon retries terminal report delivery). |
| Automatic quota-error classification & cross-runtime failover | `UNSUPPORTED` | No native quota classifier or automatic offline-runtime task migration (`queued` tasks wait on offline runtime). |
| Workflow fixed-handler reassignment conflict | `VERIFIED_LIMITATION` | `Suntory Engineering` binds `in_progress` to fixed handler `Suntory Executor` (`36e9ad7e`). Reassigning to a Recovery Executor while entering `in_progress` will be **overridden** back to `Suntory Executor`! Recovery wakeup must target a dedicated recovery agent via event wakeup WITHOUT re-entering `in_progress`, OR use a non-handler status / dedicated recovery step! |

### 7.2 Failure-Mode Recovery Protocols (All 8 Modes)

| # | Failure Mode | Detection Signal | Automated vs. Manual Recovery Protocol |
|---|---|---|---|
| 1 | **Model quota exhaustion** | Run fails (`task.failed`) with quota/402/exhaustion error; NOT auto-retried by Multica. | Pre-armed `task.failed` wakeup fires **Recovery Coordinator/Executor** (independent quota pool!). Coordinator reads `issue runs` + last Checkpoint JSON, verifies prior run is terminal (`--active` empty), classifies `QUOTA_EXHAUSTED` (never retries deterministic test FAIL!), switches to approved backup Executor via direct assignment/mention (avoiding `in_progress` fixed-handler override), or sets `blocked` + `Gate Verdict = BLOCKED_QUOTA` if all approved routes depleted. |
| 2 | **Rate limiting (429)** | Provider CLI retry or `task.failed` with 429/rate-limit signature. | Bounded exponential backoff (max 2 retries with cooldown via `--kind at --after 15m` wakeup); if sustained, escalate to Mode 1 (`QUOTA_EXHAUSTED`) — never tight-loop. |
| 3 | **Runtime crash (OOM / SIGKILL / CLI segfault)** | `task.failed` (non-zero exit, missing final comment). | Verify no orphan child processes (`PGID` check from checkpoint), inspect `git status` & last checkpoint JSON in workdir, resume via `rerun-task` (same runtime, keeps workdir) if crash was transient and attempt ≤ 2; otherwise hand off to Recovery Executor from last pushed commit + checkpoint patch. |
| 4 | **Daemon disconnection / host offline** | `runtime list` shows `status != online` or stale `last_seen_at`; runs stay `queued` or stall. | Tasks do **not** auto-migrate. Operator / Monitor checks `runtime list`; if downtime exceeds SLA, `cancel-task` on stalled run, wait for confirmation no remote writer exists, dispatch Recovery Executor on an online runtime starting from last pushed branch SHA + checkpoint artifact (uncommitted work on unreachable host is marked `UNRECOVERABLE_UNTIL_HOST_RETURNS` — never fabricated!). |
| 5 | **Context exhaustion / compaction drift** | Provider context-limit error OR agent self-detects turn/token ceiling. | **Proactive Checkpoint & Clean Handoff**: before hitting hard limit, agent commits WIP to task branch (`wip(checkpoint): ...`), writes Checkpoint JSON, posts checkpoint comment, and exits cleanly — next run starts with **fresh context** reading ONLY Frozen Contract Pack + Checkpoint JSON (zero transcript dependency!). |
| 6 | **Partial implementation** | Run stops after editing subset of files (committed or dirty worktree). | Same-host resume: `repo checkout` preserves dirty tree (`checkout-keeps-work-v1`), replacement verifies `git diff` against `checkpoint.uncommitted_diff_sha256` before continuing. Cross-host resume: agent MUST commit WIP to isolated task branch at every checkpoint boundary (never rely on local-only dirty files across hosts!). |
| 7 | **Interrupted verification** | Build/test killed mid-way (orphan Vite/Astro/Playwright processes or partial `evidence/`). | Checkpoint records `scratch_dir` & `active_pids`; recovery kills tracked PIDs (never `multica` daemon PID!), wipes disposable `scratch_dir`, re-runs incomplete verification steps from scratch (never trusts partial logs!). |
| 8 | **Interrupted terminal reporting** | Agent committed & pushed branch, or posted comment, then died before status update / daemon report ack. | Check `daemon status` (`pending/failed_terminal_report_count`), `git ls-remote`, and `issue comment list` (with thread expansion!) + `--idempotency-key` before retrying. If branch SHA + comment already exist, recovery completes ONLY the missing state transition — **zero duplicate execution or duplicate comments**. |

### 7.3 Model-Independent Recovery Checkpoint Contract (`suntory.checkpoint/v1`)

Persisted inside the task branch at `evidence/<wp-id>/.checkpoint.json` (committed at each milestone; never containing secrets or credentials) and mirrored as a compact comment block on interruption:

```json
{
  "schema_version": "suntory.checkpoint/v1",
  "task_id": "THEB-XX",
  "multica_issue_uuid": "<uuid>",
  "wp_id": "B2-W4-SP04",
  "authority_refs": ["GH #15 C64", "task-dispatch@<sha>"],
  "baseline_sha": "921d3ec18709e9ecc53c74bd5ee7469ee08a3baa",
  "branch": "r2/sp-04-poc",
  "worktree_relpath": "workdir/Suntory",
  "last_verified_checkpoint": {
    "stage": "site_builds_complete",
    "timestamp_utc": "2026-12-03T02:10:00Z",
    "commit_sha": "<40-char-sha>",
    "pushed_to_origin": true
  },
  "changes": {
    "committed_shas": ["<sha1>"],
    "uncommitted_files": [],
    "uncommitted_patch_path": null,
    "uncommitted_patch_sha256": null
  },
  "acceptance_checks": {
    "completed": [
      { "id": "frozen-input-digests", "result": "PASS", "evidence_path": "evidence/r2-sp-04/logs/00-frozen.log" }
    ],
    "outstanding": ["outcome-assertions-17", "negative-controls-5", "sha256sums-generate"]
  },
  "known_blockers": [],
  "evidence_paths": ["evidence/r2-sp-04/logs/00-frozen.log"],
  "runtime_hygiene": { "scratch_dir": "scratch/sp-04", "tracked_child_pids": [] },
  "exact_next_safe_action": "Verify HEAD==<commit_sha>, clear scratch/sp-04, run toolchain outcomes+controls stage, commit evidence, push r2/sp-04-poc."
}
```

**Duplicate-Execution & Dirty-Worktree Safety Invariants**:
1. Before recovery starts, check `multica issue runs <id> --active --output json` MUST be `[]` (never spawn concurrent writer).
2. Recovery agent checks `git ls-remote origin <branch>` vs. `checkpoint.last_verified_checkpoint.commit_sha`; if remote is ahead of checkpoint, **fail closed** (another writer pushed!).
3. Every milestone commits WIP to the isolated task branch (`wip(checkpoint): <stage>`) so cross-runtime recovery on a different workdir never loses work.

### 7.4 Isolated Fault-Injection PoC Design (`B2-W0-FAULT-POC` — NOT Executed in P1)

- **Isolation Rules**: Single sandbox Multica issue + disposable branch `sandbox/r2-fault-injection-poc`; **zero real paid quota exhaustion** (inject synthetic exit/error via a test wrapper script or `cancel-task`); **zero writes** to `main`, `dev`, frozen refs, or Round 1 issues.
- **5 Controlled Scenarios**:
  1. *Mid-task interruption + Checkpoint resume*: Primary agent writes Checkpoint JSON after step 1, commits WIP, then exits synthetically (`exit 1` with `SYNTHETIC_QUOTA_429` marker); pre-armed `task.failed` wakeup dispatches distinct Recovery Agent who resumes from step 2 without reading primary conversation transcript.
  2. *Deterministic Product FAIL non-escalation*: Primary agent records real test FAIL; verify Recovery Wakeup classifies `PRODUCT_FAIL` and does **NOT** trigger quota failover loop.
  3. *Fixed workflow-handler interference test*: Verify whether reassigning to Recovery Agent while transitioning `in_progress` overrides assignee back to `Suntory Executor` — proving the safe recovery status path before Round 2!
  4. *Dirty worktree preservation*: Leave uncommitted file + untracked file, trigger same-host `repo checkout` / resume, verify zero lost bytes and exact patch match.
  5. *All-approved-routes-exhausted terminal disposition*: Simulate both primary & backup unavailable → verify bounded stop at `blocked` + `Gate Verdict = BLOCKED_QUOTA` with zero infinite wakeup loops and zero unauthorized paid fallback.
