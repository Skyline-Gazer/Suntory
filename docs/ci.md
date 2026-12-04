# CI

`.github/workflows/` 五个工作流（上游继承；本仓库仅调整 `build.yml` / `biome.yml` 的触发分支）：

## 工作流矩阵

| 工作流 | 触发 | 内容 |
| --- | --- | --- |
| `build.yml` | push / PR → `main` / `dev` | Node 22/24 矩阵；`pnpm astro check`；Node 22 任务跑 `pnpm check:links`、`pnpm astro build`、`pnpm test:code-groups`（Playwright） |
| `biome.yml` | push / PR → `main` / `dev` | `biome ci ./src` 与 `biome ci ./scripts` 分两步只读检查（biomejs action，SHA 锁定 v2.7.1） |
| `deploy.yml` | push → `master` + 手动 | GitHub Pages 部署；仓库守卫 `github.repository == 'CuteLeaf/Firefly'` 使其在本仓库恒为跳过 |

| `review-closure-qualification.yml` | PR → `dev` / `main` | 隔离 fixture 测试；不发布合并状态 |
| `review-closure-observation.yml` | 受保护基线 PR target、PR 评论及手动触发 | 仅检出受保护 dev 的只读影子观察；不授权合并 |

## 触发状态

`build.yml` / `biome.yml` 的触发分支由上游的 `master` 改为 `main` 和 `dev`（当前默认分支 `dev`），push 与 PR 都会实际运行。`deploy.yml` 保持上游原样：仓库守卫使它只在上游仓库执行，本仓库不会真实部署，也不产生每次推送的跳过记录。

本地验证矩阵见 [`../rules/quality.md`](../rules/quality.md)：`pnpm check`、`pnpm type-check`、`pnpm exec biome ci ./src ./scripts`、`pnpm check:links`、`pnpm build`，按改动类型选跑。

## 测试

- 测试套件：`pnpm test:code-groups`（Playwright，服务生产构建于端口 4336，需先 `pnpm exec playwright install chromium`）；`pnpm test:links`（Node 内置 test runner，覆盖链接检查器的回归用例）。
- `src/components/features/CodeGroupManager.spec.ts` 由 Playwright 套件消费。
- 本地跑 build.yml 等价验证：`pnpm astro check && pnpm check:links && pnpm astro build && pnpm test:code-groups`（`test:code-groups` 在 CI 中仅 Node 22 作业执行）。

## Review Closure 资格验证

新增 `review-closure-qualification.yml`：PR → `dev` / `main`，运行 Node 内置测试。独立 `review-closure-observation.yml` 在可信基线上只读收集审查证据，输出仅供参考，不写入合并状态，也不授权合并；审查和检查变更的完整可信触发仍待资格验证。安全合同及尚未满足的生产门禁见 [Review Closure 资格候选](../.github/review-closure/README.md)。
