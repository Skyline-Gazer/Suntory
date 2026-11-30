# R6 Evidence — 失效与 stale-output 验证矩阵（基线 9df2a1a）

图例：✔=正确自愈（与同输入 `--force` 全量产物一致）；✘陈旧=增量产物与正确全量产物字节不同且语义过期；机制=VERIFIED_STATIC（astro 源码）；实测=VERIFIED_RUNTIME（本仓 `sequence*.sh` + `manifests/` + `outputs/`）。

## 1. 键模式定义（实验补丁）

- **digest**：`cacheKey = entry.digest`（Shirone #191 维护者实验原样重演）。
- **stats**：digest + 全站（文章数、总字数、最后活动时间）签名。
- **full**：stats + related ID 集合 + 系列（成员 ID+标题）签名。

## 2. 变更 × 行为矩阵

| 变更 | digest 键 | stats 键 | full 键 | 派生表面（feeds/sitemap/llms/API/Pagefind） |
|---|---|---|---|---|
| 无改动重建 | 11–12/13 恢复（MDX 除外，见 §4） ✔实测 | 同 ✔ | 同 ✔ | 全量重建，天然一致 |
| 正文加 8 词 | 目标页重渲、其余恢复但 **SiteStats 全站字数陈旧** ✘实测（restored=11；同输入 force 对照见 S5c `stale/`） | **13 页全重渲**（restored=0）✔正确但零收益 | 同 stats ✔ | 自愈：静态路由/端点每构建重渲（rss/atom/sitemap/llms/allPostMeta 均新值 ✔实测） |
| 改标题 | 目标页重渲；他页 related 卡片可陈旧 ✘（机制：跨 entry render 期数据不入 digest；S5a 定量） | 他页卡片 id 签名不含 title ⇒ 残留旧标题风险 ✘（S5a） | related 集合签名含 ID 不含他页 TITLE ⇒ 理论残留面，S5a 实测判定；series 段含成员标题 ✔ | 列表/归档/推荐 API 全量重渲 ✔ |
| 删除文章 | 旧路径从产物消失（`dist/` 每构建清空 + `Pruned 1 stale file(s)` 日志）✔实测（s2-delete：postPages 13→12、allPostMeta 12、sitemap 32→31、rss/atom 12、llms 23→22） | 同 ✔ | 同 ✔ | **全部自愈** ✔实测 |
| 改名（文件名，frontmatter `slug:` 不变） | URL 面不变；entry filePath 变 → contentHashes 键变 → 该页重渲 ✔实测（s2-rename：目标页字节更新、restored=0 因 stats 无关——实测该页重渲，他页恢复） | 同 ✔ | 同 ✔ | 一致 ✔ |
| 改名（`slug:` 字段变 ⇒ URL 变） | （S5b 实测）旧 URL 消失 + `Pruned`、新 URL 产出、feeds/sitemap 同步 | 同 | 同 | S5b 判定 |
| 转草稿 | 文章从产物/搜索/feeds 消失 ✔实测（s2-draft：postPages 12、allPostMeta 12、sitemap 31、Pruned=1） | 同 ✔ | 同 ✔ | 自愈 ✔（加密遮蔽策略不受增量影响——每构建重跑 sitemap 后处理 hook ✔） |
| 取消草稿/恢复 | 重现 ✔实测（s2-undraft，13 页） | 同 | 同 | 自愈 |
| locale/翻译身份变更 | 基线无 i18n 路由（lang 字段仅标记）——留 R2 联合复验 | — | — | NOT_VERIFIED（R2 面） |
| taxonomy（tag/category 增删改名） | term 页为静态路由每构建重渲 ✔（digest 无关） | 同 | 同 | tags/categories 页、allPostMeta ✔ |
| 主题代码改动（组件） | 该路由 dependencyHash 变 → 全路径重渲 ✔实测（s2-codechange restored=0） | 同 ✔ | 同 ✔ | 新 CSS/JS 哈希名随全量重建 ✔（7.2.5/7.3.3 修复面在 7.4.13 未复现——S5 对照未现旧引用） |
| astro.config 注释（无值变） | 缓存存活 ✔实测（configcomment restored=11） | — | 同 | n/a |
| astro.config 输出相关值（compressHTML） | 整体失效 ✔实测（restored=0，产物 +1.05 MB） | — | 同 | 一致 |
| lockfile 变 | 整体失效（lockfileHash=锁文件原始字节 SHA-256）机制✔；未做破坏性 runtime 复测 | | | |
| content config / Astro 版本变 | data store 整体清空重建（`content-layer.ts` digest 门）机制✔ | | | |
| middleware 改动 | **不失效**（机制）→ 需 `--force`；基线无 middleware ✔ n/a | | | |
| server islands | 基线未用；启用时默认每次重渲（`ASTRO_KEY` 固定可缓存）机制 | | | |

## 3. stale-output 关键实测细节

- SiteStats 陈旧字节证据链：`stale/digest-bodyedit` vs `stale/digest-fullforce`（同输入、同管线、仅增量与否不同）——posts/ 面差异文件清单与 token 级差异（总字数数字）存 `stale/` 副本 + S5c diff。
- 「恢复页引用的资源必须存在于本次产物」：字体子集/图片/CSS 由 post-steps 每构建在**完整 dist**（含恢复页）上重算/重扫（`subset-fonts` 全量字符扫描；图片 `referencedImages` 重放机制源码✔）；S5 清单比对未见悬空引用（判定行：`outputs/stale-refcheck.txt`）。
- Pagefind：链第 8 步每次对最终 dist 全量重索引 ⇒ 索引永远与本次产物一致 ✔实测（fragment 哈希每构建变化本身亦证明非持久）。
- 加密页：sitemap 剔除 hook 是 `astro:build:done` 后处理，运行于恢复后的完整 dist ✔——增量不绕过安全面；但**恢复页含旧密文/盐**属预期（内容未变），确定性豁免登记见 determinism。

## 4. 已识别的增量不可覆盖结构面（基线实测）

1. **非 `getStaticPaths` 路由永不复用**（Astro 语义）：首页/归档/term/feeds/llms/api/OG 等 —— 收益上限 = 文章页占比；13 篇站文章页仅 13/327 文件（OG 页 13 张同属静态渲染面）。
2. **MDX 文章页不恢复**：同输入下 `posts/mdx-example` 每构建重渲且字节漂移（内容哈希/propagated-assets 交互，INFERRED；根因见 determinism）。
3. 双进程共享 cacheDir：无崩溃但无完整性契约（见 benchmarks §4）。

## 5. Forensics 补充（S5，VERIFIED_RUNTIME）

- **正确的 token 级 stale 证明**：`outputs/stale-token-proof.txt` + 三份 posts/firefly HTML 副本（incr / digest-bodyedit / digest-fullforce）。正文加 8 词后 SiteStats 总字数由 **16,754 → 16,806**；digest 键增量构建的恢复页保持 **16,754**（陈旧），同输入 `--force` 全量构建为 **16,806**（正确）。该数字出现在每一篇含右栏 stats widget 的文章页——即数字陈旧是**站点级**而非单页问题。
- **full 键的 related-title 缺口**：`stale/incr` vs `stale/full` 的 posts/ 13 页全部字节不同，但归一化随机 widget id 后，文章正文区（`<div data-pagefind-body>` 起 10KB）逐字节一致；可见差异集中在 SSR 侧栏随机 id 与跨页共享统计，**未观察到相关卡片标题的语义陈旧**（该样本下 related 集合不含被改标题的 entry，或签名足够）。结论：full 键在样本上语义正确；标题入键仍属契约保守要求（防止 related 命中时的未来陈旧）。
- **真 URL 改名（frontmatter `slug:` 修改）**：s5-slugrename `posts/video/index.html` → `posts/video-slugr6/index.html`、`og/video*.png` 同步改名、`Pruned 1 stale file(s)`、allPostMeta/rss/atom/sitemap/llms 计数不变（13/13/32/23）——旧 URL 消失、新 URL 产出且派生面一致 ✔实测。
- **MDX 例外**：`posts/mdx-example` 每构建重渲且字节漂移；其 stats 数字（16,806）在其他文章中一致，但随机 id 与 MDX 内容面差异仍存——增量机制对该页无效（NOT_VERIFIED 具体根因）。
- **s2-digest-bodyedit vs fullforce**：digest 模式下除 firefly（编辑页）外，11 篇恢复页字节均与全量版不同，总字数差实证见上。
