# 最终架构共识与实施前确认

日期：2026-12-04（UTC+8）。状态：**ARCHITECTURE_CONSENSUS_REACHED / IMPLEMENTATION_PENDING / NO_NEW_EXECUTION_AUTHORIZATION**。

## 1. 本轮性质与 Owner 认可

Owner 在阅读 ChatGPT 对 Neon 最终报告的完整复核、六项推荐决策及实施注意事项后回复：

> 我认可了，但是我觉得你还需要给 neon 看一次，so do it

本记录确认 Owner 认可当前架构方向及推荐取舍，并要求 Neon 再作一次实施前确认。**不将该回复扩张解释为已授权关闭 PR、修改凭据、修改运行配置、清理主机、启动新 Run、签署正式 N7 勘误、释放 W1 或合并 PR。** 这些仍需明确的操作范围和相应授权。此次不再要求完整架构审计，不要求重复历史取证，不追求消除所有理论风险。

固定输入：
- [Neon 最终报告](https://github.com/Skyline-Gazer/Suntory/blob/57267545ccde2abac77c8e78e00016101c59115b/docs/reports/2026-12-04-neon-owner-premise-reconciliation/00_Design_Premise_Reconciliation.md)（398 行，已完整回读，Compare：+398/-0，单文件）。
- [Owner D1–D5 原始讨论](https://github.com/Skyline-Gazer/Suntory/blob/c558ad64c4fb44f76965485150f7b14f2360bee7/docs/reports/2026-12-04-neon-audit-counterreview/04_Owner_Discussion_and_Design_Premise.md)。
- [Round 2 答辩](https://github.com/Skyline-Gazer/Suntory/blob/9433e49a6b39814d749ad7f43eff41c88d8f301a/docs/reports/2026-12-04-neon-independent-audit-rebuttal-r2/00_Rebuttal_Round2.md)。
- [PR #46：强制工程规范](https://github.com/Skyline-Gazer/Suntory/pull/46)，固定候选 [AGENTS.md](https://github.com/Skyline-Gazer/Suntory/blob/5ba6536b2575ad63642ae9fc0573751914fd08b8/AGENTS.md) 与 [N7 Case Study](https://github.com/Skyline-Gazer/Suntory/blob/5ba6536b2575ad63642ae9fc0573751914fd08b8/docs/case-studies/n7-requirement-driven-architecture.md)。PR 尚未合并，不宣称规则已被所有运行中的 Agent 加载。
- [冻结治理合同](https://github.com/Skyline-Gazer/Suntory/blob/84e06ad5cce7da3546ef87e1f64fccbf1e654ebe/docs/analysis/2026-12-02-round2-neon-planning-closeout/05-governance-and-recovery-contracts.md)、[冻结任务规格](https://github.com/Skyline-Gazer/Suntory/blob/84e06ad5cce7da3546ef87e1f64fccbf1e654ebe/docs/analysis/2026-12-02-round2-neon-planning-closeout/03-corrected-work-package-specifications.md)、[冻结任务依赖图](https://github.com/Skyline-Gazer/Suntory/blob/84e06ad5cce7da3546ef87e1f64fccbf1e654ebe/docs/analysis/2026-12-02-round2-neon-planning-closeout/02-corrected-execution-dag.json)。

## 2. 不再重新争论的共识

Suntory 继续作为真实产品与多 Agent 工程实践项目。采用 H1（轻量自动编排 + Owner 授权正式代码交付），保留正常开发、独立复审、反馈归集、修复回转；取消默认跨执行者自动接管，允许局部失败与阻塞，资源及真实前置条件满足的独立工作继续。Owner 决定异常重新指派、额外消费及全局止损；不新增专门仲裁 Agent（Witness）。真正需要重新指派时，先证实旧执行者已停止或其成果和权限已有效隔离，否则局部停住。保留独立候选分支、精确提交版本、唯一责任方、独立复审、受控正式交付与历史证据。移除或延期旧 N7 租约、共享可变文件锁、独立权威账本、两阶段授权绑定和自动代次管理的方向获认可，正式合同仍待勘误。

强制工程纪律：需求精准、任务拆分无冲突、术语精准无歧义且采用行业通用定义（项目代号首次出现必须解释）、行为改变采用测试驱动开发（TDD，先证明缺失行为的测试失败，再实现通过，最后在保持行为正确的前提下重构）。禁止把设计假设当需求，禁止让维护者自行解码内部术语。独立复审核对需求、测试、实际成果；非代码任务使用适当真实验收，不制造虚假测试失败。不要新增重型流程来满足这些原则。

暂停 Multica 内 agy 路线（建议，未执行），保留独立 Neon；根因未定。尊重模型服务安全策略；策略拒绝停止并报告，不静默切换或绕过；模型资格按实际角色、范围、路由和证据决定，不从两次拒绝推断整个模型家族永久不适合关键任务。少量原生 Skill 可嵌入真实工作包作非阻塞行为指导；Squad 留待首个工作包基线之后小范围对照，暂不建设新 Project、完整七套 Skill、Webhook Bridge 或通用调度基础设施。

## 3. 六项最终决策的认可方向及实施边界

| 决策 | 认可的推荐方向 | 仍需在实施计划中明确的边界 |
|---|---|---|
| OD-FINAL-01 | A：停止旧 LOCKFIX 路线，关闭归档 PR #45，保留历史证据及有价值资产 | 核验最新 PR 状态、头提交与保全清单；不追加旧路线复审，不合并、不删除历史分支。THEB-48 不启动。 |
| OD-FINAL-02 | A：批准最小 N7 勘误方向与 H1 方案 | 给出精确、可签署的勘误内容；核验真实主机/仓库权限隔离、受控交付和适用的正负对照。不得把设计认可当成验证已通过。 |
| OD-FINAL-03 | A：暂停 agy、修正 OMP 静默切换、按风险安排独立复审 | 核验严格配置实际生效、模型身份、额度和授权范围；保留 N5 独立复审合同。策略拒绝按合规路径处理，不绕过。 |
| OD-FINAL-04 | A：修正重复触发，轻量自动回转，1–2 个最小 Skill | 串行协调只是一项减并发措施；验证原生交接、真实事件来源、重复动作保护与阻塞边界；Skill 不是权限门禁。 |
| OD-FINAL-05 | A：先明确凭据隔离及清理对象，再分项执行 | 当前没有批准具体账号、App、Token、Ruleset、主机迁移或进程/目录清理操作。必须提出可回退的具体方案和只读归属清单，清理与产品准入按实际资源情况解耦。 |
| OD-FINAL-06 | A：前置条件满足后，首批并行 THEB-40 与 THEB-42 | 保留冻结工作包范围、实际依赖、候选谱系、TDD 与独立复审要求；不立即启动任务。W0 历史核销独立进行，活跃协调路由未迁移前不得归档。 |

六项认可方向不是六项已完成的操作。正式开工须另行批准并满足现行或正式修订后的门禁。

## 4. 最后技术修正（仅需针对性确认）

### F1 — Git 正式交付语义与真实权限
Neon §3.4 的 `git push --ff-only` 不存在；不应将 `git push --force-with-lease` 当作快进限制，它可以允许非快进更新，与现行禁止强推的纪律存在冲突。优先采用受保护 PR 合并、固定合并方式、经复审的候选完整 SHA（Git 提交标识）与实际接受提交的映射。若确需直接更新，必须有正确的祖先关系校验、服务端拒绝非快进、实际预期旧版本检查及受控单写者，不能绕过 PR 规则或擅自强推。先读目标再合并不等于原子比较并更新（CAS）；明确串行正式交付的假设与剩余风险。禁止在生产受保护分支做负向权限测试。验证独立非管理员主体确实无法直接写正式分支、合并或改变规则，无法从宿主取得 Owner 凭据；独立身份、配置路径和 GitHub App 名称不是隔离证明。Fork 方案还应验证跨仓 PR、CI 权限和安全限制确实适用。不要先创建新 App，再为它寻找必要性。

### F2 — 串行协调与幂等处理
Neon §4.4 的 Integrator 并发数改为 1、终态通知不额外 @mention、派发前检查活跃 Run 是合理最小方案，但无法仅凭配置证明跨进程、重复事件、崩溃重启与“检查后派发”没有竞态。说明平台真实串行语义、固定工作流处理器和其他触发入口如何配合；优先复用现有状态与 Run ID，重复通知不得触发第二个有效执行动作。仅需要针对已观察的重复事件及安全边界的最小验证；无法安全确认时局部阻塞，不新建锁、调度器或账本。

### F3 — PR 反馈的真实覆盖边界
当前报告证据表明 `--until-pr checks` 可用于一次性检查完成唤醒；未证明存在原生 PR 评论事件，也未证明所有 Bot 评论在 CI 结束前出现。将一次收割、最多一次延迟检查（若原生能力支持）及正式交付前完整核验区分开。不得宣称合并前核验消除了最后时刻的竞态；明确迟到的阻塞性发现如何在合并前退回修复，合并后阻塞真正受影响的下游、报告并启动合规修复。不得要求 Owner 日常逐条搬运评论。核对哪些 CI/Bot 是必须项、何谓完整且对应该 SHA 的独立验收。

### F4 — 局部修复失败与根因调查
“同一根因连续两次修复失败”是拟议的局部停止阈值，不是已验证的普遍最佳值；应区别同一验收项/错误签名与实际已确认根因。停止盲目重复修复；在既有授权和资源边界内保留按需根因调查（RCA，Root Cause Analysis）能力，可以由既有角色承担，调查不是未经批准更换 Builder。无法自主解决、需要改变范围/责任/消费时才升级 Owner。额度、认证或策略拒绝不进入盲目重试。普通可诊断的 Runtime 异常与已知 agy 故障应区分，按安全条件处理。全局实验不设自动终止阈值。

### F5 — Owner 权威与技术复审资格
Owner 能授权、拒绝、作例外裁决，但这不等于其天然具有每个安全关键任务的技术复审能力。N5（独立复审合同）仍生效；不能将 Owner 审批、内部 subagent、模型标签、Bot APPROVED 或自报 PASS 代替有效独立技术证据。若无符合要求的复审路线，受影响任务保持阻塞，其他合格任务继续。Neon 不能独自验证自身 H1 设计；模型/网关安全策略拒绝不得通过模型切换、改写或路由规避。现有本机取证是 Neon 提供的一手报告，ChatGPT 未独立访问宿主重放。

### F6 — 精确需求、TDD 及规范实际加载
PR #46 的 AGENTS.md 在 dev 派生的独立分支，W1 候选基线是 921d3ec18709e9ecc53c74bd5ee7469ee08a3baa，不是 dev。核对候选分支中是否存在并实际读取新版规范；提议以固定版本引用、角色 Skill 或任务简报方式注入经批准的规则，避免把 dev 或无关文档整体合入候选谱系。PR #46 仍待复审及合并；不得声称已生效，不绕过审批。基于冻结规格复核 THEB-40 与 THEB-42 的需求到测试映射、范围、共享接口、测试数据与实际依赖。对未明确的 URN 规范化、ID 碰撞、隐式标签语义、Pagefind 排除行为等，以原需求为准，不能自行补充行为；遇到矛盾先报告并澄清。两份 TDD 示例是设计候选，不是 RED/GREEN 已实跑。首批开工前应证明两包不冲突（不仅文件不重叠），明确 W2 集成真实依赖。按风险保留独立负向测试和既定质量门禁，不要求每个普通包另建独立测试平台。

## 5. Neon 最终确认任务

只需回复 F1–F6：ACCEPT / REVISED / OBJECT_WITH_EVIDENCE / NOT_VERIFIED。若某项意见已被原报告正确涵盖，引用原段落，不重复研究。只对确实阻止安全实施的差异提出反对，按“问题 → 证据 → 最小修正 → 是否阻塞哪个步骤”表达。无需再发起全面架构审计。

同时交付一份可执行但尚未授权的实施清单（不要求实际执行）：
- 最小正式 N7 勘误文字及保留的安全要求；明确作用范围、旧冻结合同中哪些条款被替代，何时生效，不误放行 W1。
- 具体的 H1 候选交付与权限验证路径（首选最小可行方案及必要 Owner 操作），明确哪些准备可以并行、哪些验证是写入准入或正式交付前置。
- 原生回转修正和最小验证、模型资格核对、两个工作包的需求/冲突预检与 TDD 验收，以及 AGENTS.md 实际加载方案。
- 分阶段区分：只读准备、需要 Owner 批准的环境/权限变更、最小验证、独立验收、实际 W1 开工授权。禁止把这些打包成一次不可审查的大操作。
- 列出准确、最小的 Owner 后续操作与必须满足的检查点；每项使用行业通用术语，先解释项目内部编号。保留已验证/未验证/建议的证据区分。

最终仅输出 `IMPLEMENTATION_PLAN_READY_FOR_OWNER_AUTHORIZATION` 或 `TARGETED_BLOCKER_REMAINS`，后者列出具体阻塞和最小解决路径。前者仍不等于实施已经通过、任务获释放。

本轮在直接 Neon 会话中进行；不通过 Multica 派发。禁止修改产品代码、冻结合同、现有 PR/Issue/Ruleset、Multica/OMP/Runtime 配置、权限或安全策略；禁止清理、重新启动 agy、新模型资格测试、额外付费、合并或释放任务。仅允许独立讨论报告写入独立分支；原 Neon 报告和现有分支保持不变。以简体中文回复。无需重复原报告或另外建设治理平台。
