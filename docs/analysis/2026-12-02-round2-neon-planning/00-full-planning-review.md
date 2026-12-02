# Bootstrap Round 2 — P1: Neon Independent Planning Review (THEB-26)

- **Overall Status**: `INDEPENDENT_PLAN_REVIEW_READY`
- **Authorization Mode**: `PLANNING_ONLY` (does **NOT** authorize engineering execution, task creation/release, agent/workflow edits, or GitHub mutations)
- **Planner**: Suntory Independent Planner (`91354953-96f5-42ef-a9fd-67b33e7bdfa7`)
- **Multica Issue / Run**: `THEB-26` (`01a23462-23a4-7b6d-8257-140b9be19851`) / Run `01a23462-23d4-72dc-991f-6b419306ef33`
- **Canonical Repository**: `https://github.com/Skyline-Gazer/Suntory`
- **Review Date (UTC)**: `2026-12-02`
- **Companion Machine-Readable DAG**: `b2-p1-proposed-execution-dag.json` (attached alongside this report)

---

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

## 2. Deliverable 2 — Independent Findings Discrepancy Matrix (Round 1 Audit vs. GLM THEB-25)

Independently audited every file of GLM Integrator's delivery (`agent/suntory-integrator/ee03c2d3c327@9897f5a4`, 9 files), all 25 Multica issues (`THEB-2..THEB-26`) including full expanded comment threads, run histories, and `issue usage` metrics, plus direct source-code inspection of all 39 files inside `suntory-theme-0.0.0-poc.5.tgz` (`C1`), `0.0.0-poc.6.tgz` (`C2`), and `origin/dev@f3f1c085`.

### 2.1 Product Findings (`RC-01..RC-14`) & Plan Discrepancies

| Item / Finding | Domain | GLM THEB-25 Claim | Neon Independent Verification (Primary Source) | Verdict | Required Correction |
|---|---|---|---|---|---|
| **RC-01** (Taxonomy implicit fallback) | Suntory Product | `src/taxonomy.js:5` & `src/content-tree.js:162` throw `[TAXONOMY_UNKNOWN_TERM]` causing ~257 binding NV rows + 8 gate site failures; WP-01 fixes it. | **Verified in C1 source**, PLUS found two additional defects in `content-tree.js`: (1) `content-tree.js:92` passes locale-prefixed `storageId` into `urlIdFrom` causing doubled prefix `ja/ja/hello` when frontmatter `slug` is omitted; (2) `content-tree.js:171` checks `RESERVED.has(urlId.split("/")[0])`, bypassing reserved-segment checks on non-default locales (`ja/admin.md`). | **REVISE** | Keep RC-01 as P0 root cause; add the `content-tree.js:92` double-locale bug & non-default locale reserved check to `B2-W1-TAX-ID-LEGACY`. |
| **RC-02** (Pagefind missing) | Suntory Product | C1 has no Pagefind integration (`OUT-0398`, `OUT-0354`, `OUT-0496`, SP-10/11). | **Verified** in C1 tarball (0 Pagefind references across 39 files). However, GLM buried **4 missing `index_exports` FAILs** (`OUT-0020/0040/0060/0484`), **1 missing `related` FAIL** (`OUT-0010`), and **2 RSS/Atom sentinel FAILs** (`OUT-0476/0477`) inside vague "SP-10 missing-surface subset" with **zero WP coverage**! | **REVISE** | Keep Pagefind in `B2-W1-PAGEFIND`; explicitly assign `index_exports` (`ICR-OD-07`), `related`, and RSS/Atom sentinels to `B2-W1-SURFACES-FEEDS-INDEX`. |
| **RC-03** (`declaredId` uniqueness) | Suntory Product | `src/content-tree.js` checks `urlId`/`storageId` only, missing `declaredId` collision (`OUT-0342`, `OUT-0414`). | **Verified** in `content-tree.js:129-184`. Note `OUT-0348`/`0349` live in `src/config.js:154-174` (NOT `taxonomy.js`/`content-tree.js` alone), creating an unreported file conflict between GLM's WP-01 and WP-06! | **REVISE** | Split cleanly by actual file ownership: `OUT-0342/0344/0347/0414` in `B2-W1-TAX-ID-LEGACY`; `OUT-0348/0349` in `B2-W1-CONFIG-DIAG-SEC`. |
| **RC-04** (Attachments & legacy gallery) | Suntory Product | C1 lacks attachment publish path, accepts traversal/absolute/encoded refs (`OUT-0369/0371/0373`), rejects contained symlink (`OUT-0368`), hard-rejects legacy gallery (`OUT-0361`). | **Verified** in C1 source (`content-tree.js:61-63`, `legacy.js`). However, `OUT-0361` (legacy gallery per-entry quarantine) belongs to `OD-02/05` (`legacy.js`/`content-tree.js`), NOT `ICR-OD-05` attachment publishing! | **REVISE** | Implement `ICR-OD-05 = A` in standalone `src/attachments.js` (`B2-W1-ATTACH-CONTAIN`); move `OUT-0361` into `B2-W1-TAX-ID-LEGACY` (`legacy.js`/`content-tree.js`) to eliminate file conflict. |
| **RC-05** (Feed identity) | Suntory Product + Contract Tension | Claims `OUT-0389/0408/0409` all FAIL and "C1 violates ICR-OD-09 Option B". | **Two factual corrections from primary evidence**: (1) In `sp-05-poc/outcome-coverage.tsv`, `OUT-0389` is `FAIL`, while `OUT-0408` and `OUT-0409` were `NOT_VERIFIED` (RC-01 cascade), not direct binding FAILs; (2) `C1` (`src/identity.js:53`) emits `urn:suntory:post:<id>:<locale>` with `isPermaLink="false"`, which *already* encodes per-locale distinctness per `ICR-OD-09` (`#15` C40), whereas frozen Q-FIXTURE `OUT-0389`/`OUT-0408` expects literal `urn:post:<declaredId>` (no `suntory:` and no `:<locale>`!). Blindly dropping `:<locale>` breaks `ICR-OD-09` multi-locale distinctness! | **REVISE** | Flag explicit **Contract-vs-Fixture URN Tension** for Owner/Errata resolution in `B2-W0-ERRATA` before `B2-W1-SURFACES-FEEDS-INDEX` executes! |
| **RC-06** (Candidate predates AUTH-08 / Lineage) | Suntory Product + Plan Architecture | Claims `poc.7` must be "rebuilt from `dev f3f1c085`" so `safe-path`/`env-boundary` enter tarball and `SEC-FIX-REGRESSION-PASSED` passes. | **CRITICAL ARCHITECTURAL ERROR REJECTED**: `origin/dev@f3f1c085` is the 501-file Firefly monolith and contains **ZERO** `poc/shared-poc/theme/` source files! `C1`/`C2` live solely on `origin/research/shared-poc-candidates@921d3ec1`. Rebuilding from `dev` is impossible without an explicit lineage decision, AND copying `poc/shared-poc/` onto `dev` does NOT automatically port Firefly `scripts/lib/safe-path.ts` into the 39-file theme tarball. Also GLM missed assigning `RH-33 / G-P11-30` (client import of `suntory-theme/config` succeeding silently) to any concrete code WP! | **REJECT / REDESIGN** | Require explicit Owner lineage decision; fix `G-P11-40`/`SEC-R11-12` + AUTH-08 candidate-surface applicability in `B2-W2-CANDIDATE-INTEGRATE`, and implement `RH-33/G-P11-30` client-import boundary guard in `B2-W1-CONFIG-DIAG-SEC` + `index.js`. |
| **RC-07** (Zero client nav / WP-08) | Suntory Product + Plan Conflict | Puts `WP-08` into `WP-10 (poc.7)` in DAG (`remediation-dependency-graph.md:19`) while omitting `WP-08` from `poc.7` manifest (`candidate-remediation-plan.md:41`). | **Internal contradiction + conflicts with Owner Decision `ICR-OD-10 = B`**: `ICR-OD-10` final selection is STILL `OPEN`! Baking an unchosen router into `poc.7` violates `ICR-OD-10 = B` (which authorizes 4 isolated experimental router variants). | **REJECT / REDESIGN** | Remove router adoption from `poc.7` critical path; run 4 isolated router overlays in parallel (`B2-W4-C3-ROUTERS`) atop frozen `poc.7` after `B2-W0-ERRATA` freezes `A/B/C/D → (a)–(d)` binding. |
| **RC-08** (Config diagnostics / G-P11-42) | Suntory Product + Harness Bug | `OUT-0488`, `OUT-0431`, `OUT-0439` FAIL; assigned to WP-06. | **Confirmed in `src/config.js` & `bin/cli.mjs`**, PLUS uncovered a **cross-gate harness defect GLM missed**: `SP-12` (`evidence/sp-12/outcome-coverage.tsv`) scored `OUT-0488 = PASS` on C1 (checking `exit != 0` only), contradicting `SP-08`'s verified `OUT-0488 = FAIL` (no removed key named)! | **REVISE** | Fix candidate in `B2-W1-CONFIG-DIAG-SEC` (incl. C2 override parity for `poc.8`) AND unify strict `OUT-0488` assertion in `B2-W0-TOOLCHAIN`. |
| **RC-09** (`devPrivatePreview` / WP-07) | Suntory Product + Plan Conflict | `candidate-remediation-plan.md:24` states WP-07 depends on WP-10, while DAG line 24 has `WP07 --> WP10`, and `root-cause-register.tsv` links RC-09 to RC-06. | **Circular/contradictory dependency + file collision**: `src/config.js:230` (`preview: { private: false }`) and `src/publication.js:20` already hold the hook — `devPrivatePreview` is a config toggle inside `src/config.js` (overlapping WP-06!). | **REVISE** | Fold `OUT-0387` cleanly into `B2-W1-CONFIG-DIAG-SEC` (upstream of `B2-W2-CANDIDATE-INTEGRATE`), eliminating both the cycle and the `src/config.js` conflict. |
| **RC-10** (Surface eligibility / WP-02) | Suntory Product + File Ownership Error | Claims WP-02 conflicts with WP-01 on `src/content-tree.js` and must run serially after WP-01; attributes `noindex` leak to missing `publication.js` predicates. | **Partially misdiagnosed**: `src/publication.js:23-33` *already* excludes `noindex`/`unlisted` from `list/sitemap/feed/llms/mirror/search`! Actual causes: `Post.astro:27-35` emits `jsonLd` unconditionally; `Base.astro` omits `og:*`; `respond.js:171` returns raw `entry.body` with `:::`; `paths.js:61` generates tag routes from `publication.html` instead of `publication.list` (`OUT-0350`). **Zero overlap with `src/content-tree.js`!** | **REVISE** | Remove artificial serial dependency on `src/content-tree.js`; run `B2-W1-SURFACES-FEEDS-INDEX` in parallel with `B2-W1-TAX-ID-LEGACY` in Wave 1! |
| **RC-11** (Legacy fail-closed hides downstream surfaces) | Experiment Observability | Correctly identifies `OUT-0266` fail-closed as valid policy (`OD-02/05`) that hides `OUT-0360` / 16 SP-07 state surfaces; proposes mirror probe in harness. | **Verified** against `content-tree.js:149-153` and SP-06/SP-07 evidence. | **ACCEPT** | Embed RC-11 non-legacy mirror probe into `B2-W0-TOOLCHAIN` while keeping `OUT-0266` fail-closed negative controls mandatory. |
| **RC-12** (Harness / Authority record defects) | Contract & Authority Records | Lists 5 items; crucially claims Q-SP `fixture-spec.json` digest `68eee1ec...` is an **"expired reference"** (`过期引用`) and proposes replacing it with `9d8975bf...`; also claims `OUT-0010` (`related`) is only `HARNESS_INFERRED`. | **TWO FACTUAL ERRORS**: (1) Direct read of `origin/research/shared-poc-q-sp:.../fixtures/fixture-spec.json` proves `68eee1ec...` is the file's embedded JSON `"digest"` field while `9d8975bf...` is its raw file SHA-256 — **BOTH are current and valid** (already noted by SP-08/SP-10 Reviewers!); (2) SP-10 explicitly scored `OUT-0010` as a binding `FAIL` (C1 lacks a related-posts surface), not merely a missing probe. `shared-poc-protocol.md §6` absence, C3 identical fixtures, and SP-06 `55 vs 58` count drift are **verified**. | **REVISE** | In `B2-W0-ERRATA`, preserve & label BOTH Q-SP digests distinctly (`spec_payload_digest` vs `file_sha256`), never mark `68eee1ec...` expired; address `OUT-0010` in `B2-W1-SURFACES-FEEDS-INDEX`. |
| **RC-13** (Performance budget gap) | Contract Gap | No frozen numeric thresholds → SP-11 threshold comparison `NOT_VERIFIED`; `OUT-0399` runtime probe minimal. | **Verified** in `THEB-18` and `#15` C64. Under Owner Decision Perf Budget = A, must execute comparative benchmark research (Firefly, Hugo, Astro Minimal, C1, `poc.7`, 4 routers) before proposing budgets. | **ACCEPT (EXPAND)** | Split into `B2-W0-PERF-BASE` (Wave 0) + `B2-W5-PERF-PROPOSAL` (Wave 5) + conditional `B2-W6-SP11-BUDGET-GATE`. |
| **RC-14** (OD blocking / starvation) | Orchestration / Governance | Correctly notes `THEB-6/12/15/17/22/24` had 0 runs / 0 comments. | **Verified**, AND note that Round 1 `THEB-24` deadlocked structurally because `blocked` status does not satisfy Multica `--blocked-by` (MC-04). | **ACCEPT (REDESIGN DAG)** | Decouple `B2-W7-CONSOLIDATE` (fires on any terminal evidence) from `B2-W7-FINAL-ACCEPT` (fires only on all `GATE_ACCEPTANCE=PASS` + all ODs). |

### 2.2 Round 1 Closeout (`THEB-25`) & Multica Orchestration Discrepancies

| Discrepancy | Domain | GLM THEB-25 Claim | Neon Independent Verification | Verdict |
|---|---|---|---|---|
| **THEB-18 (SP-11) "Missing Reviewer Comment"** | GLM Closeout Defect (NOT Multica Bug!) | Claimed Reviewer verdict existed **only** in run `result.output` with NO comment artifact, blaming status/exit timestamp anomaly (`11:04:05` vs `11:04:18`). | **FALSE!** Comment `01a23146-9264-7a5f-941a-e1b65d577e13` (2,933 chars, Suntory Reviewer) **exists** at `11:03:58Z` as a **thread reply** (`--parent`) under Thread 1 (`01a2313d-...`), 7s before status change (`11:04:05Z`) and 20s before run exit (`11:04:18Z`). GLM scanned `--roots-only` without expanding Thread 1, and GLM Reviewer (`THEB-25`) missed the false claim (same-model blindspot)! | **REJECT** |
| **THEB-3..24 Status Arithmetic (`9+7+6+1=23` vs `22`)** | GLM Closeout Defect | Claimed `9 done + 7 blocked + 6 NOT_RUN + 1 coord = 23` across 22 issues; double-counted `SP-03` in both `done` and `blocked`, and labeled `THEB-21`/`THEB-23` (`status=todo`) as `done`. | Verified live Multica statuses for `THEB-3..24` (22 issues): **6 `done`** (`THEB-4,5,14,16,19,20`), **7 `blocked`** (`THEB-7,8,9,10,11,13,18`), **5 `todo`** (`THEB-12,21,22,23,24`), **4 `backlog`** (`THEB-3,6,15,17`). Sum = **22**. | **REJECT** |
| **Work Package Count (`13` vs `12`)** | GLM Plan Defect | Claimed "13 work packages (`WP-01..WP-13`, with `WP-03` merged into `WP-01`)". | 13 numbered slots, only **12** actual WPs. | **REVISE** |
| **Round 2 Rerun Scope & Non-Inheritance** | GLM Plan Defect | `candidate-remediation-plan.md:48` proposed rerunning ONLY FAIL + cascaded NV rows on `SP-02/SP-09/SP-10`; DAG omitted `SP-02/09/10` from Wave B. | Violates artifact non-inheritance: a new tarball digest (`poc.7`) requires re-evaluating **100% of applicable binding rows** across ALL gates (`SP-01..SP-12`), never inheriting `poc.5` PASSes. | **REJECT** |
| **Wave A Queue Delay Attribution** | Multica Orchestration Analysis | Reported "4 executors delayed 33–104 min", marking Concurrency Control `PARTIAL`. | Measured ALL 12 Wave A Executor runs: **9 of 12** queued (`20.9m–103.8m`), and **every single run dispatched within 0–1s** of an Executor slot freeing under `max_concurrent_tasks=3` (plus **51m** serial global Canary wait before Wave A was even queued!). Multica's scheduler latency was 0–1s; bottleneck was Canary serialization + `max_concurrent=3`. | **REVISE** |
| **`delivered_comment_ids: []` across all 35 runs** | Multica Platform Behavior | Reported `delivered_comment_ids: []` on all runs even when comments succeeded. | **VERIFIED** across all 35 pre-B2 runs (`THEB-2..25`). Also `source_task_id` on comments returned `null` in `--compact` reads! Telemetry linkage bug/gap in Multica 0.13.0. | **ACCEPT** |
| **Terminal Status vs. Product Gate Conflation** | Multica Orchestration Design | Treated `SP-01` & `SP-12` (`done`, Gate FAIL) vs. `SP-03..08/11` (`blocked`, Gate FAIL) as benign because comments stated `Gate=FAIL`. | **Structural Risk**: `THEB-24`'s `--blocked-by` already saw `THEB-4 (closed: true)` and `THEB-19 (closed: true)` despite Gate FAIL! Must separate `execution_status` from typed custom property `Gate Verdict` (`PASS`/`FAIL`/`NOT_VERIFIED`) and never let `EVIDENCE_ACCEPTANCE` unblock `GATE_ACCEPTANCE` edges. | **REVISE** |
| **`THEB-12` (`SP-07-INCR`) Workflow Status Trap** | Multica Orchestration Design (MC-03) | Left `THEB-12` at `status=todo`, `assignee=Suntory Executor`, `blocked_by=[THEB-11]`. | Verified: in `Suntory Engineering` workflow, `todo` has `handler: none`, while `in_progress` owns Executor step instructions. When `THEB-11` closes, `THEB-12` auto-enqueues Executor **at `todo`** without `in_progress` step routing! | **NEW FINDING** |
| **`THEB-21/22/23` `mode=once` Wakeup Fragility** | Multica Orchestration Design (MC-05) | Registered `mode=once`, `event=comment.created` for Marty Stogner with instruction "if not decided, keep `todo` and wait" — **no re-arm instruction**. | Verified via `multica issue wakeup list`: a single clarifying question by Owner consumes the `once` wakeup permanently, silently stalling downstream gates. | **NEW FINDING** |
| **54 vs. 44 Remote Refs** | Minor Reporting Precision | `README.md §0` claimed "54 refs"; `THEB-25` Reviewer noted 44 `refs/heads/`. | Verified live: **44** `refs/heads/*`, **0** `refs/tags/*`. Specify exact ref namespace (`refs/heads/*`) in future reports. | **ACCEPT** |

---

## 3. Deliverable 3 — Revised Work-Package Specification (All 14 Required Fields)

All **33** proposed Round 2 work packages across 8 waves (`W0–W7`), with **100% mutually exclusive file ownership** verified against the 39 actual files of `poc/shared-poc/theme/`, are fully specified with all 14 mandatory fields (`id`, `engineering_objective`, `github_issue_and_authority_refs`, `input_baseline_sha`, `prerequisites` with `hard|conditional|informational`, `allowed_modification_scope`, `forbidden_modification_scope`, `expected_artifacts`, `acceptance_criteria`, `negative_tests`, `evidence_requirements`, `recommended_executor_capability`, `independent_reviewer_requirements`, `recovery_checkpoint_requirements`) in the companion machine-readable JSON artifact `b2-p1-proposed-execution-dag.json`.

### Summary Index of Proposed Work Packages (Zero-Overlap Ownership)

| Wave | Stable ID | Track | Hard / Conditional Prerequisites | Exclusive Code / Branch Ownership |
|---|---|---|---|---|
| **W0** | `B2-W0-ERRATA` | Governance | `hard`: Owner P1 approval + lineage/URN rulings | `task-dispatch`: `dispatch/<ts>/**` |
| **W0** | `B2-W0-TOOLCHAIN` | Infrastructure | `hard`: Owner Bootstrap auth; `info`: `B2-W0-ERRATA` | `chore/r2-poc-toolchain`: `poc/shared-poc/toolchain/**` |
| **W0** | `B2-W0-PERF-BASE` | Research | `hard`: Owner Bootstrap auth; `info`: `B2-W0-ERRATA` | `research/r2-perf-benchmark`: `evidence/r2-perf-benchmark/**` |
| **W0** | `B2-W0-GM-POC` | Platform Qual | `hard`: Owner sandbox issue approval | 1 sandbox GH+Multica issue + `evidence/r2-q-gm-poc` |
| **W0** | `B2-W0-FAULT-POC` | Platform Qual | `hard`: Owner sandbox approval | 1 sandbox Multica issue + `sandbox/r2-fault-injection-poc` |
| **W1** | `B2-W1-CONFIG-DIAG-SEC` | Remediation | `hard`: `B2-W0-ERRATA` | `src/config.js`, `src/config.d.ts`, `bin/cli.mjs`, `src/server-boundary.js`, `c2/overrides/src/config.*` |
| **W1** | `B2-W1-TAX-ID-LEGACY` | Remediation | `hard`: `B2-W0-ERRATA` | `src/taxonomy.js`, `src/content-tree.js`, `src/identity.js`, `src/collections.*`, `src/legacy.js` |
| **W1** | `B2-W1-ATTACH-CONTAIN` | Remediation | `hard`: `B2-W0-ERRATA` | `src/attachments.js` (new standalone module; `ICR-OD-05 = A`) |
| **W1** | `B2-W1-SURFACES-FEEDS-INDEX` | Remediation | `hard`: `B2-W0-ERRATA` | `src/publication.js`, `src/paths.js`, `src/respond.js`, `src/data.js`, `src/views/**`, `src/routes/*/index-export*`, `c2/overrides/src/respond.js` |
| **W1** | `B2-W1-PAGEFIND` | Remediation | `hard`: `B2-W0-ERRATA` | `src/search-pagefind.js` (new standalone module) |
| **W2** | `B2-W2-CANDIDATE-INTEGRATE` | Integration | `hard`: all 5 W1 WPs reviewed PASS | `index.js`, `index.d.ts`, `package.json`, `README.md`, `c2/overrides/package.json`, `scripts/build-qpkg-poc7/8.sh`, `artifacts/*-poc.[78].tgz` |
| **W3** | `B2-W3-QPKG-QUAL` | Qualification | `hard`: `B2-W2-CANDIDATE-INTEGRATE`, `B2-W0-TOOLCHAIN` (+ Owner Freeze Gate) | `qualification/r2-qpkg-poc7`: `docs/evidence/r2-qpkg-poc7/**` |
| **W4** | `B2-W4-SP01` .. `B2-W4-SP12` (12 parallel gates) | Shared PoC Gates | `hard`: `B2-W3-QPKG-QUAL` (Owner Freeze) + `B2-W0-TOOLCHAIN` (`poc.8` gates `SP-08` ONLY; **ZERO global Canary barrier**) | 12 isolated branches `r2/sp-01-poc` .. `r2/sp-12-poc`, `evidence/r2-sp-*/**` |
| **W4** | `B2-W4-C3-ROUTERS` | Router Exp (`ICR-OD-10 = B`) | `hard`: `B2-W0-ERRATA` (binding freeze) + `B2-W3-QPKG-QUAL` + `B2-W0-TOOLCHAIN` | `r2/c3-four-routers`: `poc/shared-poc/router-variants/{a,b,c,d}/**`, `evidence/r2-c3-routers/**` |
| **W5** | `B2-W5-SP07-INCR` | Incremental Exp (`AUTH-05`) | `hard`: `B2-W4-SP07-BASE` (`gate_verdict == PASS`, E060 non-bypassable) | `r2/sp-07-incr`: `evidence/r2-sp-07-incr/**` |
| **W5** | `B2-W5-OD10-BRIEF` | Decision Brief | `hard`: `B2-W4-C3-ROUTERS` (`evidence_accepted == true`) | Multica brief + GH `#15` checkpoint |
| **W5** | `B2-W5-PERF-PROPOSAL` | Research Brief | `hard`: `B2-W0-PERF-BASE`, `B2-W4-SP11`, `B2-W4-C3-ROUTERS` | `research/r2-perf-benchmark`: `docs/analysis/r2-performance-budget-proposal.md` |
| **W6** | `B2-W6-OD08-BRIEF` | Decision Brief | `hard`: `B2-W5-SP07-INCR` (`evidence_accepted == true`) | Multica brief + GH `#15` checkpoint |
| **W6** | `B2-W6-SP09-FINAL` | Final Gate | `hard`: Owner `ICR-OD-10` ruling + `B2-W4-SP09-BASE`; `conditional`: `B2-W4-C3-ROUTERS` (if non-MPA chosen) | `r2/sp-09-final`: `evidence/r2-sp-09-final/**` |
| **W6** | `B2-W6-SP11-BUDGET-GATE` | Final Gate | `hard`: `B2-W4-SP11`; `conditional`: Owner numerical budget freeze from `B2-W5-PERF-PROPOSAL` | `r2/sp-11-budget-gate`: `evidence/r2-sp-11-budget-gate/**` |
| **W7** | `B2-W7-CONSOLIDATE` | Consolidation | `hard`: all W4 tasks terminal (`evidence_accepted == true`, PASS or FAIL); `conditional`: W5/W6 if executed | `r2/closeout-consolidation`: `docs/analysis/r2-consolidation/**` |
| **W7** | `B2-W7-FINAL-ACCEPT` | Overall Gate | `hard`: `B2-W7-CONSOLIDATE` + all SP-01..12 `GATE_ACCEPTANCE == PASS` + all 25/25 ODs decided | `r2/final-poc-acceptance`: `docs/analysis/r2-final-acceptance/**` |

---

## 4. Deliverable 4 — Proposed Execution DAG & Critical Path

- **Full machine-readable JSON DAG**: attached as `b2-p1-proposed-execution-dag.json` (validated acyclic, 33 nodes, 72 typed edges: `hard` / `conditional` / `informational`, zero intra-wave file overlap).
- **Canary Redesign**: Eliminates Round 1's 51-minute global `SP-01` serial Canary barrier. Infrastructure validation (`B2-W0-TOOLCHAIN`, `B2-W0-GM-POC`, `B2-W0-FAULT-POC`) and artifact qualification (`B2-W3-QPKG-QUAL`) are decoupled from `SP-01`. Once Owner freezes `poc.7`/`poc.8`, **all 13 Wave 4 tasks (`SP-01..SP-12` + `C3-ROUTERS`) release simultaneously** into native concurrency queues.
- **Primary Critical Path (`CP-1`)**: `Owner P1 Approval → B2-W0-ERRATA → B2-W1-TAX-ID-LEGACY → B2-W2-CANDIDATE-INTEGRATE → B2-W3-QPKG-QUAL (+ Owner Freeze) → B2-W4-SP07-BASE (GATE_PASS) → B2-W5-SP07-INCR → B2-W6-OD08-BRIEF (+ Owner ICR-OD-08) → B2-W7-FINAL-ACCEPT`.
- **Secondary Critical Path (`CP-2`)**: `... → B2-W3-QPKG-QUAL → B2-W4-C3-ROUTERS → B2-W5-OD10-BRIEF (+ Owner ICR-OD-10) → B2-W6-SP09-FINAL → B2-W7-FINAL-ACCEPT`.
- **Anti-Deadlock Guarantee**: `B2-W7-CONSOLIDATE` triggers on terminal evidence (PASS or FAIL) so Wave 4 failures never deadlock closeout as `THEB-24` did in Round 1, while `B2-W7-FINAL-ACCEPT` strictly enforces all-`GATE_ACCEPTANCE = PASS`.

---

## 5. Deliverable 5 — GitHub Governance Integration Specification (Q-GM / MC-18)

### 5.1 Native Capability Classification (Verified against Multica 0.13.0 CLI, Official Docs & `gh 2.46.0`)

| Integration Capability | Classification | Verification Evidence |
|---|---|---|
| GitHub repo pinning & isolated task worktrees (`github_repo` resource with `ref`, `repo checkout`) | `VERIFIED_NATIVE` | `multica project resource list`, `references/projects.md`, `references/runtimes.md` |
| Automatic PR linking (PR title/branch key `THEB-N` or closing keyword) & live PR/CI/conflict snapshots | `VERIFIED_NATIVE` | `multica issue pull-requests --help`, `references/issues.md` (read-only GitHub App) |
| Disabling merge-driven auto-completion (`--pr-auto-complete off`) | `VERIFIED_NATIVE` | `references/issues.md:35-43` (used on Round 1 `THEB-3..24`) |
| PR-condition wakeups (`--until-pr checks\|merged\|conflicts`) | `VERIFIED_NATIVE` | `multica issue wakeup events`, `references/issues.md:450-460` |
| Inbound GitHub webhooks via Autopilot (`--kind webhook --event-filters-file`, `X-GitHub-Delivery` idempotency) | `VERIFIED_NATIVE` | `multica autopilot trigger-add --help`, `references/autopilots.md:70-115` |
| Typed Multica custom issue properties (`property create` admin-only; `issue property set/list`) & KV metadata (`issue metadata set/get`) | `VERIFIED_NATIVE` | `multica property create --help`, `multica issue metadata set --help` (workspace currently has 0 properties defined) |
| GitHub Issues & Organization Project #19 reads/writes via authenticated `gh` CLI (`gh issue`, `gh project item-edit`, `gh api`) | `VERIFIED_CLI_OR_API` | Verified live: `gh auth status` (`scopes: gist, project, read:org, repo, workflow`), `Skyline-Gazer` is `Organization`, Project #19 read succeeded |
| Native bidirectional GitHub Issue ↔ Multica Issue import/sync or GitHub Projects V2 native writeback from Multica server | `UNSUPPORTED` | Official Multica GitHub integration docs confirm read-only App for PR/CI/merge tracking only; no Multica CLI/API command writes GitHub Issues or Projects |
| Live GitHub App installation & webhook delivery audit on `Skyline-Gazer/Suntory` | `UNVERIFIED` | Requires Workspace Settings / GitHub App admin inspection (sandbox PoC `B2-W0-GM-POC` verifies end-to-end) |
| Idempotent GitHub ↔ Multica state reconciliation (replaying missed `gh` writebacks, verifying Owner comment signature on `#15`, preventing duplicate Multica tasks from GitHub issues) | `REQUIRES_ADAPTER` | Implement via thin, deterministic CLI reconciliation script run by Integrator (Native First: no persistent middleware service!) |

### 5.2 End-to-End Traceability Model & Authority Matrix

```
GitHub Issue (#1..#24) ──► GitHub Project #19 Item (PVTI_*) ──► Multica Task (THEB-N / UUID)
    ──► Worktree & Task Branch (r2/*) ──► Commit SHA ──► Pull Request (linked via THEB-N)
    ──► Evidence Pack (SHA256SUMS) ──► Independent Review (cross-provider) ──► Owner Acceptance (GH #15)
```

| State / Entity | Authoritative System | Automated Transition Allowed? | Human Approval Required? |
|---|---|---|---|
| Product Scope, Owner Decisions, Frozen Baselines, Release Sign-off | **GitHub Issues (`#1, #3, #5, #7, #15`) + Frozen Git Refs** | **NO** | **YES (explicit Owner comment on GitHub)** |
| Governance Board Status (`Todo / In Progress / In Review / Done`) | **GitHub Project #19** | Bounded writeback to `In Progress` / `In Review` by Integrator after verified event | **YES for `Done` on governance/release items** |
| Execution Queue, Assignments, Worktrees, Retries, Wakeups, Runs | **Multica (`Suntory` project)** | **YES** (native Multica scheduling & workflow handoffs) | Only for Bootstrap release / escalation (`BLOCKED`) |
| Product Gate Verdict (`PASS / FAIL / NOT_VERIFIED`) & Security Subgate | **Git Evidence Branch (`SHA256SUMS`) + Reviewer Comment** | Written by independent Reviewer to Multica custom property `Gate Verdict` | **YES for Overall PoC Acceptance & SPEC/Gate B** |

### 5.3 Governance Controls (Duplicate Prevention, Blocker Propagation, Sync Recovery, Stable IDs)

1. **Stable Identifier Mapping (Survives Retries & Reassignment)**:
   - Store durable linkage in Multica `issue metadata` (`gh_issue_number`, `gh_project_item_id`, `contract_wp_id`, `dispatch_sha`, `baseline_sha`, `candidate_digest`, `accepted_sha`) AND human-filterable custom properties (`WP ID` text, `Acceptance Type` select `[EVIDENCE, GATE, COORD]`, `Gate Verdict` select `[PENDING, PASS, FAIL, NOT_VERIFIED, BLOCKED_QUOTA]`, `Target Candidate` select `[poc.5, poc.6, poc.7, poc.8]`).
   - All `multica` retries/reassignments operate on the **same Multica issue UUID** and preserve `contract_wp_id` (e.g., `B2-W4-SP04`) as the idempotency key.
2. **Duplicate Task Prevention**: Before creating any Multica issue for `(gh_issue_number, contract_wp_id, target_candidate)`, the Integrator queries `multica issue list --property "WP ID=<id>" --output json`; if a non-cancelled issue exists, refuse creation and reconcile instead.
3. **Blocker & Dependency Propagation**:
   - Multica `--blocked-by` propagates **execution readiness** only (never product acceptance!).
   - Because GitHub Project #19 lacks a `Blocked` column, blocked product gates remain `In Progress` (or `In Review`) on Project #19 with an explicit GitHub issue comment referencing the Multica `THEB-N`, `Gate Verdict = FAIL`, and root cause ID — **never** moved to `Done`.
   - Recommend Owner add `Blocked` status option to Project #19 only after explicit approval (do not mutate during P1).
4. **Sync Failure Detection & Recovery**:
   - Integrator writes a deterministic reconciliation manifest (`sync-ledger.tsv`: `wp_id, multica_id, gh_issue, gh_comment_id, last_synced_sha, sync_status`).
   - Every GitHub comment carries a machine-readable idempotency marker (`<!-- suntory-sync:wp=<id>:sha=<sha>:verdict=<v> -->`). On retry after network/`gh` failure, Integrator queries existing GH comments for that marker before posting — **zero duplicate comments**.
   - **GitHub Security Precondition**: Strongly recommend Owner enable GitHub Branch Protection / Repository Rulesets on `main` and `dev` (currently unprotected — HTTP 404 / `[]`).

---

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

---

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

---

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

## 9. Deliverable 9 — Remaining Blockers & Unresolved Owner Decisions

| ID | Blocker / Decision | Type | Exact Impact | Required Resolution |
|---|---|---|---|---|
| **BLK-01** | **Candidate Source Lineage & AUTH-08 Applicability** (`dev@f3f1c085` vs `research/shared-poc-candidates@921d3ec1`) | **Owner / Architecture Decision** | `dev@f3f1c085` lacks `poc/shared-poc/theme/`. Blocks `B2-W0-ERRATA` and all W1/W2 candidate work. | Owner confirms whether `poc.7` branches from `research/shared-poc-candidates@921d3ec1` (keeping `poc/shared-poc/` isolated from Firefly monolith `dev`, porting only applicable AUTH-08 boundaries like `RH-33` + `SEC-R11-12` into `suntory-theme`) OR grafts `poc/shared-poc/` onto a branch off `dev@f3f1c085`. **Recommended**: branch isolated `poc/r2-candidate-poc7` from `921d3ec1` (disposable candidate lineage) and explicitly record AUTH-08 per-item applicability matrix (`SEC-R11-02/04` Firefly scripts on `dev` vs `SEC-R11-12` + `RH-33` on `poc.7`!). |
| **BLK-02** | **Feed URN Grammar Tension (`OUT-0389`/`OUT-0408` vs `ICR-OD-09`)** | **Owner / Contract Errata Decision** | Q-FIXTURE asserts `urn:post:<declaredId>` (no locale suffix), while `ICR-OD-09` (`#15` C40) mandates distinct stable IDs per locale. Blocks `B2-W1-SURFACES-FEEDS-INDEX`. | Owner approves versioned errata clarifying exact canonical URN format (e.g., `urn:post:<declaredId>` for default/single-locale and `urn:post:<declaredId>:<locale>` for non-default locales, OR uniform `urn:post:<declaredId>:<locale>` with updated Q-FIXTURE errata). |
| **BLK-03** | **`ICR-OD-08` (Incremental Build)** | **OPEN Owner Decision** | Blocks `B2-W7-FINAL-ACCEPT`, SPEC Freeze, Gate B, Release. | Remains `OPEN` until `B2-W4-SP07-BASE` achieves `GATE_ACCEPTANCE = PASS` → `B2-W5-SP07-INCR` (`E060`) → `B2-W6-OD08-BRIEF`. |
| **BLK-04** | **`ICR-OD-10` Final Router Selection** | **OPEN Owner Decision** (Experiment `B` authorized) | Blocks `B2-W6-SP09-FINAL`, `B2-W7-FINAL-ACCEPT`, SPEC Freeze. | Remains `OPEN` until `B2-W4-C3-ROUTERS` completes 4-way comparison → `B2-W5-OD10-BRIEF` → separate Owner ruling on `#15`. |
| **BLK-05** | **Performance Budget Numerical Thresholds** | **NOT_FROZEN** (Research `A` authorized) | Blocks `B2-W6-SP11-BUDGET-GATE` threshold adjudication. | Remains `NOT_VERIFIED` until `B2-W5-PERF-PROPOSAL` delivers comparative data and Owner freezes budgets (or issues explicit measure-only ruling). |
| **BLK-06** | **Paid Model / Runtime Authorization & Quota Independence** | **Owner Resource / Cost Decision** | Blocks activating Cursor Composer 2.5 Standard or Codex/GPT-6.2 Sol High. | Owner approves budget caps & verifies CLI auth/Standard-tier selection for Cursor/Codex, OR limits Round 2 to verified free lanes (`Claude/DeepSeek` + `OMP/GLM` + `Antigravity/Neon`). |
| **BLK-07** | **GitHub Protected Branch Controls Missing** | **Governance Risk** | `main` and `dev` have zero GitHub branch protection rules or rulesets (public repo!). | Recommend Owner enable GitHub rulesets/protection requiring PR + CI on `main` and `dev` before scaling Round 2 parallel agents. |
| **BLK-08** | **Multica Workspace Custom Properties & Workflow Recovery Lane** | **Workspace Admin Config** | Agents cannot create workspace custom property definitions (`WP ID`, `Acceptance Type`, `Gate Verdict`, `Target Candidate`), and `in_progress` fixed handler blocks direct Recovery Executor reassignment. | Owner/Admin creates the 4 custom properties and approves workflow/recovery status rule during Round 2 Bootstrap (not mutated in P1). |
| **BLK-09** | **Post-Run `THEB-26` Metering Readback** | **Telemetry Gap** | `multica issue usage THEB-26` is unobservable until run ends. | Read back `multica issue usage THEB-26` & `runtime usage 7a1bfb0e-...` after `THEB-26` finishes and append to `#28`. |

---

## 10. Deliverable 10 — Proposed Execution Release Criteria (Gate Before Round 2 Engineering Start)

No Round 2 engineering task may be created, released, or executed until **ALL 8** release gates below are satisfied and explicitly authorized by the Owner on GitHub Issue `#15`:

1. **Owner Plan Sign-off**: Owner reviews `THEB-26` (`b2-p1-neon-independent-planning-review.md` + `b2-p1-proposed-execution-dag.json`) and explicitly approves the revised DAG & work-package scope on `#15`.
2. **Contract Ambiguities Resolved**: Owner explicitly rules on **BLK-01** (candidate source lineage + AUTH-08 applicability matrix) and **BLK-02** (Feed URN grammar vs. `OUT-0389`/`OUT-0408`).
3. **Model & Cost Policy Approved**: Owner confirms exact approved agent/runtime roster, concurrency caps, strict cross-provider review pairings, and cost ceilings (free-only vs. explicitly capped paid Cursor/Codex lanes).
4. **Workspace Governance Prepared (Admin-Only)**: Owner creates typed custom properties (`WP ID`, `Acceptance Type`, `Gate Verdict`, `Target Candidate`), cleans duplicate unpinned `Suntory.git` project resource, and optionally enables GitHub branch protection/rulesets on `main` and `dev`.
5. **W0 Qualification Passed**: `B2-W0-ERRATA` (Frozen Contract Pack + `A/B/C/D → (a)–(d)` binding), `B2-W0-TOOLCHAIN` (self-tested shared helpers + unified `OUT-0488`), `B2-W0-GM-POC` (sandbox traceability), and `B2-W0-FAULT-POC` (5 synthetic fault recovery scenarios) independently reviewed `PASS` before Wave 1/4 mass dispatch.
6. **Legacy Round 1 Hygiene Preserved**: Round 1 issues `THEB-3..THEB-24` remain untouched historical records (`THEB-21/22/23` `once` wakeups disabled or reconciled only during explicit Round 2 Bootstrap to prevent accidental stale C1 `THEB-6/15/17` release!).
7. **Artifact Freeze Gate Preserved**: Wave 4 (`SP-01..SP-12`, `C3-ROUTERS`) starts **ONLY AFTER** `B2-W3-QPKG-QUAL` passes independent review AND Owner records explicit `poc.7`/`poc.8` freeze SHA-256 digests on `#15`.
8. **Downstream Scope Boundaries Intact**: `SPEC Freeze`, `Gate B`, `PLAN`, `AUTH-07`, general product implementation, and `Release` remain strictly `LOCKED` and unauthorized.

---

## 11. Final Status

**`INDEPENDENT_PLAN_REVIEW_READY`**

- **Hard Boundaries Verified**: Zero Round 1 tasks released/retried, zero downstream tasks created, zero product code/branch/frozen-evidence mutations (`Suntory` worktree clean at `f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2`), zero Agent/Workflow changes, zero GitHub writes.
- **THEB-26 Status Handling**: Intentionally left at `todo` (per Agent Identity & Instruction Precedence: transitioning to `in_review` in `Suntory Engineering` workflow automatically reassigns and dispatches `Suntory Reviewer`, which is prohibited without explicit Owner authorization under `PLANNING_ONLY`).
- **Next Action Requiring Owner Authorization**: Review this report and `b2-p1-proposed-execution-dag.json`, read back post-run `THEB-26` usage, rule on **BLK-01** (candidate lineage), **BLK-02** (Feed URN grammar), and **BLK-06** (model/cost policy), and issue an explicit Round 2 Bootstrap authorization comment on GitHub Issue `#15`.
