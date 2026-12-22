# CI

本仓库使用单一工作流 [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)，在 `main` / `dev` 的 `push` 和 `pull_request` 上并行运行 3 个独立任务：

## 工作流任务

| 任务 | 内容 |
| --- | --- |
| `quality` | `biome ci ./src ./scripts`（代码格式与 lint 检查） |
| `check`（`Astro Check for Node.js 24`） | `pnpm check`（`astro check`）、`pnpm type-check`、`pnpm check:links`、`pnpm build:package`、`pnpm test:security` |
| `build`（`Astro Build for Node.js 24`） | 单次 `pnpm build`（含 `.astro` 缓存）+ Playwright E2E（`pnpm test:e2e`，含浏览器缓存与并行 worker） |

## 设计原则

- **单一版本源**：Node.js 版本统一由仓库根目录的 [`.node-version`](../.node-version) 声明（CI 通过 `node-version-file` 读取）；pnpm 版本由 [`package.json`](../package.json) 的 `packageManager` 字段自动提供。
- **可升级**：GitHub Actions 使用主版本标签（如 `@v7`、`@v6`、`@v2`），不依赖不可变证据或 SHA 锁定。
- **缓存与并行**：三个任务并行启动，互不阻塞；缓存 pnpm store、Astro 构建元数据与 Playwright Chromium（按已安装的 `@playwright/test` 版本自动滚动 key）；非主分支 PR 推送新提交时自动取消旧运行。
- **按需本地检查**：耗时的消费者联网安装测试（`SUNTORY_R9_CONSUMER_E2E=1`、`SUNTORY_DEP_COMPAT_E2E=1`）和发布前核验（`pnpm check:release-readiness`、`node scripts/check-asset-provenance.mjs`）不在日常 CI 中阻断运行，需要时在本地按需执行。

本地常用命令：

```bash
pnpm lint:ci
pnpm check
pnpm type-check
pnpm check:links
pnpm build
pnpm test:e2e
```
