#!/usr/bin/env bash
# Verify C1 as an actual packed consumer: npm and pnpm, clean install by absolute
# tarball path (never a workspace link), root and /blog/ base, build, check,
# determinism, lifecycle exclusions, and negative fail-closed builds.
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/../.." && pwd)"
EVIDENCE="${1:-$REPO/docs/evidence/2026-12-01-shared-poc-candidates}"
LOGS="$EVIDENCE/logs"
VER="$EVIDENCE/verification"
mkdir -p "$LOGS" "$VER"
ASSERT="$VER/c1-assertions.tsv"
: > "$ASSERT"
. "$ROOT/scripts/lib.sh"

TGZ="$ROOT/artifacts/suntory-theme-0.0.0-poc.1.tgz"
[ -f "$TGZ" ] || { echo "ERROR: missing $TGZ; run build-c1.sh" >&2; exit 1; }
WORK="${SPOC_WORKDIR:-$(mktemp -d "${TMPDIR:-/tmp}/spoc-c1.XXXXXX")}"
mkdir -p "$WORK"
echo "workdir: $WORK" | tee "$LOGS/c1-workdir.txt"

# --- tarball boundary -------------------------------------------------------
tar -tzf "$TGZ" | sort > "$LOGS/c1-tarball-listing.txt"
mkdir -p "$WORK/tarball"
tar -xzf "$TGZ" -C "$WORK/tarball"
node - "$WORK/tarball/package/package.json" > "$LOGS/c1-package-boundary.json" <<'NODE'
const p = require(process.argv[2]);
console.log(JSON.stringify({
  name: p.name,
  version: p.version,
  private: p.private,
  files: p.files,
  exports: p.exports,
  peerDependencies: p.peerDependencies,
  engines: p.engines,
  lifecycleScripts: Object.keys(p.scripts ?? {}).filter((k) => ["preinstall", "install", "postinstall", "prepare"].includes(k)),
}, null, 2));
NODE
assert_contains "tarball-entrypoint" "$LOGS/c1-tarball-listing.txt" "package/index.js"
assert_contains "tarball-route" "$LOGS/c1-tarball-listing.txt" "package/src/routes/posts.astro"
assert_contains "tarball-cli" "$LOGS/c1-tarball-listing.txt" "package/bin/cli.mjs"
assert_not_contains "tarball-no-consumer-content" "$LOGS/c1-tarball-listing.txt" "package/consumer/"
assert_not_contains "tarball-no-dist" "$LOGS/c1-tarball-listing.txt" "package/dist/"
assert_contains "package-private" "$LOGS/c1-package-boundary.json" '"private": true'
assert_contains "package-peer-astro" "$LOGS/c1-package-boundary.json" '"astro": "^7.4.13"'
assert_contains "package-no-lifecycle" "$LOGS/c1-package-boundary.json" '"lifecycleScripts": []'
assert_contains "package-engines" "$LOGS/c1-package-boundary.json" '"node": ">=22.23.4"'

# --- npm packed consumer ----------------------------------------------------
cp -R "$ROOT/consumer" "$WORK/consumer"
cd "$WORK/consumer"
npm install --no-audit --no-fund "$TGZ" astro@7.4.13 @astrojs/check@0.9.12 typescript@6.0.3 > "$LOGS/01-npm-install.log" 2>&1
assert_eq "npm-install" "$?" 0
[ -L node_modules/suntory-theme ] && bad "installed-not-symlink" "node_modules/suntory-theme is a symlink" || ok "installed-not-symlink"
assert_eq "installed-version" "$(node -p "require('./node_modules/suntory-theme/package.json').version" 2>/dev/null)" "0.0.0-poc.1"

npm run build > "$LOGS/02-npm-build.log" 2>&1
assert_eq "npm-build" "$?" 0
npm run check > "$LOGS/03-npm-check.log" 2>&1
assert_eq "npm-check" "$?" 0

find dist -type f | sort | sed 's|^dist/||' > "$LOGS/c1-dist-files.txt"
for f in en/index.html ja/index.html en/posts/hello/index.html ja/posts/hello/index.html \
  en/posts/hello.md ja/posts/hello.md en/sitemap.xml ja/sitemap.xml en/rss.xml ja/rss.xml \
  en/atom.xml ja/atom.xml en/llms.txt ja/llms.txt en/llms-full.txt ja/llms-full.txt \
  en/archive/index.html en/archive/page/2/index.html en/tags/ai/index.html ja/tags/ai/index.html \
  en/about/index.html health.txt; do
  assert_file "dist-$f" "dist/$f"
done

assert_contains "canonical-pair-en" dist/en/posts/hello/index.html 'hreflang="ja" href="https://poc.example.com/ja/posts/hello/"'
assert_contains "canonical-pair-ja" dist/ja/posts/hello/index.html 'hreflang="en" href="https://poc.example.com/en/posts/hello/"'
assert_contains "canonical-x-default" dist/en/posts/hello/index.html 'hreflang="x-default" href="https://poc.example.com/en/posts/hello/"'
assert_not_contains "solo-no-fake-alternate" dist/ja/posts/solo/index.html 'hreflang="en"'
assert_contains "noindex-meta" dist/en/posts/noindex/index.html '<meta name="robots" content="noindex"'
assert_not_contains "sitemap-excludes-noindex" dist/en/sitemap.xml "/en/posts/noindex/"
assert_not_contains "sitemap-excludes-unlisted" dist/en/sitemap.xml "/en/posts/unlisted/"
assert_not_contains "sitemap-excludes-protected" dist/en/sitemap.xml "/en/posts/protected/"
assert_contains "sitemap-includes-listed" dist/en/sitemap.xml "/en/posts/hello/"
assert_not_contains "rss-excludes-unlisted" dist/en/rss.xml "Unlisted Post"
assert_not_contains "rss-excludes-draft" dist/en/rss.xml "Draft Post"
assert_contains "rss-protected-title-only" dist/en/rss.xml "Protected Post"
assert_not_contains "llms-excludes-unlisted" dist/en/llms.txt "Unlisted Post"
assert_not_contains "llms-full-excludes-protected" dist/en/llms-full.txt "Protected Post"
assert_not_contains "llms-full-excludes-protected-body" dist/en/llms-full.txt "Protected body must never"
assert_not_contains "mirror-protected-absent" dist/en/posts/protected.md "Protected body must never"
assert_not_contains "no-secret-in-dist" "$LOGS/c1-dist-secret-scan.txt" "poc-secret"
grep -R "Protected body must never\|poc-secret" dist > "$LOGS/c1-dist-secret-scan.txt" 2>&1 || true
assert_not_contains "no-protected-body-in-dist" "$LOGS/c1-dist-secret-scan.txt" "Protected body must never"
assert_not_contains "no-secret-in-dist-scan" "$LOGS/c1-dist-secret-scan.txt" "poc-secret"
for p in draft scheduled expired; do
  assert_no_file "prod-hidden-$p" "dist/en/posts/$p/index.html"
done
assert_contains "mirror-clean-markdown" dist/en/posts/hello.md "The English body."
assert_contains "cjk-body" dist/en/posts/cjk/index.html "中文正文"

# determinism
find dist -type f -print0 | sort -z | xargs -0 sha256sum > "$LOGS/c1-dist-a.sha"
npm run build > "$LOGS/04-npm-build-repeat.log" 2>&1
assert_eq "npm-build-repeat" "$?" 0
find dist -type f -print0 | sort -z | xargs -0 sha256sum > "$LOGS/c1-dist-b.sha"
diff -u "$LOGS/c1-dist-a.sha" "$LOGS/c1-dist-b.sha" > "$LOGS/c1-determinism.diff"
assert_eq "byte-determinism" "$?" 0

# --- base /blog/ consumer ---------------------------------------------------
cp -R "$ROOT/consumer" "$WORK/base"
cd "$WORK/base"
python3 - <<'PY'
p = "astro.config.mjs"
s = open(p, encoding="utf-8").read()
s = s.replace('site: "https://poc.example.com",', 'site: "https://poc.example.com",\n  base: "/blog/",')
open(p, "w", encoding="utf-8").write(s)
PY
npm install --no-audit --no-fund "$TGZ" astro@7.4.13 > "$LOGS/05-base-install.log" 2>&1
npm run build > "$LOGS/06-base-build.log" 2>&1
assert_eq "base-build" "$?" 0
assert_contains "base-canonical" dist/en/posts/hello/index.html 'canonical" href="https://poc.example.com/blog/en/posts/hello/"'
assert_contains "base-sitemap" dist/en/sitemap.xml "<loc>https://poc.example.com/blog/en/</loc>"
assert_contains "base-redirect" dist/index.html "url=/blog/en/"
assert_contains "base-llms" dist/en/llms.txt "https://poc.example.com/blog/en/posts/hello/"

# --- pnpm packed consumer ---------------------------------------------------
cp -R "$ROOT/consumer" "$WORK/pnpm"
cd "$WORK/pnpm"
rm -rf node_modules package-lock.json
pnpm add "$TGZ" astro@7.4.13 > "$LOGS/07-pnpm-install.log" 2>&1
assert_eq "pnpm-install" "$?" 0
pnpm run build > "$LOGS/08-pnpm-build.log" 2>&1
assert_eq "pnpm-build" "$?" 0
find dist -type f | sort | sed 's|^dist/||' > "$LOGS/c1-pnpm-dist-files.txt"
diff -u "$LOGS/c1-dist-files.txt" "$LOGS/c1-pnpm-dist-files.txt" > "$LOGS/c1-npm-pnpm-files.diff"
assert_eq "npm-pnpm-same-files" "$?" 0

# --- negative builds --------------------------------------------------------
cd "$WORK/consumer"
cp astro.config.mjs "$WORK/astro.config.good.mjs"
for fixture in legacy duplicate reserved; do
  case "$fixture" in
    legacy) cp "$ROOT/fixtures/legacy/content/posts/legacy.md" content/posts/legacy.md; code="LEGACY_ENCRYPTED_FAIL_CLOSED" ;;
    duplicate) cp "$ROOT/fixtures/duplicate/content/posts/dup-a.md" content/posts/dup-a.md; cp "$ROOT/fixtures/duplicate/content/posts/dup-b.md" content/posts/dup-b.md; code="CONTENT_DUPLICATE_ID" ;;
    reserved) cp "$ROOT/fixtures/reserved/content/posts/admin.md" content/posts/admin.md; code="CONTENT_RESERVED_SLUG" ;;
  esac
  npm run build > "$LOGS/09-negative-$fixture.log" 2>&1
  assert_ne "negative-$fixture-fails" "$?" 0
  assert_contains "negative-$fixture-code" "$LOGS/09-negative-$fixture.log" "$code"
  rm -f content/posts/legacy.md content/posts/dup-a.md content/posts/dup-b.md content/posts/admin.md
done

cp "$ROOT/fixtures/bad-config/astro.config.mjs" astro.config.mjs
npm run build > "$LOGS/10-negative-bad-config.log" 2>&1
assert_ne "negative-bad-config-fails" "$?" 0
assert_contains "negative-bad-config-code" "$LOGS/10-negative-bad-config.log" "CONFIG_UNKNOWN_KEY"

cat > astro.config.mjs <<'EOF'
import { defineConfig } from "astro/config";
import suntoryTheme from "suntory-theme";
export default defineConfig({ integrations: [suntoryTheme({ locales: ["en"] })] });
EOF
npm run build > "$LOGS/11-negative-missing-site.log" 2>&1
assert_ne "negative-missing-site-fails" "$?" 0
assert_contains "negative-missing-site-code" "$LOGS/11-negative-missing-site.log" "CONFIG_SITE_REQUIRED"

cat > astro.config.mjs <<'EOF'
import { defineConfig } from "astro/config";
import suntoryTheme from "suntory-theme";
export default defineConfig({
  site: "https://poc.example.com",
  integrations: [suntoryTheme({ locales: ["en", "ja"], defaultLocale: "en", pageSize: 2, siteTitle: "Suntory Shared PoC" })],
});
EOF
npm run build > "$LOGS/12-deprecated-pageSize.log" 2>&1
assert_eq "deprecated-pageSize-builds" "$?" 0
assert_contains "deprecated-pageSize-warning" "$LOGS/12-deprecated-pageSize.log" "CONFIG_DEPRECATED_KEY"
cp "$WORK/astro.config.good.mjs" astro.config.mjs

cat > content/posts/bogus.md <<'EOF'
---
title: Bogus Key
published: 2020-01-14
bogus: true
---
body
EOF
npm run build > "$LOGS/13-negative-unknown-frontmatter.log" 2>&1
assert_ne "negative-unknown-frontmatter-fails" "$?" 0
assert_contains "negative-unknown-frontmatter-code" "$LOGS/13-negative-unknown-frontmatter.log" "InvalidContentEntryDataError"
rm -f content/posts/bogus.md

# --- CLI exit codes ---------------------------------------------------------
cd "$ROOT"
node theme/bin/cli.mjs validate --root consumer > "$LOGS/14-cli-clean.log" 2>&1
assert_eq "cli-clean-exit" "$?" 0
node theme/bin/cli.mjs validate --root fixtures/legacy > "$LOGS/15-cli-legacy.log" 2>&1
assert_eq "cli-legacy-exit" "$?" 2
assert_contains "cli-legacy-code" "$LOGS/15-cli-legacy.log" "LEGACY_ENCRYPTED_FAIL_CLOSED"
node theme/bin/cli.mjs validate --root fixtures/duplicate > "$LOGS/16-cli-duplicate.log" 2>&1
assert_eq "cli-duplicate-exit" "$?" 2
node theme/bin/cli.mjs validate --root fixtures/reserved > "$LOGS/17-cli-reserved.log" 2>&1
assert_eq "cli-reserved-exit" "$?" 2
node theme/bin/cli.mjs validate --bogus > "$LOGS/18-cli-bad-args.log" 2>&1
assert_eq "cli-bad-args-exit" "$?" 64

# --- summary ---------------------------------------------------------------
echo "workdir: $WORK" > "$LOGS/c1-workdir.txt"
if [ "$FAIL" -ne 0 ]; then
  echo "C1_GATE: FAIL ($FAIL failures, $PASS passes)"
  exit 1
fi
echo "C1_GATE: PASS ($PASS checks)"
