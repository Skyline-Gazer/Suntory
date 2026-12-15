# CI

`.github/workflows/` 三个工作流（上游继承；本仓库仅调整 `build.yml` / `biome.yml` 的触发分支）：

## 工作流矩阵

| 工作流 | 触发 | 内容 |
| --- | --- | --- |
| `build.yml` | push / PR → `main` 或 `dev` | 仅使用 Node.js 24.x（最低 24.0.0）；`pnpm astro check`；Node 24 任务跑 类型检查、文档链接检查、安全回归、生产构建后的 Playwright 全套件，以及适用的 L5 包测试与子路径构建 |
| `biome.yml` | push / PR → `main` 或 `dev` | `biome ci ./src` 与 `biome ci ./scripts` 分两步只读检查（biomejs action，SHA 锁定 v2.7.1） |
| `deploy.yml` | push → `master` + 手动 | GitHub Pages 部署；仓库守卫 `github.repository == 'CuteLeaf/Firefly'` 使其在本仓库恒为跳过 |

## 触发状态

`build.yml` / `biome.yml` 的触发分支由上游的 `master` 改为本仓库默认分支 `main`（issue #7），push 与 PR 都会实际运行。`deploy.yml` 保持上游原样：仓库守卫使它只在上游仓库执行，本仓库不会真实部署，也不产生每次推送的跳过记录。

本地验证矩阵见 [`../rules/quality.md`](../rules/quality.md)：`pnpm check`、`pnpm type-check`、`pnpm exec biome ci ./src ./scripts`、`pnpm check:links`、`pnpm build`，按改动类型选跑。

## 测试

- 测试套件：`pnpm test:code-groups`（Playwright，服务生产构建于端口 4336，需先 `pnpm exec playwright install chromium`）；`pnpm test:links`（Node 内置 test runner，覆盖链接检查器的回归用例）。
- `src/components/features/CodeGroupManager.spec.ts` 由 Playwright 套件消费。
- Node 24 的 Playwright 套件复用根路径生产构建，覆盖代码块、文章发布范围与旧加密示例的 404 响应、阅读流程、可访问性和禁用状态。阅读流程通过页面实际链接导航，负向测试移除归档链接后必须检测到缺失。
- L5 包对应的 Node 测试在根路径 Playwright 完成后依次执行，避免子路径测试覆盖预览所用的 `dist/`。单包候选缺少尚未集成的实现时记录不适用，检测到包实现变更但缺少测试文件时 CI 失败。WP-04 存在时，另行清空输出并运行 `BASE_URL=/blog/ pnpm build`。
- WP-L5-R9（`docs/wp-l5-r9-contract.md`）在 Node 24 矩阵上追加 `scripts/package-boundary.test.mjs`、`scripts/content-publication-consistency.test.mjs` 与 `scripts/content-identity.test.mjs`（含适用性守卫）。本地复现消费者契约：`pnpm test:package-boundary`、`pnpm test:content-publication`、`pnpm test:consumer-contract`（后者在官方 npm registry 上对干净目录执行真实 npm/pnpm 安装与升级/回滚）。
- WP-L5-DEP-COMPAT（`docs/wp-l5-dep-compat-contract-v3.md`）在同一 `run_package_tests` 形状下追加 `scripts/wp-l5-dep-compat.test.mjs`（含适用性守卫）。静态审计与 NC-1..NC-3 单元断言本地可跑；严格消费者、双 base path 与 MDX 渲染断言在 CI 或 `SUNTORY_DEP_COMPAT_E2E=1` 下执行。
