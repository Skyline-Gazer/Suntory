#!/usr/bin/env bash
# R6 benchmark driver — Suntory frozen baseline 9df2a1a (Astro 7.4.13).
# All state under /home/ian/workspace/r6-scratch. Uncommitted patches in
# the runtime worktree are env-gated (R6_INCREMENTAL / R6_KEY_MODE).
set -u
WT=/home/ian/workspace/r6-runtime
SCRATCH=/home/ian/workspace/r6-scratch
LOGS=$SCRATCH/logs
MAN=$SCRATCH/manifests
CHK=$SCRATCH/checks
mkdir -p "$LOGS" "$MAN" "$CHK"
cd "$WT"

load_sample() {
	{ date -Iseconds; uptime | sed 's/.*load average:/load:/'; \
	  ps -eo pcpu,comm --sort=-pcpu | awk 'NR<=4{printf "%s ", $0}'; echo; } >> "$SCRATCH/load.log"
}

# run_build <label> [additional pnpm build args are NOT used; env governs mode]
# Times the full 8-step production chain exactly as `pnpm build` defines it.
	run_build() {
	local label=$1
	load_sample
	local t0=$(date +%s.%N)
	env R6_INCREMENTAL="${R6_INCREMENTAL:-}" R6_KEY_MODE="${R6_KEY_MODE:-}" \
		sh -c "${R6_BUILD_CMD:-pnpm build}" > "$LOGS/$label.log" 2>&1
	local rc=$?
	local t1=$(date +%s.%N)
	local dur=$(awk -v a="$t0" -v b="$t1" 'BEGIN{printf "%.1f", b-a}')
	echo "$label rc=$rc dur=${dur}s mode=incr=${R6_INCREMENTAL:-0} key=${R6_KEY_MODE:-none} $(date -Iseconds)" >> "$SCRATCH/timeline.log"
	load_sample
	if [ $rc -eq 0 ]; then
		node "$SCRATCH/manifest.mjs" dist "$MAN/$label.txt" > "$LOGS/$label.manifest-summary" 2>&1
		node "$SCRATCH/checks.mjs" dist "$R6_SAMPLE" > "$CHK/$label.json" 2>&1
	fi
	echo "[$label] rc=$rc dur=${dur}s $(tail -1 "$LOGS/$label.manifest-summary" 2>/dev/null)"
}

# astro_only <label> — time `astro build` alone (chain steps 4 only)
astro_only() {
	local label=$1
	load_sample
	local t0=$(date +%s.%N)
	env R6_INCREMENTAL="${R6_INCREMENTAL:-}" R6_KEY_MODE="${R6_KEY_MODE:-}" \
		pnpm exec astro build ${R6_ASTRO_ARGS:-} > "$LOGS/$label.log" 2>&1
	local rc=$?
	local t1=$(date +%s.%N)
	local dur=$(awk -v a="$t0" -v b="$t1" 'BEGIN{printf "%.1f", b-a}')
	echo "$label(astro-only) rc=$rc dur=${dur}s mode=incr=${R6_INCREMENTAL:-0} key=${R6_KEY_MODE:-none} args=${R6_ASTRO_ARGS:-} $(date -Iseconds)" >> "$SCRATCH/timeline.log"
	load_sample
	if [ $rc -eq 0 ]; then
		node "$SCRATCH/manifest.mjs" dist "$MAN/$label.txt" > "$LOGS/$label.manifest-summary" 2>&1
		node "$SCRATCH/checks.mjs" dist "$R6_SAMPLE" > "$CHK/$label.json" 2>&1
	fi
	echo "[$label] rc=$rc dur=${dur}s"
}

copy_key_outputs() { # copy small derived surfaces for incremental-vs-full diffing
	local label=$1
	local d="$SCRATCH/outputs/$label"
	mkdir -p "$d/posts/$(dirname "$R6_SAMPLE" 2>/dev/null || echo .)"
	cp dist/index.html "$d/" 2>/dev/null
	cp dist/archive/index.html "$d/archive-index.html" 2>/dev/null
	cp dist/rss.xml dist/atom.xml dist/llms.txt "$d/" 2>/dev/null
	for f in dist/sitemap*.xml; do cp "$f" "$d/" 2>/dev/null; done
	cp dist/api/allPostMeta.json dist/api/dynamic.json "$d/" 2>/dev/null
	if [ -f "dist/$R6_SAMPLE.html" ]; then cp "dist/$R6_SAMPLE.html" "$d/"; elif [ -f "dist/$R6_SAMPLE/index.html" ]; then mkdir -p "$d/$(dirname "$R6_SAMPLE")"; cp "dist/$R6_SAMPLE/index.html" "$d/"; fi
	ls dist/posts/*.html 2>/dev/null | head -1 | xargs -r cp --parents -t "$d" 2>/dev/null || true
}

export SCRATCH
