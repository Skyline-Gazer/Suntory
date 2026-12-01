#!/usr/bin/env bash
# SP-12 harness helpers. Assertions are PASS/FAIL/NOT_VERIFIED/INCOMPLETE only;
# a check that could not run is INCOMPLETE and never becomes PASS.
set -uo pipefail

ASSERTIONS="$OUT/assertions.tsv"
COMMANDS="$OUT/commands.tsv"

init_records() {
  : > "$ASSERTIONS"
  printf 'phase\tcommand\texit_code\tlog\n' > "$COMMANDS"
}

esc() { printf '%s' "$1" | tr '\t\n' '  '; }

ok()  { printf 'PASS\t%s\t%s\t%s\n'  "$1" "$(esc "${2:--}")" "$(esc "${3:--}")" >> "$ASSERTIONS"; }
bad() { printf 'FAIL\t%s\t%s\t%s\n'  "$1" "$(esc "${2:--}")" "$(esc "${3:--}")" >> "$ASSERTIONS"; }
nv()  { printf 'NOT_VERIFIED\t%s\t%s\t%s\n' "$1" "$(esc "${2:--}")" "$(esc "${3:--}")" >> "$ASSERTIONS"; }
inc() { printf 'INCOMPLETE\t%s\t%s\t%s\n' "$1" "$(esc "${2:--}")" "$(esc "${3:--}")" >> "$ASSERTIONS"; }

# run_cmd PHASE LOG -- command...
run_cmd() {
  local phase="$1" log="$2"; shift 2
  [ "$1" = "--" ] && shift
  printf '+ %s\n' "$*" > "$log"
  "$@" >> "$log" 2>&1
  local rc=$?
  printf 'exit=%s\n' "$rc" >> "$log"
  printf '%s\t%s\t%s\t%s\n' "$phase" "$(esc "$*")" "$rc" "${log#"$OUT"/}" >> "$COMMANDS"
  return 0
}

last_exit() { tail -n 1 "$1" | sed -n 's/^exit=//p'; }

require_file() { [ -f "$2" ] && ok "$1" "$2 present" "$2" || { bad "$1" "$2 missing" "$2"; return 1; }; }

sha256() { sha256sum "$1" | cut -d' ' -f1; }

# Compare two directories' regular files byte-for-byte by relative path.
dir_parity() { # ID DIR_A DIR_B
  local id="$1" a="$2" b="$3"
  ( cd "$a" && find . -path ./node_modules -prune -o -type f -print0 | sort -z | xargs -0 sha256sum ) > "$OUT/inventories/$id-a.sha256" 2>/dev/null
  ( cd "$b" && find . -path ./node_modules -prune -o -type f -print0 | sort -z | xargs -0 sha256sum ) > "$OUT/inventories/$id-b.sha256" 2>/dev/null
  if diff -q "$OUT/inventories/$id-a.sha256" "$OUT/inventories/$id-b.sha256" >/dev/null 2>&1; then
    ok "$id" "installed package bytes equal the extracted frozen tarball" "inventories/$id-a.sha256"
  else
    bad "$id" "installed package bytes differ from the frozen tarball" "inventories/$id-a.sha256,inventories/$id-b.sha256"
  fi
}
