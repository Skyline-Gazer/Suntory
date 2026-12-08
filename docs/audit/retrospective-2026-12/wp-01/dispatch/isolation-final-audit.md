# Isolation check: final-audit-worktree

- worktree: /home/ian/workspace/rea/Suntory-rea-audit
- expected HEAD: 5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd
- baseline B: 5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd
- captured_at_utc: 2026-12-08T15:22:40Z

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
?? docs/audit/retrospective-2026-12/wp-01/delta-register.jsonl
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/all-paths-union.txt
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/api-pr-numbers.txt
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/branches.raw.jsonl
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/canonical-refs-with-pr.txt
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/canonical-refs.txt
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/ci-runs.raw.jsonl
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/commits-origin-tags.txt
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/issue-comments.raw.json.gz
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/issues-all.raw.json.gz
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/local-only-tags.txt
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/local-tags.txt
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/origin-ls-remote.raw.txt
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/origin-tag-names.txt
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/pinned-refs.tsv
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/pinned-shas.txt
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/pr-commits.raw.jsonl
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/pr-files.raw.jsonl.gz
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/pr-issue-comments.raw.json.gz
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/pr-ref-numbers.txt
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/pr-review-comments.raw.json.gz
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/pr-reviews.raw.json.gz
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/pulls.raw.json.gz
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/refs-snapshot.txt
?? docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/tags.raw.jsonl
?? docs/audit/retrospective-2026-12/wp-01/dispatch/freeze.json
?? docs/audit/retrospective-2026-12/wp-01/dispatch/isolation-after-readonly-source.json
?? docs/audit/retrospective-2026-12/wp-01/dispatch/isolation-after-readonly-source.md
?? docs/audit/retrospective-2026-12/wp-01/dispatch/isolation-before-audit.json
?? docs/audit/retrospective-2026-12/wp-01/dispatch/isolation-before-audit.md
?? docs/audit/retrospective-2026-12/wp-01/dispatch/isolation-before-source.json
?? docs/audit/retrospective-2026-12/wp-01/dispatch/isolation-before-source.md
?? docs/audit/retrospective-2026-12/wp-01/dispatch/isolation-final-audit.json
?? docs/audit/retrospective-2026-12/wp-01/dispatch/isolation-final-source.json
?? docs/audit/retrospective-2026-12/wp-01/dispatch/isolation-final-source.md
?? docs/audit/retrospective-2026-12/wp-01/dispatch/post-cutoff-delta.jsonl
?? docs/audit/retrospective-2026-12/wp-01/dispatch/raw-digests.tsv
?? docs/audit/retrospective-2026-12/wp-01/dispatch/validation-output.txt
?? docs/audit/retrospective-2026-12/wp-01/evidence.jsonl
?? docs/audit/retrospective-2026-12/wp-01/evidence/artifacts/all-paths-union.txt
?? docs/audit/retrospective-2026-12/wp-01/evidence/artifacts/counts.txt
?? docs/audit/retrospective-2026-12/wp-01/evidence/artifacts/doc-artifacts-by-class.txt
?? docs/audit/retrospective-2026-12/wp-01/evidence/artifacts/doc-artifacts.tsv
?? docs/audit/retrospective-2026-12/wp-01/evidence/git-canonical/commit-stats.tsv
?? docs/audit/retrospective-2026-12/wp-01/evidence/git-canonical/commits.tsv
?? docs/audit/retrospective-2026-12/wp-01/evidence/git-canonical/counts.txt
?? docs/audit/retrospective-2026-12/wp-01/evidence/git-canonical/markers.tsv
?? docs/audit/retrospective-2026-12/wp-01/evidence/git-canonical/paths-post-import-window.tsv.gz
?? docs/audit/retrospective-2026-12/wp-01/evidence/git-canonical/paths-suntory-window.tsv.gz
?? docs/audit/retrospective-2026-12/wp-01/evidence/git-canonical/refs.tsv
?? docs/audit/retrospective-2026-12/wp-01/evidence/git-canonical/sets/archive-v3.txt
?? docs/audit/retrospective-2026-12/wp-01/evidence/git-canonical/sets/docs.txt
?? docs/audit/retrospective-2026-12/wp-01/evidence/git-canonical/sets/orphan-legacy.txt
?? docs/audit/retrospective-2026-12/wp-01/evidence/git-canonical/sets/product.txt
?? docs/audit/retrospective-2026-12/wp-01/evidence/git-canonical/sets/root-02b0.txt
?? docs/audit/retrospective-2026-12/wp-01/evidence/git-canonical/sets/root-4ba2.txt
?? docs/audit/retrospective-2026-12/wp-01/evidence/git-canonical/sets/root-7a84.txt
?? docs/audit/retrospective-2026-12/wp-01/evidence/git-canonical/sets/root-f456.txt
?? docs/audit/retrospective-2026-12/wp-01/evidence/normalized/ci-runs.tsv
?? docs/audit/retrospective-2026-12/wp-01/evidence/normalized/issue-comments.tsv
?? docs/audit/retrospective-2026-12/wp-01/evidence/normalized/issues.tsv
?? docs/audit/retrospective-2026-12/wp-01/evidence/normalized/normalize-summary.json
?? docs/audit/retrospective-2026-12/wp-01/evidence/normalized/pr-commits.tsv
?? docs/audit/retrospective-2026-12/wp-01/evidence/normalized/pr-files.tsv
?? docs/audit/retrospective-2026-12/wp-01/evidence/normalized/pr-review-comments.tsv
?? docs/audit/retrospective-2026-12/wp-01/evidence/normalized/pr-reviews.tsv
?? docs/audit/retrospective-2026-12/wp-01/evidence/normalized/prs.tsv
?? docs/audit/retrospective-2026-12/wp-01/manifest.json
?? docs/audit/retrospective-2026-12/wp-01/plan.md
?? docs/audit/retrospective-2026-12/wp-01/report.md
?? docs/audit/retrospective-2026-12/wp-01/scripts/artifact-inventory.sh
?? docs/audit/retrospective-2026-12/wp-01/scripts/build_expected_ids.py
?? docs/audit/retrospective-2026-12/wp-01/scripts/build_git_evidence.py
?? docs/audit/retrospective-2026-12/wp-01/scripts/build_git_shard.py
?? docs/audit/retrospective-2026-12/wp-01/scripts/collect-pr-files-commits.sh
?? docs/audit/retrospective-2026-12/wp-01/scripts/expand-raw.sh
?? docs/audit/retrospective-2026-12/wp-01/scripts/finalize_evidence.py
?? docs/audit/retrospective-2026-12/wp-01/scripts/git-inventory-canonical.sh
?? docs/audit/retrospective-2026-12/wp-01/scripts/git-inventory-pinned.sh
?? docs/audit/retrospective-2026-12/wp-01/scripts/git-inventory.sh
?? docs/audit/retrospective-2026-12/wp-01/scripts/isolation-check.sh
?? docs/audit/retrospective-2026-12/wp-01/scripts/merge_wp01.py
?? docs/audit/retrospective-2026-12/wp-01/scripts/normalize.py
?? docs/audit/retrospective-2026-12/wp-01/scripts/validate_shards.py
?? docs/audit/retrospective-2026-12/wp-01/shards/CI/generate_ci_shard.py
?? docs/audit/retrospective-2026-12/wp-01/shards/CI/shard-evidence.jsonl
?? docs/audit/retrospective-2026-12/wp-01/shards/CI/shard-manifest.json
?? docs/audit/retrospective-2026-12/wp-01/shards/CI/shard-matrix.tsv
?? docs/audit/retrospective-2026-12/wp-01/shards/CI/shard-report.md
?? docs/audit/retrospective-2026-12/wp-01/shards/DOC/build-doc-shard.py
?? docs/audit/retrospective-2026-12/wp-01/shards/DOC/doc-paths.tsv
?? docs/audit/retrospective-2026-12/wp-01/shards/DOC/exceptions.tsv
?? docs/audit/retrospective-2026-12/wp-01/shards/DOC/shard-evidence.jsonl
?? docs/audit/retrospective-2026-12/wp-01/shards/DOC/shard-manifest.json
?? docs/audit/retrospective-2026-12/wp-01/shards/DOC/shard-matrix.tsv
?? docs/audit/retrospective-2026-12/wp-01/shards/DOC/shard-report.md
?? docs/audit/retrospective-2026-12/wp-01/shards/DOC/source-locators.tsv
?? docs/audit/retrospective-2026-12/wp-01/shards/GIT/expected-commits.txt
?? docs/audit/retrospective-2026-12/wp-01/shards/GIT/expected-refs.txt
?? docs/audit/retrospective-2026-12/wp-01/shards/GIT/refs-matrix.tsv
?? docs/audit/retrospective-2026-12/wp-01/shards/GIT/shard-evidence.jsonl
?? docs/audit/retrospective-2026-12/wp-01/shards/GIT/shard-manifest.json
?? docs/audit/retrospective-2026-12/wp-01/shards/GIT/shard-matrix.tsv
?? docs/audit/retrospective-2026-12/wp-01/shards/GIT/shard-report.md
?? docs/audit/retrospective-2026-12/wp-01/shards/GIT/shard-summary.json
?? docs/audit/retrospective-2026-12/wp-01/shards/ISSUE/analysis-summary.json
?? docs/audit/retrospective-2026-12/wp-01/shards/ISSUE/build_shard.py
?? docs/audit/retrospective-2026-12/wp-01/shards/ISSUE/shard-evidence.jsonl
?? docs/audit/retrospective-2026-12/wp-01/shards/ISSUE/shard-manifest.json
?? docs/audit/retrospective-2026-12/wp-01/shards/ISSUE/shard-matrix.tsv
?? docs/audit/retrospective-2026-12/wp-01/shards/ISSUE/shard-report.md
?? docs/audit/retrospective-2026-12/wp-01/shards/PR/build_pr_shard.py
?? docs/audit/retrospective-2026-12/wp-01/shards/PR/shard-evidence.jsonl
?? docs/audit/retrospective-2026-12/wp-01/shards/PR/shard-manifest.json
?? docs/audit/retrospective-2026-12/wp-01/shards/PR/shard-matrix.tsv
?? docs/audit/retrospective-2026-12/wp-01/shards/PR/shard-report.md
?? docs/audit/retrospective-2026-12/wp-01/shards/RECON/coverage.tsv
?? docs/audit/retrospective-2026-12/wp-01/shards/RECON/expected/CI.expected.txt
?? docs/audit/retrospective-2026-12/wp-01/shards/RECON/expected/DOC.expected-paths.txt
?? docs/audit/retrospective-2026-12/wp-01/shards/RECON/expected/ISC.expected.txt
?? docs/audit/retrospective-2026-12/wp-01/shards/RECON/expected/ISS.expected.txt
?? docs/audit/retrospective-2026-12/wp-01/shards/RECON/expected/PR.expected.txt
?? docs/audit/retrospective-2026-12/wp-01/shards/RECON/expected/PRC.expected.txt
?? docs/audit/retrospective-2026-12/wp-01/shards/RECON/expected/PRR.expected.txt
?? docs/audit/retrospective-2026-12/wp-01/shards/RECON/expected/expected-summary.json
?? docs/audit/retrospective-2026-12/wp-01/shards/RECON/reconciliation.md
?? docs/audit/retrospective-2026-12/wp-01/shards/RECON/validation.json
?? docs/audit/retrospective-2026-12/wp-01/shards/SHARD-CONTRACT.md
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
