#!/usr/bin/env bash
# R6 sequence 5: staleness forensics + slug-rename + determinism copies.
set -u
source /home/ian/workspace/r6-scratch/run.sh
WT=/home/ian/workspace/r6-runtime
SCRATCH=/home/ian/workspace/r6-scratch
cd "$WT"
export R6_SAMPLE=posts/firefly R6_INCREMENTAL=1
mkdir -p "$SCRATCH/stale" "$SCRATCH/det"

# ---- S5a: incremental-vs-full byte forensics at identical edited state ----
export R6_KEY_MODE=full R6_BUILD_CMD="pnpm run build:r6"
sed -i 's/^title: Firefly 代码块示例$/title: Firefly 代码块示例 R6/' src/content/posts/firefly.md
rm -rf dist node_modules/.astro
run_build s5-edit-establish          # full render at edited state (cache base)
run_build s5-edit-incremental        # everything restores
cp -a dist "$SCRATCH/stale/incr"
R6_BUILD_CMD="pnpm build" run_build s5-edit-fullforce    # fresh full at same inputs
cp -a dist "$SCRATCH/stale/full"
R6_BUILD_CMD="pnpm build" run_build s5-edit-fullforce2   # determinism control pair
cp -a dist "$SCRATCH/stale/full2"
cp "$SCRATCH/mut/firefly.md.orig" src/content/posts/firefly.md

# ---- S5b: true slug rename (URL change) ----
export R6_BUILD_CMD="pnpm run build:r6"
run_build s5-slugbase
sed -i 's/^slug: video$/slug: video-slugr6/' src/content/posts/video.md
run_build s5-slugrename; copy_key_outputs s5-slugrename
sed -i 's/^slug: video-slugr6$/slug: video/' src/content/posts/video.md
run_build s5-slugrestore

# ---- S5c: digest-mode stale proof with preserved copies ----
export R6_KEY_MODE=digest
rm -rf dist node_modules/.astro
run_build s5-digest-establish
printf '\nR6 probe sentence: this sentence adds eight words to the example.\n' >> src/content/posts/firefly.md
run_build s5-digest-bodyedit
cp -a dist "$SCRATCH/stale/digest-bodyedit"
R6_BUILD_CMD="pnpm build" run_build s5-digest-bodyedit-fullforce
cp -a dist "$SCRATCH/stale/digest-fullforce"
cp "$SCRATCH/mut/firefly.md.orig" src/content/posts/firefly.md

# ---- S5d: determinism pristine pair ----
R6_INCREMENTAL=0 R6_BUILD_CMD="pnpm build" run_build s5-detA
cp -a dist "$SCRATCH/det/refA"
run_build s5-detB
cp -a dist "$SCRATCH/det/refB"
diff -rq "$SCRATCH/det/refA" "$SCRATCH/det/refB" | sed "s|$SCRATCH/det/||" > "$SCRATCH/det/diff-list.txt"
for f in 404.html index.html rss.xml posts/mdx-example/index.html archive/index.html; do
  echo "--- $f" >> "$SCRATCH/det/token-diffs.txt"
  diff "$SCRATCH/det/refA/$f" "$SCRATCH/det/refB/$f" 2>/dev/null | head -14 | cut -c1-200 >> "$SCRATCH/det/token-diffs.txt"
done
echo "=== S5 end $(date -Iseconds)" >> "$SCRATCH/timeline.log"
