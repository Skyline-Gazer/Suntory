#!/usr/bin/env bash
# REA-WP-01 deterministic git inventory over a frozen canonical ref set.
# Usage: git-inventory-canonical.sh <repo> <out> <refs-file>
# Read-only: GIT_OPTIONAL_LOCKS=0; never mutates refs/index.
set -u
REPO="$1"; OUT="$2"; REFSFILE="$3"
B="5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd"
INCEPT="9df2a1a2ebe895c277ea267434476acff7758fd6"
UPSTREAM="5de25c40cf3778451107dd2508e869536dac27ad"
export GIT_OPTIONAL_LOCKS=0
mkdir -p "$OUT"
cd "$REPO" || exit 1
REFS=$(cat "$REFSFILE")

# 1. Commit inventory.
git rev-list --no-commit-header --format='%H%x09%P%x09%an%x09%ae%x09%aI%x09%cI%x09%s' $REFS \
  | awk -F'\t' 'NF>=7' > "$OUT/commits.tsv"

# 2. Per-commit stats.
git log --no-renames --shortstat --format='COMMIT%x09%H' $REFS \
  | awk '
      /^COMMIT\t/ { if (sha!="") print sha"\t"files"\t"ins"\t"del; sha=substr($0,8); files=0; ins=0; del=0; next }
      /changed/ {
        for (i=1;i<=NF;i++) {
          if ($i ~ /^[0-9]+$/ && $(i+1) ~ /^files?/) files=$i;
          if ($(i+1)=="insertions(+)" || $(i+1)=="insertion(+)") ins=$i;
          if ($(i+1)=="deletions(-)" || $(i+1)=="deletion(-)") del=$i;
        }
      }
      END { if (sha!="") print sha"\t"files"\t"ins"\t"del }
    ' > "$OUT/commit-stats.tsv"

# 3. Name-status paths for the Suntory-authored window.
git log --no-renames --format='COMMIT%x09%H' --name-status $REFS --not "$INCEPT" \
  | awk -F'\t' '
      /^COMMIT\t/ { sha=substr($0,8); next }
      NF>=2 { print sha"\t"$1"\t"$2 }
    ' > "$OUT/paths-suntory-window.tsv"

# 4. Name-status paths for post-import window.
git log --no-renames --format='COMMIT%x09%H' --name-status $REFS --not "$UPSTREAM" 2>/dev/null \
  | awk -F'\t' '
      /^COMMIT\t/ { sha=substr($0,8); next }
      NF>=2 { print sha"\t"$1"\t"$2 }
    ' > "$OUT/paths-post-import-window.tsv"

# 5. Ref containment: for each canonical ref, its tip and whether it is a tag.
git for-each-ref --format='%(refname)%x09%(objectname)%x09%(objecttype)%x09%(*objectname)' $REFS > "$OUT/refs.tsv"

# 6. Markers.
{
  echo -e "marker\tsha\tpresent"
  for pair in "B:$B" "INCEPT:$INCEPT" "UPSTREAM:$UPSTREAM"; do
    k=${pair%%:*}; s=${pair#*:}
    if git cat-file -e "$s^{commit}" 2>/dev/null; then p=1; else p=0; fi
    echo -e "$k\t$s\t$p"
  done
} > "$OUT/markers.tsv"

# 7. Counts.
{
  echo "canonical_refs=$(wc -l < "$REFSFILE")"
  echo "commits_total=$(wc -l < "$OUT/commits.tsv")"
  echo "commit_stats_total=$(wc -l < "$OUT/commit-stats.tsv")"
  echo "paths_suntory_rows=$(wc -l < "$OUT/paths-suntory-window.tsv")"
  echo "paths_post_import_rows=$(wc -l < "$OUT/paths-post-import-window.tsv")"
  echo "refs_total=$(wc -l < "$OUT/refs.tsv")"
  echo "suntory_window_commits=$(git rev-list --count $REFS --not $INCEPT)"
  echo "post_import_commits=$(git rev-list --count $REFS --not $UPSTREAM)"
  echo "upstream_history_commits=$(git rev-list --count $REFS -- 5de25c40cf3778451107dd2508e869536dac27ad)"
} > "$OUT/counts.txt"
cat "$OUT/counts.txt"
