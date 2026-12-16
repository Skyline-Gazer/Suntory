# WP #154 Task 5.5 pre-cutover evidence

## Scope and identity

- Assignment: `WP-SIMPLIFY-DECOUPLE-CI`, task `5.5`, pre-cutover only.
- Candidate archive commit: `03fa434f5b65af6fda2a3e8876153c75a3ea9aaf` (tree `c982795063277be323b86bea99d29ad710493b70`).
- Archive file: `/tmp/s154-compare/head-03fa434f.tar`.
- Archive SHA-256: `14b002a6f103082fec6ce756795e881d80e73b40e9cd07fef6207de61386ccef`. Regenerating `git archive` for `03fa434f` produced the same digest.
- Approved prospective bytes referenced: `43ff878452cde0899900c26301d3fb353c1b0477`. Stage-2 remains locked. No activation, cutover, GitHub writes, integration, commits, or active contract edits were performed.
- All writes stayed under `/tmp/s154-compare`. No frozen batches or historical replays were run.
- Runtime: Node `v24.22.3`, pnpm `12.23.0`. PATH was pinned to `$HOME/.local/share/pnpm/.tools/pnpm/12.23.0/bin:/usr/bin:/bin`. Official npm registry was configured in the isolated environment.
- Capacity during the run: `/` 55 GiB available, `/tmp` 13 GiB available, memory available 22 GiB.

## Isolated inputs and builds

The archive was extracted to `/tmp/s154-compare/head`. Top-level dependencies were linked from the assigned worktree `node_modules`, with local writable `.astro`, `.vite`, and `.cache` directories. The offline build fixture `/tmp/suntory-maint.9MDGmSio/apply/block.mjs` supplied two local GitHub card responses and denied any other remote fetch or TCP connection.

Both builds ran from `/tmp/s154-compare/head` with `BASE_URL=/`, the same environment, and `rm -rf dist` before each build. Astro caches were created during build A and reused by build B.

| Build | Result | Wall time | Log |
| --- | --- | ---: | --- |
| A, first clean build | exit 0 | 43,845 ms | `logs/build-a.log` |
| B, consecutive clean rebuild | exit 0 | 31,033 ms | `logs/build-b.log` |

Both logs recorded 2 `LOCAL CARD` fixture calls and 0 `DENIED` network attempts. Build A's `dist` was preserved as `/tmp/s154-compare/dist-a`, and its XML files were copied to `/tmp/s154-compare/prior-a` with the workflow's `cp --parents` command.

### Font inputs

- Configured local families: Zen Maru Gothic, Inter, and JetBrains Mono. Pinned packages present in the candidate: `@fontsource/inter@5.3.2`, `@fontsource/jetbrains-mono@5.3.1`, `@fontsource/zen-maru-gothic@5.3.2`.
- `node --import tsx --test scripts/local-fonts.test.mjs` passed (`1/1`).
- Build output contains 22 local WOFF2 files in `_astro/fonts`, totaling 280,672 bytes. All 22 have valid `wOF2` headers and all 22 are referenced by built HTML. No `fonts.googleapis.com` or `fonts.gstatic.com` references were found.
- The build copied 22 local font files and skipped the unreferenced `GreatVibes` subset. Existing unsuppressed non-fatal build warnings remained, including npm's `manage-package-manager-versions` project-config warning and Takumi system-family fallback warnings for OG image generation.

## Shared consecutive pair A/B

The same A/B pair was used for both R8 comparison and budget measurements.

- HTML inventory: 38 files in A and 38 in B, identical relative-path inventory.
- `determinismDiffCount`: **35** of 38 HTML files differ. The 3 unchanged files are `bangumi/index.html`, `bilibili/index.html`, and `myanimelist/index.html`. A sampled difference in `index.html` is the randomly selected `banner-subtitle`, matching the documented existing source.
- XML inventory: 6 files in A and 6 in B, identical relative-path inventory. All 6 pairs are byte-identical by SHA-256: `atom.xml`, `rss.xml`, `sitemap-0.xml`, `sitemap-index.xml`, `zh-cn/atom.xml`, `zh-cn/rss.xml`.
- R8 positive comparison, with `R8_COMPARE=/tmp/s154-compare/prior-a`: exit 0. The detailed isolated run passed all 6 tests, `R8.1`, `R8.2`, `R8.3`, `R8.5`, `R8.6`, and hidden-post checks.
- Separate `clock_leaks` count: `grep -l "lastBuildDate" dist/rss.xml 2>/dev/null | wc -l` returned **1**. R8.5 still passed because the emitted `lastBuildDate` value was deterministic (`Sat, 03 Jan 1970 23:59:59 GMT`) and byte-identical across A/B.

## Budget gate

Manifest used the workflow's standing demo-build proxy fields. `scale300BuildWallMs` and `demoBuildWallMs` carry build A's single-build wall time. `determinismProbeWallMs` carries build B's wall time.

```json
{
  "scale300BuildWallMs": 43845,
  "demoBuildWallMs": 43845,
  "determinismProbeWallMs": 31033,
  "fixtureScale": 16,
  "determinismDiffCount": 35,
  "clockLeakCount": 1,
  "runnerClass": "local-unrecorded",
  "toolchain": {"node": "v24.22.3", "pnpm": "12.23.0"}
}
```

`node scripts/perf-budget-gate.mjs --dist dist --manifest /tmp/s154-compare/budget-manifest.json --telemetry` exited **1**.

- `failures`: `scale300BuildWallMs: 43845 exceeds Performance_Budget=B ceiling 30000`.
- `telemetry`: `determinismDiffCount: 35`, `clockLeakCount: 1`.
- `registeredDebts`: `criticalCssGzBytes` 59,150 over 35,000, `postHtmlMedianRawBytes` 240,209 over 50,000, `postHtmlMaxRawBytes` 1,076,456 over 150,000.
- Other measurements: router JS 0 B, router CSS delta 903 B, 19 post HTML pages, 38 total HTML files, all completeness probes measured.

`node scripts/perf-budget-gate.mjs --dist dist --manifest /tmp/s154-compare/budget-manifest.json --telemetry --strict-determinism` also exited **1**. It retained the scale-300 proxy failure and added the enforcement failures `determinismDiffCount: 35 exceeds ... 0` and `clockLeakCount: 1 exceeds ... 0`. This confirms unchanged telemetry and strict-determinism semantics and unchanged registered-debt reporting.

The gate field `scale300BuildWallMs` is the documented 16-post demo standing proxy, not a true scale-300 fixture run. Build B's 31,033 ms wall time also exceeds 30,000 ms in this local environment.

## Negative controls

### Wall-clock drift

A disposable copy of build B under `/tmp/s154-compare/neg-clock/dist` had `<lastBuildDate>` changed from `Sat, 03 Jan 1970 23:59:59 GMT` to `Sun, 04 Jan 1970 23:59:59 GMT` in both `rss.xml` and `zh-cn/rss.xml`, preserving R8.1's root/locale equality.

- `grep -l "lastBuildDate"` still returned **1**, confirming the presence-count telemetry does not detect value drift.
- R8 run with `--test-isolation=none` and without `R8_COMPARE` exited **1**.
- Only `R8.5 content clock and identical XML inventories across builds` failed at the date assertion. Actual was `Sun, 04 Jan 1970 23:59:59 GMT`, expected was `Sat, 03 Jan 1970 23:59:59 GMT`. The other 5 tests passed.

### Doubled prefix

A disposable copy of build B under `/tmp/s154-compare/neg-doubled/dist` had `https://firefly.cuteleaf.cn/` replaced with `https://firefly.cuteleaf.cn/blog/blog/` across 49 HTML, XML, and text files. R8 ran with `BASE_URL=/blog/`, without `R8_COMPARE`, and with `--test-isolation=none`.

- The run exited **1**.
- `R8.3 HTML, feeds, sitemap and llms agree on canonical URLs and translations` failed on `checkCanonical`. Actual was `https://firefly.cuteleaf.cn/blog/blog/posts/code-examples/`, expected was `https://firefly.cuteleaf.cn/blog/posts/code-examples/`. The other 5 tests passed.
- Attribution note: `R8.2` passed on the doubled prefix because its `loc.startsWith(base)` and self-`href` checks both accept the doubled URL. The overall R8 suite still rejects the doubled prefix through R8.3's exact canonical equality assertion.

## Reproducible command summary

Run from `/tmp/s154-compare/head` unless noted. Environment shared by builds and checks:

```bash
export PATH="$HOME/.local/share/pnpm/.tools/pnpm/12.23.0/bin:/usr/bin:/bin"
export BASE_URL=/
export ASTRO_TELEMETRY_DISABLED=1
export NO_COLOR=1
export NODE_OPTIONS="--import /tmp/suntory-maint.9MDGmSio/apply/block.mjs"
export TMPDIR=/tmp/s154-compare/tmp
export XDG_CACHE_HOME=/tmp/s154-compare/cache
export XDG_STATE_HOME=/tmp/s154-compare/state
export XDG_DATA_HOME=/tmp/s154-compare/data
export npm_config_registry=https://registry.npmjs.org
export pnpm_config_registry=https://registry.npmjs.org
export pnpm_config_cache_dir=/tmp/s154-compare/pnpm-cache
export pnpm_config_store_dir=/tmp/s154-compare/pnpm-store
export pnpm_config_verify_deps_before_run=false
```

Builds and pair checks:

```bash
rm -rf dist && pnpm run build
cp -a dist /tmp/s154-compare/dist-a
mkdir -p /tmp/s154-compare/prior-a
(cd /tmp/s154-compare/dist-a && cp --parents *.xml */*.xml /tmp/s154-compare/prior-a/)
rm -rf dist && pnpm run build
R8_COMPARE=/tmp/s154-compare/prior-a node --test scripts/r8-publication.test.mjs
R8_COMPARE=/tmp/s154-compare/prior-a node --test --test-isolation=none scripts/r8-publication.test.mjs
node --import tsx --test scripts/local-fonts.test.mjs
node scripts/perf-budget-gate.mjs --dist dist --manifest /tmp/s154-compare/budget-manifest.json --telemetry
node scripts/perf-budget-gate.mjs --dist dist --manifest /tmp/s154-compare/budget-manifest.json --telemetry --strict-determinism
```

The workflow HTML determinism probe was reproduced with `find ... | LC_ALL=C sort | xargs sha256sum`, `diff`, and `awk '/^</{ n += 1 } END { print n + 0 }'`, comparing `/tmp/s154-compare/dist-a` with `/tmp/s154-compare/head/dist`. The separate clock probe was `grep -l "lastBuildDate" /tmp/s154-compare/head/dist/rss.xml 2>/dev/null | wc -l`.

Negative controls:

```bash
(cd /tmp/s154-compare/neg-clock && node --test --test-isolation=none /tmp/s154-compare/head/scripts/r8-publication.test.mjs)
(cd /tmp/s154-compare/neg-doubled && BASE_URL=/blog/ node --test --test-isolation=none /tmp/s154-compare/head/scripts/r8-publication.test.mjs)
```

## Gaps and limitations

- No true scale-300 build was run. The gate timing failure is on the documented demo-build standing proxy.
- The gate failed in this isolated local run because the demo proxy exceeded 30,000 ms on both pair members. No threshold, telemetry setting, or failure was suppressed.
- This is pre-cutover evidence only. No postactivation R8.5 one-build/prose exclusion, packed R8.3 exclusion, or Stage-2 activation claim is made.
- Full task 5.5 items outside this bounded slice were not executed, including 3.1 rejected-construct controls, packed R8.3 proof, paired metadata and RC controls, fingerprint behavior checks, or frozen batches.
- The assigned worktree HEAD advanced externally from `03fa434f` to `f8dd11b` during this slice. The isolated archive was revalidated byte-for-byte against `03fa434f`, and this slice made no worktree edits or commits.
- The sandbox initially rejected the tsx local IPC pipe with EPERM. The isolated builds ran successfully after normal scoped escalation with no suppression.
- The offline fixture proves no unexpected network egress was attempted during these builds. It does not establish general network independence.

## Evidence files

- `logs/build-a.log`, `logs/build-a-ms.txt`, `logs/build-b.log`, `logs/build-b-ms.txt`
- `logs/local-fonts.log`, `logs/local-font-files.txt`
- `logs/metrics-ab.txt`, `logs/r8-compare-ab.log`, `logs/r8-compare-ab-detail.log`
- `budget-manifest.json`, `logs/perf-gate-telemetry.json`, `logs/perf-gate-strict.json`
- `logs/neg-clock-detail.log`, `logs/neg-doubled-detail.log`
