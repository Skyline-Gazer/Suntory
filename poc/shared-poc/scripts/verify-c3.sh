#!/usr/bin/env bash
# Verify the C1 successor (0.0.0-poc.3) as an actual packed consumer.
# PASS, FAIL and INCOMPLETE are distinct; the harness self-test proves failures cannot pass.
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/../.." && pwd)"
EVIDENCE="${1:-$REPO/docs/evidence/2026-12-01-shared-poc-candidates}"
LOGS="$EVIDENCE/logs"
VER="$EVIDENCE/verification"
mkdir -p "$LOGS" "$VER"
ASSERT="$VER/c3-assertions.tsv"
: > "$ASSERT"
. "$ROOT/scripts/lib.sh"

WORK="${SPOC_WORKDIR:-$(mktemp -d "${TMPDIR:-/tmp}/spoc-c3.XXXXXX")}"
mkdir -p "$WORK"
TGZ="$ROOT/artifacts/suntory-theme-0.0.0-poc.3.tgz"
INSTANT="2026-01-01T00:00:00Z"
echo "workdir: $WORK" > "$LOGS/c3-workdir.txt"

harness_selftest
check_artifact_lock
require_cmd c3-node node
require_cmd c3-npm npm
require_cmd c3-pnpm pnpm
require_file c3-tarball "$TGZ"

# --- tarball boundary -------------------------------------------------------
tar -tzf "$TGZ" | sort > "$LOGS/c3-tarball-listing.txt"
mkdir -p "$WORK/tarball"
tar -xzf "$TGZ" -C "$WORK/tarball"
node - "$WORK/tarball/package/package.json" > "$LOGS/c3-package-boundary.json" <<'NODE'
const p = require(process.argv[2]);
console.log(JSON.stringify({
  name: p.name,
  version: p.version,
  private: p.private,
  files: p.files,
  dependencies: p.dependencies,
  peerDependencies: p.peerDependencies,
  engines: p.engines,
  lifecycleScripts: Object.keys(p.scripts ?? {}).filter((k) => ["preinstall", "install", "postinstall", "prepare"].includes(k)),
}, null, 2));
NODE
assert_contains c3-version "$LOGS/c3-package-boundary.json" '"version": "0.0.0-poc.3"'
assert_contains c3-private "$LOGS/c3-package-boundary.json" '"private": true'
assert_contains c3-yaml-dependency "$LOGS/c3-package-boundary.json" '"yaml": "2.9.1"'
assert_contains c3-no-lifecycle "$LOGS/c3-package-boundary.json" '"lifecycleScripts": []'
assert_not_contains c3-no-consumer-content "$LOGS/c3-tarball-listing.txt" "package/consumer/"
assert_not_contains c3-no-dist "$LOGS/c3-tarball-listing.txt" "package/dist/"

NPM="$WORK/npm"
fresh_consumer "$NPM"
( cd "$NPM" && npm install --no-audit --no-fund "$TGZ" astro@7.4.13 @astrojs/check@0.9.12 typescript@6.0.3 ) > "$LOGS/30-c3-npm-install.log" 2>&1
assert_eq c3-npm-install "$?" 0
assert_eq c3-npm-installed-version "$(cd "$NPM" && node -p "require('./node_modules/suntory-theme/package.json').version")" "0.0.0-poc.3"
REAL="$(realpath "$NPM/node_modules/suntory-theme")"
case "$REAL" in
  "$ROOT/theme"*) bad c3-npm-no-source-substitution "$REAL" ;;
  *) ok c3-npm-no-source-substitution "$REAL" ;;
esac
installed_matches_tarball "$NPM" "$TGZ" c3-npm
assert_file c3-npm-lockfile "$NPM/package-lock.json"
cp "$NPM/package-lock.json" "$LOGS/c3-npm-package-lock.json"

( cd "$NPM" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/31-c3-npm-build.log" 2>&1
assert_eq c3-npm-build "$?" 0
( cd "$NPM" && npm run check ) > "$LOGS/32-c3-npm-check.log" 2>&1
assert_eq c3-npm-check "$?" 0

( cd "$NPM" && ./node_modules/.bin/suntory-theme --version ) > "$LOGS/33-c3-cli-version.log" 2>&1
assert_eq c3-cli-version-exit "$?" 0
assert_contains c3-cli-version "$LOGS/33-c3-cli-version.log" "0.0.0-poc.3"
( cd "$NPM" && ./node_modules/.bin/suntory-theme validate --root . --json ) > "$LOGS/34-c3-cli-validate.log" 2>&1
assert_eq c3-cli-validate-exit "$?" 0
assert_contains c3-cli-validate "$LOGS/34-c3-cli-validate.log" '"ok":true'

# --- approved contract surfaces --------------------------------------------
find "$NPM/dist" -type f | sort | sed 's|^dist/||' > "$LOGS/c3-dist-files.txt"
for f in index.html posts/hello/index.html ja/posts/hello/index.html ja/index.html \
  sitemap.xml ja/sitemap.xml rss.xml ja/rss.xml atom.xml ja/atom.xml \
  llms.txt ja/llms.txt llms-full.txt ja/llms-full.txt posts/hello.md ja/posts/hello.md \
  archive/index.html archive/page/2/index.html tags/ai/index.html ja/tags/ai/index.html about/index.html; do
  assert_file "c3-dist-$f" "$NPM/dist/$f"
done
assert_no_file c3-no-default-prefix "$NPM/dist/en/index.html"
assert_contains c3-default-unprefixed "$NPM/dist/sitemap.xml" "<loc>https://poc.example.com/posts/hello/</loc>"
assert_contains c3-nondefault-prefixed "$NPM/dist/ja/sitemap.xml" "<loc>https://poc.example.com/ja/posts/hello/</loc>"
assert_contains c3-hreflang-pair "$NPM/dist/posts/hello/index.html" 'hreflang="ja" href="https://poc.example.com/ja/posts/hello/"'
assert_contains c3-hreflang-default "$NPM/dist/ja/posts/hello/index.html" 'hreflang="en" href="https://poc.example.com/posts/hello/"'
assert_contains c3-rss-guid-stable "$NPM/dist/rss.xml" '<guid isPermaLink="false">urn:suntory:post:stable-identity:en</guid>'
assert_contains c3-rss-guid-locale "$NPM/dist/ja/rss.xml" '<guid isPermaLink="false">urn:suntory:post:hello:ja</guid>'
assert_contains c3-atom-stable-id "$NPM/dist/atom.xml" '<id>urn:suntory:post:stable-identity:en</id>'
assert_contains c3-taxonomy-label-ja "$NPM/dist/ja/tags/ja-only/index.html" "Tag: 日本語のみ"
assert_contains c3-taxonomy-slug-shared "$NPM/dist/tags/ai/index.html" "Tag: AI"
assert_contains c3-identity-url "$NPM/dist/posts/identity-one/index.html" "Identity Post"
assert_contains c3-noindex-meta "$NPM/dist/posts/noindex/index.html" '<meta name="robots" content="noindex"'
assert_contains c3-unlisted-meta "$NPM/dist/posts/unlisted/index.html" '<meta name="robots" content="noindex"'
assert_not_contains c3-sitemap-no-noindex "$NPM/dist/sitemap.xml" "/posts/noindex/"
assert_not_contains c3-sitemap-no-unlisted "$NPM/dist/sitemap.xml" "/posts/unlisted/"
assert_not_contains c3-rss-no-noindex "$NPM/dist/rss.xml" "Noindex Post"
assert_not_contains c3-rss-no-unlisted "$NPM/dist/rss.xml" "Unlisted Post"
assert_not_contains c3-llms-no-noindex "$NPM/dist/llms.txt" "Noindex Post"
assert_not_contains c3-llms-no-unlisted "$NPM/dist/llms.txt" "Unlisted Post"
assert_no_file c3-mirror-no-noindex "$NPM/dist/posts/noindex.md"
assert_no_file c3-mirror-no-unlisted "$NPM/dist/posts/unlisted.md"
for p in private draft scheduled expired; do
  assert_no_file "c3-hidden-$p" "$NPM/dist/posts/$p/index.html"
done
assert_contains c3-cjk-body "$NPM/dist/posts/cjk/index.html" "中文正文"
assert_contains c3-mirror-body "$NPM/dist/posts/identity-one.md" "The identity body."
grep -R "POC_SECRET_LEGACY_9f3a\|Legacy protected body" "$NPM/dist" > "$LOGS/c3-legacy-leak-scan.txt" 2>&1 || true
assert_not_contains c3-no-legacy-leak "$LOGS/c3-legacy-leak-scan.txt" "POC_SECRET_LEGACY_9f3a"
assert_not_contains c3-no-legacy-body "$LOGS/c3-legacy-leak-scan.txt" "Legacy protected body"

# --- negative fixtures through the installed CLI and build -----------------
negative_cli() {
  local name="$1" fixture="$2" file="$3" code="$4"
  cp "$ROOT/fixtures/$fixture/content/posts/$file" "$NPM/content/posts/$file"
  ( cd "$NPM" && ./node_modules/.bin/suntory-theme validate --root . ) > "$LOGS/c3-cli-$name.log" 2>&1
  assert_eq "c3-cli-$name-exit" "$?" 2
  assert_contains "c3-cli-$name-code" "$LOGS/c3-cli-$name.log" "$code"
  ( cd "$NPM" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/c3-build-$name.log" 2>&1
  assert_ne "c3-build-$name-fails" "$?" 0
  assert_contains "c3-build-$name-code" "$LOGS/c3-build-$name.log" "$code"
  rm -f "$NPM/content/posts/$file"
}
negative_cli legacy-password legacy password.md "LEGACY_ENCRYPTED_FAIL_CLOSED"
negative_cli legacy-encrypt legacy legacy.md "LEGACY_ENCRYPTED_FAIL_CLOSED"
cp "$ROOT/fixtures/duplicate/content/posts/dup-a.md" "$NPM/content/posts/dup-a.md"
cp "$ROOT/fixtures/duplicate/content/posts/dup-b.md" "$NPM/content/posts/dup-b.md"
( cd "$NPM" && ./node_modules/.bin/suntory-theme validate --root . ) > "$LOGS/c3-cli-duplicate.log" 2>&1
assert_eq c3-cli-duplicate-exit "$?" 2
assert_contains c3-cli-duplicate-code "$LOGS/c3-cli-duplicate.log" "CONTENT_DUPLICATE_ID"
( cd "$NPM" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/c3-build-duplicate.log" 2>&1
assert_ne c3-build-duplicate-fails "$?" 0
assert_contains c3-build-duplicate-code "$LOGS/c3-build-duplicate.log" "CONTENT_DUPLICATE_ID"
rm -f "$NPM/content/posts/dup-a.md" "$NPM/content/posts/dup-b.md"
negative_cli reserved reserved admin.md "CONTENT_RESERVED_SLUG"
negative_cli taxonomy unknown-taxonomy bad.md "TAXONOMY_UNKNOWN_TERM"
negative_cli invalid-time invalid-time bad.md "TIME_INVALID"
negative_cli ambiguous-time ambiguous-time bad.md "TIME_AMBIGUOUS"

# --- config secret boundary -------------------------------------------------
cp "$NPM/suntory.config.yaml" "$WORK/config.good.yaml"
cp "$ROOT/fixtures/bad-yaml/suntory.config.yaml" "$NPM/suntory.config.yaml"
( cd "$NPM" && ./node_modules/.bin/suntory-theme validate --root . ) > "$LOGS/c3-secret-config.log" 2>&1
assert_eq c3-secret-config-exit "$?" 2
assert_contains c3-secret-config-code "$LOGS/c3-secret-config.log" "CONFIG_UNKNOWN_KEY"
assert_not_contains c3-secret-not-echoed "$LOGS/c3-secret-config.log" "POC_SECRET_CONFIG_VALUE_7b2c"
cp "$WORK/config.good.yaml" "$NPM/suntory.config.yaml"
( cd "$NPM" && POC_SECRET_ENV_VALUE_5c9d=do-not-leak SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/c3-secret-env-build.log" 2>&1
assert_eq c3-secret-env-build "$?" 0
grep -R "POC_SECRET_ENV_VALUE_5c9d" "$NPM/dist" > "$LOGS/c3-secret-env-scan.txt" 2>&1 || true
assert_not_contains c3-secret-env-not-in-dist "$LOGS/c3-secret-env-scan.txt" "POC_SECRET_ENV_VALUE_5c9d"

# --- deterministic clock and time semantics --------------------------------
( cd "$NPM" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/35-c3-det-a.log" 2>&1
find "$NPM/dist" -type f -print0 | sort -z | xargs -0 sha256sum > "$LOGS/c3-det-a.sha"
( cd "$NPM" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/36-c3-det-b.log" 2>&1
find "$NPM/dist" -type f -print0 | sort -z | xargs -0 sha256sum > "$LOGS/c3-det-b.sha"
diff -u "$LOGS/c3-det-a.sha" "$LOGS/c3-det-b.sha" > "$LOGS/c3-determinism.diff"
assert_eq c3-byte-determinism "$?" 0
cp "$ROOT/scripts/time-selftest.mjs" "$NPM/time-selftest.mjs"
( cd "$NPM" && node time-selftest.mjs ) > "$LOGS/c3-time-selftest.log" 2>&1
assert_eq c3-time-selftest "$?" 0
cp "$ROOT/scripts/publication-selftest.mjs" "$NPM/publication-selftest.mjs"
( cd "$NPM" && node publication-selftest.mjs ) > "$LOGS/c3-publication-selftest.log" 2>&1
assert_eq c3-publication-selftest "$?" 0

# --- identity survives a slug edit -----------------------------------------
cp "$NPM/content/posts/identity.md" "$WORK/identity.md.bak"
( cd "$NPM" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/c3-identity-a.log" 2>&1
GUID_A="$(grep -o 'urn:suntory:post:stable-identity:en' "$NPM/dist/rss.xml" | head -1)"
perl -pi -e 's/slug: identity-one/slug: identity-two/' "$NPM/content/posts/identity.md"
( cd "$NPM" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/c3-identity-b.log" 2>&1
GUID_B="$(grep -o 'urn:suntory:post:stable-identity:en' "$NPM/dist/rss.xml" | head -1)"
assert_eq c3-identity-guid-stable "$GUID_B" "$GUID_A"
assert_file c3-identity-new-url "$NPM/dist/posts/identity-two/index.html"
assert_no_file c3-identity-old-url "$NPM/dist/posts/identity-one/index.html"
cp "$WORK/identity.md.bak" "$NPM/content/posts/identity.md"

# --- base path --------------------------------------------------------------
BASE="$WORK/base"
fresh_consumer "$BASE"
python3 - "$BASE/astro.config.mjs" <<'PY'
import sys
p = sys.argv[1]
s = open(p, encoding="utf-8").read()
s = s.replace('site: "https://poc.example.com",', 'site: "https://poc.example.com",\n  base: "/blog/",')
open(p, "w", encoding="utf-8").write(s)
PY
( cd "$BASE" && npm install --no-audit --no-fund "$TGZ" astro@7.4.13 ) > "$LOGS/37-c3-base-install.log" 2>&1
assert_eq c3-base-install "$?" 0
( cd "$BASE" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/38-c3-base-build.log" 2>&1
assert_eq c3-base-build "$?" 0
assert_contains c3-base-canonical "$BASE/dist/posts/hello/index.html" 'canonical" href="https://poc.example.com/blog/posts/hello/"'
assert_contains c3-base-sitemap "$BASE/dist/sitemap.xml" "<loc>https://poc.example.com/blog/</loc>"
assert_contains c3-base-llms "$BASE/dist/llms.txt" "https://poc.example.com/blog/posts/hello/"

# --- pnpm parity ------------------------------------------------------------
PNPM="$WORK/pnpm"
fresh_consumer "$PNPM"
( cd "$PNPM" && pnpm add "$TGZ" astro@7.4.13 ) > "$LOGS/39-c3-pnpm-install.log" 2>&1
assert_eq c3-pnpm-install "$?" 0
assert_eq c3-pnpm-installed-version "$(cd "$PNPM" && node -p "require('./node_modules/suntory-theme/package.json').version")" "0.0.0-poc.3"
REAL_PNPM="$(realpath "$PNPM/node_modules/suntory-theme")"
case "$REAL_PNPM" in
  "$ROOT/theme"*) bad c3-pnpm-no-source-substitution "$REAL_PNPM" ;;
  *) ok c3-pnpm-no-source-substitution "$REAL_PNPM" ;;
esac
assert_file c3-pnpm-lockfile "$PNPM/pnpm-lock.yaml"
cp "$PNPM/pnpm-lock.yaml" "$LOGS/c3-pnpm-lock.yaml"
( cd "$PNPM" && SUNTORY_BUILD_INSTANT="$INSTANT" pnpm run build ) > "$LOGS/40-c3-pnpm-build.log" 2>&1
assert_eq c3-pnpm-build "$?" 0

# Rebuild the npm consumer after restoring the identity fixture, so parity is
# compared on the same content and not on the previous slug-edit build.
rm -rf "$NPM/dist" "$NPM/.astro" "$NPM/node_modules/.astro"
( cd "$NPM" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/41-c3-parity-build.log" 2>&1
assert_eq c3-parity-build "$?" 0

( cd "$NPM" && find dist -type f | sort | sed 's|^dist/||' ) > "$LOGS/c3-npm-paths.txt"
( cd "$PNPM" && find dist -type f | sort | sed 's|^dist/||' ) > "$LOGS/c3-pnpm-paths.txt"
diff -u "$LOGS/c3-npm-paths.txt" "$LOGS/c3-pnpm-paths.txt" > "$LOGS/c3-path-parity.diff"
assert_eq c3-path-parity "$?" 0
( cd "$NPM" && find dist -type f -print0 | sort -z | xargs -0 sha256sum | sed 's|dist/||' ) > "$LOGS/c3-npm-content.sha"
( cd "$PNPM" && find dist -type f -print0 | sort -z | xargs -0 sha256sum | sed 's|dist/||' ) > "$LOGS/c3-pnpm-content.sha"
diff -u "$LOGS/c3-npm-content.sha" "$LOGS/c3-pnpm-content.sha" > "$LOGS/c3-content-parity.diff"
assert_eq c3-content-parity "$?" 0

finish
