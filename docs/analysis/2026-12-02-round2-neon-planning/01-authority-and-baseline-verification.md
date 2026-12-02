# Deliverable 1 — Authority, Baseline, Owner Decisions & Runtime Verification

> Provenance: Recovered verbatim from `THEB-26` Run 1 (`01a23462-23d4-72dc-991f-6b419306ef33`, comment `01a23476-ade2-76cf-acc9-45d443ca355c`, attachment `01a23476-a945-71e1-8c84-208750d0eb31`). Authorization: `PLANNING_ONLY` — does not authorize engineering execution.

## 1. Deliverable 1 — Authority, Baseline, Owner Decisions & Runtime Verification (Gate A)

### 1.1 Runtime & Model Verification (Configured vs. Observable Evidence)

| Dimension | Expected | Verified Value | Evidence Class | Source / Observation |
|---|---|---|---|---|
| Host / OS | DevBox (Linux) | `DevBox` / `Linux 7.0.0-44-generic x86_64` | `VERIFIED_OBSERVABLE` | `uname -a`, `hostname` |
| Multica CLI | `0.13.0` | `multica 0.13.0 (commit 35b54a374, built 2026-11-25T10:20:04Z)` | `VERIFIED_OBSERVABLE` | `"$MULTICA_CLI_PATH" --version` |
| Multica Daemon | Online (DevBox) | `status=running`, `daemon_id=01a22f2c-edfc-74b8-a2bd-5d2b8a2fe773`, `pid=3011396`, `uptime=24h17m36s`, `pending/failed_terminal_report_count=0` | `VERIFIED_OBSERVABLE` | `multica daemon status --output json` |
| Antigravity CLI | `1.5.21` | `1.5.21` (`ANTIGRAVITY_LS_VERSION=cli-1.5.21`, `ANTIGRAVITY_AGENT=1`) | `VERIFIED_OBSERVABLE` | `agy --version`, injected runtime env |
| Runtime Registration | `Antigravity (DevBox)` | `id=7a1bfb0e-7b91-4753-a877-7c93a58b851d`, `provider=antigravity`, `launch_header="agy -p (non-interactive)"`, `status=online` | `VERIFIED_OBSERVABLE` | `multica runtime list --output json` |
| Configured Model | `gemini-4-neon-xhigh` | Agent record `model="gemini-4-neon-xhigh"`, `thinking_level=""`, `max_concurrent_tasks=1` | `VERIFIED_CONFIGURED` | `multica agent list --output json` |
| Active Run Identity | Dispatched `THEB-26` | `task_id=01a23462-23d4-72dc-991f-6b419306ef33`, `attempt=1/2`, `started_at=2026-12-02T01:32:57Z`, `attribution.source=direct_human` (Marty Stogner) | `VERIFIED_OBSERVABLE` | `multica issue runs THEB-26 --output json` |
| In-Session Model Signal | Gemini 4 Neon (XHigh) | Harness settings event reported `Model Selection -> Gemini 4 Neon (XHigh)`; `ANTIGRAVITY_CONVERSATION_ID=d7b451c2-...` | `IN_SESSION_HARNESS_SIGNAL` | Runtime harness session context |
| Provider Billing / Post-Run Usage Metering | Token & cost overhead of `THEB-26` | `multica issue usage THEB-26` returns `0` (`terminal_task_count=0`) and `multica runtime usage 7a1bfb0e-...` returns `[]` mid-run | `UNOBSERVABLE_MID_RUN` | Must be read back **after** `THEB-26` finishes via `multica issue usage THEB-26 --output json` & `multica runtime usage 7a1bfb0e-... --output json` |

> **Verification Hygiene**: Configured model (`gemini-4-neon-xhigh` in Multica agent record) and in-session harness metadata (`Gemini 4 Neon (XHigh)`) are explicitly separated from provider-billed API response logs, which are not accessible from inside the task sandbox.

### 1.2 Remote Branch SHAs & Frozen Artifact Integrity (Independently Re-Verified)

Re-verified via live `git ls-remote --heads --tags origin` (44 remote heads, 0 tags) and direct `git show` byte hashing — **not** copied from historical reports:

| Object / Branch | Live Remote SHA / Digest | Expected / Frozen Ref | Match |
|---|---|---|---|
| `refs/heads/main` (protected product baseline) | `9df2a1a2ebe895c277ea267434476acff7758fd6` | `9df2a1a2...` | MATCH |
| `refs/heads/dev` (post-PR #27 AUTH-08) | `f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2` | `f3f1c085...` | MATCH |
| `refs/heads/fix/shared-poc-security` (PR #27 head) | `552b4f234005972b656623e213de709985432ce0` | `552b4f23...` | MATCH |
| `refs/heads/audit-and-analysis` (frozen research archive) | `2d3be761df75c10dbc72c2dbb0c8573941d47c70` | `2d3be761...` | MATCH |
| `refs/heads/research/integrated-cross-review` | `40b52ec33e75250cd5418921227ac16cc5849ec1` | `40b52ec3...` | MATCH |
| `refs/heads/research/product-trim-decision` | `422cf31e7aa0b4d5dda851062f13c31a34928b59` | `422cf31e...` | MATCH |
| `refs/heads/research/shared-poc-q-fixture` | `0e108359228e834b7d15c85ad58161da1c86f6dd` | `0e108359...` | MATCH |
| `refs/heads/research/shared-poc-candidates` (Q-PKG) | `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa` | `921d3ec1...` | MATCH |
| `refs/heads/research/shared-poc-q-sp` (Q-SP v7) | `8559fc22cf8ec11a7b1b998a280b37d9c8e5ee68` | `8559fc22...` | MATCH |
| `refs/heads/agent/suntory-integrator/ee03c2d3c327` (THEB-25) | `9897f5a4645d01e748044de08f8b19358e5582c7` | `9897f5a4...` | MATCH |
| 13 Round 1 Experiment Branches (`sp-01-poc`..`sp-12-evid`, `c3-router-compare`) | `bcd6066f`, `d62fbe56`, `8cbd769e`, `081c1fde`, `6660a60d`, `cd4274d3`, `bb7a87fd`, `5ae8b41d`, `788f6bfb`, `617e11b9`, `91351b7d`, `647a8ae4`, `22059b07` | 13/13 exact | MATCH |
| C1 `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.5.tgz` | `6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2` (17,827 B, 39 entries) | Frozen Q-PKG C1 | MATCH |
| C2 `poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.6.tgz` | `8ad22bc68619eb711fdd3243d5391d3ada1857dcf7b29423b998ba6b3470ad38` (17,970 B, 39 entries) | Frozen Q-PKG C2 | MATCH |
| Q-FIXTURE `SHA256SUMS` blob | `cc7b6dcfcbe2acc1c94c82343fa9960b375dd74dbcddf3377a772e0a321761b2` (77,672 B) | Frozen Q-FIXTURE | MATCH |
| Q-SP `fixtures/fixture-spec.json` | Raw file SHA-256 `9d8975bfc47800093de6003bef91f66e60926d728d230b35324c7a270105008f` (507,527 B); embedded JSON `"digest"` field = `68eee1ecb9569a981e1283e19dab4d0f06b330072a25130226de4414b8aeb45a` | **BOTH VALID (distinct semantics)** | CLARIFIED |

### 1.3 Repository Governance, GitHub Issues & Project #19 Verification

- **Repository governance files verified**: `AGENTS.md`, `rules/quality.md`, `rules/safety.md` (at `dev@f3f1c085`).
- **Critical GitHub Repository Security Finding**: `Skyline-Gazer/Suntory` is **public** (`private: false`), has **NO classic branch protection** on `main` or `dev` (HTTP 404 from REST API), and **NO repository rulesets** (`[]`). Protected-branch immutability is currently enforced only by convention and agent instructions, not server-side GitHub controls.
- **GitHub Issues verified**: `#1` (Roadmap, 13 comments), `#3` (Product Scope & Trim, 21 comments), `#5` (Content Separation & npm Packaging, 15 comments), `#7` (Engineering Cleanup & Product Acceptance, 15 comments), `#15` (Research & Shared PoC Authority Ledger, 64 comments incl. OD-A..OD-E, AUTH-01..08, C63 THEB-25 summary, C64 Round 1 Owner Decision Consolidation), `#28` (Case Study: Multica, 16 comments), `#29` (Case Study: Suntory, 4 comments), plus open scope issues `#4, #6, #8, #9, #16–#24` and closed `#2`.
- **GitHub Project #19 (`PVT_kwDOEwGMMc4BtsUA`) verified**:
  - Owned by **Organization** `Skyline-Gazer` (`type: "Organization"` — correcting `#28` MC-18's unverified assumption about personal vs. org project webhook support).
  - 14 fields (Status options: `Todo`, `In Progress`, `In Review`, `Done` — note: **no `Blocked` status**; Priority options: `P0`, `P1`, `P2`).
  - 20 items: Issues `#1–#9`, 1 DraftIssue (`Research: Suntory × Firefly product feature audit & alignment (2026-11-29)`), and `#15–#24`. Case Studies `#28` and `#29` are intentionally excluded.
- **Unavailable / Restricted Inputs Explicitly Reported**:
  1. `multica doc list --output json` returned exit 3 (`You do not have permission to access this resource`) — workspace Docs are inaccessible under this task token; no Docs content was assumed or reconstructed.
  2. `shared-poc-protocol.md §6` (cited by 25 rows of Q-FIXTURE `execution-input-contract.tsv`) does not exist in any frozen branch (`audit-and-analysis@2d3be761` or `Q-FIXTURE@0e108359`); executable requirements remain self-contained in TSV `requirement`/`acceptance_plan` columns.
  3. `THEB-26` mid-run token usage is `0` until terminal completion (`UNOBSERVABLE_MID_RUN`).
  4. Multica Project `Suntory` (`9df89b9c-...`) currently carries two duplicate `github_repo` resources: `https://github.com/Skyline-Gazer/Suntory` (pinned `ref: f3f1c085...`) and `https://github.com/Skyline-Gazer/Suntory.git` (unpinned, added `2026-12-01T14:26:33Z`). Not mutated during P1.

### 1.4 Authoritative Resolution of Owner Decisions (Zero Inference)

Resolved verbatim against `audit-and-analysis@2d3be761` (`integrated-decision-register.tsv`, `security-gate-applicability.tsv`) and GitHub Issue `#15` Comment 64 (`2026-12-02T01:10:35Z`):

| Decision | Owner Selection | Authoritative Exact Semantics | Disposition | Execution Authorized Now? |
|---|---|---|---|---|
| **ICR-OD-05** | **A** | Frozen `ICR_25` Option `(a)`: build-copy eligible Page Bundle attachments to `/posts/<id>/<file>` publication namespace with strict containment, protected exclusion, traversal/absolute/percent-encoded local escape rejection, output collision & stale-output checks, and safe contained internal symlink investigation (not unrestricted symlinks). | `ACCEPTED` | **NO** (planning input only) |
| **ICR-OD-10** | **B** | `THEB-23` Path B / `#15` C64: authorize preparation & freeze of explicit `A/B/C/D → (a)–(d)` experimental binding and construction of **four isolated experimental router implementations**: `(a)` Swup+guards, `(b)` Astro ClientRouter+adapter, `(c)` Pure MPA, `(d)` MPA+native cross-doc View Transitions — evaluated on identical content/environment. **Final router selection remains OPEN**; no router adoption or E097/E098/SPEC/Gate B authorization. | `EXPERIMENT_AUTHORIZED` / `FINAL_OPEN` | **NO** (requires plan approval + Bootstrap) |
| **Candidate Remediation** | **A** | `#15` C64: bounded candidate remediation & construction of new `poc.7` (primary) and `poc.8` (upgrade/rollback, if required), keeping `poc.5` (`6d45afad...`) and `poc.6` (`8ad22bc6...`) immutable, with independent Q-PKG qualification and separate Owner freeze before formal Round 2 tests. Explicitly requires verifying actual Q-PKG source lineage vs. `dev@f3f1c085` and AUTH-08 applicability in the packaged artifact. | `CONDITIONAL_AUTHORIZED` | **NO** (gated on P1 review + Bootstrap) |
| **G-P11-42** | **A** | Retain original release-blocking gate `G-P11-42` (`0.1.x → 0.1.y → rollback`, unchanged user content/config hashes, migration diagnostics) and repair `OUT-0488` (removed config key fails with migration diagnostic naming the removed key). `AUTH-07` general migration tooling remains `DEFERRED`. | `ACCEPTED` | **NO** (planning input only) |
| **Performance Budget** | **A** | Authorize bounded comparative benchmark research across Firefly, Hugo, Astro Minimal, C1, new candidate (`poc.7`), and 4 router variants on matched content/environment with comparability disclosures; propose measurement method & quantified numerical budgets for **subsequent separate Owner approval/freeze**. Until frozen, numerical thresholds remain `NOT_VERIFIED`. | `RESEARCH_AUTHORIZED` / `THRESHOLDS_NOT_FROZEN` | **NO** (requires Bootstrap release) |
| **ICR-OD-08** | *(None — OPEN)* | Incremental build default & `--force` removal (`(a)` default off + remove `--force`, `(b)` enable now, `(c)` keep `--force`). Strictly gated on `SP-07-BASE` achieving actual `GATE_ACCEPTANCE = PASS` → `SP-07-INCR` (`E060`, non-bypassable) → `ICR-OD-08-BRIEF`. | `OPEN` | **NO** |

---

### Post-Run Telemetry Addendum (`THEB-26` Run 1 Completed Readback)

Read back after Run 1 (`01a23462-23d4-72dc-991f-6b419306ef33`) terminated (`2026-12-02T01:55:48Z`), via `multica issue runs THEB-26 --output json`, `multica issue usage THEB-26 --output json`, and `multica runtime usage 7a1bfb0e-7b91-4753-a877-7c93a58b851d --output json`:

- **Wall-clock duration**: `22m 51s` (`1,371 s`, `01:32:57Z -> 01:55:48Z`; dispatch wait `0 s`, start latency `1 s`).
- **Terminal-run reported model/provider**: `provider: "antigravity"`, `model: "gemini-4-neon-xhigh"` (now independently verified in Multica terminal run `usage[]`).
- **Measured token usage (`issue usage THEB-26`)**: `input_tokens = 482,260`, `cache_read_tokens = 5,441,511` (`91.86%` cache-read ratio), `cache_write_tokens = 0`, `output_tokens = 126,195`, `cost_usd_ticks = 0` (`uncosted_*`, `metered_task_count = 1`, `unreported_task_count = 0`).
- **Two Multica 0.13.0 Telemetry Findings Observed During Readback**:
  1. `multica runtime usage 7a1bfb0e-7b91-4753-a877-7c93a58b851d` returned `[]` even after `issue usage THEB-26` recorded full usage for that runtime (rollup lag or provider aggregation gap).
  2. `delivered_comment_ids` on Run 2 (`01a23483-312f-...`, triggered by human comment `01a23483-311f-...`) contains `["01a23483-311f-7398-a805-4cf4b07fb9d2"]` — proving `delivered_comment_ids` records **inbound trigger comments delivered to the run**, NOT outbound comments posted by the agent (explaining why all 35 assignment/status-triggered Round 1 runs had `[]`, while outbound comments link via `comment.source_task_id` on non-compact reads).
