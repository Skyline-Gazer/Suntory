#!/usr/bin/env bash
# Shared harness: PASS / FAIL / INCOMPLETE are distinct, and failures cannot become PASS.
: "${PASS:=0}"
: "${FAIL:=0}"
: "${INCOMPLETE:=0}"

ok() { PASS=$((PASS + 1)); printf 'PASS\t%s\t%s\n' "$1" "${2:-}" | tee -a "$ASSERT"; }
bad() { FAIL=$((FAIL + 1)); printf 'FAIL\t%s\t%s\n' "$1" "${2:-}" | tee -a "$ASSERT"; }
incomplete() { INCOMPLETE=$((INCOMPLETE + 1)); printf 'INCOMPLETE\t%s\t%s\n' "$1" "${2:-}" | tee -a "$ASSERT"; }

require_file() {
  if [ -r "$2" ]; then ok "$1" "$2"; else incomplete "$1" "missing or unreadable $2"; fi
}
require_cmd() {
  if command -v "$2" >/dev/null 2>&1; then ok "$1" "$2"; else incomplete "$1" "missing command $2"; fi
}
assert_eq() { [ "$2" = "$3" ] && ok "$1" "$2" || bad "$1" "expected [$3] got [$2]"; }
assert_ne() { [ "$2" != "$3" ] && ok "$1" "$2" || bad "$1" "did not expect [$3]"; }
assert_file() { [ -f "$2" ] && ok "$1" "$2" || bad "$1" "missing $2"; }
assert_no_file() { [ ! -e "$2" ] && ok "$1" "$2 absent" || bad "$1" "unexpected $2"; }
assert_contains() {
  if [ ! -r "$2" ]; then incomplete "$1" "unreadable $2"; return; fi
  if grep -qF -- "$3" "$2"; then ok "$1"; else bad "$1" "'$3' not in ${2##*/}"; fi
}
assert_not_contains() {
  if [ ! -r "$2" ]; then incomplete "$1" "unreadable $2"; return; fi
  if grep -qF -- "$3" "$2"; then bad "$1" "'$3' present in ${2##*/}"; else ok "$1"; fi
}
assert_hash() {
  if [ ! -r "$2" ]; then incomplete "$1" "missing $2"; return; fi
  local actual
  actual="$(sha256sum "$2" | cut -d' ' -f1)"
  [ "$actual" = "$3" ] && ok "$1" "$actual" || bad "$1" "expected $3 got $actual"
}
finish() {
  if [ "$FAIL" -gt 0 ]; then
    echo "GATE: FAIL ($FAIL failures, $INCOMPLETE incomplete, $PASS passes)"
    exit 1
  fi
  if [ "$INCOMPLETE" -gt 0 ]; then
    echo "GATE: INCOMPLETE ($INCOMPLETE incomplete, $PASS passes)"
    exit 3
  fi
  echo "GATE: PASS ($PASS checks)"
}

harness_selftest() {
  local dir rc
  dir="$(mktemp -d "${TMPDIR:-/tmp}/spoc-selftest.XXXXXX")"
  ( PASS=0; FAIL=0; INCOMPLETE=0; ASSERT="$dir/a.tsv"; . "$ROOT/scripts/lib.sh"; assert_eq "selftest-fail" 1 2; finish ) >/dev/null 2>&1
  rc=$?
  [ "$rc" -eq 1 ] && ok "selftest-failure-propagates" "exit=$rc" || bad "selftest-failure-propagates" "expected 1 got $rc"
  ( PASS=0; FAIL=0; INCOMPLETE=0; ASSERT="$dir/b.tsv"; . "$ROOT/scripts/lib.sh"; require_file "selftest-missing" "$dir/nope"; finish ) >/dev/null 2>&1
  rc=$?
  [ "$rc" -eq 3 ] && ok "selftest-missing-is-incomplete" "exit=$rc" || bad "selftest-missing-is-incomplete" "expected 3 got $rc"
  ( PASS=0; FAIL=0; INCOMPLETE=0; ASSERT="$dir/c.tsv"; . "$ROOT/scripts/lib.sh"; assert_contains "selftest-unreadable" "$dir/nope" "x"; finish ) >/dev/null 2>&1
  rc=$?
  [ "$rc" -eq 3 ] && ok "selftest-unreadable-is-incomplete" "exit=$rc" || bad "selftest-unreadable-is-incomplete" "expected 3 got $rc"
  ( PASS=0; FAIL=0; INCOMPLETE=0; ASSERT="$dir/d.tsv"; . "$ROOT/scripts/lib.sh"; assert_hash "selftest-hash" "$dir/nope" "deadbeef"; finish ) >/dev/null 2>&1
  rc=$?
  [ "$rc" -eq 3 ] && ok "selftest-hash-missing-is-incomplete" "exit=$rc" || bad "selftest-hash-missing-is-incomplete" "expected 3 got $rc"
  rm -rf "$dir"
}

check_artifact_lock() {
  local lock="$ROOT/scripts/artifacts.lock"
  if [ ! -r "$lock" ]; then incomplete "artifact-lock" "missing $lock"; return; fi
  while read -r expected file; do
    [ -z "${expected:-}" ] && continue
    local path="$ROOT/artifacts/$file"
    if [ ! -r "$path" ]; then incomplete "artifact-$file" "missing"; continue; fi
    local actual
    actual="$(sha256sum "$path" | cut -d' ' -f1)"
    [ "$actual" = "$expected" ] && ok "artifact-$file" "$actual" || bad "artifact-$file" "expected $expected got $actual"
  done < "$lock"
}

fresh_consumer() {
  local dest="$1"
  rm -rf "$dest"
  cp -R "$ROOT/consumer" "$dest"
  rm -rf "$dest/node_modules" "$dest/dist" "$dest/.astro" "$dest/package-lock.json" "$dest/pnpm-lock.yaml"
}

installed_matches_tarball() {
  local dir="$1" tgz="$2" prefix="$3"
  local extract="$WORK/tarball-${prefix}"
  rm -rf "$extract"
  mkdir -p "$extract"
  tar -xzf "$tgz" -C "$extract"
  local failed=0
  while IFS= read -r line; do
    local hash rel
    hash="${line%%  *}"
    rel="${line#*  }"
    if [ ! -r "$dir/node_modules/suntory-theme/$rel" ]; then
      bad "${prefix}-installed-file-$rel" "missing"
      failed=1
      continue
    fi
    local actual
    actual="$(sha256sum "$dir/node_modules/suntory-theme/$rel" | cut -d' ' -f1)"
    if [ "$actual" != "$hash" ]; then
      bad "${prefix}-installed-hash-$rel" "expected $hash got $actual"
      failed=1
    fi
  done < <(cd "$extract/package" && find . -type f -print0 | sort -z | xargs -0 sha256sum)
  [ "$failed" -eq 0 ] && ok "${prefix}-installed-contents-match-tarball"
}
