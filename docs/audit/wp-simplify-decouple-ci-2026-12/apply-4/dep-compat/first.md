# WP #154 task 5.2 — isolated DEP-COMPAT local evidence

## Scope and identity

- Assignment: WP #154 task 5.2, `group/free-deepseek` only. No paid or cross-group fallback, delegation, commits, remote actions, activation, cutover, or historical replay.
- Product worktree: `workspace/suntory-worktrees/simplify-decouple-ci`
  - HEAD: `f8dd11bee79f8a2a87aec9aca1fedb129d07343e`
  - Tree: `1570e59c634be8f23089383ca351290141dff52d`
  - Post-run status: clean (no tracked or untracked product changes).
- Disposable clone: `workspace/tmp/s154-compat/clone` at the same exact HEAD and tree.
  - Tracked clone status: unchanged; only operational `node_modules` symlink is untracked.
  - No install or script was run in the product worktree or clone root. Consumer installs ran only in harness-created directories under `TMPDIR`.
- Task-local scratch: `workspace/tmp/s154-compat`; `TMPDIR=workspace/tmp/s154-compat/tmp`.
- Toolchain: Node `v24.22.3`, npm `11.19.1`, pnpm `12.23.0`, Git `2.53.0`.
- Registry: official `https://registry.npmjs.org/` via explicit environment and consumer `.npmrc`. No credentials are recorded.
- Frozen dependency tree used without modification (observed versions): Astro `7.4.14`, `@astrojs/mdx` `8.1.6`, `@astrojs/markdown-satteri` `0.4.10`, `@astrojs/markdown-remark` `7.3.10`, esbuild `0.28.2`, TypeScript `6.0.3`, yaml `2.9.1`.

## Focused run

- Command executed once from the disposable clone: `SUNTORY_DEP_COMPAT_E2E=1 node --test scripts/wp-l5-dep-compat.test.mjs`
- Result: exit `0`; `11` tests, `11` pass, `0` fail, `0` cancelled, `0` skipped, `0` todo; duration `123746.07 ms`.
- Raw log: `workspace/tmp/s154-compat/logs/wp-l5-dep-compat.raw.log`
- UTC window: `2026-12-16T01:43:19Z` to `2026-12-16T01:45:23Z`.
- Packed artifact: `suntory-theme@6.17.0`, 318 files, `608.1 kB` package, `2.4 MB` unpacked, shasum `cfc24d280a91600d6fde797c6eb2b308b55df75f`.

### Outcomes exercised by the harness

- RED baseline: caret `@astrojs/mdx` admits `8.2.0` with incompatible `astro` and `@astrojs/markdown-satteri` peer requirements.
- GREEN candidate: Family A pins and peer proof pass.
- NC-1: packed manifest audit rejects unsatisfied `@astrojs/mdx@8.2.0`.
- NC-2: manifest `overrides` configuration is rejected.
- NC-3: weakened consumer enforcement (`legacy-peer-deps=true` and `peerDependencyRules`) is rejected.
- Additional fail-closed controls: missing/unparseable manifest evidence and unsupported range invariant are rejected.
- P-16: positive audit environment restored after negative controls.
- Strict npm consumer: `npm install --no-fund --no-audit --strict-peer-deps <tarball>` succeeded; root and `BASE_URL=/blog/` builds succeeded; rendered MDX fixture assertions passed.
- Strict pnpm consumer: `pnpm add --strict-peer-dependencies file:<tarball>` succeeded; root and `BASE_URL=/blog/` builds succeeded; rendered MDX fixture assertions passed.
- MDX negative control: assertion helper detects missing rendered regions.

## Capacity

- `16` before/after capacity readings were emitted across package build, strict installs, and consumer builds.
- Minimum free space observed: `57,782,661,120` bytes (about `53.8 GiB`); filesystem use stayed at `54-55%`.
- Harness capacity block threshold: `1,536 MiB`; never approached.
- `BLOCKED_CAPACITY` occurrences: `0`. No capacity stop occurred.

## P-17 static enumeration (current product files)

- Applicable tracked files checked: `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `.npmrc`, and `.github/**`.
- Existing overrides found:
  - `pnpm-workspace.yaml:8-9`: `overrides: katex: "^0.19.1"` (pre-existing; workspace file outside WP write scope).
  - `pnpm-lock.yaml:184-185`: `overrides: katex: ^0.19.1` (lockfile mirror).
- No `overrides`, `resolutions`, `pnpm`, or `peerDependencyRules` in `package.json`.
- `.npmrc` contains only `manage-package-manager-versions = true`.
- No `peerDependencyRules`, `legacy-peer-deps`, `strict-peer-deps=false`, `--force`, or `--legacy-peer-deps` in applicable manager config or workflows.
- Absent manager files: `.pnpmfile.cjs`, `package-lock.json`, `yarn.lock`, `bun.lockb`.
- Static graph classification: the `katex` override applies to `rehype-katex@7.0.1` (`katex` dependency) and `micromark-extension-math@3.1.0` (`katex` dependency); neither package declares peers. `@astrojs/mdx@8.1.6` peers are `astro`, `@astrojs/markdown-satteri`, and optional `@astrojs/markdown-remark`; `astro@7.4.14` has optional `@astrojs/markdown-remark`; `@astrojs/markdown-satteri@0.4.10` has no peers. Lockfile snapshots for these packages do not include `katex`.
- Static evidence therefore supports non-participation in the named peer set. This run made no override or dependency change.

## Retained limitations and proof gaps

1. The harness has a `recordConsumerDependencyEvidence` helper, but `scripts/wp-l5-dep-compat.test.mjs` does not call it. The raw log contains `0` occurrences of `npm ls`, `pnpm list`, and `dependency-graph`.
2. Missing P-07 raw evidence from this run:
   - `npm ls --all` and `pnpm list --depth Infinity` exit status and complete resolved graphs;
   - manager versions measured in each consumer directory (versions above were observed at the wrapper level; the harness discards the per-build result objects);
   - effective manager configuration and full relevant environment variables;
   - raw install stdout/stderr and exact per-manager install exit statuses (only success completion and capacity lines were logged);
   - per-manager peer declarations paired with actually resolved versions and a machine-verifiable peer compatibility result;
   - classification of non-theme diagnostics. The only visible npm warning was `Unknown project config "manage-package-manager-versions"` from the tracked `.npmrc`; it is not a peer diagnostic.
3. Build stdout/stderr and output inventories are not preserved because `runConsumerBuildWithRetry` discards the returned evidence object. The harness verifies rendered MDX markers after the `/` build; the `/blog/` build is checked only for `dist/index.html` existence.
4. `runConsumerBuildWithRetry` permits up to four attempts for `CannotFetchFontFile` or `fetch failed` and does not log attempt counts. The raw log cannot prove first-attempt build success. No manual retry was performed, and strict install or capacity failures were not retried as success.
5. P-17 Phase-2 duties 2-5 require consumer dependency-resolution graph evidence. Because the harness did not emit those graphs, the P-17 classification above is static evidence only and is not complete Phase-2 graph proof.
6. No CI/GitHub evidence, activation, cutover, integration, or prior-qualification replay was performed; those remain outside this isolated local assignment.
