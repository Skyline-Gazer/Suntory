#!/usr/bin/env bash
# REA-WP-01 canonical artifact inventory (fixed field parsing).
set -u
REPO="$1"; OUT="$2"; REFSFILE="$3"
export GIT_OPTIONAL_LOCKS=0
mkdir -p "$OUT"
cd "$REPO" || exit 1
REFS=$(cat "$REFSFILE")

: > "$OUT/all-paths-union.txt"
for r in $REFS; do git ls-tree -r --name-only "$r" 2>/dev/null; done | sort -u > "$OUT/all-paths-union.txt"

: > "$OUT/doc-artifacts.tsv"
printf "path\tref\tblob_sha\tsize\tclass\n" >> "$OUT/doc-artifacts.tsv"
for r in $REFS; do
  git ls-tree -r -l "$r" 2>/dev/null | awk -F'\t' -v ref="$r" '
    {
      meta=$1; path=$2;
      split(meta, m, /[ ]+/);
      sha=m[3]; size=m[4];
      cls="";
      if (path ~ /^docs\/audits\//) cls="audit";
      else if (path ~ /^docs\/analysis\//) cls="analysis";
      else if (path ~ /^docs\/specs\//) cls="spec";
      else if (path ~ /^docs\/plans\//) cls="plan";
      else if (path ~ /^docs\/reports\//) cls="report";
      else if (path ~ /^docs\/evidence\//) cls="evidence";
      else if (path ~ /^dispatch\//) cls="receipt";
      else if (path ~ /^case-studies\//) cls="case-study";
      else if (path ~ /^docs\//) cls="product-doc";
      if (cls != "") printf "%s\t%s\t%s\t%s\t%s\n", path, ref, sha, size, cls;
    }'
done | sort -u -t$'\t' -k1,1 -k3,3 >> "$OUT/doc-artifacts.tsv"

tail -n +2 "$OUT/doc-artifacts.tsv" | cut -f5 | sort | uniq -c | sort -rn > "$OUT/doc-artifacts-by-class.txt"
{
  echo "canonical_refs=$(wc -l < "$REFSFILE")"
  echo "union_paths=$(wc -l < "$OUT/all-paths-union.txt")"
  echo "doc_artifact_rows=$(($(wc -l < "$OUT/doc-artifacts.tsv")-1))"
} > "$OUT/counts.txt"
cat "$OUT/counts.txt"
cat "$OUT/doc-artifacts-by-class.txt"
