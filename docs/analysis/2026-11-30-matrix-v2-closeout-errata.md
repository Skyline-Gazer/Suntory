# Matrix v2 Closeout — errata 与修复积压分类（2026-11-30）

输入：`docs/evidence/2026-11-29-g3-cross-audit/`（Matrix v2 冻结 @ `ed769139d4cd8145c45d95013df5711a51dae592`）、`I-reconciliation.md`、`unknowns.csv`。本文只做分类整合，不引入新事实、不改冻结判定。

## 1. errata（已识别事实修正，全部已在 Matrix v2 冻结文本内落地，无需后续动作）

| # | 修正 | 终态 | 出处 |
|---|---|---|---|
| E1 | G2-02 假阳性撤回：审计终端把专名替换为随机串，`en/guide/deploy.md:102-133` 的 `uses:` 行被误判 | F-72 MISMATCH→MATCH；`od -c` 字节复核 | 矩阵 §15、I §3.1 |
| E2 | F-63 反向修正：`music.md` 14 键缺 `showFloatingLyrics`（默认 true，`Layout.astro:573`） | MATCH→MISMATCH | 矩阵 §15、I §3.2 |
| E3 | 配置键覆盖口径纠正：G2 的「298/450、108 键结构性不同」是后缀匹配函数产物 | 三级证据重审后 428/450 有文档（schema 378/381），真实缺口 3（G3-A1/A2/A3） | I §3.3 |
| E4 | 独立评审 1–3 轮缺陷处置关闭 | D1–D13、R2-D1–R2-D12、R3-D1–R3-D11 全部处置完毕；第 4 轮独立复核 72 项检查通过 | 矩阵 §15.2–15.4；#3 评论 2026-11-29T15:44:20Z |
| E5 | B/C 判定口径重置（不复用旧 triage） | Issue：#192/#608/#654/#649/#91 升级为代码级 COVERED；#711/#644/#733 由「上游客端问题」改判 GAP；#357/#292→OBSOLETE。PR：COVERED 374 / NOT_APPLICABLE 71 / OBSOLETE 58 / CANDIDATE 48 / PARTIAL 4 / UNKNOWN 2 | I §2 |
| E6 | v1.1→v2 改判 14 个域 | 终态 82 行 = 81 可判域（44/23/14/0）+ 1 DOC_ONLY（F-73 `update.md` 仅文档） | 矩阵 §15、I §4 |

errata 不回改任何历史文件：v1/v1.1 的中间判定保留在原文件中，v2 为唯一终态。

## 2. 整改 backlog（等待后续阶段，验收前不实施）

| # | 积压 | 条目 | 归属 |
|---|---|---|---|
| B1 | 文档补全 | 14 条 MISSING_FROM_DOCS：F-06 / F-28 / F-29 / F-46 / F-47 / F-57 / F-58 / F-65 / F-66 / F-75 / F-76 / F-80 / F-81 / F-82 | #9（与 #15 契约研究协同，避免文档先行后返工） |
| B2 | 文档修正 | 23 条 MISMATCH（归因与修复归属见矩阵 §10，含 F-63） | #9 |
| B3 | 默认值/键级漂移 | 35 条（全部经代码字面量核对） | #9，按矩阵 §15.1 逐条修订 |
| B4 | 真实配置缺口 | 3 条 schema 键（G3-A1/A2/A3） | Owner 决策：纳入 #15 配置契约重设计则随契约落地，否则走 #9 单点补文档 |
| B5 | 代码缺陷候选 | 4 条（仅登记，未经运行时复现）：#742 Pagefind 事件派发到 `window` 而消费者监听 `document`（`search.astro:33` vs `Search.svelte:156`、`AdvancedSearch.svelte:99`）；#745 `scripts/new-post.js:83` frontmatter title 未转义；#739 `pnpm-workspace.yaml:6` 未豁免 `@mermanjs` 0.11.0；#741 `[...page].astro:47` 死代码（`pagination` 仅 `postsPerPage`） | #7 工程清理候选，先复现再修 |
| B6 | 上游 PR 采用 | 48 CANDIDATE + 4 PARTIAL（当前树仍缺的上游修复） | #4 采纳评估，逐条产品范围决策 |
| B7 | 能力缺口 | 46 条 B-GAP（「产品没有此能力」，非文档缺陷，不入矩阵四态） | #3 Product Scope & Trim 裁决 |
| B8 | 残余未知 | 10 条 G3-U1…U10；核心限制：未构建/未联网/未浏览器执行；COVERED ≠ 行为等价；专名比对必须字节复核 | 后续运行时验证（不在本轮） |

## 3. 分类原则与验收阻断

- errata：事实修正，已在冻结文本内完成闭环；保留登记即可，禁止改写历史证据文件。
- backlog：全部显式挂到下游 issue；在 Owner 验收 Matrix v2 之前任何一条都不得开工。
- 本 closeout 不新增验收阻断项。唯一阻断项不变：**Owner 对 Matrix v2 的明确验收**（#3 处于 In Review，等待该验收记录）。
