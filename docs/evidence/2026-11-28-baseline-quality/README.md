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
| Node | v24.22.3（`/usr/bin/node`）与 v26.13.0（`/tmp/audit-tools/`），双跑 |
| pnpm | 11.28.2 |
| `engines.node` | `>=26.13.0`（Node 26 腿满足声明下限） |
| Google Chrome | 158.0.8127.88（`/opt/google/chrome/chrome`） |

环境与 Node 版本原始记录：`commands/env.txt`。

## Command results

| # | Command | Exit | Result | Raw output |
| --- | --- | --- | --- | --- |
| 1 | `pnpm install --frozen-lockfile` | 0 | 依赖安装成功，16.8 s | 未单独留档（worktree 准备步骤） |
| 2 | `pnpm exec astro check` | 0 | 305 files，**0 errors / 0 warnings / 1 hint**（`document.execCommand`，`src/utils/emoji-input.ts:295`） | `commands/astro-check.log` |
| 3 | `pnpm type-check` | **1 → 0** | 干净 worktree 未 `astro sync` 时 **10 errors**；`astro sync` 后 Node 24 与 26 均 exit 0。根因是 `content.d.ts` 生成物缺失，不是编译器版本（发现 #31） | `commands/type-check.log`、`verify26/type-check.log` |
| 4 | `pnpm exec svelte-check --tsconfig ./tsconfig.json` | **1 → 0** | 未同步时 10 errors / 100 warnings；同步后 0 errors / 100 warnings / 42 files with problems，exit 0 | `commands/svelte-check.log`、`verify26/svelte-check.log` |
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
| 16 | `pnpm exec playwright test`（Node 26） | **无** | 517 collected，**513 执行：452 passed / 12 failed / 49 skipped**；60 分钟作业上限 SIGTERM，末 4 例未执行。12 个失败全是 `visual.spec.ts` 缺本地基线（基线被 gitignore，见发现 #71）；基线生成后单跑该 spec 为 10 passed / 2 failed（`文章页` light+dark 卡在 `waiting for fonts to load` 5 s 超时） | `verify26/playwright-full.log`、`verify26/playwright-visual.log`、`verify26/playwright-summary.md` |
| 17 | 相册 `hidden` 产物核对（Node 26 构建产物） | 0 | `dist/albums/HiddenExample/index.html` 存在（179.5 KB）、`dist/sitemap-0.xml` 收录该 URL、`dist/albums/index.html` 零命中 → 发现 #121 | `runtime/album-hidden/out.txt` |

## Baseline corrections (measured)

| 旧陈述 | 实测 | 判定 |
| --- | --- | --- |
| 静态检查全部通过 | 干净 worktree 直接跑 `type-check`/`svelte-check` 均 exit 1；`astro sync` 后两者均 exit 0 | 发现 #31：缺生成物，非代码错误 |
| 三份 schema 定义 | 两份定义（`src/content.config.ts`、`src/integration/collections.ts`）+ 一份 manifest，非第三份 schema | **INVALIDATED** |
| npm pack 61 MB（旧数值） | 61,145,643 bytes / 70,587,360 bytes，982 entries | 数值更新 |
| i18n 无差异 | 复跑仍为 0 差异 | 确认 |

## Inventory

`inventory/files.csv`：`git ls-files` 全量 985 个路径，按子系统、文本/二进制分类。它证明“所有文件被登记”，**不等于**每个文件被逐行审阅；逐行覆盖范围与缺口见审计报告「覆盖矩阵」与「未检查」。

## Limitations

1. Windows 专属行为无 runner 可用，路径/权限/watcher 分支仅静态推断。
2. Playwright 交互行为已在系统 Chrome 158.0.8127.88 下执行 513/517 个用例；未执行的 4 例在 60 分钟上限后被终止，49 个 skip 为用例内条件跳过（Waline 需真实服务等）。第三方服务（Twikoo/Giscus/Waline、Bangumi/Bilibili、Meting）无凭据，只测关闭与本地失败路径。
3. 包模式消费者由外部 `yCENzh/shirones@4291a59d…` 流水线验证：安装与 package-mode 构建通过，dev smoke 因该仓库把 daemon 化的 Astro dev 当提前退出而失败（发现 #96），后续 tarball/CLI 覆盖测试未执行。
4. 全部结论绑定 `923da07`；`main` 后续提交需重跑。
