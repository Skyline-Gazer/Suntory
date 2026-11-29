# 工程技术债台账（Round 2 收口登记，2026-11-29）

> 口径：登记 ≠ 修复。以下各项在 Suntory main（`759853f8`）仍然成立；解除前不得在任何报告中描述为已修复。
> 实证均在 `git show 759853f8:<path>` 复核。

| ID | 事项 | 证据（main HEAD） | 现行有效口径 / 处置 |
|----|------|--------------------|----------------------|
| TD-1 | `tests/content` 并行测试竞态：glob 并行时状态面互踩，结果不稳定 | 需并行参数即复现 | **串行口径有效**：`vitest run tests/content --test-concurrency=1`；CI 已固定串行，`docs/content-separation/README.md` 已注明（`759853f8`）。本轮不修复 |
| TD-2 | F-20 src 部分未落地（#30 标 DEFERRED_TO_SIBLING，无 PR 承接） | `src/components/organisms/Search.svelte` 127/133/139 仍存 3 处 pagefind 调试 `console.log`；`molecules/ButtonTag.astro`、`system/GlobalStyles.astro` 死组件未删 | 死代码清理待安排；`src/integration/cli.mjs` 的 `ensureAstroConfig` 分支已随 #30 删除（grep=0），不在此债内 |
| TD-3 | F-88 src 部分未落地：`src/styles/markdown-extend.styl` 仍存在（GlobalStyles.astro 内联） | 文件在 `759853f8` 存在 | docs 部分已修（#30）；styl 内联债保留 |
| TD-4 | F-90 未落地：`siteConfig.favicon` 仍为单条 `/logo/icon.webp`，PNG 多尺寸集未启用 | `src/config/siteConfig.ts` 124-127 | DEFERRED_TO_SIBLING 无承接方；favicon 集属配置决策，与 TD-2 死代码清理同域，一并待安排 |
| TD-5 | F-104 Actions 版本治理（SHA pin / dependabot）待 Owner 外部依赖策略 | `.github/workflows` 现状见 outcomes/13.md 登记行 | 见 closure-record §3；无新任务，待 Owner 决策后归入相应流 |
| TD-6 | Shirone 上游 7 个 PR（#201–#207）未合并，回流悬置 | shirone/main 仍 `2a91f325` | 归口 Issue #15 持续追踪，不阻塞 Suntory（closure-record §6） |
