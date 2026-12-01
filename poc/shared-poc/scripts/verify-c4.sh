#!/usr/bin/env bash
# Verify the C2 successor (0.0.0-poc.4) for upgrade/rollback only.
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/../.." && pwd)"
EVIDENCE="${1:-$REPO/docs/evidence/2026-12-01-shared-poc-candidates}"
LOGS="$EVIDENCE/logs"
VER="$EVIDENCE/verification"
mkdir -p "$LOGS" "$VER"
ASSERT="$VER/c4-assertions.tsv"
: > "$ASSERT"
. "$ROOT/scripts/lib.sh"

WORK="${SPOC_WORKDIR:-$(mktemp -d "${TMPDIR:-/tmp}/spoc-c4.XXXXXX")}"
mkdir -p "$WORK"
TGZ3="$ROOT/artifacts/suntory-theme-0.0.0-poc.3.tgz"
TGZ4="$ROOT/artifacts/suntory-theme-0.0.0-poc.4.tgz"
INSTANT="2026-01-01T00:00:00Z"
echo "workdir: $WORK" > "$LOGS/c4-workdir.txt"

harness_selftest
check_artifact_lock
require_file c4-tarball "$TGZ4"
require_file c3-tarball "$TGZ3"
require_cmd c4-node node
require_cmd c4-npm npm

tar -tzf "$TGZ4" | sort > "$LOGS/c4-tarball-listing.txt"
mkdir -p "$WORK/tarball"
tar -xzf "$TGZ4" -C "$WORK/tarball"
node - "$WORK/tarball/package/package.json" > "$LOGS/c4-package-boundary.json" <<'NODE'
const p = require(process.argv[2]);
console.log(JSON.stringify({
  name: p.name,
  version: p.version,
  private: p.private,
  dependencies: p.dependencies,
  peerDependencies: p.peerDependencies,
  lifecycleScripts: Object.keys(p.scripts ?? {}).filter((k) => ["preinstall", "install", "postinstall", "prepare"].includes(k)),
}, null, 2));
NODE
assert_contains c4-version "$LOGS/c4-package-boundary.json" '"version": "0.0.0-poc.4"'
assert_contains c4-private "$LOGS/c4-package-boundary.json" '"private": true'
assert_contains c4-no-lifecycle "$LOGS/c4-package-boundary.json" '"lifecycleScripts": []'
assert_not_contains c4-no-consumer-content "$LOGS/c4-tarball-listing.txt" "package/consumer/"

hash_user_files() {
  ( cd "$1" && find content src -type f -print0 | sort -z | xargs -0 sha256sum && sha256sum astro.config.mjs suntory.config.yaml tsconfig.json )
}

UP="$WORK/upgrade"
fresh_consumer "$UP"
( cd "$UP" && npm install --no-audit --no-fund "$TGZ3" astro@7.4.13 ) > "$LOGS/50-c4-c3-install.log" 2>&1
assert_eq c4-c3-install "$?" 0
( cd "$UP" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/51-c4-c3-build.log" 2>&1
assert_eq c4-c3-build "$?" 0
hash_user_files "$UP" > "$LOGS/c4-user-before.sha"

( cd "$UP" && npm install --no-audit --no-fund "$TGZ4" ) > "$LOGS/52-c4-upgrade-install.log" 2>&1
assert_eq c4-upgrade-install "$?" 0
assert_eq c4-upgrade-version "$(cd "$UP" && node -p "require('./node_modules/suntory-theme/package.json').version")" "0.0.0-poc.4"
( cd "$UP" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/53-c4-upgrade-build.log" 2>&1
assert_eq c4-upgrade-build "$?" 0
assert_contains c4-upgrade-deprecation "$LOGS/53-c4-upgrade-build.log" "CONFIG_DEPRECATED_KEY"
hash_user_files "$UP" > "$LOGS/c4-user-after.sha"
diff -u "$LOGS/c4-user-before.sha" "$LOGS/c4-user-after.sha" > "$LOGS/c4-user-upgrade.diff"
assert_eq c4-upgrade-user-files-unchanged "$?" 0
assert_file c4-upgrade-post "$UP/dist/posts/hello/index.html"

MAX="$WORK/max"
fresh_consumer "$MAX"
( cd "$MAX" && npm install --no-audit --no-fund "$TGZ4" astro@7.4.13 ) > "$LOGS/54-c4-max-install.log" 2>&1
assert_eq c4-max-install "$?" 0
python3 - "$MAX/suntory.config.yaml" <<'PY'
import sys
p = sys.argv[1]
s = open(p, encoding="utf-8").read()
s = s.replace("feeds:\n  limit: 20", "feeds:\n  maxItems: 1")
open(p, "w", encoding="utf-8").write(s)
PY
( cd "$MAX" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/55-c4-max-build.log" 2>&1
assert_eq c4-max-build "$?" 0
assert_eq c4-max-rss-items "$(grep -c '<item>' "$MAX/dist/rss.xml")" "1"
assert_eq c4-max-atom-entries "$(grep -c '<entry>' "$MAX/dist/atom.xml")" "1"
( cd "$MAX" && ./node_modules/.bin/suntory-theme --version ) > "$LOGS/56-c4-cli-version.log" 2>&1
assert_eq c4-cli-version-exit "$?" 0
assert_contains c4-cli-version "$LOGS/56-c4-cli-version.log" "0.0.0-poc.4"
( cd "$MAX" && ./node_modules/.bin/suntory-theme validate --root . --json ) > "$LOGS/57-c4-cli-validate.log" 2>&1
assert_eq c4-cli-validate-exit "$?" 0
assert_contains c4-cli-validate "$LOGS/57-c4-cli-validate.log" '"ok":true'

( cd "$UP" && npm install --no-audit --no-fund "$TGZ3" ) > "$LOGS/58-c4-rollback-install.log" 2>&1
assert_eq c4-rollback-install "$?" 0
assert_eq c4-rollback-version "$(cd "$UP" && node -p "require('./node_modules/suntory-theme/package.json').version")" "0.0.0-poc.3"
( cd "$UP" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/59-c4-rollback-build.log" 2>&1
assert_eq c4-rollback-build "$?" 0
hash_user_files "$UP" > "$LOGS/c4-user-rollback.sha"
diff -u "$LOGS/c4-user-before.sha" "$LOGS/c4-user-rollback.sha" > "$LOGS/c4-user-rollback.diff"
assert_eq c4-rollback-user-files-unchanged "$?" 0

cp "$UP/package-lock.json" "$LOGS/c4-package-lock.json"
finish
