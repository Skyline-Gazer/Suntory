#!/usr/bin/env bash
# SP-08 harness helpers. Assertions only ever PASS/FAIL/NOT_VERIFIED; a check that
# could not run is INCOMPLETE and never becomes PASS.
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

last_exit() { tail -n 1 "$1" | sed -n 's/^exit=//p'; }

require_dir() { [ -d "$2" ] && ok "$1" "$2 present" "$2" || { bad "$1" "$2 missing" "$2"; return 1; }; }
require_file() { [ -f "$2" ] && ok "$1" "$2 present" "$2" || { bad "$1" "$2 missing" "$2"; return 1; }; }

sha256() { sha256sum "$1" | cut -d' ' -f1; }

# Deterministic inventory of regular files under DIR, excluding node_modules,
# dist, .astro and VCS metadata. Emits "<sha256>  <relpath>" sorted.
inventory() { # DIR OUT_FILE [extra prune names...]
  local dir="$1" out="$2"; shift 2
  local prune=(-name node_modules -o -name dist -o -name .astro -o -name .git)
  for extra in "$@"; do prune+=(-o -name "$extra"); done
  ( cd "$dir" && find . \( "${prune[@]}" \) -prune -o -type f -print0 \
      | sort -z | xargs -0 sha256sum ) > "$out" 2>/dev/null
  sed -i 's|  \./|  |' "$out"
}

# User-owned hash set fixed by OUT-0486: content, config, public and src.
user_inventory() { # DIR OUT_FILE
  local dir="$1" out="$2"
  ( cd "$dir" && { find content public src -type f 2>/dev/null; [ -f suntory.config.yaml ] && echo suntory.config.yaml; } \
      | sort | xargs sha256sum ) > "$out" 2>/dev/null
}
