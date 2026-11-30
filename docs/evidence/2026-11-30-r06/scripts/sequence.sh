#!/usr/bin/env bash
# R6 full experiment sequence — frozen baseline 9df2a1a.
# Executed once from a pristine state; every timed run appends to timeline.log.
set -u
source /home/ian/workspace/r6-scratch/run.sh
SCRATCH=/home/ian/workspace/r6-scratch
WT=/home/ian/workspace/r6-runtime
cd "$WT"
export R6_SAMPLE=posts/firefly

echo "=== R6 sequence start $(date -Iseconds) ===" >> "$SCRATCH/timeline.log"
uptime >> "$SCRATCH/load.log"

# ---------- Phase A: baseline chain (as shipped, includes --force) ----------
rm -rf dist node_modules/.astro .astro .shirones
run_build cold-full-2
run_build warm-full-1          # warm WITH --force: content store re-cleared every build
R6_BUILD_CMD="pnpm run build:r6" run_build warm-noforce-1   # warm WITHOUT --force: content cache reused

# ---------- Phase B: PR #679 reproduction (empty-collection staleness @ 7.4.13) ----------
mkdir -p "$SCRATCH/mut"
cp src/content/dynamic/*.md "$SCRATCH/mut/" 2>/dev/null
rm -f src/content/dynamic/*.md
R6_ASTRO_ARGS="" astro_only pr679-empty-plain
cp dist/api/dynamic.json "$SCRATCH/outputs/pr679-empty-dynamic.json" 2>/dev/null || true
cp "$SCRATCH/mut/"*.md src/content/dynamic/
R6_ASTRO_ARGS="" astro_only pr679-restored-plain
R6_ASTRO_ARGS="--force" astro_only pr679-empty-forced
cp "$SCRATCH/mut/"*.md src/content/dynamic/ 2>/dev/null || true

# ---------- Phase C: digest-only cacheKey (Shirone #191 reproduction) ----------
export R6_INCREMENTAL=1 R6_KEY_MODE=digest R6_BUILD_CMD="pnpm run build:r6"
rm -rf dist node_modules/.astro
run_build incr-digest-establish
run_build incr-digest-restored
cp src/content/posts/firefly.md "$SCRATCH/mut/firefly.md.orig"
printf '\nR6 probe sentence: this sentence adds eight words to the example.\n' >> src/content/posts/firefly.md
run_build incr-digest-bodyedit
copy_key_outputs incr-digest-bodyedit
R6_ASTRO_ARGS="--force" astro_only incr-digest-force-full
copy_key_outputs incr-digest-force-full
# title edit on top of body edit
sed -i 's/^title: Firefly 代码块示例$/title: Firefly 代码块示例 R6/' src/content/posts/firefly.md
run_build incr-digest-titleedit
copy_key_outputs incr-digest-titleedit

# ---------- Phase D: stats-aware cacheKey ----------
export R6_KEY_MODE=stats
cp "$SCRATCH/mut/firefly.md.orig" src/content/posts/firefly.md
rm -rf dist node_modules/.astro
run_build incr-stats-establish
run_build incr-stats-restored
printf '\nR6 probe sentence: this sentence adds eight words to the example.\n' >> src/content/posts/firefly.md
run_build incr-stats-bodyedit     # stats signature changes -> ALL posts invalidate
copy_key_outputs incr-stats-bodyedit
cp "$SCRATCH/mut/firefly.md.orig" src/content/posts/firefly.md
sed -i 's/^title: Firefly 代码块示例$/title: Firefly 代码块示例 R6/' src/content/posts/firefly.md
run_build incr-stats-titleedit    # stats sig unchanged -> only edited post (+dependents) re-render
copy_key_outputs incr-stats-titleedit

# ---------- Phase E: full render-input cacheKey (stats+related+series) ----------
export R6_KEY_MODE=full
cp "$SCRATCH/mut/firefly.md.orig" src/content/posts/firefly.md
rm -rf dist node_modules/.astro
run_build incr-full-establish
run_build incr-full-restored
sed -i 's/^title: Firefly 代码块示例$/title: Firefly 代码块示例 R6/' src/content/posts/firefly.md
run_build incr-full-titleedit
copy_key_outputs incr-full-titleedit
cp "$SCRATCH/mut/firefly.md.orig" src/content/posts/firefly.md
R6_ASTRO_ARGS="" astro_only incr-full-verify-full   # unforced full render for byte-diff vs restored state
copy_key_outputs incr-full-verify-full

# ---------- Phase F: delete / rename / draft (full mode, warm cache) ----------
mv src/content/posts/code-examples.md "$SCRATCH/mut/code-examples.md.bak"
run_build incr-full-delete
copy_key_outputs incr-full-delete
mv "$SCRATCH/mut/code-examples.md.bak" src/content/posts/code-examples.md
run_build incr-full-undelete
mv src/content/posts/video.md src/content/posts/video-r6renamed.md
run_build incr-full-rename
copy_key_outputs incr-full-rename
mv src/content/posts/video-r6renamed.md src/content/posts/video.md
run_build incr-full-renameback
sed -i '0,/^draft: false$/s//draft: true/' src/content/posts/code-examples.md
grep -q "^draft: true$" src/content/posts/code-examples.md || sed -i '0,/^published:/s//draft: true\npublished:/' src/content/posts/code-examples.md
run_build incr-full-draft
sed -i '0,/^draft: true$/s//draft: false/' src/content/posts/code-examples.md
run_build incr-full-undraft

# ---------- Phase G: theme code change (dependencyHash) ----------
printf '\n<!-- R6 probe: code change -->\n' >> src/components/layout/PostMeta.astro
run_build incr-full-codechange
git checkout -- src/components/layout/PostMeta.astro

# ---------- Phase H: config change semantics ----------
cp astro.config.mjs "$SCRATCH/mut/astro.config.mjs.orig"
sed -i 's|^// 密码保护页|// R6 comment probe (no value change)\n// 密码保护页|' astro.config.mjs
run_build incr-full-configcomment      # resolved values unchanged -> cache survives?
mv "$SCRATCH/mut/astro.config.mjs.orig" astro.config.mjs
sed -i 's|^\ttrailingSlash: "always",|\ttrailingSlash: "always",\n\tcompressHTML: false,|' astro.config.mjs
run_build incr-full-configvalue        # output-affecting value -> whole-cache invalidation
mv "$SCRATCH/mut/astro.config.mjs.orig" astro.config.mjs

# ---------- Phase I: build.concurrency with incremental cache ----------
sed -i 's|^\texperimental:|\tbuild: process.env.R6_CONCURRENCY\n\t\t? { concurrency: Number(process.env.R6_CONCURRENCY) }\n\t\t: undefined,\n\texperimental:|' astro.config.mjs
R6_CONCURRENCY=2 run_build incr-conc2-restored     # warm cache from phase E survives (concurrency not in configHash allowlist)
R6_CONCURRENCY=2 R6_ASTRO_ARGS="" astro_only incr-conc2-restored-quick
mv "$SCRATCH/mut/astro.config.mjs.orig" astro.config.mjs

# ---------- Phase J: two-process race on shared cacheDir ----------
export R6_INCREMENTAL=1 R6_KEY_MODE=digest R6_BUILD_CMD="pnpm run build:r6"
cp "$SCRATCH/mut/firefly.md.orig" src/content/posts/firefly.md
R6_ASTRO_ARGS="" astro_only race-warm-pre
( pnpm exec astro build > "$LOGS/race-a.log" 2>&1; echo "race-a rc=$?" >> "$SCRATCH/timeline.log" ) &
( pnpm exec astro build > "$LOGS/race-b.log" 2>&1; echo "race-b rc=$?" >> "$SCRATCH/timeline.log" ) &
wait
node "$SCRATCH/manifest.mjs" dist "$MAN/race-after.txt" > "$LOGS/race.manifest-summary" 2>&1
node "$SCRATCH/checks.mjs" dist posts/firefly > "$CHK/race-after.json" 2>&1
echo "race-after $(cat "$LOGS/race.manifest-summary")" >> "$SCRATCH/timeline.log"
R6_ASTRO_ARGS="" astro_only race-recovery    # single build after race: integrity?

# ---------- Phase K: determinism / locale ----------
export R6_INCREMENTAL=0 R6_KEY_MODE=""
R6_BUILD_CMD="pnpm run build:r6" LC_ALL=C run_build determinism-localeC
R6_BUILD_CMD="pnpm run build:r6" run_build determinism-localeDefault

echo "=== R6 sequence end $(date -Iseconds) ===" >> "$SCRATCH/timeline.log"
cat "$SCRATCH/timeline.log"
