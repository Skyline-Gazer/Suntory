#!/usr/bin/env bash
# Collect per-PR changed files and commits via REST (deterministic pagination).
# Output: one JSON line per PR entry, with pr number attached.
set -u
REPO="Skyline-Gazer/Suntory"
D="$1"
mkdir -p "$D"

collect() {
  local endpoint="$1" out="$2"
  : > "$out"
  for p in $(jq -r '.[].number' "$D/pulls.raw.json" | sort -n); do
    gh api --paginate "repos/$REPO/pulls/$p/$endpoint?per_page=100" \
      --jq ".[] | . + {pr:$p}" 2>/dev/null >> "$out"
  done
}

collect "files" "$D/pr-files.raw.jsonl"
collect "commits" "$D/pr-commits.raw.jsonl"
echo "files_lines=$(wc -l < "$D/pr-files.raw.jsonl") commits_lines=$(wc -l < "$D/pr-commits.raw.jsonl")"
