# Evidence — Project #3 Reconciliation (2026-11-28)

- **Created:** 2026-11-28 (Asia/Shanghai)
- **Source baseline:** product main `923da07e4b897c3b0040c3647809bf9b6f302f09` (tree `37b6f93fbcab09a3c45902a210868667fa6bc3dc`); docs branch `audit-and-analysis` @ `3e286198d85480909b79e028b3d2767634263ccb`
- **Environment:** Linux x64; `gh` CLI (REST + GraphQL Projects V2, `api.github.com`), git 2.x; account `markd3ng`, `viewerPermission=ADMIN`
- **Related:** [Alignment report](../../reports/2026-11-28-project-alignment-report.md) · [Governance evidence](../2026-11-28-document-governance/README.md) · [Baseline evidence](../2026-11-28-baseline-quality/README.md)

## What was verified

| File | Kind | Integrity |
| --- | --- | --- |
| `metrics/project-before.json` | GraphQL Project V2 fields + empty items + CLI item count, captured before any mutation | VERIFIED_RUNTIME |
| `metrics/project-after.json` | GraphQL items after linking (numbers, states, Status values, item IDs) | VERIFIED_RUNTIME |
| `metrics/project-fields.json` | Project V2 field inventory (default Status single-select; no Priority field) | VERIFIED_RUNTIME |
| `metrics/issues.jsonl` | Created issue number/url/node_id/item_id/status per task | VERIFIED_RUNTIME |
| `metrics/issues-list.json` | REST issue list (8 open, states) | VERIFIED_RUNTIME |
| `metrics/repo-settings.json` | `gh repo view` after enabling Issues (`hasIssuesEnabled=true`, default `main`, `ADMIN`) | VERIFIED_RUNTIME |
| `metrics/refs.txt` | `ls-remote` + local tree SHAs (main unchanged, doc branch head) | VERIFIED_RUNTIME |
| `metrics/permalink-checks.txt` | `contents` HEAD checks: 6 permalinks @ `3e28619…` → HTTP 200; rules anchor @ `923da07…` | VERIFIED_RUNTIME |
| `metrics/project-final.json` | Post-Done GraphQL re-read: 8 items, final statuses, issue states (#8 CLOSED) | VERIFIED_RUNTIME |
| `metrics/issue-8-events.txt` | Timeline showing Done-status write → platform auto-close of issue #8 (no explicit close call) | VERIFIED_RUNTIME |
| `commands/create-link-log.txt` | Per-issue create/link/status results | VERIFIED_RUNTIME |

## Method

Read-only queries first (project view/fields, issue list, repo settings, refs), then authorized mutations only: enable Issues (1), create issues (8), `addProjectV2ItemById` (8), `updateProjectV2ItemFieldValue` Status (8 + 1 for governance Done after this commit pushed and re-read). No history rewrite, no merge, no product code touched, no force-push. Raw command shapes in `commands/README.md`.

## Limitations

- `draftItems` is absent from this GraphQL schema — pre-existing draft items could not be enumerated; CLI "Item count 0" and empty `items.nodes` are the recorded evidence.
- Old superseded commit objects may remain reachable by SHA on the host; outside main ancestry, documented in the governance report.
- GitHub Actions run status for `923da07` was not re-queried here (see governance evidence: no run returned at its verification time).
- Screenshots/logs intentionally omitted (terminal-only workflow); no tokens stored.
