#!/usr/bin/env bash
# REA-WP-01 / REA-OD-03 mechanical isolation receipt.
# Usage: isolation-check.sh <worktree> <output.json> <label> <expected_head>
# Reads only; never mutates refs/index. GIT_OPTIONAL_LOCKS=0 is set for all git calls.
set -u

WT="$1"; OUT="$2"; LABEL="$3"; EXPECT="$4"
B="5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd"
export GIT_OPTIONAL_LOCKS=0

run() {
  local name="$1"; shift
  local stdout_file; stdout_file="$(mktemp)"
  local stderr_file; stderr_file="$(mktemp)"
  ( cd "$WT" && "$@" ) >"$stdout_file" 2>"$stderr_file"
  local code=$?
  jq -n \
    --arg name "$name" \
    --arg cmd "$*" \
    --arg cwd "$WT" \
    --argjson exit "$code" \
    --rawfile stdout "$stdout_file" \
    --rawfile stderr "$stderr_file" \
    '{name:$name, command:$cmd, cwd:$cwd, exit_code:$exit, stdout:$stdout, stderr:$stderr}'
  rm -f "$stdout_file" "$stderr_file"
}

{
  echo "["
  first=1
  emit() { if [ $first -eq 1 ]; then first=0; else echo ","; fi; run "$@"; }
  emit "cat-file-B-commit" git cat-file -e "$B^{commit}"
  emit "cat-file-B-type" git cat-file -t "$B"
  emit "rev-parse-HEAD" git rev-parse HEAD
  emit "rev-parse-B-tree" git rev-parse "$B^{tree}"
  emit "diff-stat-B-HEAD" git diff --stat "$B" HEAD
  emit "diff-name-status-B-HEAD" git diff --name-status "$B" HEAD
  emit "diff-exit-code-B-HEAD" git diff --exit-code "$B" HEAD
  emit "diff-exit-code" git diff --exit-code
  emit "diff-cached-exit-code" git diff --cached --exit-code
  emit "status-porcelain" git status --porcelain=v1 --untracked-files=all
  emit "clean-ndx-report-only" git clean -ndx
  echo "]"
} > "$OUT"

# Emit a compact human-readable receipt sibling.
{
  echo "# Isolation check: $LABEL"
  echo
  echo "- worktree: $WT"
  echo "- expected HEAD: $EXPECT"
  echo "- baseline B: $B"
  echo "- captured_at_utc: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo
  jq -r '.[] | "## \(.name)\n- command: `\(.command)`\n- exit_code: \(.exit_code)\n- stdout:\n```\n\(.stdout)```\n- stderr:\n```\n\(.stderr)```"' "$OUT"
} > "${OUT%.json}.md"

# Report the key comparisons; do not fail the collector on expected diffs.
jq -r --arg B "$B" --arg expect "$EXPECT" '
  (.[] | select(.name=="rev-parse-HEAD") | .stdout | gsub("\\s";"")) as $head
  | "HEAD=\($head) expected=\($expect) head_matches=\($head==$expect)"' "$OUT"
