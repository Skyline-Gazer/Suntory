#!/usr/bin/env bash
# REA-WP-01 as-of-cutoff git inventory from pinned snapshot SHAs.
# Usage: git-inventory-pinned.sh <repo> <out> <pinned-shas.txt> <pinned-refs.tsv>
set -u
REPO="$1"; OUT="$2"; SHAS="$3"; REFS="$4"
export GIT_OPTIONAL_LOCKS=0
mkdir -p "$OUT"
cd "$REPO" || exit 1
PIN=$(cat "$SHAS")

git rev-list --no-commit-header --format='%H%x09%P%x09%an%x09%ae%x09%aI%x09%cI%x09%s' $PIN \
  | awk -F'\t' 'NF>=7' > "$OUT/commits.tsv"

git log --no-renames --shortstat --format='COMMIT%x09%H' $PIN \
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

git log --no-renames --format='COMMIT%x09%H' --name-status $PIN --not 9df2a1a2ebe895c277ea267434476acff7758fd6 \
  | awk -F'\t' '/^COMMIT\t/ { sha=substr($0,8); next } NF>=2 { print sha"\t"$1"\t"$2 }' \
  > "$OUT/paths-suntory-window.tsv"

git log --no-renames --format='COMMIT%x09%H' --name-status $PIN --not 5de25c40cf3778451107dd2508e869536dac27ad \
  | awk -F'\t' '/^COMMIT\t/ { sha=substr($0,8); next } NF>=2 { print sha"\t"$1"\t"$2 }' \
  > "$OUT/paths-post-import-window.tsv"

# refs: exclude synthetic merge refs; emit refname|target|commit|<peeled-empty>
awk -F'\t' 'NR==1{next} $1 !~ /\/merge$/ {print $1"|"$3"|commit|"}' "$REFS" > "$OUT/refs.tsv"

# ref -> commit containment, using the pinned target SHA for each ref.
: > "$OUT/ref-commit-pairs.tsv"
awk -F'\t' 'NR==1{next} $1 !~ /\/merge$/ {print $1"\t"$3}' "$REFS" | while IFS=$'\t' read -r ref target; do
  git rev-list "$target" 2>/dev/null | sed "s#^#$ref\t#"
done >> "$OUT/ref-commit-pairs.tsv"

{
  echo "pinned_refs=$(awk -F'\t' 'NR>1 && $1 !~ /\/merge$/' "$REFS" | wc -l)"
  echo "pinned_unique_targets=$(wc -l < "$SHAS")"
  echo "commits_total=$(wc -l < "$OUT/commits.tsv")"
  echo "commit_stats_total=$(wc -l < "$OUT/commit-stats.tsv")"
  echo "paths_suntory_rows=$(wc -l < "$OUT/paths-suntory-window.tsv")"
  echo "paths_post_import_rows=$(wc -l < "$OUT/paths-post-import-window.tsv")"
} > "$OUT/counts.txt"
cat "$OUT/counts.txt"
