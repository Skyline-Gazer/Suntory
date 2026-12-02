# Governance, Review Independence, Telemetry & Fenced Recovery Contracts (`B2-P1-A`)

> **Authority Inputs**: GH `#15` comments [`7331400326`](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7331400326) and [`7332868258`](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7332868258) (`BLK-06 = B`, `BLK-07 = A`, `BLK-08 = A`, `N2`, `N5`, `N6`, `N7`).
> **Companion Schema Example**: [`05-checkpoint-contract-v2.example.json`](05-checkpoint-contract-v2.example.json) (`suntory.checkpoint/v2`).
> **Authorization Mode**: `PLANNING_ONLY` — specifies binding governance & recovery contracts for future W0 sandbox qualification (`L1`) and W1+ release (`L2`); does **not** modify GitHub rulesets, Multica workspace properties, agents, or runtimes now.

---

## 1. Layered Repository Protection Contract (`BLK-07 = A`)

### 1.1 Empirically Verified Repository State (`2026-12-02` Read-Only API Audit)

- **Repository**: `Skyline-Gazer/Suntory` (`private: false`, `default_branch: "main"`, `allow_auto_merge: false`, `rulesets: []` — **0 active rulesets**; classic branch protection on `main`/`dev` returns HTTP 404).
- **Verified `github-actions` CI Check-Run Contexts on `dev@f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2`** (from `.github/workflows/biome.yml` and `.github/workflows/build.yml`, all `conclusion: success`):
  1. `quality` (`app=github-actions`, `.github/workflows/biome.yml` — runs `biome ci ./src` and `biome ci ./scripts`)
  2. `Astro Check for Node.js 22` (`app=github-actions`, `.github/workflows/build.yml` — runs `pnpm astro check`, `pnpm check:links`, `pnpm test:security`)
  3. `Astro Check for Node.js 24` (`app=github-actions`, `.github/workflows/build.yml` — runs `pnpm astro check`)
  4. `Astro Build for Node.js 22` (`app=github-actions`, `.github/workflows/build.yml` — runs `pnpm astro build`, `pnpm test:code-groups`)
  5. `Astro Build for Node.js 24` (`app=github-actions`, `.github/workflows/build.yml` — runs `pnpm astro build`)
  - *(Note: `Vercel Preview Comments` (`app=vercel`) is external preview commentary, NOT a required build/quality CI check.)*
- **CRITICAL Bypass-Identity Finding (`BLK-10`)**: On DevBox, the authenticated `gh` CLI and git HTTPS credential helper currently operate under `markd3ng`, whose API permissions on `Skyline-Gazer/Suntory` are `admin: true, push: true`. **If an active ruleset grants `Repository Admin` or `markd3ng` a permanent bypass actor, every DevBox agent running with shared `markd3ng` credentials silently inherits bypass privileges**, defeating `BLK-07`.

### 1.2 Three-Layer Ruleset Specification (Deployed ONLY After Separate `L1` / Bootstrap Authorization)

| Layer | Target Refs | Enforcement Rules | Bypass Policy |
| :--- | :--- | :--- | :--- |
| **Layer 1: Product Protected Branches** | `refs/heads/main`, `refs/heads/dev` | Require Pull Request before merging; require conversation resolution; require all 5 verified `github-actions` status checks (`quality`, `Astro Check for Node.js 22`, `Astro Check for Node.js 24`, `Astro Build for Node.js 22`, `Astro Build for Node.js 24`) with strict up-to-date branch check; block direct push, force push (`non_fast_forward`), and deletion; retain `allow_auto_merge = false`. | **Zero permanent bypass actors (`bypass_actors: []`) while DevBox agents share `markd3ng` credentials!** Owner retains emergency bypass via GitHub org/repo admin UI toggle during an actual emergency, OR DevBox agents are first moved to a dedicated non-admin machine account / scoped fine-grained token limited to execution ref prefixes before assigning Owner-only bypass. |
| **Layer 2: Exact Frozen Research & Evidence Refs** | `refs/heads/audit-and-analysis`, `refs/heads/research/integrated-cross-review`, `refs/heads/research/product-trim-decision`, `refs/heads/research/r01`..`r11`, `refs/heads/research/scope-closeout-p1`..`p4-e`, `refs/heads/research/shared-poc-q-fixture`, `refs/heads/research/shared-poc-q-sp`, `refs/heads/research/shared-poc-candidates`, `refs/heads/sp-01-poc`..`sp-12-evid`, `refs/heads/c3-router-compare`, `refs/heads/agent/suntory-integrator/ee03c2d3c327`, `refs/heads/research/round2-neon-planning`, and `refs/heads/research/round2-neon-planning-closeout` (once accepted) | Block updates (`update`), block force push (`non_fast_forward`), block deletion (`deletion`). | Same strict separation: zero permanent bypass for shared agent credentials; Owner emergency UI toggle only. |
| **Layer 3: Isolated Round 2 Execution & Attempt Branches** | `refs/heads/attempt/*`, `refs/heads/task-dispatch`, `refs/heads/chore/r2-*`, `refs/heads/research/r2-*`, `refs/heads/fix/r2-*`, `refs/heads/poc/r2-*`, `refs/heads/qualification/r2-*`, `refs/heads/r2/*`, `refs/heads/evidence/r2-*`, `refs/heads/sandbox/r2-*` | **Remains writable** for isolated worktree execution (`attempt/*` written by Executors; canonical `r2/*`, `fix/r2-*`, etc. promoted exclusively by Single Authorized Promoter per §6). Force push blocked on canonical promoted refs except strict compare-and-swap if ever needed; zero deletion of unrecovered `attempt/*` refs. | N/A (execution surface). |

---

## 2. Full Native-First Multica Governance Contract (`BLK-08 = A`)

### 2.1 Authority Split (Zero Persistent Middleware by Default)

- **GitHub Issues (`#1, #3, #5, #7, #15`) & Organization Project `#19`**: Authoritative system for product scope, Owner Decisions, authorization checkpoints (`L0–L4`), candidate digest freezes, and release sign-off.
- **Git Pinned Contracts & Evidence Branches (`SHA256SUMS`)**: Authoritative immutable record of contracts, errata, code, tarballs, and reproducible evidence.
- **Multica (`Suntory` Project)**: Authoritative execution orchestration system for queues, assignments, worktrees, retries, wakeups, and run telemetry.
- **Reconciliation Boundary**: Use native Multica features first (`github_repo` ref pinning, PR linking, `--pr-auto-complete off`, custom properties, `issue metadata`, native event wakeups). Thin deterministic CLI reconciliation scripts (invoked on demand by Integrator / wakeup events) are allowed ONLY for capabilities verified unsupported natively (e.g., `gh` idempotent checkpoint writeback and `N2` multi-issue terminal-state aggregation). **No persistent background middleware daemon by default.**

### 2.2 Five Mandatory Multica Structured Properties (Sandbox-Qualified in `B2-W0-GM-POC` Before Production Use)

| Property Name | Multica Type | Allowed Values / Format | Separation & Integrity Rule |
| :--- | :--- | :--- | :--- |
| **`WP ID`** | `text` | Stable DAG node ID (e.g., `B2-W4-SP04`) | Idempotency key preventing duplicate Multica tasks across retries/reassignments. |
| **`Acceptance Type`** | `select` | `EVIDENCE`, `GATE`, `COORD` | Distinguishes evidence-collection tasks from release-blocking product gates and coordination briefs. |
| **`Gate Verdict`** | `select` | `PENDING`, `PASS`, `FAIL`, `NOT_VERIFIED` | **Product gate outcome ONLY** — strictly decoupled from execution/recovery state! (`BLOCKED_QUOTA` is **prohibited** inside `Gate Verdict`; exhausted recovery sets `Recovery State = EXHAUSTED` and `Gate Verdict = NOT_VERIFIED`.) |
| **`Target Candidate`** | `select` | `poc.5`, `poc.6`, `poc.7`, `poc.8`, `poc.9`, `poc.10`, `none` | Ties every task explicitly to its target candidate artifact lineage (reinforced by exact `tarball_sha256` in `issue metadata`). |
| **`Recovery State`** | `select` | `NONE`, `CHECKPOINTED`, `RECOVERING`, `EXHAUSTED` | Tracks fault-recovery lifecycle independently of product gate verdict. |

### 2.3 Legacy Hygiene & Fixed-Handler Verification (`BLK-08`)

1. **Preserve Historical Round 1 Evidence**: `THEB-3..THEB-24` and `THEB-25` remain immutable historical records; never overwrite or delete Round 1 acceptance comments or evidence branches.
2. **Audit Before Bounded Cleanup (During `L1` W0 Qualification ONLY)**:
   - Audit `THEB-21`, `THEB-22`, `THEB-23` `mode=once` wakeups (and `THEB-12` `todo` Executor assignment) before disabling stale wakeups so no stale C1 `poc.5` task (`THEB-6/15/17/24`) can accidentally fire.
   - Audit duplicate unpinned `https://github.com/Skyline-Gazer/Suntory.git` project resource alongside pinned `https://github.com/Skyline-Gazer/Suntory` (`ref: f3f1c085...`) before bounded removal.
3. **Fixed `in_progress` Handler Verification**: `Suntory Engineering` binds `in_progress` to fixed handler `Suntory Executor` (`36e9ad7e`). `B2-W0-FAULT-POC` MUST empirically verify the safe recovery dispatch lane against actual Multica `0.13.0` CLI behavior (dispatching Recovery Executor via event wakeup / non-handler status without triggering `in_progress` fixed-handler reassignment override).

---

## 3. Non-Deadlocking Terminal Consolidation Contract (`N2`)

### 3.1 Four Orthogonal State Dimensions + Candidate Identity

Every Round 2 work package record in `B2-W7-CONSOLIDATE` MUST store five strictly separate fields:

1. **`execution_disposition`**:
   - Non-terminal: `PENDING`, `RUNNING`
   - Terminal set (`TERMINAL_SET`): `TERMINAL_COMPLETE`, `TERMINAL_FAIL`, `TERMINAL_BLOCKED`, `TERMINAL_INCOMPLETE`, `TERMINAL_CANCELLED`, `NOT_RUN_CONDITIONAL`
   - Mandatory rule: whenever `execution_disposition == NOT_RUN_CONDITIONAL`, `not_run_reason_code` MUST be one of `UPSTREAM_E060_GATE_NOT_PASS`, `CANDIDATE_DIGEST_UNCHANGED_FROM_POC7`, `OWNER_DECISION_NOT_TRIGGERED`, `CONDITION_FALSE`, `SCOPE_CANCELLED`.
2. **`evidence_acceptance`**: `NOT_SUBMITTED`, `UNDER_REVIEW`, `ACCEPTED`, `REJECTED`, `UNAVAILABLE`.
3. **`product_gate_verdict`**: `PENDING`, `PASS`, `FAIL`, `NOT_VERIFIED`, `NOT_APPLICABLE`.
4. **`recovery_state`**: `NONE`, `CHECKPOINTED`, `RECOVERING`, `EXHAUSTED`.
5. **`candidate_identity`**: `{ candidate_label, tarball_sha256, source_commit_sha }`.

### 3.2 Hard Safety Invariants & Convergence Predicate

- **Non-Deadlocking Consolidation Predicate (`B2-W7-CONSOLIDATE`)**:
  - Ready iff `ALL` 13 scheduled W4 WPs and `ALL` conditional W5/W6B/W6 WPs satisfy `execution_disposition IN TERMINAL_SET` (with valid `not_run_reason_code` on every `NOT_RUN_CONDITIONAL` node).
  - **Does NOT require `evidence_acceptance == ACCEPTED` and does NOT require `product_gate_verdict == PASS`.** Therefore `TERMINAL_FAIL`, `TERMINAL_BLOCKED` (including `Recovery State = EXHAUSTED`), `TERMINAL_INCOMPLETE`, `TERMINAL_CANCELLED`, and `evidence_acceptance IN {REJECTED, UNAVAILABLE, NOT_SUBMITTED}` **never deadlock closeout**.
- **Anti-Inflation Invariant (`NO_PASS_WITHOUT_ACCEPTED_EVIDENCE`)**:
  - `product_gate_verdict == PASS` is **strictly forbidden** unless `execution_disposition == TERMINAL_COMPLETE` **AND** `evidence_acceptance == ACCEPTED` **AND** `candidate_identity.tarball_sha256 == target_frozen_digest`.
  - Any node with `evidence_acceptance IN {NOT_SUBMITTED, UNDER_REVIEW, REJECTED, UNAVAILABLE}` MUST resolve to `product_gate_verdict IN {NOT_VERIFIED, FAIL}` (never `PASS`), and strictly blocks `B2-W7-FINAL-ACCEPT`.
- **Native Wakeup + Thin Reconciliation Mechanism**:
  - Because Multica's native `--blocked-by` only unblocks when an upstream issue reaches `done` or `closed` (and stalls on `blocked`), `B2-W7-CONSOLIDATE` MUST NOT be gated solely on `--blocked-by` over W4 issues that can park in `blocked`.
  - Instead: attach native Multica event wakeups (`status_changed`, `task.failed`, `task.cancelled`) targeting a thin deterministic reconciliation check executed by `Suntory Integrator`. Whenever an upstream W4–W6B issue transitions into `done`, `blocked`, or `cancelled`, the reconciliation check queries all tracked Round 2 issue UUIDs via `multica issue get --output json`, computes `open_non_terminal_count`, verifies every `NOT_RUN_CONDITIONAL` node carries an explicit reason code, and triggers `B2-W7-CONSOLIDATE` idempotently once `open_non_terminal_count == 0`.
  - **Negative Tests Required in `B2-W0-GM-POC`** (and verified offline now in `V4_TERMINAL_CONSOLIDATION_CONVERGENCE`):
    1. Upstream W4 issue parked in `blocked` with `evidence_acceptance = UNAVAILABLE` triggers `B2-W7-CONSOLIDATE`, records `product_gate_verdict = NOT_VERIFIED`, and blocks `B2-W7-FINAL-ACCEPT`.
    2. Upstream W4 issue in `cancelled` or `TERMINAL_INCOMPLETE` with `evidence_acceptance = REJECTED` triggers `B2-W7-CONSOLIDATE` with explicit disposition/reason and blocks `B2-W7-FINAL-ACCEPT`.
    3. Attempting to write `product_gate_verdict = PASS` with missing/rejected evidence fails closed.

---

## 4. Independent Review Contract (`N5`)

### 4.1 4-Tuple Definition of Review Independence

Harness or gateway labels alone (e.g., `Claude CLI` vs. `Oh-My-Pi CLI`, or `magpie/*` aliases) **do NOT establish review independence**. Valid independent review requires ALL four conditions:

1. **Distinct Effective Underlying Model Family**: `reviewer.effective_model_family != author.effective_model_family` (e.g., `deepseek` vs. `glm` vs. `gemini-neon` vs. `gpt-sol` vs. `composer`). Two different CLI harnesses routing to the same underlying model family (e.g., `Claude CLI → free-glm` reviewing `OMP CLI → free-glm`) are **INVALID**.
2. **Distinct Effective Upstream Provider**: `reviewer.effective_upstream_provider != author.effective_upstream_provider`.
3. **Distinct Authorship & Run Identity**: `reviewer.agent_id != author.agent_id` and `reviewer.run_id != author.run_id`; no self-review of prior commits or synthesis.
4. **Independent Evidence Path**: Reviewer MUST verify from raw frozen refs and committed/promoted git SHAs in a **fresh clean scratch directory** (re-running checks, re-computing SHA-256 hashes, expanding all comment threads) rather than accepting author stdout summaries or shared dirty scratch artifacts.

### 4.2 Observable Provenance & Tiered Fail-Closed Policy

Every review artifact MUST record: `configured_harness`, `configured_model_string`, `terminal_usage_model` (from Multica `issue runs` `usage[].model` where observable), `effective_model_family`, `effective_upstream_provider`, and `provenance_confidence` (`VERIFIED_DIRECT` | `VERIFIED_TERMINAL_USAGE` | `GATEWAY_ALIAS_UNVERIFIED`).

| Review Tier | Applicable Work Packages | Policy When Independence Cannot Be Verified |
| :--- | :--- | :--- |
| **Tier 1 — Routine Verification** | `B2-W0-PERF-BASE`, W1 non-security unit packs (`TAX-ID-LEGACY`, `SURFACES-FEEDS-INDEX`, `PAGEFIND`), routine SP reruns (`SP-01..07`, `SP-09-BASE`, `SP-11`, `SP-07-INCR`) | Requires distinct `(author_agent_id, effective_model_family)` and independent clean-scratch rerun. Where gateway aliases (`group/free-*`) are used, W0 alias-to-model disclosure must confirm distinct underlying model families before routine cross-checking. |
| **Tier 2 — Critical Review (Fail Closed)** | `B2-P1-A` closeout review, W0 qualification (`ERRATA`, `TOOLCHAIN`, `GM-POC`, `FAULT-POC`), security W1 (`CONFIG-DIAG-SEC`, `ATTACH-CONTAIN`), `W2` integration, `W3`/`W6B` Q-PKG, `SP-08`/`G-P11-42`, `SP-10`/`SP-10-SECURITY`, `SP-12`/`SP-12-SECURITY`, `C3-ROUTERS`, `OD10`/`PERF`/`OD08` briefs, `W6B` router integration & regression, `SP-09-FINAL`, `SP-11-BUDGET-GATE`, `W7-CONSOLIDATE`, `W7-FINAL-ACCEPT` | **FAIL CLOSED**: if underlying model/provider independence OR independent evidence path is `GATEWAY_ALIAS_UNVERIFIED` or fails any of the 4 conditions, verdict CANNOT become `ACCEPTED`/`PASS`; review stops as `REVIEW_INDEPENDENCE_UNVERIFIED_BLOCKED` pending verified independent reviewer assignment. |

---

## 5. Subscription-First Model Roster, Telemetry & Cost Semantics Contract (`BLK-06 = B` + `N6`)

### 5.1 Normalized 4-Dimension Telemetry & Cost Taxonomy (`N6`)

1. **Observed Token Counters**: Always quote exact raw counters (`input_tokens`, `cache_read_tokens`, `cache_write_tokens`, `output_tokens`) alongside their exact CLI source (`multica issue usage` vs. standalone CLI).
2. **Multica `cost_usd_ticks` Semantics**: In Multica `0.13.0`, `cost_usd_ticks == 0` accompanied by `uncosted_input_tokens` / `uncosted_output_tokens` means **`UNPRICED_IN_MULTICA (COST_UNKNOWN)`**. It is **strictly forbidden** to represent `cost_usd_ticks == 0` as demonstrated `$0.00` economic cost or zero subscription consumption.
3. **Economic Billing Classes (`BLK-06 = B`)**:
   - `INCLUDED_FREE_ROUTE`: Verified free-tier route with no billed API overage (actual remaining rate/quota pool still `UNKNOWN` until observed).
   - `INCLUDED_SUBSCRIPTION_ALLOWANCE`: Consumes existing paid subscription allowance (e.g., Antigravity, Cursor, Codex). Incremental out-of-pocket overage spend is `$0` **ONLY IF** overage billing is verified OFF / hard-capped at `0`; true amortized subscription cost and remaining allowance remain **`UNKNOWN`** unless directly observed from the provider account.
   - `INCREMENTAL_API_OR_OVERAGE_SPEND`: **FORBIDDEN BY DEFAULT (`$0` authorized)** under `BLK-06 = B`; requires separate explicit Owner approval before any activation. **No automatic paid escalation.**
4. **Telemetry Gaps & Comparison Discipline**:
   - `THEB-26` Run 1 (`01a23462-23d4-72dc-991f-6b419306ef33`) issue-level telemetry (`BLK-09a`) is observed: `482,260` input / `5,441,511` cache_read (`91.86%`) / `126,195` output, wall clock `22m 51s` (`1,371 s`), `provider: "antigravity"`, `model: "gemini-4-neon-xhigh"`, `cost_usd_ticks: 0` → **`COST_UNKNOWN (UNPRICED_IN_MULTICA)`**.
   - Runtime-level telemetry (`BLK-09b`): `multica runtime usage 7a1bfb0e-7b91-4753-a877-7c93a58b851d` returned `[]` despite populated `issue usage THEB-26` — remains **`UNRESOLVED_OPEN`**.
   - **No Controlled-Model Comparison Claim**: Round 1 `THEB-25` (OMP/GLM) and `THEB-26` (Antigravity/Neon) differ in task scope, inputs, and pricing visibility; their raw token numbers MUST NOT be cited as a controlled cross-model cost or efficiency benchmark.

### 5.2 `BLK-06 = B` Candidate Role Roster (Concurrency Not Yet Frozen)

| Role | Baseline / Active Route | Conditional Subscription-First Candidate | Qualification Prerequisite Before Production Dispatch |
| :--- | :--- | :--- | :--- |
| **Integrator (Baseline Preserved)** | `OMP (DevBox)` / `magpie/group/free-glm:high` (`INCLUDED_FREE_ROUTE` comparison baseline) | None required for routine baseline | Preserved unchanged; never self-reviews its own outputs (`N5`). |
| **Planner / Complex Synthesis** | `Antigravity (DevBox)` / `gemini-4-neon-xhigh` (`INCLUDED_SUBSCRIPTION_ALLOWANCE`, cost `UNKNOWN`) | — | Verify remaining subscription quota before heavy synthesis; zero unapproved overage. |
| **Executor** | `Claude (DevBox)` / `group/free-deepseek[1m]` (`INCLUDED_FREE_ROUTE`, concurrency tuning NOT frozen) | `Cursor (DevBox)` / `composer-2.5` **Standard** (`INCLUDED_SUBSCRIPTION_ALLOWANCE` ONLY) | Cursor lane **LOCKED** until W0 verifies actual effective model (`Standard`, NOT `Fast` default), auth, subscription allowance, **zero-overage enforcement**, and independent quota pool. |
| **Independent Reviewer** | Tier 1 Routine: `OMP (DevBox)` / `magpie/group/free-glm:high` (strictly when author != GLM family) | Tier 2 Critical: `Codex (DevBox)` / `gpt-6.2-sol` (`INCLUDED_SUBSCRIPTION_ALLOWANCE` ONLY) or `Antigravity/Neon` (strictly when Planner did not author!) | Codex lane **LOCKED** until W0 verifies actual effective model, auth, subscription allowance, **zero-overage enforcement**, and independent quota pool. |
| **Recovery Executor** | Distinct verified quota-pool route within `BLK-06 = B` ceiling | Bounded manual stop (`Recovery State = EXHAUSTED`, `TERMINAL_BLOCKED`) | Must verify quota-pool independence across `group/free-*` aliases before assuming failover survives gateway depletion; **never escalates to unapproved paid overage**. |

---

## 6. Fenced Recovery Ownership, Isolated Attempt Branches & Stale-Writer Rejection Contract (`N7`)

### 6.1 Explicit Platform Non-Assumptions

Multica `0.13.0` provides **NO native atomic distributed lock/lease** and **NO guaranteed synchronous cancellation acknowledgement** across partitioned hosts or reconnecting daemons. Relying solely on `multica issue runs --active` and `git ls-remote` on a shared mutable task branch creates a TOCTOU dual-writer race whenever a partitioned or stalled old host returns and pushes or comments.

### 6.2 Fenced Single-Promoter Architecture

1. **Isolated Per-Attempt Branches (Zero Shared Mutable Executor Branch)**:
   - Every attempt `e` (monotonic integer `fence_epoch = 1, 2, 3`, bounded by `max_recovery_attempts = 2` → at most 3 total attempts) MUST write EXCLUSIVELY to its own branch:
     `attempt/<wp_id_lower>/e<fence_epoch>-<run_id_short>` (e.g., `attempt/b2-w4-sp04/e2-9f4c2a1b`).
   - Executors **NEVER** push directly to the canonical delivery branch (`r2/sp-04-poc`, `fix/r2-wp-*`, etc.).
2. **Monotonic Fencing Token & Lease Binding**:
   - Recovery Coordinator mints `(active_fence_epoch = prev + 1, active_lease_id = <unique-id>, active_attempt_branch, active_owner_run_id)` and records `superseded_epochs = [1..prev]` in Multica `issue metadata` BEFORE dispatching the replacement attempt.
   - Prior run cancellation (`multica issue cancel-task`) is issued on a best-effort basis and **never assumed synchronously acknowledged**.
   - Every commit on an attempt branch MUST include git trailers:
     - `Suntory-WP-ID: <wp_id>`
     - `Suntory-Fence-Epoch: <epoch>`
     - `Suntory-Lease-ID: <lease_id>`
     - `Suntory-Run-ID: <run_id>`
   - Every checkpoint (`evidence/<wp_id>/.checkpoint.json`, schema `suntory.checkpoint/v2`) and every Multica/GitHub progress comment MUST carry the exact `(fence_epoch, lease_id)` pair (`<!-- suntory-attempt:wp=<wp_id>:epoch=<epoch>:lease=<lease_id> -->`).
3. **3-Layer Stale-Writer Rejection & Single Authorized Promotion**:
   - **Layer 1 (Git Ref Isolation)**: A returning partitioned zombie writer from epoch `k < active_fence_epoch` can only touch its superseded `attempt/<wp>/e<k>-*` branch; it has no path to alter `attempt/<wp>/e<k+1>-*` or the canonical delivery ref.
   - **Layer 2 (Single Authorized Promoter Gate)**: ONLY the designated Promoter (`Suntory Integrator` / Promotion Gate) may promote an attempt SHA to the canonical branch (`git push origin <verified-attempt-sha>:refs/heads/<canonical-branch>` using compare-and-swap `--force-with-lease=<canonical-branch>:<expected-old-sha>` or new-ref creation, NEVER blind `--force`), and ONLY after verifying ALL 6 checks:
     1. `commit_trailer.Suntory-Fence-Epoch == active_fence_epoch` (else **`STALE_EPOCH_REJECTED`**),
     2. `commit_trailer.Suntory-Lease-ID == active_lease_id` (else **`LEASE_MISMATCH_REJECTED`**),
     3. `active_fence_epoch` NOT in `superseded_epochs`,
     4. `checkpoint.fencing.fence_epoch == active_fence_epoch` and `checkpoint.fencing.lease_id == active_lease_id`,
     5. Canonical branch has no conflicting un-reviewed commits,
     6. Secret & local-path redaction check PASS (zero tokens/keys/credentials/private URLs/runtime-local absolute paths in checkpoint JSON or committed evidence).
   - **Layer 3 (Comment & Transition Fencing)**: Reviewer and Integrator ignore and tag any comment whose `epoch < active_fence_epoch` as `STALE_COMMENT_FENCED`, preventing zombie comments from overwriting `Gate Verdict` or triggering bogus transitions.
4. **No Forced Cleanup of Unrecovered Work & Bounded Exhaustion**:
   - Prior `attempt/*` branches are preserved **read-only** for forensic audit (`READ_ONLY_FORENSIC_AUDIT`); recovery NEVER executes `git reset --hard`, `git clean -fd`, or deletes unrecovered branches/worktrees.
   - If a partitioned host holds unpushed local edits, metadata records `unrecovered_local_host_work: true` (`UNRECOVERED_LOCAL_HOST_WORK`) without fabricating or discarding them.
   - When `recovery_attempt_count >= max_recovery_attempts` (`2`), recovery halts cleanly: `Recovery State = EXHAUSTED`, `execution_disposition = TERMINAL_BLOCKED`, `product_gate_verdict = NOT_VERIFIED`, zero further wakeups, and zero unauthorized paid escalation.
5. **Expanded 7-Scenario Synthetic Fault-Injection PoC (`B2-W0-FAULT-POC` — Executed ONLY After Separate `L1` Approval)**:
   1. Mid-task interruption + cross-runtime `suntory.checkpoint/v2` resume onto new `attempt/*/e2-*` branch (zero transcript dependency).
   2. Deterministic product test `FAIL` non-escalation (never misclassified as quota failover).
   3. Multica `Suntory Engineering` fixed `in_progress` handler conflict avoidance test.
   4. Same-host dirty worktree preservation (`checkout-keeps-work-v1`) without forced cleanup.
   5. All-approved-routes-exhausted bounded stop (`Recovery State = EXHAUSTED`, `TERMINAL_BLOCKED`, `Gate Verdict = NOT_VERIFIED`, zero paid escalation).
   6. **Partitioned stale-writer / returning old-host rejection**: Epoch 1 attempts late promotion & comment after Epoch 2 fence increment → rejected (`STALE_EPOCH_REJECTED`, `STALE_COMMENT_FENCED`) while Epoch 1 ref stays preserved read-only.
   7. **Secret-leak checkpoint rejection & unrecovered-work preservation**: Synthetic secret token or runtime-local absolute filesystem path in checkpoint JSON fails pre-commit hygiene gate closed; unpushed prior work is flagged rather than deleted.
