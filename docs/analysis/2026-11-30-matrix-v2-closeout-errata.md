# Matrix v2 Closeout — errata 与修复积压分类（2026-11-30，Owner 修正轮 C2）

输入：`docs/evidence/2026-11-29-g3-cross-audit/`（Matrix v2 冻结 @ `ed769139d4cd8145c45d95013df5711a51dae592`）、`I-reconciliation.md`、`unknowns.csv`、Owner 修正指示（2026-11-30）。本文只做登记与分类整合；不引入新审计事实、不改任何冻结判定与冻结文件的字节内容。

## 0. 分类法（Owner 要求的四级分类）

| 类 | 含义 | 处置 |
|---|---|---|
| **确认缺陷（静态可证）** | 代码字面量可直接证实（硬编码、死分支、缺失转义调用）；行为影响仍建议运行时复核 | 进入 #7 工程清理，先复现再修 |
| **静态候选（运行时未证）** | 静态读码指出疑似缺陷/性能问题，未构建、未运行、未浏览器复现 | 先复现，复现失败则关闭登记 |
| **报告 errata** | 审计报告/证据登记自身的错误陈述；冻结文件不改，修正记录在本文件，待下一证据修订轮落地 | 登记即闭环，不得回改冻结文件 |
| **文档漂移** | 文档与代码真实不一致（文档缺/错），属文档缺陷而非代码缺陷 | #9 文档轮修订 |

## 1. errata（事实修正登记；冻结文本内已闭环的保留原登记）

| # | 修正 | 终态 | 出处 |
|---|---|---|---|
| E1 | G2-02 假阳性撤回：审计终端把专名替换为随机串，`en/guide/deploy.md:102-133` 的 `uses:` 行被误判 | F-72 MISMATCH→MATCH；`od -c` 字节复核 | 矩阵 §15、I §3.1 |
| E2 | F-63 反向修正：`music.md` 14 键缺 `showFloatingLyrics`（默认 true，`Layout.astro:573`） | MATCH→MISMATCH | 矩阵 §15、I §3.2 |
| E3 | 配置键覆盖口径纠正：G2 的「298/450、108 键结构性不同」是后缀匹配函数产物 | 三级证据重审后 428/450 有文档（schema 378/381），真实缺口 3（G3-A1/A2/A3） | I §3.3 |
| E4 | 独立评审 1–3 轮缺陷处置关闭 | D1–D13、R2-D1–R2-D12、R3-D1–R3-D11 全部处置完毕；第 4 轮独立复核 72 项检查通过 | 矩阵 §15.2–15.4；#3 评论 2026-11-29T15:44:20Z |
| E5 | B/C 判定口径重置（不复用旧 triage） | Issue：#192/#608/#654/#649/#91 升级为代码级 COVERED；#711/#644/#733 由「上游客端问题」改判 GAP；#357/#292→OBSOLETE。PR：COVERED 374 / NOT_APPLICABLE 71 / OBSOLETE 58 / CANDIDATE 48 / PARTIAL 4 / UNKNOWN 2 | I §2 |
| E6 | v1.1→v2 改判 14 个域 | 终态 82 行 = 81 可判域（44/23/14/0）+ 1 DOC_ONLY（F-73 `update.md` 仅文档） | 矩阵 §15、I §4 |
| **E7（C2 新增）** | **G1-A：ci.yml 命名不一致（独立发现）**。G1 历史 Issue 审计报告亦引用了不存在的 `.github/workflows/ci.yml`；G2 v1.1 R-05 已把矩阵引用更正为实际存在的 `build.yml`/`biome.yml`/`deploy.yml`，但 G1 报告文本自身未改（冻结） | 报告 errata：G1 报告的 ci.yml 引用作废，以 G2 v1.1 R-05 更正为准；冻结 G1 证据不改 | G2 `E-alignment-notes.md:86`（R-05）；G1 报告冻结文本 |
| **E8（C2 新增）** | **F-81 证据陈述错误**。冻结 F-81 行证据注记称「`build.yml` 未调用 check:links」——经 2026-11-30 对 canonical main 实读 `.github/workflows/build.yml:43-45`（step "Check documentation links"，`run: pnpm check:links`）证实该陈述错误。F-81 的文档侧判定（zh/en 指南未描述 check:links）需在下一证据修订轮复核后才能维持 | 报告 errata + 复核项：F-81 状态与 B1 归属暂缓执行，待证据修订轮以实际 build.yml 为准复核 | 冻结 `E-feature-inventory.csv` F-81；canonical `build.yml:43-45` |
| **E9（C2 新增）** | **F-doc-drift 登记遗漏**：`pages.vndb` 与 `pages.mal` 默认值漂移未进入 35 行 F-doc-drift 登记（v2 §15.1 的 13 个域键级证据遗漏此二键） | 报告 errata + 文档漂移积压：并入 §2 B3，候选总数 35→37 | Owner 指示（2026-11-30）；冻结 `F-doc-drift.csv` |

errata 不回改任何历史文件：v1/v1.1 的中间判定保留在原文件中，v2 为唯一终态；E7–E9 为冻结文本之外的修正登记，同样禁止回改冻结文件。

## 2. 整改 backlog（等待后续阶段，验收前不实施）

| # | 积压 | 条目 | 分类 | 归属 |
|---|---|---|---|---|
| B1 | 文档补全 | 14 条 MISSING_FROM_DOCS：F-06 / F-28 / F-29 / F-46 / F-47 / F-57 / F-58 / F-65 / F-66 / F-75 / F-76 / F-80 / F-81 / F-82。**F-81 因 E8 暂缓**，复核后再定 | 文档漂移 | #9（与 #15 契约研究协同，避免文档先行后返工） |
| B2 | 文档修正 | 23 条 MISMATCH（归因与修复归属见矩阵 §10，含 F-63） | 文档漂移 | #9 |
| B3 | 默认值/键级漂移 | 35 条（全部经代码字面量核对）**+ E9 追加 2 条（`pages.vndb`、`pages.mal`）= 37 候选** | 文档漂移（登记遗漏部分为报告 errata） | #9，按矩阵 §15.1 逐条修订 |
| B4 | 真实配置缺口 | 3 条 schema 键（G3-A1/A2/A3） | 文档漂移或契约缺口，随裁决 | Owner 决策：纳入 #15 配置契约重设计则随契约落地，否则走 #9 单点补文档 |
| B5 | **代码缺陷候选 6 条（C2 扩充）** | ① #742 Pagefind 事件目标不一致：`search.astro:33` 派发到 `window`，消费者 `Search.svelte:156`、`AdvancedSearch.svelte:99` 监听 `document`（Swup 重挂载下疑似监听失配）→ **静态候选**；② #745 `scripts/new-post.js:83` frontmatter title 未转义 → **静态候选（转义缺失可静态证实，影响面需运行时验证）**；③ #739 `pnpm-workspace.yaml:6` `minimumReleaseAge` 未为 `@mermanjs` 0.11.0 配 `minimumReleaseAgeExclude` → **静态候选**（拦截行为本身未复现，见 G3-U9）；④ #741 `[...page].astro:47` 死代码（`pagination` 仅 `postsPerPage`）→ **确认缺陷（静态可证）**；⑤ 移动端导航抽屉性能候选（`max-height:60vh+blur(20px)` 展开路径）→ **静态候选（性能类，须运行时度量）**；⑥ `DynamicFeed.svelte:174` 硬编码 `timeZone:"UTC"` → **确认缺陷（静态可证）**；**与 B7 的 B-GAP #711 去重：同一缺陷单一积压条目，双源出处（Issue GAP + 代码缺陷），修复归属 #7，范围裁决仍走 #3** | ①②③⑤ 静态候选；④⑥ 确认缺陷（静态） | #7 工程清理候选，先复现再修；⑥ 与 #711 合并跟踪 |
| B6 | 上游 PR 采用 | **CANDIDATE 48 + PARTIAL 4 + UNKNOWN 2**（UNKNOWN：#25/#393 正文为空/模板未填，无判据，保持未判定） | 48+4 范围/决策项；UNKNOWN 2 静态候选（信息不足） | #4 采纳评估，逐条产品范围决策；UNKNOWN 2 待补充信息后重审 |
| B7 | 能力缺口 | **GAP 46 + PARTIAL 16 + UNKNOWN 4**。GAP 46＝「产品没有此能力」（非文档缺陷，不入矩阵四态）→ #3 范围裁决；PARTIAL 16＝部分覆盖，需逐条复核差距 → #3/#4；UNKNOWN 4＝#615/#471/#208/#131 仅报错截图或无静态判据 → 保持未判定（见 G3-U6） | GAP/PARTIAL 范围决策项；UNKNOWN 静态候选（证据不足） | #3 Product Scope & Trim 裁决；PARTIAL 复核可辅以 #4 |
| B8 | 残余未知 | 10 条 G3-U1…U10；核心限制：未构建/未联网/未浏览器执行；COVERED ≠ 行为等价；专名比对必须字节复核 | 全部静态候选/未判定 | 后续运行时验证（不在本轮） |

## 3. 分类原则与验收阻断

- errata：事实修正；E1–E6 已在冻结文本内闭环；E7–E9 为冻结文本外的修正登记，闭环动作（G1 文本、F-81 复核、F-doc-drift 补录）全部顺延到下一证据修订轮，禁止改写冻结文件。
- backlog：全部显式挂到下游 issue；在 Owner 验收 Matrix v2 之前任何一条都不得开工。
- 确认缺陷（静态可证）与静态候选的界线仅表示「代码字面量是否足以定论」，不表示修复授权；一切修复以对应下游阶段的开工为准。
- 本 closeout 不新增验收阻断项。唯一阻断项不变：**Owner 对 Matrix v2 的明确验收**（#3 处于 In Review，等待该验收记录）。
