# Candidate Remediation Plan — Shared PoC Round 2（计划，不执行）

状态：PLAN_ONLY（本轮不执行修复、不生成/替换候选 artifact）。
依据：`root-cause-register.tsv`（RC-01..RC-14）、`task-acceptance-matrix.tsv`、`regression-coverage-matrix.tsv`。

## 0. 前提与红线

- **C1（poc.5, `6d45afad…`）/ C2（poc.6, `8ad22bc6…`）保持不变**：禁止 repack/overwrite/replace（#15/7298974845、7308565810）。所有修复进入**新候选 artifact**。
- 新候选（建议版本 `poc.7`，含 C2 需求时另出 `poc.8`）必须由 **dev `f3f1c085…`（含 AUTH-08 修复面）** 重建（RC-06），使 `SEC-FIX-REGRESSION-PASSED`（E103/E109/E232）可实测成立。
- 新候选的铸造（AUTH-03/04 只覆盖 C1/C2）需要 **Owner 追加授权** —— 列入 Owner 裁决清单。
- 不修改冻结输入（Q-FIXTURE/Q-PKG/Q-SP v7）、验收标准与已接受证据；级联 NOT_VERIFIED 行须**逐行重执行**，不得因构建成功自动转 PASS。
- 保持 C1/C2 语义不变 = 修复目标是对齐已裁决决策（ICR-OD-06/09、OD-03/OD-C、P2-NEW-OD-04 等），不是重新设计。

## 1. 工作包（按共同根因与代码边界拆分）

| WP | 根因 | 内容（验收门禁 = 重跑目标行） | 文件所有权（互斥） | 并行性 |
|---|---|---|---|---|
| WP-01 | RC-01/RC-03 | Taxonomy 可选注册表 + 未注册 tag 隐式回落（ICR-OD-06(a)）；SP-04 六项清单：OUT-0347 回落、OUT-0342 declaredId 重复致命（双源路径）、OUT-0348 term slug 碰撞致命、OUT-0349 保留段覆盖 term slug、OUT-0350 空 term 不渲染、OUT-0344 保留列表诊断 | `src/taxonomy.js`, `src/content-tree.js`, `src/identity.js`, `src/collections.js` | 独立 worktree；与 WP-02 **串行**（共享 content-tree.js） |
| WP-02 | RC-10 | Surface eligibility 谓词：noindex/unlisted 从 list/search/sitemap/feeds/llms/JSON-LD 排除（OD-03/OD-C）、og:* 输出、mirror 清理 ::: 容器 | 谓词模块 + 模板层（避开 WP-01 文件；如需 content-tree.js 变更归入 WP-01 串行段） | WP-01 合并后启动 |
| WP-03 | — | （并入 WP-01：declaredId/feed 冲突检测同属 identity 边界，不单设包） | — | — |
| WP-04 | RC-05 | Feed 身份按 ICR-OD-09 Option B 重写（`isPermaLink=false`、稳定 ID、per-locale 区分）+ per-locale 重复 id fatal 检测 | feed 生成模块（独立） | 与 WP-02 并行 |
| WP-05 | RC-04 | 附件 containment（**以 ICR-OD-05 裁决为准**）：(A) build-copy 至 `/posts/<id>/<file>` + 严格 containment + protected 排除；(C) 则实现显式拒绝诊断；legacy gallery per-entry quarantine（OUT-0361） | attachment 管线（新模块） | 依赖 THEB-21 done；实现可与 WP-02/04 并行 |
| WP-06 | RC-08 | Config 诊断：removed-key 命名空间迁移诊断（G-P11-42）、deprecated→WARN、missing-schema→ERROR exit 2 + astro sync 提示 | config schema/诊断模块（独立） | 并行 |
| WP-07 | RC-09 | devPrivatePreview opt-in 两态（P2-NEW-OD-04 已裁决：默认关、显式启用） | dev server/预览模块（独立） | 依赖 WP-10 打包顺序（不含代码依赖） |
| WP-08 | RC-07 | 运行时导航，**以 ICR-OD-10 裁决为准**：(a) Swup+guards / (b) ClientRouter+adapter / (c) 纯 MPA（此时按合同修订重对齐 A-03/A-04 期望，不得静默改期望） | 客户端脚本层（新模块） | 依赖 THEB-23 done |
| WP-09 | RC-01 级联面/RC-02 | Pagefind 集成（多语言索引、CJK 分段）——独立 build hook | search 集成模块（独立） | 并行 |
| WP-10 | RC-06 | Artifact 管线：自 dev `f3f1c085` 重建、打包白名单修正（G-P11-40 files/README）、`publishConfig` 清理（SEC-R11-12）、Q-PKG 再认定 + Owner 重冻结 | 打包脚本（独立） | **串行汇聚点**：WP-01..09 合并后执行 |
| WP-11 | RC-11 | Harness 侧：fail-closed 站点的镜像探针策略（harness/证据层，不改产品行为） | 各 SP evidence harness 目录 | 与 WP-10 并行 |
| WP-12 | RC-12 | 权威记录修正：#15/Q-SP fixture-spec digest 引用改为 `9d8975bf…`（blob 实值）；移除/补齐 `shared-poc-protocol.md §6` 引用；related 探针入合同或正式标注 HARNESS_INFERRED；A/B/C/D→机制绑定随 ICR-OD-10 冻结 | 文档/权威记录（Owner #15 + Integrator） | 立即（无代码） |
| WP-13 | RC-13 | 冻结数值性能预算（或显式声明"记录不判定"）+ 扩展 OUT-0399 runtime 探针覆盖 | 合同/预算文档 | Owner 参与 |

## 2. 共享文件冲突与必要串行步骤

1. `src/content-tree.js`：WP-01（reserved 检查/空 term）与 WP-02（谓词）都触及 → **WP-01 先行合并，WP-02 起点为 WP-01 的 head**。
2. `src/identity.js` / `src/collections.js`：WP-01 独占（WP-03 已并入）。
3. 打包/发布脚本：WP-10 独占，位于串行汇聚点。
4. 其余 WP（04/05/06/07/08/09/11/13）文件边界互斥，可全并行。

## 3. 新候选版本策略与资格验收

- `poc.7`：WP-01/02/04/05/06/07/09/10 全量 + AUTH-08 修复面（自 dev 重建）。
- `poc.8`（仅 SP-08 需要时）：poc.7 基础上按 C2 角色重打包（upgrade/rollback 路径专用，SP-08 独占）。
- 资格验收：沿用 Q-PKG 流程（freeze digest + SHA256SUMS + tarball 清单核对 + tarball 内模块存在性检查，含 safe-path/env-boundary）。重冻结前 Owner 确认版本号与用途映射（等价原 AUTH-03/04 边界）。
- 禁止：把 poc.1–4 当候选；对旧候选重跑并宣布通过。

## 4. Gate 重跑与证据复用

**必须重跑（候选是被测变量，结果不可复用）**：SP-01、SP-03、SP-04、SP-05、SP-06、SP-07-BASE、SP-08、SP-11、SP-12 的全部 binding 行；SP-02/SP-09/SP-10 证据任务的 FAIL 行与受级联影响的 NOT_VERIFIED 行。

**可复用（有效性依据：输入未被重测变量改变）**：
- Q-FIXTURE / Q-SP v7 / Q-PKG 冻结本体与 digest（复用条件：Owner 重冻结只新增版本，不改旧值）。
- 各 SP evidence 分支中的 **harness 脚本与负控设计**（复用条件：脚本对 dist 的检查逻辑与冻结 register 行映射不变）。
- 诊断性（non-binding）机制面结论（如 SP-07 L1/L2/L3 确定性机制、WP-01 派生探针显示 base-prefix/default-ja 机制本身 PASS）——仅作机制信任，不替代 binding 判定。
- SP-01 的 Canary 编排结论（编排能力与候选无关）。

**复用无效（禁止）**：任何 binding outcome 判定值、EVIDENCE/GATE 验收结论、NOT_VERIFIED 行的"顺带通过"推断。

## 5. Finding → Remediation → Regression Gate 映射

见 `regression-coverage-matrix.tsv`（逐 Finding 列出重跑 Gate、复用证据与复用有效性依据）。

## 6. 触发链（什么先发生）

1. Owner 对 ICR-OD-05（THEB-21）、ICR-OD-10（THEB-23）裁决 + 授权新候选（poc.7/poc.8）。
2. WP-12 记录修正立即执行（无代码）。
3. WP-01 → WP-02 串行；WP-04/05/06/07/09 并行；THEB-23 裁决后 WP-08。
4. WP-10 重建 + Q-PKG 再认定 + Owner 重冻结。
5. 新候选重跑 Wave B：SP-01..SP-08、SP-11、SP-12（binding 全量）。
6. SP-07-BASE GATE 通过后自动释放 SP-07-INCR（E060，禁绕过）→ THEB-22 Brief → ICR-OD-08 裁决。
7. 三个最终 Gate（THEB-6/15/17）按各自 OD 裁决后执行 → THEB-24 FINAL-CONFIRM-COMBINE。
