#!/usr/bin/env bash
# Expand gzipped raw snapshots for reproduction. Does not modify committed files.
# Usage: expand-raw.sh <wp-root> <dest-dir>
set -eu
WP="$1"; DEST="$2"
mkdir -p "$DEST"
while IFS=$'\t' read -r path u_sha u_bytes s_sha s_bytes storage; do
  [ "$storage" = "gzip" ] || continue
  src="$WP/$path.gz"
  out="$DEST/$(basename "$path")"
  gzip -dc "$src" > "$out"
  got=$(sha256sum "$out" | cut -d' ' -f1)
  if [ "$got" != "$u_sha" ]; then
    echo "DIGEST MISMATCH $path: expected $u_sha got $got" >&2
    exit 1
  fi
  echo "ok $path -> $out"
done < "$WP/dispatch/raw-digests.tsv"
