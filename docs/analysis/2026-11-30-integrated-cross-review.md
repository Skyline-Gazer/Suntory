# Integrated Cross-Review — 2026-11-30

- **Status: REVIEW_READY after D1–D6 closeout correction**（等待 Owner 最终复审与冻结；不批准架构、不执行 PoC、不进入 Implementation PLAN）
- 分支：`research/integrated-cross-review`，自 canonical `audit-and-analysis` `a1732e98a7297c2903807ccafd874421dc34fd04` 派生
- 输入：R1–R11 全部冻结交付（12/12 PASS / FREEZE）、Matrix v2 `ed769139`、Brief `a1732e98`、Ledger v2 与后续 freeze/correction/handoff 评论
- 本轮只做只读核验、跨维度综合与协议定义；未修改产品代码、未合并任何研究分支、未发布、未部署、未批准任何 Owner Decision

---

## 1. Executive Summary

### 1.1 结论

十一份冻结研究可以收敛为**一个最小充分架构**：Astro 原生 Content Layer + Integration API 承载主题，Site 拥有内容/资源/接线文件，Theme 作为单一 npm 包 `suntory-theme` 提供工厂、schema、路由注入、配置加载与 UI；所有发布出口（HTML、列表、taxonomy/archive、RSS/Atom、sitemap、Search、OG/JSON-LD、`llms.txt`、`llms-full.txt`、Markdown mirror）消费**同一个 Publication Record 与同一组 surface predicate**。

该架构**不需要**新的内容引擎、overlay/VFS、Hugo 兼容层、并行发布框架或强制 CLI。需要自研的只有六类有明确证据支撑的最小代码：重复身份 fatal 检查、locale-root `generateId` 胶水、共享资格过滤器/单一受保护渲染器、附件 copy 的安全前置、生命周期适配器（若采用 ClientRouter），以及配置的加载/合并/迁移薄层。

### 1.2 覆盖统计（全部由结构化文件生成）

| 交付 | 行数 | 结果 |
|---|---|---|
| 唯一跨维度组合 | 55/55 | 34 DEPENDENCY（含 6 带 NEEDS_OWNER_DECISION/NEEDS_POC）、9 CONSISTENT、6 CONFLICT、3 OVERLAP、3 NO_DIRECT_INTERACTION（其余原 NO_DIRECT 已按真实共享契约改判 DEPENDENCY） |
| 研究输入 | 12/12 | 全部 SHA 与远端 ref 一致；报告/SPEC 内容哈希已记录 |
| Matrix v2 Feature | 82/82 | 81 可判域 + 1 DOC_ONLY；逐行映射契约与 Trim 类别 |
| 残余台账 | 112 | RH 34（含 RH-33.5）、SEC 35、C 8、OD 8、E 9、B 8、G3-U 10 |
| Native Capability | 50 | ADOPT 10 / REUSE 8 / ADAPT 9 / THIN_ADAPTER 11 / CUSTOM_REQUIRED 8 / DEFER 4 |
| 复杂度与复用 | 25 | REJECT 12、DELETE/CONSOLIDATE/QUALIFY 5、其余 ADOPT/DEFER |
| Owner Decisions | 25 | 8 原始 OD + 17 ICR；21 READY_FOR_OWNER_DECISION、3 NEEDS_SHARED_POC、1 DEFERRED |
| Shared PoC Gates | 12 + 3 prerequisites | 全部具备正向/负向控制、判定与证据路径；Q-FIXTURE/Q-PKG/Q-SP |

### 1.3 最重要的五个判断

1. **统一 Content Contract 可行，但权威只能有一个**：R1 的 entry 身份、R2 的 translation identity、R5 的 term identity、R7 的三谓词、R8 的 Single Publication Model、R11 的 surface matrix 必须合并为一份 Record + 一张资格表；当前基线有四处独立实现（`getSortedPosts`、sitemap filter、llms 内联、feed-utils 分支），是本轮确认的最大结构性缺陷来源（AC-11）。
2. **加密与逐字节确定性不能同时成立**：现有 `(slug,password)→(salt,IV)` 导致 GCM keystream 复用（SEC-R11-03）。加密产物必须明确豁免 byte determinism；标准 AEAD + CSPRNG salt/nonce + 经审查 KDF 是唯一推荐方向（OD-05 未批准）。
3. **R3 的 server-module “隔离”必须撤销表述**：实测可被客户端页面 import 并渲染合成凭据（SURF-070 / RH-33.5）。取消不必要的 server 虚拟模块、保留 client default-deny 投影、用构建守卫作回归门（OD-01）。
4. **ClientRouter 仍是候选，不是结论**：canonical `9df2a1a` 的 B/C/D 变体未重建（RH-27）；旧树 parity 只能作 prior-art。在 SHARED PoC 完成 canonical parity 前不得替换 Swup。
5. **R7 是 Owner 强制能力，不得缩减**：`llms.txt`、`llms-full.txt`、每页 Markdown mirror、按 locale 隔离、全量 eligible 内容、无静默截断。当前基线只有 recent-20 的 `llms.txt`。

### 1.4 未批准、未执行、未关闭

- OD-01–08 与 ICR-OD-01–17 全部未批准。
- Shared PoC 未执行；本文件只定义协议。
- 全部已确认 SEC 缺陷保持 OPEN：SEC-R11-01（高危）、02、03、04、12、13、15；SEC-R11-16 仍为工具残余。研究冻结不等于安全验收。
- RH-01–RH-33 全部保持 OPEN；NOT_VERIFIED 未转换为 PASS。
- 未修改任何冻结报告、证据或产品代码；未合并研究分支；未创建实施 issue。

---

## 2. 冻结输入与证据完整性

### 2.1 固定点核验

| 项 | SHA | 核验方式 | 结果 |
|---|---|---|---|
| 产品基线 | `9df2a1a2ebe895c277ea267434476acff7758fd6` | 本地对象 + `refs/heads/main` | MATCH |
| Firefly 上游 | `5de25c40cf3778451107dd2508e869536dac27ad` | 本地对象 + `refs/heads/master` | MATCH |
| Firefly-Docs | `f4559e6008040a86ca34981b2c1103dadffc9fb4` | GitHub API `commits/main` | MATCH |
| Matrix v2 | `ed769139d4cd8145c45d95013df5711a51dae592` | 本地对象 + 文件哈希 | MATCH |
| Research Brief | `df9fcbbb…` @ `a1732e98` | blob id + sha256 | MATCH |
| Closeout Errata | `cadc08e0…` @ `a1732e98` | blob id + sha256 | MATCH |
| R1–R11 | `181722bb / 34b4670c / 93b08710 / 3fe0da7a / 0c4e09d7 / b5e4a658 / 629ca2ac / 5456ee8a / 413d15d3 / be145156 / abe3409f` | 本地分支 + `git ls-remote canonical` | 11/11 MATCH |

逐项路径、字节数、SHA-256、证据 tree pin 与远端回读见 `frozen-input-manifest.tsv`（33 行：12 条 prompt-level + 21 条 supporting）。

### 2.2 冻结过程核验

- #3 Owner Acceptance `7267208979`：Matrix v2 作为冻结研究输入，Gate A 解除；明确不授予 Scope/Trim/PR/实施。
- #15 Ledger v1 `7268941759`、Ledger v2 `7269104811`、P3/RH-33 `7269204709`、P7 `7269240885`、状态纠正 `7269284252`、P3 冻结 `7269584258`、P9 `7269427020`、P10 `7269675970`、P1 `7269751811`、P11 首轮 `7270151430`、P11 定向修正 `7270956649`、D1–D3 `7271184634`、最终冻结 `7271282569` 全部读取。
- 最终状态：**12/12 P0–P11 PASS / FREEZE；11/11 维度冻结**。冻结是研究交付验收，不是安全/产品验收、架构批准或分支保护。
- Project #19 实读：#15 In Progress、#3 In Review、#5/#4/#8 Todo、#7/#9 In Progress；未据 API 推断完成度。

### 2.3 输入偏差

无。远端分支未领先或落后于 Owner 冻结 SHA；未使用任何更新版本替代冻结输入。`923da07e`（Shirone 血统）仅在 R6/R7/R10 与 R1 复用候选中以 prior-art 出现，未作为产品基线。

---

## 3. 统一候选架构与数据流

### 3.1 架构原则

1. **Site owns content, assets, glue**：`content/`、`public/`、`src/pages|components|styles`、`src/content.config.ts`、`astro.config.mjs`、`package.json`。
2. **Theme owns behavior**：类型化默认值、schema、loader 工厂、路由注入、配置加载、UI、字典。
3. **一个 Record，多个 projection**：所有出口只读同一 Record 与同一 predicate 集，禁止各自拼路径或各自解释状态。
4. **Native first**：Content Layer、`astro:assets`、`getStaticPaths`、静态端点、Integration API、`@astrojs/sitemap`、`@astrojs/rss`、Pagefind 优先；自研仅限无原生替代且有实测缺口的部分。
5. **Fail closed**：缺失/不可读/未扫描/未知状态不得降级为 PASS 或静默跳过。

### 3.2 数据流

```mermaid
flowchart LR
  subgraph Site
    C[content/posts,pages,data]
    P[public/]
    Y[suntory.yaml]
    A[astro.config.mjs]
    CC[src/content.config.ts]
    X[src/pages,components,styles]
  end
  subgraph Theme["Theme package suntory-theme"]
    L[config loader\nparse->validate->merge]
    F[collection factories\nloader + schema]
    R[Publication Record\nid/translationId/locale/status]
    E[surface predicates\npublication/search/llm]
    RT[injected routes]
    UI[UI + dictionaries]
  end
  subgraph Outputs
    H[HTML]
    T[lists/taxonomy/archive]
    S[sitemap]
    FE[RSS/Atom]
    SR[Pagefind]
    O[OG/JSON-LD]
    I[llms.txt]
    IF[llms-full.txt]
    M[Markdown mirrors]
  end
  A --> L
  Y --> L
  C --> F
  P --> H
  CC --> F
  F --> R
  R --> E
  L --> RT
  L --> UI
  RT --> H
  E --> H
  E --> T
  E --> S
  E --> FE
  E --> SR
  E --> O
  E --> I
  E --> IF
  E --> M
```

关键接缝：

- `generateId` 是 URL/GUID/cacheKey/translationKey 默认值的唯一派生点。
- 生命周期判断集中在 `status`（published/draft/scheduled/expired/unlisted/noindex/protected）与三个谓词；任何出口不得另行判断 `password`、`draft` 或标签。
- 受保护内容只有一个渲染器；列表、taxonomy、archive、分页共用。
- 加密产物的缓存与确定性走独立豁免通道，不与公开产物共用 byte-determinism 断言。

### 3.3 与基线的差异

| 能力 | 基线 `9df2a1a` | 候选架构 |
|---|---|---|
| 内容入口 | `src/content/posts`，集合内联 | `content/`，主题工厂 + context schema |
| 配置 | 23 个 TS 模块，450 叶 | 单一 `suntory.yaml`（偏差）+ 类型化默认值 |
| 身份 | `id` 部分使用，URL 另拼 | 六元组单源，重复 id fatal |
| 生命周期 | 5 处重复 PROD 判断 | 一个 record + base eligibility + 5 个 surface predicate |
| 加密派生面 | 4 处独立逻辑 + post-build 正则 | 单一受保护渲染器 + 资格表 |
| 出口 | feed/sitemap/llms 各自实现 | 同一 record 的 projections |
| 打包 | 仓库克隆 / `firefly` 包 | 单一 `suntory-theme` tarball + exports |
| 构建 | 每次 `--force` | 普通 build；incremental opt-in |

---

## 4. R1–R11 整合结论

| 维度 | 冻结结论 | 对统一契约的贡献 | 主要缺口/残余 |
|---|---|---|---|
| R1 Content | 用户拥有内容；Content Layer + Integration；一个共享资格过滤器；重复 slug 必须 fatal | CC-1..CC-10、六元组身份、INV-1..3 | 附件无原生发布路径（RH-20）；MDX×generateId 未验 |
| R2 i18n | 原生 i18n 不生成页面且 fallback rewrite 混合语言；locale registry + theme 路由 + translationId | C-L1..L6、A1–A14、U1–U8 | 主题单语言开销、Pagefind 多语言、ClientRouter 切换（RH-01/02/03） |
| R3 Config | 一个 `suntory.yaml`、TS 默认值、两阶段 schema、loader、客户端白名单 | 配置格式/合并/版本/迁移 | RH-33 全部；pnpm/Windows/多 locale/450 键迁移 |
| R4 AI-native | 一个 strictObject schema；`astro sync` 派生 JSON Schema；只读 validator；`content-index.json` | C1–C10、诊断形状 | 编辑器 GUI；索引与 F-82/F-70 合并未决 |
| R5 Taxonomy | 静态 term 路由；identity/label/slug 解耦；真实 hreflang；alias stub | 路由拓扑、canonical、robots、别名 | 宿主 301、真实抓取、Hugo term translationKey（RH-06/07） |
| R6 Build | `--force` 与 incremental 互斥；digest-only cacheKey 不可靠；L1/L2/L3；37+16 漂移 | 缓存键、失效矩阵、确定性门 | 规模、损坏恢复、平台端到端（RH-09/10/11） |
| R7 LLM | 三件套 + R7 三谓词（并入统一 base+5）+ 每 locale 全量 + 硬排除加密 | LLM 出口契约、发现链接、确定性排序 | 真实消费端、MDX、MIME、万篇（RH-19） |
| R8 Publishing | Single Publication Model；sitemap/RSS/Atom 语义缺口；GEO 无捷径 | 14 条不变量、feed/sitemap 规则 | XSD/阅读器、真实爬虫、GUID 稳定性（RH-07/17） |
| R9 Authoring | starter + 包；npm/pnpm 一等；升级/回滚零覆盖；打包白名单 | 消费者契约、依赖分类、验收协议 | 目标包不存在 → NOT_VERIFIED（RH-24/25） |
| R10 Frontend | canonical Swup 监听器增长 + 滚动丢失；ClientRouter 仅在旧树 parity | 生命周期适配器契约、replay 清单 | canonical B/C/D 未重建（RH-27）；WebKit/Firefox（RH-28） |
| R11 Security | 威胁模型 S-1..S-4；SEC 35 项；加密方向 D1 修正；scanner v3 | 信任边界、资格矩阵、加密策略 | SEC-01/02/03/04/12/13/15 未修；SEC-R11-16 OPEN |

**整合判断**：十一份研究在“内容所有权、身份、资格、原生优先、安全优先”上一致；真正的分歧集中在六个点（第 5 节），其余是依赖或重复实现，不应误判为架构冲突。

---

## 5. 跨维度冲突与处置

55 个组合的状态分布见第 1.2 节；完整字段见 `cross-dimension-matrix.tsv`，冲突与重复机制见 `architecture-conflict-register.tsv`（22 行）。

### 5.1 六个真实冲突

| ID | 冲突 | 处置建议 | 状态 |
|---|---|---|---|
| AC-01 / C-01 | R6 字节确定性与加密安全 | 加密产物豁免；标准 AEAD + 随机 salt/nonce；确定性加密仅作独立待审候选 | OD-05 待裁决 |
| AC-02 / C-02 | noindex 在 feed/llms 的极性 | 统一为“不进入发现面”，或保留现值并显式可选 | OD-03 |
| AC-03 / C-03 | 加密条目标题是否进入 `llms.txt` | 默认降级标题+链接；`llms-full`/mirror 硬排除 | OD-04 |
| AC-05 / C-05 | R3 “server module 隔离”表述 | 撤销表述；删除不必要的 server 模块；守卫作回归门 | OD-01 |
| AC-09 | unknown key 严重级 | config=error，frontmatter=warning，缺目录=warning | ICR-OD-04 |
| AC-19 | incremental 默认与 `--force` | 默认关；移除 `--force` 默认；先修确定性 | ICR-OD-08 |

另有 `AC-06/C-06`（受保护卡片回退正文）是**缺陷**而非设计冲突，直接进入 #7；`AC-07/C-07`、`AC-08/C-08` 已由契约消解。

### 5.2 三个重复机制（必须合并）

1. **三个元数据索引**：R4 `content-index.json`、F-82 `allPostMeta.json`、F-70 `dynamic.json`，与 R7 的 llms 工件部分重叠 → 一个索引 + 一组 llms 工件（ICR-OD-07）。
2. **四处资格实现**：`getSortedPosts`、sitemap filter、llms 内联、feed-utils 分支 → 一个 Record + predicate（AC-11，契约不变量，不需 Owner 裁决）。
3. **两套 schema 派生**：R3 TS→JSON Schema 与 R4 zod→JSON Schema → 按工件类别各用一套，命令族合并（ICR-OD-13）。

### 5.3 明确不是冲突的依赖

- R1↔R10、R3↔R5、R4↔R6、R4↔R10、R6↔R10、R7↔R10、R8↔R10、R9↔R10 无直接数据契约；已逐项写明理由，未记为冲突。
- R5 依赖 R2 的翻译图、R8 依赖 R2/R5、R7 依赖 R2 的 prefix，均属正常依赖顺序，不是架构对立。

---

## 6. Native-first 与复用分析

### 6.1 决策分布

`native-capability-matrix.tsv` 50 项：ADOPT_NATIVE 10、REUSE_EXISTING 8、ADAPT_EXISTING 9、THIN_ADAPTER 11、CUSTOM_REQUIRED 8、DEFER 4、REJECT 0 行（被拒替代写在行内）。

### 6.2 六类 CUSTOM_REQUIRED 及其唯一理由

| 机制 | 为什么原生/现有/依赖不够 | 规模 |
|---|---|---|
| 重复身份 fatal 检查 | Astro 7.4.13 冷构建静默、warm 才 WARN，胜者跨构建漂移 | 构建前预检，几十行 |
| locale-root `generateId` + 注册表语义 | Content Layer 无 locale/translation 概念 | 工厂胶水 |
| 共享资格过滤器 + 单一受保护渲染器 | 基线四处独立实现，已产生 SEC-R11-01 | 一个模块 |
| 附件 copy（若采纳） | bundle 附件实测 404，无原生发布路径 | `build:done` copy + containment |
| 生命周期适配器（若采用 ClientRouter） | 原生 router 不重放主题/滚动/焦点状态 | 1 个 adapter + 逐点退役桥 |
| 配置加载/合并/迁移 | Astro 不读 YAML 作为主题配置 | `yaml@2` + `ajv@8` 薄层 |

### 6.3 复用清单

- Astro：Content Layer（`glob`/`file`）、`astro:assets`、`getStaticPaths`、静态端点、Integration API（`injectRoute`/`updateConfig`/`addWatchFile`/`injectTypes`）、`astro:env`。
- 官方集成：`@astrojs/sitemap` 3.7.6（`serialize`）、`@astrojs/rss` 4.0.19、`@astrojs/check`。
- 生态：Pagefind 1.6、`yaml@2`、`ajv@8`、`ts-json-schema-generator`、`sanitize-html`（已在依赖树）。
- 既有产品：Atom builder（修复而非替换）、加密 UI 机制（换派生）、Markdown 插件管线、i18n 字典（修复 zh_CN fallback）。
- 上游/旧树：`923da07e` 的 llms 结构仅作 reference，需 SHA/diff 后选择性复用，不作为产品能力。

### 6.4 明确拒绝

overlay/VFS、Hugo 兼容层、自定义内容/路由引擎、并行发布框架、第三方 llms 框架、自定义增量引擎、自定义 sitemap 生成器、自动音译 slug、内容 fallback rewrite、强制 CLI/CMS、deterministic 加密作为规范方案。

---

## 7. 统一 Content Contract 候选结构

> 本节是候选结构摘要，不是最终 Integrated SPEC；字段名、目录名、键名均为候选，未获 Owner 批准。

### 7.1 目录与所有权

```text
site/
├── content/
│   ├── posts/                  # 按 locale 根组织；leaf bundle 与 flat md 并存
│   │   ├── hello-world/        # index.md + 相对图片 + 附件
│   │   └── ja/hello-world/
│   ├── pages/                  # 独立页面（about 等）
│   └── data/                   # links/friends/taxonomies 等
├── public/                     # Astro 原生语义
├── src/
│   ├── content.config.ts       # 3-6 行：工厂 + file loader
│   ├── pages/                  # 用户新增路由
│   ├── components/             # 用户组件
│   └── styles/custom.css
├── suntory.yaml                # 仅偏差；可缺省
├── astro.config.mjs            # 可执行胶水
└── package.json
```

INV-1：主题生命周期不得创建/修改/删除 Site 文件；INV-2：无必需空目录；INV-3：dev/build、单/多 locale、任意 base 同一契约。

### 7.2 内容 schema（候选）

`posts` 锚定，其余集合同构：

```yaml
title: string              # required
published: datetime        # required; 兼发布门
updated: datetime?
expiresAt: datetime?
draft: boolean = false
unlisted: boolean = false
noindex: boolean = false
password: string = ""      # 静态客户端加密；非保密承诺
lang: string?              # 显式覆盖目录推导
slug: string?              # URL 别名；语义=改路径
translationKey: string?    # 跨 locale 身份
tags: string[] = []
image: image()?            # astro:assets 校验
description: string = ""
```

- 未知键：config 为 error，frontmatter 为 warning（ICR-OD-04）。
- 重复 id：构建前 fatal，必须同时给出两个路径。
- schema 必须是 context 函数；主题包不得 import `astro:content` 虚拟模块。

### 7.3 身份与 URL

| 概念 | 定义 | 稳定于 | 变更语义 | 禁止 |
|---|---|---|---|---|
| `declaredId` | 可选 frontmatter `id`，显式稳定身份 | 文件移动/slug 变更/locale 移动 | 显式编辑 = major 迁移 | 重复、用 URL/title 代替 |
| `contentKey` | locale 根内的规范化路径（去扩展名、去 `/index`） | slug、frontmatter 编辑 | 文件移动/改名 | 用作 URL 或缓存键 |
| `storageId` | Astro `entry.id` = `locale:contentKey`（默认 locale 可省略前缀），由 `generateId` **仅从路径**生成 | slug 变更、frontmatter 编辑 | 文件移动/改名、locale 移动 | 依赖 `data.slug`；仅改 URL 时变化 |
| `urlSlug` | `data.slug ?? contentKey` 末段，规范化并检查保留段 | storageId | `slug` 编辑、路径末段变化 | 作存储键或缓存键 |
| `canonicalUrl` | site + base + locale + collection + urlSlug + 尾斜杠 | storageId/urlSlug | urlSlug、locale、base、site | 各出口自行拼接 |
| `translationId` | `key:<translationKey>` 或 `auto:<contentKey>` | slug、URL | 无显式 key 时 contentKey 变化 | 用 URL 作翻译身份 |
| `guid` | 选项 A = canonical link；选项 B = `urn:post:<declaredId|contentKey>` | 选项 B：slug；选项 A：URL | 命名/移动按选项 | 由 title/日期派生 |
| `cacheKey` | 实际渲染输入 digest + 依赖签名 | 无关编辑 | 任一输入/依赖变化 | storageId、URL、口令、明文摘要 |

**矛盾消解（D2）**：R1 原提案的 "`slug` 优先进入 `generateId`" 与 "不得以 URL/slug 作存储键" 冲突。修正为 **`generateId` 只使用路径**；`slug` 仅是 URL 别名。改 slug 只改 URL，不改 storageId/translationId；文件移动改 contentKey/storageId（除非 `declaredId`）；locale 移动拆分翻译组（除非显式 `translationKey`）。同 locale 的 URL slug 冲突 fatal；跨 locale 同 slug 合法但只有真实翻译进入 hreflang。rename/redirect/GUID 连续性见 `identity-model.tsv` 与 ICR-OD-09/17，均未批准。

完整模型见 `identity-model.tsv`（16 行）与 `schema-diagnostics-contract.tsv`（15 行）。

### 7.4 生命周期与资格

```text
base:        publishable = valid ∧ ¬private ∧ ¬draft ∧ published ≤ now ∧ ¬(expiresAt ≤ now)
             discoverable = publishable ∧ listed
             indexable    = discoverable ∧ ¬noindex ∧ unprotected
             syndication  = discoverable ∧ ¬noindex            (protected => MASK only)
             search       = publishable ∧ ¬noindex ∧ unprotected
             llm          = discoverable ∧ ¬noindex ∧ taxonomy ≠ excluded   (llms.txt; full/mirror then field-exclude protected)
```

**D1 修正**：资格拆分为正交属性（validity、protection、lifecycle、indexability、visibility、locale、taxonomy），优先级 `validity > protection > lifecycle > indexability > visibility`；`private` 与 `invalid/unknown` 显式加入，全部 fail-closed。`noindex` 同时排除 list 与 search；`protected` 在 sitemap/search/llms-full/mirror 一律排除，feed 仅 MASK；`llms.txt` 极性仍由 OD-04 决定。组合状态（draft+protected、future+unlisted、noindex+protected、private+draft）逐行定义。

每个出口采用**字段白名单**（`publication-eligibility-fields.tsv`，29 条），不再有 "public 行允许全部 frontmatter" 的表述；禁止项包含 secrets、raw body、protected 明文、口令、构建缓存与 source map。受保护资源的**字节边界**独立声明：加密 URL 或 manifest 不等于加密资源；无法安全保护的资源不得发布，也不得宣称保密（SEC-R11-15）。

完整矩阵见 `publication-eligibility-matrix.tsv`（17 状态 × 19 出口）；属性与谓词见 `publication-eligibility-attributes.tsv`；信任边界见 `publication-eligibility-trust-boundaries.tsv`（9 类）。

### 7.5 配置契约（候选）

- 单一 `suntory.yaml`（YAML 1.2），只写偏差；缺省即默认。
- TS 类型是唯一权威；生成 overlay/effective 两个 JSON Schema；预合并 + 后合并两阶段校验。
- 合并：对象深合并；数组整体替换；null 仅在 nullable；未知键 = 构建错误（不静默忽略）。
- `configVersion` 可选；越界报错并给出迁移目标；主题永不改写用户文件。
- `astro.config.mjs` 只作可执行胶水；Astro 不读 YAML 作为框架配置。
- 秘密只走 `process.env`/`astro:env`；主题不提供含秘密的虚拟模块。

### 7.6 扩展点（封闭列表）

1. `src/pages/**` 新路由；2. `src/content.config.ts` 新集合；3. `content/data/**`；4. `styles` 选项；5. i18n 字典/配置覆盖；6. 不提供模板 overlay、组件 monkey-patch、VFS、插件总线。

### 7.7 迁移与升级

- 主题状态 = 包版本；升级只动 `node_modules` + lockfile。
- schema：加可选字段 = minor；改名/删除 = major + 诊断 + 迁移映射。
- Firefly：`src/content/posts` → `content/posts` 路径平移；Hugo：leaf bundle 直搬 + `_index.md`/shortcode 指南。
- 不提供兼容层；alias 由 R5 的静态 stub 承载。

---

## 8. 安全与信任边界

### 8.1 不变量（R11）

- **S-1**：`noindex`/`robots.txt`/sitemap 排除/unlisted 只是可发现性，不是保密。
- **S-2**：进入 HTML/DOM 的明文字节即公开；静态加密只防“无口令读者直接读正文”。
- **S-3**：任何可被消费者页面 import 并渲染的“秘密”都必须视为可泄漏。
- **S-4**：区分 public static artifact、build-time private input、authorized decrypted DOM、same-origin runtime、third-party copy（见 `publication-eligibility-trust-boundaries.tsv`）。

### 8.2 未关闭的安全事实

| ID | 内容 | 状态 |
|---|---|---|
| SEC-R11-01 | 受保护卡片 description 为空时回退正文首段（高危） | 未修；单一受保护渲染器 |
| SEC-R11-02 | VNDB 远端 id 穿越写 `public/vndb-covers/` 之外（中） | 未修；白名单 + containment |
| SEC-R11-03 | 确定性 `(key,IV)` 跨版本复用导致 keystream 复用（中） | 未修；OD-05 |
| SEC-R11-04 | `new-post` argv 穿越内容目录（低） | 未修；argv 归一化 |
| SEC-R11-12 | 无 `private`/`files`/`publishConfig`，误发布会整树上传（中） | 未修；打包契约 |
| SEC-R11-13 | 受保护相册缺 `noindex`（低） | 未修 |
| SEC-R11-15 | 相册 `urls.txt`/封面/`_astro` 资源明文（中） | 未修；OD-02 |
| SEC-R11-16 | scanner 假 PASS 家族 | OPEN；未获准作验收工具 |
| RH-33.5 | server 模块无 importer 侧隔离 | 确认限制；OD-01 |

### 8.3 验收纪律

- 扫描器必须先通过 Q-SP 资格认证；binary 只计数不得记为 PASS；未扫描/不可读/零字节 = INCOMPLETE。
- 每个 required surface 必须有正向控制；每个负向夹具必须给出具体失败原因。
- 研究冻结、默认禁用、未来修复、预期 Trim 均不能作为“缺陷已关闭”。

---

## 9. 架构简化前后对比

| 维度 | 基线/研究并集 | 本轮最小架构 | 消除的复杂度 |
|---|---|---|---|
| 内容入口 | 多个候选（overlay/VFS/Hugo 层） | Content Layer + 工厂 | 3 类被拒机制 |
| 配置 | 23 TS 模块 + 潜在第二 schema | 1 YAML + 1 类型权威 | 双 schema、按模块合并 |
| 身份 | URL 多处拼接 | 六元组单源 | 路径构造重复 |
| 资格 | 4 处独立实现 + post-build 正则 | 1 record + 3 predicates | 泄漏路径与正则脆弱性 |
| 索引 | 3 个竞争索引 | 1 索引 + llms 工件 | 漂移面 |
| 路由 | query 过滤 + 潜在并行引擎 | 静态 term 路由 | 平行路由引擎被拒 |
| 构建 | `--force` + digest-only 增量假设 | 普通 build；incremental opt-in | 错误缓存语义 |
| 运行时 | Swup + 4 插件 | 保留或 ClientRouter（二选一，不并存） | 双路由桥长期维护 |
| 加密 | 确定性派生 | 标准 AEAD + 随机 nonce | 自造密码学 |
| 打包 | 仓库克隆 / 60MB 包 | 单一 tarball + 白名单 | 模板/源码整树分发 |

`complexity-reuse-register.tsv` 25 项：REJECT 12、DELETE/CONSOLIDATE/QUALIFY 5、其余 ADOPT/DEFER。**净效果**：不新增内容引擎、不新增发布框架、不新增强制 CLI；新增代码集中在 6 个有证据的最小模块。

---

## 10. Owner Decision Register

完整字段（选项、推荐理由、证据等级、安全/维护成本、跨维影响、PoC 依赖、是否影响 Scope、`timing_class`）见 `integrated-decision-register.tsv`（25 行：PRE_POC 19、POC_DEPENDENT 3、FINAL_SPEC 3）。摘要：

### 10.1 原始 OD（R11 保留编号）

| ID | 问题 | 推荐 | 状态 |
|---|---|---|---|
| OD-01 | 配置 secret 边界 / RH-33.5 | 取消 server 模块 + client default-deny + astro:env；守卫作回归 | READY |
| OD-02 | 受保护公开元数据/封面/附件/资源 | 标题/日期/标签公开；仅显式 description；附件永不发布；manifest/封面封入密文 | READY |
| OD-03 | noindex 在 feed/llms 的极性 | 排除（发现面统一） | READY |
| OD-04 | 加密条目标题进入 `llms.txt` | 降级标题+链接；full/mirror 硬排除 | READY |
| OD-05 | 加密方案与确定性 | 标准 AEAD + CSPRNG + 审查 KDF；加密产物豁免确定性 | READY |
| OD-06 | Memos/第三方 HTML | 单点 sanitize-html，fail-closed | READY |
| OD-07 | dev 预览可见性 | 保留，文档化为本地信任域 | READY |
| OD-08 | robots `/_astro/` | 不再屏蔽；所有 Disallow base-aware | READY |

### 10.2 新增跨维度 ICR-OD（已去重）

| ID | 问题 | 推荐 | 状态 |
|---|---|---|---|
| ICR-OD-01 | 配置格式 | 单一 `suntory.yaml`；TS 仅主题内部 | READY |
| ICR-OD-02 | 多语言布局/前缀/translationKey 默认 | locale 根；默认语言不前缀；translationKey=去 locale 根 id | READY |
| ICR-OD-03 | scheduled/expired 时区与触发 | 站点时区日界；显式时间戳精确；外部重建 | READY |
| ICR-OD-04 | unknown key 严重级 | config 与 frontmatter 的未知键 = 构建错误；已知但弃用的键 = warning | READY |
| ICR-OD-05 | 附件发布机制 | `build:done` copy + containment + protected skip | NEEDS_POC |
| ICR-OD-06 | taxonomy registry 与跨 locale term slug | 可选 registry + 隐式 fallback；默认共享 slug | READY |
| ICR-OD-07 | 元数据索引合并 | 一个索引 + llms 工件 | READY |
| ICR-OD-08 | incremental 默认与 `--force` | 默认关；移除 `--force` 默认 | NEEDS_POC |
| ICR-OD-09 | feed GUID 稳定性 | 先保持 GUID=link，记录非收敛 | READY |
| ICR-OD-10 | 运行时导航方案 | ClientRouter 仅在 canonical parity 后；否则保留 Swup | NEEDS_POC |
| ICR-OD-11 | scanner 资格与门禁 | 先资格认证再作门禁 | READY |
| ICR-OD-12 | 内容根位置 | 顶层 `content/`（工厂可配置） | READY |
| ICR-OD-13 | schema 派生路线 | config=TS→JSON Schema；content=zod→astro sync | READY |
| ICR-OD-14 | starter vs init | thin starter + 可选 init | READY |
| ICR-OD-15 | 延期增强合集 | 仅延期非强制项（JSON-LD、term feed、per-locale sitemap 文件、Link header、分段）；R7/R8 强制能力不得延期 | DEFERRED |
| ICR-OD-16 | private 内容语义 | `private:true` 永不构建；默认无 dev 预览；显式 opt-in 才可本地预览 | READY |
| ICR-OD-17 | 身份与存储模型 | `generateId` 仅路径；slug 只作 URL；declaredId 可选；translation/GUID/cache 独立 | READY |

**已由 Owner 决定、无需再裁决**：单一包 `suntory-theme`；R7 三件套强制保留；Matrix v2 为冻结输入；研究冻结 12/12；禁止强制自定义引擎/CLI/CMS；安全优先于逐字节确定性（方向），但具体方案仍需 OD-05。

---

## 11. 残余问题与下游移交

`residual-traceability.tsv` 112 行完整保留：RH-01–RH-33（含 RH-33.5）、SEC-R11-01–16（含全部子编号与 T1/T2）、C-01–C-08、OD-01–08、E1–E9、B1–B8、G3-U1–G3-U10。

### 11.1 保持 OPEN 的高优先级项

- SEC-R11-01（高危）、SEC-R11-13、SEC-R11-15：产品缺陷，未修。
- SEC-R11-16：scanner 残余，未获准作为 Shared PoC/Release 门禁。
- RH-08（身份/GUID）、RH-13（加密缓存）、RH-14（资格）、RH-18（内容根/配置）、RH-22（重复/fatal/未知键）、RH-27（ClientRouter parity）、RH-29–32（安全）。
- RH-33.1–33.5：harness 纪律与 server-module 限制。

### 11.2 下游承接（不新建平行台账）

| Issue | 承接 |
|---|---|
| #3 | Scope/Trim、B4/B7、OD 影响范围 |
| #4 | 上游 PR、R10 缺陷整改、B5 |
| #5 | 契约实现、身份、路由、加密、打包 |
| #7 | 工程门禁、安全修复、Shared PoC 执行 |
| #8 | 发布门禁、加密方案、GEO/robots |
| #9 | 文档同步、B1–B3、迁移指引 |
| #16–#24 | 诊断、base、npm/pnpm、升级、迁移、兼容矩阵、分发安全、starter、消费者验收 |

本轮**未**创建任何新 issue；IF 需要新增，应在 #15 讨论后由 Owner 授权。

---

## 12. Shared PoC 范围与验收协议

完整定义见 `shared-poc-protocol.md`，摘要见 `shared-poc-acceptance-matrix.tsv`（15 行：Q-FIXTURE + Q-SP + Q-PKG + 12 Gate）。

### 12.1 统一环境

单一本地 packed tarball `suntory-theme@0.0.0-poc.N`；干净外部 consumer；npm 11.19.1 + pnpm 10.34.9；Node 24.22.3（engines 下限 22.23.4）；Astro 7.4.13；单/多 locale；root 与 `/blog/`（唯一子路径，不使用 `/base/`）；固定 fixture tree 与 lockfile；`mktemp -d` 隔离。

Astro 7.4.13 于 2026-11-30 由 npm registry（`time["7.4.13"]=2026-11-18T17:35:55Z`）与 GitHub release（`astro@7.4.13`，2026-11-18T17:33:44Z）复核；执行时重读并记录时间戳，读不到则 NOT_VERIFIED。

### 12.2 候选包治理（D3）

| 类别 | 内容 | 授权 |
|---|---|---|
| C0 | 独立实验目录中的 disposable candidate | 后续单独授权；不改产品主线 |
| C1 | 唯一主 tarball，全程固定 SHA | Q-PKG |
| C2 | 第二个版本，仅用于升级/回滚 | Q-PKG |
| C3 | 四个路由变体（同一 fixtures、固定 SHA、可比方法） | Q-PKG + SP-09 |

PoC 不依赖 #5 正式实施、Gate B 或 registry 发布；C0 的创建是独立授权动作，不是产品实施。每个 artifact 记录来源 SHA、构建命令、工具链、tarball SHA 与类别。

### 12.3 十二个 Gate 与前置

SP-01 安装/初始化/打包边界；SP-02 Content model/schema/agent tasks；SP-03 i18n/translation identity/CJK search；SP-04 routing/taxonomy/canonical/identity；SP-05 sitemap/RSS/Atom/SEO/GEO/validators；SP-06 LLM export/mirror（全 locale、全量）；SP-07 L1/L2/L3 build/cache/determinism；SP-08 upgrade/rollback；SP-09 四路由 canonical 对比；SP-10 security/privacy/eligibility（含状态转换、KDF、nonce、轮换、旧帧）；SP-11 performance/a11y/browsers（数值预算，axe ≠ WCAG）；SP-12 diagnostics/negative tests/agent errors。

前置而非 Gate：**Q-FIXTURE**（fixture tree 冻结并记录哈希）、**Q-PKG**（C1 存在）、**Q-SP**（scanner 全残余资格认证）。依赖图 `Q-FIXTURE → Q-PKG → SP-01..12`；`Q-SP → SP-10, SP-12`。

### 12.4 R11 Gate 映射与不成环

39 条原始 G-P11 逐条映射见 `security-gate-mapping.tsv`；G-P11-44 为独立 post-release smoke，不是发布前提。SP-01 使用 C1，不要求先发布；Q-SP 离线完成，不以扫描器自身结果自证；缺前置 = INCOMPLETE。

### 12.5 判定纪律

PASS 仅当所有正向与负向控制执行且匹配；缺失、不可读、零字节、未扫描 = INCOMPLETE；INCOMPLETE 永不记为 PASS；binary counted-only 必须显式报告；L1/L2/L3 分层报告，L3 在 L2 失败时 INCOMPLETE。

---

## 13. 下一阶段依赖与阻断条件

### 13.1 现在可以做的

1. Owner 复审本报告与证据，裁决第 10 节 Decision Register。
2. 在裁决后修订 Integrated SPEC（本轮的候选结构 + 已批准决策）。
3. 在另行授权下修复已确认缺陷（SEC-R11-01/02/03/04/12/13/15、RH-33 harness）；本轮不实施。
4. 准备 Shared PoC 环境与 fixtures（不执行）。

### 13.2 Gate B 之前必须满足

- 第 10 节所有 READY 项获得 Owner 明确裁决；NEEDS_SHARED_POC 项由 PoC 提供证据后再裁决。
- Shared PoC 的 SP-01..SP-12 至少完成 Q-FIXTURE/Q-PKG/Q-SP 前置并给出逐 Gate 判定。
- 全部 confirmed SEC 缺陷有修复或明确的 Scope 处置；SEC-R11-16 有资格结论。
- Integrated SPEC 冻结，包含 Content Contract、Publication Eligibility、LLM Export、Security Contract。
- 不满足上述条件时，不得进入 Gate B、Trim、PR Adoption、Implementation PLAN 或产品实施。

### 13.3 当前阻断项

| 阻断 | 影响 | 解除条件 |
|---|---|---|
| OD-01–08 / ICR-OD 未裁决 | 无法冻结 SPEC | Owner 决策 |
| Q-SP 未完成 | 安全 Gate 不可用 | scanner 资格认证 |
| C0/C1 不存在 | 所有 Gate INCOMPLETE | 单独授权的 disposable candidate；非 #5 实施 |
| SEC-R11-01/02/03/04/12/13/15 | 受保护内容/打包不可验收 | #7/#8/#22 修复 + 回归证据 |
| RH-27 | 路由无法定案 | canonical B/C/D parity PoC |
| RH-24/25 | 消费者契约不可验收 | 真实 tarball + 升级回滚矩阵 |

---

## 14. 本轮完成自检

| Gate | 结果 | 证据 |
|---|---|---|
| 11/11 冻结研究输入核实 | PASS | `frozen-input-manifest.tsv`；远端 readback |
| 55/55 唯一跨维度组合评估 | PASS | `cross-dimension-matrix.tsv` 55 行 |
| R1–R11 全范围可追溯 | PASS | 第 4 节 + 各报告路径/哈希 |
| 每项冲突有处置或明确未决 | PASS | `architecture-conflict-register.tsv` 22 行 |
| Native Capability Matrix 完整 | PASS | 50 行 |
| Publication Eligibility Matrix 完整 | PASS | 17 状态 × 19 出口 + 29 条字段白名单 + 9 类信任边界 |
| RH-01–33 无遗漏 | PASS | `residual-traceability.tsv` |
| SEC 全量编号与原始分类保留 | PASS | 35 行含 T1/T2/子编号；全部 confirmed 缺陷 OPEN |
| OD/C/E/B/G3-U 无静默丢失 | PASS | 112 行台账 |
| Shared PoC Gate 均有证据与判定 | PASS（定义级） | protocol + 15 行 acceptance matrix + 39 行 G-P11 映射 |
| Matrix v2 Feature ID 映射完整 | PASS | 82 行 |
| 无未经授权的设计批准 | PASS | 全部 OD/ICR 未批准 |
| 无循环依赖/循环门槛 | PASS | 协议 §7 |
| 未修改产品代码/冻结研究 | PASS | 分支 docs-only；仅 ICR 报告/证据 |
| 交付文件与哈希清单一致 | PASS | `SHA256SUMS` |
| 远端提交 SHA 已回读 | PASS | 见 #15 delivery comment |

**统计口径**：所有计数由 TSV 行数与字段分布生成，不手工声明。

---

## 15. Closeout Correction D1–D6（2026-11-30）

Owner Review：**CONDITIONAL PASS**。候选方向（统一 Publication Record、Astro native-first、单一 npm package）已接受；本轮只做定向修正，不重新研究、不批准设计。修正基线 `5075ef43`，全部改动限于本报告与本证据目录。

| 项 | 修正 | 证据 |
|---|---|---|
| D1 | 资格拆为正交属性与优先级；加入 private、invalid/unknown 与组合状态；base + 5 个 surface predicate 与矩阵一致；删除 "public 允许全部字段"，改为 29 条出口字段白名单；声明资源字节边界；无法保护的资源不发布、不宣称保密；OD-02/03/04 未提前批准 | `publication-eligibility-attributes.tsv`、`publication-eligibility-matrix.tsv`（17×19）、`publication-eligibility-fields.tsv`、`publication-eligibility-trust-boundaries.tsv` |
| D2 | 区分 declaredId/contentKey/storageId/urlSlug/canonicalUrl/translationId/guid/cacheKey；`generateId` 改为仅路径，消除 slug-first 与存储键禁令的矛盾；定义 rename/move/locale collision/redirect/GUID 连续性；unknown key 一律构建错误、不静默丢弃；missing root ≠ 空站点；相关选项仍未批准 | `identity-model.tsv`、`schema-diagnostics-contract.tsv`、§7.3–§7.5 |
| D3 | 引入 C0/C1/C2/C3 artifact 治理，解除 #5/Gate B 循环；C0 需单独授权且不改主线；一个主 tarball + 两版本升级 + 四路由变体；定义 Q-FIXTURE；统一 `/blog/`；决策分为 PRE_POC/POC_DEPENDENT/FINAL_SPEC | `shared-poc-protocol.md` §1/§5、`shared-poc-acceptance-matrix.tsv`、`integrated-decision-register.tsv` |
| D4 | 39 条 G-P11 逐条映射到 SP Gate；post-release 独立；Q-SP 覆盖全部 final-freeze 残余（逐 surface/逐文件/空 gzip/alias 分类/symlink 计数/glob/CLI/空 baseline/全 locale）；SP-10 增加状态转换、资源、轮换、nonce 上限、缓存失效、旧帧、浏览器 KDF 与离线猜测 | `security-gate-mapping.tsv`、`shared-poc-protocol.md` §5.2/SP-10 |
| D5 | 四路由 canonical 对比；R8 validators 与多语言 sitemap/feed；R7 全量与全 locale；R4 agent tasks；R2 CJK 隔离；R6 L1/L2/L3 分层；数值预算；axe ≠ WCAG；Astro 7.4.13 时间戳复核；延期项不覆盖 Owner 强制功能 | `shared-poc-protocol.md` §2.1/§4/§6、`shared-poc-acceptance-matrix.tsv` |
| D6 | manifest 增加 11 条 evidence tree pin；统计口径统一（33 条 = 12 prompt-level + 21 supporting）；三谓词改为 base+5；5 条 NO_DIRECT 按真实共享契约改判 DEPENDENCY；ID/severity/Feature/双向引用复核；重算统计与 SHA256SUMS | `frozen-input-manifest.tsv`、`cross-dimension-matrix.tsv`、本文件 §1/§14、`SHA256SUMS` |

### 15.1 修正前后差异摘要

- 资格矩阵 12 状态 × 15 出口 → 17 状态 × 19 出口；新增 private、invalid、unknown、三个组合状态；公开行从 "全部字段" 改为白名单引用。
- 谓词从 "三谓词" 表述改为 `base + 5 surface predicates`，并让 noindex/search、protected/llms 与公式一致。
- `generateId` 从 "slug 优先" 改为 "仅路径"；新增 8 概念身份表与 rename/move 语义。
- PoC 从 "依赖 #5 候选包" 改为 "C0→C1 治理"；新增 Q-FIXTURE、四路由、L1/L2/L3 分层、数值预算。
- 安全从 "列 01/13/15/16" 改为 "全部 confirmed 缺陷 OPEN + 39 Gate 映射"。
- 跨维度 5 条 NO_DIRECT 改判 DEPENDENCY；决策表新增 timing_class 与 ICR-OD-16/17。

### 15.2 无循环依赖证明

1. C1 由 C0 产生；C0 只需单独授权，不依赖 #5、Gate B 或发布。
2. SP-01 使用 C1；不要求 registry 版本。
3. G-P11-44 post-release smoke 在 SP-01..12 之外，且不是发布前提。
4. Q-SP 离线认证，不以扫描结果自证。
5. 缺 C1 时 Gate INCOMPLETE，不反向授权实施。

### 15.3 未解决与未批准

OD-01–08、ICR-OD-01–17 全部未批准；SEC-R11-01/02/03/04/12/13/15 与 SEC-R11-16 保持 OPEN；RH-01–RH-33 保持 OPEN；E8/F-81 仍暂缓；未新建 issue、未关闭任何问题。
