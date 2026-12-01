#!/usr/bin/env bash
# Verify Q-PKG C2 successor (0.0.0-poc.6) for upgrade/rollback only.
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/../.." && pwd)"
EVIDENCE="${1:-$REPO/docs/evidence/2026-12-01-shared-poc-candidates}"
LOGS="$EVIDENCE/logs"
VER="$EVIDENCE/verification"
mkdir -p "$LOGS" "$VER"
ASSERT="$VER/qpkg-c2-assertions.tsv"
: > "$ASSERT"
. "$ROOT/scripts/lib.sh"

WORK="${SPOC_WORKDIR:-$(mktemp -d "${TMPDIR:-/tmp}/spoc-qpkg-c2.XXXXXX")}"
mkdir -p "$WORK"
TGZ1="$ROOT/artifacts/suntory-theme-0.0.0-poc.5.tgz"
TGZ2="$ROOT/artifacts/suntory-theme-0.0.0-poc.6.tgz"
INSTANT="2026-01-01T00:00:00Z"
DECLARED_OVERLAY="package.json src/config.d.ts src/config.js src/respond.js"
echo "workdir: $WORK" > "$LOGS/qpkg-c2-workdir.txt"

harness_selftest
check_artifact_lock
require_file qpkg-c2-tarball "$TGZ2"
require_file qpkg-c1-tarball "$TGZ1"
require_cmd qpkg-c2-node node
require_cmd qpkg-c2-npm npm

# --- tarball boundary -------------------------------------------------------
tar -tzf "$TGZ2" | sort > "$LOGS/qpkg-c2-tarball-listing.txt"
mkdir -p "$WORK/tarball"
tar -xzf "$TGZ2" -C "$WORK/tarball"
node - "$WORK/tarball/package/package.json" > "$LOGS/qpkg-c2-package-boundary.json" <<'NODE'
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
assert_contains qpkg-c2-version "$LOGS/qpkg-c2-package-boundary.json" '"version": "0.0.0-poc.6"'
assert_contains qpkg-c2-private "$LOGS/qpkg-c2-package-boundary.json" '"private": true'
assert_contains qpkg-c2-no-lifecycle "$LOGS/qpkg-c2-package-boundary.json" '"lifecycleScripts": []'
assert_not_contains qpkg-c2-no-consumer-content "$LOGS/qpkg-c2-tarball-listing.txt" "package/consumer/"

# --- exact packed derivation ------------------------------------------------
mkdir -p "$WORK/c1" "$WORK/c2"
tar -xzf "$TGZ1" -C "$WORK/c1"
tar -xzf "$TGZ2" -C "$WORK/c2"
( cd "$WORK/c1/package" && find . -type f | sort ) > "$WORK/c1.list"
( cd "$WORK/c2/package" && find . -type f | sort ) > "$WORK/c2.list"
diff -u "$WORK/c1.list" "$WORK/c2.list" > "$LOGS/qpkg-c2-file-inventory.diff"
assert_eq qpkg-c2-packed-file-inventory "$?" 0
: > "$LOGS/qpkg-c2-overlay-diff.tsv"
printf 'path\tc1_sha256\tc2_sha256\tstatus\n' >> "$LOGS/qpkg-c2-overlay-diff.tsv"
CHANGED=""
while IFS= read -r rel; do
  rel="${rel#./}"
  h1="$(sha256sum "$WORK/c1/package/$rel" | cut -d' ' -f1)"
  h2="$(sha256sum "$WORK/c2/package/$rel" | cut -d' ' -f1)"
  if [ "$h1" = "$h2" ]; then
    printf '%s\t%s\t%s\tUNCHANGED\n' "$rel" "$h1" "$h2" >> "$LOGS/qpkg-c2-overlay-diff.tsv"
  else
    printf '%s\t%s\t%s\tCHANGED\n' "$rel" "$h1" "$h2" >> "$LOGS/qpkg-c2-overlay-diff.tsv"
    CHANGED="$CHANGED $rel"
  fi
done < "$WORK/c2.list"
CHANGED="$(printf '%s\n' $CHANGED | sort | tr '\n' ' ' | sed 's/ $//')"
assert_eq qpkg-c2-overlay-changed-set "$CHANGED" "$DECLARED_OVERLAY"
assert_not_contains qpkg-c2-no-obsolete-routes "$LOGS/qpkg-c2-overlay-diff.tsv" "src/routes/atom.js"
assert_not_contains qpkg-c2-no-obsolete-rss "$LOGS/qpkg-c2-overlay-diff.tsv" "src/routes/rss.js"

generate_user_hashes() {
  local dir="$1" out="$2" rc
  ( cd "$dir" && find content src -type f -print0 | sort -z | xargs -0 sha256sum && sha256sum astro.config.mjs suntory.config.yaml tsconfig.json ) > "$out" 2>"$out.err"
  rc=$?
  if [ "$rc" -ne 0 ] || [ ! -s "$out" ]; then
    bad "$(basename "$out")-generation" "rc=$rc"
    return 1
  fi
  ok "$(basename "$out")-generation"
  return 0
}

UP="$WORK/upgrade"
fresh_consumer "$UP"
( cd "$UP" && npm install --no-audit --no-fund "$TGZ1" astro@7.4.13 ) > "$LOGS/80-qpkg-c2-c1-install.log" 2>&1
assert_eq qpkg-c2-c1-install "$?" 0
installed_matches_tarball "$UP" "$TGZ1" qpkg-c2-c1
( cd "$UP" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/81-qpkg-c2-c1-build.log" 2>&1
assert_eq qpkg-c2-c1-build "$?" 0
BEFORE_OK=1
if ! generate_user_hashes "$UP" "$LOGS/qpkg-c2-user-before.sha"; then BEFORE_OK=0; fi

( cd "$UP" && npm install --no-audit --no-fund "$TGZ2" ) > "$LOGS/82-qpkg-c2-upgrade-install.log" 2>&1
assert_eq qpkg-c2-upgrade-install "$?" 0
assert_eq qpkg-c2-upgrade-version "$(cd "$UP" && node -p "require('./node_modules/suntory-theme/package.json').version")" "0.0.0-poc.6"
installed_matches_tarball "$UP" "$TGZ2" qpkg-c2-upgrade
( cd "$UP" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/83-qpkg-c2-upgrade-build.log" 2>&1
assert_eq qpkg-c2-upgrade-build "$?" 0
assert_contains qpkg-c2-upgrade-deprecation "$LOGS/83-qpkg-c2-upgrade-build.log" "CONFIG_DEPRECATED_KEY"
if [ "$BEFORE_OK" -eq 1 ] && generate_user_hashes "$UP" "$LOGS/qpkg-c2-user-after.sha"; then
  diff -u "$LOGS/qpkg-c2-user-before.sha" "$LOGS/qpkg-c2-user-after.sha" > "$LOGS/qpkg-c2-user-upgrade.diff"
  assert_eq qpkg-c2-upgrade-user-files-unchanged "$?" 0
else
  incomplete qpkg-c2-upgrade-user-files-unchanged "user hash generation failed"
fi
assert_file qpkg-c2-upgrade-post "$UP/dist/posts/hello/index.html"

MAX="$WORK/max"
fresh_consumer "$MAX"
( cd "$MAX" && npm install --no-audit --no-fund "$TGZ2" astro@7.4.13 ) > "$LOGS/84-qpkg-c2-max-install.log" 2>&1
assert_eq qpkg-c2-max-install "$?" 0
python3 - "$MAX/suntory.config.yaml" <<'PY'
import sys
p = sys.argv[1]
s = open(p, encoding="utf-8").read()
s = s.replace("feeds:\n  limit: 20", "feeds:\n  maxItems: 1")
open(p, "w", encoding="utf-8").write(s)
PY
( cd "$MAX" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/85-qpkg-c2-max-build.log" 2>&1
assert_eq qpkg-c2-max-build "$?" 0
assert_eq qpkg-c2-max-rss-items "$(grep -c '<item>' "$MAX/dist/rss.xml")" "1"
assert_eq qpkg-c2-max-atom-entries "$(grep -c '<entry>' "$MAX/dist/atom.xml")" "1"
( cd "$MAX" && ./node_modules/.bin/suntory-theme --version ) > "$LOGS/86-qpkg-c2-cli-version.log" 2>&1
assert_eq qpkg-c2-cli-version-exit "$?" 0
assert_contains qpkg-c2-cli-version "$LOGS/86-qpkg-c2-cli-version.log" "0.0.0-poc.6"
( cd "$MAX" && ./node_modules/.bin/suntory-theme validate --root . --json ) > "$LOGS/87-qpkg-c2-cli-validate.log" 2>&1
assert_eq qpkg-c2-cli-validate-exit "$?" 0
assert_contains qpkg-c2-cli-validate "$LOGS/87-qpkg-c2-cli-validate.log" '"ok":true'

( cd "$UP" && npm install --no-audit --no-fund "$TGZ1" ) > "$LOGS/88-qpkg-c2-rollback-install.log" 2>&1
assert_eq qpkg-c2-rollback-install "$?" 0
assert_eq qpkg-c2-rollback-version "$(cd "$UP" && node -p "require('./node_modules/suntory-theme/package.json').version")" "0.0.0-poc.5"
installed_matches_tarball "$UP" "$TGZ1" qpkg-c2-rollback
( cd "$UP" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/89-qpkg-c2-rollback-build.log" 2>&1
assert_eq qpkg-c2-rollback-build "$?" 0
if [ "$BEFORE_OK" -eq 1 ] && generate_user_hashes "$UP" "$LOGS/qpkg-c2-user-rollback.sha"; then
  diff -u "$LOGS/qpkg-c2-user-before.sha" "$LOGS/qpkg-c2-user-rollback.sha" > "$LOGS/qpkg-c2-user-rollback.diff"
  assert_eq qpkg-c2-rollback-user-files-unchanged "$?" 0
else
  incomplete qpkg-c2-rollback-user-files-unchanged "user hash generation failed"
fi

cp "$UP/package-lock.json" "$LOGS/qpkg-c2-package-lock.json"
finish
