#!/usr/bin/env bash
# R3-D2 ONE-COMMAND REPRODUCTION (fresh directory, locked deps, no /tmp/r03-poc).
# Usage: bash repro.sh [OUTPUT_DIR]
# Path safety (closeout #4): rm -rf NEVER runs on an arbitrary caller string.
# The output root is a private `mktemp -d` staging dir (default) or an explicit
# REPRO_ALLOWED_ROOT override; a caller-supplied OUTPUT_DIR is accepted only when
# the canonical path stays inside that allowed root. Guard behavior is asserted
# by repro-safety.mjs, which runs first inside the copied tree.
set -uo pipefail
SRC="$(cd "$(dirname "$0")" && pwd)"
ALLOWED_ROOT="${REPRO_ALLOWED_ROOT:-$(mktemp -d /tmp/r03-repro-XXXXXX)}"
OUT="${1:-$ALLOWED_ROOT/run}"

case "$OUT" in
  /*) : ;;
  *) echo "REFUSED: OUTPUT_DIR must be an absolute path" >&2; exit 64 ;;
esac
## GUARD-BEGIN ##
ALLOWED_CANON="$(cd "$ALLOWED_ROOT" 2>/dev/null && pwd -P)" || { echo "REFUSED: ALLOWED_ROOT not usable" >&2; exit 64; }
OUT_PRE="$OUT"
if mkdir -p -- "$OUT" 2>/dev/null; then
  OUT_CANON="$(cd -- "$OUT" && pwd -P)"
else
  echo "REFUSED: cannot prepare OUTPUT_DIR '$OUT_PRE'" >&2; exit 64
fi
case "$OUT_CANON" in
  "$ALLOWED_CANON"|"$ALLOWED_CANON"/*) : ;;
  *) echo "REFUSED: OUTPUT_DIR '$OUT_CANON' is outside allowed root '$ALLOWED_CANON' (no rm -rf on arbitrary caller paths)" >&2; exit 64 ;;
esac
rm -rf "$OUT_CANON"
## GUARD-END ##
mkdir -p "$OUT_CANON"

cp -R "$SRC/theme" "$SRC/consumer" "$SRC/fixtures" "$SRC/run-tests.mjs" "$SRC/build-verify.sh" "$OUT_CANON/"
cp "$SRC/d7-compare.mjs" "$OUT_CANON/theme/"
cp "$SRC/repro-safety.mjs" "$OUT_CANON/"
mkdir -p "$OUT_CANON/consumer/vendor"
cd "$OUT_CANON/theme" || exit 1
${NPM_INSTALL:-npm ci --silent} || exit 1
npm run gen:schema || exit 1
npm pack --pack-destination "$OUT_CANON/consumer/vendor" --silent || exit 1
cd "$OUT_CANON/consumer" || exit 1
${NPM_INSTALL:-npm ci --silent} || exit 1
cd "$OUT_CANON" || exit 1
REPRO_SRC="$SRC" node repro-safety.mjs || exit 1
node run-tests.mjs || exit 1
(cd "$OUT_CANON/theme" && node d7-compare.mjs) || exit 1
bash build-verify.sh || exit 1
echo "REPRO_OK $OUT_CANON"
