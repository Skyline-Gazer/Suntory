# WP #154 task 5.3 — bounded pre-cutover evidence

## Scope and identity

- Work package: `#154` / `simplify-decouple-ci`, task 5.3, group `free-deepseek`.
- Assigned worktree: `$SRC`, verified at `HEAD=f8dd11bee79f8a2a87aec9aca1fedb129d07343e`, tree `1570e59c634be8f23089383ca351290141dff52d`, clean.
- Runtime: Node `v24.22.3`, pnpm `12.23.0`.
- Capacity checked: `/` 55 GiB free (54% used), `/tmp` 13 GiB free (24% used), inodes 9% and 30%, RAM 21 GiB available.
- No source edits, commits, activation, cutover, settings changes, delegation, remote actions, installs, rebuilds, or historical replay.
- Isolated archive: `/tmp/s154-i4/archive`. No product worktree files were modified.

## Isolation and fixture verification

Archive created from the verified commit:

```bash
cd "$SRC"
git archive f8dd11bee79f8a2a87aec9aca1fedb129d07343e | tar -x -C /tmp/s154-i4/archive
```

- Archive source manifest: 688 files before the run (`archive-manifest-before.json` sha256 `9b39d7de36d0d8ec4a2a0e16544140c2b006380901c195c8e47454365a0decfb`).
- After execution: all 688 files unchanged and none removed; nine generated `.astro` cache files were added inside the isolated archive by the I4D Astro builds. No tracked source changed.
- Shared source `node_modules/.astro` and `.vite` mtimes remained unchanged (`1797345929` and `1797343671`).
- Dependency resolution used symlinks to the installed shared dependency tree; archive-local cache directories were used. No install or build command was run by this task.
- R8/ML1 input equivalence against `ce382607`:

```bash
cd "$SRC"
git diff --quiet ce382607 f8dd11bee79f8a2a87aec9aca1fedb129d07343e -- \
  package.json pnpm-lock.yaml astro.config.mjs starter src \
  scripts/build-theme-package.mjs scripts/r8-publication.test.mjs \
  scripts/r8-packed-test.sh scripts/wp-l5-ml1-built-artifact.test.mjs \
  bin index.mjs index.d.ts LICENSE NOTICE public
```

Result: exit 0, `R8_AND_ML1_INPUTS_IDENTICAL`.

Existing genuine R8 packed fixture used without rebuilding:

- `$DIST=/tmp/suntory-154-r8-stage/r8-packed.HqVuokeQ/site/dist`
- Tarball: `/tmp/suntory-154-r8-stage/r8-packed.HqVuokeQ/suntory-theme-6.17.0.tgz`, sha256 `f77ec195d6f163f8b2794d6624c1edc9d60848648e249f877fa6048c414b04d9`.
- Installed `package.json` and tarball `package/package.json`: both sha256 `287089f68a22c86043e70132efd446e4df7724e723149010d09e785b39ffe615`.
- Packed dist manifest (230 files): sha256 `967d83dd93093e15e5595edc8dee468fd1f71dee59e4d4e1bb840fde9ce62656`, unchanged before and after ML1 execution.

Test-file hashes in the verified source:

| File | SHA-256 |
| --- | --- |
| `scripts/wp-l5-i4c-fetch-dedup.test.mjs` | `dcf0022343663766c105305fb5046bbc56cd413271adbd9b3a3eb3d7c83ef765` |
| `scripts/wp-l5-i4c-pagefind-loader.test.mjs` | `ebdfc75dccb6b8050779368482fdb29577cebde5f107c1bc747dd910e4cdcead` |
| `scripts/wp-l5-i4c-panzoom-listeners.test.mjs` | `34624e02b24bb9af67851a0bc474ee0c90b739818d9b869626dc06d46e6d1f3d` |
| `scripts/wp-l5-i4d-lqips.test.mjs` | `cf5af7604acbafbdb307bd3f821f8f2d54d00ef15a417ec69a67699d11881c5f` |
| `tests/wp-l5-i4d-bilibili-build.test.mjs` | `10724ab25a3e3b02797e0193a428a21de25ca8d2c28106c46d506e64aa8df524` |
| `tests/wp-l5-i4d-email-mailto.test.mjs` | `31ba34913164ced9eaa9e27b2e332707ad8e9820bb916da77d8ba45b776c2bb1` |
| `scripts/wp-l5-ml1-built-artifact.test.mjs` | `d3e9f7f542b8a345dcc42edf9fb30df28ea840342c8ab9562ee3864c08ae9426` |

## I4C and I4D Node groups

Command (normal candidate mode; `WP_L5_I4D_BASELINE` unset; no baseline switches):

```bash
cd /tmp/s154-i4/archive
TMPDIR=/tmp/s154-i4/tmp TMP=/tmp/s154-i4/tmp TEMP=/tmp/s154-i4/tmp \
  node --import tsx --test \
  scripts/wp-l5-i4c-*.test.mjs \
  scripts/wp-l5-i4d-lqips.test.mjs \
  tests/wp-l5-i4d-*.test.mjs \
  > /tmp/s154-i4/logs/i4c-i4d.log 2>&1
```

- Exit: **1** (log sha256 `148123614984891d03e5a6be8003547ccd914d78483b20259e39a1a5fc446bf2`).
- File-level summary: 6 tests, 4 pass, 2 fail, 0 skipped, 0 todo.
- Failed files:
  - `scripts/wp-l5-i4c-fetch-dedup.test.mjs` (505 ms)
  - `tests/wp-l5-i4d-bilibili-build.test.mjs` (88,647 ms)
- Passed files: `scripts/wp-l5-i4c-pagefind-loader.test.mjs`, `scripts/wp-l5-i4c-panzoom-listeners.test.mjs`, `scripts/wp-l5-i4d-lqips.test.mjs`, `tests/wp-l5-i4d-email-mailto.test.mjs`.

Intended 22 case IDs (all intended active in candidate mode; the only explicit skip guard is the Bilibili locale case when `WP_L5_I4D_BASELINE=1`, which was unset):

- `scripts/wp-l5-i4c-fetch-dedup.test.mjs`
  - `C5: failed fetchWithDedup does not emit unhandledRejection`
  - `C5 negative: detached finally rejection can surface as unhandledRejection`
- `scripts/wp-l5-i4c-pagefind-loader.test.mjs`
  - `C1 structural: uses navbar loader when __loadPagefind already exists`
  - `C1 structural: defines shared loader and deduplicates pending import`
  - `C1 negative: parallel slow imports without shared pending start twice`
- `scripts/wp-l5-i4c-panzoom-listeners.test.mjs`
  - `C4: reinit leaves one dblclick listener effective`
  - `C4 negative: duplicate dblclick listeners cancel zoom (no abort)`
- `scripts/wp-l5-i4d-lqips.test.mjs`
  - `D4 replacement: in-place image swap changes placeholder value`
  - `D4 removal: deleted image drops its key`
  - `D4 idempotence: consecutive runs over unchanged tree are byte-identical`
  - `D4 negative control: unstable generator output fails the idempotence predicate`
- `tests/wp-l5-i4d-bilibili-build.test.mjs`
  - `D3: fail-http renders error panel without statistics cards`
  - `D3: fail-code renders error panel without statistics cards`
  - `D3: malformed success on page 1 rejects`
  - `D3: malformed success on page 2 rejects`
  - `D3: all seven locales define error copy`
  - `D3: successful empty list keeps normal empty state without error panel`
- `tests/wp-l5-i4d-email-mailto.test.mjs`
  - `D1: non-ASCII mailbox survives MAILTO_ONCLICK_SCRIPT`
  - `D1: leading U+FEFF survives the mailto decoder`
  - `D1: ASCII remains intact and a wrong mailbox fails the equality predicate`
  - `D2 boundary: the plugin encodes and restores a raw UTF-8 href`
  - `D2 retained build: the generated mailto resolves to the original address`

The Node 24 reporter collapsed execution to file-level results and emitted no subtest assertion diagnostics. The exact failing assertion(s) in the two failed files therefore remain unresolved. No retry or replay was performed.

## ML1 packed consumer assertions

Command (equivalent to `pnpm test:wp-l5-ml1-packed` without the pnpm wrapper; no rebuild):

```bash
cd /tmp/s154-i4/archive
ML1_PACKED_DIST=/tmp/suntory-154-r8-stage/r8-packed.HqVuokeQ/site/dist \
  node --test scripts/wp-l5-ml1-built-artifact.test.mjs \
  > /tmp/s154-i4/logs/ml1-packed.log 2>&1
```

- Exit: **0** (log sha256 `9e2ab714f925bf0befc1d291c6a5d4b5e94f187ac5bace867a7a0e457e6358b2`).
- Reported: 1 file-level test, 1 pass, 0 fail, 0 skipped, 0 todo.
- `ML1_PACKED_DIST` was set, so the file's `skip: !dir` guard was false for all seven intended assertions:
  - `M1 default-locale and prefixed post paths`
  - `M3 locale home lists isolate posts`
  - `M4 alternates use locale-qualified hrefs on both variants`
  - `M5 locale feed entry URLs match HTML canonical`
  - `M6 sitemap lists both locale URLs with hreflang alternates`
  - `M7 non-default post absent from unprefixed route (negative)`
  - `M9 visibility cases per locale in packed dist`
- No failure or skip was reported. The reporter did not emit per-assertion counts.

## I4E A1–A3 inspection (read-only; no I4E execution)

Contract inspected: `docs/wp-l5-i4e-contract.md` revision 1.1, on-disk sha256 `31eb1f28df90df128c17d9fe10ea01fca95fc4984008b3f7dc3477f7ffb7f968`.

### A1 — real publisher enumeration

- Requirement: predicates 2, 4 and 10 must be driven through `publishBundleAttachments`, including its own enumeration, not hand-built `BundleAttachmentEntry` objects.
- Finding: `scripts/wp-l5-i4e-attachment-locale.test.mjs` drives `publishBundleAttachments` against real synthetic content roots for S1–S5 and the same-locale collision negative. It does not hand-build entries. A1 coverage appears present.
- Dependency: predicate 10 also relies on the defective-baseline capture, whose contract reference is absent in tree (see A3).

### A2 — production-shaped route inputs and enumeration coverage

- Requirement: no test may supply a `routeSlug` production cannot produce; the masking in `scripts/attachment-containment.test.mjs` must be gone; production enumeration must be covered.
- Finding: the `entry()` helper now builds `qualifiedId` as `${locale.normalized}/${routeSlug}` (`scripts/attachment-containment.test.mjs:50-64`), and the real publisher test covers production enumeration.
- Residual gap: two test sites still supply a `qualifiedId` equal to `routeSlug`:
  - `scripts/attachment-containment.test.mjs:281-282` (`routeSlug: "aliased"`, `qualifiedId: "aliased"`)
  - `scripts/content-publication-consistency.test.mjs:238-239` and `:256-257` (`routeSlug: "pub"`, `qualifiedId: "pub"`)
- Production `enumerateBundleEntries` always emits `qualifiedId = ${locale.normalized}/${routeSlug}` (`src/integration/attachment-publisher.ts:76,105`). Those fixtures therefore exercise the legacy `qualifiedId === routeSlug` shortcut (`src/lib/attachment-containment.ts:193-194`) that production enumeration cannot reach. Gate disposition or cleanup is still required.

### A3 — on-disk capture digests and committed evidence

- Requirement: every reported digest must be computed from the file on disk; every `output_sha256` in a verdict must match a committed capture; round-2 captures must include inline stdout alongside digests.
- On-disk round-3 hashes verified:
  - `receipts/captures/wp-l5-i4e-clean-red-352e4388e.txt` = `2f9aef0a051e96281c0ad40fac8b1bd2e96eafea99fd6836ffc27fa22734346b`
  - `receipts/captures/wp-l5-i4e-candidate-green.txt` = `d2e286c3454cd323d301018dfd481482e6b0d041545e0ceb367bf8c41c7f3804`
  - `receipts/captures/wp-l5-i4e-predicate1-matrix.txt` = `070e4f71b62ca15b9df2b5239d8785aaedb5e960d02efe2b33a0cbf097db45dd`
  - `receipts/captures/wp-l5-i4e-predicate1-astro-build.txt` = `4547c42bd9f12c2b1355075aa7b99a57fdc82513e364e0069b2dbade28179b58`
  - `receipts/captures/wp-l5-i4e-packed-consumer.txt` = `ed95760e0e126a2ddcdc0259bd25c66e312f331bf89e93b0c5a996f7e1a88090`
- Round-2 `receipts/captures/wp-l5-i4e-red.txt` and `wp-l5-i4e-green.txt` include combined stdout/stderr and match the hashes stated in `receipts/wp-l5-i4e-round2-receipt.md`, but the JSON receipt still carries stale digests.
- Concrete A3 mismatches in `receipts/wp-l5-i4e-contractor-receipt.json`:
  - Contract digest recorded as `6e349b8adddceaf3571251b9690e254426416a75847dc53695bc0796f7cbbe2e`; on-disk file is `31eb1f28df90df128c17d9fe10ea01fca95fc4984008b3f7dc3477f7ffb7f968`.
  - `regression_red` capture digest recorded as `a4d0ab000efbe3a27c27a98137cad65e709bb8b0c1092cf6df21c3ea4fe0c718`; on-disk `receipts/captures/wp-l5-i4e-red.txt` is `11b3d707bd7707e1ffc0befc2bea2b6d59625cf78565695ae34fbf2776ec8464`.
  - `regression_green` capture digest recorded as `c298dc54583b6beb9165448f9f3a91478c6a156b62931176ebdc40741699fb99`; on-disk `receipts/captures/wp-l5-i4e-green.txt` is `3b86e0180151111ec99faf9badf4ef410dc2ea6b3779cd27c21fd23fd950336b`.
- Contract §1 references `receipts/captures/i4e-baseline-352e4388e.txt` (expected sha256 `23811e478e51380d4721eafb971a710d737b39e224e6271662d93f0a3730dcd7`) and `scratch/i4e-baseline-probe.mjs` (expected sha256 `46f7f5b1226e5e103d75d1f2e4b53e38df2ad22bc58e59f1bb503e5f67e2c700`). Both are absent from the tree, and the JSON receipt records `present_in_tree: false`. The separate round-3 clean RED capture exists, but the original referenced baseline capture and probe cannot be verified in tree.
- Packed-consumer capture records older candidate `654ab0e7c48d0b733a3a3b8c809f8ee09d50518d` and tarball sha256 `08a37ab1913e3302c1a2d9ac9b1730f8435302ce3720df331ba74f1632ba1981`. No current-candidate packed consumer build capture was found. This remains a genuine-packing evidence gap for the current candidate.

## Limitations and blockers

- I4C/I4D execution failed at file level for two files; the exact failing assertions are unresolved because the Node reporter emitted no per-case diagnostics and replay was prohibited.
- I4E A2 still has production-impossible `qualifiedId` fixtures, and A3 has stale receipt digests, missing referenced baseline files, and no current-candidate packed-consumer capture.
- Per the bounded assignment, `scripts/base-path.test.mjs`, `scripts/llms-exports.test.mjs`, I4E test/build execution, R8 script controls, and all activation/cutover actions were not run.
- The I4D Astro tests generated nine `.astro` cache files inside `/tmp/s154-i4/archive`; no source or product files were changed.
