# CI

`.github/workflows/` 三个工作流（上游继承，未改动）：

## 工作流矩阵

| 工作流 | 触发 | 内容 |
| --- | --- | --- |
| `build.yml` | push / PR → `master` | Node 22/24 矩阵；`pnpm astro check`；`pnpm astro build`；Node 22 任务跑 `pnpm test:code-groups`（Playwright） |
| `biome.yml` | push / PR → `master` | `biome ci ./src --reporter=github`（biomejs action，SHA 锁定 v2.7.1） |
| `deploy.yml` | push → `master` + 手动 | GitHub Pages 部署；**仓库守卫 `github.repository == 'CuteLeaf/Firefly'`** |

## 当前触发状态（如实记录）

三个工作流的触发分支都写死 `master`，而本仓库默认分支是 `main`——**因此在本仓库 CI 目前不会自动运行**。这是基线的已知状态：触发条件改造（改指 `main`、仓库守卫调整）由 issue #7（Engineering Cleanup & Product Acceptance）处理，本阶段不改工作流文件。

在 CI 生效前，PR 质量依赖本地验证矩阵（[`../rules/quality.md`](../rules/quality.md)）：`pnpm check`、`pnpm type-check`、`pnpm exec biome ci ./src`、`pnpm build`，按改动类型选跑。

## 测试

- 唯一测试套件：`pnpm test:code-groups`（Playwright，服务生产构建于端口 4336，需先 `pnpm exec playwright install chromium`）。
- 无单元测试框架；`src/components/features/CodeGroupManager.spec.ts` 由该 Playwright 套件消费。
- 本地跑 build.yml 等价验证：`pnpm astro check && pnpm astro build && pnpm test:code-groups`（`test:code-groups` 在 CI 中仅 Node 22 作业执行）。
