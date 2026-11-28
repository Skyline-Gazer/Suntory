# GitHub Projects #3 Reconciliation — Alignment Report

- **Status:** COMPLETED
- **Created:** 2026-11-28
- **Updated:** 2026-11-28
- **Baseline:** `923da07e4b897c3b0040c3647809bf9b6f302f09` (product main; tree-identical to source-equivalent `2a91f32510384f7c26dfa5984ab47721a836ecf2`)
- **Project:** [Suntory Development #3](https://github.com/users/markd3ng/projects/3) (`PVT_kwHODRFUbM4BtfS4`)
- **Related:** [Governance migration report](2026-11-28-document-governance-report.md) · [Evidence index](../evidence/2026-11-28-project-alignment/README.md) · [Baseline audit](../audits/2026-11-28-baseline-quality-audit.md) · [SPEC](../specs/2026-11-27-unified-content-architecture-spec.md) · [PLAN](../plans/2026-11-27-unified-content-contract-plan.md)

## A. Canonical State Verified (VERIFIED_RUNTIME / VERIFIED_STATIC)

- Remote refs after `git fetch --prune` + `ls-remote`: `main = 923da07e…` (tree `37b6f93fbcab09a3c45902a210868667fa6bc3dc`, direct parent `2a91f325…`), `audit-and-analysis = 3e286198d85480909b79e028b3d2767634263ccb` (chain `3e28619 ← 16263cb ← 923ccba ← 7a847be`). The owner-authorized replacement of the two superseded commits (`ea3372de…`, `3f13ad7c…`) holds: replacement tree equals the former final main HEAD tree `37b6f93f`, and its diff vs `2a91f325` touches only `AGENTS.md` (+3/−1) and `rules/project-rules.md` (+109/−0). VERIFIED_RUNTIME locally (`git rev-parse`, `git diff`), cross-checked against `docs/evidence/2026-11-28-document-governance/metrics/github-ref-verification.json` (VERIFIED_STATIC).
- Local sync: `main` was reset to `origin/main` (local copy of superseded `ea3372d` discarded — objects may remain reachable by SHA until GC; not re-introduced into the branch); `audit-and-analysis` was a strict ancestor of origin (0 ahead / 3 behind) and fast-forwarded. Single worktree, clean tree, no stash.
- Product baseline docs on main: AGENTS.md must-follow rule (`audit-and-analysis` exclusive for working docs, §13 reference) and `rules/project-rules.md` §13.1–§13.9 read in full.
- Doc branch content purity: `git ls-tree -r` shows only `docs/` at the branch root — no product source, tests or rules. `main` vs `audit-and-analysis`: zero merge-base ancestry concerns raised; the branch was not merged and main not rewritten in this run.
- SPEC and PLAN on the branch are Status **REVIEW** (no Owner approval recorded); audit doc Status **DRAFT** (coverage gaps). These were treated as research inputs only — no implementation was performed, and SPEC/PLAN were not labeled APPROVED anywhere.

## B. Project Before / After

Before (VERIFIED_RUNTIME, GraphQL): Project #3 open, Private, default Status field (Todo/In Progress/Done), **no Priority field**, items = **0**, no equivalent tasks existed anywhere (issues were disabled: `hasIssuesEnabled=false`, REST issue list empty, 0 PRs). This API's ProjectV2 schema exposes no `draftItems` field, so draft-item enumeration was not possible — the zero item count came from both `gh project view` (Item count 0) and GraphQL `items.nodes=[]`; residual uncertainty about drafts: NOT_VERIFIED (no API surface on this schema).

Repo-settings change: Issues enabled this run (`gh repo edit markd3ng/Suntory --enable-issues`; `hasIssuesEnabled` false → true; `viewerPermission=ADMIN` authorized the change per SPEC §8).

After (VERIFIED_RUNTIME): 8 items linked, mapping 1:1 to canonical docs on `audit-and-analysis` @ `3e286198…`:

| # | Issue | Item ID | Status | Canonical target |
| --- | --- | --- | --- | --- |
| 1 | Baseline Quality Audit — Full Repository Coverage | `PVTI_lAHODRFUbM4BtfS4zhMjWyM` | In Progress | `docs/audits/2026-11-28-baseline-quality-audit.md` |
| 2 | R1 Audit Existing Content Architecture | `PVTI_lAHODRFUbM4BtfS4zhMjW10` | In Progress | SPEC §4.1/4.2/4.5 |
| 3 | R2 Consolidate Content Schema Design | `PVTI_lAHODRFUbM4BtfS4zhMjW5E` | In Progress | SPEC §6 · PLAN Task 2/4 |
| 4 | R3 Review Assets, Data & Configuration | `PVTI_lAHODRFUbM4BtfS4zhMjW7g` | Todo | SPEC §4.3/4.4 |
| 5 | R4 Research Cross-Mode Build Compatibility | `PVTI_lAHODRFUbM4BtfS4zhMjW9g` | Todo | SPEC §7 matrix (NOT_VERIFIED) |
| 6 | R5 Evaluate Unified Content Architecture | `PVTI_lAHODRFUbM4BtfS4zhMjW_g` | In Progress | SPEC §5 A/B/C (Option C drafted) |
| 7 | R6 Produce SPEC, ADR & Research Report | `PVTI_lAHODRFUbM4BtfS4zhMjXBc` | In Progress | SPEC §9 C/D/E/F (SPEC/PLAN drafted) |
| 8 | Engineering Working Document & Evidence Governance | `PVTI_lAHODRFUbM4BtfS4zhMjXDk` | Done | governance report + evidence + this report |

#8 is CLOSED on the tracker: 2 seconds after this run set Status → Done (`project_v2_item_status_changed` 03:19:41Z), the platform automation closed the issue (timeline event `closed`, actor `markd3ng`, 03:19:43Z, no commit). No explicit close was issued by this session; state is consistent with Done. Issues #1–#7 remain OPEN, matching their non-Done statuses.

Status rationale (per SPEC §11 honesty rules): In Progress only where drafted deliverables exist on the branch (SPEC §4/§5/§6, PLAN Tasks 2–4, audit doc 30 findings); Todo where no dedicated work product exists (R3 asset/config review; R4 cross-mode builds — baseline evidence records them NOT_VERIFIED). No task marked Done except #8, whose acceptance is exactly this reconciliation, verified by remote re-read. Priority is recorded as `**Priority:** P0` body line on all eight (project has no Priority field).

## C. Task Mapping Decisions

- Reuse-first: zero pre-existing items/issues/drafts → 8 new issues (#1–#8), no duplicates possible or created; SPEC §8 titles used verbatim for R1–R6; audit task covers findings 1–30 **plus** the audit doc's 未检查 list (utils/organisms/comment/pages/Swup coverage gaps, unrun `node --test` suites, dynamic checks) and is explicitly DRAFT/incomplete.
- #1 acceptance criteria require dynamic verification against a product-branch worktree with results logged under `docs/evidence/2026-11-28-baseline-quality/` per §13.8/§13.9; it must not be closed on static work alone.
- All eight bodies reference canonical paths as permalinks at doc commit `3e286198…` (HEAD at creation time) plus branch-relative links; historical SHAs (`ea3372de…`, `3f13ad7c…`) appear only inside historical/evidence framing, never as "current main".
- Doc-reference sweep (§10 of the runbook): `git grep` across the branch found old `-contract.md` plan path only inside `github-ref-verification.json` historical records, and old SHAs only with historical annotations; no `blob/main` dead links; nothing needed editing — migration commits `16263cb`/`3e28619` had already normalized the docs. The six cited permalinks return HTTP 200 via `gh api contents` (metrics/permalink-checks.txt).

## D. Duplicate Handling

None existed and none were created: Project items went 0 → 8; issue numbers #1–#8 are the only research/audit/governance trackers; #1–#7 intentionally reference no PRs (implementation is not authorized — Gate 4; PLAN remains REVIEW). No npm publish, deploy, ADS session, or product code touched; audit-fix work explicitly deferred (findings list is input to future fix tasks, not executed here).

## E. Evidence Locations

- This report: `docs/reports/2026-11-28-project-alignment-report.md` — pinned permalink recorded in issue #8 body after push.
- Evidence index: [docs/evidence/2026-11-28-project-alignment/README.md](../evidence/2026-11-28-project-alignment/README.md) with `metrics/` snapshots (project-before/after, fields, issues, repo-settings, refs, permalink checks) and `commands/` notes.
- Governance (pre-existing): [report](2026-11-28-document-governance-report.md) · [evidence](../evidence/2026-11-28-document-governance/README.md).
- Baseline audit (pre-existing): [audit](../audits/2026-11-28-baseline-quality-audit.md) · [evidence](../evidence/2026-11-28-baseline-quality/README.md).

## F. Remaining Work (open, unchanged by this run)

1. Close baseline audit coverage gaps + run dynamic verification (#1).
2. Complete R1–R6 research deliverables; ADR and final research report absent (#2–#7).
3. Owner decisions: SPEC Gate 3 approval, then Gate 4 implementation authorization — SPEC/PLAN stay REVIEW until then.
4. Historical SHAs `ea3372de…`/`3f13ad7c…` may remain fetchable by SHA on GitHub (not in main ancestry); tags/CI run for `923da07`: CI status not re-queried this run (governance evidence records "no run returned"); `draftItems` API surface: NOT_VERIFIED (absent from schema).

## G. Final Verdict

**PROJECT_ALIGNED** — Project #3 (sole, reused) now carries exactly the canonical task set mapped 1:1 to canonical `audit-and-analysis` documents; Issues enabled with ADMIN authority; main remains `923da07e…` untouched; doc branch contains docs only; every status is evidence-backed and no unrun verification is claimed as passing.
