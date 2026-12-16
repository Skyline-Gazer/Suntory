# WP #154 task 5.5 cold-build diagnostic commands

These commands record the completed bounded diagnostic. Do not rerun completed builds. Paths use `$HOME` or placeholders. Set `OFFLINE_CARD_FIXTURE` to the verified offline fixture whose SHA-256 is `ac01afb322c1c5a7db0cd465ca286784e1f8a153ea87a92d3075ab2facde1363`.

```bash
ROOT="$HOME/workspace/tmp/s154-5-budget"
SOURCE="<SOURCE_WORKTREE>"
OFFLINE_CARD_FIXTURE="<OFFLINE_CARD_FIXTURE>"
```

## Identity and archive

```bash
git -C "$SOURCE" rev-parse HEAD
git -C "$SOURCE" rev-parse 'HEAD^{tree}'
git -C "$SOURCE" status --short
sha256sum "$ROOT/archives/candidate-300b08f1.tar"
```

Expected identity is commit `300b08f147da1848eef3e969a14713360a092f17`, tree `cbc117c6250d320cbdde3a002b1afd57be467c36`, and archive SHA-256 `98cd68cd9ab1bbe6dd6ba64e12ab1bf205b317f861346e30d9f94fabc85f942d`.

## Cold-state check

```bash
for label in build-a build-b; do
  for rel in .astro node_modules/.astro node_modules/.vite dist; do
    test ! -e "$ROOT/$label/$rel"
  done
done
```

## Serialized cold builds

The recorded runner checked for active `s154-5-pack` build processes before each build. Build A saw zero active processes. Build B waited 20 seconds and then saw zero active processes.

```bash
ROOT="$ROOT" SRC="$SOURCE" OFFLINE_CARD_FIXTURE="$OFFLINE_CARD_FIXTURE" \
  "$ROOT/probes/run-cold-build.sh" build-a
ROOT="$ROOT" SRC="$SOURCE" OFFLINE_CARD_FIXTURE="$OFFLINE_CARD_FIXTURE" \
  "$ROOT/probes/run-cold-build.sh" build-b
```

The core build environment inside each root was:

```bash
cd "$ROOT/build-a"
BASE_URL=/ \
SUNTORY_BUILD_INSTANT=2026-12-16T00:00:00.000Z \
TMPDIR="$ROOT/tmp" \
HOME="$ROOT/home" \
XDG_CACHE_HOME="$ROOT/cache" \
XDG_DATA_HOME="$ROOT/data" \
XDG_CONFIG_HOME="$ROOT/config" \
CI=1 \
NO_COLOR=1 \
S154_BUILD_ROOT="$ROOT/build-a" \
S154_TIMING_LOG="$ROOT/evidence/build-a-process-timings.jsonl" \
NODE_OPTIONS="--import=${OFFLINE_CARD_FIXTURE:?} --import=$ROOT/probes/process-timing.mjs" \
pnpm build
```

Use `build-b` in place of `build-a` for the second build.

## XML and HTML output comparison

```bash
for label in a b; do
  (cd "$ROOT/build-$label/dist" && find . -type f -name '*.xml' -print0 | sort -z | xargs -0 sha256sum) \
    > "$ROOT/evidence/compare/xml-$label.sha256"
  (cd "$ROOT/build-$label/dist" && find . -name '*.html' -type f | LC_ALL=C sort | xargs sha256sum) \
    > "$ROOT/evidence/compare/html-$label.sha256"
done
diff -u "$ROOT/evidence/compare/xml-a.sha256" "$ROOT/evidence/compare/xml-b.sha256"
diff -u "$ROOT/evidence/compare/html-a.sha256" "$ROOT/evidence/compare/html-b.sha256" \
  > "$ROOT/evidence/compare/html.diff" || true
```

## R8 feed and sitemap comparison

```bash
PRIOR="$ROOT/evidence/r8-prior"
(cd "$ROOT/build-a/dist" && cp --parents *.xml */*.xml "$PRIOR/")
(cd "$ROOT/build-b" && BASE_URL=/ R8_COMPARE="$PRIOR" node --test scripts/r8-publication.test.mjs)
```

## Clock check

```bash
(cd "$ROOT/build-b" && grep -l "lastBuildDate" dist/rss.xml 2>/dev/null | wc -l)
```

## Existing telemetry gate

```bash
(cd "$ROOT/build-b" && node scripts/perf-budget-gate.mjs --dist dist \
  --manifest "$ROOT/evidence/budget-manifest.json" --telemetry)
```

## Manifest verification

```bash
(cd "$ROOT" && sha256sum -c manifest.sha256)
```
