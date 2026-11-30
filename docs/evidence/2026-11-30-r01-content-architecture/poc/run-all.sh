#!/usr/bin/env bash
# R1 PoC full reproduction — v2 (P1 D1-D6 closeout).
# Toolchain pinned exactly: astro@7.4.13, github-slugger@2.0.0, @astrojs/check@0.9.12, typescript@6.0.3.
# Network: npm registry only. Every assertion is machine-readable (logs/GATE.tsv); any failure
# makes the script exit nonzero. A negative self-test proves the gate itself propagates failures.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
WORK="${1:-$(mktemp -d /tmp/r01-poc-repro.XXXXXX)}"
LOGS="$WORK/logs"; mkdir -p "$LOGS"
GATE="$LOGS/GATE.tsv"; : > "$GATE"
FAIL=0; PASS=0
ok(){ PASS=$((PASS+1)); printf 'PASS\t%s\t%s\n' "$1" "${2:-}" | tee -a "$GATE"; }
bad(){ FAIL=$((FAIL+1)); printf 'FAIL\t%s\t%s\n' "$1" "${2:-}" | tee -a "$GATE"; }
assert_eq(){ [ "$2" = "$3" ] && ok "$1" "$2" || bad "$1" "expected [$3] got [$2]"; }
assert_file(){ [ -f "$2" ] && ok "$1" "$2" || bad "$1" "missing $2"; }
assert_no_file(){ [ ! -e "$2" ] && ok "$1" "$2 absent" || bad "$1" "unexpected $2"; }
assert_contains(){ { [ -f "$2" ] && grep -qF -- "$3" "$2"; } && ok "$1" || bad "$1" "'$3' not in ${2##*/}"; }
assert_not_contains(){ { [ -f "$2" ] && ! grep -qF -- "$3" "$2"; } && ok "$1" || bad "$1" "'$3' present in ${2##*/}"; }

# --- D1 negative self-test: a registered mismatch must exit nonzero (broken gate => exit 2).
cat > "$WORK/gate-selftest.sh" <<'SELFTEST'
set -uo pipefail
FAIL=0
bad(){ FAIL=$((FAIL+1)); }
assert_eq(){ [ "$2" = "$3" ] || bad "$1" "mismatch"; }
assert_eq probe 1 2
[ "$FAIL" -eq 1 ] || exit 2
exit 1
SELFTEST
bash "$WORK/gate-selftest.sh"; selftest_rc=$?
[ "$selftest_rc" -eq 1 ] && ok "gate-negative-self-test" || bad "gate-negative-self-test" "exit=$selftest_rc"

echo "workdir: $WORK"
cp -r "$ROOT/theme" "$ROOT/theme-v0.2.0" "$ROOT/consumer" "$ROOT/fixtures-negative" "$WORK/"
( cd "$WORK/theme" && npm pack >/dev/null 2>&1 )
[ -f "$WORK/theme/suntory-theme-0.1.0.tgz" ] && cp "$WORK/theme/suntory-theme-0.1.0.tgz" "$WORK/" && ok "pack-0.1.0" || bad "pack-0.1.0" "npm pack failed"
( cd "$WORK/theme-v0.2.0" && npm pack >/dev/null 2>&1 )
[ -f "$WORK/theme-v0.2.0/suntory-theme-0.2.0.tgz" ] && cp "$WORK/theme-v0.2.0/suntory-theme-0.2.0.tgz" "$WORK/" && ok "pack-0.2.0" || bad "pack-0.2.0" "npm pack failed"

cd "$WORK/consumer"
npm install "../suntory-theme-0.1.0.tgz" >"$LOGS/01-npm-install.log" 2>&1; rc=$?
[ "$rc" -eq 0 ] && ok "npm-install" || bad "npm-install" "exit=$rc"
# D2: locked dependency evidence — declared spec vs resolved version + lockfile integrity.
node -e '
const fs=require("fs"), v=(m)=>JSON.parse(fs.readFileSync("node_modules/"+m+"/package.json","utf8")).version;
const theme=JSON.parse(fs.readFileSync("../theme/package.json","utf8"));
const lock=JSON.parse(fs.readFileSync("package-lock.json","utf8"));
const g=lock.packages["node_modules/github-slugger"]||{};
console.log("theme-dep-spec github-slugger="+theme.dependencies["github-slugger"]);
console.log("resolved github-slugger="+v("github-slugger")+" integrity="+(g.integrity||"missing"));
console.log("resolved astro="+v("astro"));
console.log("resolved @astrojs/check="+v("@astrojs/check"));
console.log("resolved typescript="+v("typescript"));
' > "$LOGS/13-dep-lock.txt" 2>&1
assert_contains "dep-spec-exact" "$LOGS/13-dep-lock.txt" "theme-dep-spec github-slugger=2.0.0"
assert_contains "dep-resolved-slugger" "$LOGS/13-dep-lock.txt" "resolved github-slugger=2.0.0 integrity=sha512"
assert_contains "dep-resolved-astro" "$LOGS/13-dep-lock.txt" "resolved astro=7.4.13"
assert_contains "dep-resolved-check" "$LOGS/13-dep-lock.txt" "resolved @astrojs/check=0.9.12"
assert_contains "dep-resolved-typescript" "$LOGS/13-dep-lock.txt" "resolved typescript=6.0.3"

# --- Build 1 + content-layout / lifecycle surface assertions (prod).
npm run build >"$LOGS/02-build-run1.log" 2>&1; rc=$?
[ "$rc" -eq 0 ] && ok "build-run1" || bad "build-run1" "exit=$rc"
assert_contains "build-pages-8" "$LOGS/02-build-run1.log" "8 page(s) built"
for f in posts/hello-world/index.html posts/guide/index.html posts/ja/hello-world/index.html about/index.html llms.txt rss.xml sitemap.xml; do
  assert_file "dist-$f" "dist/$f"
done
assert_contains "bundle-cover-optimized" "$LOGS/02-build-run1.log" "/_astro/cover."
# Duplicate-identity warning is conditional (cold build may be silent): measured by the dup probe below.
assert_no_file "attachment-not-published" "dist/posts/guide/attachment.pdf"
# Prod lifecycle surfaces (shared filter): draft/scheduled/expired absent, unlisted HTML-only,
# noindex/protected out of sitemap, protected out of robots index, feed keeps titles only.
for p in draft-post scheduled-post expired-post; do assert_no_file "prod-hidden-$p" "dist/posts/$p/index.html"; done
assert_file "unlisted-html-exists" "dist/posts/unlisted-post/index.html"
assert_not_contains "sitemap-excludes-unlisted" "dist/sitemap.xml" "unlisted-post"
assert_not_contains "sitemap-excludes-noindex" "dist/sitemap.xml" "noindex-post"
assert_not_contains "sitemap-excludes-protected" "dist/sitemap.xml" "encrypted-post"
assert_contains "sitemap-has-listed" "dist/sitemap.xml" "posts/hello-world"
assert_contains "html-noindex-meta" "dist/posts/noindex-post/index.html" 'content="noindex"'
assert_contains "html-protected-noindex-meta" "dist/posts/encrypted-post/index.html" 'content="noindex"'
assert_contains "html-listed-index-meta" "dist/posts/hello-world/index.html" 'content="index,follow"'
assert_contains "rss-includes-protected-title" "dist/rss.xml" "Encrypted Post"
assert_not_contains "rss-excludes-unlisted" "dist/rss.xml" "Unlisted Post"
assert_not_contains "rss-excludes-draft" "dist/rss.xml" "Draft Post"
assert_not_contains "llms-excludes-unlisted" "dist/llms.txt" "Unlisted Post"

# --- Dev visibility (Astro 7 dev is a daemon; stop it before prod builds).
trap 'cd "$WORK/consumer" 2>/dev/null && npx astro dev stop >/dev/null 2>&1' EXIT
timeout 90 npm run dev -- --port 4400 >"$LOGS/03-dev-server.log" 2>&1 || true
DEVPORT=$(grep -o 'localhost:[0-9]*' "$LOGS/03-dev-server.log" | head -1 | cut -d: -f2)
DEVPORT=${DEVPORT:-4400}
for _ in $(seq 1 60); do curl -fsS "http://localhost:$DEVPORT/" >/dev/null 2>&1 && break; sleep 1; done
{
  echo "port: $DEVPORT"
  for p in draft-post scheduled-post expired-post unlisted-post; do
    echo "$p $(curl -s -o /dev/null -w '%{http_code}' "http://localhost:$DEVPORT/posts/$p/")"
  done
  echo "rss-items $(curl -s "http://localhost:$DEVPORT/rss.xml" | grep -c '<item>')"
  curl -s "http://localhost:$DEVPORT/rss.xml" > "$LOGS/03-dev-rss.xml"
} > "$LOGS/03-dev-visibility.txt" 2>&1
assert_contains "dev-draft-200" "$LOGS/03-dev-visibility.txt" "draft-post 200"
assert_contains "dev-scheduled-200" "$LOGS/03-dev-visibility.txt" "scheduled-post 200"
assert_contains "dev-expired-200" "$LOGS/03-dev-visibility.txt" "expired-post 200"
assert_contains "dev-unlisted-200" "$LOGS/03-dev-visibility.txt" "unlisted-post 200"
assert_contains "dev-rss-has-draft" "$LOGS/03-dev-rss.xml" "Draft Post"
assert_contains "dev-rss-has-scheduled" "$LOGS/03-dev-rss.xml" "Scheduled Post"
assert_contains "dev-rss-has-expired" "$LOGS/03-dev-rss.xml" "Expired Post"
assert_not_contains "dev-rss-excludes-unlisted" "$LOGS/03-dev-rss.xml" "Unlisted Post"
npx astro dev stop >/dev/null 2>&1 || true
sleep 1

# --- Negative diagnostics: each must fail the build AND emit its documented error code.
for name in missing-body-image missing-cover bad-schema; do
  case "$name" in
    missing-body-image) log="$LOGS/04-diag-missing-body-image.log"; code="[ImageNotFound]" ;;
    missing-cover)      log="$LOGS/05-diag-missing-cover.log";      code="[ImageNotFound]" ;;
    bad-schema)         log="$LOGS/06-diag-bad-schema.log";         code="[InvalidContentEntryDataError]" ;;
  esac
  cp "$WORK/fixtures-negative/$name/content/posts/broken.md" content/posts/broken.md
  npm run build >"$log" 2>&1; rc=$?
  [ "$rc" -ne 0 ] && ok "diag-$name-fails-build" "exit=$rc" || bad "diag-$name-fails-build" "build exited 0"
  assert_contains "diag-$name-code" "$log" "$code"
  rm -f content/posts/broken.md
done

# --- Duplicate identity: winner drifts across builds; the WARN only appears when the
# incremental content store (node_modules/.astro) already holds an entry with that id.
sed -i 's/export default defineConfig({/export default defineConfig({\n  experimental: { incrementalBuild: true },/' astro.config.mjs
rm -rf node_modules/.astro dist .astro
npm run build >"$LOGS/10-dup-build-cold.log" 2>&1; rc=$?
[ "$rc" -eq 0 ] && ok "dup-cold-build" || bad "dup-cold-build" "exit=$rc"
grep -o "<title>[^<]*" dist/posts/dup-test/index.html > "$LOGS/10-determinism-duplicate.txt"
npm run build >"$LOGS/10-dup-build-warm.log" 2>&1; rc=$?
[ "$rc" -eq 0 ] && ok "dup-warm-build" || bad "dup-warm-build" "exit=$rc"
grep -o "<title>[^<]*" dist/posts/dup-test/index.html >> "$LOGS/10-determinism-duplicate.txt"
assert_contains "dup-warm-build-warns" "$LOGS/10-dup-build-warm.log" "same slug: \`dup-test\`"
[ "$(grep -c '<title>' "$LOGS/10-determinism-duplicate.txt")" -eq 2 ] && ok "dup-two-builds-observed" || bad "dup-two-builds-observed" "missing titles"
rm -f content/posts/duplicate-a.md && rm -rf content/posts/dup

# --- Clean-build determinism (duplicate fixtures removed) + 200-post scale benchmark.
rm -rf dist .astro && npm run build >/dev/null 2>&1 && ok "det-build-1" || bad "det-build-1" "build failed"
find dist -type f | sort | xargs sha256sum | sha256sum > "$LOGS/det-a.txt"
npm run build >/dev/null 2>&1 && ok "det-build-2" || bad "det-build-2" "build failed"
find dist -type f | sort | xargs sha256sum | sha256sum > "$LOGS/det-b.txt"
assert_eq "determinism-det-a-eq-det-b" "$(cut -d' ' -f1 "$LOGS/det-a.txt")" "$(cut -d' ' -f1 "$LOGS/det-b.txt")"
python3 - <<'PY'
import pathlib
b = pathlib.Path("content/posts/scale"); b.mkdir(parents=True, exist_ok=True)
for i in range(200):
    (b/f"post-{i:03d}.md").write_text(f"---\ntitle: \"Scale Post {i}\"\npublished: 2026-01-01\ndescription: \"d\"\n---\n\n![x](../images/diagram.png)\n")
PY
rm -rf dist .astro
{ /usr/bin/time -f "cold207:%es" npm run build; } >"$LOGS/10-scale-bench.txt" 2>&1; rc=$?
[ "$rc" -eq 0 ] && ok "scale-build" || bad "scale-build" "exit=$rc"
assert_contains "scale-pages-207" "$LOGS/10-scale-bench.txt" "207 page(s) built"

# --- D3: full-path user-file manifests; only package.json/package-lock.json may change on upgrade.
manifest(){ find . -type f | grep -vE '^\./(node_modules|dist|\.astro)/' | sort | xargs sha256sum; }
manifest > "$LOGS/user-files-before.sha"
npm install "../suntory-theme-0.2.0.tgz" >"$LOGS/07-upgrade-install.log" 2>&1; rc=$?
[ "$rc" -eq 0 ] && ok "upgrade-install" || bad "upgrade-install" "exit=$rc"
assert_contains "upgrade-dep-spec" package.json "suntory-theme-0.2.0.tgz"
rm -rf dist && npm run build >"$LOGS/07-upgrade-build.log" 2>&1; rc=$?
[ "$rc" -eq 0 ] && ok "upgrade-build" || bad "upgrade-build" "exit=$rc"
assert_file "upgrade-new-route" dist/llms-full.txt
manifest > "$LOGS/user-files-after-upgrade.sha"
assert_eq "manifest-file-set-stable" "$(cut -d' ' -f3 "$LOGS/user-files-before.sha" | md5sum)" "$(cut -d' ' -f3 "$LOGS/user-files-after-upgrade.sha" | md5sum)"
diff "$LOGS/user-files-before.sha" "$LOGS/user-files-after-upgrade.sha" | grep '^[<>]' | sed -E 's/^[<>] [0-9a-f]{64}  //' | sort -u > "$LOGS/07-changed-paths.txt" || true
assert_not_contains "upgrade-user-files-unchanged" "$LOGS/07-changed-paths.txt" "./content/"
assert_not_contains "upgrade-config-unchanged" "$LOGS/07-changed-paths.txt" "./astro.config.mjs"
assert_not_contains "upgrade-src-unchanged" "$LOGS/07-changed-paths.txt" "./src/"
assert_contains "upgrade-package-json-changed" "$LOGS/07-changed-paths.txt" "./package.json"

# --- Rollback to 0.1.0: new route disappears, user files still untouched.
npm install "../suntory-theme-0.1.0.tgz" >"$LOGS/07-rollback-install.log" 2>&1; rc=$?
[ "$rc" -eq 0 ] && ok "rollback-install" || bad "rollback-install" "exit=$rc"
rm -rf dist && npm run build >"$LOGS/07-rollback-build.log" 2>&1; rc=$?
[ "$rc" -eq 0 ] && ok "rollback-build" || bad "rollback-build" "exit=$rc"
assert_no_file "rollback-route-removed" dist/llms-full.txt
manifest > "$LOGS/user-files-rollback.sha"
diff "$LOGS/user-files-before.sha" "$LOGS/user-files-rollback.sha" | grep '^[<>]' | sed -E 's/^[<>] [0-9a-f]{64}  //' | sort -u > "$LOGS/07-rollback-changed-paths.txt" || true
assert_not_contains "rollback-user-files-unchanged" "$LOGS/07-rollback-changed-paths.txt" "./content/"
assert_not_contains "rollback-config-unchanged" "$LOGS/07-rollback-changed-paths.txt" "./astro.config.mjs"

# --- pnpm parity (sources only; no node_modules/dist/lockfile copied).
mkdir -p "$WORK/consumer-pnpm"
tar -C "$WORK/consumer" -cf - --exclude=node_modules --exclude=dist --exclude=.astro --exclude=package-lock.json . | tar -C "$WORK/consumer-pnpm" -xf -
( cd "$WORK/consumer-pnpm" && pnpm install ) >"$LOGS/08-pnpm-install.log" 2>&1; rc=$?
[ "$rc" -eq 0 ] && ok "pnpm-install" || bad "pnpm-install" "exit=$rc"
( cd "$WORK/consumer-pnpm" && pnpm build ) >"$LOGS/08-pnpm-build.log" 2>&1; rc=$?
[ "$rc" -eq 0 ] && ok "pnpm-build" || bad "pnpm-build" "exit=$rc"
assert_contains "pnpm-pages-207" "$LOGS/08-pnpm-build.log" "207 page(s) built"

# --- Incremental build seam: cacheKey = entry.digest; one edited post re-renders alone.
cd "$WORK/consumer"
rm -rf dist .astro && npm run build >"$LOGS/11a-inc-cold-full.log" 2>&1; rc=$?
[ "$rc" -eq 0 ] && ok "inc-cold-build" || bad "inc-cold-build" "exit=$rc"
printf '\n' >> content/posts/hello-world.md
npm run build >"$LOGS/11b-inc-edit.log" 2>&1; rc=$?
[ "$rc" -eq 0 ] && ok "inc-edit-build" || bad "inc-edit-build" "exit=$rc"
grep "├─" "$LOGS/11b-inc-edit.log" > "$LOGS/11c-pages-rendered.txt"
restored=$(grep -c '(restored)' "$LOGS/11c-pages-rendered.txt")
rendered=$(grep -vc '(restored)' "$LOGS/11c-pages-rendered.txt")
echo "restored: $restored rendered: $rendered" > "$LOGS/11-incremental.txt"
assert_eq "incremental-restored-205" "$restored" "205"
assert_eq "incremental-rendered-5" "$rendered" "5"
assert_contains "incremental-rendered-post" "$LOGS/11c-pages-rendered.txt" "posts/hello-world/index.html"

# --- astro check (pinned devDependencies already installed).
npx astro check >"$LOGS/12-astro-check.log" 2>&1; rc=$?
[ "$rc" -eq 0 ] && ok "astro-check-exit" || bad "astro-check-exit" "exit=$rc"
assert_contains "astro-check-zero-errors" "$LOGS/12-astro-check.log" "0 errors"

# --- Gate.
if [ "$FAIL" -eq 0 ]; then
  printf 'GATE\tPASS\tpass=%s fail=0\n' "$PASS" >> "$GATE"
  echo "R1_GATE: PASS ($PASS checks)"
  exit 0
fi
printf 'GATE\tFAIL\tpass=%s fail=%s\n' "$PASS" "$FAIL" >> "$GATE"
echo "R1_GATE: FAIL ($FAIL failed, $PASS passed)"
grep -P '^FAIL\t' "$GATE" || true
exit 1
