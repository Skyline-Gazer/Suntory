# SPEC — Suntory 统一主题与内容架构（canonical）

## 0. 元数据

- **Status:** REVIEW（未记录 Owner 批准；Gate 3 待批）
- **Created:** 2026-11-27
- **Updated:** 2026-11-29（canonical 定稿：就地重写为唯一 SPEC，满足 C6；旧 §1–§11 正文不复制，见附录 A）
- **Baseline:**
  - Firefly 上游游标 `5de25c40cf3778451107dd2508e869536dac27ad`（ref `master`；owner **`CuteLeaf/Firefly`**；2026-11-29 以 `git ls-remote --symref firefly HEAD` 复核，相对基线**零漂移**）
  - Suntory 产品基线 `759853f85f699882dcd8ee96211a916d15a74b5f`（= 冻结时 `origin/main`；本地 `main 923da07e` 落后 173 commit，**不得**作为 diff 基准）
  - Shirone 祖先 `2a91f32510384f7c26dfa5984ab47721a836ecf2`
- **Project:** [Suntory Development #3](https://github.com/users/markd3ng/projects/3)
- **Related:**
  - 缺陷分类与前向移植映射：`../analysis/2026-11-29-unified-defect-classification-analysis.md`（本 SPEC §9 的唯一入口）
  - 架构决策：`../analysis/2026-11-29-firefly-theme-architecture-decision.md`（Track B，REVIEW）
  - 研究记录：`../analysis/2026-11-28-firefly-theme-integration-research.md`（R1–R6）
  - 上游追踪：`../analysis/2026-11-28-upstream-tracking-analysis.md`（§8.2–§8.6）
  - 修复台账：`../analysis/2026-11-28-baseline-remediation-report.md`（§B/§E）、`../analysis/2026-11-29-round2-final-report.md`（§PR/§延期清单/§上游回流）
  - 历史 PLAN：`../plans/2026-11-27-unified-content-contract-plan.md`（v1，未批准；**正式 PLAN 由批准的 SPEC 在 Gate 3 之后派生**，见 §11/§14）
- **Evidence:** `$EVIDENCE/` = `docs/evidence/2026-11-28-firefly-theme/`（PoC 补丁 `firefly-theme-track-b.patch`、`run.sh`、`browser.mjs`、`inventory.mjs`、`poc-artifacts.tsv`、`github-project-3-items.json`＝看板去 id 读回、matrix 日志、README 索引）
- **Supersedes:**
  - v1 证据 commit `a249eec1d69559051e88ea5fe649161795b7c668` 中的 1,061 行 SPEC 正文（其 §1–§11 摘要见附录 A）
  - Track B 提案版 `621f5482e05bc28e3522ff18bc3f5ae724a63840` 的「Track B · 当前审阅提案」一节（其「实证状态」并入 §2/§5/§13）
  - 历史固定链接：<https://github.com/markd3ng/Suntory/blob/3e286198d85480909b79e028b3d2767634263ccb/docs/specs/2026-11-27-unified-content-architecture-spec.md>

约定：本 SPEC 中 `已验证` = 有 `file:line` 或运行产物支撑（标签 `VERIFIED_STATIC` / `VERIFIED_RUNTIME`）；`候选` = 机制成立但关键语义未实测，须由 spike 校准后方可写入实现；`未验证` = 无证据，只登记不承诺。研发交付物只存在于 `audit-and-analysis`（产品分支 `rules/project-rules.md` §13）。

## 1. Owner 决策记录

### 1.1 本轮决策（D1–D4，Owner 2026-11-29 确认）

| # | 决策 | 取值 |
|---|---|---|
| D1 | 打包模型 | **Vendored**：Firefly 源码按上游 SHA `5de25c40…` 进入 Suntory 的**单一**主题包，只带最小 delta，per-commit provenance；消费者 `npm i` 即完整可用 |
| D2 | npm 包名 | **`suntory-theme`**（registry 实测可用；`firefly` = 无关包 `0.1.0-beta.2`、`suntory` = `1.0.0` 已占用） |
| D3 | 基线并入机制 | upstream-tracking §8.3 **Option A** 机制：`cherry-pick -x` / 最小等价补丁 + provenance trailer；无捏造祖先、无 force-push、可逐 commit 评审、可 revert |
| D4 | 实施分支 | **`r3/firefly-theme-base`**，切自**实施当时最新** `origin/main`（当前 `759853f8…`），非本轮锁定 |

### 1.2 收敛决策（C1–C7）

| # | 决策 | 取值 |
|---|---|---|
| C1 | 产品定位 | Suntory 是独立产品，不是 Firefly 的二次包装器；以 Firefly 为目标源码基线，把 Suntory 已有有效修复**移植过去**。相对 §8.3 Option A 原文方向**反转**，机制不变 |
| C2 | 历史与修复 | 保留 Git 历史与有效 Bugfix，基准为实施前最新 `origin/main` |
| C3 | Vendored 边界 | 排除授权不明美术、上游专属 CI/CD、部署配置与无关资产；保留许可证与源码溯源 |
| C4 | 用户数据 | 用户内容/图片/站点配置统一组织结构，不因平台或安装方式变化；主题升级不得覆盖用户内容 |
| C5 | 不做的事 | 不建 Firefly 中间 npm 包、不建独立上游管理系统、不引入不必要抽象 |
| C6 | 收敛 | A/B/C 与 #35/#36 收敛为**唯一** canonical SPEC（即本文件）；SPEC 获批后才派生正式 PLAN |
| C7 | 授权边界 | 技术选型确认 ≠ 批准 Base Migration / 实施 / publish / 部署 |

### 1.3 先前既定 8 条产品要求（Owner 原始指令附件 §3，2026-11-27 起持续有效）

1. 作者侧主题只读：安装/构建/预览/开发/升级/回滚全程主题目录零改动。
2. 站点拥有内容、配置与覆写。
3. 可覆写封面、正文媒体、站点配置、显式覆写组件。
4. 保留全部路由、功能、视觉与交互；**不做功能裁剪**。
5. 不引入第二内容目录契约；不做不必要物化或双 schema。
6. 作者仓库保持干净。
7. **文章目录内相对路径的封面与正文媒体必须可用，不接受强制 `public/` 规避**；重复 ID 与缺失资产必须构建期诊断。
8. 正式交付为独立 Astro Theme npm 包；PoC/补丁不代表可发布。

### 1.4 本轮修订指令（Owner 2026-11-29，逐条落实位置）

| # | 指令要旨 | 落实 |
|---|---|---|
| 1 | 只收敛到分类 + SPEC + 独立评审 → 提交批准；M1–M6 降级为 SPEC 内候选路线；删除 PLAN 重写 / 12 Issue / Gate 3 前 Project 写 | §11、§14、附录 A |
| 2 | 分类覆盖 F/FF/TB 全部 + 交叉关系；允许引用 register 不抄录；优先级 = 前向移植映射；处置 6 值枚举 | §9、分类文档 |
| 3 | 沿用 FF-1/2/4/10 协同披露策略；普通 bugfix 走常规流程；真实漏洞不自动进公开批次；其他 bugfix 不被 Base Migration 阻塞 | §7.4 |
| 4 | N-1…N-10 未实测细节标 **候选**；先查官方文档/已安装源码/既有 PoC；优先复用成熟原生能力；`image` 字段兼容；重复 ID 在覆盖前检出；依赖分层不破坏 install-and-use 与 Pagefind；覆写层只暴露有真实需求的扩展点；路径解析完整正确 | §5、§6.3、§6.4、§7.1、§13 |
| 5 | 区分上游缺陷与 Suntory 打包／架构限制／工程优化；依赖多或缺 peer ≠ 上游缺陷；`Confirmed Upstream Bug` 需原生上游场景证据 | §9、分类文档 §二、§2.3 |
| 6 | 保全 PoC 可复现产物；不发布未授权资产／漏洞细节／凭据／私有 Project 数据；不再新增永久 PoC 分支 | §6.5、§7.4、§8.4、§12 |
| 7 | Project #3 保持真实：#15 → In Progress；#35/#36 由实际未闭环项决定；不建卡片 | §11.2、报告 §GitHub（实时读取显示 #15 item 已是 In Progress，故本轮**零状态写入**） |
| 8 | 治理精简：被取代文档依赖 Git 历史，不整体复制旧 SPEC；不建重复台账 | 附录 A、§0、§12 |
| 9 | 独立评审只看产品需求、技术正确性、兼容性、迁移完整性、可实施性 | §10、§11.1 |
| 10 | 最终报告写明 SPEC 路径、提交 SHA、分类与映射、关键决策、未验证项、Project 状态、待批内容 | 报告 |

### 1.5 与 Track B ADR 的关系

ADR 的**结构性结论**（集成层三件套、站点拥有 `content/`·`public/`·`site.json`·`astro.config.mjs`·覆写文件、主题只读可验证、六条证据结论、三项未覆盖）全部由本 SPEC 继承。**交付形态**由 D1/D2 修订：ADR 的「方案 B：Firefly 作为外部只读主题依赖（`link:` / tarball 消费 `firefly`）」在本 SPEC 中变为「单一 vendored 包 `suntory-theme`」（§4.1）；`link:`/tarball 消费降级为主题开发路径与验证夹具（§4.3）。本 SPEC 不修改 ADR 文本；是否补记修订由 Owner 在 Gate 3 一并裁定。

## 2. 背景与现状基线

### 2.1 三条轨道

- **Track A（基线质量审计）**：FF-1…FF-46，事实登记 `../analysis/firefly-2026-11-28-findings-register.md`，处置权威 `../analysis/firefly-2026-11-29-remediation-recheck.md`。复核结论：**REVISED** = FF-14/19/20/31/43；**REFUTED** = FF-36；其余 **CONFIRMED**。Track A 修复走 `CuteLeaf/Firefly` PR #738–#747；SEC 四项（FF-1/2/4/10）**无公开 PR**（本地 `ff/security`@`481a1d81`，协同披露，见 §7.4）。
- **Track B（主题消费可行性 PoC）**：TB-1…TB-20，补丁 `$EVIDENCE/firefly-theme-track-b.patch`（78,718 B；SHA-256 `002d03f8a9defd69e0070a3538ad3ca24c5a18fb9aa60dc2d668cae3f81c99c8`；`git show --stat e04a6035` = 35 files，+1025/−563）。PoC 分支 `research/firefly-theme-track-b @ 47db07a42d4bf26fc68905b07f09241b5da17c98`（孤儿根提交，API `--stat` 实测仅 2 个文件）。**PoC 未确认任何原生产品缺陷**：原生缺陷全部由 Track A 在纯净上游树上确认，PoC 树发现只作交叉验证（TB-19）。
- **Track C（Suntory 基线缺陷与修复）**：F-1…F-126（triage 文档 128 行 / 126 个唯一 id），修复台账 `remediation §B`（9 个 PR #16–#24）与 `round2 §PR`（11 个 PR #25–#34、#37），延期清单 8 项，上游回流 shirone PR #201–#207。

### 2.2 matrix-8 权威声明（唯一可引用的运行）

- 14 阶段 `exit=0`，437.60 s；`dist` 361 文件 / 31,557,459 B（linked）vs 346 / 30,366,028 B（packed）；HTML 27/27；16 组哈希名配对；Pagefind `Indexed 5 pages` / `Indexed 2 languages`；`node_modules` 417 MB / 696 包（linked）vs 1.2 GB / 1031（packed）。
- **matrix-6 / matrix-7 已 INVALIDATED**，其结论不得引用（日志失效原因见 §13.2）。
- **证据边界（三条，本 SPEC 全部条款以此为前提）**：
  1. `run.sh:31` 装依赖用 `npm install --legacy-peer-deps --prefer-offline --fetch-retries=0 --no-save --no-audit --no-fund`，packed 源为 `npm pack --ignore-scripts` 的 tgz（`run.sh:19`）→ matrix-8 **从未行使真实 peer 解析**，也**未行使任何包 `scripts` 生命周期**；站点 `poc/site/package.json:5` 的 build = `astro build && pagefind --site dist`，从不调用主题 `scripts/`。故「重排 peer 后 install-and-use 完整」= **未验证**（§13.1、§6.3）。
  2. 站点内容目录由 `cp -a "$repo/poc/site/." "$site/"` 复制，构建在站点目录执行；三个消费站点（packed/linked/cover-probe）**都显式传 `"./content"`** → 集合工厂默认分支（`contentRoot = "./src/content"`）**从未在任何 matrix 运行中被执行** = **未验证**（§5.1）。
  3. 纯净上游工作树当前不存在（`$SITES/upstream-5de25c40` 已消失）→ 原生 `file:line` 取证一律用 `git show 5de25c40:<path>`，不得假设该路径可用。
- **口径差异（未验证）**：README 的「15 个 AVIF ≈1.14 MB」与本地清单 `src/content/**` 下 16 个图片 / 1,259,558 B 不一致；「进入 dist 的差集」与「内容树文件数」是两个口径，差异原因 = **未验证**（§13.1）。

### 2.3 移植的结构性事实（决定方法）

- Firefly `5de25c40` 共 556 文件（394 在 `src/`）；Suntory `759853f8` 共 1029（595 在 `src/`）；**逐字路径交集 103（`src/` 内 73）**，集中在 Fuwari 血统文件（`git ls-tree -r --name-only` 双树求交，`VERIFIED_STATIC`）。
- **同路径 ≠ 同机制**：多个 baseline verdict 缺陷路径在游标逐字存在（`src/layouts/Layout.astro`、`src/pages/rss.xml.ts`、`src/utils/setting-utils.ts`、`src/utils/content-utils.ts`、`src/config/{site,font,music,sidebar}Config.ts`、`src/styles/{main,markdown,fancybox-custom}.css` 等），而两侧语义仍需逐条核（例如 `src/utils/schema-image.ts` 只在 Firefly 侧存在）。故「0 逐字重名」的旧论断作废，结论不变：**前向移植必须行为锚定，不能靠路径 diff**。
等价位置只在缺陷簇（封面解析 / 重复 ID / cwd 根假设）内逐条给出（§9.3、分类文档 §1.1 第 8 列）。

### 2.4 依赖数量事实（两个对象，不得混用）

| 对象 | dependencies | peerDependencies | devDependencies |
|---|---|---|---|
| 纯净 Firefly `5de25c40` | 69 | 0 | 14 |
| PoC 树（补丁后） | 75 | 0 | 8 |

「零源码引用」不等于「未使用」：`@iconify-json/*` 共 8 个（`package.json:40-45` 六个进 `dependencies`，`:101-102` 两个进 `devDependencies`），其中 7 个经 `astro.config.mjs:153-163` 的 `icon({collections})` 隐式消费（`material-symbols`、`fa7-brands`、`fa7-regular`、`fa7-solid`、`simple-icons`、`mdi`、`mingcute`）；`src/` 前缀计数 material-symbols 263/65 文件、mdi 10、svg-spinners 3、simple-icons 3、mingcute 2；`ri:`/`lucide:`/`tabler:`/`solar:` = 0。`pagefind` 经站点 build 脚本消费（§6.3）。

## 3. 目标与非目标

### 3.1 目标

1. **一份内容契约，多种交付形态**：站点内容结构、字段契约、URL 规则与媒体解析不随安装方式或部署平台改变。
2. **单一 Astro Theme npm 包 `suntory-theme`**（D1/D2）：`npm i` 后主题路由、组件、默认配置、样式、图标与 OG 链路开箱可用。
3. **上游可长期跟随**：固定 SHA 游标 + 三态记录 + provenance（§7）。
4. **不丢修复**：Suntory 有效修复按行为锚定映射到基线（§9）；FF 前向移植与 SEC 披露轨道并行。
5. **可发布性判定明确**：资产授权、发布门禁、验证矩阵的通过条件写在 SPEC 里（§8.3、§10、§12）。

### 3.2 非目标（本轮与本 SPEC 均不承诺）

- **不做功能裁剪**（先前要求 4）：不因「未使用」删除路由、页面、配置或组件。
- **不建第二内容契约**：不引入与 §5.1 并列的另一套内容目录/字段规范。
- **不做内容物化、不做双 schema**：不引入构建前内容复制或并行 schema 定义。
- **不建 Firefly 中间 npm 包**、**不建独立上游管理系统**、不引入无真实需求的抽象（C5）。
- **本轮不实现、不发布、不部署**；不改产品源码、不跑构建/install/pack、不动 PLAN 文件、不创建实施 Issue 或卡片（指令 1/7）。
- 增量构建（incremental builds）作为未来兼容输入，不进入本轮范围。


## 4. 产品架构

### 4.1 交付形态：单一 Astro Theme npm 包 `suntory-theme`（已验证前提 / 候选细节）

Firefly 源码按 `5de25c40…` vendored 进 Suntory 的**一个**包（D1/D2），包内同时携带：

- 主题集成入口（Astro integration，负责路由注入、define 注入、`public/` 叠加、配置读取）；
- 集合工厂 `defineFireflyCollections(contentRoot)`（单一 schema 来源）；
- 组件、布局、样式、i18n、默认配置、OG/搜索/订阅等渲染链路。

PoC 已验证的形态事实（`VERIFIED_RUNTIME`，`$EVIDENCE/`）：`astro.config.mjs` 被压成 3 行 shim 并委托给包集成；`content.config.ts` 委托给集合工厂；`firefly.config.mjs`（13,221 B）承载配置注入与 define 注入；同一份内容目录在 `link:` 与真实 tarball 两种消费、dev 与生产预览两条链路产出一致语义。**未验证**：包名 `suntory-theme` 形态下的实际发布物（本轮不 pack）、默认 `contentRoot` 分支（§2.2/§5.1）、`exports` 指向裸 TS 的可行性（§6.2）。

**作者侧契约（先前要求 1/2/3）**：主题目录在安装/构建/预览/开发/升级/回滚全程零改动（PoC 以 inventory 对比相等证明，六类操作后仍相等）；站点拥有 `content/`、`public/`、`site.json`、`astro.config.mjs` 与覆写文件。

### 4.2 所有权矩阵

| 对象 | 拥有者 | 主题侧权利 | 证据 |
|---|---|---|---|
| 内容（`content/` 文章、媒体、frontmatter） | 站点 | 只读 | `VERIFIED_RUNTIME` inventory |
| 站点配置（`site.json` / `astro.config.mjs` / `base` / `trailingSlash` / `redirects`） | 站点 | 读取 + `updateConfig` 补默认 | §5.5、§6.4 |
| 覆写组件（仅 §4.4 列出的具名槽） | 站点 | 按具名槽消费 | `VERIFIED_RUNTIME` |
| 默认配置、schema、路由实现、渲染组件、样式、图标、字体 | 主题包 | 拥有并只读发布 | `VERIFIED_RUNTIME` |
| 产品范围（保留/采纳/发布） | Suntory Owner | Gate 3/4/5 裁定 | §11 |
| 上游 Firefly `5de25c40…` | `CuteLeaf/Firefly` | 只作基线与回传目标 | §7 |

### 4.3 安装模式与边界

| 模式 | 定位 | 约束 |
|---|---|---|
| **packed npm（`npm i suntory-theme`）** | 唯一正式支持形态 | 主支持链路；构建产物、`files` 白名单、peer 分层以本节为准（§6） |
| `file:` / 本地目录安装 | 主题开发 | 支持但不承诺跨根；行为等同 packed（同一 tarball 语义） |
| `npm link` / `link:` 软链 | **受限开发路径** | 已知限制：站点目录与主题目录必须**共享非根祖先**，跨根场景只能用 packed；集成必须给出显式 preflight 诊断，不得把上游 `No cached compile metadata found` 直接抛给作者（已验证现象，`VERIFIED_RUNTIME`） |

### 4.4 扩展点总览（只列有真实需求者，见 N-7）

1. 具名覆写槽：`MainGridLayout`、`Footer`（两个，已验证；值必须指向存在的组件文件，缺失即报错并列出可用槽名）。
2. 集合工厂：`suntory-theme/collections` → `defineFireflyCollections(contentRoot)`（§5.1）。
3. 站点配置注入：`site.json` 深合并（§6.4）。
4. 公开布局入口：`suntory-theme/MainGridLayout.astro`、`suntory-theme/Footer.astro`（供覆写文件导入真实原件）。
5. 路由注入白名单（TB-12）：当前 PoC 把包内 `src/pages` **全量**注入站点（`injectRoute` 无 allowlist，且 `search.astro` 覆写站点同名页），正式实现只允许注入白名单内路径；注入路径与站点同路径冲突时构建期报错并列出双方路径与来源，不静默覆盖。`_` 前缀文件（`_AGENTS.md`、`_forms/`）在包内是否仍受 Astro 同规则处理 = **未验证**（N-8，§13.2 项 2），实施前查官方文档。

**删除**：v1 的 `overrides: Record<alias, URL>` 泛型注册表；新增 `SiteInfo` / 错误页 / 媒体渲染槽（无真实需求证据，违反 C5）。泛名字典化方案只作为候选记录在 §13.3，不成为条款。

## 5. 统一内容契约

### 5.1 目录组织

- **单一内容根**，默认 `src/content`，由**一个配置键**（集合工厂参数 `contentRoot`）修改；不因部署平台（Cloudflare/Vercel/静态）或安装方式（packed/`file:`/link）而变化（C4）。
- 集合与 loader pattern（`git show 5de25c40:src/content.config.ts` 逐字核对，`VERIFIED_STATIC`）：

| 集合 | pattern | base（相对站点根） |
|---|---|---|
| `posts` | `**/*.{md,mdx}` | `<contentRoot>/posts` |
| `spec` | `**/*.{md,mdx}` | `<contentRoot>/spec` |
| `dynamic` | `**/*.md`（**仅 Markdown**，不含 mdx） | `<contentRoot>/dynamic` |
| `projects` | `**/*.{md,mdx}` | `<contentRoot>/projects` |

- 路径契约（`VERIFIED_STATIC`）：`glob()` 的 `base` 相对 **`config.root`** 解析（`astro/dist/content/loaders/glob.js:178-192`），pattern 以 `../` 或 `/` 开头**直接抛错**（`glob.js:49-55`），目录不存在**仅 warn** → 主题工厂必须在生成集合前校验 `contentRoot` 存在，缺失即诊断（N-3），不得沿用静默 warn。
- **更正 Track B 提案版的前提表述**：游标处 `**/*.{md,mdx}` 只出现在 `content.config.ts:63/:95/:100/:109` 四处（`dynamic` 为 `**/*.md`）；不存在 `.astro` 内容 pattern，也不存在第 84 行的 loader 配置。重复 slug 的真实缺陷是 PoC 现场实测的**静默覆盖**（TB-1），不是「Astro 会报错」。
- **未验证**：默认分支 `contentRoot = "./src/content"` 从未在任何 matrix 运行中被执行（三个站点均显式传 `"./content"`，§2.2 之 2）；PoC 站点根没有 `content.config.ts`，只有 `src/content.config.ts`（176 B，`defineFireflyCollections("./content")`）→ 默认分支与「站点根 `content.config.ts`」形态列为 §13.1 spike 项。作者文档必须写清：集合工厂是公开 API，包内保留的站点侧 `src/content.config.ts` 在消费方是死代码（Astro 只读 `<root>/src/content.config.ts`），要么删除、要么在 §6.2 中解释（与 `files` 的 `!src/content` 矛盾）。

### 5.2 字段契约（以现有 `posts` 字段为规范正文）

规范来源 = `git show 5de25c40:src/content.config.ts` 的 `postsCollection`（`PostData` 共 23 键，下表按语义分组归并后为 17 行，`VERIFIED_STATIC`）。字段名、类型、默认值与语义全部保持现状，`image` 保持 `z.string().optional().default("")` 的**字符串语义**（URL、`/public` 绝对路径、内容相对路径三种取值都是合法输入，向后兼容，N-1）。

| 字段 | 类型 / 默认 | 语义 |
|---|---|---|
| `title` | `string`，必填 | 文章标题；缺失即构建期 schema 错误 |
| `published` | `Date`，必填 | 排序与 RSS/Atom 时间戳来源 |
| `updated` | `Date?`，无默认 | 存在则参与「更新于」展示与订阅 `updated` |
| `draft` | `boolean`，默认 `false` | 生产构建下正文与元数据在 HTML/RSS/Atom/Pagefind 均不可见（`VERIFIED_RUNTIME`，PoC 断言） |
| `description` | `string`，默认 `""` | 摘要与 SEO description |
| `image` | `string`，默认 `""` | 封面；解析规则见 §5.3；**字段名不变** |
| `tags` | `string[]`，默认 `[]` | 标签页/卡片；空白标签缺陷见 FF-13（未验证修复面） |
| `category` | `string?`，默认 `""`，可 `null` | 单分类归属 |
| `lang` | `string`，默认 `""` | 语言路由与 Pagefind 双语索引（`VERIFIED_RUNTIME`） |
| `pinned` | `boolean`，默认 `false` | 归档/首页置顶排序 |
| `author` | `string`，默认 `""` | 署名覆盖站点默认作者 |
| `sourceLink` | `string`，默认 `""` | 原文转载链接 |
| `licenseName` / `licenseUrl` | `string`，默认 `""` | 文章许可声明 |
| `comment` | `boolean`，默认 `true` | 评论开关（可选功能关闭时零 DOM/网络 footprint） |
| `password` / `passwordHint` | `string`，默认 `""` | 加密文章；与 FF-2/FF-4/FF-5 直接相关（§7.4） |
| `series` / `seriesOrder` | `string` 默认 `""` / `number?` | 系列归属与序（`VERIFIED_RUNTIME`） |
| `prevTitle` / `prevSlug` / `nextTitle` / `nextSlug` | `string`，默认 `""`，标注 `/* For internal use */` | **内部字段**：由主题在构建期写入相邻文章导航；作者侧不得依赖手填值，契约上视为主题私有 |

其余集合：`spec` = 空 schema（`z.object({})`），必需页面缺失时的诊断与缺省行为保留（Track B 提案已列）；`dynamic` = `published`（必填 `Date`）、`pinned`（默认 `false`）、`location`（默认 `""`）；`projects` = `title`、`published`、`draft`、`order?`、`description`、`image`、`tags`、`link[]`（`{label,icon,value}`）、`status`、`lang`。

**要求**：历史字段迁移（moments/dynamic、系列数据、日期、旧 permalink）必须显式映射，无法映射的值报错（Track B 提案的迁移契约继续有效）；`permalink` 相关修复见 F-7（延期，承接见分类文档 §4.1 行 F-7）。**两侧集合实测差异（`VERIFIED_STATIC`）**：基线 `759853f8:src/content.config.ts` 的集合是 `posts:5`、`spec:77`、`series:86`、`moments:95`；游标 `5de25c40:src/content.config.ts` 是 `posts:62`、匿名 `defineCollection`（spec）`:94`、`dynamic:99`、`projects:108` → `series` 无游标对应物，`dynamic`/`projects` 无基线对应物，两侧都必须是显式迁移项而非「同名沿用」。基线侧其余页面数据来自 TS 模块而非内容集合（`src/config/timelineConfig`、`src/utils/feature-data.ts`、`src/data/compass.ts`、`about.astro:18` 的 `getEntry("spec","about")`），不得在契约里把它们当成集合。游标侧同理：`about.astro:13`、`friends.astro:23`、`guestbook.astro:17` 走 `getEntry("spec", …)`，`api/dynamic.json.ts:13` 走 `getCollection("dynamic")`。

### 5.3 封面与正文媒体解析（N-1）

- **正文 Markdown 相对媒体**：沿用 Astro 原生内容目录相对解析，packed 与 link 两模式均已 `VERIFIED_RUNTIME`（TB-3），列为**回归锚点**，不改。
- **封面 `image` 字段的原生行为（`VERIFIED_STATIC`，机制级）**：content-layer 路径（`glob()`/`file()`）走 `astro/dist/content/image/utils.js:80-110` 的**同步回退**——仅当裸文件名在文章目录下 `existsSync` 成立时补 `./`，否则一律加 `__ASTRO_IMAGE_` 前缀返回且**不报错**；`""`、`/x.png`、远程 URL 同样静默透传。只有 legacy `pluginContext` 路径（`runtime-assets.js:1-24`，调用点 `vite-plugin-content-imports.js:213,245`）才产生 fatal。**结论：复用原生 `image()` 只解决「相对解析 + 打包后可用」，不满足「缺失资产 = 构建期诊断」**（要求 7），诊断必须主题自研（§5.4）。
- **规范条款（保持 `image` 兼容）**：
  1. posts / projects 改用**函数式 schema**：`({ image }) => z.object({ image: image() … })` —— `候选`（原生相对解析 `已验证`，但与混合取值的组合未实测）。
  2. 解析器**唯一入口** `resolvePostCover(entry)`，置于 `src/utils/image-utils.ts`；游标侧实测 **12 个文件**的消费点全部改走它：`src/utils/image-utils.ts:35,66`、`src/utils/schema-image.ts:11-12`、`src/components/layout/PostCard.astro:46-47,249-251`、`src/components/layout/PostPage.astro:51`、`src/components/common/CoverImage.astro:9,56`、`src/components/common/ImageWrapper.astro:76`、`src/components/pages/projects/ProjectCard.astro:61-63`、`src/pages/posts/[...slug].astro:37,82-83,170-178`、`src/pages/projects/[slug].astro:44-49,174,183`、`src/pages/projects/index.astro:30`、`src/pages/og/[...slug].ts:18`。**锚点更正**：先前草稿引用的 `remark-wiki-link.js:241`（该文件无任何 image/cover 处理）、`posts/[...slug].astro:209,255,414`、`projects/[slug].astro:182`、`ProjectCard.astro:62` 在游标核对中不存在或不精确，已替换为上列实测行号。Suntory 基线 `759853f8` 侧对应消费点为 `src/pages/posts/[...slug].astro:207,242,312,317,320,365`、`src/pages/[...permalink].astro:207,242,313,318,321,366`、`src/components/organisms/PostPage.astro:39`（移植时逐一对应，见 §9）。
  3. **已排除**（不得作为候选写入实现）：`z.union` 混合 `image()` 与裸字符串（混合值处理未实测且 union 已由源码排除）、`.catch()`（会吞掉致命错误）；`image().refine()` 不受支持。
  4. 剩余候选（须 spike 实测后择一）：`z.preprocess`（`zod/v4/core/schemas.js:2351-2378`）vs 函数式 schema 内的条件构造 vs 拆分字段。
  5. 仅当上述均不能同时满足「相对路径可用 + 旧字段兼容 + 缺失即诊断」时，才新增可选 `cover: image().optional()`，优先级 `cover > image`（`候选`）。
  6. 第三条备选 = integration/Vite 资源映射表（记录在 §13.3，含不作为默认的理由：与 vendored 包内 glob 根耦合，正是 TB-17 的成因）。
- **OG 不受封面解析影响**（已知语义，非缺陷）：`og/[...slug].ts` 由 `takumi-js` 生成 `/og/<id>.png`，`og:image` 始终指向生成图（TB-20）。

### 5.4 重复 ID 与缺失资产构建期诊断（N-2 / N-3）

**事实基线（`VERIFIED_STATIC`）**：`astro/loaders` 在 7.4.13 只导出 `file` 与 `glob`，**不存在 loader 组合子**，且**没有**整集合「加载后、写库前」钩子（`content-layer.js:240-258`：`#doSync` 直接 `Promise.all(loader.load(context))` → `writeAssetImports` → `waitUntilSaveComplete`）；存储层同 id 直接覆盖（`mutable-data-store.js:333-347` last-writer-wins，digest 相同则 no-op）。→ **从数据存储反查重复不可行**（明令禁止此路径），拦截只能在 loader 内部逐条进行。

**主方案（第一顺位）= 启用 Astro 原生覆盖前检测**：`glob.js:104-131` 已在 `store.set` 之前 `store.get(id)` 比较并构造 `DuplicateContentEntrySlugError`（消息含集合、id、两个相对路径），但默认**仅 warn**，且要求 `existingEntry.filePath !== relativePath` 且**旧文件仍在**。主题在 `astro:config:setup` 经 `updateConfig` 把 **`prerenderConflictBehavior: "error"`** 设为默认（站点可显式覆写），并在作者文档写明该原生检测的两个漏检面（同路径改写、`ignore`/warn 语义与跨集合场景）。标签：**候选**（机制 `已验证`，作为主题默认的行为未在 PoC 内实测）。

**主方案（补漏）= 自定义 `generateId` 包装 `glob()`**：镜像默认规则（`glob.js:57-59`：有 frontmatter `slug` 则 `String(data.slug)`，否则 `getContentEntryIdAndSlug` 的 slug；`String(...)` 归一保留），在 loader 工厂内维护每集合 `Map<id, entryPath>`，同 id 再现即 **throw**（发生在 id 生成期、`store.set` 之前；`syncData` 循环无 try/catch → 直接构建失败），消息含冲突 id + 两个文件相对路径。posts/spec/dynamic/projects 各自独立命名空间。标签：**候选**——`getContentEntryIdAndSlug` 的扩展名/大小写/非 ASCII 规则未逐字读通（`github-slugger@2.0.0` 在装但是否被调用 = **未验证**），镜像规则须以 spike 实测校准，不得凭猜测写进契约。

**备选（候选，不作默认）**：以 `DataStore` 接口包装 `store.set` 的代理 loader —— 需代理整个存储接口并自行复刻 digest 短路语义。

**验收**：两个同 slug fixture 必须构建失败并列出双路径；PoC 已证「不修即静默覆盖且 `/api/allPostMeta.json` 只留胜者」（TB-1，`VERIFIED_RUNTIME`）。

**N-3 缺失资产诊断（主题自研，`候选`）**：

- `image` 值相对文章目录不存在 → 构建期错误清单（字段 + 文件 + 解析路径）。
- 以 `/` 开头且**已解析的** `config.publicDir`（从 `astro:config:setup` 钩子参数取，**禁止** `process.cwd()`）下不存在 → 同列错误。
- 远程 URL 无法在构建期判定存在性 → 记入 §13.1 已知限制，不假装诊断。

### 5.5 URL 稳定性与重定向责任（N-4）

- `posts.id` 是路由键：显式 `slug` 优先，其余由 Astro 文件路径产生（`glob.js:57-59`）；路径改名可能改变 URL。
- **旧→新映射由站点拥有**（主题不猜测）：站点 `redirects` 配置，集成在 `astro:config:setup` 读**已解析的** `config.redirects`（该时点可能已被子配置覆盖 → 读它而非反推）并经 `updateConfig({ redirects })` 交 Astro 编译（`create-manifest.js:370-425`）；`build.redirects` 默认 `true` → dev 与 prerender 自动生效；SSR 路由由 `generate.js:406-434` 在页面渲染前发出；`redirectsToOutdatedOnMissingPage` 默认 `false` = 404。
- **写入顺序（条款）**：站点 `astro.config.mjs` 的 `redirects` 为权威；集成的 `updateConfig` 只补默认、不覆写站点显式值；最终值以 `astro:config:done` 的 config 为准并记入构建日志。标签：机制 `已验证`（`integrations.d.ts:324-338`、`hooks.js:74-78,143-146`、`:339-345`），集成侧实现 `候选`。
- 迁移干跑必须输出 ID、旧 URL、新 URL、冲突与批准的重定向清单；已发布地址必须保留或有明确 301 映射。

### 5.6 升级不覆盖用户内容（N-5，C4）

- 包**不得**向站点内容根写任何文件（无 scaffold、无 prune、无迁移写入）。
- `src/content` 与演示资产不进包（§6.2）。
- 脚手架只在新建站点时运行，且必须 dry-run + diff 预览。
- 升级与回退在同一站点只更换包版本：验证输出版本，以及用户文件、当前包在每一步前后的逐项哈希（PoC 的 inventory 对比方法即此条的验证手段，§12）。
- **未验证**：真实的跨版本升级/回滚（含 `astro sync` 产物、`dist` 缓存、Pagefind 索引重建）未在 PoC 中执行——PoC 只做了同版本双消费模式，列为 §13.1 spike。

### 5.7 站点根 / 内容根 / `publicDir` / 配置路径解析（N-10，指令 4）

**统一规则**：集成侧一律从钩子参数取 `root/srcDir/publicDir/outDir/cacheDir/site`（`integrations.d.ts:324-338`、`hooks.js:74-78,143-146`）；`astro:config:done` 是拿最终 config 的时点（`:339-345`）。构建期 define 除 `__FIREFLY_SITE__` 与两个 OG define 外，必须补 `__FIREFLY_CONTENT_ROOT__`、`__FIREFLY_PUBLIC_DIR__`，由 `astro:config:setup` 的已解析 config 计算，**不得取自 `process.cwd()`**。`__FIREFLY_OG_FONT_DIR__` **排除**在此清单外——它由包内 `import.meta.url` 解析（`firefly.config.mjs:364-368` 的 `dirname(createRequire(import.meta.url).resolve("@fontsource-variable/noto-sans-sc/unicode.json"))` 与 `import.meta.resolve("takumi-js/response")`），packed 已证可用，**不得列入站点侧前置文件清单**。

**7 处原生路径假设（4 处 `process.cwd()`／裸相对路径 + 3 处模块 URL `import.meta.url`；`git show 5de25c40:<path>` 逐字节核对均在基线树内，`VERIFIED_STATIC`）**：

| # | 位置 | 现象 | 处置 |
|---|---|---|---|
| 1 | `src/components/layout/Footer.astro:11-20` | 读 `process.cwd()/src/config/FooterConfig.html` → 解析到**站点**副本，主题自带同名文件**永不被读** | 改为 define / 配置注入；作者文档写明站点侧同名文件优先 |
| 2 | `src/components/widget/SiteInfo.astro:30,38` | `new URL("../../../package.json", import.meta.url)` 与 `createRequire(import.meta.url)`：版本读取锚定模块位置，装成包后读到主题自身元数据 | 改为从站点配置注入版本 |
| 3 | `src/utils/gallery-utils.ts:24-30` | 扫 `process.cwd()/public/gallery/<id>`，而集成的 `updateConfig({publicDir})` 指向缓存目录 → **图片在产物里、相册页没有照片** | 从 `config.publicDir` 取根；实证 `packed/dist/gallery/firefly-2026/` 含 `1.avif`/`cover.avif` 而同目录 `index.html` 零命中 |
| 4 | `src/pages/vndb.astro:86-93` | 扫 `process.cwd()/public/vndb-covers/`，生产它的 `scripts/generate-vndb-covers.ts:8` 不在 tarball 内 → 消费方静默回退远程 URL | 站点侧前置资产清单 + 缺失即诊断 |
| 5 | `src/plugins/remark-wiki-link.js:13` | `POSTS_DIR` 由 `new URL("../content/posts/", import.meta.url)` 得出：模块位置解析，打包后指向包内目录 | 改 define |
| 6 | `src/components/features/SakuraEffect.astro:388` | worker 由 `new URL("../../workers/sakura.worker.ts", import.meta.url)` 解析；安装后是否失效 **未验证**（候选，packed 未触达该页） | 无论实测结果，改 Vite 资源导入（`?worker`）以消除模块位置依赖 |
| 7 | `scripts/site-root.ts:9-11` | 相对路径 `existsSync("dist/client")` 隐含 cwd = 站点根 | 主题脚本不进包（§6.2），站点侧改用 define |

**PoC 侧路径写法实测（全补丁 `process.cwd` 仅 1 处，`VERIFIED_STATIC`）**：`firefly.config.mjs` 全文 `process.cwd` **0 命中**，路径解析均走包根（`:158` `new URL("./src/icons", import.meta.url)`、`:243` svelte `configFile`、`:365` `createRequire(…).resolve`、`:367` `import.meta.resolve`）；唯一 `process.cwd()` 在 `theme.mjs:59` 的 `fs.allow`（dev 白名单，`theme.mjs` 不进包）。故 PoC **未新增**「站点 cwd／内容根」类缺陷；`theme.mjs:4` 的 `tsImport` 使 `tsx` 成为运行时依赖，成因归 Suntory（§6.3）。

**本表覆盖口径**：只统计会被消费方安装执行的解析点；`PocCodeAnatomy §5.2` 另列的 `scripts/generate-lqips.ts`、`scripts/subset-fonts.ts`、`scripts/new-dynamic.js` 是 PoC 构建脚本（不进包，§6.2），不计入 7 处原生清单。`og/[...slug].ts:179` 的 `./src/…`／`./public/…` 裸相对候选属同族写法，归 OG 链路（§5.3、TB-20），不影响封面解析结论。

**三条根因必须闭环**（§5.7 的验收即此三条不再静默）：

1. 站点侧同名文件遮蔽（Footer / VNDB covers）；
2. `theme.mjs:31-35` 的 `updateConfig({publicDir})` 与 `gallery-utils.ts` 的 cwd 扫描错配（相册空列表）；
3. `schema-image.ts` 被 PoC 自改为 `import.meta.glob("../**")` 并叠加 `!src/content` 造成的封面静默失败（补丁 hunk `@@ -9,7 +9,7 @@`、`@@ -22,11 +11 @@`；上游原样是 `"/src/**"`）→ 归 `Suntory Integration Bug`。

封面/媒体解析、站点配置读取、OG 输出三条链路的根目录来源必须**单一且可诊断**。`suntory-theme/collections` 指向裸 TS 的可行性与工厂默认 `contentRoot` 均列 **未验证** 候选（§13.1）。


## 6. 包契约 `suntory-theme`

### 6.1 身份与版本

- 包名 **`suntory-theme`**（D2）。registry 实测事实：`firefly` = 无关包 `0.1.0-beta.2`；`suntory` = `1.0.0` 已占用；`suntory-theme` 可用（2026-11-29 核实）。
- **自有 semver 主线，首版 `1.0.0`**；**不沿用** firefly 的任何版本线或 tag。
- `package.json` 增加自定义字段 **`x-firefly-baseline: "5de25c40cf3778451107dd2508e869536dac27ad"`**，并在包根发布 **`UPSTREAM.md`**：记录基线 SHA、上游 owner `CuteLeaf/Firefly`、fork 自 `saicaca/fuwari` 的事实、每个 vendored 批次对应的 `Adopted-from` / `cherry-pick -x` 记录、许可证声明与 C3 排除清单。
- `engines` 必须与 §6.3 的 peer 下界一致（`VERIFIED_STATIC`：PoC 环境 Node `v24.22.3`、npm `11.19.1`、pnpm `12.23.0`、Astro `7.4.13`）。

### 6.2 `files` / `exports`

| 子路径 | 目标 | 说明 |
|---|---|---|
| `.` | 集成入口（`theme.mjs` 等价物） | `astro.config.mjs` 唯一必需 import |
| `./collections` | `defineFireflyCollections` 工厂 | 公开 API；**当前指向未编译的 TS 源**（PoC `node_modules/firefly/package.json:5-10`）→ 裸 TS 导出可行性 = **未验证** 候选（§13.1），发布前须给出编译产物或说明依据 |
| `./MainGridLayout.astro`、`./Footer.astro` | 布局覆写入口 | 供覆写文件导入真实原件（§4.4） |
| `./theme` | 样式/令牌入口 | 公开 |
| `./config` | 默认配置与类型 | 公开（对应 `shirones/config` 的角色） |

- `files` 白名单**必须排除**：`src/content`、演示文章与演示媒体、`poc/`、`scripts/`、上游专属 CI/CD 与部署配置、未核实授权的资产（§6.5）。
- 矛盾必须消除：PoC 的 `files` 同时写 `!src/content` 又保留 `src/content.config.ts`（167 B，`defineFireflyCollections()` 无参）——后者在消费方构建中是**死代码**（Astro 只读 `<root>/src/content.config.ts`）。条款：从包内删除该文件，或把它变成有文档意义的模板并在 §5.1 说明；不得两存。
- 实测基线：PoC tarball 清单 `packed-theme-before.json` = **467 文件**、`poc:0`、`scripts:0`；重排后每条依赖变更须附 packed 体积前后对比。
- `sideEffects` 必须显式声明（样式与 `public/` 叠加钩子为副作用；组件与 utils 不是），避免打包器 tree-shake 掉 `<style lang="stylus">` 相关导入。

### 6.3 依赖分层目标形态（N-6：不得破坏 install-and-use 与 Pagefind）

按**解析机制**而非「有没有源码 import」决定归属，每条附 `file:line` 与 packed 前后对比：

| 归属 | 包 | 依据机制 |
|---|---|---|
| `peerDependencies` | `astro` | 宿主 CLI；官方集成一律 peer 它（`@astrojs/svelte/package.json:34-38`） |
| `peerDependencies` | `stylus`、`esbuild` | Vite 8 从**项目根**解析预处理器/minifier：`vite/dist/node/chunks/node.js:30895-30903` `loadPreprocessorPath(lang, root)` 抛 `Preprocessor dependency "stylus" not found. Did you install it?`；主题 3 处 `<style lang="stylus">`（`FloatingButton.astro:47`、`FloatingTOC.astro:86`、`SidebarTOC.astro:81`） |
| `peerDependencies` | 8 个 `@iconify-json/*` | `astro-icon/dist/loadIconifyCollections.js:5,17,43-57` 从**站点** `package.json` 发现数据集；`@iconify/utils/lib/loader/fs.js:17` 用 `process.cwd()`。数据集装在主题包 `node_modules` 下站点看不见 → **必须 peer**；**不得称未使用，也不得留在 dependencies** |
| `peerDependenciesMeta.optional` | `@astrojs/cloudflare`、`wrangler` | **前置代码改动**：`firefly.config.mjs:4` 是顶层静态 import，而适配器是条件式的（`:66-70` `process.env.CF_WORKERS ? cloudflare({prerenderEnvironment:"node"}) : undefined`）→ 必须先改成该分支内的动态 import 才能可选化（`@astrojs/cloudflare/package.json:43-46` 自身已把 `wrangler ^4.125.0` 列为 peer） |
| `devDependencies` + 站点自持 | `pagefind` | 真实调用链 = `spawnSync("pagefind", ["--site", siteRoot], {shell: win32})`（PoC 树 `scripts/run-pagefind.ts:7-16`，**不是** `import.meta.resolve`）；消费者从不执行主题脚本（主题 `build` 只在主题仓 CI `deploy.yml:46-47`；站点 `build.yml:44` 是裸 `pnpm astro build`；集成钩子只做 `cpSync(public)` + `injectRoute`）；PoC 站点已自行声明 `"build": "astro build && pagefind --site dist"`（`poc/site/package.json:5`）与 `"pagefind": "1.6.0"`（`:20`）；packed 安装只落地 `@pagefind/linux-x64`（`matrix-8/packed/node_modules/.package-lock.json:2561`，**无** `@pagefind/*/ui-index`）；搜索 UI 是静态产物按 URL 引入（`Navbar.astro:434-443`，`url('/pagefind/pagefind.js')`） |
| `devDependencies` | `@astrojs/check`、`typescript`、`@types/mdast`、`@types/hast` | 只服务 `astro check` / `tsc`（`astro/dist/cli/check/index.js:19,22`） |
| **删除冗余直接声明** | `@napi-rs/wasm-runtime`、`@iconify/utils`、`satteri`、`@astrojs/markdown-satteri` | transitive 已覆盖且树内零 import |
| **移出 runtime（scripts-only）** | `glob`、`pinyin-pro`、`subset-font`、`minify-inline-scripts`、`esbuild`（改 peer 后从 deps 移除） | 只在主题仓脚本中使用；站点不需要 |
| **移出 runtime（Suntory 侧成因）** | `tsx` | 现只因集成入口用 `tsImport` 执行 TS 版配置 → 配置入口转 `.mjs`（TB-9）即消除；归 `Suntory Integration Bug`，**不是**上游缺陷 |

- peer 版本写成 **caret/下界区间**，不用精确 pin：`stylus ">=0.54.8"`、`esbuild "^0.27.0 || ^0.28.0"`；`astro "7.4.13"` 这类精确 pin **不采纳**。
- **诚实标注**：`npm i suntory-theme` 后开箱可构建 = **候选**——matrix-8 用 `--legacy-peer-deps` 安装、从未行使 peer 解析（§2.2）。spike：npm 与 pnpm 各跑一次干净站点安装 + 构建 + 图标渲染 + `<style lang="stylus">` 编译（§13.1）。npm ≥7 自动装必需 peer 并跳过 `peerDependenciesMeta.optional: true`（npm RFC 0025/0030）；pnpm/yarn 的 peer 语义**未验证**。

### 6.4 配置 API

- 键空间：站点 `site.json`（或站点 `src/config/*` 的等价入口）→ 深合并到主题默认配置；主题不读站点源码目录的散落文件（除 §4.4 具名覆写槽）。
- **深合并语义（N-9，条款）**：纯对象**递归合并**；数组**整体替换**；`null` **显式清空**。此表即作者契约，写入 README。
- `base` 与 `trailingSlash` **必须从站点配置读取**，消除 PoC 的硬编码（`firefly.config.mjs:74-79`，TB-10）。
- 主题必须**实际消费**站点传入的配置对象：PoC 只透传裸 site 对象，`src/config` 除 `FooterConfig.html` 外不被读取（TB-13，§13.1 列为待闭环功能面）。
- 配置入口文件形态：`.mjs`（§6.3 `tsx` 条）。

### 6.5 资源与许可

- 上游代码层 **MIT** 声明与 fork 自 `saicaca/fuwari` 的事实必须随包保留（`UPSTREAM.md` + 源码头）。
- **C3 排除清单**（发布前置）：`public/pio/**` 66 个 / 6,531,004 B；`snow_miku` Live2D 模型（`model.moc`，其 `model.json:2-3` 仅给 `"posted": "Dreamer-Paul"` = 再分发者，非许可文本）；非图二进制 6 个 / 8,922,693 B（含 7,488,044 B wav、936,680 B mp3）；`src/config/musicConfig.ts:32,54-57` 指向的曲目封面形态资产；演示 `src/content/**` 16 个图片 / 1,259,558 B（本就不进包）。
- **实测事实**：packed 安装副本内含图片 100 个 / **8,075,519 B**，其授权状态 **未验证** → **未授权资产不得发布**；补丁内除 PoC 自产 `prism.png`（`literal 11415`）外不含任何主题 `public/`、`src/assets/`、`src/content/` 文件（35 个 diff 头逐条核对，`VERIFIED_STATIC`）→ 该 8 MB 是**上游自带**，不是我们加入的。
- 上游 `README.md:271,294,296` 只声明代码层 MIT 与 fork 来源；grep `素材来源|CC BY|CC0|模型来源|License` **零命中** → 许可链缺失是上游事实，非本 SPEC 可推断为「已授权」。

### 6.6 发布门禁（Gate 5，未申请）

1. §10 全部验收项通过并有产物。
2. **资产授权核实或剔除**完成（§6.5）——Owner 在 Gate 3 即须知情。
3. peer 重排后的干净安装 spike 通过（npm + pnpm）。
4. registry 名占用事实已复核（`suntory-theme` 仍可用；`firefly`/`suntory` 已被占用）。
5. `x-firefly-baseline` 与 `UPSTREAM.md` 与本包内容一致。
6. Owner 显式批准（C7：技术选型确认 ≠ 批准 publish）。

## 7. 上游契约

### 7.1 基线采纳方向

- **方向（C1，反转）**：Suntory 是产品与目标历史；Firefly `5de25c40…` 是**目标源码基线**。Suntory 已有的有效修复按 §9 的映射**前向移植**到基线，而不是把 Suntory 变成 Firefly 的下游 fork。
- **机制（D3 = upstream-tracking §8.3 Option A）**：从 fetched 的 `firefly` remote 对干净的单一目的 commit 用 `git cherry-pick -x`（对象在本地存在，尽管历史无关；`-x` trailer 记录真实源 SHA）；混合提交提取**最小等价补丁** + provenance trailer。无捏造祖先、无 force-push、可逐 commit 评审、可 revert；走正常 PR + CI + final-head 复核。
- **明确否决**：把 Suntory `main` 重写到 Firefly 之上、或合成假 merge-base（捏造祖先、改写历史）。
- **备选（候选，非默认）**：§8.3 Option B（`git merge --allow-unrelated-histories`，一个 join commit、两条真实祖先、无 graft）仅在 Owner 于 #35/#36 之后批准整体基线采纳时启用。
- **分支（D4）**：`r3/firefly-theme-base` 切自**实施当时最新** `origin/main`；本轮不锁分支，并行轨道继续推 `main` 时以 §14 M1 重取 SHA 为准（C2）。

### 7.2 provenance 规则

- 每条采纳 commit 必须带来源标记：`Adopted-from: <SHA>`（或 `cherry-pick -x` 自动生成的 `(cherry picked from commit …)` 行）。
- 混合提交：提取最小等价补丁，并在 commit body 说明被丢弃的部分与原因。
- **禁止冒充原创**：vendored 或移植的代码不得写成 Suntory 原创；删除来源标记视为契约违反。
- 反向贡献（§7.4 路由）同样带 Suntory 来源说明，形成双向可追溯。

### 7.3 游标三态与镜像发布

- Firefly 与 Shirone **各自独立**维护 **Observed / Reviewed / Adopted** 三态游标（upstream-tracking §2、§4 生命周期）；游标只对**实际检视过的区间**前进。采纳类别沿用 `ADOPT` / `EVALUATE` / `SKIP` / `DEFER` / `ALREADY_PRESENT`（另有 `EXTERNAL` / `BLOCKED_WITH_EVIDENCE`）。
- **本轮实测**：`git ls-remote --symref firefly HEAD` = `5de25c40…`（ref `master`）→ Observed = 基线本身，零漂移；Reviewed 区间 = FF-1…FF-46 + PR #738–#747；Adopted = 空（尚未实施）。
- **`upstream/firefly` 镜像维持 `DEFER_PUBLICATION`**（upstream-tracking §8.2），原生 remote 跟踪保留。**恢复发布的前置条件**：(1) 逐资产许可核实完成（MIT 只覆盖代码版权行，miHoYo 署名美术的再分发授权未确立）；(2) 镜像提交不得携带上游 `deploy.yml`（`pages: write`，push filter `master` + `workflow_dispatch`）或任何可在本组织触发部署的 workflow；(3) Owner 批准。

### 7.4 贡献路由与协同披露

**路由（upstream-tracking §8.6）**：Firefly 原生缺陷 → PR 到 **`CuteLeaf/Firefly`**（首次需要时 fork `markd3ng/Firefly`；2026-11-28 核查无 Suntory  authored PR，无重复；提交前对照社区 PR 如 #735/#736）；Shirone 集成缺陷 → PR 到 shirone 仓库（ports #193–#200 保持 open，不得重投）。

**既有策略（四条出处直接引用，不重写）**：

- `../analysis/firefly-2026-11-29-remediation-recheck.md:122-128`：「SEC 轨道（FF-1/2/4/10）细节不进公开 Issue/PR 正文，走私有披露；无渠道则最小公开 issue（零可利用细节）」
- `../analysis/2026-11-28-baseline-findings-triage-analysis.md:30`：「Security-sensitive fixes must use coordinated disclosure … do not add sensitive material to public evidence」
- `../analysis/2026-11-28-upstream-tracking-analysis.md:92`：「For security-sensitive fixes, follow coordinated disclosure; no public sensitive reproduction data」
- Suntory issue **#9**（closed）正文：「coordinate security-sensitive items privately with upstream before public disclosure / Do not publish reproduction payloads or sensitive evidence in issue/PR bodies」

**四条安全机制（细节已在 `audit-and-analysis` 公开，故本节按事实陈述而非保密承诺；锚点为游标 `5de25c40`）**：

1. **FF-1**：`src/utils/memos-adapter.ts:59,65,206` 未净化的 `Marked` 输出，落到 `src/components/pages/dynamic/DynamicFeed.svelte:204`（`content.innerHTML = entry.html`）与 `src/components/widget/DynamicSidebar.svelte:71`。修复 = 复用**已安装**的 `sanitize-html`（仓内先例 `feed-utils.ts:134`）。
2. **FF-2**：`src/utils/crypto-utils.ts:28-29` 用确定性 HMAC 派生 salt/iv，`:30-36` PBKDF2(100000, sha256) → AES-GCM（`VERIFIED_RUNTIME`）。两份口令相同的密文满足 `C1⊕C2 = P1⊕P2`，即 **GCM nonce 复用**；`:15-19` 的注释「确定性便于缓存」本身即缺陷陈述。修复 = 随机 salt/IV 并打包进密文载荷。
3. **FF-4**：`src/components/features/EncryptedContent.astro:86,188,196,201` 把明文口令整页生命周期存放在 `sessionStorage`；与 FF-1 **链式**成立 → 一次 XSS 即可取得口令。
4. **FF-10**：`src/utils/toc-shared.ts:115-131` 只转义 `aria-label`/`title`；`:119 href`、`:121 data-heading-id`、`:128 ${item.text}` 未转义 → 属性注入。

**暴露事实（实测，2026-11-29）**：`markd3ng/Suntory` `visibility=public`、`has_issues=true`、`security-advisories` 端点 200；`origin` 44 个 head 中无任何名字含 `sec|vuln|CVE|disclos|patch|priv` 的分支（本地与 `shirone`/`firefly` remote 同样无）；而 `origin/audit-and-analysis` 已公开 FF-1/2/4/10 的机制细节 → **事后 embargo 不可达**。PoC 分支与补丁的泄漏扫描 **0 命中**（README 0 / patch 0），未泄漏凭据或未授权资产。加密文章的产物暴露面另有一处实测：FF-5 的 `sitemap-0.xml` 含 `/gallery/encrypted-test/`、`/posts/encrypted-demo/` 两条 URL，`llms.txt:22`、`api/allPostMeta.json`、`og/encrypted-demo.png` 亦可见（Pagefind 索引干净），修复载体为上游 PR #738@`00e5a557`。

**处置原则（条款）**：

- **真实漏洞条目不得自动进入公开 PR 批次**；SEC 四项与普通 bugfix 批次物理分离。
- 普通 bugfix 走常规流程（含 CodeRabbit 评审），**不被 Base Migration 阻塞**，也无需等待 §7.1 完成。
- embargo 路线由 Owner 裁定，本 SPEC 只记录选项、不默选：**(A)** 视为已披露 → 修复优先，按协同披露向 `CuteLeaf/Firefly` 提修复 PR（正文零可利用细节）；**(B)** 继续最小扩散 → 私有渠道先行，无渠道则上游最小公开 issue（零可利用细节），本仓细节保留在私有 Project #3 关联文档内。

### 7.5 反裁剪护栏

- 上游同步的每一批次必须以 §8 冻结清单做「**表面不得消失**」检查：路由、组件、配置键、视觉与交互行为逐项比对，任何被裁掉的表面即为回归。
- 该检查**取代** upstream-tracking §8.5 的「trim 后上游评审可跳过只触及已删表面的变更」规则——本项目**不做裁剪**（先前要求 4），因此不存在「已删表面」的豁免；共享文件（config schema、构建管线、路由、依赖）的变更一律继续做安全与正确性筛查。

### 7.6 Shirone 关系

- Shirone 是**历史祖先与技术上游**（Suntory 现有实现源自 Shirone 主题），不是本次交付形态的依赖方；Firefly 是**目标源码基线**。
- 回流记录（`round2 §上游回流`）：shirone PR **#201–#207**，56 项已移植 + skip 清单；ports #193–#200 保持 open，不得重投。
- Shirone 侧集成缺陷继续按 §7.4 路由，与 Firefly 前向移植互不阻塞。


## 8. 保留性契约（冻结清单）

先前的 8 条要求 4（「不裁剪、不删除功能」）在此变成**可核对的清单**；§7.5 的同步批次以本表为护栏，不存在「已删表面可跳过评审」的豁免。

### 8.1 路由与端点（游标 `5de25c40` 的 `src/pages` 全集）

| 家族 | 文件 | 冻结的公开表面 |
|---|---|---|
| 主页与分页 | `/[...page].astro` | `/`、分页序号页 |
| 文章 | `/posts/[...slug].astro`、`/archive.astro`、`/categories/index.astro`、`/tags/index.astro`、`/series/index.astro` | `/posts/*`、`/archive`、`/categories`、`/tags`、`/series` |
| 项目 | `/projects/index.astro`、`/projects/[slug].astro` | `/projects`、`/projects/*` |
| 动态 | `/dynamic/index.astro`、`/dynamic/comments.astro`、`/api/dynamic.json.ts` | `/dynamic`、`/dynamic/comments`、`/api/dynamic.json` |
| 图集 | `/gallery/index.astro`、`/gallery/[album].astro` | `/gallery`、`/gallery/*` |
| 社交页 | `/friends.astro`、`/guestbook.astro`、`/sponsor.astro`、`/about.astro` | 同名路径 |
| 站点服务 | `/search.astro`、`/404.astro`、`/rss.astro`、`/atom.astro`、`/rss.xml.ts`、`/atom.xml.ts`、`/robots.txt.ts`、`/llms.txt.ts`、`/api/allPostMeta.json.ts`、`/og/[...slug].ts` | `/search`、`/404`、`/rss.xml`、`/atom.xml`、`/robots.txt`、`/llms.txt`、`/api/allPostMeta.json`、`/og/*.png` |
| 外部追踪页 | `/bangumi.astro`、`/bilibili.astro`、`/myanimelist.astro`、`/vndb.astro`、`/booknav.astro` | 同名路径 |

- **条款**：任何轨道不得使上述任一路由消失、改名或改变其语义（含 `rss.astro` 与 `rss.xml.ts`、`atom.astro` 与 `atom.xml.ts` 的**同名双文件冲突**——该冲突本身是缺陷簇 F-120/#36，处理方式是消歧，**不是**顺手删掉一条）。
- 逐路由验收 = **HTTP 200 + 关键 DOM 断言**（标题/主容器/该页核心组件存在），与 matrix-8 实测的 27 个 HTML 页面对齐；实测页面数与本表条目数不等是正常的（`[slug]` 类展开为多页），但**每一项都必须有对应产物**。

### 8.2 配置键与功能开关

- 站点 `site.json` 既有键全部保留且语义不变（新增键只加不改）；主题默认值深合并（§6.4）。
- 功能开关（搜索、评论、加密文章、Memos/dynamic、追踪站点、Live2D/pio、音乐）全部保留其**行为**；pio 与音乐等资产受 §8.4 门禁的，是**不发布该资产**，而不是删开关或删组件。
- 零额外负担原则继承 AGENTS.md：关闭的可选特性 = 零外部请求、零 DOM/布局足迹、零 bundle 膨胀（动态加载）。

### 8.3 视觉与交互

- 主题 token 体系（颜色、圆角、字体阶、动效时长/缓动）与现有页面视觉基线**冻结**；覆写机制（§4.4）只能增加表面，不能改动默认渲染。
- 图标仍全部经 SSR 内联 SVG 路径输出，**不得**引入客户端 Iconify 网络获取或第二条图标路径。
- Swup 生命周期：路由变更响应必须走 `content:replace` / `page:view` / 事件委托；SSR-only 输出必须免水合可用；持久外壳（`#swup-container` 之外）的行为不得随重构改变。

### 8.4 资产门禁（Gate 3 Owner 知情项）

- packed 安装副本实测含图片 **100 个 / 8,075,519 B**，授权状态**未验证**；`public/pio/**`（66 个 / 6,531,004 B）、`snow_miku` Live2D（仅 `posted: "Dreamer-Paul"` 再分发者信息）、非图二进制 6 个 / 8,922,693 B（含 7,488,044 B wav、936,680 B mp3）、`src/config/musicConfig.ts:32,54-57` 指向的曲目封面形态资产 → 全部列入 §6.5 排除清单。
- **条款**：未核实授权的资产**不得发布**；这是 **Gate 5 硬条件**，同时是 Gate 3 必须让 Owner 知情的风险项。功能保留（§8.2）与资产不发布之间的唯一许可出路是「关闭入口 + 保留代码路径」，**不得**为此删除组件或路由。

## 9. 缺陷分类与前向移植入口

唯一权威映射表：`../analysis/2026-11-29-unified-defect-classification-analysis.md`（**192 行 = F 126 / FF 46 / TB 20**，11 列，每条恰有一个判定）。本节只给入口与计数，不复述行内容。

### 9.1 判定分布

| 轨道 | 行数 | 判定分布 | Forward-port |
|---|---|---|---|
| F（Suntory 已关闭批次遗留） | 126 | Already Fixed 98 / Deferred 11 / Duplicate 11 / Not Applicable 4 / Regression Test Only 2 | **0** |
| FF（Firefly 原生缺陷） | 46 | Forward-port 41 / Deferred 4 / Not Applicable 1 | **41** |
| TB（Track B 包契约） | 20 | Forward-port 16 / Deferred 2 / Not Applicable 1 / Regression Test Only 1 | **16** |
| 合计 | **192** | — | **57** |

七类分布（全 192 行，权威表 = 分类文档 §4.3）：`Confirmed Upstream Bug` **41**、`Suntory Integration Bug` **74**、`Compatibility Issue` **3**、`Architecture Limitation` **12**、`Engineering Optimization` **49**、`Product Decision` **6**、`Verification Gap` **7**。

### 9.2 commit 未提及的 45 行

基线覆盖统计以 `origin/main` 为准：**173 个 commit**，其中 **81 个** F 行 id 被 commit message 提及，**45 个未被提及**。未提及行的判定分布：Already Fixed 23 / Deferred 9 / Duplicate 7 / Not Applicable 4 / Regression Test Only 2。

- 其中**修复类** 34 行（Already Fixed 23 + Duplicate 7 + Regression Test Only 2 + …按判定口径计）**每一行**都必须给出迁移判定与承接位置，不得留空；剩余行以 `§E:NN` 或根行引用为据。
- **R2b 更正**：round2 报告实际度量值为 **34**（非早期口径的 35）。差值 = **F-44**（§E 判 `DUPLICATE`，折入 F-27 的修复，round2 批次 #34@`0ac3487d`）。
- id→PR 映射的权威来源是 §B/§E 表与 round2 表，**不得**从 commit message 反推。

### 9.3 三个缺陷簇（跨轨道定位，互斥归类）

| 簇 | 锚点（游标 `5de25c40`） | 说明 |
|---|---|---|
| **封面 / 图片覆盖** | `src/utils/schema-image.ts:11-14` 的 `import.meta.glob("/src/**…")`（上游原样，非移植引入）、`src/utils/content-utils.ts`、`src/utils/image-utils.ts`、`src/components/common/ImageWrapper.astro:76`、`src/pages/posts/[...slug].astro:82-84`、`src/pages/og/[...slug].ts` | Firefly 树中**不存在** `src/utils/post-content.ts`，任何锚点不得写它 |
| **内容 ID / slug 重复** | `5de25c40:src/content.config.ts:63,95,100,109`（四条 glob pattern，**无** `.astro` pattern） | 详见 §5.3（N-2 修正后的口径） |
| **站点根 / 路径解析（cwd 与模块 URL）** | 原生 7 处：`src/components/layout/Footer.astro:11-20`、`src/components/widget/SiteInfo.astro:30,38`、`src/utils/gallery-utils.ts:24-30`、`src/pages/vndb.astro:86-93`、`src/plugins/remark-wiki-link.js:13`、`src/components/features/SakuraEffect.astro:388`、`scripts/site-root.ts:9-11`（逐条现象与处置见 §5.7） | PoC 无新增同类缺陷：全补丁唯一 `process.cwd()` 在 `theme.mjs:59`（dev 白名单，不进包），`firefly.config.mjs:158,243,365,367` 为包根解析；`tsx` 依赖归 **Suntory Integration Bug**（TB-16） |

**§8 与 §5 的连带条款**：14 处 PocCodeAnatomy §8 缺口全部有 TB 承接并有 SPEC 条款（映射表见分类文档 §4.4）；§5.7 的 7 处原生 + PoC 侧 1 处 dev 白名单即本簇第三行的完整清单。

### 9.4 TB-1…TB-20 条款映射（条款覆盖核对表）

现象与证据不复述，见分类文档 §4.4 对应行；本表只证明「每个 Track B 缺陷都有 SPEC 条款承接」。「缺口」列 = PocCodeAnatomy §8 编号映射（同一缺口可对应多行）。

| TB | 缺口 | SPEC 条款 | 最早介入里程碑 |
|---|---|---|---|
| TB-1 | §8-1 | §5.4（N-2） | M3 |
| TB-2 | §8-14 | §5.1、§5.4（N-2/N-3） | M3 |
| TB-3 | 非 §8 缺口（正文媒体回归锚点） | §5.3（N-1/N-3） | M3 |
| TB-4 | §8-2 | §4.3 | M2 |
| TB-5 | §8-5 | §6.2、§6.5 | M2 |
| TB-6 | §8-13 | §4.4、§6.2（N-7） | M3 |
| TB-7 | §8-9 | §5.7（N-10） | M2 |
| TB-8 | §8-4 | §6.3（N-6） | M2 |
| TB-9 | 非 §8 缺口（`tsx` 成因） | §6.3（N-6）、§6.4 | M2 |
| TB-10 | §8-7 | §6.4（N-9） | M3 |
| TB-11 | §8-6 | §5.7、§6.2（N-10） | M2 |
| TB-12 | §8-8 | §4.4（路由注入白名单与冲突诊断）、§6.2（N-8） | M3 |
| TB-13 | §8-7 | §6.4（N-9） | M3 |
| TB-14 | §8-10 | §5.6（N-5） | M3 |
| TB-15 | §8-11 | §6.5、§8.4、§11.3 | **Gate 3** |
| TB-16 | §8-9 | §5.7（N-10） | M2 |
| TB-17 | §8-3 | §5.3（N-1） | M3 |
| TB-18 | 非 §8 缺口（权威运行声明） | §2.2、§13.1 | — |
| TB-19 | §8-12 | §13.1、§12（安装矩阵，即 matrix-8） | M2 |
| TB-20 | 非 §8 缺口（OG 解耦） | §5.3、§10 A1 | M1 |

- **编号勘误与分工**：分类文档 TB-19 记载的是安装矩阵缺口（`run.sh:31`，仅 npm + `--legacy-peer-deps`），与 §13.1 的默认 `contentRoot` 分支缺口是两个不同缺口，二者均由 §12 **matrix-8（packed 安装与依赖分层）** 承接；`matrix-9` 在本文专指视觉／a11y／动效。

## 10. 验收标准

技术验收**全部**通过才可进入 Gate 4 申请：

| # | 类别 | 标准 | 判定方式 |
|---|---|---|---|
| A1 | 内容契约 | `posts` 23 键（17 组）字段契约、`image` 保持 `z.string().optional().default("")`、双根 loader 组装、重复 ID 冲突在覆盖前可检出 | matrix-1 + §5.1/§5.3 用例 |
| A2 | 覆写机制 | 4 个具名扩展点可用；未编译 `.astro` 导出经 `withTemplateLiteralPlugin` 与 `astro:env` 虚拟模块；覆写文件 import 真实原件且无自引用 | matrix-2 + matrix-3 |
| A3 | 包契约 | packed 清单**不含** `src/content/**`、演示文章、演示媒体、`poc/`、上游部署配置、未核实资产；`x-firefly-baseline` 与 `UPSTREAM.md` 存在 | 只读清单核对（§6.2/§6.5） |
| A4 | 依赖分层 | peer/dev/transitive 归属符合 §6.3；Pagefind 可构建；未使用 ≠ 未声明；`--legacy-peer-deps` 退出该路径 | matrix-8 |
| A5 | 保留性 | §8.1 每条路由 200 + 关键 DOM；§8.2 开关行为不回归；SSR-only 可用；无新增外部请求 | matrix-4 + 逐路由断言 |
| A6 | 视觉与 a11y | 与冻结基线一致（含 token 与动效），`prefersReducedMotion` 生效 | 视觉快照 + a11y 检查 |
| A7 | 上游契约 | provenance trailer 完整；游标三态与 `DEFER_PUBLICATION` 条件符合 §7.3；SEC 四项不进公开批次 | 提交历史与 PR 批次核对 |
| A8 | 双模式 | theme 仓库模式与 `shirones` 包模式（`src/integration/`）同时可用 | matrix-5 + 集成冒烟 |

## 11. 停止闸门

### 11.1 闸门状态

| 闸门 | 语义 | 本轮状态 |
|---|---|---|
| **Gate 1 Governance Ready** | 证据与治理基线就绪 | **已完成** |
| **Gate 2 Research Complete** | 研究完备 | **已完成但有缺口**：逐资产许可核实未完成；matrix-9 未执行；FF-6 / FF-16 / FF-13 未验证 |
| **Gate 3 SPEC Approval** | Owner 批准本 SPEC | **待 Owner**（本轮的终点） |
| **Gate 4 Implementation Authorization** | 批准实施（含 PLAN 派生） | **未申请** |
| **Gate 5 Publication/Deploy** | 批准发布或部署 | **未申请**（C7：SPEC 内任何条款都不构成发布授权） |

### 11.2 GitHub Project #3 事实

- Project `Suntory Development`（`public:false`）**2026-11-29 实时读取 = 29 个 item**；Status 是单选字段，选项名 `Todo` / `In Progress` / `Done`。**任何节点 id / option id 一律不写入本文档**：仓库 visibility 为 public 而看板为 private，按 §1.4 指令 6（不发布私有 Project 数据）只保留计数、issue 编号、状态与公开 issue URL；去 id 后的完整读回见 `$EVIDENCE/github-project-3-items.json`。
- **勘误**：早期规划笔记记「17 个 item」且称存在「issue #15 open 而 item 标 Done」的不一致；实时读取为 **29 项**，且 #15 对应 item **已经是 In Progress**（与其 open 状态一致，本轮**无需写入**）。旧数字来自 2026-11-28 的本地陈旧快照（该文件 `totalCount:15`），不得再引用。
- **#35 / #36 处置**（先读正文与实际未闭环项，再决定）：两项均 `open` / `In Progress`。#35 正文的关闭判据为「coverage 与 evidence review 完成后方可关闭」——本轮分类与 SPEC 属**待 Gate 3 批准**状态；#36 正文列出的交付物含「revised SPEC/ADR **and implementation PLAN proposal**」，并写明「Final base choice, trim list and product implementation remain Owner decisions」，而本轮按 §1.4 指令 1 **不产出 PLAN** → **两项均保留 open**，只补证据留言（附分类文档与本 SPEC 的提交 SHA），不做状态写入。
- **不新建任何卡片**；GraphQL 失败时降级为人工清单 + 原始 API 错误，**绝不伪造**成功。每次 REST 读回 JSON 存入 `$EVIDENCE/`。
- 本轮零实施提交、零产品代码改动、不新增强制 `public/` 资产、不做裁剪、不写第二份 SPEC/PLAN、不展开 12 个 Issue 清单。

### 11.3 Gate 3 需 Owner 裁定的事项（TB-15）

以下 5 项在 SPEC 内**只记录选项与其代价，不做默选**；未裁定即视为保持现状（继承 Suntory 语义）：

1. **资产与页面所有权模型 / 镜像语义**：站点为唯一权威、包内仅 fallback，还是双向镜像与冲突优先级 → 决定 §4.2 所有权矩阵行、§5.6（N-5）写入方向、§8.3 视觉资产归属。
2. **`link:` 受限模式的取舍**：是否长期保留受限开发模式（含其维护成本与误用风险，见 §4.3）→ 决定 §4.3 条款是「正式契约」还是「调试说明」。
3. **重复 slug 是否硬失败**：报错中断、构建警告、还是保持现状 last-wins → §5.2 字段表与 §5.4（N-2/N-3）诊断条款。
4. **封面是否只允许 `public/` 静态文件**：是（`image()` 可选，但静态封面为唯一允许值）或否（同时支持远程 URL）→ §5.3（N-1）与 §6.5。
5. **上游采纳范围与 SEC 披露路线 (A)/(B)**：是否接受「上游不合并则安全修复永久本地化」的代价，以及反向贡献的批次范围 → §7.1、§7.3、§7.4。

Owner 裁定同时是资产许可复核（§6.5、§8.4）与 Gate 5 前置条件（§6.6）的入口，不可拆分处理。

## 12. 验证方法

| 手段 | 状态 | 说明 |
|---|---|---|
| matrix-1 内容契约与 loader 组装 | 待执行 | 双根组装 + 重复 ID 冲突检出（§5.1/§5.3） |
| matrix-2 覆写机制 | 待执行 | 4 扩展点 + 虚拟模块解析 |
| matrix-3 `.astro` 导出解析 | 部分已有证据 | `withTemplateLiteralPlugin`（`dist/vite-plugin-virtual-astro/page.js:31`）；`astro:env` 请求形态已实测 |
| matrix-4 逐路由与 SSR-only | 待执行 | 脚本化可复用 `$EVIDENCE/browser.mjs`、`$EVIDENCE/inventory.mjs` |
| matrix-5 双模式（仓库 / npm 包） | 待执行 | 含 `src/integration/` 重配置路径 |
| matrix-6 loader 组合子 | **INVALIDATED** | `astro/loaders` 无 `pipe`：`astro.d.ts:1130-1133`、`loaders.d.ts:40-74`；PoC 用 `getEntries` 反查 `src/utils/post-content.ts:105-107` 属**未验证候选** |
| matrix-7 重复检测反查 | **INVALIDATED** | 反查式检测在 ID 重复时不可判别，不得作为机制引用 |
| matrix-8 packed 安装与依赖分层 | **已有部分证据** | 用 `--legacy-peer-deps` + `npm pack --ignore-scripts` 取得；**未**行使 `scripts` 生命周期与 peer 解析 → 干净安装 spike 仍待做 |
| matrix-9 视觉 / a11y / 动效 | 待执行 | 依赖主题初始化（`--mc-primary`）与 `onload-animation` 收敛后再断言 |

**N-1…N-10 状态总表**（每条恰有一个状态；机制面已验证而整体条款未实施时记 `候选`，并在末列写明已验证的部分）：

| 决策 | 状态 | 已验证的部分 / 待验证的点 |
|---|---|---|
| N-1 封面与正文媒体解析 | 候选 | 正文 Markdown 相对媒体在 packed 与 link 两模式 = 已验证（回归锚点）；原生回退语义 = 已验证（源码）；12 处入口收束与同字段混合取值 = 未验证 |
| N-2 重复 ID fail-fast | 候选 | `glob.js:104-131` 原生冲突与 `prerenderConflictBehavior` = 已验证（源码）；主题默认值与 `generateId` 镜像默认 id 规则 = 未验证 |
| N-3 缺失资产构建期诊断 | 候选 | 「loader 无写库前钩子、存储层 last-writer-wins」= 已验证（源码）；自研诊断 = 未验证 |
| N-4 URL 稳定性与重定向 | 候选 | 写入顺序与冲突面 = 已验证（源码）；重定向实际产物 = 未验证 |
| N-5 升级不覆盖用户内容 | 候选 | PoC 集成只做 `cpSync(public)` + `injectRoute`、从不写站点 `src/content` = 已验证（源码）；跨版本升级与回滚 = 未验证（§13.2 第 12 项） |
| N-6 依赖分层 | 候选 | 解析机制（Vite 根解析、astro-icon 站点发现、`spawnSync("pagefind")`）= 已验证（源码）；干净安装结果 = 未验证 |
| N-7 扩展点最小集 | 已验证 | §4.4 的 4 类扩展点 / 2 个覆写槽各有 PoC 实证文件；泛型 `overrides` 注册表因无需求证据而删除（解析机制另见 §12 matrix-2／matrix-3） |
| N-8 `_` 前缀路由规则 | 未验证 | 仅 PoC 观察，须官方文档确认（§13.2 第 16 项） |
| N-9 配置深合并 | 候选 | 语义作为作者契约成立；实现与消费面 = 未验证（TB-13） |
| N-10 站点根／内容根／`publicDir`／配置路径 | 候选 | 7 处原生 + PoC 侧 1 处 dev 白名单（`theme.mjs:59`）= 已验证；改造后的解析结果 = 未验证 |

- **取证规则**：上游一律 `git show 5de25c40cf3778451107dd2508e869536dac27ad:<path>`；**纯上游 worktree 已不存在**，任何「当前文件内容」式描述都不可信。
- PoC 保全：`$EVIDENCE/firefly-theme-track-b.patch`（35 文件，+1025/−563，78,718 B，SHA-256 `002d03f8a9defd69e0070a3538ad3ca24c5a18fb9aa60dc2d668cae3f81c99c8`）、`run.sh`、`browser.mjs`、`inventory.mjs`、`poc-artifacts.tsv`；`research/firefly-theme-track-b` 与本地 `ff/*` **不得推送或改写**。
- 本轮**零构建、零安装、零 pack、零 publish**；文档内所有构建期/运行时结论都来自既有证据，其状态按 已验证 / 候选 / 未验证 逐条标注。
- 残留检查命令（本轮唯一需要跑的仓库内检查，除 `git diff --check` 外）：对三份规划文档与 SPEC 执行 forbidden-literal 与 must-appear 两组 `rg`，命中数必须为 0 / 全部命中。


## 13. 未覆盖与后续研究

### 13.1 Verification Gap（7 行，与分类文档 §5.1 双向可追）

| ID | 缺口 | 承接 |
|---|---|---|
| F-1 | Suntory 基线侧无 Firefly 原生场景可复现该规则 | M4 在纯净游标复现一次（§7.1） |
| F-42 | 原结论依赖已失效证据（matrix-6／matrix-7） | M5 重跑替代用例（§12） |
| F-69 | `remediation §E` 判 `INVALIDATED`，既无修复也无复现 | M4 纯净复现后再判定 |
| FF-36 | `recheck` 判 `REFUTED`，撤销原上游缺陷结论 | 不进入移植批次，仅保留反例 |
| TB-18 | PoC 浏览器验证走显式站点路径，包内默认站点根路径未跑 | Gate 4 默认路径浏览器用例 |
| TB-19 | PoC 站点根 `content.config.ts` 的默认分支从未执行（`defineFireflyCollections("./content")`） | M3 spike 覆盖默认分支 |
| TB-20 | OG 由 `takumi-js` 生成，与封面解析解耦，未经 `image()` 语义验证 | M3 spike：四类输入 + 一次真实缺失文件 |

### 13.2 完整未验证清单（均不得写成已定技术）

1. **peer 解析语义**：matrix-8 用 `--legacy-peer-deps` 安装、`npm pack --ignore-scripts` 打包，从未行使 `scripts` 生命周期或 peer 求解 → §6.3 的分层是机制正确、**结果未验证**。
2. **pnpm / yarn 的 peer 语义**：仅 npm（RFC 0025/0030）有依据，另两者**未验证**。
3. **默认 `contentRoot` 分支**：`defineFireflyCollections()` 无参路径从未执行（TB-19，同 §13.1）。
4. **`exports` 指向裸 TS**：`./collections` 未编译产物的可解析性**未验证**（§6.2）。
5. **draft 在 dev 模式的行为**：`draft` 字段的 dev/build 差异**未验证**。
6. **matrix-9 中的 dynamic 页面存在性**：`/dynamic` 与 `/api/dynamic.json` 在视觉/a11y 矩阵里未覆盖。
7. **Pagefind UI 子包**：packed 树内无 `@pagefind/*/ui-index`（只有 `@pagefind/linux-x64`）→ 站点侧搜索 UI 的完整可用性**未验证**（§6.3）。
8. **`image()` 混合取值**：同字段混合裸字符串与 `{src,width,height}` 的行为**未实测**（TB-17）。
9. **`getContentEntryIdAndSlug` 的 slugify 规则**：`github-slugger@2.0.0` 已安装，但实际调用与 id 规范化结果**未验证** → N-2 的 `generateId` 镜像默认规则仍是**候选**。
10. **远程 URL 资产存在性**：`image` 为远程 URL 时的可达性与 OG 一致性**未验证**。
11. **README 资产计数矛盾**：README 声称 15 个 AVIF，实测演示图片 16 个 / 1,259,558 B → 差异原因**未验证**（§6.5 计数以此实测为准）。
12. **跨版本升级与回滚**：`suntory-theme` 版本升级、游标前进/回退的内容契约兼容性**未验证**。
13. **`site.json` 类型化契约**：本轮只读到 `FooterConfig.html` 的用法，其余键的类型与消费面**未验证**（TB-13 闭环功能面）。
14. **FF-6 / FF-16 / FF-13**：证据不足，未进入分类结论，属 Gate 2 缺口。
15. **45 个 commit 未提及 id 中 34 个修复类行的 PR 证据**：来源为 §E/round2 表，未逐条回到 PR 页面复核（R2 口径，§9.2）。
16. **N-8**：Astro 对 `_` 前缀路由文件的忽略规则需官方文档确认（当前依据是 PoC 观察，**未验证**）。
17. **N-6 的 cloudflare/wrangler 可选化前置**：动态 import 改造后的实际求解结果**未验证**。

### 13.3 候选实现清单（Gate 4 后由 spike 择一，不得预选）

- 封面混合形态三选一：`z.preprocess` vs 函数式 schema 内条件构造 vs 拆分字段（§5.3 条款 4）。
- 可选 `cover: image().optional()`（仅当三选一都无法同时满足相对路径／旧字段兼容／缺失诊断时启用）。
- integration/Vite 资源映射表（与包内 glob 根耦合，正是 TB-17 成因，故不作默认）。
- `DataStore` 代理拦截 `set` 做重复检测（属写入时拦截，**不是**被否决的数据存储反查；风险：修补 Astro 内部结构，版本脆弱）。
- 覆写字典的额外槽位（§4.4 之外的泛型注册表已删除，如确有需求须重新提案）。
- `site.json` 的类型化契约与 `src/config/*` 的实际消费改造（TB-13）。

## 14. 候选实施路线

> **候选路线，非批准 PLAN。** 本节只表达依赖顺序与工作量形状，供 Gate 3 判断 SPEC 可实施性；正式 PLAN 由批准的 SPEC 派生，本轮不写 PLAN、不展开 12 个新 Issue 清单、不建卡片。

```mermaid
graph LR
  M1[M1 基线采纳<br/>r3 切自实施当时 main] --> M2[M2 包契约<br/>exports/files/依赖分层]
  M1 --> M3[M3 内容契约<br/>双根 loader + 封面/ID 诊断]
  M2 --> M5[M5 验证矩阵与文档]
  M3 --> M5
  M4[M4 上游闭环<br/>前向移植 57 项] --> M5
  M1 --> M4
  M5 --> M6[M6 发布/部署<br/>独立 Gate 5]
```

| 里程碑 | 内容 | 前置 | 备注 |
|---|---|---|---|
| M1 | §7.1 基线采纳（`cherry-pick -x` / 等价补丁 + provenance） | Gate 3 + Gate 4 | SHA 在实施当时重取（C2） |
| M2 | §6 包契约（含 `exports` 编译形态决策、依赖分层 spike） | M1 | 产出 packed 前后对比 |
| M3 | §5 内容契约（双根、N-1/N-2 诊断、字段迁移） | M1 | 覆盖 §13.1 的 TB-19/TB-20 spike |
| M4 | §9 的 57 项 Forward-port + FF 批次（SEC 四项分离） | 与 M2/M3 并行 | 普通 bugfix 不被 M1 阻塞（§7.4） |
| M5 | §12 验证矩阵补全 + 文档（作者迁移指南、覆写槽、配置键） | M2 + M3 + M4 | 含 F-42 替代用例 |
| M6 | 发布 / 部署 | **独立 Gate 5** | §6.6 六条 + §8.4 资产门禁 |

## 附录 A 历史沿革

本文档**就地替换**同一文件名下的两版规划，以下为被取代内容与去向；引用一律用提交 SHA，不用「旧版第 N 节」指代。

| 来源 | 内容 | 处置 |
|---|---|---|
| v1 SPEC `a249eec1d69559051e88ea5fe649161795b7c668` §1 Background | 三仓关系与 npm 包化动机 | 压缩进 §1.1/§2；上游 owner 表述按 FF-31 更正为 `CuteLeaf/Firefly` |
| v1 §2 Primary Objective | 「以内容层解耦为主题可复用」 | 由 D1/D2 取代（§1.4），目标改写为 §3 |
| v1 §3 Non-Goals / Current Architecture Audit | 架构盘点表与内容入口清单 | 盘点结论沿用但逐条重测：`posts` 23 键、集合差异见 §5.2；**loader 组合子条款作废**（§12 matrix-6/7 INVALIDATED） |
| v1 §4 Alternatives A／B／C | 内嵌 fork ／ 外部只读依赖 ／ 独立包 | 方案 B 的交付形态被 D1/D2 取代（§1.5），结构结论继承 |
| v1 §5 Proposed Content Contract | 以 `pipe()` 组合 loader 为核心的字段契约 | **作废**（`astro/loaders` 无组合子）；字段契约在 §5.2 重建，兼容与诊断规则在 §5.3/§5.4 |
| v1 §6 Validation 3×7 矩阵 | 三模式 × 七类验证 | 扩展为 §12 的 matrix-1…9，并标注每项状态 |
| v1 §7 GitHub Project Governance | Project #3 治理与状态一致性 | 迁到 §11.2（含 2026-11-29 实测 29 item 与 #15 已 In Progress 的事实，并更正早期「17 item」陈旧快照） |
| v1 §8 Deliverables | 交付物清单 | 并入 §3 与 §10 验收表 |
| v1 §9 Reporting discipline | 报告与证据纪律 | 由 §12 取证规则 + AGENTS.md §13 承担 |
| v1 §10 Stop Gates | Gate 1–4 定义 | **只**迁移到新 §11；新增 Gate 5（发布/部署，C7） |
| v1 §11 报告格式要求 | 精简原则、引用格式 | 继承为本文档的写法约束（不复述缺陷正文） |
| Track-B 提案版 `621f5482e05bc28e3522ff18bc3f5ae724a63840` | `firefly` 命名、泛型 `overrides` 注册表、PoC 现场缺陷清单 | 命名改 `suntory-theme`（D2）；泛型注册表删除，只留 4 个具名槽（§4.4）；缺陷清单进 TB-1…TB-20 并全部有 SPEC 条款（§9.3/§13）；其 20 行实证状态迁移到分类文档 §4.4 |
| 分类文档 §5.1 | 7 行 Verification Gap | 同步进 §13.1，双向可追 |
| 上游 owner 字符串 | 9 处旧文档写成的错误 owner | 登记为 **FF-31**（`Deferred`），本文档全量使用 `CuteLeaf/Firefly` |
| PoC 产物 | 35 文件补丁 + 4 个脚本 + 清单 | 保全于 `$EVIDENCE/`，泄漏扫描 README 0 / patch 0 命中；`research/firefly-theme-track-b @ 47db07a4` 与本地 `ff/*` 不推送、不改写 |
| Phase-1 映射脚本 | 生成分类表的一次性脚本 | 按 plan 验证条款「跑完删除」，Phase-2 检查后即删除，不入库 |
