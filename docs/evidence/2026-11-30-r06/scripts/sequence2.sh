#!/usr/bin/env bash
# R6 sequence 2: re-run Phase F/G (lost to ENOSPC) + incremental-vs-full byte correctness.
set -u
source /home/ian/workspace/r6-scratch/run.sh
SCRATCH=/home/ian/workspace/r6-scratch
WT=/home/ian/workspace/r6-runtime
cd "$WT"
export R6_SAMPLE=posts/firefly R6_INCREMENTAL=1

retry() { # retry <label> <fn...>
	local label=$1; shift
	"$@" "$label"
	local rc=$?
	if [ $rc -ne 0 ]; then
		echo "$label RETRY (first rc=$rc)" >> "$SCRATCH/timeline.log"
		"$@" "$label"
	fi
}

# ---- full-key correctness ladder ----
export R6_KEY_MODE=full R6_BUILD_CMD="pnpm run build:r6"
rm -rf dist node_modules/.astro
retry s2-full-establish run_build
retry s2-full-restored run_build
sed -i 's/^title: Firefly 代码块示例$/title: Firefly 代码块示例 R6/' src/content/posts/firefly.md
retry s2-titleedit run_build; copy_key_outputs s2-titleedit
R6_BUILD_CMD="pnpm build" retry s2-titleedit-fullchain run_build; copy_key_outputs s2-titleedit-fullchain
cp "$SCRATCH/mut/firefly.md.orig" src/content/posts/firefly.md

# ---- delete / rename / draft (full key, warm) ----
mv src/content/posts/code-examples.md "$SCRATCH/mut/code-examples.md"
retry s2-delete run_build; copy_key_outputs s2-delete
mv "$SCRATCH/mut/code-examples.md" src/content/posts/code-examples.md
mv src/content/posts/video.md src/content/posts/video-r6renamed.md
retry s2-rename run_build; copy_key_outputs s2-rename
mv src/content/posts/video-r6renamed.md src/content/posts/video.md
retry s2-renameback run_build
sed -i '0,/^published:/s/^published:/draft: true\npublished:/' src/content/posts/video.md
retry s2-draft run_build
sed -i '0,/^draft: true\n/s///' src/content/posts/video.md
grep -q "^draft: true" src/content/posts/video.md && perl -0pi -e 's/draft: true\n//' src/content/posts/video.md
retry s2-undraft run_build
git checkout -- src/content/posts/video.md

# ---- theme code change (dependencyHash) ----
printf '\n<!-- R6 code probe -->\n' >> src/components/layout/PostMeta.astro
retry s2-codechange run_build
git checkout -- src/components/layout/PostMeta.astro

# ---- digest-mode stale-byte proof ----
export R6_KEY_MODE=digest
rm -rf dist node_modules/.astro
retry s2-digest-establish run_build
printf '\nR6 probe sentence: this sentence adds eight words to the example.\n' >> src/content/posts/firefly.md
retry s2-digest-bodyedit run_build; copy_key_outputs s2-digest-bodyedit
R6_BUILD_CMD="pnpm build" retry s2-digest-bodyedit-fullchain run_build; copy_key_outputs s2-digest-bodyedit-fullchain
cp "$SCRATCH/mut/firefly.md.orig" src/content/posts/firefly.md

echo "=== S2 end $(date -Iseconds)" >> "$SCRATCH/timeline.log"
tail -18 "$SCRATCH/timeline.log"
