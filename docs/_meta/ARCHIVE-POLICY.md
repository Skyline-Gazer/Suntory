# Centralized audit archive policy (`audit-and-analysis`)

This document codifies Owner Instruction — Centralized Audit & Evidence Repository (2026-12-10) for the Suntory repository.

## Branch role

- **Branch**: `audit-and-analysis` on `https://github.com/Skyline-Gazer/Suntory`
- **Baseline tag**: `archive/audit-and-analysis/baseline-2026-12-08` → `393c750da609847d5c7702b9426d40ce5e923615` (frozen research archive before Master Index append)
- **Relationship to `dev` / `main`**: unrelated histories by design; **no merges** into or from product branches.
- **Contents**: documentation and evidence snapshots only (no product source, fixtures, or build configs as the primary payload).

## Mandatory archive scope

Archive originals and revisions of: requirements and research; SPEC/PLAN history; Owner decisions and change records; roadmaps and WP acceptance contracts; PoC, performance, and compatibility evidence; engineering execution and test evidence; independent QA, review, and GATE rulings; defects and remediation; full REA audit packs; progress/closeout reports; Multica V3 validation evidence tied to Suntory execution.

## Master Index and references

- Human index: `docs/MASTER-INDEX.md`
- Machine index: `docs/_meta/manifest.json`
- Every pointer is **`{40-char-commit-sha}:{repo-path}`** (never branch HEAD).
- Cross-branch evidence (e.g. REA on `audit/rea-2026-12`) is cited by **immutable commit SHA** (example REA tip at archive time: `1fd95159a843aecc544b3715a3eebe79f57b01ca`).
- **REA tip tag**: `archive/rea-2026-12/tip-2026-12-10` → `1fd95159a843aecc544b3715a3eebe79f57b01ca`. At REA campaign closeout, pin the final tip with an `archive/rea-2026-12/...` annotated tag on GitHub **before** deleting `audit/rea-2026-12`; index rows must remain reachable via tag objects after branch cleanup.
- **Attempt branch tips**: Round-2 disposable work uses `archive/attempt/<slug>/tip-2026-12-10` (see `docs/_meta/tools/create_attempt_tip_tags.sh`). Pin before deleting matching `attempt/*` branches; manifest `refs.implementation.attempt_tag` cites the tag name.

## Remote auditability

Auditors must complete traceability using **GitHub remote refs only**. Do not rely on local worktrees, agent sessions, unstaged reports, ephemeral CI artifacts, or agent memory as sole proof. Archive file bytes in-git when long-term retention is required.

## Append-only updates

1. Check out `audit-and-analysis` at remote tip (fast-forward only).
2. Add or update docs under `docs/` (index, `_meta`, evidence copies as needed).
3. Run `python3 docs/_meta/tools/verify_index.py` from repo root; fix until exit `0`.
4. Commit and push: `git push canonical HEAD:audit-and-analysis` (**no force-push, no rebase/amend of published archive commits**).
5. After WP completion, GATE ruling, SPEC revision, or Owner Decision: update index + manifest in the same push window.

## Ongoing triggers

| Event | Update |
| --- | --- |
| WP terminal acceptance | Add row refs (implementation SHA, PR, QA receipt) via `archive_snapshot.py` or manual manifest edit |
| GATE decision | Gate row + edges in manifest |
| SPEC / PLAN revision | `spec_revision` field + archived copy path on this branch or pinned SHA on `dev` |
| Owner Decision | Link decision evidence SHA + path |

## Cleanup readiness (pre-large-cleanup checklist)

Before local/remote branch cleanup (REA closeout):

1. All long-lived design and acceptance evidence is on GitHub.
2. Master Index complete and `verify_index.py` passes.
3. No sole-copy evidence remains local-only.
4. Branches/worktrees slated for deletion contain no unpublished required artifacts.
5. Remote `audit-and-analysis` supports independent audit without private dependencies.

## Product code boundary

Product code, runtime fixtures, tests, and CI/build configuration stay on `dev` (and release branches). The archive branch must not become a build or deploy input.

## Prohibited

- Force-push or history rewrite on `audit-and-analysis`
- Storing `node_modules`, build `dist/`, or other reproducible caches
- Credentials, tokens, or private data in committed evidence