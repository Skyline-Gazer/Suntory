#!/usr/bin/env bash
# Shared assertion helpers for the candidate verification recipes.
PASS=0
FAIL=0

ok() { PASS=$((PASS + 1)); printf 'PASS\t%s\t%s\n' "$1" "${2:-}" | tee -a "$ASSERT"; }
bad() { FAIL=$((FAIL + 1)); printf 'FAIL\t%s\t%s\n' "$1" "${2:-}" | tee -a "$ASSERT"; }

assert_eq() { [ "$2" = "$3" ] && ok "$1" "$2" || bad "$1" "expected [$3] got [$2]"; }
assert_ne() { [ "$2" != "$3" ] && ok "$1" "$2" || bad "$1" "did not expect [$3]"; }
assert_file() { [ -f "$2" ] && ok "$1" "$2" || bad "$1" "missing $2"; }
assert_no_file() { [ ! -e "$2" ] && ok "$1" "$2 absent" || bad "$1" "unexpected $2"; }
assert_contains() { { [ -f "$2" ] && grep -qF -- "$3" "$2"; } && ok "$1" || bad "$1" "'$3' not in ${2##*/}"; }
assert_not_contains() { { [ -f "$2" ] && ! grep -qF -- "$3" "$2"; } && ok "$1" || bad "$1" "'$3' present in ${2##*/}"; }
