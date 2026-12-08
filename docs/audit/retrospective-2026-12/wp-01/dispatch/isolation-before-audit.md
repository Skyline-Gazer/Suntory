# Isolation check: audit-writable-before

- worktree: /home/ian/workspace/rea/Suntory-rea-audit
- expected HEAD: 5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd
- baseline B: 5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd
- captured_at_utc: 2026-12-08T15:00:06Z

## cat-file-B-commit
- command: `git cat-file -e 5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd^{commit}`
- exit_code: 0
- stdout:
```
```
- stderr:
```
```
## cat-file-B-type
- command: `git cat-file -t 5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd`
- exit_code: 0
- stdout:
```
commit
```
- stderr:
```
```
## rev-parse-HEAD
- command: `git rev-parse HEAD`
- exit_code: 0
- stdout:
```
5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd
```
- stderr:
```
```
## rev-parse-B-tree
- command: `git rev-parse 5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd^{tree}`
- exit_code: 0
- stdout:
```
9a91e06e1928f55a2088b42f379e4abb22a133a6
```
- stderr:
```
```
## diff-stat-B-HEAD
- command: `git diff --stat 5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd HEAD`
- exit_code: 0
- stdout:
```
```
- stderr:
```
```
## diff-name-status-B-HEAD
- command: `git diff --name-status 5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd HEAD`
- exit_code: 0
- stdout:
```
```
- stderr:
```
```
## diff-exit-code-B-HEAD
- command: `git diff --exit-code 5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd HEAD`
- exit_code: 0
- stdout:
```
```
- stderr:
```
```
## diff-exit-code
- command: `git diff --exit-code`
- exit_code: 0
- stdout:
```
```
- stderr:
```
```
## diff-cached-exit-code
- command: `git diff --cached --exit-code`
- exit_code: 0
- stdout:
```
```
- stderr:
```
```
## status-porcelain
- command: `git status --porcelain=v1 --untracked-files=all`
- exit_code: 0
- stdout:
```
?? docs/audit/retrospective-2026-12/wp-01/dispatch/freeze.json
?? docs/audit/retrospective-2026-12/wp-01/dispatch/isolation-before-audit.json
?? docs/audit/retrospective-2026-12/wp-01/dispatch/isolation-before-source.json
?? docs/audit/retrospective-2026-12/wp-01/dispatch/isolation-before-source.md
?? docs/audit/retrospective-2026-12/wp-01/scripts/isolation-check.sh
```
- stderr:
```
```
## clean-ndx-report-only
- command: `git clean -ndx`
- exit_code: 0
- stdout:
```
Would remove docs/audit/
```
- stderr:
```
```
