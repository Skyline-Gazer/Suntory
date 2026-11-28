Evidence was captured interactively with `gh` (REST + GraphQL Projects V2) and `git` on 2026-11-28 (Asia/Shanghai).
Key commands: `gh repo view --json hasIssuesEnabled`, `gh repo edit --enable-issues`,
`gh api POST repos/markd3ng/Suntory/issues` (x8), `addProjectV2ItemById` (x8),
`updateProjectV2ItemFieldValue` Status (x8), `gh api contents/<path>?ref=3e28619…` (link checks),
`git ls-remote origin`, `git rev-parse 923da07^{tree}`, `git worktree add /tmp/suntory-docs audit-and-analysis`.
Raw outputs are under metrics/. No tokens stored.
issue-8-events.json / issues-list-final.json: REST re-reads after Done mutation; #8 CLOSED via project automation (2s after status write), #1-#7 OPEN.
