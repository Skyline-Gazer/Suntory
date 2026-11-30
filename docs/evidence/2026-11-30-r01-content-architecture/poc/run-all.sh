#!/usr/bin/env bash
# R1 PoC full reproduction. Fixed: astro@7.4.13 (package.json 锁 exact); 工具链实测 Node v24/npm 11/pnpm 10+.
# 运行于一次性工作目录；全程不联网除 npm registry（astro 与 github-slugger 等依赖）。
set -uo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
WORK="${1:-$(mktemp -d /tmp/r01-poc-repro.XXXXXX)}"
LOGS="$WORK/logs"; mkdir -p "$LOGS"
echo "workdir: $WORK"

cp -r "$ROOT/theme" "$ROOT/theme-v0.2.0" "$ROOT/consumer" "$ROOT/fixtures-negative" "$WORK/"
cd "$WORK/theme" && npm pack >/dev/null 2>&1 && cp suntory-theme-0.1.0.tgz "$WORK/"
cd "$WORK/theme-v0.2.0" && npm pack >/dev/null 2>&1 && cp suntory-theme-0.2.0.tgz "$WORK/"

cd "$WORK/consumer"
npm install "../suntory-theme-0.1.0.tgz" 2>&1 | tail -2 | tee "$LOGS/01-npm-install.log"
npm run build 2>&1 | tee "$LOGS/02-build-run1.log" | grep -E "page\(s\)|WARN|posts/|rss|sitemap|llms" || true

# negative diagnostics (each must FAIL the build; assert on log content, not pipe exit)
cp "$WORK/fixtures-negative/missing-body-image/content/posts/broken.md" content/posts/
{ npm run build || true; } 2>&1 | tee "$LOGS/04-diag-missing-body-image.log" >/dev/null
grep -q "ImageNotFound" "$LOGS/04-diag-missing-body-image.log" || echo "UNEXPECTED: no ImageNotFound (body image)"
rm content/posts/broken.md
cp "$WORK/fixtures-negative/missing-cover/content/posts/broken.md" content/posts/
{ npm run build || true; } 2>&1 | tee "$LOGS/05-diag-missing-cover.log" >/dev/null
grep -q "ImageNotFound" "$LOGS/05-diag-missing-cover.log" || echo "UNEXPECTED: no ImageNotFound (cover)"
rm content/posts/broken.md
cp "$WORK/fixtures-negative/bad-schema/content/posts/broken.md" content/posts/
{ npm run build || true; } 2>&1 | tee "$LOGS/06-diag-bad-schema.log" >/dev/null
grep -q "InvalidContentEntryDataError" "$LOGS/06-diag-bad-schema.log" || echo "UNEXPECTED: no schema error"
rm content/posts/broken.md
# duplicate-slug determinism probe (Astro 7.4.13 = WARN + 漂移胜出)
for i in 1 2; do rm -rf dist .astro; npm run build >/dev/null 2>&1; grep -o "<title>[^<]*" dist/posts/dup-test/index.html; done | tee "$LOGS/10-determinism-duplicate.txt" || true
rm -f content/posts/duplicate-a.md && rm -rf content/posts/dup

# clean build determinism + scale
rm -rf dist .astro && npm run build >/dev/null 2>&1 && find dist -type f | sort | xargs sha256sum | sha256sum | tee "$LOGS/det-a.txt"
npm run build >/dev/null 2>&1 && find dist -type f | sort | xargs sha256sum | sha256sum | tee "$LOGS/det-b.txt"
python3 - <<'PY'
import pathlib
b = pathlib.Path("content/posts/scale"); b.mkdir(parents=True, exist_ok=True)
for i in range(200):
    (b/f"post-{i:03d}.md").write_text(f"---\ntitle: \"Scale Post {i}\"\npublished: 2026-01-01\ndescription: \"d\"\n---\n\n![x](../images/diagram.png)\n")
PY
rm -rf dist .astro && /usr/bin/time -f "cold207:%es" npm run build 2>&1 | tail -2 | tee "$LOGS/10-scale-bench.txt"

# upgrade 0.1 -> 0.2 + user-file hashes (excluding lockfile churn)
find . -type f | grep -vE "^\./(node_modules|dist|\.astro)" | sort | xargs sha256sum | grep -v package | tee "$LOGS/user-files-before.sha"
npm install "../suntory-theme-0.2.0.tgz" >/dev/null 2>&1 && rm -rf dist && npm run build >/dev/null 2>&1
find . -type f | grep -vE "^\./(node_modules|dist|\.astro)" | sort | xargs sha256sum | grep -v package > "$LOGS/user-files-after.sha"
diff "$LOGS/user-files-before.sha" "$LOGS/user-files-after.sha" && echo "UPGRADE: user files SHA256-identical" | tee -a "$LOGS/07-upgrade-rollback.log"
# rollback
npm install "../suntory-theme-0.1.0.tgz" >/dev/null 2>&1 && rm -rf dist && npm run build >/dev/null 2>&1
test -f dist/llms.txt && test ! -f dist/llms-full.txt && echo "ROLLBACK: llms-full removed" | tee -a "$LOGS/07-upgrade-rollback.log"
find . -type f | grep -vE "^\./(node_modules|dist|\.astro)" | sort | xargs sha256sum | grep -v package > "$LOGS/user-files-rollback.sha"
diff "$LOGS/user-files-before.sha" "$LOGS/user-files-rollback.sha" && echo "ROLLBACK: identical" | tee -a "$LOGS/07-upgrade-rollback.log"

# pnpm path (sources only — tar excludes node_modules/dist/.astro/lockfile)
mkdir -p "$WORK/consumer-pnpm" && tar -C "$WORK/consumer" -cf - --exclude=node_modules --exclude=dist --exclude=.astro --exclude=package-lock.json . | tar -C "$WORK/consumer-pnpm" -xf - && cd "$WORK/consumer-pnpm"
pnpm install 2>&1 | tail -3 | tee "$LOGS/08-pnpm-install.log"; pnpm build 2>&1 | grep -E "page\(s\)" | tee -a "$LOGS/08-pnpm-build.log"

# incremental build (experimental) + astro check
cd "$WORK/consumer"
sed -i 's/export default defineConfig({/export default defineConfig({\n  experimental: { incrementalBuild: true },/' astro.config.mjs
rm -rf dist .astro && npm run build >/dev/null 2>&1
printf '\n' >> content/posts/hello-world.md
npm run build 2>&1 | grep "├─" > "$LOGS/11c-pages-rendered.txt"
echo "restored: $(grep -c '(restored)' "$LOGS/11c-pages-rendered.txt") rendered: $(grep -vc '(restored)' "$LOGS/11c-pages-rendered.txt")" | tee "$LOGS/11-incremental.txt"
npm install -D @astrojs/check typescript >/dev/null 2>&1 && npx astro check 2>&1 | tail -4 | tee "$LOGS/12-astro-check.txt"

echo "ALL DONE — logs in $LOGS"
