# Suntory × Firefly 集成架构研究简报（Canonical Research Brief，2026-11-30）

权威来源：Skyline-Gazer/Suntory **#15**（正文含 Owner 逐轮澄清与冻结记录）。本简报按 Owner 2026-11-30 确认的 R1–R11 整合，冻结约束与验收清单原样保留；与 #15 冲突时以 #15 为准。研究尚未开始（blocked，见 §11）。

## R1 研究对象与定位

Suntory × Firefly 集成架构研究：以 Firefly（CuteLeaf/Firefly）为参照，为 Suntory（Astro 7 + Svelte 5 + Tailwind 4 主题，npm 包 `shirones`）提出一个 Hugo 风格、用户自有内容 + Page Bundles + npm 主题消费的统一内容架构。输出为**提案 + 证据**，不含任何产品实现。

## R2 内容布局对比

对比 flat Markdown vs leaf bundles（文章相对图片与任意附件）、可选 branch bundles、standalone pages、多语言内容与稳定 ID/slug；界定 site/theme 所有权，并保证开发模式与受支持部署模式下只有一种布局。评估 `content/`、`assets/`、`data/`、`public/`、可选 `i18n/archetypes/overrides/`、config 入口与生成目录；目录名是候选而非要求，保留 Astro public/dist 语义中仍有用的部分。

## R3 内容契约要素

在 R2 之上完整定义：schema/frontmatter、default/override 优先级、资源解析、URL 冲突与重复诊断、配置校验、用户扩展、特性专属数据与缓存、升级/迁移/回滚（**不得静默覆盖用户内容**）。

## R4 可行性 PoC（Matrix v2 验收后）

仅在 Matrix v2 验收之后，用隔离的一次性 PoC 验证最小可行 Astro-native 架构。优先复用既有 PoC 与成熟 API。在**干净外部消费者**（不是 workspace 链接）测试真实打包 npm tarball：content config/loader roots、package exports 与 .astro 组件、注入路由、文章相对图片/附件、全局资源、config 默认/覆盖、dev watching、生产构建、base path、重复 ID、升级时的用户内容保留。区分已验证的运行时/静态证据与推断；记录 blocker 与替代方案。不合并生产代码、不发布包。

## R5 i18n 契约（Hugo 启发，Astro 原生）

研究 Hugo 官方多语言模式（https://gohugo.io/content-management/multilingual/ 等）与 Astro 原生 i18n routing（https://docs.astro.build/en/guides/internationalization/），参照 PaperMod 与 Firefly 实际 i18n 代码/默认值。对比 filename language suffixes（page bundle 内）vs 按语言 content roots vs 显式 frontmatter translationKey，**选定唯一规范创作布局**与简单迁移策略，不允许多个竞争契约。调研共享/语言专属资源、稳定 locale/slug/翻译身份、BCP 47、站点标题/菜单/元数据、URL 前缀策略、fallback 与 SEO 行为。默认语言隔离：列表/计数、导航、搜索不混入其他 locale；不造假 locale 变体或空翻译页。

## R6 配置 UX / 架构（Hugo 启发）

研究 Hugo config（https://gohugo.io/configuration/introduction/）与目录结构、per-language/environment 设置及合并规则；对照 Firefly 固定版本 `src/config` + `src/types` 的 23 个配置模块（22 个 `*Config.ts` + `backgroundWallpaper.ts`，以 Matrix v2 基线复核为准）。比较单一根配置 `suntory.yaml / suntory.toml / suntory.json`（选一个规范默认）+ 按需拆分 vs 维持 TypeScript 现状；按用户关注点分组；识别不可序列化 TS 值（函数/导入资源/枚举）、特性开关与 secret 边界。产出公开 config/default/internal/data 的映射提案与迁移可行性。

## R7 AI-native 配置与创作（研究项，非强制运行时 AI）

Schema 优先：由单一权威运行时校验 schema 派生机器可读、带版本的 JSON Schema；编辑器补全/校验、描述、示例、default/enum/deprecation 元数据；确定性校验诊断（键/路径 + 可行修复）；可选轻量 `validate`/`inspect-effective-config` 命令；显式配置所有权与迁移规则。评估最小 agent-facing 文档/skill（指向权威 schema、受支持选项与示例）：普通 agent 能读用户配置、提最小 diff、校验并报告变更，不打开主题内部。用常见人/agent 任务（改站点标题、加 locale、切特性开关）做成本/收益评估；保持用户体验简单，**无强制 AI 运行时**。

## R8 分类法、归档与多语言 SEO

针对 Firefly 归档 query-filter URL 与百分号编码 CJK 标签的 UX/SEO 问题：核实固定版本 Firefly/Suntory 的实际路由、链接生成、客户端过滤、HTML、metadata、sitemap 与归档行为（不臆断所有 Astro 主题如此）。对比 build-time 独立 taxonomy index/term 路由（可选年/月归档路由 + 分页）vs 当前 query 过滤；默认稳定可读 ASCII slug（用户自定义、显式冲突处理；本地化/Unicode slug 是被评估的备选而非强制音译）；显示标签本地化并与稳定 term 身份/permalink slug 分离。评估轻量声明式 term registry（如可选 `data/taxonomies.yaml`）vs Hugo 式 term metadata bundles，以及低摩擦单语言/隐式 term 创作路径；若存在可靠替代，不强制注册每个 tag。定义 rename、aliases、重复/大小写/Unicode 归一化、保留段、未知 term 处理。同概念跨 locale 可识别（`ai` = 人工智能/Artificial Intelligence/人工知能）；canonical URL 前缀策略、同 term 语言切换、互惠 hreflang 仅限真实等价、本地化 title/description/OG、面包屑/内链、sitemap/feed；不盲目收录空/薄/分面组合。归档是时间线列表而非分类法；年/月路由、时区、可用性与收录跟随实际需求；路由能力 ≠ 强制导航项或保留全部特性（用 Matrix v2 与 Owner 范围决策）。验证遗留 `/archive/?tag=...` 链接的 canonical/redirect 策略（含静态主机限制：query 重定向可能需要主机规则，SSG 未必能对任意 query 发 301）与未知 term/404；无 blanket redirects、无重复 canonical 页。PoC 需验证：保留路由的真实 HTML（正确 locale 与文章链接、无 JS）、多语言同 term 稳定 ASCII URL、page 2+、空/未知 term 行为、冲突诊断、canonical/hreflang/sitemap 完整性、base path/trailing slash 与静态主机可移植性、构建时间/页数权衡。

## R9 原生增量构建、确定性输出与部署复用

参考 LyraVoid/Shirone#191 及 maintainer 实验 comment（closed ≠ 已实现，单独核实）；Astro 官方 `experimental.incrementalBuild`（7.2.0+，默认 false）的 cacheKey/失效/缓存恢复/清理/`--force`。先 profile 当前完整管线（含外部数据/资源前置后置），对比 cold full / warm full(并发) / warm incremental；优先原生机制，不写自定义增量构建引擎。评估默认/选择加入与不支持版本或缓存无效时的优雅回退。分析真实依赖扇出（body/frontmatter、bundle 相对资源与 includes/MDX、共享 layout/config、locale/翻译身份与 taxonomy/归档、导航/推荐/系列、sidebar 全局统计/日历、外部快照、日期、字体与图片输出）；per-route 数据 digest 必须覆盖真实渲染输入（不得单用 entry.digest 或全仓 SHA）。波动非关键全局 widget 仅在实测收益证明后保留为共享静态数据，且带 no-JS/无障碍/SEO/Swup 一致性检查；不得为缓存命中把核心内容/导航移入 JS。测试确定性输出（相同输入、随机 UI ID、时间戳、非确定性序列化）；保留密码学随机与安全边界；完整输出保持 standalone，删除/重命名/draft/alias/locale/term 路径与资源必须清理；sitemap/feed/搜索索引（Pagefind）一致；不假设部署平台（Vercel/Netlify/Cloudflare/GitHub Pages/自托管）差异，输出与平台解耦的可复用产物。

## R10 交付物与验收

- [ ] Matrix v2 已被 Owner 验收，并链接已固化的当前产品/上游引用。
- [ ] 带证据的对比研究报告，逐方向 adopt/adapt/reject 结论；评估复杂度与原生复用。
- [ ] 统一 Content Contract SPEC 提案（目录树、所有权、schema、路径/URL、资源优先级、配置、扩展、迁移/升级、部署契约）。
- [ ] 隔离 PoC 结果与可复现命令；记录限制与未验证声明。
- [ ] 提案契约 ↔ Matrix v2 Feature ID + 裁剪候选映射；区分与范围无关的地基和条件性的特性专属布局。
- [ ] 报告与证据链接到 #1/#3/#5/#9 与 Project #19；核对实际 Project 状态。
- [ ] **STOP：等待 Owner 对契约与范围的批准。**

附加验收（R5–R9 对应）：i18n 架构与 canonical content/locale 契约（含 fallback 与 SEO）；Firefly config 盘点与公开映射；最小 plain-data consumer config 与原生 Astro 集成/collection 入口 PoC（真实打包包测试，声明剩余必要 glue）；AI-native schema/诊断/agent 工作流可行性与成本收益；全部整合进同一 SPEC 并呈现 Owner 选项。

## R11 冻结约束与序列（Owner 冻结，2026-11-29）

四个必选整合维度：(1) Hugo 风格用户自有内容架构 / Page Bundles / npm 主题消费；(2) Hugo 风格 i18n + 简单创作 + Astro 原生路由；(3) 声明式配置 + 收敛 Firefly 碎片化公开配置（单一规范默认格式）；(4) AI-native 创作经 schema/确定性诊断/最小 agent 指引（无强制 AI 运行时）。

固定约束：one content layout、single `suntory-theme` package、user-owned content/config/assets、article-relative resources、no silent overwrite、native-first/simple architecture、default-locale isolation、no unnecessary frameworks。

候选 ≠ 批准：YAML + JSON Schema + 内部 TypeScript、locale 后缀 bundles、确切路径/config 键/CLI 命令均为比较中的偏好候选，**不是**已批准的实现选择；推荐契约前必须验证备选与 consumer PoC。实质扩 scope 或改冻结约束需 Owner 批准；候选之间的选择必须基于证据。

序列（不构成循环依赖）：#3 Matrix v2 验收 → 本研究 + 契约提案 → Owner 契约/范围决策 → #3 Trim SPEC/PLAN/实现 + #9 配套文档 → #4 采纳 → #5 实现/打包 → 最终验收。#5 消费契约而不重复研究；不得依赖 #3/#5 的完全关闭（避免循环）。

## 明确不做（非目标）

Product Trim、上游 PR 采纳、生产内容分离、打包、发布、部署（均不在 #15）；不产生 ADS consumer 报告；不写自定义路由引擎或强制 taxonomy 框架。

## 权威引用

- #15（scope 与全部 Owner 澄清）：https://github.com/Skyline-Gazer/Suntory/issues/15
- Matrix v2 冻结：`docs/evidence/2026-11-29-g3-cross-audit/v2/G3-Matrix-v2.md` @ `ed769139`；对账 `I-reconciliation.md`；未知 `unknowns.csv`
- 本简报与 #15 的差异：无实质差异；本简报为导航性整合，冻结语义以 #15 原文为准。
