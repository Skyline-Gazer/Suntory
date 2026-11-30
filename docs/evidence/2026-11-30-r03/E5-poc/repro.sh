#!/usr/bin/env bash
# R3-D2 ONE-COMMAND REPRODUCTION (fresh directory, locked deps, no /tmp/r03-poc).
# Usage: bash repro.sh [OUTPUT_DIR]   (default: /tmp/r03-poc-v2-run; wiped first)
set -uo pipefail
SRC="$(cd "$(dirname "$0")" && pwd)"
OUT="${1:-/tmp/r03-poc-v2-run}"
rm -rf "$OUT"
mkdir -p "$OUT"
cp -R "$SRC/theme" "$SRC/consumer" "$SRC/fixtures" "$SRC/run-tests.mjs" "$SRC/build-verify.sh" "$OUT/"
cp "$SRC/d7-compare.mjs" "$OUT/theme/"
mkdir -p "$OUT/consumer/vendor"
cd "$OUT/theme" || exit 1
${NPM_INSTALL:-npm ci --silent} || exit 1
npm run gen:schema || exit 1
npm pack --pack-destination "$OUT/consumer/vendor" --silent || exit 1
cd "$OUT/consumer" || exit 1
${NPM_INSTALL:-npm ci --silent} || exit 1
cd "$OUT" || exit 1
node run-tests.mjs || exit 1
(cd "$OUT/theme" && node d7-compare.mjs) || exit 1
bash build-verify.sh || exit 1
echo "REPRO_OK $OUT"
