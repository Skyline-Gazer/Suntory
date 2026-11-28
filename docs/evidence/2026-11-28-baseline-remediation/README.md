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
