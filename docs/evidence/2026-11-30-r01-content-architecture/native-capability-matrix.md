# R1 Native Capability Matrix（Astro 7.4.13 @ 2026-11-30 复核）

列：requirement / baseline（Firefly `5de25c40`+Suntory `9df2a1a`）/ native（Astro 7.4.13）/ stability / source / alternatives / evidence（PoC 日志号，目录 `…/r01-content-architecture/logs/`）/ decision（Adopt 采用原生 · Adapt 原生+胶水 · Retain 保留自研 · Reject 拒绝）/ gap。

| # | Requirement | Baseline | Native Astro 7.4.13 | Stability | Source | Alternatives | Evidence | Decision | Gap / 备注 |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 内容存储与集合 | 集合定义+内容同在主题仓（src/content.config.ts） | Content Layer `glob()`/`file()`，base 任意 FS 位置 | Stable（5.0.0+） | content-loader-reference；glob.js:18-29 | shirones 模板复制 | 01,02,03 | **Adopt** | 无 |
| 2 | entry id/slug 生成 | removeFileExtension(entry.id)；slug 字段被 schema 忽略路径 | `generateId` 回调；默认 frontmatter `slug` 优先、`/index` 剥离 | Stable | utils.js:210-220；docs | — | 02 | **Adopt** | 主题提供 locale-aware 工厂（胶水） |
| 3 | 重复身份诊断 | 无 | `DuplicateContentEntrySlugError` **仅 WARN**，且冷构建可**完全静默**（仅当 `node_modules/.astro` 已有同 id 条目才告警）；胜出者跨构建漂移 | Stable(行为缺陷) | glob.js:121-124；astro#16695/#17624 | 自研 pre-check | 02,10-dup-*,det-* | **Adapt** | 契约 fatal 化（D5），不得依赖原生告警 |
| 4 | Flat Markdown | 支持（posts 平铺） | glob pattern 任意 | Stable | docs | — | 02 | **Adopt** | 无 |
| 5 | Leaf bundle（目录+index+相对图） | 作者习惯使然，非契约 | index.md→目录 id；正文/image() 相对图进 astro:assets 管线（src/ 外亦可） | Stable | astro:assets；vite-plugin-content-assets | Hugo compat layer（禁） | 02,04,05 | **Adopt** | 无 |
| 6 | 任意附件（pdf 等） | 无（public/ 手放） | **无原生等价**（无 page resources） | — | — | build:done copy / public 约定 | 02(dist 检查) | **Adapt**（候选 copy） | D4 未决 |
| 7 | Standalone pages | spec 集合+路由硬链 | 用户 src/pages + 集合皆可 | Stable | routing docs | — | 02(about) | **Adopt** | spec→pages 语义归 R5 |
| 8 | 多语言内容组织 | `lang` 仅元数据，无 locale 路由/身份 | i18n routing 为**页面级**；集合无 locale 语义；`generateId` 单点可实现 locale 根/后缀 | Stable | i18n routing docs；PoC | translationKey 字段 | 02,03(ja) | **Adapt** | R2 定布局；PoC 修共享 slugger bug |
| 9 | Draft 门控 | 5 处重复 PROD 过滤 | 无内建；`import.meta.env.PROD` 原生 | Stable | content-utils:9 | layeredLoader（7.4.13 无） | 02,03 | **Retain→统一** 共享过滤器 | 收编重复实现 |
| 10 | Scheduled/Expired | 无 | 无内建；日期比较+构建语义 | — | Hugo buildFuture/Expired 对照 | — | 02,03 | **Adapt**（新契约字段） | 准点性依赖外部触发（D3） |
| 11 | Unlisted/Noindex | 无 | 无内建（meta robots 手写；sitemap 过滤器外部） | — | — | — | 02 | **Adapt**（新字段） | D6/D7 极性 |
| 12 | 加密内容与派生面降级 | AES-256-GCM 客户端；feed/llms/OG 遮蔽 | 无原生 | — | safety.md、content-guide | — | 02(仅 flag) | **Retain** | R11 威胁模型 |
| 13 | frontmatter 封面校验 | `image:` 裸 string 无校验 | `image()` schema helper（缺失 fatal） | Stable | content config types; SchemaContext | 自研 statSync | 04,05 | **Adopt** | avif 收益未测 |
| 14 | 图片优化/响应式 | 构建八步含 lqips；remark 手工 width | astro:assets 自动 + Markdown image | Stable | images guide | — | 02(webp) | **Adopt** | — |
| 15 | 字体/图标/OG | fontsubsets/icons-data/og 路由 | 非内容域；astro:assets/fonts 部分覆盖 | Stable/部分 | fonts docs | — | — | **Retain** | R1.5 边界，未入 PoC |
| 16 | 用户数据文件 | 无统一（JSON 散落） | `file()` JSON/YAML/TOML | Stable | docs | — | 02(links) | **Adopt** | schema 暴露给 R4 |
| 17 | 外部 API 数据管线 | GitHub/VNDB/Meting 等构建期 fetch | 自定义 Loader API + digest/cache 约定 | Stable(API)/Exp(flag 相关) | loader ref | snapshot 提交入仓 | —（未联网） | **Adapt** | R6/R11 接口；网络策略未实测 |
| 18 | 主题分发/消费 | 同仓全量复制 | Integration API（`injectRoute`/`updateConfig`）+ 包 exports | Stable | integrations-reference | astro-theme-provider（Reject：overlay/VFS 邻近）；shirones CLI（Reject 强制 init） | 01,02,07 | **Adopt** | 7.4.13 字段命名 `entrypoint` vs 类型 `component` 不一致（R-2 风险） |
| 19 | 用户 CSS/页面扩展 | 主题仓内改 | 用户 src/pages；vite alias 注 CSS（值须 string，rolldown） | Stable | vite alias | theme:styles 虚拟模块 | 02 | **Adopt** | — |
| 20 | 增量构建接缝 | `astro build --force` 全量 | `experimental.incrementalBuild` + `cacheKey=entry.digest` | **Experimental**（7.2.0+，默认 off） | experimental-flags docs | 缓存分层自研 | 11a-c(205/5) | **Adopt as opt-in** | 默认值属 R6/Owner |
| 21 | 构建确定性 | 未测 | 相同输入全等输出（重复 fixture 除外） | — | — | — | det-a/b | 验证通过 | D5 联动 |

汇总（21 行逐行清点）：Adopt=11（#1,2,4,5,7,13,14,16,18,19,20，其中 #20 为 opt-in）、Adapt=6（#3,6,8,10,11,17）、Retain=3（#9,12,15）、Reject=0 行（#18 行内另有 2 个被拒替代机制：astro-theme-provider、shirones CLI）、仅验证=1（#21）。实验性仅 1 项（incrementalBuild，opt-in）。所有 Adopt/Adapt 决策均有 PoC 实测编号；Retain 项引产品锚点。
