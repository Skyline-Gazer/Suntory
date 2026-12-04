# Suntory × Multica：工程交付体系 V3 完整审核报告

**版本：** Review v1.1 · 2026-12-04（全文时间 UTC+08:00）  
**用途：** 第三方技术审核、Owner 复核与后续实施的统一入口  
**状态：** 已批准并冻结治理目标、架构基线与有限接管边界；实现可行性尚未验证；执行 HOLD。本文档集不是实施完成证明。  
**审核状态：** Request Changes → 修订待复审；并非外部审计通过。

## 摘要：产品、阻塞与为何仍考虑 V3

Suntory 是从 Astro 主题 Firefly 重建的独立产品，目标是内容优先、站点自有内容/配置/媒体、可升级回滚的单一 npm 主题包。W0 是开发工具链、性能基准及恢复机制等工程准备；W1 是首批真正产品实现（配置/诊断、分类与标识、公开内容与 Feed、Pagefind 搜索索引、附件安全）；W2/W3 负责集成和后续验收。W0 已按历史范围验收，但启动产品开发的 L2 授权附带一项尚未通过的硬前置：并发检查点修复（LOCKFIX，THEB-38）。

LOCKFIX 不是主题功能，而是保证多个 Agent 或接管进程不会同时覆盖工程检查点、旧执行者不能继续写入或晋升候选提交、失败后能正确判断写入是否已提交的工具链修复。N7 是冻结治理合同中的接管隔离与候选晋升机制：由独立协调者授予当前工作包、执行者 Run、唯一租约、有限递增代次（epoch）及尝试分支；唯一指定晋升者核验真实 Git refs、已审查的提交及预期旧目标 SHA，再以 CAS（compare-and-swap，目标未变化才更新）晋升。候选自身不能授予自己权限。原所有权域仅允许 epoch 1–3，已耗尽；不能因没有活跃任务而推定旧租约已撤销。

此前采用 Multica 是为减少人工 Prompt 转发、并行工作分配、状态同步与失败接管成本；GitHub 保存产品合同、代码、PR 和验收证据，模型与 Harness 仅为执行资源。真实运行已证明任务分配、Worktree、部分自动交接、跨 Runtime 接管、Composer 实现以及独立审查发现缺陷，但尚未证明端到端产品交付的可靠性。当前 V2 既发生编排停滞，也出现局部测试全绿而真实技术验收失败；两者不能用同一个根因解释。

V3 的价值假设是把这次失败转化为可复用的工程能力，减少后续 Suntory 及其他项目的人工协调和重复验证成本，而非这个 npm 包必须使用多 Agent。**人工协调 + 单一受控 Builder + 独立验收，是完全合理的比较方案和降级路径。** 只有在有限的真实工作包上证明安全交付、且协调代价值得承担，V3 才值得继续采用；不能让治理体系研究成为产品交付的永久前置。

## 两类失败及对应的可验证机制

| 失败类别 | 已有证据与归因边界 | V3 机制及如何证伪 |
|---|---|---|
| 控制面/编排 | 全局 Canary 串行化、软信息依赖被当硬前置、Wakeup（任务唤醒）缺失/重复、旧 Workflow Step 绑定、协调容量争用；部分仅为症状，精确根因未全部确认。Antigravity 命令行执行器 agy 多次 exit 2，内部触发点仍 ROOT_CAUSE_UNDETERMINED，不能归咎于模型推理质量。 | 合同驱动的独立交付 Lane；硬依赖凭实际验收证据释放，软依赖不阻塞；每次转换唯一派发路径，按工作包/所有权域/阶段/提交 SHA 核对事件与实际 Run receipt，去重并核验 Step；保留协调容量，失败限界恢复。用真实交接、重复/遗漏事件、局部故障时无关 Lane 继续运行的证据验证；未证明原生支持则不声称已实现，不自动引入第二套调度器。 |
| 工程验收失效 | R6 独立 clean checkout 同样通过 44/44 自测、5/5 parity、34/34 hash，仍发现 3 P1 + 2 P2：候选自授权/错误 ref 与 pin 可晋升、无效已有状态可写入、已提交写入误报拒绝，以及持久化与文件权限/符号链接问题。已确认是验收覆盖与权威边界不足；不等于所有测试无效，也不是没有独立 Reviewer。 | 独立预期所有权、先证伪旧基线、真实 CLI 负控、准确提交绑定、独立重跑和实际集成结果验证；N7 权威外置、旧路径撤销和单一晋升者 CAS。以真实拒绝结果、磁盘状态和 Git ref 不变等可观察结果检验，不以角色数量、Skill 安装或 CI 绿灯作为证明。 |

### V3 与 V2 Reviewer 的本质区别

V2 已有独立 Reviewer，且 R6 正是独立审查阻止了错误验收；问题是缺少足够早、独立控制且覆盖真实入口的验收约束。V3 不靠再加一个 Reviewer，而是改变验收证据的产生方式和所有权：

1. **独立预期先于实现。** 对安全、数据完整性和反复失败的 LOCKFIX，独立 Reviewer/合格 Architect 先固定合同、基线 SHA、可执行 Acceptance Deck（验收案例及预期）与正负控制；在 R6 失败基线上重现目标反例，在已接受工具链基线上保留必要回归。Builder 可增加案例，不能单方面削弱独立预期或删负控。
2. **实际入口而非自测替代。** 用两个实际写入入口验证 null/malformed/missing lease 拒绝；用真实 CLI 验证错误/不存在的 ref、错误 fix pin、旧租约/旧 Run 均不能晋升，且目标 ref 不变；注入 close/fsync 故障，核对磁盘真实状态、提交/持久化/释放语义；验证权限、符号链接边界及合法 grant 的正例。
3. **独立验收绑定真实交付物。** Reviewer 在干净环境重跑并对准确候选 SHA 给出结论；变更使受影响证据失效。整合两个修复 Lane 后再验实际组合结果；经授权的唯一晋升者检查真实 refs 和 CAS。Git/CI/权限与实际状态检查落实能确定性强制的约束，未验证的强制能力不算通过。P1 不可被其他测试分数抵消，UNKNOWN 不是 PASS。独立案例无法复现或门禁无法落实时，明确阻塞，不以更多流程替代证据。

因此可证伪的预期是：R6 的五个已知残余分别有可重复的负例或可信静态/形式证明；旧候选不能借原路径晋升；新候选修复目标反例、保留既有回归并通过实际集成验收。此处是设计要求，不是已执行的测试结果，也不能保证消除未知缺陷。[06：失败证据](06_LOCKFIX_Forensics.md) · [09：验收 Deck](09_Quality_Architecture.md) · [13：接管约束](13_Cutover_and_Implementation.md)。

### 角色与学习来源

V3 采用合同驱动 Lane Delivery：Steward 负责准入、例外与状态协调，Builder 负责完整交付单元，Reviewer 独立验收；Architect、Integrator 按风险与共享合同需要介入，不强制五角色串行。PyBot/Legion 提供交付单元、统一质量标准、Baseline/Candidate 比较、真实集成、Review First 等参考；pstack 提供经裁剪的实证修复、独立审查和项目 Verification Skill（实际执行取证方法）。Multica 原生 Skill Binding/Squad/Workflow 是首选执行方式，Skill 是行为指导而非权限边界。项目自身 N7 与独立测试先行是适配要求，不能归称为上游已有能力。

## 核心事实与净产出

以下为原报告 2026-12-04 14:27 的证据快照（状态读回 14:18）；运行起止另于 15:04 回读历史 37 条记录补齐。均为 UTC+08:00，不宣称快照永久有效。

| 项目 | 事实 |
|---|---|
| 产品仓库 | [Skyline-Gazer/Suntory](https://github.com/Skyline-Gazer/Suntory)；main 历史基线 9df2a1a2；dev 实读 f3f1c085 |
| 冻结规划 | 84e06ad5；W0 已验收，L2 条件授权仍受 LOCKFIX 硬前置约束 |
| Multica 看板 | 返回页 44 项：15 done / 16 todo / 4 backlog / 8 blocked / 1 in_review；页统计不是全局保证 |
| 当前关键路径 | THEB-38 blocked，无 active task（14:18）；[PR #43](https://github.com/Skyline-Gazer/Suntory/pull/43) open/unmerged，HEAD e7a92142，base b4051d41（工具链基线，非直接 dev）；W1 THEB-39–43、W2 44、W3 45 均 todo |
| LOCKFIX 耗时 | 历史返回最早 Run start 12-03 15:21:02，最后 Run completion 12-04 11:35:49，跨度 20h14m47s；至 14:27 快照约 23h06m；非累计 CPU/Agent 执行时长，亦非完整项目工期 |
| LOCKFIX 消耗 | 37 terminal runs（29 completed / 7 failed / 1 cancelled），30 metered，7 unreported；input 3,964,139 / output 274,371 / cache-read 46,934,317；费用 UNKNOWN，不能把缓存读取等同于计费 input |
| LOCKFIX 净产出 | 0 个已验收 LOCKFIX 交付、0 个 LOCKFIX PR 合入 dev；#40 被替代，#43 未合入且技术验收失败；已有候选代码、回归及失败证据，不等于零研究产出；W1 未开始，cost per accepted LOCKFIX 未定义 |
| V3 | 三核心角色、混合质量体系、Lane 准入/交接、原生角色 Skill 注入、资源原则及单一有界后继方案已批准（OD-01 B、OD-02–04 C、OD-05 原则、OD-06 C）；未部署、未创建后继 WP、未发布新 Run |
| 执行权威 | [Owner HOLD](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7403354825)；下一步须明确恢复，本文仅文档交付 |

来源：[R6 技术证据 #29](https://github.com/Skyline-Gazer/Suntory/issues/29#issuecomment-7400374975)、[计量 #31](https://github.com/Skyline-Gazer/Suntory/issues/31#issuecomment-7400374363)、Multica THEB-38 历史 Run 读回（12-04 15:04）、[最终冻结基线 #42](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7403355720)。

## 冻结边界、退出条件与产品优先

**冻结的是**治理目标、角色职责、质量合同与独立验收原则、原生优先、有限接管规则和产品合同；**没有冻结或证明**具体配置、模型/配额/并发资格、Skill 实际应用、事件与 Step 语义、独立 grant 的平台可实现性、旧路径撤销结果、CI/权限实际强制及真实交付效果。前置验证失败时，停止受影响的派发/写入，保留证据、关闭仅 pilot 的绑定/路由；不得绕过合同。若最小原生兼容调整仍不能实现核心假设，提交影响范围、反例和替代方案，由 Owner 明确批准局部解冻或撤销 V3 实施；不默认全盘重开，也不恢复已耗尽的旧 writer。

**已批准的硬止损：** 原 LOCKFIX 所有权域 terminal-blocked/read-only，只允许一个明确批准的独立后继 WP；它有独立的 1–3 代次上限和新租约，不能重置旧计数、发 epoch 4 或自动产生下一代。实际写入前必须证明独立 N7 权威、旧晋升路径失效、真实原生能力及合格资源；无法证明则不写。后继域耗尽即 terminal-blocked，不得自动继续。所有产品安全与独立验收门禁保持。

**新增建议（待 Owner 裁决，不是已冻结授权）：** 对唯一后继试点，自明确恢复起（含准备）最多 24 小时自然时间或 20 次相关终态 Run，先到者停止新增派发并提交证据；共享前提两次修复仍失败即暂停该类修复并调查前提，不盲重试。若出现越权/重复 writer、无法建立独立验收、实际晋升边界不成立、预算耗尽仍未验收，立即停止对应试点；到期在途操作安全收尾或按权限停止，不盲中断原子写入。若唯一后继 WP 最终失败，不自动设计 V4 或生成另一个 WP；提交人工协调 + 单一受控 Builder + 独立 Reviewer 的降级方案供 Owner 裁决，沿用原安全合同和唯一写入/晋升约束。若旧权威无法撤销，人工模式也不得写入，须由 Owner 单独裁决安全恢复。24h/20 Runs 是建议试点上限，不是平台保证或已测最优值，不增加未批准支出；不得把预算当成降低验收标准的理由。

真实 LOCKFIX 接管验收后才按冻结合同释放 W1；W1 的真实已验收产品增量是 V3 扩大采用的证据，而不是新增产品开发前置门禁。记录 time-to-acceptance、人工协调次数、重复派发、返工、计量覆盖和每个已验收交付成本，与历史 V2 和可行的人工模式对比；没有可比人工基线就明确缺失，不宣称 V3 节省成本。完整 Benchmark 与通用编排研究仍延期（#31/#41），不占产品关键路径。

## 审核结论（供审核者挑战，不是外部审计通过）

V2 当前证据不支持作为长期默认流程；V3 是有边界、可失败、可退出的设计假设，并非已经证明优于人工交付的方案。第三方应重点挑战：独立 N7 权威是否实际可强制，R6 反例是否能被独立且真实的门禁捕获，原生交接是否可靠，投入能否换来真实产品增量。不得把运行次数、流程完成、局部测试、工具调用或模型评分当成有效交付。执行仍 HOLD。

## 推荐阅读路径

- **快速技术审核：** 00 → [06](06_LOCKFIX_Forensics.md) → [09](09_Quality_Architecture.md) → [13](13_Cutover_and_Implementation.md)：问题、负例、强制机制与退出边界。
- **架构/可行性核查：** [08](08_V3_Architecture.md) → [10](10_Role_Skills.md) → [11](11_Multica_Native_Deployment.md) → [14](14_Benchmark_and_Metrics.md)；追查来源用 [15](15_Review_and_References.md)、[16](16_Evidence_Index.md)。
- **背景/扩展按需阅读：** 01–05、07、12；17 是独立待裁决扩展，不属于冻结基线，不阻塞当前试点。

## 分册目录

| 文档 | 独立职责 |
|---|---|
| [01_Suntory_Product.md](01_Suntory_Product.md) | 项目目标、产品架构、现状与冻结范围 |
| [02_Multica_Use_Cases.md](02_Multica_Use_Cases.md) | 应用场景、采用理由、未来边界 |
| [03_Execution_History.md](03_Execution_History.md) | 时间线、V1/V2、实验与里程碑 |
| [04_Multica_Case_Study.md](04_Multica_Case_Study.md) | MC 观察台账、事件、归因与处置 |
| [05_Suntory_Case_Study.md](05_Suntory_Case_Study.md) | 产品与架构案例 |
| [06_LOCKFIX_Forensics.md](06_LOCKFIX_Forensics.md) | R1–R6 证据、失败、agy 与 N7 |
| [07_Prior_Art.md](07_Prior_Art.md) | PyBot、Legion、pstack 原理与取舍 |
| [08_V3_Architecture.md](08_V3_Architecture.md) | V3 角色、平面、Lane、调度与恢复 |
| [09_Quality_Architecture.md](09_Quality_Architecture.md) | Quality Contract、Deck、Verification、专业 Reviewer |
| [10_Role_Skills.md](10_Role_Skills.md) | pstack 逐角色 Trim、依赖、绑定及实际使用证据 |
| [11_Multica_Native_Deployment.md](11_Multica_Native_Deployment.md) | 官方文档、安装能力映射、操作方式及资源配置 |
| [12_Multica_MCP.md](12_Multica_MCP.md) | 网关、部署、认证、REST/MCP 用法及限制 |
| [13_Cutover_and_Implementation.md](13_Cutover_and_Implementation.md) | 冻结 OD-06、实施交付物、验收及回滚 |
| [14_Benchmark_and_Metrics.md](14_Benchmark_and_Metrics.md) | 真实数据、费用不确定性、后期题库 |
| [15_Review_and_References.md](15_Review_and_References.md) | 权威索引、审查清单、开放问题与证据等级 |
| [16_Evidence_Index.md](16_Evidence_Index.md) | 原始 Issue 评论的时间线索引（不复制敏感原始日志） |
| [17_PR_Review_Operations.md](17_PR_Review_Operations.md) | PR Review Steward 新扩展提案；**Out of V3 frozen baseline / Non-blocking**，待裁决 |

每册独立阅读，交叉引用不构成新 Gate。历史批准与当前状态冲突时，以更新的明确 Owner 记录和当前实际证据为准。报告新增文档不改变产品或部署权限。原始冻结合同仍在 [#15](https://github.com/Skyline-Gazer/Suntory/issues/15)；V3 权威索引见 [Final Baseline](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7403355720)。本次修订仅修正摘要及提出待裁决止损预算，不修改冻结合同或其他分册。报告不包含账户私有库存、令牌、服务器路径或未经脱敏的运行日志。
