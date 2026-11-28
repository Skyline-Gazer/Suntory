# Baseline Findings Triage — Batch Remediation

- **Status:** REVIEW (initial classification; implement only after revalidation)
- **Created:** 2026-11-28
- **Updated:** 2026-11-28
- **Baseline:** `923da07e4b897c3b0040c3647809bf9b6f302f09`
- **Project:** [Suntory Development #3](https://github.com/users/markd3ng/projects/3)
- **Related:** [Audit](../audits/2026-11-28-baseline-quality-audit.md) · [Evidence](../evidence/2026-11-28-baseline-quality/README.md) · [SPEC](../specs/2026-11-27-unified-content-architecture-spec.md)
- **Audit snapshot:** `fbd974949be1a2085ba0d2fbda60b3c99d961ae3`

## Classification

All 126 historical IDs are retained; categories are mutually exclusive. PRODUCT_BUG means a product defect candidate supported by current evidence, not independent runtime confirmation of every item. Severity column retains the report's classification except decisions/withdrawals/related records; implementation must independently assess risk and evidence. Related records may have separate acceptance requirements (especially F-123 and F-124). F-90 is Lean, F-98 is Product Bug, F-104 is Engineering. Evidence labels are taken from the audit, not newly executed tests.

| Classification | Count |
| --- | ---: |
| PRODUCT_BUG | 47 |
| BUG_CANDIDATE | 16 |
| ENGINEERING | 27 |
| LEAN | 7 |
| PRODUCT_DECISION | 3 |
| DOCS_DEMO | 11 |
| EXTERNAL | 1 |
| INVALIDATED | 2 |
| RELATED | 12 |
| Total | 126 |

## Execution boundary

The Owner requested batch remediation before the next architecture research phase. Fix verified defects within the existing product contract, and perform only justified behavior-preserving cleanup. Do not implement the unapproved unified content SPEC/PLAN. Architecture-dependent decisions are explicitly deferred to existing R1–R6. All findings must get a disposition, not necessarily a code change. Do not close any issue until all its IDs have verifiable outcomes or explicit tracked deferrals. F-1 and F-69 are invalidated; preserve historical records. F-15 is a contract decision, not an established bug. F-72 is scoped to the subpath gate; CI already builds. F-96 is external. Security-sensitive fixes must use coordinated disclosure and avoid public exploit details; do not add sensitive material to public evidence.

## Batch sequence

| Batch | Tracker | Purpose |
| --- | --- | --- |
| A | [#9](https://github.com/markd3ng/Suntory/issues/9) | Security and user-file integrity; independent PRs for distinct risk surfaces |
| B | [#10](https://github.com/markd3ng/Suntory/issues/10) | Content, Markdown and URL correctness |
| C | [#11](https://github.com/markd3ng/Suntory/issues/11) | Runtime, lifecycle and UI correctness |
| D | [#12](https://github.com/markd3ng/Suntory/issues/12) | Integration, CLI and package correctness |
| E | [#13](https://github.com/markd3ng/Suntory/issues/13) | Engineering, tests and CI reliability; address validation harness prerequisites early |
| F | [#14](https://github.com/markd3ng/Suntory/issues/14) | Documentation, demo and safe lean cleanup |

Use small coherent PRs, not one giant PR per batch. Required CI and CodeRabbit review must be confirmed on the exact final head before merging. No bypass. Revalidate against current upstream [LyraVoid/Shirone](https://github.com/LyraVoid/Shirone) before opening a clean, shared-fix-only PR; follow upstream CONTRIBUTING and PR template. External F-96 belongs to its own upstream. No unauthorized upstream merges, release, deployment or product redesign. Keep working documents on audit-and-analysis. Projects V2 linking requires agent with permission; this setup did not edit the Project itself.

## Complete register

| ID | Finding | Class | Report severity | Evidence (reported) | Root group | Batch | Architecture dependency | Disposition | Release blocker candidate |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F-1 | Lighthouse preview hang (disproved) | INVALIDATED | — | INVALIDATED | F-1 | None | None identified | Retain history; no fix | No / assess impact |
| F-2 | Bangumi 单类别抓取失败被吞，同步以部分数据成功退出 | PRODUCT_BUG | 必改 | VERIFIED_STATIC/INVALIDATED | F-2 | [#12](https://github.com/markd3ng/Suntory/issues/12) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-3 | RSS 正文用裸 MarkdownIt 渲染 | PRODUCT_BUG | 该改 | VERIFIED_STATIC (report) | F-3 | [#10](https://github.com/markd3ng/Suntory/issues/10) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-4 | 字段改写器会改写 fenced code 里的 `::: field` | PRODUCT_BUG | 必改 | VERIFIED_STATIC (report) | F-4 | [#10](https://github.com/markd3ng/Suntory/issues/10) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-5 | 代码树按位置配对文件，忽略已打好的索引 | PRODUCT_BUG | 该改 | VERIFIED_STATIC (report) | F-5 | [#10](https://github.com/markd3ng/Suntory/issues/10) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-6 | 标签不 trim，归档精确匹配 | PRODUCT_BUG | 该改 | VERIFIED_STATIC (report) | F-6 | [#10](https://github.com/markd3ng/Suntory/issues/10) | R2 #3 | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-7 | `%category%` 不做 slug 化 | PRODUCT_BUG | 该改 | VERIFIED_STATIC (report) | F-7 | [#10](https://github.com/markd3ng/Suntory/issues/10) | R2 #3 | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-8 | permalink 无冲突检测，且全站没有 canonical | PRODUCT_BUG | 该改 | VERIFIED_STATIC (report) | F-8 | [#10](https://github.com/markd3ng/Suntory/issues/10) | R2 #3 | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-9 | `SeriesCard` 在 permalink 模式下产出非规范链接 | PRODUCT_BUG | 可改 | VERIFIED_STATIC/INVALIDATED | F-9 | [#10](https://github.com/markd3ng/Suntory/issues/10) | R2 #3 | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-10 | sitemap 过滤用子串匹配 | PRODUCT_BUG | 可改 | VERIFIED_STATIC (report) | F-10 | [#10](https://github.com/markd3ng/Suntory/issues/10) | R2 #3 | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-11 | 搜索无请求时序控制 | PRODUCT_BUG | 该改 | VERIFIED_STATIC (report) | F-11 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-12 | 循环里逐个 `client:load` | LEAN | 可改 | VERIFIED_STATIC (report) | F-12 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Measure and justify behavior-preserving cleanup; defer redesign | No / assess impact |
| F-13 | `allowRemoteText: true` 与类型契约相反 | PRODUCT_BUG | 必改 | VERIFIED_STATIC (report) | F-13 | [#12](https://github.com/markd3ng/Suntory/issues/12) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-14 | Source pack size and actual distribution boundary | LEAN | 该改 | VERIFIED_RUNTIME (source pack only) | F-14 | [#12](https://github.com/markd3ng/Suntory/issues/12) | R5 #6 | Measure actual consumer tarball; defer package redesign | No / assess impact |
| F-15 | Calendar date / site time-zone contract | PRODUCT_DECISION | Decision | VERIFIED_STATIC (contract; bug claim not established) | F-15 | [#10](https://github.com/markd3ng/Suntory/issues/10) | R2 #3 | Defer to Owner; do not change default/contract | No / assess impact |
| F-16 | i18n key 被放宽成 `string`，没有回退 | BUG_CANDIDATE | 该改 | VERIFIED_STATIC (report) | F-16 | [#10](https://github.com/markd3ng/Suntory/issues/10) | None identified | Verify trigger/contract first; fix if confirmed | TBD |
| F-17 | 图片网格序号是模块级变量 | BUG_CANDIDATE | 可改 | VERIFIED_STATIC (report) | F-17 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Verify trigger/contract first; fix if confirmed | TBD |
| F-18 | 围栏正则会用更短的围栏闭合 | PRODUCT_BUG | 该改 | VERIFIED_STATIC (report) | F-18 | [#10](https://github.com/markd3ng/Suntory/issues/10) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-19 | 分页大小无校验 + 性能脚本缺 `error` 监听 | PRODUCT_BUG | 可改 | VERIFIED_STATIC (report) | F-19 | [#10](https://github.com/markd3ng/Suntory/issues/10) | None identified | Separate pagination and process error handling acceptance | No / assess impact |
| F-20 | 死代码与过期文档（约 -400 行） | LEAN | 可改 | VERIFIED_STATIC (report) | F-20 | [#14](https://github.com/markd3ng/Suntory/issues/14) | None identified | Measure and justify behavior-preserving cleanup; defer redesign | No / assess impact |
| F-21 | Starter file ownership / unsafe backup | PRODUCT_BUG | 必改 | VERIFIED_STATIC (report) | F-21 | [#9](https://github.com/markd3ng/Suntory/issues/9) | R1/R3 #2/#4 | Revalidate and fix minimal current-contract defect | Yes, if applicable |
| F-22 | 字体子集缓存键不含源文件身份 | PRODUCT_BUG | 必改 | VERIFIED_STATIC (report) | F-22 | [#12](https://github.com/markd3ng/Suntory/issues/12) | R3 #4 | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-23 | 只认块式 YAML，流式写法会写出重复键 | PRODUCT_BUG | 必改 | VERIFIED_STATIC (report) | F-23 | [#9](https://github.com/markd3ng/Suntory/issues/9) | R3 #4 | Revalidate and fix minimal current-contract defect | Yes, if applicable |
| F-24 | 配置监听未规范化路径 | BUG_CANDIDATE | 可改 | VERIFIED_STATIC (report) | F-24 | [#12](https://github.com/markd3ng/Suntory/issues/12) | R4 #5 | Verify trigger/contract first; fix if confirmed | TBD |
| F-25 | `fonts: fonts as never` 无条件注入 | LEAN | 可改 | VERIFIED_STATIC (report) | F-25 | [#12](https://github.com/markd3ng/Suntory/issues/12) | None identified | Measure and justify behavior-preserving cleanup; defer redesign | No / assess impact |
| F-26 | 瀑布流 `ResizeObserver` 每次导航泄漏 | BUG_CANDIDATE | 该改 | VERIFIED_STATIC / INFERRED impact | F-26 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Verify trigger/contract first; fix if confirmed | TBD |
| F-27 | 解密后 TOC 双绑，一次点击两条历史 | PRODUCT_BUG | 该改 | VERIFIED_STATIC (report) | F-27 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-28 | Umami 内联脚本的 document 监听无幂等守卫 | BUG_CANDIDATE | 可改 | INFERRED | F-28 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Verify trigger/contract first; fix if confirmed | TBD |
| F-29 | 代码树弹窗跨导航存活，滚动锁泄漏 | PRODUCT_BUG | 该改 | VERIFIED_STATIC (report) | F-29 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-30 | `storeMode` 裸写 localStorage | PRODUCT_BUG | 可改 | VERIFIED_STATIC (report) | F-30 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-31 | `type-check` 依赖未声明的生成物：干净 worktree 直接跑报 10 errors | ENGINEERING | 该改 | VERIFIED_RUNTIME | F-31 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-32 | `type-check` 从不在 CI 执行 | ENGINEERING | 该改 | VERIFIED_STATIC | F-32 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-33 | `pnpm test` 会把 82 个 node 单测当浏览器用例收集 | ENGINEERING | 该改 | VERIFIED_RUNTIME | F-33 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-34 | `<aside role="dialog">` 非法，抽屉缺少对话框语义 | PRODUCT_BUG | 必改 | VERIFIED_STATIC/NOT_VERIFIED | F-34 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-35 | 100 条 `svelte-check` 警告中混有真实状态与样式缺陷 | BUG_CANDIDATE | 该改 | VERIFIED_STATIC | F-35 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Verify trigger/contract first; fix if confirmed | TBD |
| F-36 | 唯一 lint 门禁是 advisory，永远绿 | ENGINEERING | 该改 | VERIFIED_STATIC | F-36 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-37 | `tests/fixtures/*` 只触发评论套件，样式套件被静默跳过 | ENGINEERING | 该改 | VERIFIED_STATIC | F-37 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-38 | `new-post` 把标题原样拼进 YAML | PRODUCT_BUG | 该改 | VERIFIED_STATIC/INFERRED | F-38 | [#9](https://github.com/markd3ng/Suntory/issues/9) | R1/R2 #2/#3 | Revalidate and fix minimal current-contract defect | Yes, if applicable |
| F-39 | Lighthouse 阈值存在但从未执行 | ENGINEERING | 可改 | VERIFIED_STATIC/INFERRED | F-39 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-40 | Playwright 失败 trace 不留存 | ENGINEERING | 可改 | VERIFIED_STATIC | F-40 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-41 | Windows 门禁只覆盖 4/82 个单测 | ENGINEERING | 可改 | VERIFIED_STATIC/NOT_VERIFIED | F-41 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-42 | 硬编码 `test.skip(true)` 的死用例 | ENGINEERING | 可改 | VERIFIED_STATIC | F-42 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-43 | a11y 只在 comment-tests 的 disabled 腿运行 | ENGINEERING | 该改 | VERIFIED_STATIC | F-43 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-44 | TOC 初始化无幂等守卫，同一元素重复 init 会翻倍监听 | RELATED | See primary | VERIFIED_RUNTIME (synthetic) | F-27 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Link F-27; preserve separate acceptance where needed | No / assess impact |
| F-45 | 代码树关闭动画期间的二次打开会让新弹窗永久无法关闭 | PRODUCT_BUG | 该改 | VERIFIED_RUNTIME | F-45 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-46 | 两处 `swup:enable` 绑定既无 `{ once }` 也无幂等旗标 | BUG_CANDIDATE | 可改 | VERIFIED_STATIC/NOT_VERIFIED | F-46 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Verify trigger/contract first; fix if confirmed | TBD |
| F-47 | Umami 一次请求失败即永久标记为已加载 | PRODUCT_BUG | 可改 | VERIFIED_STATIC | F-47 | [#12](https://github.com/markd3ng/Suntory/issues/12) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-48 | `postIdMap` 缓存永不失效，dev 新增文章编号陈旧 | BUG_CANDIDATE | 可改 | VERIFIED_STATIC/NOT_VERIFIED | F-48 | [#10](https://github.com/markd3ng/Suntory/issues/10) | R2 #3 | Verify trigger/contract first; fix if confirmed | TBD |
| F-49 | RSS `<language>` 未转义 | BUG_CANDIDATE | 可改 | VERIFIED_STATIC/INFERRED | F-49 | [#10](https://github.com/markd3ng/Suntory/issues/10) | None identified | Verify trigger/contract first; fix if confirmed | TBD |
| F-50 | 用户 `sitemapFilter` 覆盖漏导出时，构建期才以 `TypeError` 崩溃 | PRODUCT_BUG | 该改 | VERIFIED_STATIC | F-50 | [#10](https://github.com/markd3ng/Suntory/issues/10) | R3 #4 | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-51 | 重复标签会触发 Svelte keyed each 重复键 | PRODUCT_BUG | 可改 | VERIFIED_STATIC/INFERRED | F-51 | [#10](https://github.com/markd3ng/Suntory/issues/10) | R2 #3 | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-52 | 标签页副标题把多标签文章重复计数 | PRODUCT_BUG | 可改 | VERIFIED_STATIC | F-52 | [#10](https://github.com/markd3ng/Suntory/issues/10) | R2 #3 | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-53 | `is-hidden` / `is-page-hidden` 与 `hidden` 两套可见性机制并存 | LEAN | 可改 | VERIFIED_STATIC | F-53 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Measure and justify behavior-preserving cleanup; defer redesign | No / assess impact |
| F-54 | `themePeers()` 只读 `peerDependencies`，源码仓库态恒为空 | BUG_CANDIDATE | 该改 | VERIFIED_STATIC/INFERRED | F-54 | [#12](https://github.com/markd3ng/Suntory/issues/12) | R4/R5 #5/#6 | Verify trigger/contract first; fix if confirmed | TBD |
| F-55 | 多配置文件时先备份再早退，留下半修改状态 | PRODUCT_BUG | 该改 | VERIFIED_STATIC/INFERRED | F-55 | [#9](https://github.com/markd3ng/Suntory/issues/9) | R1/R4 #2/#5 | Revalidate and fix minimal current-contract defect | Yes, if applicable |
| F-56 | 裸 `JSON.parse` 包在 `init` 主流程里，坏 `package.json` 半初始化 | PRODUCT_BUG | 该改 | VERIFIED_STATIC | F-56 | [#9](https://github.com/markd3ng/Suntory/issues/9) | R1/R4 #2/#5 | Revalidate and fix minimal current-contract defect | Yes, if applicable |
| F-57 | `src/pages` 冲突检查只看顶层 | BUG_CANDIDATE | 该改 | VERIFIED_STATIC/INFERRED | F-57 | [#12](https://github.com/markd3ng/Suntory/issues/12) | R4 #5 | Verify trigger/contract first; fix if confirmed | TBD |
| F-58 | `uncertain` 配置后仍打印 `Done.` 且退出 0 | PRODUCT_BUG | 可改 | VERIFIED_STATIC | F-58 | [#12](https://github.com/markd3ng/Suntory/issues/12) | R4 #5 | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-59 | `version-range` 遇 `\|\|` 直接判为不可读，永不校验 | PRODUCT_BUG | 可改 | VERIFIED_STATIC | F-59 | [#12](https://github.com/markd3ng/Suntory/issues/12) | R4 #5 | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-60 | 不兼容的 devDependency 被搬进 `dependencies` | PRODUCT_BUG | 可改 | VERIFIED_STATIC | F-60 | [#12](https://github.com/markd3ng/Suntory/issues/12) | R4 #5 | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-61 | 硬编码 `node_modules` 解析主题路径 | BUG_CANDIDATE | 可改 | VERIFIED_STATIC/NOT_VERIFIED | F-61 | [#12](https://github.com/markd3ng/Suntory/issues/12) | R4 #5 | Verify trigger/contract first; fix if confirmed | TBD |
| F-62 | `check-package-manifest` 依赖 cwd 且手写 JSONC 剥离 | ENGINEERING | 可改 | VERIFIED_STATIC | F-62 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-63 | JSON-LD output encoding safety | PRODUCT_BUG | 必改 | VERIFIED_RUNTIME (report) | F-63 | [#9](https://github.com/markd3ng/Suntory/issues/9) | None identified | Coordinate private security handling; fix and regress before public disclosure | Yes, if applicable |
| F-64 | 音乐默认开启并每页 `client:load` 水合 | PRODUCT_DECISION | Decision | VERIFIED_RUNTIME | F-64 | [#11](https://github.com/markd3ng/Suntory/issues/11) | R5 #6 | Defer to Owner; do not change default/contract | No / assess impact |
| F-65 | Umami 采集被 `shareUrl` 绑架，文档化的最小配置不生效 | PRODUCT_BUG | 该改 | VERIFIED_STATIC | F-65 | [#12](https://github.com/markd3ng/Suntory/issues/12) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-66 | 配置文档声称音乐默认关闭，代码默认开启 | DOCS_DEMO | 该改 | VERIFIED_STATIC | F-66 | [#14](https://github.com/markd3ng/Suntory/issues/14) | None identified | Correct maintained docs/demo; no personal changes upstream | No / assess impact |
| F-67 | `IconButton` 默认触控面 40×40，低于 44px 增强目标 | PRODUCT_DECISION | Decision | VERIFIED_STATIC | F-67 | [#11](https://github.com/markd3ng/Suntory/issues/11) | Owner design decision | Defer to Owner; do not change default/contract | No / assess impact |
| F-68 | 默认 `lang: "en"` 与示例中文内容不一致 | DOCS_DEMO | 可改 | VERIFIED_STATIC | F-68 | [#14](https://github.com/markd3ng/Suntory/issues/14) | None identified | Correct maintained docs/demo; no personal changes upstream | No / assess impact |
| F-69 | 原“CI action 非官方仓库”判断不成立 | INVALIDATED | — | INVALIDATED | F-69 | None | None identified | Retain history; no fix | No / assess impact |
| F-70 | 主题引导脚本无 `try/catch`，禁用存储即整段失效 | PRODUCT_BUG | 该改 | VERIFIED_RUNTIME | F-70 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-71 | 视觉回归 spec 在 CI 永不执行，基线也不入库 | ENGINEERING | 该改 | VERIFIED_RUNTIME | F-71 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-72 | Subpath test may pass without matching build | ENGINEERING | 该改 | VERIFIED_STATIC (corrected scope) | F-72 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Fix subpath test dependency/false pass; CI does have build job | No / assess impact |
| F-73 | 条件式 `test.skip` 让布局与音乐契约静默消失 | ENGINEERING | 该改 | VERIFIED_STATIC | F-73 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-74 | Playwright 夹具直接写产品源码树，中断后残留 | ENGINEERING | 该改 | VERIFIED_STATIC | F-74 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-75 | 加密文章的会话存储安全契约只断言“非 null” | ENGINEERING | 该改 | VERIFIED_STATIC | F-75 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-76 | a11y 扫描全局禁用 `page-has-heading-one` | ENGINEERING | 该改 | VERIFIED_STATIC | F-76 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-77 | 测试期望值硬编码内容数量 | ENGINEERING | 可改 | VERIFIED_STATIC | F-77 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-78 | `http://localhost:4321` 字面量散布在断言与权限授予中 | ENGINEERING | 可改 | VERIFIED_STATIC | F-78 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-79 | Swup 导航后复制链接的异步竞态与子串断言 | ENGINEERING | 该改 | VERIFIED_STATIC | F-79 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-80 | 浏览器测试中 45 处固定 `waitForTimeout` 后裸读 | ENGINEERING | 可改 | VERIFIED_STATIC | F-80 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-81 | `dryRun` 测试先写受版本控制的 `src/user/user-config.ts` | ENGINEERING | 该改 | VERIFIED_STATIC | F-81 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-82 | 契约测试断言源码文本而非渲染行为 | ENGINEERING | 可改 | VERIFIED_STATIC | F-82 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-83 | `locale-utils` 用默认 `Intl` 输出作基准，测的是 ICU 数据 | ENGINEERING | 可改 | VERIFIED_STATIC/INFERRED | F-83 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-84 | 代码树操作按钮使用未定义的 `--m3e-space-7` | PRODUCT_BUG | 该改 | VERIFIED_STATIC | F-84 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-85 | 12 个无 `src` 的 `@font-face` 让 KaTeX `swap` 声明失效 | PRODUCT_BUG | 可改 | VERIFIED_STATIC | F-85 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-86 | Fancybox 背景变量名不存在 | PRODUCT_BUG | 可改 | VERIFIED_STATIC | F-86 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-87 | VSCode 未推荐 YAML/Front Matter 扩展，32 个 schema 在干净安装下失效 | DOCS_DEMO | 可改 | VERIFIED_STATIC | F-87 | [#14](https://github.com/markd3ng/Suntory/issues/14) | None identified | Correct maintained docs/demo; no personal changes upstream | No / assess impact |
| F-88 | Markdown 样式文档描述了两条不存在的导入，且 160 行死样式无人引用 | DOCS_DEMO | 该改 | VERIFIED_STATIC | F-88 | [#14](https://github.com/markd3ng/Suntory/issues/14) | None identified | Correct maintained docs/demo; no personal changes upstream | No / assess impact |
| F-89 | 组件数量与动效时长文档已过期 | DOCS_DEMO | 可改 | VERIFIED_STATIC | F-89 | [#14](https://github.com/markd3ng/Suntory/issues/14) | None identified | Correct maintained docs/demo; no personal changes upstream | No / assess impact |
| F-90 | 默认 favicon 是 1.18 MB webp，15 KB 的 PNG 集被覆盖成死代码 | LEAN | 该改 | VERIFIED_STATIC/INFERRED | F-90 | [#14](https://github.com/markd3ng/Suntory/issues/14) | None identified | Measure and justify behavior-preserving cleanup; defer redesign | No / assess impact |
| F-91 | 图片网格演示单篇携带 10.98 MB 原图，正文图片不发 `srcset` | BUG_CANDIDATE | 该改 | VERIFIED_STATIC | F-91 | [#11](https://github.com/markd3ng/Suntory/issues/11) | R3 #4 | Verify trigger/contract first; fix if confirmed | TBD |
| F-92 | 入门文章的两段表格演示不渲染，且含两个不可达链接 | DOCS_DEMO | 可改 | VERIFIED_STATIC | F-92 | [#14](https://github.com/markd3ng/Suntory/issues/14) | None identified | Correct maintained docs/demo; no personal changes upstream | No / assess impact |
| F-93 | 已发布演示文章仍带 Fuwari 品牌和无关第三方仓库卡片 | DOCS_DEMO | 可改 | VERIFIED_STATIC | F-93 | [#14](https://github.com/markd3ng/Suntory/issues/14) | None identified | Correct maintained docs/demo; no personal changes upstream | No / assess impact |
| F-94 | 音乐封面两套字节相同的副本，`public` 那套无引用 | LEAN | 可改 | VERIFIED_STATIC | F-94 | [#14](https://github.com/markd3ng/Suntory/issues/14) | None identified | Measure and justify behavior-preserving cleanup; defer redesign | No / assess impact |
| F-95 | `package-skills --force` 会先删目标目录再写入，可删掉非本工具生成的目录 | ENGINEERING | 该改 | VERIFIED_STATIC | F-95 | [#9](https://github.com/markd3ng/Suntory/issues/9) | None identified | Guard destructive tool operation; test with disposable fixture only | Yes, if applicable |
| F-96 | 固定提交的外部打包流水线把 daemon 化 dev server 当作“提前退出” | EXTERNAL | 该改 | VERIFIED_RUNTIME | F-96 | [#12](https://github.com/markd3ng/Suntory/issues/12) | R4 #5 | External owner; clean upstream contribution or document blocker | No / assess impact |
| F-97 | 内容同步裁剪把根级文件当作内容仓所有，静默删除用户 `public/` 根文件 | PRODUCT_BUG | 必改 | VERIFIED_STATIC | F-97 | [#9](https://github.com/markd3ng/Suntory/issues/9) | R1/R3 #2/#4 | Revalidate and fix minimal current-contract defect | Yes, if applicable |
| F-98 | 生成配置 schema 用 `JSON.parse` 读 `.vscode/settings.json`，失败即整文件覆写 | PRODUCT_BUG | 该改 | VERIFIED_STATIC | F-98 | [#9](https://github.com/markd3ng/Suntory/issues/9) | R3 #4 | Revalidate and fix minimal current-contract defect | Yes, if applicable |
| F-99 | `init` 只预校验 tsconfig；带 BOM 的 `package.json` 在已搬走内容后才崩栈 | RELATED | See primary | VERIFIED_STATIC | F-56 | [#9](https://github.com/markd3ng/Suntory/issues/9) | R1/R4 #2/#5 | Link F-56; preserve separate acceptance where needed | Yes, if applicable |
| F-100 | dev 监听器两处路径前缀比较漏了 `normalisePath`，Windows 下热更新不生效 | BUG_CANDIDATE | 该改 | INFERRED | F-100 | [#12](https://github.com/markd3ng/Suntory/issues/12) | R4 #5 | Verify trigger/contract first; fix if confirmed | TBD |
| F-101 | Issue 模板把新 issue 自动指派给上游作者，并把仓库 owner 写成 `@saicaca` | DOCS_DEMO | 该改 | VERIFIED_STATIC | F-101 | [#14](https://github.com/markd3ng/Suntory/issues/14) | None identified | Correct maintained docs/demo; no personal changes upstream | No / assess impact |
| F-102 | a11y 与组件规范仍要求往已删除的 `tests/atoms/` 补测试 | DOCS_DEMO | 可改 | VERIFIED_STATIC | F-102 | [#14](https://github.com/markd3ng/Suntory/issues/14) | None identified | Correct maintained docs/demo; no personal changes upstream | No / assess impact |
| F-103 | 文档把 `pnpm format` 定为提交前唯一强制步骤，CI 却按 lint 规则拦截 | DOCS_DEMO | 可改 | VERIFIED_STATIC | F-103 | [#14](https://github.com/markd3ng/Suntory/issues/14) | None identified | Correct maintained docs/demo; no personal changes upstream | No / assess impact |
| F-104 | Dependabot 只覆盖 npm，全部 GitHub Actions 靠 SHA 固定且跨大版本漂移 | ENGINEERING | 可改 | VERIFIED_STATIC | F-104 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-105 | `FONT_MAX_*_BYTES` 传带单位的值时预算校验静默失效 | ENGINEERING | 可改 | VERIFIED_STATIC | F-105 | [#13](https://github.com/markd3ng/Suntory/issues/13) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-106 | 部署示例与 pitfalls 中 3 个仓库内路径不存在 | DOCS_DEMO | 可改 | VERIFIED_STATIC | F-106 | [#14](https://github.com/markd3ng/Suntory/issues/14) | None identified | Correct maintained docs/demo; no personal changes upstream | No / assess impact |
| F-107 | llms.txt 的代码块保护不认属性型 info string，围栏内容被后续清洗误伤 | PRODUCT_BUG | 该改 | VERIFIED_STATIC | F-107 | [#10](https://github.com/markd3ng/Suntory/issues/10) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-108 | Atom/RSS 正文用裸 markdown-it 渲染，`:::` 指令容器原样进订阅输出 | RELATED | See primary | VERIFIED_STATIC | F-3 | [#10](https://github.com/markd3ng/Suntory/issues/10) | None identified | Link F-3; preserve separate acceptance where needed | No / assess impact |
| F-109 | `.mdx` 的 feed 清洗在代码围栏内删除 `import`/`export` 行，示例变为空块 | PRODUCT_BUG | 该改 | VERIFIED_STATIC | F-109 | [#10](https://github.com/markd3ng/Suntory/issues/10) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-110 | 非法 `hue` 存储值被规范化为字符串 `"NaN"` 并持久化 | PRODUCT_BUG | 该改 | VERIFIED_STATIC | F-110 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-111 | 比例冒号转义在缩进代码块与 autolink 中泄漏反斜杠 | PRODUCT_BUG | 该改 | VERIFIED_RUNTIME | F-111 | [#10](https://github.com/markd3ng/Suntory/issues/10) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-112 | code-tree 容器硬编码中文标签，对应 i18n 键无人消费 | PRODUCT_BUG | 该改 | VERIFIED_STATIC | F-112 | [#10](https://github.com/markd3ng/Suntory/issues/10) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-113 | option-groups：`@tab C#` 使整组标签页降级为原文，`@tab Issue #5` 标题被截断 | PRODUCT_BUG | 该改 | VERIFIED_RUNTIME | F-113 | [#10](https://github.com/markd3ng/Suntory/issues/10) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-114 | `--m3e-space-7` 未定义，代码树操作按钮尺寸失效 | RELATED | See primary | VERIFIED_STATIC | F-84 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Link F-84; preserve separate acceptance where needed | No / assess impact |
| F-115 | 12 条无 `src` 的 `@font-face` 被整条丢弃，注释宣称的 KaTeX `font-display: swap` 从未生效 | RELATED | See primary | VERIFIED_STATIC | F-85 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Link F-85; preserve separate acceptance where needed | No / assess impact |
| F-116 | `--fancybox-bg` 在 Fancybox v6 中不存在，灯箱背景覆盖静默失效 | RELATED | See primary | VERIFIED_STATIC | F-86 | [#11](https://github.com/markd3ng/Suntory/issues/11) | None identified | Link F-86; preserve separate acceptance where needed | No / assess impact |
| F-117 | `.vscode` 注册 32 个 YAML schema，却不推荐提供该能力的扩展 | RELATED | See primary | VERIFIED_STATIC | F-87 | [#14](https://github.com/markd3ng/Suntory/issues/14) | None identified | Link F-87; preserve separate acceptance where needed | No / assess impact |
| F-118 | `docs/markdown-extensions.md` §3 的样式入口与实际按需加载链路相反 | RELATED | See primary | VERIFIED_STATIC | F-88 | [#14](https://github.com/markd3ng/Suntory/issues/14) | None identified | Link F-88; preserve separate acceptance where needed | No / assess impact |
| F-119 | 设计文档里的原子计数与动效时长与真源不符 | RELATED | See primary | VERIFIED_STATIC | F-89 | [#14](https://github.com/markd3ng/Suntory/issues/14) | None identified | Link F-89; preserve separate acceptance where needed | No / assess impact |
| F-120 | llms 代码块还原用字符串替换，代码里的 `$&`/`$$` 被当成替换模式 | PRODUCT_BUG | 可改 | VERIFIED_STATIC | F-120 | [#10](https://github.com/markd3ng/Suntory/issues/10) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-121 | `hidden: true` 只从列表隐藏：详情页仍进 sitemap，且全站无 `noindex` | BUG_CANDIDATE | 该改 | VERIFIED_RUNTIME (indexing); contract pending | F-121 | [#10](https://github.com/markd3ng/Suntory/issues/10) | R2/R5 #3/#6 | Verify trigger/contract first; fix if confirmed | TBD |
| F-122 | `llmsConfig.enable=false` / `generateFull=false` 仍产出静态文件，线上是 200 + “Not Found” | PRODUCT_BUG | 该改 | VERIFIED_STATIC | F-122 | [#10](https://github.com/markd3ng/Suntory/issues/10) | None identified | Revalidate and fix minimal current-contract defect | No / assess impact |
| F-123 | 自定义 `permalink`/`alias` 无唯一性校验，冲突时构建成功但静默丢页 | RELATED | See primary | VERIFIED_STATIC | F-8 | [#10](https://github.com/markd3ng/Suntory/issues/10) | R2 #3 | Link F-8; preserve separate acceptance where needed | Yes, if applicable |
| F-124 | permalink 双路由且全站无 `<link rel="canonical">`，同文两份都可索引 | RELATED | See primary | VERIFIED_STATIC | F-8 | [#10](https://github.com/markd3ng/Suntory/issues/10) | R2 #3 | Link F-8; preserve separate acceptance where needed | No / assess impact |
| F-125 | 12 个 feature 页用 `Astro.redirect` 关闭，静态产物是 200 + meta-refresh 空壳 | BUG_CANDIDATE | 可改 | VERIFIED_STATIC | F-125 | [#10](https://github.com/markd3ng/Suntory/issues/10) | R5 #6 | Verify trigger/contract first; fix if confirmed | TBD |
| F-126 | `/tags/` 顶部统计把多标签文章重复计数 | RELATED | See primary | VERIFIED_STATIC | F-52 | [#10](https://github.com/markd3ng/Suntory/issues/10) | R2 #3 | Link F-52; preserve separate acceptance where needed | No / assess impact |

## Remaining verification

No code fixes, tests, CodeRabbit reviews or PRs were executed by this triage setup. Revalidate candidates on the actual product SHA. Report each local and upstream PR's head, checks, review disposition, merge SHA and remaining gaps. Do not mark an unverified or deferred finding as fixed.

## Owner decisions

Recorded 2026-11-28 on the Owner's instruction. They fix the shape of two fixes and authorize remediation work in this session; they do not authorize a release, deployment or upstream merge.

| Finding | Decision | Scope boundary | Implementation |
| --- | --- | --- | --- |
| F-95 | Gate, not an error-message change. `--force` must never bypass output-directory ownership: refuse foreign directories, the project root and its ancestors, other protected paths; resolve symlinks before comparing; verify ownership before any destructive step; test only against disposable fixtures. | `scripts/package-skills.mjs` only. `init --force` is outside this finding and out of scope. | [PR #23](https://github.com/markd3ng/Suntory/pull/23), branch `fix/package-skills-force-gate` |
| F-21 | Gate. Require the starter signal and verify the two `src/assets` SVGs against known starter content or hashes; preserve modified or unidentified assets; never infer ownership from a filename. | `clearStarterFiles()` only; do not widen into other `init` behavior. | [PR #24](https://github.com/markd3ng/Suntory/pull/24), branch `fix/starter-asset-ownership` |

Remediation of the findings in [#9](https://github.com/markd3ng/Suntory/issues/9)–[#14](https://github.com/markd3ng/Suntory/issues/14) proceeds without further approval. Work stops only for a new product decision, a breaking change, a security disclosure, or a blocker that tools cannot resolve.
