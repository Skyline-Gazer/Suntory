#!/usr/bin/env bash
# SP-07-BASE harness helpers. Assertions are PASS / FAIL / PARTIAL /
# NOT_VERIFIED / INCOMPLETE. A check that could not run is INCOMPLETE and never
# becomes PASS.
set -uo pipefail

ASSERTIONS="$OUT/assertions.tsv"
COMMANDS="$OUT/commands.tsv"

init_records() {
  : > "$ASSERTIONS"
  printf 'phase\tcommand\texit_code\tlog\n' > "$COMMANDS"
}

esc() { printf '%s' "$1" | tr '\t\n' '  '; }

ok()   { printf 'PASS\t%s\t%s\t%s\n'         "$1" "$(esc "${2:--}")" "$(esc "${3:--}")" >> "$ASSERTIONS"; }
bad()  { printf 'FAIL\t%s\t%s\t%s\n'         "$1" "$(esc "${2:--}")" "$(esc "${3:--}")" >> "$ASSERTIONS"; }
part() { printf 'PARTIAL\t%s\t%s\t%s\n'      "$1" "$(esc "${2:--}")" "$(esc "${3:--}")" >> "$ASSERTIONS"; }
nv()   { printf 'NOT_VERIFIED\t%s\t%s\t%s\n' "$1" "$(esc "${2:--}")" "$(esc "${3:--}")" >> "$ASSERTIONS"; }
inc()  { printf 'INCOMPLETE\t%s\t%s\t%s\n'   "$1" "$(esc "${2:--}")" "$(esc "${3:--}")" >> "$ASSERTIONS"; }
cand() { printf 'CANDIDATE\t%s\t%s\t%s\n'    "$1" "$(esc "${2:--}")" "$(esc "${3:--}")" >> "$ASSERTIONS"; }

# run_cmd PHASE LOG -- command...
# Records the exact command and its exit code. Never aborts the harness.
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

last_exit() { grep -o '^exit=[0-9]*' "$1" 2>/dev/null | tail -1 | sed 's/^exit=//'; }

require_dir()  { [ -d "$2" ] && ok "$1" "$2 present" "$2" || { bad "$1" "$2 missing" "$2"; return 1; }; }
require_file() { [ -f "$2" ] && ok "$1" "$2 present" "$2" || { bad "$1" "$2 missing" "$2"; return 1; }; }

sha256() { sha256sum "$1" | cut -d' ' -f1; }

# Compare two directory manifests (path + sha256, one per line, sorted).
manifest_parity() { # ID MANIFEST_A MANIFEST_B
  local id="$1" a="$2" b="$3"
  if diff -q "$a" "$b" > /dev/null 2>&1; then
    ok "$id" "byte-identical across $(wc -l < "$a") files" "${a#"$OUT"/},${b#"$OUT"/}"
  else
    bad "$id" "manifests differ" "${a#"$OUT"/},${b#"$OUT"/}"
  fi
}
