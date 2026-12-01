#!/usr/bin/env bash
# Verify Q-PKG C1 successor (0.0.0-poc.5) as an actual packed consumer.
# PASS, FAIL and INCOMPLETE are distinct; harness self-tests prove failures cannot pass.
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/../.." && pwd)"
EVIDENCE="${1:-$REPO/docs/evidence/2026-12-01-shared-poc-candidates}"
LOGS="$EVIDENCE/logs"
VER="$EVIDENCE/verification"
mkdir -p "$LOGS" "$VER"
ASSERT="$VER/qpkg-c1-assertions.tsv"
: > "$ASSERT"
. "$ROOT/scripts/lib.sh"

WORK="${SPOC_WORKDIR:-$(mktemp -d "${TMPDIR:-/tmp}/spoc-qpkg-c1.XXXXXX")}"
mkdir -p "$WORK"
TGZ="$ROOT/artifacts/suntory-theme-0.0.0-poc.5.tgz"
INSTANT="2026-01-01T00:00:00Z"
echo "workdir: $WORK" > "$LOGS/qpkg-c1-workdir.txt"

harness_selftest
check_artifact_lock
require_cmd qpkg-c1-node node
require_cmd qpkg-c1-npm npm
require_cmd qpkg-c1-pnpm pnpm
require_file qpkg-c1-tarball "$TGZ"

# --- tarball boundary -------------------------------------------------------
tar -tzf "$TGZ" | sort > "$LOGS/qpkg-c1-tarball-listing.txt"
mkdir -p "$WORK/tarball"
tar -xzf "$TGZ" -C "$WORK/tarball"
node - "$WORK/tarball/package/package.json" > "$LOGS/qpkg-c1-package-boundary.json" <<'NODE'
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
assert_contains qpkg-c1-version "$LOGS/qpkg-c1-package-boundary.json" '"version": "0.0.0-poc.5"'
assert_contains qpkg-c1-private "$LOGS/qpkg-c1-package-boundary.json" '"private": true'
assert_contains qpkg-c1-yaml-dependency "$LOGS/qpkg-c1-package-boundary.json" '"yaml": "2.9.1"'
assert_contains qpkg-c1-no-lifecycle "$LOGS/qpkg-c1-package-boundary.json" '"lifecycleScripts": []'
assert_not_contains qpkg-c1-no-consumer-content "$LOGS/qpkg-c1-tarball-listing.txt" "package/consumer/"
assert_not_contains qpkg-c1-no-dist "$LOGS/qpkg-c1-tarball-listing.txt" "package/dist/"

# --- npm packed consumer ----------------------------------------------------
NPM="$WORK/npm"
fresh_consumer "$NPM"
( cd "$NPM" && npm install --no-audit --no-fund "$TGZ" astro@7.4.13 @astrojs/check@0.9.12 typescript@6.0.3 ) > "$LOGS/60-qpkg-c1-npm-install.log" 2>&1
assert_eq qpkg-c1-npm-install "$?" 0
assert_eq qpkg-c1-npm-installed-version "$(cd "$NPM" && node -p "require('./node_modules/suntory-theme/package.json').version")" "0.0.0-poc.5"
REAL="$(realpath "$NPM/node_modules/suntory-theme")"
case "$REAL" in
  "$ROOT/theme"*) bad qpkg-c1-npm-no-source-substitution "$REAL" ;;
  *) ok qpkg-c1-npm-no-source-substitution "$REAL" ;;
esac
installed_matches_tarball "$NPM" "$TGZ" qpkg-c1-npm
assert_file qpkg-c1-npm-lockfile "$NPM/package-lock.json"
cp "$NPM/package-lock.json" "$LOGS/qpkg-c1-npm-package-lock.json"

( cd "$NPM" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/61-qpkg-c1-npm-build.log" 2>&1
assert_eq qpkg-c1-npm-build "$?" 0
( cd "$NPM" && npm run check ) > "$LOGS/62-qpkg-c1-npm-check.log" 2>&1
assert_eq qpkg-c1-npm-check "$?" 0

( cd "$NPM" && ./node_modules/.bin/suntory-theme --version ) > "$LOGS/63-qpkg-c1-cli-version.log" 2>&1
assert_eq qpkg-c1-cli-version-exit "$?" 0
assert_contains qpkg-c1-cli-version "$LOGS/63-qpkg-c1-cli-version.log" "0.0.0-poc.5"
( cd "$NPM" && ./node_modules/.bin/suntory-theme validate --root . --json ) > "$LOGS/64-qpkg-c1-cli-validate.log" 2>&1
assert_eq qpkg-c1-cli-validate-exit "$?" 0
assert_contains qpkg-c1-cli-validate "$LOGS/64-qpkg-c1-cli-validate.log" '"ok":true'

# --- approved contract surfaces --------------------------------------------
find "$NPM/dist" -type f | sort | sed 's|^dist/||' > "$LOGS/qpkg-c1-dist-files.txt"
for f in index.html posts/hello/index.html ja/posts/hello/index.html ja/index.html \
  sitemap.xml ja/sitemap.xml rss.xml ja/rss.xml atom.xml ja/atom.xml \
  llms.txt ja/llms.txt llms-full.txt ja/llms-full.txt posts/hello.md ja/posts/hello.md \
  archive/index.html archive/page/2/index.html tags/ai/index.html ja/tags/ai/index.html about/index.html; do
  assert_file "qpkg-c1-dist-$f" "$NPM/dist/$f"
done
assert_no_file qpkg-c1-no-default-prefix "$NPM/dist/en/index.html"
assert_contains qpkg-c1-default-unprefixed "$NPM/dist/sitemap.xml" "<loc>https://poc.example.com/posts/hello/</loc>"
assert_contains qpkg-c1-nondefault-prefixed "$NPM/dist/ja/sitemap.xml" "<loc>https://poc.example.com/ja/posts/hello/</loc>"
assert_contains qpkg-c1-hreflang-pair "$NPM/dist/posts/hello/index.html" 'hreflang="ja" href="https://poc.example.com/ja/posts/hello/"'
assert_contains qpkg-c1-hreflang-default "$NPM/dist/ja/posts/hello/index.html" 'hreflang="en" href="https://poc.example.com/posts/hello/"'
assert_contains qpkg-c1-rss-guid-stable "$NPM/dist/rss.xml" '<guid isPermaLink="false">urn:suntory:post:stable-identity:en</guid>'
assert_contains qpkg-c1-rss-guid-locale "$NPM/dist/ja/rss.xml" '<guid isPermaLink="false">urn:suntory:post:hello:ja</guid>'
assert_contains qpkg-c1-atom-stable-id "$NPM/dist/atom.xml" '<id>urn:suntory:post:stable-identity:en</id>'
assert_contains qpkg-c1-taxonomy-label-ja "$NPM/dist/ja/tags/ja-only/index.html" "Tag: 日本語のみ"
assert_contains qpkg-c1-taxonomy-slug-shared "$NPM/dist/tags/ai/index.html" "Tag: AI"
assert_contains qpkg-c1-identity-url "$NPM/dist/posts/identity-one/index.html" "Identity Post"
assert_contains qpkg-c1-noindex-meta "$NPM/dist/posts/noindex/index.html" '<meta name="robots" content="noindex"'
assert_contains qpkg-c1-unlisted-meta "$NPM/dist/posts/unlisted/index.html" '<meta name="robots" content="noindex"'
assert_not_contains qpkg-c1-sitemap-no-noindex "$NPM/dist/sitemap.xml" "/posts/noindex/"
assert_not_contains qpkg-c1-sitemap-no-unlisted "$NPM/dist/sitemap.xml" "/posts/unlisted/"
assert_not_contains qpkg-c1-rss-no-noindex "$NPM/dist/rss.xml" "Noindex Post"
assert_not_contains qpkg-c1-rss-no-unlisted "$NPM/dist/rss.xml" "Unlisted Post"
assert_not_contains qpkg-c1-llms-no-noindex "$NPM/dist/llms.txt" "Noindex Post"
assert_not_contains qpkg-c1-llms-no-unlisted "$NPM/dist/llms.txt" "Unlisted Post"
assert_no_file qpkg-c1-mirror-no-noindex "$NPM/dist/posts/noindex.md"
assert_no_file qpkg-c1-mirror-no-unlisted "$NPM/dist/posts/unlisted.md"
for p in private draft scheduled expired; do
  assert_no_file "qpkg-c1-hidden-$p" "$NPM/dist/posts/$p/index.html"
done
assert_contains qpkg-c1-cjk-body "$NPM/dist/posts/cjk/index.html" "中文正文"
assert_contains qpkg-c1-mirror-body "$NPM/dist/posts/identity-one.md" "The identity body."

# --- legacy pages in the default root --------------------------------------
cp "$ROOT/fixtures/legacy-page/content/pages/legacy-body.md" "$NPM/content/pages/legacy-body.md"
( cd "$NPM" && ./node_modules/.bin/suntory-theme validate --root . ) > "$LOGS/qpkg-c1-cli-legacy-page-body.log" 2>&1
assert_eq qpkg-c1-cli-legacy-page-body-exit "$?" 2
assert_contains qpkg-c1-cli-legacy-page-body-code "$LOGS/qpkg-c1-cli-legacy-page-body.log" "LEGACY_ENCRYPTED_FAIL_CLOSED"
( cd "$NPM" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/qpkg-c1-build-legacy-page-body.log" 2>&1
assert_ne qpkg-c1-build-legacy-page-body-fails "$?" 0
assert_contains qpkg-c1-build-legacy-page-body-code "$LOGS/qpkg-c1-build-legacy-page-body.log" "LEGACY_ENCRYPTED_FAIL_CLOSED"
rm -f "$NPM/content/pages/legacy-body.md"
cp "$ROOT/fixtures/legacy-page/content/pages/legacy-meta.md" "$NPM/content/pages/legacy-meta.md"
( cd "$NPM" && ./node_modules/.bin/suntory-theme validate --root . ) > "$LOGS/qpkg-c1-cli-legacy-page-meta.log" 2>&1
assert_eq qpkg-c1-cli-legacy-page-meta-exit "$?" 2
assert_contains qpkg-c1-cli-legacy-page-meta-code "$LOGS/qpkg-c1-cli-legacy-page-meta.log" "LEGACY_ENCRYPTED_FAIL_CLOSED"
( cd "$NPM" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/qpkg-c1-build-legacy-page-meta.log" 2>&1
assert_ne qpkg-c1-build-legacy-page-meta-fails "$?" 0
assert_contains qpkg-c1-build-legacy-page-meta-code "$LOGS/qpkg-c1-build-legacy-page-meta.log" "LEGACY_ENCRYPTED_FAIL_CLOSED"
rm -f "$NPM/content/pages/legacy-meta.md"

# --- legacy post and metadata negatives ------------------------------------
negative_cli() {
  local name="$1" fixture="$2" file="$3" code="$4"
  cp "$ROOT/fixtures/$fixture/content/posts/$file" "$NPM/content/posts/$file"
  ( cd "$NPM" && ./node_modules/.bin/suntory-theme validate --root . ) > "$LOGS/qpkg-c1-cli-$name.log" 2>&1
  assert_eq "qpkg-c1-cli-$name-exit" "$?" 2
  assert_contains "qpkg-c1-cli-$name-code" "$LOGS/qpkg-c1-cli-$name.log" "$code"
  ( cd "$NPM" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/qpkg-c1-build-$name.log" 2>&1
  assert_ne "qpkg-c1-build-$name-fails" "$?" 0
  assert_contains "qpkg-c1-build-$name-code" "$LOGS/qpkg-c1-build-$name.log" "$code"
  rm -f "$NPM/content/posts/$file"
}
negative_cli legacy-password legacy password.md "LEGACY_ENCRYPTED_FAIL_CLOSED"
negative_cli legacy-encrypt legacy legacy.md "LEGACY_ENCRYPTED_FAIL_CLOSED"
cp "$ROOT/fixtures/duplicate/content/posts/dup-a.md" "$NPM/content/posts/dup-a.md"
cp "$ROOT/fixtures/duplicate/content/posts/dup-b.md" "$NPM/content/posts/dup-b.md"
( cd "$NPM" && ./node_modules/.bin/suntory-theme validate --root . ) > "$LOGS/qpkg-c1-cli-duplicate.log" 2>&1
assert_eq qpkg-c1-cli-duplicate-exit "$?" 2
assert_contains qpkg-c1-cli-duplicate-code "$LOGS/qpkg-c1-cli-duplicate.log" "CONTENT_DUPLICATE_ID"
( cd "$NPM" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/qpkg-c1-build-duplicate.log" 2>&1
assert_ne qpkg-c1-build-duplicate-fails "$?" 0
assert_contains qpkg-c1-build-duplicate-code "$LOGS/qpkg-c1-build-duplicate.log" "CONTENT_DUPLICATE_ID"
rm -f "$NPM/content/posts/dup-a.md" "$NPM/content/posts/dup-b.md"
negative_cli reserved reserved admin.md "CONTENT_RESERVED_SLUG"
negative_cli taxonomy unknown-taxonomy bad.md "TAXONOMY_UNKNOWN_TERM"
negative_cli invalid-time invalid-time bad.md "TIME_INVALID"
negative_cli ambiguous-time ambiguous-time bad.md "TIME_AMBIGUOUS"
negative_cli invalid-calendar invalid-calendar bad.md "TIME_INVALID"
negative_cli invalid-explicit invalid-explicit bad.md "TIME_INVALID"

# --- custom content root ----------------------------------------------------
CUSTOM="$WORK/custom"
fresh_consumer "$CUSTOM"
cp "$ROOT/fixtures/custom-root/suntory.config.yaml" "$CUSTOM/suntory.config.yaml"
cp -R "$ROOT/fixtures/custom-root/site-content" "$CUSTOM/site-content"
( cd "$CUSTOM" && npm install --no-audit --no-fund "$TGZ" astro@7.4.13 ) > "$LOGS/65-qpkg-c1-custom-install.log" 2>&1
assert_eq qpkg-c1-custom-install "$?" 0
( cd "$CUSTOM" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/66-qpkg-c1-custom-legacy-page.log" 2>&1
assert_ne qpkg-c1-custom-legacy-page-fails "$?" 0
assert_contains qpkg-c1-custom-legacy-page-code "$LOGS/66-qpkg-c1-custom-legacy-page.log" "LEGACY_ENCRYPTED_FAIL_CLOSED"
rm -f "$CUSTOM/site-content/pages/legacy-page.md"
( cd "$CUSTOM" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/67-qpkg-c1-custom-legacy-post.log" 2>&1
assert_ne qpkg-c1-custom-legacy-post-fails "$?" 0
assert_contains qpkg-c1-custom-legacy-post-code "$LOGS/67-qpkg-c1-custom-legacy-post.log" "LEGACY_ENCRYPTED_FAIL_CLOSED"
rm -f "$CUSTOM/site-content/posts/legacy-post.md"
( cd "$CUSTOM" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/68-qpkg-c1-custom-valid.log" 2>&1
assert_eq qpkg-c1-custom-valid-build "$?" 0
assert_file qpkg-c1-custom-valid-post "$CUSTOM/dist/posts/hello/index.html"
assert_file qpkg-c1-custom-valid-page "$CUSTOM/dist/about/index.html"

ESCAPE="$WORK/escape"
fresh_consumer "$ESCAPE"
cp "$ROOT/fixtures/escaping-root/suntory.config.yaml" "$ESCAPE/suntory.config.yaml"
( cd "$ESCAPE" && npm install --no-audit --no-fund "$TGZ" astro@7.4.13 ) > "$LOGS/69-qpkg-c1-escape-install.log" 2>&1
( cd "$ESCAPE" && ./node_modules/.bin/suntory-theme validate --root . ) > "$LOGS/70-qpkg-c1-escape.log" 2>&1
assert_eq qpkg-c1-escape-exit "$?" 2
assert_contains qpkg-c1-escape-code "$LOGS/70-qpkg-c1-escape.log" "CONFIG_PATH_ESCAPE"

SYMLINK="$WORK/symlink"
fresh_consumer "$SYMLINK"
cp "$ROOT/fixtures/symlink-root/suntory.config.yaml" "$SYMLINK/suntory.config.yaml"
ln -s content "$SYMLINK/site-content"
( cd "$SYMLINK" && npm install --no-audit --no-fund "$TGZ" astro@7.4.13 ) > "$LOGS/71-qpkg-c1-symlink-install.log" 2>&1
( cd "$SYMLINK" && ./node_modules/.bin/suntory-theme validate --root . ) > "$LOGS/72-qpkg-c1-symlink.log" 2>&1
assert_eq qpkg-c1-symlink-exit "$?" 2
assert_contains qpkg-c1-symlink-code "$LOGS/72-qpkg-c1-symlink.log" "CONFIG_PATH_SYMLINK"

# --- config secret boundary -------------------------------------------------
cp "$NPM/suntory.config.yaml" "$WORK/config.good.yaml"
cp "$ROOT/fixtures/bad-yaml/suntory.config.yaml" "$NPM/suntory.config.yaml"
( cd "$NPM" && ./node_modules/.bin/suntory-theme validate --root . ) > "$LOGS/qpkg-c1-secret-config.log" 2>&1
assert_eq qpkg-c1-secret-config-exit "$?" 2
assert_contains qpkg-c1-secret-config-code "$LOGS/qpkg-c1-secret-config.log" "CONFIG_UNKNOWN_KEY"
assert_not_contains qpkg-c1-secret-not-echoed "$LOGS/qpkg-c1-secret-config.log" "POC_SECRET_CONFIG_VALUE_7b2c"
cp "$WORK/config.good.yaml" "$NPM/suntory.config.yaml"

SENTINEL="POC_SECRET_ENV_VALUE_$(date +%s)_9c2f"
( cd "$NPM" && POC_SECRET_ENV_VALUE_5c9d="$SENTINEL" SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/qpkg-c1-secret-env-build.log" 2>&1
assert_eq qpkg-c1-secret-env-build "$?" 0
grep -R "$SENTINEL" "$NPM/dist" > "$LOGS/qpkg-c1-secret-env-scan.txt" 2>&1
scan_rc=$?
case "$scan_rc" in
  0) bad qpkg-c1-secret-env-not-in-dist "found synthetic value in dist" ;;
  1) ok qpkg-c1-secret-env-not-in-dist ;;
  *) incomplete qpkg-c1-secret-env-not-in-dist "scan failed with exit $scan_rc" ;;
esac
printf '%s\n' "$SENTINEL" > "$WORK/secret-positive-control.txt"
grep -qF "$SENTINEL" "$WORK/secret-positive-control.txt"
assert_eq qpkg-c1-secret-positive-control "$?" 0

# --- deterministic clock and time semantics --------------------------------
( cd "$NPM" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/73-qpkg-c1-det-a.log" 2>&1
find "$NPM/dist" -type f -print0 | sort -z | xargs -0 sha256sum > "$LOGS/qpkg-c1-det-a.sha"
( cd "$NPM" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/74-qpkg-c1-det-b.log" 2>&1
find "$NPM/dist" -type f -print0 | sort -z | xargs -0 sha256sum > "$LOGS/qpkg-c1-det-b.sha"
diff -u "$LOGS/qpkg-c1-det-a.sha" "$LOGS/qpkg-c1-det-b.sha" > "$LOGS/qpkg-c1-determinism.diff"
assert_eq qpkg-c1-byte-determinism "$?" 0
cp "$ROOT/scripts/time-selftest.mjs" "$NPM/time-selftest.mjs"
( cd "$NPM" && node time-selftest.mjs ) > "$LOGS/qpkg-c1-time-selftest.log" 2>&1
assert_eq qpkg-c1-time-selftest "$?" 0
cp "$ROOT/scripts/publication-selftest.mjs" "$NPM/publication-selftest.mjs"
( cd "$NPM" && node publication-selftest.mjs ) > "$LOGS/qpkg-c1-publication-selftest.log" 2>&1
assert_eq qpkg-c1-publication-selftest "$?" 0

# --- identity survives a slug edit -----------------------------------------
cp "$NPM/content/posts/identity.md" "$WORK/identity.md.bak"
( cd "$NPM" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/qpkg-c1-identity-a.log" 2>&1
GUID_A="$(grep -o 'urn:suntory:post:stable-identity:en' "$NPM/dist/rss.xml" | head -1)"
perl -pi -e 's/slug: identity-one/slug: identity-two/' "$NPM/content/posts/identity.md"
( cd "$NPM" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/qpkg-c1-identity-b.log" 2>&1
GUID_B="$(grep -o 'urn:suntory:post:stable-identity:en' "$NPM/dist/rss.xml" | head -1)"
assert_eq qpkg-c1-identity-guid-stable "$GUID_B" "$GUID_A"
assert_file qpkg-c1-identity-new-url "$NPM/dist/posts/identity-two/index.html"
assert_no_file qpkg-c1-identity-old-url "$NPM/dist/posts/identity-one/index.html"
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
( cd "$BASE" && npm install --no-audit --no-fund "$TGZ" astro@7.4.13 ) > "$LOGS/75-qpkg-c1-base-install.log" 2>&1
assert_eq qpkg-c1-base-install "$?" 0
( cd "$BASE" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/76-qpkg-c1-base-build.log" 2>&1
assert_eq qpkg-c1-base-build "$?" 0
assert_contains qpkg-c1-base-canonical "$BASE/dist/posts/hello/index.html" 'canonical" href="https://poc.example.com/blog/posts/hello/"'
assert_contains qpkg-c1-base-sitemap "$BASE/dist/sitemap.xml" "<loc>https://poc.example.com/blog/</loc>"
assert_contains qpkg-c1-base-llms "$BASE/dist/llms.txt" "https://poc.example.com/blog/posts/hello/"

# --- pnpm parity ------------------------------------------------------------
PNPM="$WORK/pnpm"
fresh_consumer "$PNPM"
( cd "$PNPM" && pnpm add "$TGZ" astro@7.4.13 ) > "$LOGS/77-qpkg-c1-pnpm-install.log" 2>&1
assert_eq qpkg-c1-pnpm-install "$?" 0
assert_eq qpkg-c1-pnpm-installed-version "$(cd "$PNPM" && node -p "require('./node_modules/suntory-theme/package.json').version")" "0.0.0-poc.5"
REAL_PNPM="$(realpath "$PNPM/node_modules/suntory-theme")"
case "$REAL_PNPM" in
  "$ROOT/theme"*) bad qpkg-c1-pnpm-no-source-substitution "$REAL_PNPM" ;;
  *) ok qpkg-c1-pnpm-no-source-substitution "$REAL_PNPM" ;;
esac
assert_file qpkg-c1-pnpm-lockfile "$PNPM/pnpm-lock.yaml"
cp "$PNPM/pnpm-lock.yaml" "$LOGS/qpkg-c1-pnpm-lock.yaml"
( cd "$PNPM" && SUNTORY_BUILD_INSTANT="$INSTANT" pnpm run build ) > "$LOGS/78-qpkg-c1-pnpm-build.log" 2>&1
assert_eq qpkg-c1-pnpm-build "$?" 0

rm -rf "$NPM/dist" "$NPM/.astro" "$NPM/node_modules/.astro"
( cd "$NPM" && SUNTORY_BUILD_INSTANT="$INSTANT" npm run build ) > "$LOGS/79-qpkg-c1-parity-build.log" 2>&1
assert_eq qpkg-c1-parity-build "$?" 0
( cd "$NPM" && find dist -type f | sort | sed 's|^dist/||' ) > "$LOGS/qpkg-c1-npm-paths.txt"
( cd "$PNPM" && find dist -type f | sort | sed 's|^dist/||' ) > "$LOGS/qpkg-c1-pnpm-paths.txt"
require_nonempty qpkg-c1-npm-paths "$LOGS/qpkg-c1-npm-paths.txt"
require_nonempty qpkg-c1-pnpm-paths "$LOGS/qpkg-c1-pnpm-paths.txt"
diff -u "$LOGS/qpkg-c1-npm-paths.txt" "$LOGS/qpkg-c1-pnpm-paths.txt" > "$LOGS/qpkg-c1-path-parity.diff"
assert_eq qpkg-c1-path-parity "$?" 0
( cd "$NPM" && find dist -type f -print0 | sort -z | xargs -0 sha256sum | sed 's|dist/||' ) > "$LOGS/qpkg-c1-npm-content.sha"
( cd "$PNPM" && find dist -type f -print0 | sort -z | xargs -0 sha256sum | sed 's|dist/||' ) > "$LOGS/qpkg-c1-pnpm-content.sha"
require_nonempty qpkg-c1-npm-content "$LOGS/qpkg-c1-npm-content.sha"
require_nonempty qpkg-c1-pnpm-content "$LOGS/qpkg-c1-pnpm-content.sha"
diff -u "$LOGS/qpkg-c1-npm-content.sha" "$LOGS/qpkg-c1-pnpm-content.sha" > "$LOGS/qpkg-c1-content-parity.diff"
assert_eq qpkg-c1-content-parity "$?" 0

finish
