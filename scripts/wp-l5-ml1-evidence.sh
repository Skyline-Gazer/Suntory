#!/usr/bin/env bash
# Capture WP-L5-ML1 RED/GREEN and M8 evidence. Run from repo root.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
EVID="$ROOT/scripts/evidence/wp-l5-ml1"
BASE=dd404b35b93ad40df6da595523bab2c4d2b37e2d
export TMPDIR="${TMPDIR:-$ROOT/.scratch/tmp}"
mkdir -p "$EVID"

run_capture() {
	local label=$1
	shift
	echo "=== $label ===" | tee "$EVID/$label.txt"
	echo "CMD: $*" >>"$EVID/$label.txt"
	set +e
	"$@" >>"$EVID/$label.txt" 2>&1
	local ec=$?
	set -e
	echo "EXIT: $ec" >>"$EVID/$label.txt"
	echo "$ec"
}

# M2 RED on base (no getPostUrl)
git -C "$ROOT" stash push -u -m ml1-evidence -- scripts/wp-l5-ml1-url-builder.test.mjs scripts/wp-l5-ml1-wiki-link.test.mjs scripts/wp-l5-ml1-built-artifact.test.mjs 2>/dev/null || true
TEST_FILES=(scripts/wp-l5-ml1-url-builder.test.mjs scripts/wp-l5-ml1-wiki-link.test.mjs)
git -C "$ROOT" checkout "$BASE" -- scripts/wp-l5-ml1-url-builder.test.mjs 2>/dev/null || cp "$EVID/../wp-l5-ml1-url-builder.test.mjs" "$ROOT/scripts/" 2>/dev/null || true

git -C "$ROOT" show "HEAD:scripts/wp-l5-ml1-url-builder.test.mjs" >"$ROOT/scripts/wp-l5-ml1-url-builder.test.mjs" 2>/dev/null || true

# Simpler: save tests from current branch tip before checkout
if [[ -f "$ROOT/.ml1-tests-stash/url-builder.test.mjs" ]]; then
	cp "$ROOT/.ml1-tests-stash/"*.mjs "$ROOT/scripts/"
else
	mkdir -p "$ROOT/.ml1-tests-stash"
	cp "$ROOT/scripts/wp-l5-ml1-"*.test.mjs "$ROOT/.ml1-tests-stash/" 2>/dev/null || true
fi

git -C "$ROOT" worktree add -f "$ROOT/.scratch/ml1-base" "$BASE" 2>/dev/null || true
cp "$ROOT/scripts/wp-l5-ml1-url-builder.test.mjs" "$ROOT/.scratch/ml1-base/scripts/"
cp "$ROOT/scripts/wp-l5-ml1-wiki-link.test.mjs" "$ROOT/.scratch/ml1-base/scripts/" 2>/dev/null || true

echo "M2_RED" >"$EVID/README.txt"
run_capture M2_RED bash -c "cd '$ROOT/.scratch/ml1-base' && node --test scripts/wp-l5-ml1-url-builder.test.mjs"

git -C "$ROOT" worktree remove -f "$ROOT/.scratch/ml1-base" 2>/dev/null || true

run_capture M2_GREEN bash -c "cd '$ROOT' && pnpm test:wp-l5-ml1"

# M1 RED via packed artifact test on base consumer build would require full base build; capture module-level:
run_capture M1_packed_RED bash -c "cd '$ROOT' && ML1_PACKED_DIST='$ROOT/dist' node --test scripts/wp-l5-ml1-built-artifact.test.mjs" || true

# M8
DIST_BASE="$ROOT/.scratch/dist-ml1-base"
DIST_HEAD="$ROOT/.scratch/dist-ml1-head"
rm -rf "$DIST_BASE" "$DIST_HEAD"
git -C "$ROOT" worktree add -f "$ROOT/.scratch/ml1-base-build" "$BASE"
( cd "$ROOT/.scratch/ml1-base-build" && export TMPDIR="$TMPDIR" && pnpm install --frozen-lockfile >/dev/null 2>&1 && pnpm exec astro build --outDir "$DIST_BASE" )
( cd "$ROOT" && export TMPDIR="$TMPDIR" && pnpm exec astro build --outDir "$DIST_HEAD" )
run_capture M8_diff diff -r "$DIST_BASE" "$DIST_HEAD"
git -C "$ROOT" worktree remove -f "$ROOT/.scratch/ml1-base-build" 2>/dev/null || true

echo "Evidence in $EVID"