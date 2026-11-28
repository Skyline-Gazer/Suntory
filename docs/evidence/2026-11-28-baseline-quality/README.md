# Evidence — Baseline Quality Audit

- **Created:** 2026-11-28
- **Project:** [Suntory Development #3](https://github.com/users/markd3ng/projects/3)
- **Source baseline:** `923da07e4b897c3b0040c3647809bf9b6f302f09`（`main` tip at audit time；完整 tree `37b6f93fbcab09a3c45902a210868667fa6bc3dc`，与已废弃的 `3f13ad7c…` 相同；产品源码等价基线 `2a91f325…`）
- **Verification tree:** 独立 worktree，detached at `923da07`，`pnpm install --frozen-lockfile` 后执行全部命令。产品工作树 `git status --short` 为空。
- **Related:** [Baseline quality audit](../../audits/2026-11-28-baseline-quality-audit.md)

## Environment

| 项 | 值 |
| --- | --- |
| OS | Linux 7.0.0-44-generic x86_64 |
| Node | v24.22.3 |
| pnpm | 11.28.2 |
| `engines.node` | `>=26.13.0`（**验证环境低于声明下限**，见审计报告「未检查」） |
| Google Chrome | 未安装（`which google-chrome` 无结果）；Playwright `channel: "chrome"` 因此无法启动 |

环境与 Node 版本原始记录：`commands/env.txt`。

## Command results

| # | Command | Exit | Result | Raw output |
| --- | --- | --- | --- | --- |
| 1 | `pnpm install --frozen-lockfile` | 0 | 依赖安装成功，16.8 s | 未单独留档（worktree 准备步骤） |
| 2 | `pnpm exec astro check` | 0 | 305 files，**0 errors / 0 warnings / 1 hint**（`document.execCommand`，`src/utils/emoji-input.ts:295`） | `commands/astro-check.log` |
| 3 | `pnpm type-check` | **1** | **10 errors**：`getCollection<"posts">` 泛型误用及其 any 级联，另 `llms*.txt.ts` 隐式 any | `commands/type-check.log` |
| 4 | `pnpm exec svelte-check --tsconfig ./tsconfig.json` | **1** | 1577 files，**10 errors / 100 warnings / 45 files with problems**；含 `<aside role="dialog">` a11y 警告 | `commands/svelte-check.log` |
| 5 | `pnpm exec biome ci ./src` | 0 | 462 files，3 warnings | `commands/biome.log` |
| 6 | `node --test "tests/**/*.test.mjs"` | 0 | **82 个测试文件**、**546 pass / 0 fail / 0 skipped**，18 suites，6.07 s | `commands/node-tests.log` |
| 7 | `pnpm check:manifest` | 0 | Atom / Markdown / skills / font schema 全部通过 | `commands/manifest.log` |
| 8 | `pnpm check:package-manifest` | 0 | 通过 | `commands/package-manifest.log` |
| 9 | `pnpm check:font-schema` | 0 | roles `body, cjk, mono, mono-cjk` | `commands/font-schema.log` |
| 10 | `node scripts/check-design.mjs` | 0 | 通过 | `commands/design.log` |
| 11 | `node scripts/check-skills.mjs` | 0 | 13 skills，172 路径引用一致 | `commands/skills.log` |
| 12 | `npm pack --dry-run --json` | 0 | **61,145,643 bytes packed / 70,587,360 unpacked**；982 entries | `commands/pack.json` |
| 13 | `pnpm build` | 0 | 生产构建成功，Pagefind 索引 22 pages / 5852 words，字体检查通过 | `commands/build.log` |
| 14 | `pnpm exec playwright test` | **1** | 517 tests collected：**411 failed / 79 passed / 27 skipped**，8.3 min。411 个失败全部是 `browserType.launch: Chromium distribution 'chrome' is not found at /opt/google/chrome/chrome`；79 个通过项是 `tests/**/*.test.mjs` 被 Playwright 当成用例执行（证明 `pnpm test` 的收集配置错误，见发现 #33）。不能据此判定产品回归 | `commands/playwright.log` |
| 15 | i18n parity（`node /tmp/verify/i18n-check.mjs`） | 0 | 10 locales × 318 keys，missing=0 / extra=0 / placeholder-diff=0 | `commands/i18n.log`、`commands/i18n-check.mjs` |

## Baseline corrections (measured)

| 旧陈述 | 实测 | 判定 |
| --- | --- | --- |
| `astro check` 353 errors | `astro check` 0 errors / 0 warnings / 1 hint；失败在 `type-check`（10）与 `svelte-check`（10） | **INVALIDATED** |
| 静态检查全部通过 | `type-check` 与 `svelte-check` 均 exit 1，与 `AGENTS.md` “0 errors 才能提交”冲突 | 发现 #31/#32 |
| 三份 schema 定义 | 两份定义（`src/content.config.ts`、`src/integration/collections.ts`）+ 一份 manifest，非第三份 schema | **INVALIDATED** |
| npm pack 61 MB（旧数值） | 61,145,643 bytes / 70,587,360 bytes，982 entries | 数值更新 |
| i18n 无差异 | 复跑仍为 0 差异 | 确认 |

## Inventory

`inventory/files.csv`：`git ls-files` 全量 985 个路径，按子系统、文本/二进制分类。它证明“所有文件被登记”，**不等于**每个文件被逐行审阅；逐行覆盖范围与缺口见审计报告「覆盖矩阵」与「未检查」。

## Limitations

1. Playwright 结果被环境阻断（缺 Chrome），不是产品通过/失败证据。
2. Node v24.22.3 低于 `engines.node >=26.13.0`；生产构建与全部 Node 命令在该版本下通过，但未在声明的 Node 26 上复跑。
3. 包模式消费者验证不能由本仓库 `npm pack` 产物完成：本仓库 `package.json` 无 `bin` / `main` / `exports`，npm 包由外部 `yCENzh/shirones` 组装。本轮未运行该外部流水线，状态 `NOT_VERIFIED`。
4. 全部结论绑定 `923da07`；`main` 后续提交需重跑。
