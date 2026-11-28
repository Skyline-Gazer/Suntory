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

[Readback commands](commands/stage-zero-merge-checks.md) identify the separate PR and push workflows.

## Stage 0 push workflow (`e2c893a5`) — re-attributed 2026-11-28

Run `46118365681` below is the Stage 0 **push** run on `e2c893a5`, not the final baseline head. Consumer verification of `main @ 11b78c14` is [run 46133955695](https://github.com/markd3ng/Suntory/actions/runs/46133955695) (17/17 jobs green, Shirones full package validation included); see `docs/analysis/2026-11-28-baseline-remediation-report.md` and the Owner correction comment on Suntory issue #1.

**VERIFIED_RUNTIME.** [Diagnostics and tests](https://github.com/markd3ng/Suntory/actions/runs/46118365681/job/140897151419) ran on the merge commit. Astro checked 305 files with 0 errors, 0 warnings, and 1 existing hint. The standalone declaration check ran immediately after Astro and accepted the four documented `TS9013` diagnostics only. Svelte diagnostics recorded 0 errors and 100 warnings in 42 files. Both manifest checks succeeded. The Node runner reported 838 passed, 0 failed, 0 cancelled, and 0 skipped across 35 suites.

GitHub marked the [push workflow](https://github.com/markd3ng/Suntory/actions/runs/46118365681) successful on `e2c893a51c12646be4012ddd1b78bfde1884a6c4`. The Node 26.13.0 build and Windows path regressions passed. The two aggregate regression jobs verified their respective results.

**VERIFIED_RUNTIME.** The four Chromium style shards selected 451 tests, with 442 passed and 9 skipped. The four comment fixtures selected 190 tests, with 130 passed and 60 skipped. [Per-job execution counts](metrics/stage-zero-main-tests.tsv) include job IDs. Fixture-specific workflow steps outside each matrix row were conditionally skipped. The visual spec's 12 tests are represented by local discovery only.

**VERIFIED_RUNTIME.** [Full package validation](https://github.com/markd3ng/Suntory/actions/runs/46118365681/job/140897151467) completed `pnpm all` using pipeline pin `4291a59d63b3aa3e4b9a5e954c9b518598573724`. The validator packed a 742-file tarball and ran the package consumer checks. The override test reported all coverage assertions passed.

F-31, F-32, and F-33 are `FIXED` in Suntory. Upstream contribution status is tracked separately in [#15](https://github.com/markd3ng/Suntory/issues/15). Batch E's remaining findings are dispositioned in the batch round below; the deferral mass awaits Owner acceptance.

## Batch A–D remediation (Issues #10–#14)

**VERIFIED_RUNTIME** where a command is named; **VERIFIED_RUNTIME (CI)** where only the merged workflow run is cited. Eight further PRs merged after Stage 0. Every head below passed all 17 rollup checks (the automated review included) on that exact head, with zero unresolved review threads; each merge used `--match-head-commit` with the full head SHA.

| Finding(s) | Issue | PR | Head | Merge commit |
| --- | --- | --- | --- | --- |
| F-38 | #9 | [#17](https://github.com/markd3ng/Suntory/pull/17) | `122d05cdf2` | `5ff645321967057f941450ba34af58b4e7fefca0` |
| F-55, F-56, F-99 | #9 | [#18](https://github.com/markd3ng/Suntory/pull/18) | `7af69d8d33` | `e3b7693f40f9e46876de6b4a5a7a19c4dfdc3169` |
| F-97 | #9 | [#19](https://github.com/markd3ng/Suntory/pull/19) | `96f7604cfd` | `a0b8d1db03a38eb0baae9febd0aafab2aa0c51de` |
| F-63 | #9 | [#20](https://github.com/markd3ng/Suntory/pull/20) | `a788e51bba` | `ba49caa662c37be07d718b6f1668b2c5da7e07f1` |
| F-98 | #9 | [#21](https://github.com/markd3ng/Suntory/pull/21) | `35e75421fe` | `bda2de2fc413135b749e02c1848c23955ec2bddb` |
| F-23 | #9 | [#22](https://github.com/markd3ng/Suntory/pull/22) | `b8c698f850` | `d4d90ed7f8458dd14a909a2ba63f6f8a1a0005b0` |
| F-95 | #9 | [#23](https://github.com/markd3ng/Suntory/pull/23) | `62807028c3` | `11b78c149c8677d3b83ca0658edae8ffd440d2e1` |
| F-21 | #9 | [#24](https://github.com/markd3ng/Suntory/pull/24) | `5ca5776400` | `61eb570b0a19dac8db1ad4987f38cb18935ec643` |

The nine findings above are the fixes; they sit in Issue #9 because that batch held the Stage 0 and script-family findings. The other 121 findings in Issues #10–#14 are dispositioned without a code change; [§E of the report](../../analysis/2026-11-28-baseline-remediation-report.md#e-complete-disposition-register) carries the register and `verdicts/` the per-finding re-read records.

Per-fix commands and counts are in [§C of the report](../../analysis/2026-11-28-baseline-remediation-report.md#c-verification-evidence); the exact PR-gate readback is in [commands/final-state-checks.md](commands/final-state-checks.md).

## Final `main` state

**VERIFIED_RUNTIME.** CI evidence for the final head is [run 46133955695](https://github.com/markd3ng/Suntory/actions/runs/46133955695) — push workflow on `main` at `11b78c149c8677d3b83ca0658edae8ffd440d2e1`, all 17 jobs successful, including **Shirones full package validation** (`pnpm all`, tarball install and package-consumer checks) on that exact SHA. Local re-verification of the static set in a detached worktree at the same SHA:

| Check | Command | Result |
| --- | --- | --- |
| Astro check | `pnpm exec astro check` | 306 files, 0 errors, 0 warnings, 1 hint; exit 0 |
| Node tests | `node --test tests/*.test.mjs` | 581 pass, 0 fail, 0 skipped, 21 suites; exit 0 |
| Type check | `pnpm type-check` | no errors beyond the documented `TS9013` exception; exit 0 |
| Biome `src` | `./node_modules/.bin/biome ci ./src` | exit 0, 3 pre-existing warnings |

Raw output: [logs/post-merge-astro-check.log](logs/post-merge-astro-check.log), [logs/post-merge-node-tests.log](logs/post-merge-node-tests.log), [logs/post-merge-type-check.log](logs/post-merge-type-check.log). Status table: [metrics/final-state-checks.tsv](metrics/final-state-checks.tsv). Node tests rose from 546 at the audit baseline to 581: the seven fixed findings added regression tests for F-38, F-55/56/99, F-23, F-21, F-97, F-95, and F-98.

The merge workflow of every batch PR also ran the full `shirones` package validation pipeline and the browser suites on its own head; this round did not reproduce those locally, so their authority is the CI run, not this log set.
