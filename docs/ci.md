# CI

本仓库维护两个职责分离的 GitHub Actions 工作流：

## 1. 日常 CI（[`.github/workflows/ci.yml`](../.github/workflows/ci.yml)）

触发：`push` / `pull_request` → `main` 或 `dev`，3 个任务并行执行：

| 任务 | 内容 |
| --- | --- |
| `quality` | `biome ci ./src ./scripts`（代码格式与 lint 检查） |
| `check`（`Astro Check for Node.js 24`） | `pnpm check`（`astro check`）、`pnpm type-check`、`pnpm check:links`、`pnpm build:package`、`pnpm test:security` |
| `build`（`Astro Build for Node.js 24`） | 单次 `pnpm build`（含 `.astro` 缓存）+ Playwright E2E（`pnpm test:e2e`，含浏览器缓存与并行 worker） |

## 2. 发行资格验证（[`.github/workflows/release.yml`](../.github/workflows/release.yml)）

触发：仅 `workflow_dispatch` 手动触发，只读权限（`contents: read`），不包含任何自动发布、打 tag 或部署步骤。

| 任务 | 内容 |
| --- | --- |
| `release-boundaries` | npm/starter 制品边界、safe-path 一致性、兼容矩阵（#21）、release-readiness JSON、资产 provenance（含未记录资产负向用例）、R8/R9 产物与 `/blog/` 子路径及打包多语断言 |
| `r9-consumer`（`npm` / `pnpm` 并行矩阵） | 真实官方 npm registry 洁净安装、`/` 与 `/blog/` 构建、基于历史基线的升级/回滚用户数据保护与 peer 负向用例 |
| `dep-compat`（`npm` / `pnpm` 并行矩阵） | 动态 peer 依赖兼容证明、P-13/P-14/P-15 负向用例、严格 peer 模式下的 `npm`/`pnpm` 消费者安装与 MDX 渲染验证 |
| `release-qualification-gate` | 汇聚上述全部任务结果的只读门禁（任一任务失败或跳过即阻断，防止 P-15 绕过） |

## 设计原则

- **单一版本源**：Node.js 版本统一由仓库根目录的 [`.node-version`](../.node-version) 声明（CI 通过 `node-version-file` 读取，打包目标与兼容矩阵同样动态读取）；pnpm 版本由 [`package.json`](../package.json) 的 `packageManager` 字段自动提供。
- **供应链固定与业务去硬编码分离**：第三方 GitHub Actions 均按不可变完整 commit SHA 固定，并由 [`.github/dependabot.yml`](../.github/dependabot.yml) 每周自动维护升级；业务测试不硬编码当前候选的 lockfile digest 或当前依赖版本号，常规依赖升级无需手动修改 CI 或测试脚本。
- **缓存与并行**：任务并行启动，缓存 pnpm store、npm 缓存、Astro 元数据与 Playwright Chromium（按已安装的 `@playwright/test` 版本自动滚动 key）；日常 CI 在非受保护分支 PR 推送新提交时自动取消旧运行。

本地常用命令：

```bash
pnpm lint:ci
pnpm check
pnpm type-check
pnpm check:links
pnpm build
pnpm test:e2e
```
