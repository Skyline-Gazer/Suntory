# Baseline remediation — Stage 0 evidence

- **Baseline:** `923da07e4b897c3b0040c3647809bf9b6f302f09`
- **Validation target:** the four-file change committed as `b102d8dbfd090492790768dabd9f4d11d354af74`. Local checks ran before the commit against those files.
- **Date:** 2026-11-28 (Asia/Shanghai)
- **Environment:** Linux x64, Node 26.13.0, pnpm 11.28.2, Astro 7.4.13, TypeScript 6.0.3, Playwright 1.65.1. Frozen lockfile install. Astro and Node checks ran serially in an isolated worktree.
- **Tracking:** [Batch E #13](https://github.com/markd3ng/Suntory/issues/13) · [Stage 0 PR #16](https://github.com/markd3ng/Suntory/pull/16)

| Findings | Local evidence | Label |
| --- | --- | --- |
| F-31 | `pnpm type-check` regenerated both Astro declaration files from an absent state. Exit 0 with four documented `TS9013` exceptions. | VERIFIED_RUNTIME |
| F-32 | Astro diagnostics followed by the standalone declaration checker passed. An isolated control produced `TS9013` outside the allowlisted path and exited 1. The workflow step blocks on that exit status. | VERIFIED_RUNTIME (local commands), VERIFIED_STATIC (workflow step) |
| F-33 | Unfiltered Playwright discovery listed 517 tests in 69 browser specs without Node test output. The four style shards, four comment matrix commands, and visual spec each selected tests. | VERIFIED_RUNTIME (discovery) |

Run the [checks](commands/stage-zero-checks.md) and compare [exit statuses and counts](metrics/stage-zero-checks.tsv) and the [diagnostic excerpts](logs/stage-zero-diagnostics.log). The first declaration-control fixture emitted no diagnostic and did not test the intended failure path. The replacement fixture tested the same `TS9013` code in an unrelated file. Local Playwright results establish selection. Browser execution and remote CI and review gates require their own evidence on the PR.

## Merge verification

[PR #16](https://github.com/markd3ng/Suntory/pull/16) merged into `main` at `2026-11-28T06:49:12Z` with GitHub's merge method and a head-SHA guard. At merge time the PR was clean and mergeable. Its four changed files were `.github/workflows/ci.yml`, `docs/ci-and-node-tests.md`, `package.json`, and `playwright.config.ts`.

| Record | Verified result |
| --- | --- |
| Base at merge | `923da07e4b897c3b0040c3647809bf9b6f302f09` |
| Reviewed PR head | `b102d8dbfd090492790768dabd9f4d11d354af74` |
| Result on `main` | [`e2c893a51c12646be4012ddd1b78bfde1884a6c4`](https://github.com/markd3ng/Suntory/commit/e2c893a51c12646be4012ddd1b78bfde1884a6c4), with the base and reviewed head as parents in that order |
| Tree identity | The PR head and merge commit both reference `b9f0868792a3ba3e57f5be7071fe66df88a19938` |
| PR checks | [Run 46117487167](https://github.com/markd3ng/Suntory/actions/runs/46117487167) succeeded. All 17 PR rollup checks passed |
| Review | CodeRabbit recorded the reviewed head as both source and covered commit. Its completed review raised no actionable comments. The paginated GitHub thread query returned no threads. [Review conversation](https://github.com/markd3ng/Suntory/pull/16#issuecomment-7235420232) |

[Readback commands](commands/stage-zero-merge-checks.md) identify the separate PR and merged `main` workflows.

## Merged `main` workflow

**VERIFIED_RUNTIME.** [Diagnostics and tests](https://github.com/markd3ng/Suntory/actions/runs/46118365681/job/140897151419) ran on the merge commit. Astro checked 305 files with 0 errors, 0 warnings, and 1 existing hint. The standalone declaration check ran immediately after Astro and accepted the four documented `TS9013` diagnostics only. Svelte diagnostics recorded 0 errors and 100 warnings in 42 files. Both manifest checks succeeded. The Node runner reported 838 passed, 0 failed, 0 cancelled, and 0 skipped across 35 suites.

GitHub marked the [push workflow](https://github.com/markd3ng/Suntory/actions/runs/46118365681) successful on `e2c893a51c12646be4012ddd1b78bfde1884a6c4`. The Node 26.13.0 build and Windows path regressions passed. The two aggregate regression jobs verified their respective results.

**VERIFIED_RUNTIME.** The four Chromium style shards selected 451 tests, with 442 passed and 9 skipped. The four comment fixtures selected 190 tests, with 130 passed and 60 skipped. [Per-job execution counts](metrics/stage-zero-main-tests.tsv) include job IDs. Fixture-specific workflow steps outside each matrix row were conditionally skipped. The visual spec's 12 tests are represented by local discovery only.

**VERIFIED_RUNTIME.** [Full package validation](https://github.com/markd3ng/Suntory/actions/runs/46118365681/job/140897151467) completed `pnpm all` using pipeline pin `4291a59d63b3aa3e4b9a5e954c9b518598573724`. The validator packed a 742-file tarball and ran the package consumer checks. The override test reported all coverage assertions passed.

F-31, F-32, and F-33 are `FIXED` in Suntory. Upstream contribution status is tracked separately in [#15](https://github.com/markd3ng/Suntory/issues/15). Batch E remains open for its other findings.
