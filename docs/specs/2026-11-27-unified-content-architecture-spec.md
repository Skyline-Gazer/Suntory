# SPEC — Suntory Unified Theme & Content Architecture


- **Status:** REVIEW（未记录 Owner 批准）
- **Created:** 2026-11-27
- **Updated:** 2026-11-29（Track B 提案）
- **Baseline:** Firefly `5de25c40cf3778451107dd2508e869536dac27ad`、Shirone `2a91f32510384f7c26dfa5984ab47721a836ecf2`
- **Project:** [Suntory Development #3](https://github.com/users/markd3ng/projects/3)
- **Related:** [Implementation PLAN](../plans/2026-11-27-unified-content-contract-plan.md)

研发交付物存放于 `audit-and-analysis`；正式、已落地的产品契约留在产品分支。遵循产品分支 `rules/project-rules.md` §13。

## Track B · 当前审阅提案

历史输入：[Shirone-only SPEC 固定版本](https://github.com/markd3ng/Suntory/blob/3e286198d85480909b79e028b3d2767634263ccb/docs/specs/2026-11-27-unified-content-architecture-spec.md)。下方历史正文保留既有审阅记录，本节取代其中的技术提案。审批闸门仍见 §10。

### 目标与所有权

- 以 Firefly 保留的产品面、组件与 Swup 生命周期为候选基座。站点拥有 Astro 项目、内容、配置、数据和自有媒体；主题依赖拥有默认配置、主题资产、路由实现与渲染组件。
- `astro.config.mjs` 显式启用主题。使用 Astro `injectRoute` 和用户入口注册一个 `glob()` schema factory。Linked 和 npm tarball 读取同一站点目录，无构建前内容同步。两种模式必须保留同一接口和输出语义。
- 站点透过显式 config 数据覆盖主题默认值，只开放经验证的具名组件槽。Layout 覆盖必须保留 `<head>` 与 Swup 壳层契约。公开文件仅在站点 cache 暂存，同路径站点文件优先。站点作者文件及已安装包不可在构建或 dev 中改变。

### 内容和迁移契约

- 候选集合为 `posts`、`spec`、`dynamic`、`projects`。共用 Firefly schema；正文按集合支持 Markdown/MDX，正文图与 MDX import 由 Astro 处理。封面、社交图片和站点数据需独立验证。保留必需 `spec` 页面的诊断和缺省行为。
- `posts.id` 是路由键。显式 `slug` 优先，其余 ID 由 Astro 文件路径产生；路径改名可能改变 URL。迁移干跑必须列出 ID、旧 URL、新 URL、冲突与批准的重定向。正式发布必须对重复 ID 中止并报告两处来源。已发布地址必须保留或有明确 301 映射。
- 保持 `published`／`updated`、草稿、置顶、标签、分类、语言和系列排序的可观察语义。迁移必须显式映射历史字段（含 moments/dynamic、系列数据、日期与旧 permalink），对无法映射的值报错。草稿正文及元数据在生产 HTML、RSS、Atom、Pagefind 均不可暴露。

### 验收与批准

- 同一夹具验证 source、linked、真实 tarball 的 dev 和生产命令；比较路由、首屏/切页、资源、Pagefind、RSS/Atom、SEO、用户覆盖和草稿。保留构建时长、包体、实际依赖树、失败记录和截图。
- npm 升级与回退在同一站点只更换包版本；验证输出版本及用户文件、当前包在每一步前后的逐项哈希。测试受支持的 Node/OS、部署目标、子路径及生产依赖安装；差异须可重复、可诊断。
- [Track B 研究与限制](../analysis/2026-11-28-firefly-theme-integration-research.md) 为提案证据。Owner 批准候选基座、保留功能、首发平台、迁移和公开覆盖面后，方可记录 Gate 3；正式实现另需 Gate 4。增量构建作为未来兼容输入，不进入本次工程范围。

### 实证状态（2026-11-29，PoC）

以下为同一夹具在 `link:` 与真实 tarball 两种消费、dev 与生产预览两条链路上的实测结论，证据见 [证据索引](../evidence/2026-11-28-firefly-theme/README.md)，决策见 [ADR](../analysis/2026-11-29-firefly-theme-architecture-decision.md)。状态仍为 **REVIEW**，未实施。

- **VERIFIED_RUNTIME** 上述“目标与所有权”“内容和迁移契约”中除下列三项外均已按提案行为运行：同一站点目录、零构建前同步、`injectRoute` 路由、单 schema 工厂、显式覆盖槽、`public` 站点优先、草稿生产不可见、系列与 `lang` 语义、OG 原生渲染、Pagefind 双语索引、Swup 壳层保持。
- **契约缺口（必须由集成层补齐）** 重复 `slug` 当前静默覆盖、无告警；主题/站点必须在构建前做 `id` 唯一性 fail-fast，不能依赖 Astro 的 `prerenderConflictBehavior`。
- **契约缺口（必须由集成层补齐）** 内容根相对的 frontmatter 图（封面、项目图）在消费方不可解析：`src/utils/schema-image.ts` 的 `import.meta.glob("../**/*")` 以主题包内 `src/` 为根，而站点内容在其外部，`loadLocalImage()` 只打印 `[schema-image] 图片资源未找到` 并返回 `null`，封面与结构化数据图被静默省略。正文相对图走 Astro 资源管线，不受影响。集成层必须把这种情况变成构建期显式错误，或在文档中明确只支持站点 `public/` 绝对路径与远程 URL。`og:image` 始终使用生成的 `/og/<id>.png`。
- **兼容限制** 链接模式要求站点目录与主题目录共享非根祖先；跨根场景只能使用 tarball 模式。集成应给出显式诊断而不是上游的 `No cached compile metadata found`。
- **NOT_VERIFIED** Firefly 完整发布流水线（FF-6）与本项目部署链路的一致性、子路径部署（FF-16）、标签空白（FF-13）。

---

以下 §1–§11 为 Shirone-only 历史正文。§10 的审批闸门继续有效。

## 1. Background

Suntory 是基于 Shirone 的 Astro 博客主题项目，支持两种使用方式：

- **Source Mode**：直接使用主题源码，可采用本地内容或独立 Git 内容仓。
- **npm Package Mode**：主题作为 npm 依赖（`shirones`）安装，用户通过独立 Astro 项目管理博客内容。

两种模式目前存在内容目录、配置文件位置、Schema 定义及资源处理方式上的差异。
本阶段目标不是重写博客引擎，而是利用 Astro 原生机制与已有实现，建立统一、稳定、可迁移的内容组织规范。

## 2. Primary Objective

**One Content Contract, Multiple Theme Delivery Modes.**

无论主题安装或部署方式如何，用户内容遵循同一组织规范，至少覆盖：

1. 内容目录结构
2. Astro Content Collections
3. Frontmatter Schema
4. Markdown / MDX
5. 文章与媒体资源引用
6. 结构化站点数据
7. 站点配置与主题配置边界
8. 内容标识、Slug、Permalink
9. 内容迁移与升级兼容性

Source Mode 与 npm Package Mode 的差异只能存在于主题加载、构建集成及必要的内容适配层，不得形成两套用户内容格式。

## 3. Non-Goals

不重写 Astro Content Collections；不开发独立 CMS；不开发新博客引擎；
不大规模重构主题源码；不迁移旧 ALNILAM；不做 UI/组件/视觉重构；
不发布 npm 包；不部署生产环境；研究结论不自动授权实施。
优先复用 Astro 官方 API、现有 Suntory 实现与成熟构建机制。

## 4. Current Architecture Audit（要点）

- **4.1 Content Collections**：`src/content.config.ts` 与 `src/integration/collections.ts` 分别定义 Posts / Moments / Series / Spec Schema，需确认字段、默认值、MD/MDX 支持、ID/Slug/Permalink、分类标签语言系列归属的一致性，并判断能否用单一 Schema 导出消除重复定义；区分实际缺陷与维护风险。
- **4.2 Content Directory**：比较 Source Local / Source External / npm Package 三种内容来源；区分用户长期保存目录、Astro 实际读取目录、构建临时文件；不得因 Astro 构建路径不同要求用户维护不同内容结构。
- **4.3 Asset Management**：审计文章相对图片、Markdown/MDX 图片、`src/assets`、`public`、图片压缩转换、字体子集、附件、构建期生成资源；验证同一份 Markdown 在不同模式下图片路径不变。
- **4.4 Configuration**：审计 Source Mode `src/config`、External Content YAML、npm Package `shirones/config`、用户覆盖、默认值优先级、升级兼容性；明确用户配置与主题包配置边界。
- **4.5 Existing Synchronization**：审计 `scripts/content/resolve-source.mjs`、`scripts/content/sync.mjs`、`shirone.content.json`、`docs/content-separation/`、`docs/npm-package-mode.md`、`docs/packaging-contract.md`；判断哪些同步确有必要、哪些只是历史约束。

## 5. Architecture Alternatives

- **Option A — Astro-Native Content Layout**：以 Astro 标准 `src/content/` 为用户内容规范。
- **Option B — Independent Content Root**：独立 `content/ assets/ data/ config/` 作为用户内容规范，经适配器接入 Astro。
- **Option C — Existing Architecture Consolidation**：最大程度保留现有目录与同步机制，仅消除重复 Schema、配置分歧与必要路径差异。

每种方案按以下标准比较：用户理解成本、初始化复杂度、主题升级成本、内容迁移成本、Astro 原生兼容性、npm Package 兼容性、Windows/macOS/Linux 兼容性、Cloudflare/Vercel 构建兼容性、维护成本、对现有内容的破坏程度。**最终只推荐一种主方案并说明排除其他方案的理由。**

## 6. Proposed Content Contract（研究起点，非预先批准）

```text
content-root/
├── content/   (posts/ moments/ series/ spec/)
├── assets/    (images/)
├── data/
├── public/    (images/)
└── config/
```

无论选择哪种方案，必须保证：内容与主题代码所有权分离；内容目录不依赖主题 npm 包内部路径；不要求编辑 `node_modules`；不要求升级时复制文章；不要求维护重复 Schema；目录规范有明确版本兼容策略。

## 7. Validation Requirements

设计共用测试 Fixture，至少包含：普通 Markdown 文章、MDX 文章、含相对图片的文章、带分类/标签的文章、带语言字段的文章、带自定义 Permalink 的文章、带草稿标记的文章、Series 及关联文章、Moments、Spec 页面、用户站点配置、静态资源与结构化数据。

验证矩阵（三列均 Required）：

| Test | Source Local | Source External | npm Package |
| --- | --- | --- | --- |
| 读取同一份内容 | Required | Required | Required |
| Schema 一致 | Required | Required | Required |
| 图片引用正确 | Required | Required | Required |
| Slug / URL 一致 | Required | Required | Required |
| 构建成功 | Required | Required | Required |
| 内容文件无修改 | Required | Required | Required |
| 主题升级不覆盖内容 | Required | Required | Required |

每个验证必须说明实际执行情况；未运行的测试标注 `NOT VERIFIED`，不得写成通过。

## 8. GitHub Project Governance

使用现有 Project #3（https://github.com/users/markd3ng/projects/3），禁止新建重复 Project。
先检查现有字段、状态、任务；Issues 功能关闭时在具备权限的情况下启用；工具无法操作则明确报告阻塞。
建立研究任务（已有等价任务复用）：R1 Audit Existing Content Architecture、R2 Consolidate Content Schema Design、R3 Review Assets, Data & Configuration、R4 Research Cross-Mode Build Compatibility、R5 Evaluate Unified Content Architecture、R6 Produce SPEC, ADR & Research Report（均 P0，关联 Project #3）。
每任务含 Scope / Current Evidence / Research Questions / Deliverables / Acceptance Criteria / Dependencies / Status；初始 Todo。

## 9. Deliverables

A. AS-IS Architecture Report；B. Gap & Risk Register；C. Architecture Decision Record；
D. Unified Content Contract SPEC；E. Implementation PLAN Proposal（实施顺序、依赖、测试、Stop Gate）；
F. Final Research Report（Project/Issues 状态、证据链接、未验证项、推荐方案、待批准决策）。

## 10. Stop Gates

1. **Gate 1 Governance Ready**：Project #3 对齐，研究任务建立且不重复。
2. **Gate 2 Research Complete**：完成审计、差异分析、方案比较与推荐，提交研究结果。
3. **Gate 3 SPEC Approval**：用户确认最终内容组织规范；未通过不得进入产品源码重构。
4. **Gate 4 Implementation Authorization**：获得明确授权后，依据批准的 SPEC 生成正式实施 PLAN 并进入开发。

## 11. Reporting Requirements

汇报时机：Project 初始化后、现状审计完成后（不等反馈继续）、发现重大架构冲突时（等待决策）、最终研究完成后（停止等待批准）。
所有结论区分 VERIFIED / INFERRED / NOT VERIFIED；不允许以“理论可行”代替真实的构建或兼容性证据。
