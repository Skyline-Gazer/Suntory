# WP #154 task 4.2 — pagination eligible-card reviewer gap

## Scope and identity

- Work package: `#154` / `simplify-decouple-ci`, task 4.2, group `free-deepseek`.
- Authorized product test file: `src/components/features/NoindexAmendmentConformance.spec.ts`.
- Runtime: Node `v24.22.3`, pnpm `12.23.0`, Playwright `1.65.2`.
- No commits, workflow edits, product changes beyond the authorized spec, rebuilds, or suite runs.
- The worktree was initially at `f8dd11bee79f8a2a87aec9aca1fedb129d07343e`. Concurrent work advanced it to `97991e5a19c598dbcaaf522f3ca8cbb19ea88d4c` during this task. Unrelated modified files from other work were left untouched. This task's only worktree change is the authorized spec.

## Change summary

- Kept the existing aggregate pagination controls (`PUBLIC_CONTROL_SLUG` and `NOINDEX_SLUG`) intact.
- Required at least one numbered pagination page via `numberedPaginationDistPaths()` and `expect(numberedPages.length, "numbered pages").toBeGreaterThan(0)`.
- For each numbered page, retained the HTTP `ok` and `> 500`-character checks and added `expectEligibleActualPostCard(page, ...)`.
- Eligible actual post card: an `a.post-card-title` with non-empty text whose local `href` matches `/posts/<slug>/` (or an optional locale-prefixed post route), whose target `dist/<path>/index.html` exists, and whose slug is not a hidden fixture.
- Excluded hidden fixtures: `wp10-fixture-draft`, `wp10-fixture-unlisted`, `wp12-fixture-draft-noindex`, `wp12-fixture-unlisted-noindex`, `wp-i4a-future-scheduled`.
- Preserved all test declaration line numbers:
  - outcome 3: `:96:2`
  - outcome 4: `:141:2`
  - outcome 5: `:165:2`
  - outcome 6a: `:175:2`
  - outcome 6b: `:191:2`
  - Pagefind supplement: `:218:2`
- Spec SHA-256 before edit: `e417cbdfa51de6c91f3f2b3ccdac74d2aeb76341346cddaf9572f0c0938f80e4`.
- Final spec SHA-256: `faf4c7762c0d56a1f28093a0d5de912644cd4b480cd83db16fa22fff7f61e5fe`.
- `./node_modules/.bin/biome check src/components/features/NoindexAmendmentConformance.spec.ts` exited 0. The only note was the pre-existing config schema version info (`2.6.3` vs CLI `2.6.9`). `git diff --check` was clean.

## Isolated fixtures

The original `/tmp/s154-browser/site/dist` was copied into two separate isolated site roots:

- `/tmp/s154-pagination/unchanged/site/dist`
- `/tmp/s154-pagination/padded/site/dist`

The original dist and the unchanged copy both have manifest SHA-256 `4bd2cf27f53ea856470b79a5fee014cdf39fea59d320db0d3b2151a82bb8aee4` (319 files). The original remained unchanged after all runs.

The padded negative fixture replaced the inner contents of `#post-list-container` in `2/index.html` with a padding block of more than 500 characters. Pagination controls and the rest of the page remain present. It contains zero `a.post-card-title` anchors.

- Original `2/index.html` SHA-256: `f80dc49d6754eaadbe82c7a892cd6c3689d4f47960207479a466248f5fced36f`.
- Padded `2/index.html` SHA-256: `d36e9a892631c5d1ce2aef74557b93568b04f64a7e4629b2fd1de022de98a2d1`.
- Padded dist manifest SHA-256: `786676598ee4637c799706eba785bba9d36ffbe8884f46d320619b96b9779a86`.

## Isolated harness notes

- Existing Chromium was used through `SUNTORY_PLAYWRIGHT_MODE=qualifying`, which selects `channel: "chromium"`, one worker, and zero retries.
- The copied isolated sites use the existing dependency tree. Only their copied `playwright.config.ts` web server command was changed from `pnpm preview` to `./node_modules/.bin/astro preview`, because `pnpm preview` attempted a dependency verification install and hit the read-only store lock. The original `/tmp/s154-browser/site/playwright.config.ts` was not changed.
- Playwright runs used scoped escalation for the local preview server bind (`listen EPERM` in the sandbox) and Chromium launch. The initial sandboxed harness failure is preserved at `/tmp/s154-pagination/logs/old-padded-sandbox-error.log` (SHA-256 `39972a72dff0d728110d581ae471d57c5448aec843a34524fadab46d24a94310`).

## TDD outcomes

Every run used the single test file with `--project=features --grep "outcome 3:"`, so only the outcome-3 assertion executed.

### 1. Old logic does not reject the padded negative

Command:

```bash
cd /tmp/s154-pagination/padded/site
CI=1 SUNTORY_PLAYWRIGHT_MODE=qualifying TMPDIR=/tmp/s154-pagination/tmp \
  ./node_modules/.bin/playwright test \
  src/components/features/NoindexAmendmentConformance.spec.ts \
  --project=features --grep "outcome 3:" --reporter=list \
  --output=/tmp/s154-pagination/test-results-old-padded
```

- Exit: **0**.
- Result: 1 passed at `src/components/features/NoindexAmendmentConformance.spec.ts:96:2`.
- Log: `/tmp/s154-pagination/logs/old-padded.log`, SHA-256 `2467748dceacb3b6b421df6bf81101b2349b9c062dbf5a2a3529d22f5c7c672d`.
- This proves the old logic accepted a padded `2/index.html` with no post cards.

### 2. Revised outcome 3 rejects the intended negative

The same command was run against `/tmp/s154-pagination/padded/site` with the final revised spec, using output directory `/tmp/s154-pagination/test-results-final-padded`.

- Exit: **1**.
- Exact diagnostic:

```text
Error: page /2/ eligible actual post card

expect(received).toBeGreaterThan(expected)

Expected: > 0
Received:   0
```

- Failure site: `expectEligibleActualPostCard` at spec line 274, called from the outcome-3 test at line 137. Test ID remains `src/components/features/NoindexAmendmentConformance.spec.ts:96:2`.
- Log: `/tmp/s154-pagination/logs/final-padded.log`, SHA-256 `36d496a5f54ba89b39221249ad44e7c97516e0e44b36313c29eea86e109fd427`.
- Cause: the padded `2/index.html` intentionally contains zero `a.post-card-title` anchors. This is the intended negative rejection, not a product defect.

### 3. Revised outcome 3 passes the unchanged output

The same command was run against `/tmp/s154-pagination/unchanged/site` with the final revised spec, using output directory `/tmp/s154-pagination/test-results-final-unchanged`.

- Exit: **0**.
- Result: 1 passed at `src/components/features/NoindexAmendmentConformance.spec.ts:96:2`.
- Log: `/tmp/s154-pagination/logs/final-unchanged.log`, SHA-256 `4c585d5c1dfc2467b7a1c433923032b445774d1a88a6dd6ff8b25dbf0b4fd0eb`.
- The unchanged `2/index.html` contains six eligible post cards, all linking to existing built post pages and none in the hidden fixture set: `wp-i4a-past-listed`, `markdown-extended`, `markdown-mermaid`, `markdown-plantuml`, `markdown-tutorial`, and `video`.

Before the Biome formatting-only adjustment, the revised spec was also executed against both fixtures and produced the same outcomes. The final bytes were rerun after formatting so the recorded outcomes match the final file SHA-256.

## Integrity and limitations

- Original dist and unchanged copy manifests remained `4bd2cf27f53ea856470b79a5fee014cdf39fea59d320db0d3b2151a82bb8aee4` after all runs.
- Padded dist manifest remained `786676598ee4637c799706eba785bba9d36ffbe8884f46d320619b96b9779a86` after all runs.
- No preview server remained listening on port 4336.
- Only the outcome-3 assertion was executed. The rest of the suite, other R12 outcomes, and unrelated browser tests were not replayed.
- Hidden-fixture exclusion is an explicit set covering the committed hidden fixtures. If additional hidden fixtures are added later, that set must be extended or replaced with build-derived metadata.
