#!/usr/bin/env bash
# Re-run the four frozen validators against the combined frozen tree.
# Read-only for frozen files: A/B/D run on copies; C runs in a detached
# worktree at the frozen commit. Writes frozen-validators.log in this dir.
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/../../.." && pwd)"
P2="b9f1d003f7cb9b44c2b26bace13abcc5592f423a"
P3="6185a544d21481a48a83f7d33ac9fec4012d0236"
P4A="07c263a98ae946a362e4173b0d7c3517c4811f41"
P4B="d95bd0704225ad8d0d31b692d5af6e2b0a0b4aff"
P4C="d9bb681d2eed125996055dd0db5d056a397333c5"
P4D="18bd94cc23f01e2025222b5317090c4f465dd92c"
TMP="$(mktemp -d /tmp/p4e-validators.XXXXXX)"
trap 'rm -rf "$TMP"; git -C "$REPO" worktree remove --force "$TMP/p4-c" >/dev/null 2>&1 || true' EXIT

mkdir -p "$TMP/docs/evidence" "$TMP/docs/analysis"
cp -a "$REPO/docs/evidence/2026-11-30-scope-closeout-p4-a" "$TMP/docs/evidence/"
cp -a "$REPO/docs/evidence/2026-11-30-scope-closeout-p4-b" "$TMP/docs/evidence/"
cp -a "$REPO/docs/evidence/2026-11-30-scope-closeout-p4-d" "$TMP/docs/evidence/"
cp "$REPO/docs/analysis/2026-11-30-scope-closeout-p4-d.md" "$TMP/docs/analysis/"
mkdir -p "$TMP/analysis"
cp "$REPO/docs/analysis/2026-11-30-scope-closeout-p4-d.md" "$TMP/analysis/"

AOUT="$(cd "$TMP/docs/evidence/2026-11-30-scope-closeout-p4-a" && python3 verify.py 2>&1)"
A_OK=$?
BOUT="$(cd "$TMP/docs/evidence/2026-11-30-scope-closeout-p4-b" && python3 validate.py --p2-dir "$REPO/docs/evidence/2026-11-30-scope-closeout-p2" --p3-dir "$REPO/docs/evidence/2026-11-30-scope-closeout-p3" 2>&1)"
B_OK=$?
DOUT="$(cd "$TMP/docs/evidence/2026-11-30-scope-closeout-p4-d" && P4D_REPO="$REPO" python3 verify.py 2>&1)"
D_OK=$?
git -C "$REPO" worktree add --detach "$TMP/p4-c" "$P4C" >/dev/null 2>&1
COUT="$(cd "$TMP/p4-c/docs/evidence/2026-11-30-scope-closeout-p4-c" && python3 validate-p4c.py 2>&1)"
C_OK=$?

A_SUM="$(printf '%s' "$AOUT" | python3 -c 'import json,sys;d=json.load(sys.stdin);print("{}/{} PASS status={}".format(d["checks_passed"],d["checks_total"],d["status"]))' 2>/dev/null || printf 'PARSE_ERROR')"
B_SUM="$(printf '%s\n' "$BOUT" | grep -E '^[0-9]+ PASS / [0-9]+ FAIL' | tail -1)"
C_SUM="$(printf '%s\n' "$COUT" | awk '/^checks /{print $2"/"$4" PASS"}')"
D_SUM="$(printf '%s\n' "$DOUT" | tail -1)"
{
  echo "P4-E frozen validator rerun"
  echo "A verify.py exit=$A_OK: $A_SUM"
  echo "B validate.py exit=$B_OK: $B_SUM"
  echo "C validate-p4c.py exit=$C_OK: $C_SUM"
  echo "D verify.py exit=$D_OK: $D_SUM"
} > "$HERE/frozen-validators.log"

cat "$HERE/frozen-validators.log"
[ "$A_OK" -eq 0 ] && [ "$B_OK" -eq 0 ] && [ "$C_OK" -eq 0 ] && [ "$D_OK" -eq 0 ]
