# CI

本页说明 #154 草稿 PR 的候选工作流。正式切换仍待批准，当前分支保护和已生效的合同继续适用。

下列分流仅用于候选验证。R8 的执行频率和 R9 的受保护调用仍受现行合同约束。单独的资格作业通过后，仍需核对 R9 第 3 节要求的调用位置和适用条件。P-15 的限定授权只涉及依赖兼容性检查。

## 工作流矩阵

| 工作流 | 触发条件 | 检查内容 |
| --- | --- | --- |
| `build.yml` | 向 `main` 或 `dev` 推送、提交 PR，或手动指定目标提交 | Node.js 24.x（最低 24.0.0）上的范围判定、来源审计、Check 和 Build。手动运行还调用代码质量检查 |
| `biome.yml` | 同一组推送和 PR，或由工作流调用 | 以只读方式检查源码和脚本 |
| `asset-provenance.yml` | 同一组推送和 PR，或由工作流调用 | 核验资源来源 |
| `qualification.yml` | 仅由工作流调用 | 执行 I4C、I4D、子路径、LLMs 导出、R9 包边界与内容发布验证 |
| `deploy.yml` | 上游仓库推送到 `master` 或手动运行 | 仓库守卫将 Pages 部署限制在 `CuteLeaf/Firefly` |

## 触发状态

PR 使用基线提交中的范围判定脚本。基线缺少脚本时执行完整验证。查看 `scope` 日志确认分类原因和目标提交，再核对 Check 和 Build 的前置结果。

- `docs` 保留来源审计、代码质量、PlantUML、字体、隔离区、配置、附件、文档链接和安全回归检查。Check 和 Build 仍报告结果，并说明哪些步骤不适用。
- `routine` 还执行 Astro 和类型检查、一次根路径生产构建、产物断言与一次 Playwright 测试，预期 65 个用例。
- `qualifying` 增加资格工作流、适用的包测试、连续构建比较和预算遥测，预期 71 个浏览器用例。资格工作流失败时，Build 的前置检查会失败。

这两种浏览器模式共用同一份生产预览配置，使用一个工作进程，重试次数为零。执行前核验测试清单，执行后核验结果。用例数量和身份摘要见 [Playwright 报告校验脚本](../scripts/verify-playwright-report.mjs)。

完整验证中的首次生产构建提供演示站耗时。第二次清理输出后构建，用于比较确定性，单独记录耗时。按[性能基线](performance-baseline.md)的约定，CI 用首次耗时作为 `scale300BuildWallMs` 的代理值。实际 300 篇文章的测量需要单独的外部样本。

本地验证矩阵见 [`../rules/quality.md`](../rules/quality.md)：`pnpm check`、`pnpm type-check`、`pnpm exec biome ci ./src ./scripts`、`pnpm check:links`、`pnpm build`，按改动类型选跑。

## 测试

- 测试套件：`pnpm test:code-groups`（Playwright，服务生产构建于端口 4336，需先 `pnpm exec playwright install chromium`）；`pnpm test:links`（Node 内置 test runner，覆盖链接检查器的回归用例）。
- `src/components/features/CodeGroupManager.spec.ts` 由 Playwright 套件消费。
- Node 24 的 Playwright 套件复用根路径生产构建，覆盖代码块、文章发布范围与旧加密示例的 404 响应、阅读流程、可访问性和禁用状态。阅读流程通过页面实际链接导航，负向测试移除归档链接后必须检测到缺失。
- Build 校验 DEP-COMPAT 的 P-15 调用及适用条件。需要执行时，PR 在精确的头提交上运行测试并恢复原检出状态。缺少调用、绕过守卫或修改冻结步骤都会导致校验失败。
- [R9 消费者合同](wp-l5-r9-contract.md)的本地入口为 `pnpm test:package-boundary`、`pnpm test:content-publication` 和 `pnpm test:consumer-contract`。最后一项使用干净目录验证真实安装、升级和回滚。
- [DEP-COMPAT 合同](wp-l5-dep-compat-contract-v3.md)的静态检查和负向对照可在本地执行。以 `SUNTORY_DEP_COMPAT_E2E=1 pnpm test:wp-l5-dep-compat` 启用严格消费者安装、双路径构建与 MDX 验证。审查时分别核对安装证据、依赖图和渲染结果。
