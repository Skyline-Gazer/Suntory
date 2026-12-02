# Deliverable 6 — Heterogeneous Model & Runtime Recommendations

> Provenance: Recovered verbatim from `THEB-26` Run 1 (`01a23462-23d4-72dc-991f-6b419306ef33`, comment `01a23476-ade2-76cf-acc9-45d443ca355c`, attachment `01a23476-a945-71e1-8c84-208750d0eb31`). Authorization: `PLANNING_ONLY` — does not authorize engineering execution.

## 6. Deliverable 6 — Heterogeneous Model & Runtime Recommendations

### 6.1 Inventory of Existing Multica Agents & Online Runtimes (Verified Live)

**Existing Agents (Preserved Unchanged During P1)**:
- `Suntory Executor` (`36e9ad7e-...`): `Claude (DevBox)` (`claude 2.1.326`), model `group/free-deepseek[1m]`, `max_concurrent_tasks=3`
- `Suntory Reviewer` (`f2729214-...`): `Oh-My-Pi (DevBox)` (`omp/19.4.0`), model `magpie/group/free-glm`, `thinking_level=high`, `max_concurrent_tasks=2`
- `Suntory Integrator` (`f6f1ad3b-...`): `Oh-My-Pi (DevBox)` (`omp/19.4.0`), model `magpie/group/free-glm`, `thinking_level=high`, `max_concurrent_tasks=1`
- `Suntory Independent Planner` (`91354953-...`): `Antigravity (DevBox)` (`agy 1.5.21`), model `gemini-4-neon-xhigh`, `max_concurrent_tasks=1`

**Online DevBox Runtimes (6)** (`daemon 01a22f2c`): `Antigravity (1.5.21)`, `Claude (2.1.326)`, `Cursor (2026.10.22-27dcf5f)`, `Oh-My-Pi (19.4.0)`, `Codex (0.172.0)`, `Opencode (1.19.6)`. (7 additional runtimes online on `LuLu.local` desktop; DevBox remains canonical for Suntory execution due to Linux/Playwright/daemon continuity.)

### 6.2 Evidence-Based Role & Model Evaluation Matrix

| Role | Primary Candidate | Backup / Alternate | Evidence Basis (Observed vs. Unverified) | Cost & Owner Auth |
|---|---|---|---|---|
| **Planner / Architect** | `Antigravity (DevBox)` + `gemini-4-neon-xhigh` | `OMP (DevBox)` + `free-glm:high` (comparison baseline) | **Observed**: Standalone preflight exit 0 (5.37s, 28,258 tokens); natively dispatched `THEB-26` caught 12+ concrete defects missed by GLM Integrator + GLM Reviewer (`THEB-18` false missing comment, `68eee1ec` dual digest, `dev` vs `Q-PKG` lineage error, `SP-12` weak `OUT-0488`, missing SP-10 `index_exports`/`related`/sentinel FAILs, `content-tree.js:92` bug). Post-run Multica token metering `UNVERIFIED` until `THEB-26` exits. | Antigravity quota/tier — verify remaining quota; **no unapproved paid API fallback** |
| **Integrator (Baseline Preserved)** | `OMP (DevBox)` + `magpie/group/free-glm:high` (**preserved as comparison baseline**) | `Antigravity (DevBox)` + `gemini-4-neon-xhigh` (for complex cross-gate synthesis) | **Observed in Round 1**: 3 coordination/brief runs + 1 closeout run (`9897f5a4`) completed with 0 runtime errors (`335K` total OMP/GLM output tokens across DevBox). **Observed limitations**: missed threaded comment on `THEB-18`, miscounted 22→23 issues, internal WP-07/08/10 contradictions, missed source lineage mismatch. | Free tier (`cost_usd_ticks=0`, `uncosted_*`); zero added cost |
| **Executor (Primary + Parallel Lane)** | Lane 1: `Claude (DevBox)` + `group/free-deepseek[1m]` (keep, test concurrency 4–5); Lane 2 (proposed): `Cursor (DevBox)` + `composer-2.5` **Standard** | `OMP (DevBox)` free aliases (`free-qwen` / `free-deepseek` — verify quota independence!) | **Observed (Claude/DeepSeek)**: 13/13 Round 1 SP/C3 runs completed, 0 errors, strong negative-control rigor (`5.03M` input, `239.9M` cache_read, `1.43M` output, `15m–73m`/run). **Cursor Composer 2.5**: `cursor-agent 2026.10.22` verified installed & online on DevBox, but model catalog, auth, and Standard-vs-Fast selection are **UNVERIFIED**! | DeepSeek lane: free (`uncosted`). **Cursor Composer 2.5 is PAID** (published overage: Standard `$0.50/$2.50` per 1M in/out vs. Fast `$3/$15` — Fast is Cursor default!). **Requires explicit Owner budget ceiling & CLI Standard-tier verification before use!** |
| **Independent Reviewer** | Routine evidence/W1 review: `OMP (DevBox)` + `magpie/group/free-glm:high`; Critical security/final gate & **Closeout Review**: `Codex (DevBox)` + `gpt-6.2-sol` (or `Antigravity/Neon` when Planner did not author!) | Cross-provider pair ensuring **Reviewer provider != Author provider** | **Observed (OMP/GLM)**: Strong mechanical rerun rigor on SP-01..12 (reproduced hashes, rejected weak claims). **Critical Round 1 Failure Mode**: On `THEB-25`, **OMP/GLM reviewed OMP/GLM** and missed all 6+ Integrator closeout defects! **Codex/Sol**: `codex-cli 0.172.0` online on DevBox, but account access/model availability is **UNVERIFIED**. | OMP/GLM: free. **Codex/GPT-6.2 Sol is PAID** — **requires explicit Owner authorization, subscription/API verification, and cost cap** before activating. |
| **Recovery Executor** | Distinct-provider pre-authorized fallback agent (never sharing depleted quota pool!) | Human-assisted recovery runbook if all approved routes exhausted | **Unverified end-to-end** (0 failures in Round 1). Must verify independent quota pools before assuming `free-deepseek` / `free-glm` / `free-qwen` are truly isolated (all route via Magpie/group aliases!). | Must never silently escalate from free tier to paid tier without explicit Owner policy! |

### 6.3 8-Criterion Evaluation Summary

1. **Engineering reliability**: Claude/DeepSeek (`13/13` clean runs, 0 crashes) and OMP/GLM (`17/17` clean runs) verified reliable; Neon verified high precision on forensic code/plan review; Cursor & Codex `UNVERIFIED` on Suntory workloads.
2. **Long-context behavior**: Claude/DeepSeek showed high cache reuse (`97.9%` cache_read ratio: `239.9M / 245.0M`); OMP/GLM showed `97.3%` cache_read (`91.5M / 94.0M`) but exhibited synthesis drift on `THEB-25` across 22 issues.
3. **Tool execution**: All 6 DevBox runtimes advertise identical 13 capabilities (`local-worktree-v1`, `checkout-keeps-work-v1`, `joined-wakeups-v1`, etc.); Cursor/Codex non-interactive tool flags require Bootstrap smoke test.
4. **Quota endurance**: Round 1 never hit quota limits; **quota pool independence across `group/free-*` aliases is UNVERIFIED** — must not assume failover between two `group/free-*` aliases survives shared gateway depletion.
5. **Cost**: Round 1 reported `cost_usd_ticks=0` (`uncosted_*`); Cursor Composer 2.5 Standard/Fast and Codex/Sol are paid and strictly require Owner authorization + explicit cost caps.
6. **Context portability**: Cross-runtime sessions are **NOT portable** (`claude` vs `omp` vs `cursor-agent` vs `agy` vs `codex` use incompatible session stores); portability MUST rely on the model-independent Git + JSON Checkpoint Contract (§7.2).
7. **Structured output reliability**: Neon demonstrated strict schema & cross-check consistency; GLM produced arithmetic/schema drift (`9+7+6+1=23`, `55 vs 58`).
8. **Independence of review**: Enforce **Strict Cross-Provider Review Rule** (`author_provider != reviewer_provider` AND `author_model != reviewer_model`) — fixing Round 1's `THEB-25` GLM-reviews-GLM blindspot!
