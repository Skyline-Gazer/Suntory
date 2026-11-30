#!/usr/bin/env bash
# Double-run the deterministic builder and prove byte-identical derived TSVs.
set -eu
HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$HERE"
TMP1="$(mktemp /tmp/p4e-build1.XXXXXX)"
TMP2="$(mktemp /tmp/p4e-build2.XXXXXX)"
trap 'rm -f "$TMP1" "$TMP2"' EXIT

python3 build_p4e.py >/dev/null
sha256sum *.tsv | sort > "$TMP1"
python3 build_p4e.py >/dev/null
sha256sum *.tsv | sort > "$TMP2"

if diff -q "$TMP1" "$TMP2" >/dev/null; then
  MATCH="MATCH YES"
else
  MATCH="MATCH NO"
fi

{
  echo "P4-E builder double-run"
  echo "RUN1 digest $(sha256sum "$TMP1" | cut -d' ' -f1)"
  echo "RUN2 digest $(sha256sum "$TMP2" | cut -d' ' -f1)"
  echo "$MATCH"
  if [ "$MATCH" = "MATCH NO" ]; then diff -u "$TMP1" "$TMP2"; fi
} > "$HERE/reproducibility.log"
cat "$HERE/reproducibility.log"
[ "$MATCH" = "MATCH YES" ]
