# R5 Closeout Correction — 证据与复现（2026-11-30，2229df6d 之后）

本文件只登记复审 D1–D8 的修正证据；不重做全量研究，保留既有有效结论（Hugo 对照、SEO 裁定、Owner 决策点、NOT_VERIFIED 项）。

## D1 — 谱系与基线（VERIFIED_STATIC + VERIFIED_RUNTIME）

| 检查 | 结果 | 方法 |
|---|---|---|
| R5 worktree / Git root / 分支 / 远端 | `/home/ian/workspace/Suntory-research/r05`，`research/r05`，remote `canonical` → Skyline-Gazer/Suntory | `git rev-parse --show-toplevel`, `git remote -v` |
| 当前 HEAD（修正前） | `2229df6d8fb7a5cf77c07409f23a34595fa94ded`，父 `a1732e98` | `git log`/`git ls-remote` |
| canonical 当前 main | **`9df2a1a2ebe895c277ea267434476acff7758fd6`** == 冻结产品基线 | GitHub REST `/branches/main` + `git ls-remote refs/heads/main` |
| `923da07e` 归属 | 历史 **markd3ng/Suntory（Shirone 血统）** 谱系：本地 `main` 跟踪 `legacy-markd3ng/main`（behind 173），与 `9df2a1a` **互不为祖先**（`git merge-base` 为空） | `git branch -vv`, `git merge-base --is-ancestor`, `git ls-remote legacy-markd3ng` |
| 原报告 §3.3 判定 | **撤回**：所谓“当前 main 回归”比较的是旁支历史仓库，不是 canonical main | 本次修正 |

9df2a1a 重新核验（隔离目录 `/home/ian/.cache/r05-closeout/`，全新 `pnpm install --frozen-lockfile` + `pnpm build`，原始输出 `closeout/baseline-reverify-raw.txt`）：
- canonical link：在 `/archive/`、`/tags/`、`/categories/`、文章页均存在且为绝对 URL；`/archive/` canonical = `…/archive/`（**query 已剥离**）。
- robots.txt：`Disallow: /_astro/` + `Disallow: /archive/?tag=`、`?category=`、`?uncategorized=` + Sitemap 行，全部存在。
- taxonomy 路由：`dist/tags/`、`dist/categories/` 只有 `index.html`（**无 term 子目录/独立 term 页**）；文章/标签链接为 `/archive/?tag=`、`?category=`；CJK 标签链接是百分号编码 query URL。
- archive 路由：单一 `/archive/`（SSR 全量 + 客户端 URLSearchParams 过滤）；无年/月路由；12 组年份 article 行；页面内唯一 `<noscript>` 属于壁纸轮播，**不是筛选回退**（原“无 noscript 回退”措辞收窄为“无筛选用途的 noscript 回退”）。
- sitemap：32 个 `<loc>`，query URL 计数 = 0。
- 历史旁支的差异（canonical 元素缺失、robots 三项消失等）**仅作参考**，不构成当前产品回归或 errata 建议。

## D2 — locale 严格隔离（VERIFIED_RUNTIME）

PoC v2（Astro 7.4.13，pinned lockfile）中 tags/categories/archive **三种路由全部**按 `p.data.lang === locale` 过滤（默认 locale 路由也过滤），0 成员术语不生成路由：

| 场景 | 断言 | 结果 |
|---|---|---|
| 默认 locale 根路由 | `/tags/machine-learning/` 有 zh 成员（p1）；`/en/tags/machine-learning/` 不存在（p4 只有 ai） | PASS |
| 非默认 locale | `/ja/tags/machine-learning/` 存在（p3）；`/ja/categories/technology/` 不存在（ja 无 category 成员） | PASS |
| 部分翻译 | `ai` 三语言都有页；`ml` 仅 zh+ja；`web-dev` 仅 zh+en，`/ja/tags/web-dev/` 不生成 | PASS |
| 空 locale | `life` category 任何 locale 均无成员 → 完全无 term 页（`/categories/life/` 不存在） | PASS |
| 单语言模式 | `poc-astro-single/`（locales=['zh']，删 en/ja 目录）→ 仅根路由，无 `/en/`、`/ja/` 目录 | PASS |
| base path | `R05_BASE=blog` → SSG 文件布局仍在 `dist/tags/...`（**不含 base 目录**），URL/canonical/sitemap 含 `/blog/`；alias 桩目标 URL 含 base，文件不含 base | PASS |

**无虚假/空 term 翻译页**：sitemap 中 `machine-learning` 的 hreflang 集合实测仅 `{ja, zh-CN}`（无 en）。

## D3 — identity / slug / label 三层解耦（VERIFIED_RUNTIME）

- 文章 frontmatter 引用 **identity**：`tags: [ai, ml]`，`category: tech`；大小写/尾空格变体 `AI ` 与 label 形式 `Web Dev` 均解析回同一 identity（不产生错误成员集）。
- URL 使用 **slug**：identity `ml` → `/tags/machine-learning/`；identity `tech` → `/categories/technology/`；**不存在** `/tags/ml/`。
- 显示使用 **labels[locale]**：`<h1>` 实测 zh=机器学习 / en=Machine Learning / ja=機械学習。
- 只改 label（`R05_RELABEL=1`）：`<h1>Web 开发</h1>` → `<h1>网页开发</h1>`，**路由集合完全不变**（`routes-main.txt` 与 `routes-relabel.txt` diff 为空）。
- 改 slug（`R05_RENAME=1`）：identity `webdev` 的 slug 从 `web-dev` 变 `frontend-dev` → `/tags/frontend-dev/` 为真实页，旧路径 `/tags/web-dev/` 自动生成 alias 桩（meta-refresh → `/tags/frontend-dev/`）。
- 未知术语：`漢字語` 未注册 → 隐式策略（保留原文 slug、输出层 percent-encode），生成 `/tags/漢字語/`；`Café` NFC 与 `Cafe\u0301` NFD 两篇经 NFC 归一化 → **同一页 2 篇成员**（`post-count>2 posts`）。

## D4 — 冲突检测（VERIFIED_RUNTIME，非零失败）

- `src/taxonomy/selftest.mjs`（12 例）：大小写、NFC/NFD、空格/连字符、保留标点（`a,b` vs `a:b`）、保留路由段（`page`）、跨 kind 身份复用、alias 命中现有路由、alias 路径逃逸（`../escape`）、alias 带 query、alias 保留根段、重复 alias 源、归一化函数自洽——全部 PASS，退出 0。
- **真实构建冲突失败变体** `neg-collision/`：注册表加入 slug `a,b` 与 `a:b`（pathNorm 同为 `ab`）→ `npx astro build` **退出 1**，日志含 `[taxonomy] build failed: [tag] slug path collision: "a-comma" vs "a-colon" -> "ab"`；无 warn 后静默覆盖。
- alias 写盘前检查：目标 `index.html` 已存在 → 抛错拒绝覆盖（`alias-plugin.ts`）。
- 成员集合保护：注册与隐式术语在归一化后同形但 identity 不同 → `termsForLocale()` 抛错，不合并成员。

## D5 — 可复现性（VERIFIED_RUNTIME）

- `closeout/poc-astro-v2/`：完整源码 + `package-lock.json`（136,474 B，pinned astro 7.4.13 / @astrojs/sitemap 3.7.6）+ 关键构建产物 + 四个构建日志。
- `closeout/run-all.sh`：一键复现（npm ci 由 lockfile 固定；五种构建变体 + 四个断言组），任何断言失败 `exit 1`。
- `closeout/results.txt`：**35 PASS / 0 FAIL，RUN_EXIT=0**（真实输出，非预期值）。
- 负测试独立变体：`closeout/neg-collision/`（静态路由冲突）、`closeout/neg-query-redirect/`（query redirect 覆盖防护）、`closeout/poc-astro-single/`（单语言）。
- Hugo 碰撞漂移原始多轮输出：`closeout/hugo-collision-5rounds.txt`，Hugo v0.170.1，5 次相同输入构建：round1 `<title>A,b</title>`、round2–5 `<title>A:b</title>`。**观测次数=5，观测到 1 次标题切换**；结论边界：在该夹具/版本上 term 页标题存在跨构建不稳定，不能外推“每次构建都随机”或所有 Hugo 版本都如此。

## D6 — 与 R2/R8/R11 的契约冲突登记（仅登记，不裁决）

1. **R2**：R2 推荐主题层原生 `getStaticPaths` 动态 locale 路由，**不强制 Astro i18n 配置**；本 PoC 用 `i18n` 配置 + locale 目录只是其中一种实现。候选合同保留该建议：R5 不把 Astro i18n 配置设为产品必需条件。
2. **R8**：推荐由 `serialize` 消费**真实翻译图**（identity → locale 页），而非依赖“共享 slug 的路径巧合”；`@astrojs/sitemap` i18n 按路径前缀配对，是巧合，仅在共享 slug 时成立。PoC 的 hreflang 结果仅证明该巧合可用，不构成最终合同批准。
3. **robots/canonical/noindex**：三者不是可无条件叠加的机制；`Disallow: /_astro/` 会影响 CSS/JS 等渲染资源，**不得宣称对渲染无影响**；是否屏蔽由 R8 统一裁决。
4. **加密内容**在 taxonomy 页、sitemap、feed 的资格归 **R11** 统一裁决（R5 仅声明候选：受保护内容不生成 term 页/不进索引）。
5. **分页 hreflang** 必须基于真实等价关系，不能仅按页码推导；本 PoC 中 `/2/` 分页页不进入 hreflang 集群（实测），候选合同保持该行为，跨语言同页码但成员不等价时不得互相 alternate。

## D7 — alias 实现与重定向形态（VERIFIED_RUNTIME / NOT_VERIFIED）

| 形态 | 状态 | 事实 |
|---|---|---|
| (a) `astro.config.redirects` 静态 redirect | VERIFIED_RUNTIME | 生成 `<meta http-equiv=refresh>` + `noindex` + canonical，**不是 HTTP 301** |
| (b) 数据驱动 alias（注册表 + `astro:build:done` 写桩） | VERIFIED_RUNTIME | 目标 URL base-aware；目标文件已存在则失败；旧 slug 改名自动生成 alias |
| (c) 真实宿主 HTTP 301 | **NOT_VERIFIED** | 未部署、未配置宿主规则；归 R9 继续研究，不得用 meta-refresh 冒充 |
| query URL 迁移覆盖防护 | VERIFIED_RUNTIME | `neg-query-redirect/`：redirect key `/archive/?tag=ai` 的 query 被剥；因存在真实 `/archive/` 文件路由，文件路由优先，归档页**未被覆盖**（`<h1>归档</h1>`、无 refresh）；契约另在 registry 校验中禁止 alias 带 query，避免该风险 |

## D8 — Gate A 更正（VERIFIED_STATIC）

Owner Acceptance 已存在：`https://github.com/Skyline-Gazer/Suntory/issues/3#issuecomment-7267208979`（作者 markd3ng，2026-11-30T02:40:17Z），明确接受 Matrix v2 与 `a1732e98` C1–C5 修正并解除 #15 Gate A 唯一阻断项。原报告“截至 02:33Z 未见公共评论”为时间快照事实，非未验收；本次已更正。

## RECONSTRUCTED 标记（三份证据）

| 文件 | 来源 | 重建方式 | 核验方法 |
|---|---|---|---|
| `evidence-astro-docs.md` | scout `agent://AstroRoutingDocs` 完整输出（会话记录 `history://AstroRoutingDocs`） | 2026-11-30 依据会话内原文逐段转录，经 `write` 工具重写 | 与报告引用、独立执行的 Astro PoC 事实交叉核对；原始 scout 记录仍在 transcript；**不声称与首次写入版本逐字节一致** |
| `evidence-hugo-docs.md` | scout `agent://HugoTaxonomyDocs` 完整输出 | 同上 | 与 Hugo v0.170.1 PoC 实测（term 页、碰撞、别名、slug）交叉核对；同上 |
| `evidence-seo-docs.md` | scout `agent://SEODocs` 完整输出 | 同上 | 与 Google/Bing 官方 URL（文内列出）及报告裁定交叉核对；同上 |

丢失原因：隔离 `/tmp` 目录在并行任务磁盘配额压力下被外部回收，三份通过 heredoc 写入的文件消失；其余证据与 PoC 源文件保留。**重建摘要不冒充原始构建日志**；原始运行日志以本报告 `closeout/*.log`、`results.txt`、`hugo-collision-5rounds.txt` 为准。
