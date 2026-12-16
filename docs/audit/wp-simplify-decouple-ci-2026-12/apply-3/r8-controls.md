# #154 Task 5.4 pre-cutover R8 evidence

## Candidate and environment

- Worktree: `$IMPLEMENTATION`
- Branch: `ci/simplify-decouple-ci`
- Candidate HEAD: `ce382607999c948cb463cfff64ca15de17ebc860`
- Tree: `07fe227359a86a40a09bb64f7a78b82ae14d57b5`
- Runtime: Node `v24.22.3`, pnpm `12.23.0`, npm `11.19.1`, bash `5.3.9`
- Named workflow step: `.github/workflows/build.yml:171-174` (`bash scripts/r8-packed-test.sh`)
- Capacity before execution: `/` 55 GiB available (54% used); `/tmp` 13 GiB available (19% used); inodes `/` 9%, `/tmp` 26%; 22 GiB RAM available.

## Positive packed control

```bash
cd $IMPLEMENTATION
TMPDIR=/tmp/suntory-154-r8-stage R8_KEEP_WORK=1 bash scripts/r8-packed-test.sh
```

- Exit: `0`
- Tests: 6 passed, 0 failed, 0 skipped, 0 cancelled.
- Tarball: `/tmp/suntory-154-r8-stage/r8-packed.HqVuokeQ/suntory-theme-6.17.0.tgz`
- Tarball SHA-256: `f77ec195d6f163f8b2794d6624c1edc9d60848648e249f877fa6048c414b04d9`
- Tarball package identity: `suntory-theme@6.17.0`, `engines.node >=24.0.0`, `packageManager pnpm@12.23.0`.
- Extracted consumer identity: `site/node_modules/suntory-theme/package.json` is byte-identical to the tarball's `package/package.json`.
- Packed output: `/tmp/suntory-154-r8-stage/r8-packed.HqVuokeQ/site/dist` (genuine consumer output; repo `dist/` has no site sitemap).
- Log: `/tmp/suntory-154-r8-stage/positive.log`

## Negative controls

Both controls used disposable copies of the packed consumer output and the unchanged test file `scripts/r8-publication.test.mjs`.

### Wrong canonical (R8.3)

```bash
cp -a /tmp/suntory-154-r8-stage/r8-packed.HqVuokeQ/site/dist \
  /tmp/suntory-154-r8-stage/control-wrong-canonical/dist
sed -i 's#href="https://example.test/blog/fr/posts/bonjour/"#href="https://example.test/blog/posts/bonjour/"#' \
  /tmp/suntory-154-r8-stage/control-wrong-canonical/dist/fr/posts/bonjour/index.html
R8_PACKED_DIST=/tmp/suntory-154-r8-stage/control-wrong-canonical/dist \
  node --test scripts/r8-publication.test.mjs
```

- Exit: `1`
- Tests: 5 passed, 1 failed (R8.3), 0 skipped, 0 cancelled.
- Observed assertion: actual `https://example.test/blog/posts/bonjour/`, expected `https://example.test/blog/fr/posts/bonjour/`.
- Log: `/tmp/suntory-154-r8-stage/wrong-canonical.log`

### Foreign URN (R8.1)

```bash
cp -a /tmp/suntory-154-r8-stage/r8-packed.HqVuokeQ/site/dist \
  /tmp/suntory-154-r8-stage/control-foreign-urn/dist
sed -i 's#urn:post:hello%3Aworld:fr#urn:post:hello%3Aworld:en#' \
  /tmp/suntory-154-r8-stage/control-foreign-urn/dist/fr/rss.xml
R8_PACKED_DIST=/tmp/suntory-154-r8-stage/control-foreign-urn/dist \
  node --test scripts/r8-publication.test.mjs
```

- Exit: `1`
- Tests: 5 passed, 1 failed (R8.1), 0 skipped, 0 cancelled.
- Observed assertion: actual `['urn:post:hello%3Aworld:en']`, expected `['urn:post:hello%3Aworld:fr']`.
- Log: `/tmp/suntory-154-r8-stage/foreign-urn.log`

## Gaps and limitations

- This is pre-cutover local evidence for candidate `ce382607` only. No remote/Actions run, step-level conclusion, run attempt, or integrated dev revision was produced or claimed.
- Skipped-step, wrong-revision, synthetic-as-integrated, and root-only rejection are not separately proven by this local run. They require trusted CI/integration receipts and task 6.1 re-verification; `scripts/r8-packed-test.sh` has no CI identity or attempt verifier.
- R8.5 determinism/`R8_COMPARE`, wall-clock/doubled-prefix controls, root builds, Playwright, and unrelated suites were not run. They are outside task 5.4 scope (R8.5 controls belong to 5.5).
- No contract activation, CI cutover, commit, remote action, or task-checkbox update was performed.
- Non-fatal build warnings were observed for the empty starter projects collection, missing OG image assets/fallback font families, and a `:global` CSS warning; none caused an R8 assertion failure.
- Concurrent edits appeared in docs/OpenSpec paths after the packed build completed (mtimes starting 09:12:58 +0800). They were not made or modified by this task and are excluded from this evidence; the worktree HEAD remained `ce382607`.
- The exact negative `node --test` commands were run outside the restricted sandbox so default process isolation reported the intended assertions. Sandboxed execution collapsed failures to a file-level `test failed` without the specific R8 diagnostics; no tests or assertions were skipped or suppressed.
