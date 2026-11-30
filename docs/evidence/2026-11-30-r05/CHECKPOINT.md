# R5 执行检查点（上下文压缩后重读）

## 状态：研究完成，报告撰写中
- 分支 worktree：`/tmp/r05`（research/r05，基于 origin/main 923da07e + main 演进）→ 实际报告/证据在 `/tmp/r05/docs/{analysis,evidence}/2026-11-30-r05/`（注意：/tmp/r05 worktree 是 main 的工作树，R5 报告将提交到 research/r05 分支）
- 前置：Matrix v2 交付确认（#3 G3 评论 2026-11-29T15:44Z + errata E1–E9 @ a1732e98）；Owner 派发任务明示验收已落地；#3 按 STOP 规则保持 open。Astro latest = 7.4.13（npm + 本地双确认）。
- Hugo v0.170.1 二进制已用于 PoC（/tmp/r05/poc/hugo-poc，已归档 evidence/poc/hugo-poc）。
- Astro PoC：/tmp/r05/poc/astro-poc（astro@7.4.13 + @astrojs/sitemap@3.7.6，已归档配置要点到 evidence-poc-astro.md）。
- 基线运行时构建：9df2a1a @ /tmp/r05/poc/baseline-suntory（已删除，证据已提取：dist 结构、canonical、robots、sitemap 32 URL、CJK 编码链接）。重建命令：`git archive 9df2a1a | tar -x -C DIR && pnpm install --frozen-lockfile && pnpm build`。

## 关键事实（全部有证据文件支撑）
1. 基线=Firefly：`/archive/?tag=`/`?category=`/`?uncategorized=` 客户端过滤；tag/category 总览页存在；无 term 独立路由；canonical 剥 query（9df2a1a）；robots Disallow query。
2. **main 923da07e 回归**：无 `<link rel=canonical>`；canonical 仅 og:url/twitter:url 且含 query；robots query Disallow 全删 → query URL 可抓取且无合并信号。
3. Astro 7.4.13：getStaticPaths/[tag]/[...page] 嵌套分页/i18n locale 目录/redirects（meta-refresh+noindex）/sitemap i18n hreflang（同 slug 前提）全运行时确认；query 重定向不可行（key 的 ? 被剥）；路由同形碰撞无警告。
4. Hugo 0.170.1：term 独立静态页/CJK 百分号编码/显式 slug 解耦/别名 meta-refresh/跨语言 .Translations 接线/碰撞标题跨构建漂移（非确定性）运行时确认；taxonomy.html 遮蔽 term.html 陷阱；term 页默认输出含 RSS index.xml。
5. SEO 权威文档：query URL 可索引非惩罚；percent-encoded CJK 合规非惩罚；canonical self+绝对+信号一致；hreflang 互惠自引用全 URL；rel=prev/next 已废；分页逐页自 canonical；faceted nav 官方认可 canonical-to-base 或 robots。
6. Matrix v2 R5 相关 ID：F-45（文章 slug 路由）、F-46（archive，MFD）、F-47（categories/tags/series 聚合页，MFD）、F-67（RSS/Atom）、F-68（sitemap+robots）、F-69（llms.txt）、F-82（allPostMeta.json，MFD）。

## 未决项
- 报告撰写 + Matrix 映射表 + 提交推送 research/r05。
- Owner 范围决策点（报告中列出）：term registry 形态、per-locale slug vs 共享 slug、archive 年/月路由是否保留、legacy query URL 处置（robots/canonical/redirect 组合）、非 ASCII slug 默认策略。
