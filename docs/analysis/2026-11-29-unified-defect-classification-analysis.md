---
Status: REVIEW
Created: 2026-11-29
Updated: 2026-11-29
Owner: CuteLeaf
Project: Suntory Development（GitHub Project #3）
Baseline: Suntory `759853f8`（= `origin/main`）；上游 Firefly `5de25c40cf3778451107dd2508e869536dac27ad`（remote `firefly`，ref `master`，2026-11-29 复验零漂移）
Related:
  - docs/specs/2026-11-27-unified-content-architecture-spec.md（canonical SPEC，本文档为其 §9 分类入口）
  - docs/analysis/firefly-2026-11-28-findings-register.md（FF 条目载体，引用记作 `register:NN`）
  - docs/analysis/2026-11-28-baseline-findings-triage-analysis.md（F 条目载体，引用记作 `triage:NN`）
  - docs/analysis/2026-11-28-baseline-remediation-report.md（§B 批次表 / §E 逐条处置，引用记作 `remediation §E:NN`）
  - docs/analysis/2026-11-29-round2-final-report.md（引用记作 `round2:NN`）
  - docs/analysis/firefly-2026-11-29-remediation-recheck.md（引用记作 `recheck:NN`）
  - docs/analysis/2026-11-29-firefly-theme-architecture-decision.md（ADR）
  - docs/evidence/2026-11-28-baseline-remediation/verdicts/Verify{B1,B2,C1,C2,D,E1,E2,F}.md（引用记作 `verdicts/<f>:NN`）
  - docs/evidence/2026-11-28-firefly-theme/（Track B PoC 现场证据：patch、`run.sh`、`browser.mjs`、`inventory.mjs`、`poc-artifacts.tsv`）
Supersedes: —（首版索引文档，不替代任何既有分析文档）
---

# 统一缺陷分类与前向移植映射（F／FF／TB，192 行）

## 〇、目的

本文档把三条来源（Suntory 基线发现 `F-1…F-126`、上游 Firefly 发现 `FF-1…FF-46`、Track B PoC 缺陷 `TB-1…TB-20`）合并为一张统一分类表，给出**附件七类归属**与**迁移判定**，作为 canonical SPEC §9 的前向移植入口。它是本阶段唯一新增的分析文档；所有事实性描述均以行号引用既有载体，不复述。

## Rules

**列契约（顺序固定，11 列）**

`ID | 来源(FF/F/TB) | 引用锚点 | 附件七类 | Suntory 修复(PR/merge SHA 或 §E/延期清单引用) | Suntory 缺陷位置(file:line) | Firefly 行为等价位置(或 无) | 迁移判定 | SPEC 条款 | 承接任务 | 证据/状态标签`

**精简原则**：不复述既有 finding 文本、严重度、尺寸、结论与理由。既有事实一律以行号引用：`triage:NN`、`remediation §E:NN`、`round2:NN`、`register:NN`、`recheck:NN`、`verdicts/<f>:NN`。本文档只新增三类信息：附件七类归属、Firefly 行为等价位置、迁移判定与承接任务。

**迁移判定枚举（恰 6 值）**：`Forward-port / Already Fixed / Not Applicable / Regression Test Only / Deferred / Duplicate`。

**判定推导规则**

1. 从引用锚点取**缺陷规则**（行为描述），而非文件路径；
2. 在纯净 `5de25c40` 中按符号/行为定位等价实现（例：RSS 在 `src/pages/rss.xml.ts` 而非 `src/utils/feed.ts`；封面解析在 `src/utils/responsive-utils.ts` + `ImageWrapper.astro` 而非 `src/utils/schema-image.ts`）；
3. 无等价行为 → `Not Applicable`；等价存在且已正确（或该缺陷类别 Firefly 不适用）→ `Already Fixed`；缺陷模式已不存在但曾经同类 → `Regression Test Only`（给出断言名）；缺陷模式仍存在 → `Forward-port`（附等价 file:line）；同一 Root 分组 → `Duplicate`（指向主行）；延期清单 + `PRODUCT_DECISION` 类 → `Deferred` 并写**承接任务**；
4. 判定列非空计数 == 192（126+46+20；合并为 `Duplicate` 的行仍各占一行）。

**完备性闸门**

- 45 个 commit-message 未提及的 F-id 中，34 个带修复类处置者，**每行必须有显式迁移判定**，取自 §B/§E + `round2 §延期清单` + `§上游回流`（shirone PR #201–#207 的 56 项移植记录），**禁止留空**；留空即「迁移中丢失有效修复」，属阻塞缺陷。（计划文本写「35 个」，差额见 §三 裁定 R2b。）
- `Verification Gap` 行必须同时出现在 SPEC §13，双向可追（本文档命中 7 行：F-1、F-42、F-69、FF-36、TB-18、TB-19、TB-20）。
- TB-1…TB-20 此前只在计划文件中定义，本文档逐条实体化（含等价位置与判定）。

**分类口径（指令 5）**

- 七类沿用：`Confirmed Upstream Bug` / `Suntory Integration Bug` / `Compatibility Issue` / `Architecture Limitation` / `Engineering Optimization` / `Product Decision` / `Verification Gap`。
- `Confirmed Upstream Bug` 需**纯净上游场景**证据（取证用 `git show 5de25c40:<path>`；旧的上游工作树路径已不存在）。依赖类可支撑者仅窄集合：`wrangler`、`@astrojs/check`、`typescript`、`@types/mdast`、`@types/hast` + 4 个冗余直接声明（`@napi-rs/wasm-runtime`、`@iconify/utils`、`satteri`、`@astrojs/markdown-satteri`，均有 transitive-owner 证据）。**排除项**：PoC 由 devDep 提升为 dep 的 6 个包（`@iconify-json/mdi`、`@iconify-json/svg-spinners`、`@tailwindcss/vite`、`esbuild`、`pinyin-pro`、`rehype-callouts`）与被删的 `preinstall: only-allow pnpm` → 归 `Suntory Integration Bug`；`@iconify-json/*` 的零源码引用**不是**「未使用」，而是**必须 peerDependencies**（站点根发现机制）。
- TB-8 ↔ FF-30 依赖分层默认归 `Engineering Optimization`，只有上述窄集合行可标 Upstream；「69 个 dependencies」本身不是缺陷。
- TB-7／TB-16 cwd 簇拆两行：7 处**原生**（逐条 file:line）vs 7 处 **PoC 脚手架引入**（归 `Suntory Integration Bug`）。
- TB-2 保持 `Architecture Limitation`，不是上游缺陷（上游语境中内容本就在 `src/content/` 内，glob 根行为正确）。
- TB-4 = `Compatibility Issue`；TB-5 = `Suntory Integration Bug`。
- PoC 场景证据不等于上游证据；除上述窄集合外，PoC 内发现的 `Confirmed Upstream Bug` 一律先标 `Verification Gap`，M 路线里排一次纯净复现。

**本文档两条落表口径**

1. TB 行的「Suntory 缺陷位置」列取 `PoC 现场 \`file:line\``（从现象文本或引用锚点首个带行号的反引号片段提取），无法定位行级位置者为 `—（PoC 现场，见引用锚点）`；TB 行无既有修复，「Suntory 修复」列写 `—（无既有修复；PoC 现场缺陷）现象：…`，现象描述按闸门要求实体化于此列。
2. F 行的「迁移判定」派生自 §B/§E 处置表 + `round2 §延期清单`，**不**以 commit message 是否提及为依据；commit 提及情况只作为「commit未提及」标签写入证据列，用于 §四 统计。Firefly 行为等价位置仅在 `register:105` 交叉映射（19 个 F-id）成立的行填写，其余写 `无`。

**披露条款（指令 3）**

协同披露策略已成文，四条出处直接引用、不重写：

- `firefly-2026-11-29-remediation-recheck.md:124`（§六 SEC 轨道）：「SEC 轨道（FF-1/2/4/10）细节不进公开 Issue/PR 正文，走私有披露；无渠道则最小公开 issue（零可利用细节）。」
- `2026-11-28-baseline-findings-triage-analysis.md:30`：「Security-sensitive fixes must use coordinated disclosure and avoid public exploit details; do not add sensitive material to public evidence.」
- `2026-11-28-upstream-tracking-analysis.md:92`：「For security-sensitive fixes, follow coordinated disclosure; no public sensitive reproduction data.」
- closed issue `markd3ng/Suntory#9`（Batch A — Security and user-file integrity）正文：「Use small independent PRs; coordinate security-sensitive items privately with upstream before public disclosure.」「Do not publish reproduction payloads or sensitive evidence in issue/PR bodies.」「Security-sensitive fixes require coordinated disclosure before public PR.」

→ **真实漏洞条目不得自动进入公开 PR 批次**；普通 bugfix 走常规流程（含 CodeRabbit）且**不被 Base Migration 阻塞**。

- 四条**机制**细节（FF-1 未净化 `Marked` 的 sink 链、FF-2 GCM nonce 复用、FF-4 sessionStorage 明文口令、FF-10 TOC 转义缺口）写入 SPEC §7.4，本文档不重复；分类表据此路由，不得只写「XSS/加密」标签。
- 暴露事实与处置（**Owner 决策项，不得默默选定**）：`origin/audit-and-analysis` 已把 FF-1/2/4/10 的 file:line 级细节公开 → 追溯性 embargo 不可达。Owner 选项：(A) 视为已披露，优先上游修复与用户侧缓解、此后不再新增公开细节；(B) 改写/剥离 `audit-and-analysis` 相关历史。本轮只记录选项与代价，不选定。
- PoC 分支保全的泄漏扫描结论：README 命中 0、patch 命中 0；不再新增永久 PoC 产品分支，不删除既有 `research/firefly-theme-track-b`。

## 一、统一分类总表

### 1.1 F 行（Suntory 基线发现，126 行）

来源：`triage:48-173` 表格行（128 行折叠为 126 个唯一 id，重复者以 `Duplicate` 表达）；处置：`remediation §E:126-251`。引用锚点列给出两个行号，修复列给出 PR 编号与 merge SHA 短码（§B `remediation:37-46` + `round2` 批次表）。

| ID | 来源(FF/F/TB) | 引用锚点 | 附件七类 | Suntory 修复(PR/merge SHA 或 §E/延期清单引用) | Suntory 缺陷位置(file:line) | Firefly 行为等价位置(或 无) | 迁移判定 | SPEC 条款 | 承接任务 | 证据/状态标签 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F-1 | F | triage:49；remediation §E:133 | Verification Gap | —（INVALIDATED，无修复） | —（无行级证据） | 无 | Not Applicable | §9 | — | INVALIDATED／—／INVALIDATED／commit未提及／Suntory 侧 |
| F-2 | F | triage:50；remediation §E:134 | Suntory Integration Bug | Suntory PR #26 `308a000e` | `scripts/anime/providers/bangumi.mjs:79-133`；`scripts/anime/sync.mjs:195-255` | 无 | Already Fixed | §9 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-3 | F | triage:51；remediation §E:135 | Suntory Integration Bug | Suntory PR #28 `269ecb44` | `src/utils/feed.ts:10,80` | FF-1（`src/utils/memos-adapter.ts:59`） | Already Fixed | §5.5（N-4） | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／FF 交叉 |
| F-4 | F | triage:52；remediation §E:136 | Suntory Integration Bug | Suntory PR #28 `269ecb44` | —（无行级证据） | 无 | Already Fixed | §5.2/§5.3 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-5 | F | triage:53；remediation §E:137 | Suntory Integration Bug | Suntory PR #34 `0ac3487d` | `src/plugins/markdown/containers/rehype-code-tree.mjs:172-173`；`src/plugins/markdown/code/remark-code-tree.mjs:259` | 无 | Already Fixed | §5.2/§5.3 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-6 | F | triage:54；remediation §E:138 | Suntory Integration Bug | Suntory PR #25 `6dc10bdb` | `src/utils/content-utils.ts:129-130`；`src/utils/url-utils.ts:89` | FF-13（`content-utils.ts:166`） | Already Fixed | §9 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／FF 交叉 |
| F-7 | F | triage:55；remediation §E:139 | Suntory Integration Bug | 未修（round2:43-53 延期清单） | —（无行级证据） | 无 | Deferred | §9 | §5.5（R2 URL 契约待定项） | CONFIRMED／S／DEFERRED_WITH_ISSUE／commit未提及／Suntory 侧 |
| F-8 | F | triage:56；remediation §E:140 | Suntory Integration Bug | Suntory PR #27 `2fb3d480` | —（无行级证据） | 无 | Already Fixed | §5.5（N-4） | §10 回归验收 | CONFIRMED／M／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-9 | F | triage:57；remediation §E:141 | Suntory Integration Bug | Suntory PR #27 `2fb3d480` | `src/components/molecules/SeriesCard.astro:103`；`src/utils/series-utils.ts:14-17` | 无 | Already Fixed | §5.5（N-4） | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-10 | F | triage:58；remediation §E:142 | Suntory Integration Bug | Suntory PR #27 `2fb3d480` | `src/config/sitemapFilter.ts:40-42` | 无 | Already Fixed | §5.5（N-4） | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-11 | F | triage:59；remediation §E:143 | Suntory Integration Bug | Suntory PR #34 `0ac3487d` | `src/components/organisms/Search.svelte:88` | FF-15（`fetch-dedup.ts:17`） | Already Fixed | §9 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／FF 交叉 |
| F-12 | F | triage:60；remediation §E:144 | Engineering Optimization | Suntory PR #31 `db67150f` | `src/components/organisms/Profile.astro:88` | 无 | Already Fixed | §6.5 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-13 | F | triage:61；remediation §E:145 | Architecture Limitation | Suntory PR #26 `308a000e` | `src/config/fontConfig.ts:149`；`src/integration/fonts.ts:196` | 无 | Already Fixed | §6.4 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-14 | F | triage:62；remediation §E:146 | Engineering Optimization | 未修（round2:43-53 延期清单） | —（无行级证据） | 无 | Deferred | §9 | §6.2 `files`（M2） | CONFIRMED／L／DEFERRED_WITH_ISSUE／commit未提及／Suntory 侧 |
| F-15 | F | triage:63；remediation §E:147 | Product Decision | 未修（round2:43-53 延期清单） | —（无行级证据） | 无 | Deferred | §9 | §13 + §5.6（M4） | CONFIRMED／S／DEFERRED_WITH_ISSUE／commit未提及／Suntory 侧 |
| F-16 | F | triage:64；remediation §E:148 | Suntory Integration Bug | Suntory PR #25 `6dc10bdb` | `src/types/i18nConfig.ts:8`；`src/i18n/translation.ts:67` | 无 | Already Fixed | §6.4 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-17 | F | triage:65；remediation §E:149 | Suntory Integration Bug | Suntory PR #31 `db67150f` | `src/plugins/rehype-component-image-grid.mjs:14`；`:123` | 无 | Already Fixed | §5.2/§5.3 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-18 | F | triage:66；remediation §E:150 | Suntory Integration Bug | Suntory PR #28 `269ecb44` | `src/plugins/remark-escape-numeric-colons.mjs:13` | 无 | Already Fixed | §5.2/§5.3 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-19 | F | triage:67；remediation §E:151 | Suntory Integration Bug | Suntory PR #26 `308a000e` | `src/pages/[...page].astro:11` | 无 | Already Fixed | §8 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-20 | F | triage:68；remediation §E:152 | Engineering Optimization | #30 `52185944`（仅 docs 部分；src 部分未落地） | `docs/atomic-structure.md:31,124`；`docs/common-components.md:69` | 无 | Deferred | §5.5（N-4） | TD-2 → §6.5 文档收敛（M3） | CHANGED／M／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-21 | F | triage:69；remediation §E:153 | Suntory Integration Bug | Suntory PR #24 `61eb570b` | —（无行级证据） | 无 | Already Fixed | §9 | §10 回归验收 | CONFIRMED／M／FIXED／commit未提及／Suntory 侧 |
| F-22 | F | triage:70；remediation §E:154 | Suntory Integration Bug | Suntory PR #29 `77863d40` | `src/integration/fonts.ts:333-341` | 无 | Already Fixed | §6.5/§6.4 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-23 | F | triage:71；remediation §E:155 | Suntory Integration Bug | Suntory PR #22 `d4d90ed7` | —（无行级证据） | 无 | Already Fixed | §5.4/§5.6 | §10 回归验收 | CONFIRMED／S／FIXED／commit未提及／Suntory 侧 |
| F-24 | F | triage:72；remediation §E:156 | Suntory Integration Bug | Suntory PR #29 `77863d40` | `src/integration/index.ts:519`；`:525-531` | 无 | Already Fixed | §6.4 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-25 | F | triage:73；remediation §E:157 | Engineering Optimization | Suntory PR #29 `77863d40` | `src/integration/index.ts:403`；`:407` | 无 | Already Fixed | §9 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-26 | F | triage:74；remediation §E:158 | Suntory Integration Bug | Suntory PR #34 `0ac3487d` | `src/utils/masonry.ts:124`；`src/utils/layout-mode.ts:54-56` | FF-20（`immersive-reading-utils.ts:204-205`） | Already Fixed | §8 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／FF 交叉 |
| F-27 | F | triage:75；remediation §E:159 | Suntory Integration Bug | Suntory PR #34 `0ac3487d` | `src/components/molecules/SidebarTOC.astro:276-291`；`:349-364` | 无 | Already Fixed | §5.2/§5.3 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-28 | F | triage:76；remediation §E:160 | Suntory Integration Bug | Suntory PR #29 `77863d40` | `src/components/system/UmamiRuntime.astro:100-215` | 无 | Already Fixed | §8 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-29 | F | triage:77；remediation §E:161 | Suntory Integration Bug | Suntory PR #34 `0ac3487d` | `src/utils/code-tree.ts:174` | 无 | Already Fixed | §5.2/§5.3 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-30 | F | triage:78；remediation §E:162 | Suntory Integration Bug | Suntory PR #31 `db67150f` | `src/utils/layout-mode.ts:39-41`；`src/components/organisms/DisplaySettings.svelte:196-212` | 无 | Already Fixed | §9 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-31 | F | triage:79；remediation §E:163 | Engineering Optimization | Suntory PR #16 `e2c893a5` | —（无行级证据） | FF-12（`playwright.config.ts:9-10`） | Already Fixed | §6.2/§6.3（N-6） | §10 回归验收 | REFUTED／S／FIXED／commit未提及／FF 交叉 |
| F-32 | F | triage:80；remediation §E:164 | Engineering Optimization | Suntory PR #16 `e2c893a5` | —（无行级证据） | FF-12（`playwright.config.ts:9-10`） | Already Fixed | §12 | §10 回归验收 | REFUTED／S／FIXED／commit未提及／FF 交叉 |
| F-33 | F | triage:81；remediation §E:165 | Engineering Optimization | Suntory PR #16 `e2c893a5` | —（无行级证据） | FF-12（`playwright.config.ts:9-10`） | Already Fixed | §12 | §10 回归验收 | REFUTED／S／FIXED／commit未提及／FF 交叉 |
| F-34 | F | triage:82；remediation §E:166 | Suntory Integration Bug | Suntory PR #31 `db67150f` | `src/components/organisms/SiteNavigationDrawer.svelte:108-113`；`:74-95` | 无 | Already Fixed | §9 | §10 回归验收 | CHANGED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-35 | F | triage:83；remediation §E:167 | Suntory Integration Bug | Suntory PR #31 `db67150f` | `src/components/atoms/action/ButtonGroup.svelte:55,57`；`src/components/atoms/navigation/Menu.svelte:89` | 无 | Already Fixed | §5.5（N-4） | §10 回归验收 | CONFIRMED／M／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-36 | F | triage:84；remediation §E:168 | Engineering Optimization | Suntory PR #32 `443ab39f` | —（无行级证据） | 无 | Already Fixed | §12 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／commit未提及／Suntory 侧 |
| F-37 | F | triage:85；remediation §E:169 | Engineering Optimization | Suntory PR #32 `443ab39f` | —（无行级证据） | FF-6（`.github/workflows/build.yml:67`） | Already Fixed | §12 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／commit未提及／FF 交叉 |
| F-38 | F | triage:86；remediation §E:170 | Suntory Integration Bug | Suntory PR #17 `5ff64532` | —（无行级证据） | FF-34（`scripts/new-post.js:83`） | Already Fixed | §9 | §10 回归验收 | CONFIRMED／S／FIXED／FF 交叉 |
| F-39 | F | triage:87；remediation §E:171 | Engineering Optimization | Suntory PR #32 `443ab39f` | —（无行级证据） | 无 | Already Fixed | §9 | §10 回归验收 | CONFIRMED／M／DEFERRED_WITH_ISSUE／commit未提及／Suntory 侧 |
| F-40 | F | triage:88；remediation §E:172 | Engineering Optimization | Suntory PR #33 `5ffa99ba` | —（无行级证据） | 无 | Already Fixed | §12 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-41 | F | triage:89；remediation §E:173 | Engineering Optimization | Suntory PR #32 `443ab39f` | —（无行级证据） | FF-12（`playwright.config.ts:9-10`） | Already Fixed | §5.4/§5.6 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／commit未提及／FF 交叉 |
| F-42 | F | triage:90；remediation §E:174 | Verification Gap | —（INVALIDATED，无修复） | —（无行级证据） | FF-12（`playwright.config.ts:9-10`） | Not Applicable | §12 | — | REFUTED／S／INVALIDATED／commit未提及／FF 交叉 |
| F-43 | F | triage:91；remediation §E:175 | Engineering Optimization | #34 `0ac3487d`（§E 判 VERIFIED_NO_DEFECT，仅补断言/覆盖） | —（无行级证据） | 无 | Regression Test Only | §12 | §10/§12 回归 | REFUTED／S／VERIFIED_NO_DEFECT／commit未提及／Suntory 侧 |
| F-44 | F | triage:92；remediation §E:176 | Suntory Integration Bug | 并入 F-27 修复 | `SidebarTOC.astro:276-291`；`post-decryption.ts:87` | FF-20（`immersive-reading-utils.ts:204-205`） | Duplicate | §5.4/§5.6 | 根行 F-27 | CONFIRMED／S／DUPLICATE／commit未提及／FF 交叉 |
| F-45 | F | triage:93；remediation §E:177 | Architecture Limitation | Suntory PR #34 `0ac3487d` | `src/utils/code-tree.ts:109-155`；`:158-197` | 无 | Already Fixed | §5.2/§5.3 | §10 回归验收 | CONFIRMED／M／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-46 | F | triage:94；remediation §E:178 | Suntory Integration Bug | Suntory PR #34 `0ac3487d` | `src/layouts/Layout.astro:397`；`src/components/organisms/CategoryBar.astro:170` | FF-20（`immersive-reading-utils.ts:204-205`） | Already Fixed | §5.5（N-4） | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／FF 交叉 |
| F-47 | F | triage:95；remediation §E:179 | Suntory Integration Bug | Suntory PR #29 `77863d40` | `src/components/system/UmamiRuntime.astro:150-204` | 无 | Already Fixed | §9 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-48 | F | triage:96；remediation §E:180 | Suntory Integration Bug | Suntory PR #27 `2fb3d480` | —（无行级证据） | 无 | Already Fixed | §8 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-49 | F | triage:97；remediation §E:181 | Suntory Integration Bug | Suntory PR #28 `269ecb44` | `src/pages/rss.xml.ts:21`；`src/utils/feed.ts:23` | 无 | Already Fixed | §5.5（N-4） | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-50 | F | triage:98；remediation §E:182 | Suntory Integration Bug | Suntory PR #37 `c33c2abd`（#32 表亦列†） | `src/integration/index.ts:693`；`:745` | 无 | Already Fixed | §5.5（N-4） | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-51 | F | triage:99；remediation §E:183 | Suntory Integration Bug | Suntory PR #25 `6dc10bdb` | `src/components/organisms/ArchivePanel.svelte:148-152`；`src/components/atoms/blog/ArchiveList.svelte:115` | 无 | Already Fixed | §5.5（N-4） | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-52 | F | triage:100；remediation §E:184 | Suntory Integration Bug | Suntory PR #25 `6dc10bdb` | `src/pages/tags.astro:18`；`:19` | 无 | Already Fixed | §5.4/§5.6 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-53 | F | triage:101；remediation §E:185 | Engineering Optimization | 未修（round2:43-53 延期清单） | `:129`；`src/components/molecules/FloatingActionButton.astro:88` | 无 | Deferred | §9 | §5.2 词汇统一（M4） | CONFIRMED／M／DEFERRED_WITH_ISSUE／commit未提及／Suntory 侧 |
| F-54 | F | triage:102；remediation §E:186 | Architecture Limitation | Suntory PR #29 `77863d40` | `src/integration/cli.mjs:750` | 无 | Already Fixed | §6.2/§6.3（N-6） | §10 回归验收 | CONFIRMED／M／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-55 | F | triage:103；remediation §E:187 | Suntory Integration Bug | Suntory PR #18 `e3b7693f` | —（无行级证据） | 无 | Already Fixed | §6.4 | §10 回归验收 | CONFIRMED／M／FIXED／Suntory 侧 |
| F-56 | F | triage:104；remediation §E:188 | Suntory Integration Bug | Suntory PR #18 `e3b7693f` | —（无行级证据） | 无 | Already Fixed | §6.2/§6.3（N-6） | §10 回归验收 | CONFIRMED／M／FIXED／Suntory 侧 |
| F-57 | F | triage:105；remediation §E:189 | Suntory Integration Bug | Suntory PR #26 `308a000e` | `src/integration/cli.mjs:1213`；`:1216-1218` | 无 | Already Fixed | §5.4/§5.6 | §10 回归验收 | CONFIRMED／M／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-58 | F | triage:106；remediation §E:190 | Suntory Integration Bug | Suntory PR #26 `308a000e` | —（无行级证据） | 无 | Already Fixed | §6.4 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-59 | F | triage:107；remediation §E:191 | Suntory Integration Bug | Suntory PR #26 `308a000e` | —（无行级证据） | 无 | Already Fixed | §9 | §10 回归验收 | CONFIRMED／M／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-60 | F | triage:108；remediation §E:192 | Suntory Integration Bug | Suntory PR #26 `308a000e` | —（无行级证据） | FF-30（`package.json:93-96`） | Already Fixed | §6.2/§6.3（N-6） | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／FF 交叉 |
| F-61 | F | triage:109；remediation §E:193 | Architecture Limitation | Suntory PR #26 `308a000e` | `src/integration/cli.mjs:750` | 无 | Already Fixed | §6.5 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-62 | F | triage:110；remediation §E:194 | Engineering Optimization | Suntory PR #26 `308a000e` | —（无行级证据） | 无 | Already Fixed | §5.7（N-10） | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-63 | F | triage:111；remediation §E:195 | Suntory Integration Bug | Suntory PR #20 `ba49caa6` | —（无行级证据） | 无 | Already Fixed | §9 | §10 回归验收 | CONFIRMED／S／FIXED／Suntory 侧 |
| F-64 | F | triage:112；remediation §E:196 | Product Decision | 未修（round2:43-53 延期清单） | `src/config/musicConfig.ts:52-53`；`:67` | 无 | Deferred | §6.4 | §6.4 懒加载默认值（M3） | CONFIRMED／M／DEFERRED_WITH_ISSUE／commit未提及／Suntory 侧 |
| F-65 | F | triage:113；remediation §E:197 | Suntory Integration Bug | Suntory PR #29 `77863d40` | `src/layouts/Layout.astro:157` | 无 | Already Fixed | §6.4 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-66 | F | triage:114；remediation §E:198 | Engineering Optimization | Suntory PR #30 `52185944` | `src/config/musicConfig.ts:52`；`src/config/sidebarConfig.ts:31` | 无 | Already Fixed | §6.4 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-67 | F | triage:115；remediation §E:199 | Product Decision | 未修（round2:43-53 延期清单） | `src/components/atoms/action/IconButton.svelte:23` | 无 | Deferred | §5.5（N-4） | §10 a11y（Owner 取向） | CONFIRMED／S／DEFERRED_WITH_ISSUE／commit未提及／Suntory 侧 |
| F-68 | F | triage:116；remediation §E:200 | Engineering Optimization | Suntory PR #25 `6dc10bdb` | `src/config/siteConfig.ts:30` | 无 | Already Fixed | §6.4 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／commit未提及／Suntory 侧 |
| F-69 | F | triage:117；remediation §E:201 | Verification Gap | —（INVALIDATED，无修复） | —（无行级证据） | 无 | Not Applicable | §12 | — | INVALIDATED／—／INVALIDATED／commit未提及／Suntory 侧 |
| F-70 | F | triage:118；remediation §E:202 | Suntory Integration Bug | Suntory PR #31 `db67150f` | `src/layouts/Layout.astro:167-217` | 无 | Already Fixed | §9 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-71 | F | triage:119；remediation §E:203 | Engineering Optimization | Suntory PR #32 `443ab39f` | —（无行级证据） | FF-6（`.github/workflows/build.yml:67`） | Already Fixed | §12 | §10 回归验收 | CONFIRMED／M／DEFERRED_WITH_ISSUE／FF 交叉 |
| F-72 | F | triage:120；remediation §E:204 | Engineering Optimization | Suntory PR #32 `443ab39f` | —（无行级证据） | FF-6（`.github/workflows/build.yml:67`） | Already Fixed | §12 | §10 回归验收 | CHANGED／S／DEFERRED_WITH_ISSUE／commit未提及／FF 交叉 |
| F-73 | F | triage:121；remediation §E:205 | Engineering Optimization | Suntory PR #33 `5ffa99ba` | —（无行级证据） | 无 | Already Fixed | §12 | §10 回归验收 | CONFIRMED／M／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-74 | F | triage:122；remediation §E:206 | Engineering Optimization | Suntory PR #33 `5ffa99ba` | `tests/fixtures/pagination-pages.mjs:9-13`；`tests/fixtures/moments-encrypted.mjs:31,40` | 无 | Already Fixed | §12 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／commit未提及／Suntory 侧 |
| F-75 | F | triage:123；remediation §E:207 | Engineering Optimization | #33 `5ffa99ba`（§E 判 VERIFIED_NO_DEFECT，仅补断言/覆盖） | `tests/site/post-encryption.spec.ts:176-188` | FF-4（`src/components/features/EncryptedContent.astro:87`） | Regression Test Only | §7.4/§8 | §10/§12 回归 | REFUTED／S／VERIFIED_NO_DEFECT／commit未提及／FF 交叉 |
| F-76 | F | triage:124；remediation §E:208 | Engineering Optimization | Suntory PR #32 `443ab39f` | `tests/site/a11y.spec.ts:39`；`:116` | 无 | Already Fixed | §12 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／commit未提及／Suntory 侧 |
| F-77 | F | triage:125；remediation §E:209 | Engineering Optimization | Suntory PR #33 `5ffa99ba` | `taxonomy.spec.ts:88`；`skills.spec.ts:4-5` | 无 | Already Fixed | §12 | §10 回归验收 | CONFIRMED／M／DEFERRED_WITH_ISSUE／commit未提及／Suntory 侧 |
| F-78 | F | triage:126；remediation §E:210 | Engineering Optimization | Suntory PR #33 `5ffa99ba` | `post.spec.ts:125,135`；`article-share.spec.ts:277,325` | 无 | Already Fixed | §12 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／commit未提及／Suntory 侧 |
| F-79 | F | triage:127；remediation §E:211 | Engineering Optimization | Suntory PR #33 `5ffa99ba` | `tests/site/article-share.spec.ts:325-336` | 无 | Already Fixed | §12 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／commit未提及／Suntory 侧 |
| F-80 | F | triage:128；remediation §E:212 | Engineering Optimization | Suntory PR #33 `5ffa99ba` | `banner.spec.ts:637` | 无 | Already Fixed | §12 | §10 回归验收 | CONFIRMED／M／DEFERRED_WITH_ISSUE／commit未提及／Suntory 侧 |
| F-81 | F | triage:129；remediation §E:213 | Engineering Optimization | Suntory PR #33 `5ffa99ba` | `scripts/content/config-overlay.mjs:470-472`；`:496-499` | 无 | Already Fixed | §12 | §10 回归验收 | CONFIRMED／M／DEFERRED_WITH_ISSUE／commit未提及／Suntory 侧 |
| F-82 | F | triage:130；remediation §E:214 | Engineering Optimization | Suntory PR #33 `5ffa99ba` | `tests/font-css-contract.test.mjs:18-30` | 无 | Already Fixed | §12 | §10 回归验收 | CONFIRMED／M／DEFERRED_WITH_ISSUE／commit未提及／Suntory 侧 |
| F-83 | F | triage:131；remediation §E:215 | Engineering Optimization | Suntory PR #33 `5ffa99ba` | `tests/locale-utils.test.mjs:54` | 无 | Already Fixed | §12 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／commit未提及／Suntory 侧 |
| F-84 | F | triage:132；remediation §E:216 | Suntory Integration Bug | Suntory PR #31 `db67150f` | `src/styles/markdown/trees.css:225-226`；`src/styles/variables.styl:194-201` | 无 | Already Fixed | §10 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-85 | F | triage:133；remediation §E:217 | Suntory Integration Bug | Suntory PR #31 `db67150f` | `src/styles/font-faces.css:25`；`:26-37` | 无 | Already Fixed | §9 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-86 | F | triage:134；remediation §E:218 | Suntory Integration Bug | Suntory PR #31 `db67150f` | `src/styles/fancybox-custom.css:7` | 无 | Already Fixed | §9 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-87 | F | triage:135；remediation §E:219 | Engineering Optimization | Suntory PR #30 `52185944` | —（无行级证据） | 无 | Already Fixed | §6.2/§6.3（N-6） | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-88 | F | triage:136；remediation §E:220 | Engineering Optimization | #30 `52185944`（仅 docs 部分；src 部分未落地） | `src/styles/markdown.css:3`；`src/components/content/Markdown.astro:14` | 无 | Deferred | §5.2/§5.3 | TD-3 → §6.5 死样式清理（M3） | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-89 | F | triage:137；remediation §E:221 | Engineering Optimization | Suntory PR #30 `52185944` | `src/styles/variables.styl:226`；`:89` | 无 | Already Fixed | §10 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-90 | F | triage:138；remediation §E:222 | Engineering Optimization | #30 `52185944`（仅 docs 部分；src 部分未落地） | `src/config/siteConfig.ts:122`；`src/layouts/Layout.astro:105-106` | 无 | Deferred | §5.4/§5.6 | TD-4 → §6.5 favicon 资产（M3） | CONFIRMED／S／DEFERRED_WITH_ISSUE／commit未提及／Suntory 侧 |
| F-91 | F | triage:139；remediation §E:223 | Suntory Integration Bug | 未修（round2:43-53 延期清单） | `src/plugins/rehype-markdown-images.mjs:174-177`；`:150-171` | 无 | Deferred | §6.5/§6.4 | §13 资产策略（Owner） | CONFIRMED／M／DEFERRED_WITH_ISSUE／commit未提及／Suntory 侧 |
| F-92 | F | triage:140；remediation §E:224 | Engineering Optimization | Suntory PR #30 `52185944` | `src/content/posts/markdown.md:99-115`；`:117` | 无 | Already Fixed | §5.2/§5.3 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-93 | F | triage:141；remediation §E:225 | Engineering Optimization | Suntory PR #30 `52185944` | `src/content/posts/markdown-extended.md:5`；`:7` | 无 | Already Fixed | §5.2/§5.3 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-94 | F | triage:142；remediation §E:226 | Engineering Optimization | Suntory PR #30 `52185944` | `src/data/music.ts:20-44`；`tests/site/music-widget.spec.ts:142` | 无 | Already Fixed | §12 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-95 | F | triage:143；remediation §E:227 | Engineering Optimization | Suntory PR #23 `11b78c14` | —（无行级证据） | 无 | Already Fixed | §9 | §10 回归验收 | CONFIRMED／M／FIXED／commit未提及／Suntory 侧 |
| F-96 | F | triage:144；remediation §E:228 | Compatibility Issue | —（EXTERNAL，无修复） | `scripts/validate.mjs:641-700` | 无 | Not Applicable | §9 | — | EXTERNAL／M／EXTERNAL／commit未提及／Suntory 侧 |
| F-97 | F | triage:145；remediation §E:229 | Architecture Limitation | Suntory PR #19 `a0b8d1db` | —（无行级证据） | 无 | Already Fixed | §9 | §10 回归验收 | CONFIRMED／S／FIXED／commit未提及／Suntory 侧 |
| F-98 | F | triage:146；remediation §E:230 | Suntory Integration Bug | Suntory PR #21 `bda2de2f` | —（无行级证据） | 无 | Already Fixed | §6.4 | §10 回归验收 | CONFIRMED／M／FIXED／commit未提及／Suntory 侧 |
| F-99 | F | triage:147；remediation §E:231 | Suntory Integration Bug | Suntory PR #18 `e3b7693f` | —（无行级证据） | 无 | Already Fixed | §6.2/§6.3（N-6） | §10 回归验收 | CONFIRMED／M／FIXED／Suntory 侧 |
| F-100 | F | triage:148；remediation §E:232 | Suntory Integration Bug | Suntory PR #29 `77863d40` | `src/integration/index.ts:519`；`:544-546` | 无 | Already Fixed | §8 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-101 | F | triage:149；remediation §E:233 | Engineering Optimization | Suntory PR #30 `52185944` | `.github/ISSUE_TEMPLATE/01-bug_report.yml:5-7`；`02-feature_request.yml:5-6` | 无 | Already Fixed | §6.5 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-102 | F | triage:150；remediation §E:234 | Engineering Optimization | Suntory PR #30 `52185944` | `rules/component-api.md:106,107`；`rules/project-rules.md:55` | 无 | Already Fixed | §5.5（N-4） | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-103 | F | triage:151；remediation §E:235 | Engineering Optimization | Suntory PR #30 `52185944` | `README.md:180,226`；`README.ja.md:163,201` | 无 | Already Fixed | §12 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-104 | F | triage:152；remediation §E:236 | Engineering Optimization | 未修（round2:43-53 延期清单） | `.github/dependabot.yml:1-4`；`:27` | 无 | Deferred | §5.4/§5.6 | §12 CI 依赖策略（M2） | CONFIRMED／S／DEFERRED_WITH_ISSUE／commit未提及／Suntory 侧 |
| F-105 | F | triage:153；remediation §E:237 | Engineering Optimization | Suntory PR #29 `77863d40` | `scripts/fonts/check-fonts.mjs:10-16`；`:111` | 无 | Already Fixed | §9 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-106 | F | triage:154；remediation §E:238 | Engineering Optimization | Suntory PR #30 `52185944` | `.github/workflows/deploy.yml.example:12`；`rules/pitfalls.md:597` | 无 | Already Fixed | §6.5 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-107 | F | triage:155；remediation §E:239 | Suntory Integration Bug | Suntory PR #28 `269ecb44` | `src/utils/llms-utils.ts:5-6`；`:38-83` | FF-18（`feed-utils.ts:63-77`） | Already Fixed | §5.5（N-4） | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／FF 交叉 |
| F-108 | F | triage:156；remediation §E:240 | Suntory Integration Bug | Suntory PR #28 `269ecb44` | `src/utils/feed.ts:10`；`:82` | FF-1（`src/utils/memos-adapter.ts:59`） | Duplicate | §5.5（N-4） | 根行 F-3（同修复簇，不重复计数） | CONFIRMED／M／DEFERRED_WITH_ISSUE／FF 交叉 |
| F-109 | F | triage:157；remediation §E:241 | Suntory Integration Bug | Suntory PR #28 `269ecb44` | `src/utils/feed.ts:37-52`；`:73-78` | 无 | Already Fixed | §5.5（N-4） | §10 回归验收 | CONFIRMED／M／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-110 | F | triage:158；remediation §E:242 | Suntory Integration Bug | Suntory PR #28 `269ecb44` | `src/utils/setting-utils.ts:117-120`；`:122-129` | 无 | Already Fixed | §9 | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-111 | F | triage:159；remediation §E:243 | Suntory Integration Bug | Suntory PR #28 `269ecb44` | —（无行级证据） | 无 | Already Fixed | §5.2/§5.3 | §10 回归验收 | CONFIRMED／M／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-112 | F | triage:160；remediation §E:244 | Architecture Limitation | Suntory PR #28 `269ecb44` | `src/i18n/i18nKey.ts:174-175` | FF-25（`NavMenuPanel`） | Already Fixed | §5.2/§5.3 | §10 回归验收 | CONFIRMED／M／DEFERRED_WITH_ISSUE／FF 交叉 |
| F-113 | F | triage:161；remediation §E:245 | Suntory Integration Bug | Suntory PR #28 `269ecb44` | `rehype-option-groups.mjs:77-99` | 无 | Already Fixed | §5.2/§5.3 | §10 回归验收 | CONFIRMED／M／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-114 | F | triage:162；remediation §E:246 | Suntory Integration Bug | 并入 F-84 修复 | `src/styles/markdown/trees.css:225-226` | 无 | Duplicate | §5.2/§5.3 | 根行 F-84 | CONFIRMED／S／DUPLICATE／commit未提及／Suntory 侧 |
| F-115 | F | triage:163；remediation §E:247 | Suntory Integration Bug | 并入 F-85 修复 | `src/styles/font-faces.css:25-37` | 无 | Duplicate | §6.5 | 根行 F-85 | CONFIRMED／S／DUPLICATE／commit未提及／Suntory 侧 |
| F-116 | F | triage:164；remediation §E:248 | Suntory Integration Bug | 并入 F-86 修复 | `src/styles/fancybox-custom.css:7` | 无 | Duplicate | §5.4/§5.6 | 根行 F-86 | CONFIRMED／S／DUPLICATE／commit未提及／Suntory 侧 |
| F-117 | F | triage:165；remediation §E:249 | Engineering Optimization | 并入 F-87 修复 | —（无行级证据） | 无 | Duplicate | §5.2/§5.3 | 根行 F-87 | DUPLICATE／S／DUPLICATE／commit未提及／Suntory 侧 |
| F-118 | F | triage:166；remediation §E:250 | Engineering Optimization | 并入 F-88 修复 | `src/styles/markdown.css:3`；`Markdown.astro:14` | 无 | Duplicate | §5.2/§5.3 | 根行 F-88 | DUPLICATE／S／DUPLICATE／commit未提及／Suntory 侧 |
| F-119 | F | triage:167；remediation §E:251 | Engineering Optimization | 并入 F-89 修复 | `:89`；`src/styles/variables.styl:226` | 无 | Duplicate | §10 | 根行 F-89 | DUPLICATE／S／DUPLICATE／commit未提及／Suntory 侧 |
| F-120 | F | triage:168；remediation §E:252 | Suntory Integration Bug | Suntory PR #28 `269ecb44` | `src/utils/llms-utils.ts:86-88` | FF-18（`feed-utils.ts:63-77`） | Already Fixed | §5.5（N-4） | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／FF 交叉 |
| F-121 | F | triage:169；remediation §E:253 | Suntory Integration Bug | Suntory PR #27 `2fb3d480` | `src/config/sitemapFilter.ts:37-48`；`albums/[id]/index.astro:14-18` | FF-5（`astro.config.mjs:240+`） | Already Fixed | §5.5（N-4） | §10 回归验收 | CONFIRMED／M／DEFERRED_WITH_ISSUE／FF 交叉 |
| F-122 | F | triage:170；remediation §E:254 | Suntory Integration Bug | Suntory PR #28 `269ecb44` | `src/pages/llms.txt.ts:8-10`；`llms-full.txt.ts:8-10` | FF-7（`src/pages/posts/[...page].astro`） | Already Fixed | §5.5（N-4） | §10 回归验收 | CONFIRMED／S／DEFERRED_WITH_ISSUE／FF 交叉 |
| F-123 | F | triage:171；remediation §E:255 | Suntory Integration Bug | Suntory PR #27 `2fb3d480` | `[...permalink].astro:90-150`；`posts/[...slug].astro:115-139` | 无 | Duplicate | §5.7（N-10） | 根行 F-8（同修复簇，不重复计数） | CONFIRMED／M／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-124 | F | triage:172；remediation §E:256 | Suntory Integration Bug | Suntory PR #27 `2fb3d480` | `[...permalink].astro:195` | 无 | Duplicate | §5.5（N-4） | 根行 F-8（同修复簇，不重复计数） | CONFIRMED／M／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-125 | F | triage:173；remediation §E:257 | Suntory Integration Bug | Suntory PR #27 `2fb3d480` | `about.astro:12`；`albums.astro:10` | 无 | Already Fixed | §5.5（N-4） | §10 回归验收 | CONFIRMED／M／DEFERRED_WITH_ISSUE／Suntory 侧 |
| F-126 | F | triage:174；remediation §E:258 | Suntory Integration Bug | Suntory PR #25 `6dc10bdb` | `src/pages/tags.astro:18` | 无 | Duplicate | §5.4/§5.6 | 根行 F-52（同修复簇，不重复计数） | CONFIRMED／S／DEFERRED_WITH_ISSUE／Suntory 侧 |

### 1.2 FF 行（上游 Firefly 发现，46 行）

来源：`register:§条目行` 与 `recheck:§状态行`（`CONFIRMED / REVISED / REFUTED`）。附件七类按指令 5 例外集给出（FF-3 = `Compatibility Issue`、FF-30 = `Engineering Optimization`、FF-19/FF-31 = `Product Decision`、FF-36 = `Verification Gap`，其余 41 行 = `Confirmed Upstream Bug`）。「Firefly 行为等价位置」列即上游缺陷锚点（取证基准 `5de25c40`）；FF 行不占「Suntory 缺陷位置」列。

| ID | 来源(FF/F/TB) | 引用锚点 | 附件七类 | Suntory 修复(PR/merge SHA 或 §E/延期清单引用) | Suntory 缺陷位置(file:line) | Firefly 行为等价位置(或 无) | 迁移判定 | SPEC 条款 | 承接任务 | 证据/状态标签 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FF-1 | FF | register:15；recheck:32；recheck:122-128 | Confirmed Upstream Bug | 无（本地 `ff/security`@`481a1d81`，披露前不入公开 PR） | —（非 Suntory 仓库） | `src/utils/memos-adapter.ts:59` | Forward-port | §7.4/§5.3 | 披露轨道 issue #39 + M4 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-2 | FF | register:16；recheck:33；recheck:122-128 | Confirmed Upstream Bug | 无（本地 `ff/security`@`481a1d81`，披露前不入公开 PR） | —（非 Suntory 仓库） | `src/utils/crypto-utils.ts:27-28` | Forward-port | §7.4/§8 | 披露轨道 issue #39 + M4 | VERIFIED_RUNTIME／CONFIRMED／OPEN |
| FF-3 | FF | register:17；recheck:34 | Compatibility Issue | 无（Firefly 侧载体 #739 `ff/toolchain-merman`@`8c1d5cd4`） | —（非 Suntory 仓库） | `pnpm-workspace.yaml:6-7` | Forward-port | §6.3（N-6） | M4 + issue #41／#739 `ff/toolchain-merman`@`8c1d5cd4` | VERIFIED_RUNTIME／CONFIRMED／OPEN |
| FF-4 | FF | register:29；recheck:35；recheck:122-128 | Confirmed Upstream Bug | 无（本地 `ff/security`@`481a1d81`，披露前不入公开 PR） | —（非 Suntory 仓库） | `src/components/features/EncryptedContent.astro:87` | Forward-port | §7.4/§8 | 披露轨道 issue #39 + M4 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-5 | FF | register:30；recheck:36 | Confirmed Upstream Bug | Suntory 交叉处置：F-121 PR #27 `2fb3d480` | —（非 Suntory 仓库） | `astro.config.mjs:240+` | Forward-port | §5.5（N-4） | M4 + issue #40／#738 `ff/privacy-seo`@`00e5a557` | VERIFIED_RUNTIME(dist)／CONFIRMED／OPEN |
| FF-6 | FF | register:31；recheck:37 | Confirmed Upstream Bug | Suntory 交叉处置：F-37 PR #32 `443ab39f`；F-71 PR #32 `443ab39f`；F-72 PR #32 `443ab39f` | —（非 Suntory 仓库） | `.github/workflows/build.yml:67` | Forward-port | §12/§6.6 | M4 + issue #42／#740 `ff/toolchain-ci`@`bbc88135` | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-7 | FF | register:32；recheck:38 | Confirmed Upstream Bug | Suntory 交叉处置：F-122 PR #28 `269ecb44` | —（非 Suntory 仓库） | `src/pages/posts/[...page].astro` | Forward-port | §6.4 | M4 + issue #43／#741 `ff/config-taxonomy`@`fc366524` | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-8 | FF | register:33；recheck:39 | Confirmed Upstream Bug | 无（Firefly 侧载体 #742 `ff/client-lifecycle`@`d742bf61`） | —（非 Suntory 仓库） | `src/pages/search.astro` | Forward-port | §10 | M4 + issue #44／#742 `ff/client-lifecycle`@`d742bf61` | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-9 | FF | register:34；recheck:40 | Confirmed Upstream Bug | 无（Firefly 侧载体 #743 `ff/accessibility`@`a1d527d2`） | —（非 Suntory 仓库） | `DropdownItem.astro` | Forward-port | §10 | M4 + issue #45／#743 `ff/accessibility`@`a1d527d2` | VERIFIED_RUNTIME／CONFIRMED／OPEN |
| FF-10 | FF | register:35；recheck:41；recheck:122-128 | Confirmed Upstream Bug | 无（本地 `ff/security`@`481a1d81`，披露前不入公开 PR） | —（非 Suntory 仓库） | `src/utils/toc-shared.ts:115-135` | Forward-port | §7.4/§8 | 披露轨道 issue #39 + M4 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-11 | FF | register:36；recheck:42 | Confirmed Upstream Bug | 无（Firefly 侧载体 #744 `ff/external-data`@`7b7f9922`） | —（非 Suntory 仓库） | `src/utils/nsfw-utils.ts:31,36,45` | Forward-port | §5.7 | M4 + issue #46／#744 `ff/external-data`@`7b7f9922` | VERIFIED_STATIC（reg§六 升级为 VERIFIED_RUNTIME）／CONFIRMED／OPEN |
| FF-12 | FF | register:37；recheck:43 | Confirmed Upstream Bug | Suntory 交叉处置：F-31 PR #16 `e2c893a5`；F-32 PR #16 `e2c893a5`；F-33 PR #16 `e2c893a5`；F-41 PR #32 `443ab39f`；F-42（§E INVALIDATED，无修复） | —（非 Suntory 仓库） | `playwright.config.ts:9-10` | Forward-port | §6.2/§12 | M4 + issue #42／#740 | VERIFIED_RUNTIME／CONFIRMED／OPEN |
| FF-13 | FF | register:48；recheck:44 | Confirmed Upstream Bug | Suntory 交叉处置：F-6 PR #25 `6dc10bdb` | —（非 Suntory 仓库） | `content-utils.ts:166` | Forward-port | §5.2 | M4 + issue #43／#741 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-14 | FF | register:49；recheck:45 | Confirmed Upstream Bug | 无（Firefly 侧载体 #744） | —（非 Suntory 仓库） | `date-utils.ts:55-62` | Forward-port | §5.2 | M4 + issue #46／#744 | VERIFIED_STATIC／REVISED／OPEN |
| FF-15 | FF | register:50；recheck:46 | Confirmed Upstream Bug | Suntory 交叉处置：F-11 PR #34 `0ac3487d` | —（非 Suntory 仓库） | `fetch-dedup.ts:17` | Forward-port | §5.6 | M4 + issue #44／#742 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-16 | FF | register:51；recheck:47 | Confirmed Upstream Bug | 无（Firefly 侧载体 #738） | —（非 Suntory 仓库） | `url-utils.ts:78-84` | Forward-port | §5.5 | M4 + issue #40／#738 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-17 | FF | register:52；recheck:48 | Confirmed Upstream Bug | 无（Firefly 侧载体 #747 `ff/build-assets`@`7f1cea0c`） | —（非 Suntory 仓库） | `src/workers/sakura.worker.ts:197` | Forward-port | §6.2 | M4 + issue #49／#747 `ff/build-assets`@`7f1cea0c` | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-18 | FF | register:53；recheck:49 | Confirmed Upstream Bug | Suntory 交叉处置：F-107 PR #28 `269ecb44`；F-120 PR #28 `269ecb44` | —（非 Suntory 仓库） | `feed-utils.ts:63-77` | Forward-port | §5.5 | M4 + issue #47／#745 `ff/markdown-feed`@`f79c8b76` | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-19 | FF | register:54；recheck:50 | Product Decision | 无（issue #50 产品契约调查，待 Owner） | —（非 Suntory 仓库） | `feed-utils.ts:133-135` | Deferred | §6.5/§13 | issue #50（Owner 决策） | VERIFIED_STATIC／REVISED／DEFERRED |
| FF-20 | FF | register:55；recheck:51 | Confirmed Upstream Bug | Suntory 交叉处置：F-26 PR #34 `0ac3487d`；F-44→并入 F-27；F-46 PR #34 `0ac3487d` | —（非 Suntory 仓库） | `immersive-reading-utils.ts:204-205` | Forward-port | §5.6 | M4 + issue #44／#742 | VERIFIED_STATIC／REVISED／OPEN |
| FF-21 | FF | register:56；recheck:52 | Confirmed Upstream Bug | 无（Firefly 侧载体 #747） | —（非 Suntory 仓库） | `posts/[...slug].astro:68-70` | Forward-port | §6.2 | M4 + issue #49／#747 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-22 | FF | register:57；recheck:53 | Confirmed Upstream Bug | 无（Firefly 侧载体 #746 `ff/documentation-lean`@`1cf58649`） | —（非 Suntory 仓库） | `fontConfig.ts` | Forward-port | §6.5 | M4 + issue #48／#746 `ff/documentation-lean`@`1cf58649` | VERIFIED_RUNTIME／CONFIRMED／OPEN |
| FF-23 | FF | register:58；recheck:54 | Confirmed Upstream Bug | 无（#746 记录 deferred） | —（非 Suntory 仓库） | `translation.js` | Deferred | §13 | issue #48（Owner 决策） | VERIFIED_RUNTIME／CONFIRMED／DEFERRED |
| FF-24 | FF | register:59；recheck:55 | Confirmed Upstream Bug | 无（#746 记录 deferred） | —（非 Suntory 仓库） | `public/pio` | Deferred | §13 | issue #48（Owner 决策） | VERIFIED_STATIC／CONFIRMED／DEFERRED |
| FF-25 | FF | register:60；recheck:56 | Confirmed Upstream Bug | Suntory 交叉处置：F-112 PR #28 `269ecb44` | —（非 Suntory 仓库） | `NavMenuPanel` | Forward-port | §6.4 | M4 + issue #48／#746 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-26 | FF | register:61；recheck:57 | Confirmed Upstream Bug | 无（Firefly 侧载体 #743） | —（非 Suntory 仓库） | `src/components/common/DropdownItem.astro:31-39` | Forward-port | §8 | M4 + issue #45／#743 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-27 | FF | register:62；recheck:58 | Confirmed Upstream Bug | 无（Firefly 侧载体 #743） | —（非 Suntory 仓库） | `TabNav.svelte:51` | Forward-port | §8 | M4 + issue #45／#743 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-28 | FF | register:63；recheck:59 | Confirmed Upstream Bug | 无（Firefly 侧载体 #741） | —（非 Suntory 仓库） | `banner-visibility-utils.ts:108-113` | Forward-port | §6.4 | M4 + issue #43／#741 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-29 | FF | register:64；recheck:60 | Confirmed Upstream Bug | 无（Firefly 侧载体 #744） | —（非 Suntory 仓库） | `vndb-utils.ts:52` | Forward-port | §5.2 | M4 + issue #46／#744 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-30 | FF | register:65；recheck:61 | Engineering Optimization | Suntory 交叉处置：F-60 PR #26 `308a000e` | —（非 Suntory 仓库） | `package.json:93-96` | Forward-port | §6.3 | M4 + issue #48／#746 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-31 | FF | register:66；recheck:62 | Product Decision | 无（issue #50 产品契约调查，待 Owner） | —（非 Suntory 仓库） | `api.github.com/repos/saicaca/fuwari` | Deferred | §6.5/§13 | issue #50（Owner 决策） | VERIFIED_RUNTIME／REVISED／DEFERRED |
| FF-32 | FF | register:67；recheck:63 | Confirmed Upstream Bug | 无（Firefly 侧载体 #741） | —（非 Suntory 仓库） | `CategoryBar.astro:38,66-67,224` | Forward-port | §12 | M4 + issue #43／#741 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-33 | FF | register:38；recheck:64 | Confirmed Upstream Bug | 无（Firefly 侧载体 #738） | —（非 Suntory 仓库） | `src/pages/rss.xml.ts:29` | Forward-port | §5.5 | M4 + issue #40／#738 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-34 | FF | register:39；recheck:65 | Confirmed Upstream Bug | Suntory 交叉处置：F-38 PR #17 `5ff64532` | —（非 Suntory 仓库） | `scripts/new-post.js:83` | Forward-port | §5.4 | M4 + issue #47／#745 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-35 | FF | register:68；recheck:66 | Confirmed Upstream Bug | 无（Firefly 侧载体 #747） | —（非 Suntory 仓库） | `scripts/generate-lqips.ts:105-108` | Forward-port | §6.2 | M4 + issue #49／#747 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-36 | FF | register:69；recheck:67 | Verification Gap | 无（REFUTED，不改动） | —（非 Suntory 仓库） | `scripts/subset-fonts.ts:323` | Not Applicable | §13 | — | INFERRED／REFUTED／REFUTED |
| FF-37 | FF | register:70；recheck:68 | Confirmed Upstream Bug | 无（Firefly 侧载体 #747） | —（非 Suntory 仓库） | `scripts/subset-fonts.ts:125` | Forward-port | §6.2 | M4 + issue #49／#747 | INFERRED／CONFIRMED／OPEN |
| FF-38 | FF | register:40；recheck:69 | Confirmed Upstream Bug | 无（Firefly 侧载体 #745） | —（非 Suntory 仓库） | `remark-reading-time.mjs:7` | Forward-port | §5.3 | M4 + issue #47／#745 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-39 | FF | register:41；recheck:70 | Confirmed Upstream Bug | 无（Firefly 侧载体 #745） | —（非 Suntory 仓库） | `remark-excerpt.js:8-15` | Forward-port | §5.3 | M4 + issue #47／#745 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-40 | FF | register:42；recheck:71 | Confirmed Upstream Bug | 无（Firefly 侧载体 #745） | —（非 Suntory 仓库） | `rehype-figure.mjs:56,59-60` | Forward-port | §5.3 | M4 + issue #47／#745 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-41 | FF | register:71；recheck:72 | Confirmed Upstream Bug | 无（Firefly 侧载体 #745） | —（非 Suntory 仓库） | `rehype-email-protection.mjs:18` | Forward-port | §5.3 | M4 + issue #47／#745 | VERIFIED_STATIC（reg§六 升级为 VERIFIED_RUNTIME）／CONFIRMED／OPEN |
| FF-42 | FF | register:72；recheck:73 | Confirmed Upstream Bug | 无（Firefly 侧载体 #745） | —（非 Suntory 仓库） | `remark-mermaid.js:6` | Forward-port | §5.3 | M4 + issue #47／#745 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-43 | FF | register:73；recheck:74 | Confirmed Upstream Bug | 无（Firefly 侧载体 #745） | —（非 Suntory 仓库） | `rehype-mermaid.mjs:88-89` | Forward-port | §5.3 | M4 + issue #47／#745 | VERIFIED_STATIC／REVISED／OPEN |
| FF-44 | FF | register:74；recheck:75 | Confirmed Upstream Bug | 无（Firefly 侧载体 #742） | —（非 Suntory 仓库） | `diagram-panzoom-script.js:30-31` | Forward-port | §8 | M4 + issue #44／#742 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-45 | FF | register:75；recheck:76 | Confirmed Upstream Bug | 无（Firefly 侧载体 #746） | —（非 Suntory 仓库） | `plantuml-render-script.js` | Forward-port | §6.5 | M4 + issue #48／#746 | VERIFIED_STATIC／CONFIRMED／OPEN |
| FF-46 | FF | register:76；recheck:77 | Confirmed Upstream Bug | 无（Firefly 侧载体 #747） | —（非 Suntory 仓库） | `rehype-plantuml.mjs:19` | Forward-port | §6.3 | M4 + issue #49／#747 | VERIFIED_STATIC／CONFIRMED／OPEN |

### 1.3 TB 行（Track B PoC 缺陷，20 行）

来源：PoC 现场（`$EVIDENCE/firefly-theme-track-b.patch`，SHA-256 `002d03f8a9defd69e0070a3538ad3ca24c5a18fb9aa60dc2d668cae3f81c99c8`，35 文件 +1025/−563）与 `PocCodeAnatomy §8`（14 项 gap，引用记作 `PocCodeAnatomy §8-n（:line）`）+ `2026-11-28-firefly-theme-integration-research.md` R1–R5。TB 行编号与本计划文件一一对应（`plan:NN` 已写入引用锚点列）。

| ID | 来源(FF/F/TB) | 引用锚点 | 附件七类 | Suntory 修复(PR/merge SHA 或 §E/延期清单引用) | Suntory 缺陷位置(file:line) | Firefly 行为等价位置(或 无) | 迁移判定 | SPEC 条款 | 承接任务 | 证据/状态标签 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TB-1 | TB | research:42-44；PocCodeAnatomy §8-1（:305）；plan:191 | Architecture Limitation | —（无既有修复；PoC 现场缺陷）现象：`slug`/`id` 重复缺少 fail-fast（PoC 实证静默覆盖，`/api/allPostMeta.json` 只留胜者） | —（PoC 现场，见引用锚点） | 原生 `loaders.glob`（`glob.js:104-131` 默认仅 warn） | Forward-port | §5.4（N-2） | M3 + N-2 双主案（`prerenderConflictBehavior:"error"` + `generateId` 包装） | VERIFIED_RUNTIME／候选机制 |
| TB-2 | TB | PocCodeAnatomy §5.2（:204-222）；cursor `**/*.{md,mdx}` 仅 :63/:95/:100/:109（无 `.astro`、无 :84）；ADR:43；plan:116 | Architecture Limitation | —（无既有修复；PoC 现场缺陷）现象：内容根与 `glob()` base 解析假设（PoC 自改 `import.meta.glob("../**")` + `!src/content`；`.md`/`.mdx` 同 basename 同 id） | —（PoC 现场，见引用锚点） | 原生 `src/content.config.ts` 同一 glob 模式族 | Forward-port | §5.1/§5.4（N-2/N-3） | M3 内容根契约 + N-3 生成前校验 | VERIFIED_STATIC／R3 勘误 |
| TB-3 | TB | research:54；PocCodeAnatomy §8-3（:307）、§4.4（:166）；plan:179 | Architecture Limitation | —（无既有修复；PoC 现场缺陷）现象：内容相对封面 `./cover.png` 两模式均失败（正文相对媒体已 `VERIFIED`，列回归锚点） | —（PoC 现场，见引用锚点） | 原生 `src/utils/image-utils.ts:15-30` 同形行为 | Forward-port | §5.3（N-1/N-3） | M3 N-1 spike + N-3 自研存在性校验 | VERIFIED_RUNTIME(正文)／NOT_VERIFIED(封面候选) |
| TB-4 | TB | research:56-90（R4）；PocCodeAnatomy §8-2（:306）；`theme.mjs:59`；plan:117 | Compatibility Issue | —（无既有修复；PoC 现场缺陷）现象：linked 模式共享非根祖先缺少 preflight 诊断 | PoC 现场 `theme.mjs:59` | 无（PoC 安装模式专有） | Forward-port | §4.3 | M2 preflight 诊断 | VERIFIED_STATIC |
| TB-5 | TB | research:56-90；PocCodeAnatomy §8-5（:309）；$EVIDENCE/inventory.mjs；plan:117 | Suntory Integration Bug | —（无既有修复；PoC 现场缺陷）现象：linked 模式泄漏演示资产（主题 `src/content` 15 AVIF≈1.14 MB；本地实测 16 张 1,259,558 B） | —（PoC 现场，见引用锚点） | 无（PoC 现场） | Forward-port | §6.2/§6.5 | M2 `files` 排除 + C3 清单 | DUAL／口径见 §三 |
| TB-6 | TB | PocCodeAnatomy §8-6（:310）；`theme.mjs:13-17` | Suntory Integration Bug | —（无既有修复；PoC 现场缺陷）现象：覆写槽仅 `MainGridLayout`/`Footer`，泛化覆写未实现 | PoC 现场 `theme.mjs:13-17` | 无（PoC 仅演示两键） | Forward-port | §4.4/§6.2（N-7） | M3 扩展点清单 + 槽名校验与诊断 | VERIFIED_STATIC |
| TB-7 | TB | PocCodeAnatomy §5.2；register:36（FF-11）、register:52（FF-17）；cursor `git show 5de25c40:<path>` 逐行核对；plan:115 | Architecture Limitation | —（无既有修复；PoC 现场缺陷）现象：7 处**原生** `cwd`/站点根假设（`Footer.astro:11-20`、`SiteInfo.astro:30,38`、`gallery-utils.ts:24-30`、`vndb.astro:86-93`、`remark-wiki-link.js:13`、`SakuraEffect.astro:388`、`scripts/site-root.ts:9-11`） | PoC 现场 `Footer.astro:11-20` | 即左列原生 6 文件 7 处 | Forward-port | §5.7（N-10） | M2 define 注入（禁 `process.cwd()`） | VERIFIED_STATIC |
| TB-8 | TB | PocCodeAnatomy §8-4（:308）；register:65（FF-30）；round2:106；plan:114 | Engineering Optimization | —（无既有修复；PoC 现场缺陷）现象：依赖分层：纯净 69 deps/0 peers → PoC 树 75/0；`wrangler`/`workerd`/`@astrojs/cloudflare`/`@takumi-rs`/`@iconify-json/*` 随包发布；packed 体积≈3× | —（PoC 现场，见引用锚点） | FF-30（`package.json:93-96`） | Forward-port | §6.3（N-6） | M2 依赖分层（`@iconify-json/*` 必须 peer，不得称未使用） | DUAL／VERIFIED_STATIC |
| TB-9 | TB | PocCodeAnatomy §2；patch `firefly.config.mjs:4`；plan:56；plan:56,203 | Suntory Integration Bug | —（无既有修复；PoC 现场缺陷）现象：`tsx` 仅因 PoC `theme.mjs:4` `tsImport` 成为运行时依赖 | PoC 现场 `theme.mjs:4` | 无（PoC 引入；`tsx` 属被提升的 6 包） | Forward-port | §6.3（N-6） | M2 配置入口转 `.mjs` | VERIFIED_STATIC |
| TB-10 | TB | PocCodeAnatomy §8-7（:311）；`firefly.config.mjs:74-79`；`siteConfig.ts:367`；plan:207 | Suntory Integration Bug | —（无既有修复；PoC 现场缺陷）现象：`base`/`trailingSlash` 硬编码，站点 `src/config/*` 仅读 `FooterConfig.html` | PoC 现场 `firefly.config.mjs:74-79` | 原生同形（PoC 复刻 `firefly.config.mjs`） | Forward-port | §6.4（N-9） | M3 配置 API 键空间 | VERIFIED_STATIC |
| TB-11 | TB | PocCodeAnatomy §8-13（:317）；`theme.mjs:50`；`firefly.config.mjs:364-368` | Architecture Limitation | —（无既有修复；PoC 现场缺陷）现象：无站点根 define（仅 `__FIREFLY_SITE__`），内容条目相对文件解析缺运行时根 | PoC 现场 `theme.mjs:50` | 原生 `src/utils/schema-image.ts:12` `import.meta.glob("/src/**…")` | Forward-port | §5.7/§6.2（N-10） | M2 补 `__FIREFLY_CONTENT_ROOT__`/`__FIREFLY_PUBLIC_DIR__` | VERIFIED_STATIC |
| TB-12 | TB | PocCodeAnatomy §8-8（:312）；`theme.mjs:37-43`；plan:206 | Suntory Integration Bug | —（无既有修复；PoC 现场缺陷）现象：主题路由全量注入，无 allowlist 与同路径冲突诊断 | PoC 现场 `theme.mjs:37-43` | 无（PoC 现场） | Forward-port | §6.2（N-8） | M3 白名单 + 冲突报错列双方路径 | VERIFIED_STATIC／候选（下划线规则待查） |
| TB-13 | TB | PocCodeAnatomy §8-7（:311）；plan:207 | Suntory Integration Bug | —（无既有修复；PoC 现场缺陷）现象：配置注入缺少深合并语义（仅裸 `site` 对象，无 typed 契约） | —（PoC 现场，见引用锚点） | 无（PoC 现场） | Forward-port | §6.4（N-9） | M3 合并语义表（对象递归／数组替换／`null` 清空） | VERIFIED_STATIC |
| TB-14 | TB | PocCodeAnatomy §8-10（:314）；`run.sh:19,23,31,85,108`；`README §2-3` | Suntory Integration Bug | —（无既有修复；PoC 现场缺陷）现象：升级/回滚流程缺失（PoC 只重打包重装，无迁移与版本协调） | PoC 现场 `run.sh:19,23,31,85,108` | 无（PoC 未触碰） | Forward-port | §5.6（N-5） | M3 升级契约（C4：包内永不写站点内容根） | VERIFIED_STATIC |
| TB-15 | TB | research:90-107（R5）；PocCodeAnatomy §8-11（:315）；ADR:57（8,075,519 B 资产许可阻塞） | Product Decision | —（无既有修复；PoC 现场缺陷）现象：Owner 决策未定：所有权模型／linked 限制／重复 slug 硬失败／仅 public 封面／上游媒体许可 | —（PoC 现场，见引用锚点） | 无（决策项） | Deferred | §11/§13 | Gate 3 Owner 决策（含资产许可复核） | NOT_VERIFIED |
| TB-16 | TB | patch SHA-256 `002d03f8…`；PocCodeAnatomy §5.2；ADR:51；plan:115 | Suntory Integration Bug | —（无既有修复；PoC 现场缺陷）现象（**勘误**：原「7 处 `cwd`」经补丁逐行核对不成立）：全补丁 `process.cwd` 仅 1 处 = `theme.mjs:59` 的 `fs.allow`（dev 白名单，`theme.mjs` 不进包）；`firefly.config.mjs` 全文 0 命中，路径解析走包根（`:158`/`:243`/`:365`/`:367`） | PoC 现场 `theme.mjs:59`；`firefly.config.mjs:158,243,365,367` | 无（PoC 引入；`src/remark/rehype-figure.js`、`src/utils/native-friend-links.js` 在 PoC 树中不存在，已删） | Forward-port | §5.7（N-10） | M2 以 define 注入站点根，删除 dev 白名单依赖 | VERIFIED_STATIC |
| TB-17 | TB | PocCodeAnatomy §8-14（:318）、§4.4（:166）；Astro `utils.js:80-110`、`schemas.js:2351-2378` | Architecture Limitation | —（无既有修复；PoC 现场缺陷）现象：`image()` 混合值语义未定：缺文件 fatal 或静默，且 `""`/`/public`/远程无法同字段共存 | PoC 现场 `utils.js:80-110` | 原生同 loader 静默（`image-utils.ts:15-30`） | Forward-port | §5.3（N-1） | M3 N-1 spike（`z.preprocess` vs 条件 schema vs 拆字段） | VERIFIED_STATIC／候选，禁用 `pipe()` |
| TB-18 | TB | PocCodeAnatomy §8-12（:316）；`README §8` | Verification Gap | —（无既有修复；PoC 现场缺陷）现象：已失效证据：matrix-6/matrix-7 不得引用，仅 matrix-8 权威 | —（PoC 现场，见引用锚点） | 无（证据治理项） | Not Applicable | §2/§13 | —（SPEC §2 已作权威声明） | INVALIDATED→NOT_VERIFIED |
| TB-19 | TB | round2 §验证；`run.sh:31`；ADR:49 | Verification Gap | —（无既有修复；PoC 现场缺陷）现象：pnpm/yarn/Windows 安装矩阵未验证（仅 npm + `--legacy-peer-deps`） | PoC 现场 `run.sh:31` | 无（Suntory 侧安装验证） | Deferred | §13/§12 | M2 matrix-8（安装矩阵） | NOT_VERIFIED |
| TB-20 | TB | PocCodeAnatomy §4.3/§5；`og/[...slug].ts:69-105/:179`；FF-5 暴露面 `dist/og/encrypted-demo.png`；plan:185 | Verification Gap | —（无既有修复；PoC 现场缺陷）现象：OG 由 `takumi-js` 生成、不受封面解析影响；`og:image` 语义需回归锁定 | PoC 现场 `og/[...slug].ts:69-105/:179` | FF-5 暴露面含 `og/encrypted-demo.png` | Regression Test Only | §5.3/§10 | M1 回归断言（OG 与封面解耦） | VERIFIED_STATIC |

## 二、缺陷簇定位（互斥归类）

192 行按缺陷规则归入五个可执行簇 + 一个残差簇；归类互斥（按下列顺序首个命中即归属，故每行只出现一次），用于把前向移植切成可排期的批次，**不**表示严重度或优先级。

| 簇 | F | FF | TB | 行 ID（F／FF／TB 顺序） | 代表 file:line | SPEC 条款集中区 |
| --- | --- | --- | --- | --- | --- | --- |
| 加密与凭据信任边界 | 2 | 7 | 0 | F-27 F-75／FF-1 FF-2 FF-4 FF-5 FF-10 FF-12 FF-19 | F-27 `src/components/molecules/SidebarTOC.astro:276-291`；`:349-364`、F-75 `tests/site/post-encryption.spec.ts:176-188`、FF-1 `src/utils/memos-adapter.ts:59` | §7.4/§8、§5.2/§5.3、§7.4/§5.3 |
| 依赖分层与路径解析（cwd/站点根） | 10 | 6 | 7 | F-31 F-50 F-54 F-56 F-60 F-61 F-62 F-87 F-99 F-123／FF-3 FF-6 FF-8 FF-29 FF-30 FF-31／TB-7 TB-8 TB-9 TB-11 TB-16 TB-19 TB-20 | F-31 —、F-50 `src/integration/index.ts:693`；`:745`、F-54 `src/integration/cli.mjs:750` | §6.2/§6.3（N-6）、§5.7（N-10）、§6.3（N-6） |
| 测试与门禁工程 | 23 | 0 | 0 | F-1 F-32 F-33 F-36 F-37 F-39 F-40 F-41 F-42 F-43 F-69 F-71 F-72 F-73 F-74 F-77 F-78 F-79 F-80 F-81 F-82 F-102 F-103 | F-1 —、F-32 —、F-33 — | §12、§9、§5.4/§5.6 |
| 文档、演示与脚手架 | 15 | 5 | 2 | F-16 F-20 F-44 F-65 F-66 F-68 F-88 F-89 F-101 F-106 F-109 F-112 F-115 F-118 F-119／FF-7 FF-14 FF-25 FF-33 FF-34／TB-14 TB-18 | F-16 `src/types/i18nConfig.ts:8`；`src/i18n/translation.ts:67`、F-20 `docs/atomic-structure.md:31,124`；`docs/common-components.md:69`、F-44 `SidebarTOC.astro:276-291`；`post-decryption.ts:87` | §6.4、§5.2/§5.3、§6.5 |
| CSS 与资产重量 | 5 | 9 | 3 | F-17 F-22 F-35 F-90 F-91／FF-11 FF-17 FF-22 FF-23 FF-24 FF-35 FF-36 FF-38 FF-40／TB-3 TB-5 TB-17 | F-17 `src/plugins/rehype-component-image-grid.mjs:14`；`:123`、F-22 `src/integration/fonts.ts:333-341`、F-35 `src/components/atoms/action/ButtonGroup.svelte:55,57`；`src/components/atoms/navigation/Menu.svelte:89` | §13、§6.5/§6.4、§6.2 |
| 内容契约、路由与其他 | 71 | 19 | 8 | F-2 F-3 F-4 F-5 F-6 F-7 F-8 F-9 F-10 F-11 F-12 F-13 F-14 F-15 F-18 F-19 F-21 F-23 F-24 F-25 F-26 F-28 F-29 F-30 F-34 F-38 F-45 F-46 F-47 F-48 F-49 F-51 F-52 F-53 F-55 F-57 F-58 F-59 F-63 F-64 F-67 F-70 F-76 F-83 F-84 F-85 F-86 F-92 F-93 F-94 F-95 F-96 F-97 F-98 F-100 F-104 F-105 F-107 F-108 F-110 F-111 F-113 F-114 F-116 F-117 F-120 F-121 F-122 F-124 F-125 F-126／FF-9 FF-13 FF-15 FF-16 FF-18 FF-20 FF-21 FF-26 FF-27 FF-28 FF-32 FF-37 FF-39 FF-41 FF-42 FF-43 FF-44 FF-45 FF-46／TB-1 TB-2 TB-4 TB-6 TB-10 TB-12 TB-13 TB-15 | F-2 `scripts/anime/providers/bangumi.mjs:79-133`；`scripts/anime/sync.mjs:195-255`、F-3 `src/utils/feed.ts:10,80`、F-4 — | §9、§5.5（N-4）、§5.2/§5.3 |

各簇的定位结论：

- **加密与凭据信任边界**：全部集中在上游（FF-1／FF-2／FF-4／FF-10 为 `Confirmed Upstream Bug`，FF-5 的暴露面含 `dist/og/encrypted-demo.png` 与 `sitemap-0.xml` 两条加密条目 URL），Suntory 侧仅 F-27／F-75 两条与该簇相关且已修；四条机制与处置路由写入 SPEC §7.4，本文档只留路由。
- **依赖分层与路径解析（cwd/站点根）**：唯一同时命中三类来源的簇——上游 FF-3／FF-6／FF-8／FF-29／FF-30、Suntory 集成侧 TB-8／TB-9／TB-16、原生架构侧 TB-7／TB-11；对应 SPEC §6.3（N-6）与 §5.7（N-10）。
- **测试与门禁工程**：23 条 F 行全部为测试/门禁工程项（`§12` 集中），其中 F-1／F-42／F-69 为 `Verification Gap`（§E 判 `INVALIDATED`，无修复）；上游与 PoC 侧无行落入本簇。
- **文档、演示与脚手架**：F 行 15 + FF 行 5 + TB 行 2；与 SPEC §6.5（资源与许可）和 §5.6（N-5 升级不覆盖）交叉。
- **CSS 与资产重量**：TB-3／TB-5／TB-17 与 FF-11／FF-17 同族（资产重量与图片解析），是 N-1（`image()` 语义）与 N-3（生成前存在性校验）的主要压力来源。
- **内容契约、路由与其他**：残差簇 98 行，其中 F 行 71 条多为已修的产品契约细节（`Already Fixed`），FF 行 19 条为前向移植主体。

## 三、判定裁定与观察

### 3.1 裁定（本文档新引入的口径，均有依据）

- **R1 工作基线**：本阶段全部产出落在 `audit-and-analysis`（HEAD `3094b325`）。SPEC 的 `Supersedes:` 记证据 commit `a249eec1d69559051e88ea5fe649161795b7c668` 与 Track B 提案版 `621f5482…`，不记文档分支 HEAD。
- **R2 commit 覆盖统计改在 `origin/main` 测得**：先前测得的 83 提及／43 未提及基于陈旧本地 `main`（`923da07e`），作废。改测 `origin/main`（`759853f8`）后为 173 个提交／81 个 id 被提及／45 个未提及（§四 给出命令）。id→PR 的权威映射仍是 `remediation §B/§E` + `round2` 批次表，**不以 commit message 为准**；commit 提及情况只用于统计修复是否在 main 上留下痕迹。
- **R2b 修复类未提及行实测 34，非计划文本的 35**：差额 = **F-44**。`remediation §E` 判 F-44 为 `DUPLICATE`（并入 F-27 的修复，落在 round2 批次 #34 `0ac3487d`）；判定规则 4 要求同根行记 `Duplicate`，故本文档保留 `Duplicate`，不把它计入「带修复类处置」的 34 行。其余 11 个未提及行为 4 个 `Not Applicable`（F-1／F-42／F-69／F-96）+ 7 个 `Duplicate`（含 F-44），逐行都带 §E 或同根引用，无一行留空。
- **R3 TB-2 前提勘误**：游标 `5de25c40` 处 `**/*.{md,mdx}` 只出现在 `content.config.ts:63/:95/:100/:109`，**不含 `.astro` 模式，也不存在 `:84` 处的 glob**。因此 TB-2 的缺陷不写在「glob 吞掉 `.astro`」，而写在 PoC 实证的两项事实：同 id 静默覆盖（`/api/allPostMeta.json` 只留胜者）与 `.md`／`.mdx` 同 basename 产生同一 id。类别仍按指令保持 `Architecture Limitation`（非上游缺陷）。
- **R4 封面簇锚点校正**：Firefly 无 `src/utils/post-content.ts`。等价锚点 = `src/utils/schema-image.ts:12`（`import.meta.glob("/src/**…")`）+ `$EVIDENCE/firefly-theme-track-b.patch` 中该文件 hunks（`@@ -9,7 +9,7 @@`、`@@ -22,11 +11 @@`）+ `src/utils/content-utils.ts`、`src/utils/image-utils.ts`、`src/components/atoms/display/ImageWrapper.astro:76`、`src/pages/og/[...slug].ts`。
- **R5 cwd 拆两行**：7 处**原生** = `src/components/layout/Footer.astro:11-20`、`src/components/widget/SiteInfo.astro:30,38`、`src/utils/gallery-utils.ts:24-30`、`src/pages/vndb.astro:86-93`、`src/plugins/remark-wiki-link.js:13`、`src/components/features/SakuraEffect.astro:388`、`scripts/site-root.ts:9-11`。**R5b 勘误**：`src/remark/rehype-figure.js`、`src/utils/native-friend-links.js` 在 PoC 树与补丁中均不存在（35 个补丁文件头逐一核对）；「PoC 7 处 `cwd`」的 `firefly.config.mjs` 行号亦不成立——该文件 `process.cwd` 0 命中，路径解析走包根（`:158`/`:243`/`:365`/`:367`）；全补丁唯一 `process.cwd` 在 `theme.mjs:59`（dev 白名单，不进包）。TB-16 现象与证据列已按实测改写，归类与 `Forward-port` 判定不变。
- **R6 「Firefly 行为等价位置＝无」的读数口径**：该列为 `无` 表示**无「异路径」等价位置**；若 Suntory 缺陷文件本身在游标逐字存在，等价位置即该路径，且缺陷模式在游标侧不存在——这正是判定推导规则 3 的 `Already Fixed` 形态。经 `git show 5de25c40:<path>` 逐项核对：F-13 `src/config/fontConfig.ts`；F-49 `src/pages/rss.xml.ts:11-31`（完整 RSS 实现）；F-64/F-66 `src/config/musicConfig.ts`（游标 `:51-62` 为演示 playlist，无 `enabled` 键）；F-65/F-70 `src/layouts/Layout.astro:166-191`（四类统计门控）、`:283-307`（内联脚本含 `try/catch`）；F-68/F-90 `src/config/siteConfig.ts`；F-86/F-116 `src/styles/fancybox-custom.css`；F-88/F-118 `src/styles/markdown.css`；F-110 `src/utils/setting-utils.ts`。表内单元格不改写，逐行审计入口即本条。

### 3.2 观察（不构成判定，仅记录事实与代价）

1. **本地 `ff/*` 分支与载体 HEAD 漂移**：`ff/client-lifecycle` 本地 `4fe3e3f2` vs register §八 `d742bf61`；`ff/build-assets` `4b9a8d4c` vs `7f1cea0c`；`ff/markdown-feed` `cdac1264` vs `f79c8b76`；`ff/external-data` `16dffed7` vs `7b7f9922`；`ff/toolchain-ci` `a51ceaa8` vs `bbc88135`；`ff/accessibility` HEAD `553e9e1f`（父 `a1d527d2`）为两个 a11y commit，与 FF-5／FF-2 无对应关系。载体权威 = register §八；本轮**不 push、不改写**这些分支。
2. **TB-5 双口径**：README 写「15 张 AVIF ≈ 1.14 MB」，本地实测 16 张 1,259,558 B（`$EVIDENCE/inventory.mjs`）→ 分类表并列两口径。
3. **TB-8 双口径**：纯净树 69 dependencies／0 peerDependencies，PoC 树 75 dependencies；packed 体积 ≈3×（`node_modules` 417 MB／696 包 vs 1.2 GB／1031 包）。「69 个 dependencies」本身不是缺陷，缺陷只在 §Rules 列出的窄集合行。
4. **资产许可阻塞**：packed copy 图片 100 张共 **8,075,519 B** 许可未复核（`$EVIDENCE` 内 `snow_miku/model.json:2-3` `posted: Dreamer-Paul`）→ TB-15，SPEC §6.5 与 §13 各一条。
5. **`PocCodeAnatomy.md` 不在证据目录内**（plan:81 冻结为 5 个文件）→ 引用形式固定为 `PocCodeAnatomy §8-n（:line）` + `research:LINE`，本轮不新增第 6 个证据文件。
6. **matrix-6／matrix-7 已失效**，只有 matrix-8 权威（14 阶段 exit=0，437.60 s）。
7. **`docs/analysis/2026-11-29-track-b-poc-analysis.md` 刻意不产出**：阶段 1 的唯一新增文档就是本文档，PoC 事实直接由 `$EVIDENCE` + 本表 TB 行承载。

## 四、提交与映射统计

### 4.1 commit 覆盖（在 `origin/main` = `759853f8` 上测得，见 §三 R2）

```sh
git log origin/main --format='%s%n%b' > mainlog.txt
git rev-list --count main..origin/main                       # 领先提交数 = 173
grep -oE '\bF-[0-9]{1,3}\b' mainlog.txt | sort -u | wc -l   # 被提及的 F-id 数 = 81
```

| 指标 | 值 |
| --- | ---: |
| `origin/main` 相对陈旧本地基线（`923da07e`）的提交数 | 173 |
| 提交信息中被提及的唯一 F-id 数 | 81 |
| F 行总数 | 126 |
| 未被任何提交信息提及的 F-id 数 | 45 |

未提及行按迁移判定分布：修复类 **34 行**（`Already Fixed` 23 + `Deferred` 9 + `Regression Test Only` 2）全部带显式判定与承接任务；非修复类 **11 行**（`Not Applicable` 4 + `Duplicate` 7）逐行带 `remediation §E` 或同根引用。合计 45 行 = 全部未提及行，无一行留空（闸门 1 通过；与计划文本 35 的差额见 §三 R2b）。

### 4.2 迁移判定直方图（192 行）

| 来源 | 行数 | Already Fixed | Forward-port | Duplicate | Deferred | Not Applicable | Regression Test Only |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| F（Suntory 基线） | 126 | 98 | 0 | 11 | 11 | 4 | 2 |
| FF（上游 Firefly） | 46 | 0 | 41 | 0 | 4 | 1 | 0 |
| TB（Track B PoC） | 20 | 0 | 16 | 0 | 2 | 1 | 1 |
| **合计** | **192** | **98** | **57** | **11** | **17** | **6** | **3** |

`Forward-port` 57 行全部来自上游与 PoC 侧（FF 41 + TB 16），F 行 **0** 行：Suntory 基线发现已在 `origin/main` 处置完毕，本文档只把**行为规则**前向移植到纯净 `5de25c40`。`Deferred` 17 行 = F 11（F-7 F-14 F-15 F-20 F-53 F-64 F-67 F-88 F-90 F-91 F-104）+ FF 4（FF-19 FF-23 FF-24 FF-31）+ TB 2（TB-15 TB-19），每行「承接任务」列非空（`deferred_no_carry = 0`）。

### 4.3 附件七类分布（192 行）

| 七类 | 行数 | 构成 |
| --- | ---: | --- |
| `Confirmed Upstream Bug` | 41 | F 0 / FF 41 / TB 0：仅 FF 行（41）；TB 行 0（指令 5 与 §五） |
| `Suntory Integration Bug` | 74 | F 66 / FF 0 / TB 8：F 行 + TB 行：集成层与包契约侧后果 |
| `Compatibility Issue` | 3 | F 1 / FF 1 / TB 1：FF-3 + TB-4（linked 共享非根祖先）+ F 行 1 |
| `Architecture Limitation` | 12 | F 6 / FF 0 / TB 6：F 行 + TB-2 等：结构性约束，非上游缺陷 |
| `Engineering Optimization` | 49 | F 47 / FF 1 / TB 1：默认归属，含 TB-8 ↔ FF-30 依赖分层 |
| `Product Decision` | 6 | F 3 / FF 2 / TB 1：F 行 + FF-19／FF-31 + TB-15（资产许可） |
| `Verification Gap` | 7 | F 3 / FF 1 / TB 3：F-1／F-42／F-69 + FF-36（REFUTED）+ TB-18／TB-19／TB-20 |
| **合计** | **192** | F 126 / FF 46 / TB 20 | — |

### 4.4 交叉关系

- **FF ↔ F**：`register:105` 交叉表覆盖 23 个 F 行 ↔ 13 个 FF 行（FF-1、FF-4、FF-5、FF-6、FF-7、FF-12、FF-13、FF-15、FF-18、FF-20、FF-25、FF-30、FF-34）。同一缺陷规则的两个方向：F 行侧已在 Suntory 处置（`Already Fixed`／`Duplicate`），FF 行侧需前向移植（`Forward-port`），二者不重复计数。未进交叉表的 FF 行在纯净游标内无 Suntory 对应修复，故全部由本表的 FF 锚点单独承载。
- **TB ↔ FF**：TB-8 ↔ FF-30（依赖分层，不同证据场景，互不折叠）；TB-15 ↔ FF-19／FF-31（外部资源与许可披露）。
- **TB ↔ F**：TB-1 与 F-44 同族（重复 id 静默覆盖 vs Suntory 侧 id 生成规则），TB-1 携 PoC 现场新增证据。
- **TB ↔ `PocCodeAnatomy §8`**：14 项 gap 全部落到 TB 行（§8-1→TB-1、2→TB-4、3→TB-17、4→TB-8、5→TB-5、6→TB-11、7→TB-13／TB-10、8→TB-12、9→TB-7／TB-16、10→TB-14、11→TB-15、12→TB-19、13→TB-6、14→TB-2）；SPEC 条款覆盖审计在阶段 2 检查中执行。

## 五、结论与未验证项

**Track B 至今 0 个已确认的 Firefly 原生产品缺陷**（指令 5，硬指标，故显式陈述）。本表 TB 行的 20 条现象全部来自 PoC 现场（`$EVIDENCE` + 游标 `5de25c40` 对照），按「PoC 场景证据不等于上游证据」处理：**无一行 TB 标 `Confirmed Upstream Bug`**，其中 3 行直接标 `Verification Gap`。上游侧 41 条 `Confirmed Upstream Bug` 全部落在 FF 行（register 取证基准即纯净游标），依赖类只限 §Rules 的窄集合；PoC 由 devDep 提升为 dep 的 6 个包与被删除的 `preinstall: only-allow pnpm` 钩子归 `Suntory Integration Bug`。

### 5.1 `Verification Gap` 行（7 行，逐行同步进 SPEC §13，双向可追）

| ID | 缺口 | SPEC 条款 | 承接 |
| --- | --- | --- | --- |
| F-1 | Suntory 基线侧无 Firefly 原生场景可复现该规则 | §13 / §7.1 | M4 在纯净游标复现一次 |
| F-42 | 原结论依赖已失效证据（matrix-6／matrix-7） | §13 / §12 | M5 重跑替代用例 |
| F-69 | `remediation §E` 判 `INVALIDATED`，既无修复也无复现 | §13 | M4 纯净复现后再判定 |
| FF-36 | `recheck` 判 `REFUTED`，撤销原上游缺陷结论 | §13 | 不进入移植批次，仅保留反例 |
| TB-18 | PoC 浏览器验证走显式站点路径，包内默认站点根路径未跑 | §13 / §12 | Gate 4 默认路径浏览器用例 |
| TB-19 | PoC 站点根 `content.config.ts` 的默认分支从未执行（`defineFireflyCollections("./content")`） | §13 | M3 spike 覆盖默认分支 |
| TB-20 | OG 由 `takumi-js` 生成，与封面解析解耦，未经 `image()` 语义验证 | §13 / §5.3 | M3 spike：四类输入 + 一次真实缺失文件 |

### 5.2 `NOT_VERIFIED`／候选（不得写成已定技术）

- 表内证据状态含 `NOT_VERIFIED`／`候选` 者：TB-1、TB-3、TB-12、TB-15、TB-17、TB-18、TB-19。
- TB 全部 20 行在 Suntory 侧无既有修复与原生等价位置（列 5、列 7 均为占位符），其 `Forward-port` 判定意味着把**契约规则**落进 `suntory-theme`，不是补丁搬运。
- 仍属候选、待 spike 的机制：N-1 同字段混合形态、N-2 `generateId` 镜像默认 id 规则、N-6 分层后的 install-and-use、N-8 Astro 对 `_` 前缀的路由规则。SPEC 内每条带 `已验证／候选／未验证`，验证方法在 §12，缺口在 §13。
- 资产许可 8,075,519 B（TB-15）与 packed 体积前后对比（TB-8）需 Gate 4 实测；本文档只登记口径与阻塞事实。

### 5.3 本文档的边界

- 零产品代码改动、零安装/构建/pack、零发布与部署；不写 PLAN、不建 12-issue 清单、不新建 PoC 分支、不 push 或改写既有 `ff/*` 与 `research/firefly-theme-track-b`。
- 迁移判定只回答「该缺陷规则是否需要在纯净 `5de25c40` 上落地」，不排期、不定优先级；排期由 Gate 3 批准后的正式 PLAN 派生。
- 安全条目（FF-1／FF-2／FF-4／FF-10）按 §Rules 披露条款仅走协同披露轨道：机制细节进 SPEC §7.4，公开批次零可利用细节；其余独立 bugfix 不被 Base Migration 阻塞。
