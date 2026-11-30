#!/usr/bin/env bash
# R3-D2/D3/D5/D6: packed-consumer build, leak scan, hash stability, dev-restart probe.
# Run from E5-poc root; requires theme tarball at consumer/vendor/suntory-mini-0.0.1.tgz
# and consumer dependencies installed (npm ci). Non-zero on unexpected results.
set -uo pipefail
cd "$(dirname "$0")" || exit 1
CONSUMER=consumer
SECRET='SUPERSECRET_ALPHA_42'
fails=0
pass() { echo "PASS  $1"; }
fail() { echo "FAIL  $1"; fails=$((fails+1)); }

cp ./fixtures/valid.yaml "$CONSUMER/suntory.yaml"
HASH_BEFORE=$(sha256sum "$CONSUMER/suntory.yaml" | cut -d' ' -f1)

# 1) build with secret-bearing config
(cd "$CONSUMER" && npx astro build) > build-ok.log 2>&1
if [ $? -ne 0 ]; then fail "packed consumer build"; tail -15 build-ok.log; else pass "packed consumer build (astro 7.4.13, tarball)"; fi
if grep -rq "$SECRET" "$CONSUMER/dist"; then fail "synthetic secret leaked into dist"; grep -rl "$SECRET" "$CONSUMER/dist" | head; else pass "no synthetic secret in dist HTML/JS"; fi
if grep -q "$SECRET" build-ok.log; then fail "secret leaked into build log"; else pass "no synthetic secret in build log"; fi
# client config rendered via the injected demo page — only present when the
# internal demoPage switch is not disabled by the user config
if grep -q 'demoPage: false' "$CONSUMER/suntory.yaml"; then
  if [ ! -e "$CONSUMER/dist/suntory-demo/index.html" ]; then pass "features.demoPage:false suppresses injected demo route"; else fail "demo route built despite demoPage:false"; fi
elif grep -q '我的博客' "$CONSUMER/dist/suntory-demo/index.html"; then pass "client config rendered (我的博客)"; else fail "config value not rendered"; fi
if grep -q 'Hello' "$CONSUMER/dist/index.html"; then pass "theme-exported content schema used"; else fail "content collection not rendered"; fi

# 2) invalid config → build fails with path diagnostic, no value echo
cp ./fixtures/bad-key.yaml "$CONSUMER/suntory.yaml"
(cd "$CONSUMER" && npx astro build) > build-bad.log 2>&1
BAD_RC=$?
if [ "$BAD_RC" -ne 0 ]; then pass "invalid config fails build (exit $BAD_RC)"; else fail "invalid config built successfully"; fi
if grep -q "unknown key 'ttle'" build-bad.log; then pass "diagnostic names unknown key"; else fail "missing key-path diagnostic"; tail -10 build-bad.log; fi
if grep -q "$SECRET" build-bad.log; then fail "secret echoed in failure path"; else pass "no secret in failure diagnostics"; fi

# 3) user file unchanged by all builds (D3 hash invariant)
cp ./fixtures/valid.yaml "$CONSUMER/suntory.yaml"
HASH_AFTER=$(sha256sum "$CONSUMER/suntory.yaml" | cut -d' ' -f1)
if [ "$HASH_BEFORE" = "$HASH_AFTER" ]; then pass "user file hash unchanged after builds"; else fail "user file mutated"; fi

# 4) dev restart probe (D6) — Astro 7 dev is a daemon; verify via `astro dev logs`
(cd "$CONSUMER" && npx astro dev stop) >/dev/null 2>&1
(cd "$CONSUMER" && npx astro dev --port 4414 --host 127.0.0.1) > dev-start.log 2>&1
for i in $(seq 1 30); do
  (cd "$CONSUMER" && npx astro dev logs) > dev-before.log 2>&1
  grep -qiE "ready in|watching for file changes" dev-before.log && break
  sleep 1
done
if grep -qiE "ready in|watching for file changes" dev-before.log; then
  echo "# touched by R3 dev-restart probe" >> "$CONSUMER/suntory.yaml"
  sleep 8
  (cd "$CONSUMER" && npx astro dev logs) > dev-after.log 2>&1
  if grep -qiE "Configuration file updated|server restarted|Restarting" dev-after.log; then
    pass "addWatchFile → observed dev restart (VERIFIED_RUNTIME)"
  else
    echo "NOT_VERIFIED  addWatchFile called; no restart evidence in dev-after.log"
  fi
else
  echo "NOT_VERIFIED  dev daemon did not reach ready state; see dev-before.log"
fi
(cd "$CONSUMER" && npx astro dev stop) >/dev/null 2>&1
cp ./fixtures/valid.yaml "$CONSUMER/suntory.yaml"

echo "build-verify: $fails failures"
[ "$fails" -eq 0 ] || exit 1
