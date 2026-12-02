# Deliverable 8 — Multica Case Study Round 2 Appendix (Evidence-Ready for GH #28)

> Provenance: Recovered verbatim from `THEB-26` Run 1 (`01a23462-23d4-72dc-991f-6b419306ef33`, comment `01a23476-ade2-76cf-acc9-45d443ca355c`, attachment `01a23476-a945-71e1-8c84-208750d0eb31`). Authorization: `PLANNING_ONLY` — does not authorize engineering execution.

## 8. Deliverable 8 — Multica Case Study Round 2 Appendix (Evidence-Ready for GH #28)

### 8.1 Observed Round 2 Preflight (Recorded Verbatim from Owner Preflight + Gate A Verification)

- **Environment**: `DevBox` (`Linux 7.0.0-44-generic x86_64`), **Antigravity CLI `1.5.21`**, **Multica CLI `0.13.0`** (`35b54a374`), **Antigravity DevBox Runtime online** (`7a1bfb0e-7b91-4753-a877-7c93a58b851d`), **Gemini 4 Neon XHigh** model available.
- **Standalone Neon Preflight Invocation**:
  - Exit code: `0`
  - Duration: `5.372792846 s`
  - Input tokens: `28,210` | Output tokens: `48` | Thinking tokens: `41` | Cache read tokens: `0` | Total tokens: `28,258`
  - *Qualification scope*: verifies local CLI & model availability only — **not** remaining quota or native Multica dispatch/metering.
- **Native Multica-Dispatched `THEB-26` (P1) Observability**:
  - Run `01a23462-23d4-72dc-991f-6b419306ef33` claimed & started in **1 second** (`created=01:32:56Z → dispatched=01:32:56Z → started=01:32:57Z`).
  - Mid-run `multica issue usage THEB-26` = `0` (`terminal_task_count=0`); `multica runtime usage 7a1bfb0e-...` = `[]`.
  - **Required Post-Run Readback** (immediately after `THEB-26` terminates): run `multica issue usage THEB-26 --output json` and `multica runtime usage 7a1bfb0e-7b91-4753-a877-7c93a58b851d --output json` to determine whether Multica 0.13.0 records `agy -p` token usage and compute actual P1 context/token overhead!

### 8.2 Round 1 (Measured) vs. Round 2 (Planned Targets — Zero Invented Metrics)

| Comparison Dimension | Round 1 Measured Baseline (`THEB-3..THEB-24` + `THEB-25`) | Round 2 Experimental Objective (NOT YET MEASURED) |
|---|---|---|
| **Task Throughput** | 22 Round 1 issues (`THEB-3..24`): 13 experiments executed (29 runs: 13 Exec, 13 Rev, 3 Int) over `08:14Z–11:52Z` (~3h38m wall clock); **0/12 product Gates PASS**; 6 tasks starved (0 runs); +2 runs for manual `THEB-25` closeout (`14:19Z–14:47Z`). | Parallel-First Wave 4 launches all 13 tasks concurrently without Canary barrier; evaluate `max_concurrent_tasks` 4–6 + multi-lane Executors (`Claude/DeepSeek` + optional Owner-approved `Cursor/Composer 2.5 Standard`). Measure actual wall clock & peak concurrency. |
| **Dependency-Induced Blocking** | **51 min** global Canary serial block (`08:14–09:05` SP-01 + `09:06–09:11` THEB-3 coordination); **9 of 12** Wave A Executors queued `20.9m–103.8m` (scheduler latency `0–1s`, queue purely `max_concurrent=3`); **6** downstream tasks starved (`THEB-6/12/15/17/22/24`); `THEB-24` deadlocked on `blocked` gates. | Zero global Canary wait; zero artificial serial WP dependencies (W1 = 5 parallel WPs with disjoint files); non-deadlocking `B2-W7-CONSOLIDATE` decoupled from `B2-W7-FINAL-ACCEPT`. |
| **Context & Token Overhead** | `THEB-3..24` (29 runs): **`6,972,192`** input, **`315,350,400`** cache_read, **`1,668,255`** output (`cost_usd_ticks=0`, all `uncosted_*`). All pre-B2 (`THEB-2..25`, 35 runs): `7,566,011` input, `326,712,576` cache_read, `1,731,406` output. `THEB-25` closeout (2 GLM runs): `291,630` in / `9,362,624` cr / `51,580` out. `THEB-26` (Neon): **PENDING POST-RUN READBACK**. | Compare Frozen Contract Pack + Shared Toolchain (`B2-W0-TOOLCHAIN`, targeting reduction of Round 1's 94 files / 16,441 lines of duplicated per-SP harness scripts) against Round 1 per-task token & wall-clock distributions. |
| **Human Intervention Count** | Bootstrap setup + Smoke + Executor model switch (OMP→Claude/DeepSeek) + interim observations (`#15` C60) + manual `THEB-25` creation (due to `THEB-24` deadlock) + 5 Owner decisions (`#15` C64) + manual `THEB-26` creation. Exact count of minor UI checks: `UNKNOWN` (not logged as API events). | Measure exact human API/UI interventions per wave; eliminate manual emergency closeout creation via `B2-W7-CONSOLIDATE` and re-armable OD verification wakeups. |
| **Rework & Review Quality** | `THEB-2` smoke: 1 intended rework cycle (4 runs). `THEB-3..24`: 0 execution rework cycles (negative candidate evidence properly parked). **Critical closeout rework**: `THEB-25` (GLM Integrator + GLM Reviewer) passed with 12+ factual/plan defects requiring `THEB-26` Neon Independent Planning Review! | Enforce strict cross-provider review (`author_provider != reviewer_provider`) and unified shared toolchain assertions (`OUT-0488` parity across SP-08 & SP-12); measure defect-escape rate. |
| **Evidence Completeness** | 13/13 experiment branches pushed with valid `SHA256SUMS`; **13/13** had durable Reviewer comments (correcting GLM's false `THEB-18` claim); 1 Reviewer skip (`SP-11` NC5 Playwright absent in Reviewer env); 1 Reviewer env mismatch (`SP-08` pnpm frozen-lockfile). | 100% Reviewer tool parity (Playwright/axe-core + pnpm) so NC5 & pnpm upgrade/rollback are independently reproduced; enforce thread-expanded audit reads. |
| **Governance Traceability** | Manual `gh` checkpoints on `#15`; 0 linked PRs on `THEB-2..26`; 0 custom properties or metadata keys set; `delivered_comment_ids: []` across all 35 runs; GitHub `main`/`dev` unprotected (`0` rulesets). | Typed custom properties (`WP ID`, `Acceptance Type`, `Gate Verdict`, `Target Candidate`) + `issue metadata` linkage + Q-GM sandbox validation (`B2-W0-GM-POC`) + idempotent `gh` reconciliation. |
| **Failure Detection & Recovery** | 0 runtime failures (`error: null` on 35/35 runs); 1 ad-hoc `/tmp` exhaustion recovery (`THEB-8`); quota failover, checkpoint resume, and OD wakeup firing (`fire_count=0`) all `NOT_VERIFIED`. | Validate all 5 synthetic fault scenarios in isolated `B2-W0-FAULT-POC` (`suntory.checkpoint/v1`, `task.failed` wakeup failover, fixed-handler avoidance, duplicate-writer lock). |

---

### Post-Run Telemetry Addendum (`THEB-26` Run 1 Completed Readback)

Read back after Run 1 (`01a23462-23d4-72dc-991f-6b419306ef33`) terminated (`2026-12-02T01:55:48Z`), via `multica issue runs THEB-26 --output json`, `multica issue usage THEB-26 --output json`, and `multica runtime usage 7a1bfb0e-7b91-4753-a877-7c93a58b851d --output json`:

- **Wall-clock duration**: `22m 51s` (`1,371 s`, `01:32:57Z -> 01:55:48Z`; dispatch wait `0 s`, start latency `1 s`).
- **Terminal-run reported model/provider**: `provider: "antigravity"`, `model: "gemini-4-neon-xhigh"` (now independently verified in Multica terminal run `usage[]`).
- **Measured token usage (`issue usage THEB-26`)**: `input_tokens = 482,260`, `cache_read_tokens = 5,441,511` (`91.86%` cache-read ratio), `cache_write_tokens = 0`, `output_tokens = 126,195`, `cost_usd_ticks = 0` (`uncosted_*`, `metered_task_count = 1`, `unreported_task_count = 0`).
- **Two Multica 0.13.0 Telemetry Findings Observed During Readback**:
  1. `multica runtime usage 7a1bfb0e-7b91-4753-a877-7c93a58b851d` returned `[]` even after `issue usage THEB-26` recorded full usage for that runtime (rollup lag or provider aggregation gap).
  2. `delivered_comment_ids` on Run 2 (`01a23483-312f-...`, triggered by human comment `01a23483-311f-...`) contains `["01a23483-311f-7398-a805-4cf4b07fb9d2"]` — proving `delivered_comment_ids` records **inbound trigger comments delivered to the run**, NOT outbound comments posted by the agent (explaining why all 35 assignment/status-triggered Round 1 runs had `[]`, while outbound comments link via `comment.source_task_id` on non-compact reads).
