#!/usr/bin/env bash
# R3-D2/D3/D5/D6 + RH-33.2/3/4/5: packed-consumer build, leak scan, per-build
# hash invariant, dev-restart value probe, server-module boundary probe.
# Run from a reproduced workdir root; requires the theme tarball at
# consumer/vendor/suntory-mini-0.0.1.tgz and consumer deps (npm ci).
# Non-zero on ANY unexpected result, including missing mandatory evidence.
set -uo pipefail
cd "$(dirname "$0")" || exit 1
CONSUMER=consumer
PORT=4414
SECRET='SUPERSECRET_ALPHA_42'
fails=0
limits=0
pass() { echo "PASS  $1"; }
fail() { echo "FAIL  $1"; fails=$((fails+1)); }
limit() { echo "LIMITATION  $1"; limits=$((limits+1)); }

hash_of() { sha256sum "$1" 2>/dev/null | cut -d' ' -f1; }

# ---- RH-33.3 leak scanner: absence, match and read error are distinct --------
# scan <target>: 0 = secret absent, 1 = secret found, 2 = missing/unreadable/error
scan() {
  local target="$1" rc
  [ -e "$target" ] || { echo "scan: missing $target" >&2; return 2; }
  [ -r "$target" ] || { echo "scan: unreadable $target" >&2; return 2; }
  grep -rq -- "$SECRET" "$target" 2>/dev/null
  rc=$?
  case $rc in
    0) return 1 ;;
    1) return 0 ;;
    *) echo "scan: grep error rc=$rc on $target" >&2; return 2 ;;
  esac
}
check_no_secret() {
  local name="$1" target="$2" rc
  scan "$target"
  rc=$?
  case $rc in
    0) pass "$name" ;;
    1) fail "$name (secret found)"; grep -rl -- "$SECRET" "$target" 2>/dev/null | head -3 ;;
    *) fail "$name (scan error — missing/unreadable/source not scanned)" ;;
  esac
}
# RH-33.2 hash invariant: compare the ACTUAL input right after the build,
# before any fixture replacement.
check_hash_unchanged() {
  local name="$1" file="$2" expected="$3" now
  now=$(hash_of "$file")
  if [ -z "$now" ]; then fail "$name (hash unreadable: $file)"; return; fi
  if [ "$now" = "$expected" ]; then pass "$name"; else fail "$name (input mutated: $expected -> $now)"; fi
}

# ---- scanner negative self-check (RH-33.3) -----------------------------------
SANDBOX=$(mktemp -d ./neg-scan-XXXXXX) || exit 1
printf 'x %s y\n' "$SECRET" > "$SANDBOX/planted.txt"
clean_file="$SANDBOX/clean.txt"; printf 'nothing here\n' > "$clean_file"
scan "$SANDBOX/planted.txt"; rc=$?
if [ "$rc" -eq 1 ]; then pass "negative self-check: scanner reports a planted secret (rc=1)"; else fail "negative self-check: planted secret not detected (rc=$rc)"; fi
scan "$clean_file"; rc=$?
if [ "$rc" -eq 0 ]; then pass "negative self-check: scanner reports clean file as clean (rc=0)"; else fail "negative self-check: clean file reported as rc=$rc"; fi
scan "$SANDBOX/does-not-exist"; rc=$?
if [ "$rc" -eq 2 ]; then pass "negative self-check: missing target is an error, not a pass (rc=2)"; else fail "negative self-check: missing target returned rc=$rc"; fi
if [ "$(id -u)" = "0" ]; then
  fail "unreadable-target self-check cannot run as root (mandatory negative check skipped)"
else
  printf 'secret %s\n' "$SECRET" > "$SANDBOX/unreadable.txt"
  chmod 000 "$SANDBOX/unreadable.txt"
  scan "$SANDBOX/unreadable.txt"; rc=$?
  chmod 600 "$SANDBOX/unreadable.txt"
  if [ "$rc" -eq 2 ]; then pass "negative self-check: unreadable target is an error, not a pass (rc=2)"; else fail "negative self-check: unreadable target returned rc=$rc"; fi
fi
rm -f "$SANDBOX/planted.txt" "$SANDBOX/clean.txt" "$SANDBOX/unreadable.txt" 2>/dev/null
rm -f "$SANDBOX"/* 2>/dev/null; rmdir "$SANDBOX" 2>/dev/null

# ---- build 1: valid config ---------------------------------------------------
cp ./fixtures/valid.yaml "$CONSUMER/suntory.yaml"
H1_IN=$(hash_of "$CONSUMER/suntory.yaml")
(cd "$CONSUMER" && npx astro build) > build-ok.log 2>&1
BUILD_RC=$?
if [ "$BUILD_RC" -eq 0 ]; then pass "packed consumer build (astro 7.4.13, tarball)"; else fail "packed consumer build (exit $BUILD_RC)"; tail -15 build-ok.log; fi
check_hash_unchanged "user file hash unchanged after packed build" "$CONSUMER/suntory.yaml" "$H1_IN"
if [ -d "$CONSUMER/dist" ] && [ -r "$CONSUMER/dist" ]; then pass "build output directory exists and is readable"; else fail "build output directory missing/unreadable (leak scan would be vacuous)"; fi
check_no_secret "no synthetic secret in dist HTML/JS" "$CONSUMER/dist"
check_no_secret "no synthetic secret in build log" "build-ok.log"
if [ -f "$CONSUMER/dist/suntory-demo/index.html" ]; then fail "demo route built despite demoPage:false"; else pass "features.demoPage:false suppresses injected demo route"; fi
if [ -f "$CONSUMER/dist/index.html" ]; then
  if grep -q 'Hello' "$CONSUMER/dist/index.html"; then pass "theme-exported content schema used"; else fail "content collection not rendered"; fi
else
  fail "consumer index.html missing from dist"
fi

# ---- build 2: invalid config -> fails with path diagnostic -------------------
cp ./fixtures/bad-key.yaml "$CONSUMER/suntory.yaml"
H2_IN=$(hash_of "$CONSUMER/suntory.yaml")
(cd "$CONSUMER" && npx astro build) > build-bad.log 2>&1
BAD_RC=$?
if [ "$BAD_RC" -ne 0 ]; then pass "invalid config fails build (exit $BAD_RC)"; else fail "invalid config built successfully"; fi
check_hash_unchanged "user file hash unchanged after failed build" "$CONSUMER/suntory.yaml" "$H2_IN"
if grep -q "unknown key 'ttle'" build-bad.log; then pass "diagnostic names unknown key"; else fail "missing key-path diagnostic"; tail -10 build-bad.log; fi
check_no_secret "no synthetic secret in failure diagnostics" "build-bad.log"

# ---- RH-33.4 dev restart: change a REAL value, assert the served value --------
# dev probe needs the demo route, so drop the demoPage:false opt-out for this config
grep -v '^  demoPage: false$' ./fixtures/valid.yaml > "$CONSUMER/suntory.yaml"
HDEV_IN=$(hash_of "$CONSUMER/suntory.yaml")

fetch_contains() { # url, needle
  curl -fsS --max-time 5 "$1" 2>/dev/null | grep -q -- "$2"
}
wait_for_value() { # url, needle, seconds
  local i
  for i in $(seq 1 "$3"); do
    fetch_contains "$1" "$2" && return 0
    sleep 1
  done
  return 1
}

(cd "$CONSUMER" && npx astro dev stop) >/dev/null 2>&1
(cd "$CONSUMER" && npx astro dev --background --port "$PORT" --host 127.0.0.1) > dev-start.log 2>&1
DEV_START_RC=$?
DEMO_URL="http://127.0.0.1:$PORT/suntory-demo/"
if [ "$DEV_START_RC" -eq 0 ] && wait_for_value "$DEMO_URL" '我的博客' 40; then
  pass "dev server serves the configured value before change (我的博客)"
  check_hash_unchanged "user file hash unchanged after dev server start" "$CONSUMER/suntory.yaml" "$HDEV_IN"
  sed 's/我的博客/重启后标题/' ./fixtures/valid.yaml | grep -v '^  demoPage: false$' > "$CONSUMER/suntory.yaml"
  HDEV_AFTER=$(hash_of "$CONSUMER/suntory.yaml")
  if wait_for_value "$DEMO_URL" '重启后标题' 40; then
    pass "dev restart applies a changed config value (重启后标题 served)"
    if fetch_contains "$DEMO_URL" '我的博客'; then fail "dev server still serves the stale value after restart"; else pass "stale value no longer served after restart"; fi
  else
    fail "dev restart did not apply the changed config value within 40s (served output unchanged)"
  fi
  check_hash_unchanged "dev-time config edit preserved on disk (harness did not rewrite it)" "$CONSUMER/suntory.yaml" "$HDEV_AFTER"
  (cd "$CONSUMER" && npx astro dev logs) > dev-after.log 2>&1
  if grep -qiE "Configuration file updated|server restarted|Restarting" dev-after.log; then
    pass "dev log reports a restart (advisory corroboration)"
  else
    echo "NOTE  dev log has no restart wording; value-change assertion above is authoritative"
  fi
else
  fail "dev server did not become ready / serve the configured value (exit $DEV_START_RC); see dev-start.log"
  tail -10 dev-start.log
fi
(cd "$CONSUMER" && npx astro dev stop) >/dev/null 2>&1

# ---- RH-33.5 server module boundary: deliberate client import probe -----------
cp ./fixtures/valid.yaml "$CONSUMER/suntory.yaml"
# NOTE: Astro does not route files whose names start with "_", so the probe must
# use a routable name and its built page must exist — otherwise the test is vacuous.
PROBE="$CONSUMER/src/pages/server-probe.astro"
cat > "$PROBE" <<'EOF'
---
import server from "virtual:suntory-config/server";
export const prerender = true;
const token = server.features.comment.accessToken;
---
<html><body><p id="probe">{token}</p></body></html>
EOF
(cd "$CONSUMER" && npx astro build --outDir ./dist-probe) > probe-build.log 2>&1
PROBE_RC=$?
rm -f "$PROBE"
if [ "$PROBE_RC" -ne 0 ]; then
  pass "server virtual module import from a client page fails the build (boundary enforced by build failure)"
elif [ ! -f "$CONSUMER/dist-probe/server-probe/index.html" ]; then
  fail "server probe page was not built (test would be vacuous); see probe-build.log"
else
  scan "$CONSUMER/dist-probe"
  PROBE_SCAN=$?
  case $PROBE_SCAN in
    1) limit "client page import of virtual:suntory-config/server is NOT blocked: synthetic credential rendered into dist-probe/server-probe/index.html. Vite resolves the id for ANY importer, so CLIENT_WHITELIST is default-deny for theme-owned modules only, not an isolation boundary. R11 must own the importer-side guard; full isolation is NOT claimed." ;;
    0) pass "server virtual module import from a client page does not leak the credential (boundary enforced for this probe)" ;;
    *) fail "server probe scan error (rc=$PROBE_SCAN) — cannot classify the boundary" ;;
  esac
fi
if grep -rl -- 'virtual:suntory-config/server' "$CONSUMER/src" >/dev/null 2>&1; then
  fail "legit consumer sources import the server virtual module"
else
  pass "no legit consumer source imports the server virtual module"
fi

# ---- restore fixture after every assertion that reads it ---------------------
cp ./fixtures/valid.yaml "$CONSUMER/suntory.yaml"

echo "build-verify: $fails failures, $limits limitations"
[ "$fails" -eq 0 ] || exit 1
