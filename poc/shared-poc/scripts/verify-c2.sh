#!/usr/bin/env bash
# Verify C2 as a separately versioned artifact: packed install/build/check, feedLimit,
# removed pageSize migration diagnostic, and upgrade/rollback with user-file hash invariance.
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/../.." && pwd)"
EVIDENCE="${1:-$REPO/docs/evidence/2026-12-01-shared-poc-candidates}"
LOGS="$EVIDENCE/logs"
VER="$EVIDENCE/verification"
mkdir -p "$LOGS" "$VER"
ASSERT="$VER/c2-assertions.tsv"
: > "$ASSERT"
. "$ROOT/scripts/lib.sh"

TGZ1="$ROOT/artifacts/suntory-theme-0.0.0-poc.1.tgz"
TGZ2="$ROOT/artifacts/suntory-theme-0.0.0-poc.2.tgz"
[ -f "$TGZ1" ] || { echo "ERROR: missing $TGZ1; run build-c1.sh" >&2; exit 1; }
[ -f "$TGZ2" ] || { echo "ERROR: missing $TGZ2; run build-c2.sh" >&2; exit 1; }
WORK="${SPOC_WORKDIR:-$(mktemp -d "${TMPDIR:-/tmp}/spoc-c2.XXXXXX")}"
mkdir -p "$WORK"
echo "workdir: $WORK" > "$LOGS/c2-workdir.txt"

# --- C2 tarball boundary ----------------------------------------------------
tar -tzf "$TGZ2" | sort > "$LOGS/c2-tarball-listing.txt"
mkdir -p "$WORK/tarball"
tar -xzf "$TGZ2" -C "$WORK/tarball"
node - "$WORK/tarball/package/package.json" > "$LOGS/c2-package-boundary.json" <<'NODE'
const p = require(process.argv[2]);
console.log(JSON.stringify({
  name: p.name,
  version: p.version,
  private: p.private,
  files: p.files,
  peerDependencies: p.peerDependencies,
  engines: p.engines,
  lifecycleScripts: Object.keys(p.scripts ?? {}).filter((k) => ["preinstall", "install", "postinstall", "prepare"].includes(k)),
}, null, 2));
NODE
assert_contains "c2-version" "$LOGS/c2-package-boundary.json" '"version": "0.0.0-poc.2"'
assert_contains "c2-private" "$LOGS/c2-package-boundary.json" '"private": true'
assert_contains "c2-no-lifecycle" "$LOGS/c2-package-boundary.json" '"lifecycleScripts": []'
assert_not_contains "c2-no-consumer-content" "$LOGS/c2-tarball-listing.txt" "package/consumer/"

# --- C2 packed consumer -----------------------------------------------------
cp -R "$ROOT/consumer" "$WORK/consumer"
cd "$WORK/consumer"
npm install --no-audit --no-fund "$TGZ2" astro@7.4.13 @astrojs/check@0.9.12 typescript@6.0.3 > "$LOGS/20-c2-npm-install.log" 2>&1
assert_eq "c2-npm-install" "$?" 0
assert_eq "c2-installed-version" "$(node -p "require('./node_modules/suntory-theme/package.json').version" 2>/dev/null)" "0.0.0-poc.2"
npm run build > "$LOGS/21-c2-build.log" 2>&1
assert_eq "c2-build" "$?" 0
npm run check > "$LOGS/22-c2-check.log" 2>&1
assert_eq "c2-check" "$?" 0
assert_file "c2-post" dist/en/posts/hello/index.html

# --- feedLimit --------------------------------------------------------------
cp astro.config.mjs "$WORK/astro.config.c2.good.mjs"
python3 - <<'PY'
p = "astro.config.mjs"
s = open(p, encoding="utf-8").read()
s = s.replace("archivePageSize: 2,", "archivePageSize: 2,\n      feedLimit: 1,")
open(p, "w", encoding="utf-8").write(s)
PY
npm run build > "$LOGS/23-c2-feed-limit.log" 2>&1
assert_eq "c2-feedLimit-build" "$?" 0
assert_eq "c2-rss-feedLimit-items" "$(grep -c '<item>' dist/en/rss.xml)" "1"
assert_eq "c2-atom-feedLimit-entries" "$(grep -c '<entry>' dist/en/atom.xml)" "1"
cp "$WORK/astro.config.c2.good.mjs" astro.config.mjs

# --- removed pageSize migration diagnostic ---------------------------------
python3 - <<'PY'
p = "astro.config.mjs"
s = open(p, encoding="utf-8").read()
s = s.replace("archivePageSize: 2,", "pageSize: 2,")
open(p, "w", encoding="utf-8").write(s)
PY
npm run build > "$LOGS/24-c2-removed-key.log" 2>&1
assert_ne "c2-removed-key-fails" "$?" 0
assert_contains "c2-removed-key-code" "$LOGS/24-c2-removed-key.log" "CONFIG_REMOVED_KEY"
assert_contains "c2-removed-key-fix" "$LOGS/24-c2-removed-key.log" "rename pageSize to archivePageSize"
cp "$WORK/astro.config.c2.good.mjs" astro.config.mjs
npm run build > "$LOGS/25-c2-renamed-key-build.log" 2>&1
assert_eq "c2-renamed-key-build" "$?" 0

# --- upgrade / rollback -----------------------------------------------------
cp -R "$ROOT/consumer" "$WORK/upgrade"
cd "$WORK/upgrade"
npm install --no-audit --no-fund "$TGZ1" astro@7.4.13 > "$LOGS/26-upgrade-c1-install.log" 2>&1
assert_eq "upgrade-c1-install" "$?" 0
npm run build > "$LOGS/27-upgrade-c1-build.log" 2>&1
assert_eq "upgrade-c1-build" "$?" 0

hash_user_files() {
  find content src -type f -print0 | sort -z | xargs -0 sha256sum
  sha256sum astro.config.mjs tsconfig.json
}
hash_user_files > "$LOGS/c2-user-before.sha"
npm install --no-audit --no-fund "$TGZ2" > "$LOGS/28-upgrade-c2-install.log" 2>&1
assert_eq "upgrade-c2-install" "$?" 0
assert_eq "upgrade-c2-version" "$(node -p "require('./node_modules/suntory-theme/package.json').version" 2>/dev/null)" "0.0.0-poc.2"
npm run build > "$LOGS/29-upgrade-c2-build.log" 2>&1
assert_eq "upgrade-c2-build" "$?" 0
hash_user_files > "$LOGS/c2-user-after.sha"
diff -u "$LOGS/c2-user-before.sha" "$LOGS/c2-user-after.sha" > "$LOGS/c2-user-upgrade.diff"
assert_eq "upgrade-user-files-unchanged" "$?" 0

npm install --no-audit --no-fund "$TGZ1" > "$LOGS/30-rollback-c1-install.log" 2>&1
assert_eq "rollback-c1-install" "$?" 0
assert_eq "rollback-c1-version" "$(node -p "require('./node_modules/suntory-theme/package.json').version" 2>/dev/null)" "0.0.0-poc.1"
npm run build > "$LOGS/31-rollback-c1-build.log" 2>&1
assert_eq "rollback-c1-build" "$?" 0
hash_user_files > "$LOGS/c2-user-rollback.sha"
diff -u "$LOGS/c2-user-before.sha" "$LOGS/c2-user-rollback.sha" > "$LOGS/c2-user-rollback.diff"
assert_eq "rollback-user-files-unchanged" "$?" 0

# --- summary ---------------------------------------------------------------
if [ "$FAIL" -ne 0 ]; then
  echo "C2_GATE: FAIL ($FAIL failures, $PASS passes)"
  exit 1
fi
echo "C2_GATE: PASS ($PASS checks)"
