# Deliverable 5 — GitHub Governance Integration Specification (Q-GM / MC-18)

> Provenance: Recovered verbatim from `THEB-26` Run 1 (`01a23462-23d4-72dc-991f-6b419306ef33`, comment `01a23476-ade2-76cf-acc9-45d443ca355c`, attachment `01a23476-a945-71e1-8c84-208750d0eb31`). Authorization: `PLANNING_ONLY` — does not authorize engineering execution.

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
