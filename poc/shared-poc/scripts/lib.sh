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
require_nonempty() {
  if [ -s "$2" ]; then ok "$1"; else incomplete "$1" "empty $2"; fi
}

fresh_consumer() {
  local dest="$1"
  rm -rf "$dest"
  cp -R "$ROOT/consumer" "$dest"
  rm -rf "$dest/node_modules" "$dest/dist" "$dest/.astro" "$dest/package-lock.json" "$dest/pnpm-lock.yaml"
}
assert_eq() { [ "$2" = "$3" ] && ok "$1" "$2" || bad "$1" "expected [$3] got [$2]"; }
assert_ne() { [ "$2" != "$3" ] && ok "$1" "$2" || bad "$1" "did not expect [$3]"; }
assert_file() { [ -f "$2" ] && ok "$1" "$2" || bad "$1" "missing $2"; }
assert_no_file() { [ ! -e "$2" ] && ok "$1" "$2 absent" || bad "$1" "unexpected $2"; }

assert_contains() {
  if [ ! -r "$2" ]; then incomplete "$1" "unreadable $2"; return; fi
  local rc
  grep -qF -- "$3" "$2"; rc=$?
  case "$rc" in
    0) ok "$1" ;;
    1) bad "$1" "'$3' not in ${2##*/}" ;;
    *) incomplete "$1" "grep failed with exit $rc on ${2##*/}" ;;
  esac
}

assert_not_contains() {
  if [ ! -r "$2" ]; then incomplete "$1" "unreadable $2"; return; fi
  local rc
  grep -qF -- "$3" "$2"; rc=$?
  case "$rc" in
    0) bad "$1" "'$3' present in ${2##*/}" ;;
    1) ok "$1" ;;
    *) incomplete "$1" "grep failed with exit $rc on ${2##*/}" ;;
  esac
}

assert_hash() {
  if [ ! -r "$2" ]; then incomplete "$1" "missing $2"; return; fi
  local actual
  actual="$(sha256sum "$2" | cut -d' ' -f1)"
  [ "$actual" = "$3" ] && ok "$1" "$actual" || bad "$1" "expected $3 got $actual"
}

assert_inventory_equal() {
  local expected actual
  expected="$(cd "$2" && find . -type f | sort)"
  actual="$(cd "$3" && find . -type f | sort)"
  if [ "$expected" = "$actual" ]; then
    ok "$1"
  else
    bad "$1" "inventory differs"
    diff <(printf '%s\n' "$expected") <(printf '%s\n' "$actual") >&2 || true
  fi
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

check_artifact_lock() {
  local lock="$ROOT/scripts/artifacts.lock"
  if [ ! -r "$lock" ]; then bad "artifact-lock" "missing $lock"; return; fi
  local lines
  lines="$(grep -cve '^[[:space:]]*$' "$lock" || true)"
  [ "$lines" -eq 6 ] && ok "artifact-lock-count" "6" || bad "artifact-lock-count" "expected 6 got $lines"
  local seen=""
  while IFS= read -r line; do
    [ -z "$line" ] && continue
    if ! printf '%s\n' "$line" | grep -Eq '^[0-9a-f]{64}  suntory-theme-0\.0\.0-poc\.[1-6]\.tgz$'; then
      bad "artifact-lock-line" "malformed or unsafe: $line"
      continue
    fi
    local hash file
    hash="${line%%  *}"
    file="${line#*  }"
    case "$file" in
      */*|*..*) bad "artifact-lock-path" "unsafe $file"; continue ;;
    esac
    case " $seen " in
      *" $file "*) bad "artifact-lock-duplicate" "$file"; continue ;;
    esac
    seen="$seen $file "
    local path="$ROOT/artifacts/$file"
    if [ ! -r "$path" ]; then incomplete "artifact-$file" "missing"; continue; fi
    local actual
    actual="$(sha256sum "$path" | cut -d' ' -f1)"
    [ "$actual" = "$hash" ] && ok "artifact-$file" "$actual" || bad "artifact-$file" "expected $hash got $actual"
  done < "$lock"
  local n
  for n in 1 2 3 4 5 6; do
    local expected="suntory-theme-0.0.0-poc.$n.tgz"
    printf '%s\n' "$seen" | grep -q " $expected " || bad "artifact-lock-expected-$expected" "missing from lock"
  done
}

installed_matches_tarball() {
  local dir="$1" tgz="$2" prefix="$3"
  local extract="$WORK/tarball-${prefix}"
  rm -rf "$extract"
  mkdir -p "$extract"
  if ! tar -xzf "$tgz" -C "$extract" >/dev/null 2>&1; then
    bad "${prefix}-extract" "tar extraction failed"
    return
  fi
  if [ ! -d "$extract/package" ]; then
    bad "${prefix}-extract" "missing package/ after extraction"
    return
  fi
  assert_inventory_equal "${prefix}-inventory" "$extract/package" "$dir/node_modules/suntory-theme"
  local failed=0
  while IFS= read -r rel; do
    local expected actual
    expected="$(sha256sum "$extract/package/$rel" | cut -d' ' -f1)"
    if [ ! -r "$dir/node_modules/suntory-theme/$rel" ]; then
      bad "${prefix}-hash-$rel" "missing installed file"
      failed=1
      continue
    fi
    actual="$(sha256sum "$dir/node_modules/suntory-theme/$rel" | cut -d' ' -f1)"
    if [ "$actual" != "$expected" ]; then
      bad "${prefix}-hash-$rel" "expected $expected got $actual"
      failed=1
    fi
  done < <(cd "$extract/package" && find . -type f | sed 's|^\./||' | sort)
  [ "$failed" -eq 0 ] && ok "${prefix}-hashes"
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
  ( PASS=0; FAIL=0; INCOMPLETE=0; ASSERT="$dir/d.tsv"; . "$ROOT/scripts/lib.sh"; assert_not_contains "selftest-grep-error" "$dir" "x"; finish ) >/dev/null 2>&1
  rc=$?
  [ "$rc" -eq 3 ] && ok "selftest-grep-error-is-incomplete" "exit=$rc" || bad "selftest-grep-error-is-incomplete" "expected 3 got $rc"
  ( PASS=0; FAIL=0; INCOMPLETE=0; ASSERT="$dir/e.tsv"; . "$ROOT/scripts/lib.sh"; ROOT="$dir"; check_artifact_lock; finish ) >/dev/null 2>&1
  rc=$?
  [ "$rc" -eq 1 ] && ok "selftest-missing-lock-fails" "exit=$rc" || bad "selftest-missing-lock-fails" "expected 1 got $rc"
  mkdir -p "$dir/scripts" "$dir/artifacts"
  : > "$dir/scripts/artifacts.lock"
  ( PASS=0; FAIL=0; INCOMPLETE=0; ASSERT="$dir/f.tsv"; . "$ROOT/scripts/lib.sh"; ROOT="$dir"; check_artifact_lock; finish ) >/dev/null 2>&1
  rc=$?
  [ "$rc" -eq 1 ] && ok "selftest-empty-lock-fails" "exit=$rc" || bad "selftest-empty-lock-fails" "expected 1 got $rc"
  printf '%s\n' "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa  suntory-theme-0.0.0-poc.1.tgz" > "$dir/scripts/artifacts.lock"
  ( PASS=0; FAIL=0; INCOMPLETE=0; ASSERT="$dir/g.tsv"; . "$ROOT/scripts/lib.sh"; ROOT="$dir"; check_artifact_lock; finish ) >/dev/null 2>&1
  rc=$?
  [ "$rc" -eq 1 ] && ok "selftest-omitted-lock-record-fails" "exit=$rc" || bad "selftest-omitted-lock-record-fails" "expected 1 got $rc"
  mkdir -p "$dir/expected" "$dir/actual"
  : > "$dir/expected/a"
  : > "$dir/actual/b"
  ( PASS=0; FAIL=0; INCOMPLETE=0; ASSERT="$dir/h.tsv"; . "$ROOT/scripts/lib.sh"; assert_inventory_equal "selftest-inventory" "$dir/expected" "$dir/actual"; finish ) >/dev/null 2>&1
  rc=$?
  [ "$rc" -eq 1 ] && ok "selftest-extra-installed-entry-fails" "exit=$rc" || bad "selftest-extra-installed-entry-fails" "expected 1 got $rc"
  ( PASS=0; FAIL=0; INCOMPLETE=0; ASSERT="$dir/i.tsv"; . "$ROOT/scripts/lib.sh"; WORK="$dir"; installed_matches_tarball "$dir/actual" "$dir/not-a-tarball" "selftest"; finish ) >/dev/null 2>&1
  rc=$?
  [ "$rc" -eq 1 ] && ok "selftest-extraction-failure-fails" "exit=$rc" || bad "selftest-extraction-failure-fails" "expected 1 got $rc"
  rm -rf "$dir"
}
