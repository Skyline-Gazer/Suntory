#!/usr/bin/env bash
# R3-D2 ONE-COMMAND REPRODUCTION (fresh private workdir, locked deps).
# Usage: bash repro.sh                          # fresh mktemp workdir under ${TMPDIR:-/tmp}
#        REPRO_ALLOWED_ROOT=/safe/dir bash repro.sh   # fresh child of an explicit safe parent
#
# RH-33.1 (P3): there is NO caller-supplied OUTPUT_DIR and NO recursive deletion.
# Every run gets a brand-new directory from `mktemp -d` inside a validated staging
# root, so the harness never removes pre-existing content and no containment check
# can be bypassed. The staging root itself must be absolute, existing, writable,
# not `/`, not `$HOME` (or inside it), not the evidence tree (or inside it).
# Guard behavior is asserted by repro-safety.mjs against the block below verbatim.
set -uo pipefail
SRC="$(cd "$(dirname "$0")" && pwd)"
PARENT="${REPRO_ALLOWED_ROOT:-${TMPDIR:-/tmp}}"

## GUARD-BEGIN ##
case "$PARENT" in
  /*) : ;;
  *) echo "REFUSED: staging root must be an absolute path: '$PARENT'" >&2; exit 64 ;;
esac
PARENT_CANON="$(cd "$PARENT" 2>/dev/null && pwd -P)" || { echo "REFUSED: staging root not usable: '$PARENT'" >&2; exit 64; }
[ "$PARENT_CANON" != "/" ] || { echo "REFUSED: staging root must not be /" >&2; exit 64; }
SRC_CANON="$(cd "$SRC" 2>/dev/null && pwd -P || true)"
if [ -n "$SRC_CANON" ]; then
  case "$PARENT_CANON" in
    "$SRC_CANON"|"$SRC_CANON"/*) echo "REFUSED: staging root must not be inside the evidence tree: '$PARENT_CANON'" >&2; exit 64 ;;
  esac
  case "$SRC_CANON" in
    "$PARENT_CANON"/*) echo "REFUSED: staging root must not contain the evidence tree: '$PARENT_CANON'" >&2; exit 64 ;;
  esac
fi
HOME_CANON="$(cd "$HOME" 2>/dev/null && pwd -P || true)"
if [ -n "$HOME_CANON" ]; then
  case "$PARENT_CANON" in
    "$HOME_CANON"|"$HOME_CANON"/*) echo "REFUSED: staging root must not be \$HOME or inside it: '$PARENT_CANON'" >&2; exit 64 ;;
  esac
fi
[ -d "$PARENT_CANON" ] || { echo "REFUSED: staging root is not a directory: '$PARENT_CANON'" >&2; exit 64; }
[ -w "$PARENT_CANON" ] || { echo "REFUSED: staging root is not writable: '$PARENT_CANON'" >&2; exit 64; }
OUT="$(mktemp -d "$PARENT_CANON/r03-repro-XXXXXX")" || { echo "REFUSED: mktemp failed in '$PARENT_CANON'" >&2; exit 64; }
case "$OUT" in
  "$PARENT_CANON"/*) : ;;
  *) echo "REFUSED: workdir '$OUT' escaped staging root '$PARENT_CANON'" >&2; exit 64 ;;
esac
[ "$OUT" != "$PARENT_CANON" ] || { echo "REFUSED: workdir equals staging root" >&2; exit 64; }
## GUARD-END ##

if [ "${REPRO_GUARD_ONLY:-}" = "1" ]; then echo "GUARD_ONLY $OUT"; exit 0; fi

cp -R "$SRC/theme" "$SRC/consumer" "$SRC/fixtures" "$SRC/run-tests.mjs" "$SRC/build-verify.sh" "$OUT/"
cp "$SRC/d7-compare.mjs" "$OUT/theme/"
cp "$SRC/repro-safety.mjs" "$OUT/"
mkdir -p "$OUT/consumer/vendor"
cd "$OUT/theme" || exit 1
${NPM_INSTALL:-npm ci --silent} || exit 1
npm run gen:schema || exit 1
npm pack --pack-destination "$OUT/consumer/vendor" --silent || exit 1
cd "$OUT/consumer" || exit 1
${NPM_INSTALL:-npm ci --silent} || exit 1
cd "$OUT" || exit 1
REPRO_SRC="$SRC" node repro-safety.mjs || exit 1
node run-tests.mjs || exit 1
(cd "$OUT/theme" && node d7-compare.mjs) || exit 1
bash build-verify.sh || exit 1
echo "REPRO_OK $OUT"
