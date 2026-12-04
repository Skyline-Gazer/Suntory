# Suntory × Multica：工程交付体系 V3 完整审核报告

**版本：** Review v1.2.2 · 2026-12-04（全文时间 UTC+08:00）  
**用途：** 临时第三方技术审核与 Owner 复核的中转入口；非正式当前行为文档，不合入 dev，不纳入 docs/README.md 权威索引。  
**状态：** 已批准并冻结治理目标、架构基线与有限接管边界；实现可行性尚未验证；执行 HOLD。本文档集不是实施完成证明。  
**审核状态：** Request Changes（Challenge 1–7）→ 修订待复审；并非外部审计通过。

## 三分钟审核结论

Suntory 是单一 Astro/npm 主题包，五个真实产品工作包因 PoC 工具链锁修复而未启动。37 次 Run 跨约 20h15m，0 个 LOCKFIX 验收，R4/R5/R6 无稳定收敛；历史 W0 Owner 验收与看板未收口并存。V3 的价值尚未证明，新增角色或 Skill 不足以改变结果。

当前优先挑战的是共享可变 checkpoint 的必要性：保留 N7 安全性质，评估 Git-first 不可变快照或人工单写者是否能等价替代自研锁。V3 真正增量必须是独立预期、受保护验证入口、权限隔离与准确 SHA 晋升门禁的可执行负控。N5 Tier-2 复审路线亦无新合格证据；R6 agy 六次同类失败，Sol 历史窄授权及未验证归因不可当作新试点资格。执行 HOLD 不变；替代方案及预算待裁决。若安全等价或独立资格无法证明，不启动写入；若唯一获准试点失败，不自动立项 V4。

## 摘要：产品、阻塞与为何仍考虑 V3

Suntory 是从 Astro 主题 Firefly 重建的独立产品，目标是内容优先、站点自有内容/配置/媒体、可升级回滚的单一 npm 主题包。W0 是开发工具链、性能基准及恢复机制等工程准备；W1 是首批真正产品实现（配置/诊断、分类与标识、公开内容与 Feed、Pagefind 搜索索引、附件安全）；W2/W3 负责集成和后续验收。W0 的历史证据包已获 Owner 验收，但看板未完整收口（父单 todo、两个 sandbox 未结束）；启动产品开发的 L2 授权附带一项尚未通过的硬前置：并发检查点修复（LOCKFIX，THEB-38）。

LOCKFIX 不是主题功能，而是位于 PoC 工具链 `poc/shared-poc/toolchain/lib/checkpoint.mjs` 等文件中的控制面实现，旨在保证多个 Agent 或接管进程不会同时覆盖工程检查点、旧执行者不能继续写入或晋升候选提交、失败后能正确判断写入是否已提交的工具链修复。N7 是冻结治理合同中的接管隔离与候选晋升机制：由独立协调者授予当前工作包、执行者 Run、唯一租约、有限递增代次（epoch）及尝试分支；唯一指定晋升者核验真实 Git refs、已审查的提交及预期旧目标 SHA，再以 CAS（compare-and-swap，目标未变化才更新）晋升。候选自身不能授予自己权限。原所有权域仅允许 epoch 1–3，已耗尽；不能因没有活跃任务而推定旧租约已撤销。N7 是安全合同，不等于必须永远使用 Node.js/koffi 文件锁或现有 promotion CLI；实现必要性须单独论证。

此前采用 Multica 是为减少人工 Prompt 转发、并行工作分配、状态同步与失败接管成本；GitHub 保存产品合同、代码、PR 和验收证据，模型与 Harness 仅为执行资源。真实运行已证明任务分配、Worktree、部分自动交接、跨 Runtime 接管、Composer 实现以及独立审查发现缺陷，但尚未证明端到端产品交付的可靠性。当前 V2 既发生编排停滞，也出现局部测试全绿而真实技术验收失败；两者不能用同一个根因解释。

V3 的价值假设是把这次失败转化为可复用的工程能力，减少后续 Suntory 及其他项目的人工协调和重复验证成本，而非这个 npm 包必须使用多 Agent。**人工协调 + 单一受控 Builder + 独立验收，是完全合理的比较方案和降级路径。** 只有在有限的真实工作包上证明安全交付、且协调代价值得承担，V3 才值得继续采用；不能让治理体系研究成为产品交付的永久前置。

## 现场账实差异、负收敛与依赖倒置

- **验收与看板不一致。** [Owner 验收 #15/7370783688](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7370783688) 明确接受 THEB-28 的 W0_FINAL_REVIEW_READY、五项准备工作与一项资格记录（含限定条件、N5 历史缺口），并要求协调者 reconcile；不是所有任务 Done 的证明。12-04 15:10（UTC+8）重新实读：THEB-28 todo、THEB-35（BLK-08 sandbox）todo、THEB-37（FAULT-POC takeover sandbox）in_review。标记 STATUS_RECONCILIATION_REQUIRED：逐项对照已接受 SHA、sandbox 证据、遗留动作与状态映射；不能推定三个单均已完成或均技术失败，具体不同步根因未定。历史授权仍有效，现场状态不替代历史验收权威。当前只读，不改状态，不重启 W0。
- **有限 PASS 不是整体 PASS。** 12-03 22:06 Sol 在 67a34d44 报 REVIEW_PASS，随后 Integrator 确认 stale unlink 与 grace 偷活锁两个竞态并维持 HOLD（Multica 评论 01a23c4b-cd81）。12-03 23:18:37，R3 Sol 在 cc0afa41 的 clean clone 报 PASS（33/33、5/5、manifest、特定 D1/D2 及 N7 probes），但已披露 unlink inode 窗口、超出冻结 epoch 域等风险，未释放 W1；R4 确认更深缺陷。R3 PASS 不能外推为最终验收，也不能抹去当时有效发现。R4→R5→R6 协调记录为 7→3→5（R5 2 P1+1 P2，R6 3 P1+2 P2）；R4 的 Sol 正式 verdict 单列 4 项，7 是协调跟踪口径，不是同口径统计趋势。真实局部修复存在，但无稳定收敛证据，N7 关键反例持续出现。
- **优先级与依赖倒置。** THEB-38 直接阻塞五项 W1 产品功能，继而阻塞 W2/W3。R5/R6 指令两次明写 “Priority: Suntory product delivery.”（12-04 09:03:29、11:19:57）；结果仍是 37 次终态 Run、约 20h15m、0 个验收 LOCKFIX 和 0 个 W1 已启动交付。控制面成本反客为主是已观察事实，不只是潜在风险。37 次 Run 跨度实际略超 20 小时。

## 两类失败及对应的可验证机制

| 失败类别 | 已有证据与归因边界 | V3 机制及如何证伪 |
|---|---|---|
| 控制面/编排 | 全局 Canary 串行化、软信息依赖被当硬前置、Wakeup（任务唤醒）缺失/重复、旧 Workflow Step 绑定、协调容量争用；部分仅为症状，精确根因未全部确认。Antigravity 命令行执行器 agy 多次 exit 2，内部触发点仍 ROOT_CAUSE_UNDETERMINED，不能归咎于模型推理质量。 | 合同驱动的独立交付 Lane；硬依赖凭实际验收证据释放，软依赖不阻塞；每次转换唯一派发路径，按工作包/所有权域/阶段/提交 SHA 核对事件与实际 Run receipt，去重并核验 Step；保留协调容量，失败限界恢复。用真实交接、重复/遗漏事件、局部故障时无关 Lane 继续运行的证据验证；未证明原生支持则不声称已实现，不自动引入第二套调度器。 |
| 工程验收失效 | R6 独立 clean checkout 同样通过 44/44 自测、5/5 parity、34/34 hash，仍发现 3 P1 + 2 P2：候选自授权/错误 ref 与 pin 可晋升、无效已有状态可写入、已提交写入误报拒绝，以及持久化与文件权限/符号链接问题。已确认是验收覆盖与权威边界不足；不等于所有测试无效，也不是没有独立 Reviewer。 | 独立预期所有权、先证伪旧基线、真实 CLI 负控、准确提交绑定、独立重跑和实际集成结果验证；N7 权威外置、旧路径撤销和单一晋升者 CAS。以真实拒绝结果、磁盘状态和 Git ref 不变等可观察结果检验，不以角色数量、Skill 安装或 CI 绿灯作为证明。 |

## Challenge 5：先挑战锁机制本身，而不是默认继续修锁

冻结 N7 原因见 [原始治理合同 §6](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/84e06ad5cce7da3546ef87e1f64fccbf1e654ebe/docs/analysis/2026-12-02-round2-neon-planning-closeout/05-governance-and-recovery-contracts.md)：平台取消并非同步确认，失联旧 writer 可返回；不能仅凭 active-task 为空或读取 Git ref 证明安全。合同要求隔离 attempt branch、独立授权、唯一晋升者、拒绝旧评论/状态转换、有限恢复，并没有证明共享可变本地 checkpoint 是唯一实现。单机 DevBox 仍可能有多个进程、共享凭据、迟到事件和 reconnect，worktree 本身不是访问控制。反之，两套可写入口、用户态文件锁、原生 flock binding、元数据原子性和自研 promoter 已产生实际成本与风险。

| 路径 | 取舍与证伪条件 |
|---|---|
| A：按已冻结 OD-06 C 修复原工具链 | 保留现有消费者和语义；已知反例可回归，但共享可变状态、文件系统故障与自授权边界仍须证明。仅为已批准且 HOLD 的方案，不等于应当继续。 |
| B：Git-first / immutable checkpoint（**推荐重新裁决，未批准**） | 每次尝试单独 worktree/branch；checkpoint 随提交生成不可变快照，不再让多个执行者修改同一状态文件；独立授权记录与唯一晋升者隔离于候选 writer，受保护 canonical refs、准确 SHA、CAS 和独立验收，拒绝过期 receipt/评论；可从已核验 checkpoint 恢复。先查 writer/reader/消费者、实际凭据与 ruleset，证明无绕过路径；旧共享写路径应可撤销或迁移，不能只删文件或让候选自签。 |
| C：人工串行协调 + 单一受控 Builder + 独立 Reviewer | 最少调度复杂度，暂停自动接管；仍需证明旧 writer/规则失效、唯一受控凭据和目标 ref 安全、独立验收与恢复记录。不是直接删 blocker 或降低 N5/N7。 |

建议先利用现有证据做一次限界的只读必要性审查（建议上限 2 小时、不得新增实现 Run；待 Owner 裁决，可由人直接审核），回答：W1 是否真的调用共享 checkpoint writer、哪些是治理依赖而非产品代码依赖、能否撤销/替换两个写入口、Git/权限是否实际阻止旧 writer、替代方案是否保持恢复与证据语义。若不能证明安全等价，不删除现有门禁；若能证明，优先提交最小治理 erratum 和依赖替换证据，而不是继续修复不再必要的 PoC 锁。替代方案须通过 stale writer/错误 ref/错误 pin/迟到事件/恢复等价性负控；不再有的共享写入口应证明不可达，而非继续要求废弃 API 通过测试。B/C 均不在当前执行授权内；Owner 未裁决前维持 HOLD。既有冻结方案的两条 LOCKFIX lane 不因本报告自动改动。试点不应变成新基础设施项目。

### Challenge 6：R6 已有机制与 V3 的真实增量

R6 已有独占 Integrator 派发、准确 HEAD/trailer 核验、独立 Sol clean checkout、机制级不变量/失败矩阵、一次修复与有界 fallback（Multica 01a23f12-ab76、GitHub #43 R6 brief）；这些不是 V3 创新。R6 Integrator 甚至在派发前标出旧 owner/lease 冲突，却交 Reviewer 裁决，真实 CLI 仍可自授权。独立 Reviewer 阻止了错误验收，但没有消除实现前的权威缺口。V3 的增量必须是改变测试/权威资产的所有权和执行约束，而非强化 Prompt：

1. **独立预期先于实现。** 对安全、数据完整性和反复失败的 LOCKFIX，独立 Reviewer/合格 Architect 先固定合同、基线 SHA、可执行 Acceptance Deck（验收案例及预期）与正负控制；在 R6 失败基线上重现目标反例，在已接受工具链基线上保留必要回归。Builder 可增加案例，不能单方面削弱独立预期或删负控。
2. **实际入口而非自测替代。** 用两个实际写入入口验证 null/malformed/missing lease 拒绝；用真实 CLI 验证错误/不存在的 ref、错误 fix pin、旧租约/旧 Run 均不能晋升，且目标 ref 不变；注入 close/fsync 故障，核对磁盘真实状态、提交/持久化/释放语义；验证权限、符号链接边界及合法 grant 的正例。
3. **独立验收绑定真实交付物。** Reviewer 在干净环境重跑并对准确候选 SHA 给出结论；变更使受影响证据失效。整合两个修复 Lane 后再验实际组合结果；经授权的唯一晋升者检查真实 refs 和 CAS。Git/CI/权限与实际状态检查落实能确定性强制的约束，未验证的强制能力不算通过。P1 不可被其他测试分数抵消，UNKNOWN 不是 PASS。独立案例无法复现或门禁无法落实时，明确阻塞，不以更多流程替代证据。

**必须验证的非 Prompt 强制链（设计具体化，未实施）：** 独立验收资产固定在 Builder 无权改变的 ref/权限域（具体 Git/CI 方案须实测）；可信运行入口加载固定 deck、预期和 verifier，而非候选自行选择的测试脚本；证据绑定 candidate/base/deck digest；候选无权改 required check、伪造成功状态或直接写 canonical ref。指定 promoter 在受控权限域验证独立权威及 exact-head verdict，缺失/过期/目标移动即拒绝。以负控实际证明：候选删改独立测试、伪造 grant/receipt、改 HEAD、直接 push 或旧 writer 晚到，都不能获得验收或晋升；合法候选则可通过。若既有 GitHub/本地凭据无法实现权限隔离，不能把独立 Agent ID、Skill 或 CI 名称冒充强制边界。优先使用既有 Git/CI 能力；不为试点建设第二套控制面。B 路径如获批准，同一性质用替代入口验证。

因此可证伪的预期是：R6 的五个已知残余分别有可重复的负例或可信静态/形式证明；旧候选不能借原路径晋升；新候选修复目标反例、保留既有回归并通过实际集成验收。此处是设计要求，不是已执行的测试结果，也不能保证消除未知缺陷，更不能保证不再出现返工；唯一后继域与待批准预算限制失败成本。[06：失败证据](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/06_LOCKFIX_Forensics.md) · [09：验收 Deck](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/09_Quality_Architecture.md) · [13：接管约束](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/13_Cutover_and_Implementation.md)。

## Challenge 7：N5 关键复审能力是启动硬阻塞

N5 是独立审查资格合同；原始 Tier-2 对模型/provider 独立性与独立证据路径 fail-closed（见冻结治理合同 §4）。12-04 R6 第六次同签名 agy exit 2，11:27:45–11:27:55，未产生技术 verdict/模型用量；当时补丁来源未验证，--version 正常不代表真实运行恢复。R5/R6 Sol 实际完成技术 review 并发现缺陷，但上游路由归因 UNVERIFIED；历史明确授权允许技术判定与归因缺口分开记录，不代表长期资格豁免，更不自动继承到新工作包。R3 曾有 VERIFIED_TERMINAL_USAGE 记录，也不能替代新路线资格。历史 R6 runtime FAIL 不证明现在二进制仍然失败；后续补丁报告须另以真实隔离执行验证，不能覆盖历史。

**当前准入结论：N5_CRITICAL_REVIEW_ROUTE_NOT_QUALIFIED / V3 PRODUCT-WRITE BLOCKED（独立于 LOCKFIX 技术 FAIL）。** 本报告没有新的合格 critical review 通道证据。Owner 明确 resume 后，先验证至少一条符合冻结 N5 的实际路线：有效模型/provider 与作者的独立性、干净证据环境、真实 Run/路由 receipt、授权额度及零超支约束、与 Architect/验收预期作者的职责分离。若别名归因不能验证，不能用配置名或代理自报替代；须验证直接路线或取得明确的适用资格裁决（不降低安全不变量）。Neon 可单独隔离修复但不是唯一允许候选；Sol 历史窄范围授权不是新 WP 的通行证。无合格路线不启动任何需要该 Tier-2 复审的产品写入/验收，不盲重派或追加消费；只读审查仍可在明确授权范围进行。

### 角色与学习来源

V3 采用合同驱动 Lane Delivery：Steward 负责准入、例外与状态协调，Builder 负责完整交付单元，Reviewer 独立验收；Architect、Integrator 按风险与共享合同需要介入，不强制五角色串行。PyBot/Legion 提供交付单元、统一质量标准、Baseline/Candidate 比较、真实集成、Review First 等参考；pstack 提供经裁剪的实证修复、独立审查和项目 Verification Skill（实际执行取证方法）。Multica 原生 Skill Binding/Squad/Workflow 是首选执行方式，Skill 是行为指导而非权限边界。项目自身 N7 与独立测试先行是适配要求，不能归称为上游已有能力。

## 核心事实与净产出

以下为原报告 2026-12-04 14:27 的证据快照（状态读回 14:18）；运行起止另于 15:04 回读历史 37 条记录补齐；15:09–15:10 再读看板与指定父单/sandbox。均为 UTC+08:00，不宣称快照永久有效。

| 项目 | 事实 |
|---|---|
| 产品仓库 | [Skyline-Gazer/Suntory](https://github.com/Skyline-Gazer/Suntory)；main 历史基线 9df2a1a2；dev 实读 f3f1c085 |
| 冻结规划 | 84e06ad5；W0 历史证据范围 Owner accepted / board reconciliation required；L2 仍受 LOCKFIX 硬前置约束 |
| Multica 看板 | 返回页 44 项：15 done / 16 todo / 4 backlog / 8 blocked / 1 in_review；页统计不是全局保证 |
| W0 看板差异 | THEB-28 todo、THEB-35 todo、THEB-37 in_review（15:10）；历史验收不等于现场闭环，原因待核验 |
| 当前关键路径 | THEB-38 blocked，无 active task（14:18）；[PR #43](https://github.com/Skyline-Gazer/Suntory/pull/43) open/unmerged，HEAD e7a92142，base b4051d41（工具链基线，非直接 dev）；W1 THEB-39–43、W2 44、W3 45 均 todo |
| LOCKFIX 耗时 | 历史返回最早 Run start 12-03 15:21:02，最后 Run completion 12-04 11:35:49，跨度 20h14m47s；至 14:27 快照约 23h06m；非累计 CPU/Agent 执行时长，亦非完整项目工期 |
| LOCKFIX 消耗 | 37 terminal runs（29 completed / 7 failed / 1 cancelled），30 metered，7 unreported；input 3,964,139 / output 274,371 / cache-read 46,934,317；费用 UNKNOWN，不能把缓存读取等同于计费 input |
| LOCKFIX 净产出 | 0 个已验收 LOCKFIX 交付、0 个 LOCKFIX PR 合入 dev；#40 被替代，#43 未合入且技术验收失败；已有候选代码、回归及失败证据，不等于零研究产出；W1 未开始，cost per accepted LOCKFIX 未定义 |
| N5 | R6 Neon/agy 第六次启动失败；Sol R5/R6 对候选给出技术 FAIL，route attribution UNVERIFIED；新 WP 无已验证 Tier-2 路线，关键写入禁止 |
| V3 | 三核心角色、混合质量体系、Lane 准入/交接、原生角色 Skill 注入、资源原则及单一有界后继方案已批准（OD-01 B、OD-02–04 C、OD-05 原则、OD-06 C）；未部署、未创建后继 WP、未发布新 Run |
| 执行权威 | [Owner HOLD](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7403354825)；下一步须明确恢复，本文仅文档交付 |

来源：[R6 技术证据 #29](https://github.com/Skyline-Gazer/Suntory/issues/29#issuecomment-7400374975)、[计量 #31](https://github.com/Skyline-Gazer/Suntory/issues/31#issuecomment-7400374363)、Multica THEB-38 历史 Run 读回（12-04 15:04）、[最终冻结基线 #42](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7403355720)。

## 冻结边界、退出条件与产品优先

**冻结的是**治理目标、角色职责、质量合同与独立验收原则、原生优先、有限接管规则和产品合同；**没有冻结或证明**具体配置、模型/配额/并发资格、Skill 实际应用、事件与 Step 语义、独立 grant 的平台可实现性、旧路径撤销结果、CI/权限实际强制及真实交付效果。前置验证失败时，停止受影响的派发/写入，保留证据、关闭仅 pilot 的绑定/路由；不得绕过合同。若最小原生兼容调整仍不能实现核心假设，提交影响范围、反例和替代方案，由 Owner 明确批准局部解冻或撤销 V3 实施；不默认全盘重开，也不恢复已耗尽的旧 writer。

**已批准的硬止损：** 原 LOCKFIX 所有权域 terminal-blocked/read-only，只允许一个明确批准的独立后继 WP；它有独立的 1–3 代次上限和新租约，不能重置旧计数、发 epoch 4 或自动产生下一代。实际写入前必须证明独立 N7 权威、旧晋升路径失效、真实原生能力及合格资源；无法证明则不写。后继域耗尽即 terminal-blocked，不得自动继续。所有产品安全与独立验收门禁保持。

**新增建议（待 Owner 裁决，不是已冻结授权）：** 对唯一后继试点，自明确恢复起（含准备）最多 24 小时自然时间或 20 次相关终态 Run，先到者停止新增派发并提交证据；共享前提两次修复仍失败即暂停该类修复并调查前提，不盲重试。若出现越权/重复 writer、无法建立独立验收、实际晋升边界不成立、预算耗尽仍未验收，立即停止对应试点；到期在途操作安全收尾或按权限停止，不盲中断原子写入。若唯一后继 WP 最终失败，不自动设计 V4 或生成另一个 WP；提交人工协调 + 单一受控 Builder + 独立 Reviewer 的降级方案供 Owner 裁决，沿用原安全合同和唯一写入/晋升约束。若旧权威无法撤销，人工模式也不得写入，须由 Owner 单独裁决安全恢复。24h/20 Runs 是建议试点上限，不是平台保证或已测最优值，不增加未批准支出；不得把预算当成降低验收标准的理由。

按现有冻结授权，真实 LOCKFIX 接管验收后才释放 W1；若 Owner 另行批准 B/C，必须以独立安全等价证据、旧路径撤销和显式合同/依赖修订替代硬前置，不得伪造 LOCKFIX PASS。W1 的真实已验收产品增量是 V3 扩大采用的证据，而不是新增产品开发前置门禁。记录 time-to-acceptance、人工协调次数、重复派发、返工、计量覆盖和每个已验收交付成本，与历史 V2 和可行的人工模式对比；没有可比人工基线就明确缺失，不宣称 V3 节省成本。完整 Benchmark 与通用编排研究仍延期（#31/#41），不占产品关键路径。

## 审核结论（供审核者挑战，不是外部审计通过）

V2 当前证据不支持作为长期默认流程；V3 是有边界、可失败、可退出的设计假设，并非已经证明优于人工交付的方案。本轮建议优先裁决是否保留共享可变锁实现，而不是默认执行下一轮修锁；另需独立 N5 路线资格及 W0 看板差异核对。第三方应重点挑战：锁机制的必要性、独立 N7 权威是否实际可强制，R6 反例是否能被独立且真实的门禁捕获，原生交接是否可靠，投入能否换来真实产品增量。不得把运行次数、流程完成、局部测试、工具调用或模型评分当成有效交付。执行仍 HOLD。

## 审核权威摘录（供无法直接读取 GitHub Issue 的审核者）

以下是已回读 Issue 原文的短摘录，非完整 Issue 导出；完整记录仍以 GitHub 为准。

| 权威 | 原文摘录 |
|---|---|
| [#15 / 7370783688](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7370783688) | “W0_ACCEPTED / L2_W1_W3_CONDITIONALLY_AUTHORIZED / W4_W7_LOCKED” |
| [#15 / 7403354825](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7403354825) | “HOLD — AUTHORIZED DESIGN, EXECUTION NOT RELEASED until the Owner's next instruction.”；“If grant or revocation cannot be enforced, stop before writing.” |
| [#42 / 7403355720](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7403355720) | “No execution released.”；“individual route availability and binding not yet verified” |

冻结规划原件：[执行 DAG JSON](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/84e06ad5cce7da3546ef87e1f64fccbf1e654ebe/docs/analysis/2026-12-02-round2-neon-planning-closeout/02-corrected-execution-dag.json)；[N5/N7 治理合同](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/84e06ad5cce7da3546ef87e1f64fccbf1e654ebe/docs/analysis/2026-12-02-round2-neon-planning-closeout/05-governance-and-recovery-contracts.md)。规划原始 JSON 是 planning-only 历史快照，后续授权以 #15 明确记录为准。

## PR #44 审查补充（非验收通过）

Sourcery 指出 8 项问题，涵盖 MCP OAuth 客户端隔离、依赖锁文件、命令参数保密、晚到 review、指标表格、准备阶段自依赖及报告归属/索引。v1.2.1 修订文档，不等于已修复适配器安全问题或实现 V3。Owner 已明确将 MCP 源码与 lockfile 缺口转入独立 [Multica-MCP #4（DEFERRED / TODO）](https://github.com/Skyline-Gazer/Multica-MCP/issues/4)，不属于本轮 Suntory V3 审核或试点、产品交付的新硬前置。风险仍开放；适配器自身部署限制不变，未经授权不更改部署。报告仅临时中转，不进入正式 docs 索引；公开 PR 已存在，删除或关闭不能撤回历史副本。对尚未修复的安全机制，不扩大公开披露，后续持久归档前单独审查。Review Bot 与人工审核未全部通过，保留 HOLD，不合并本临时 PR。

## 推荐阅读路径

以下分册链接为固定 SHA 的 GitHub Raw 内容，已包含本轮 PR review 文档修订。

- **快速技术审核：** 00 → [06](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/06_LOCKFIX_Forensics.md) → [09](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/09_Quality_Architecture.md) → [13](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/13_Cutover_and_Implementation.md)：问题、负例、强制机制与退出边界。
- **架构/可行性核查：** [08](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/08_V3_Architecture.md) → [10](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/10_Role_Skills.md) → [11](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/11_Multica_Native_Deployment.md) → [14](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/14_Benchmark_and_Metrics.md)；追查来源用 [15](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/15_Review_and_References.md)、[16](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/16_Evidence_Index.md)。
- **背景/扩展按需阅读：** 01–05、07、12；17 是独立待裁决扩展，不属于冻结基线，不阻塞当前试点。

## 分册目录

| 文档 | 独立职责 |
|---|---|
| [01_Suntory_Product.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/01_Suntory_Product.md) | 项目目标、产品架构、现状与冻结范围 |
| [02_Multica_Use_Cases.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/02_Multica_Use_Cases.md) | 应用场景、采用理由、未来边界 |
| [03_Execution_History.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/03_Execution_History.md) | 时间线、V1/V2、实验与里程碑 |
| [04_Multica_Case_Study.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/04_Multica_Case_Study.md) | MC 观察台账、事件、归因与处置 |
| [05_Suntory_Case_Study.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/05_Suntory_Case_Study.md) | 产品与架构案例 |
| [06_LOCKFIX_Forensics.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/06_LOCKFIX_Forensics.md) | R1–R6 证据、失败、agy 与 N7 |
| [07_Prior_Art.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/07_Prior_Art.md) | PyBot、Legion、pstack 原理与取舍 |
| [08_V3_Architecture.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/08_V3_Architecture.md) | V3 角色、平面、Lane、调度与恢复 |
| [09_Quality_Architecture.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/09_Quality_Architecture.md) | Quality Contract、Deck、Verification、专业 Reviewer |
| [10_Role_Skills.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/10_Role_Skills.md) | pstack 逐角色 Trim、依赖、绑定及实际使用证据 |
| [11_Multica_Native_Deployment.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/11_Multica_Native_Deployment.md) | 官方文档、安装能力映射、操作方式及资源配置 |
| [12_Multica_MCP.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/12_Multica_MCP.md) | 网关、部署、认证、REST/MCP 用法及限制 |
| [13_Cutover_and_Implementation.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/13_Cutover_and_Implementation.md) | 冻结 OD-06、实施交付物、验收及回滚 |
| [14_Benchmark_and_Metrics.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/14_Benchmark_and_Metrics.md) | 真实数据、费用不确定性、后期题库 |
| [15_Review_and_References.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/15_Review_and_References.md) | 权威索引、审查清单、开放问题与证据等级 |
| [16_Evidence_Index.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/16_Evidence_Index.md) | 原始 Issue 评论的时间线索引（不复制敏感原始日志） |
| [17_PR_Review_Operations.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/3b9ade52431a3510961431548707d63eb8dbe20a/docs/reports/2026-12-04-multica-suntory-v3/17_PR_Review_Operations.md) | PR Review Steward 新扩展提案；**Out of V3 frozen baseline / Non-blocking**，待裁决 |

每册独立阅读，交叉引用不构成新 Gate。历史批准与当前状态冲突时，以更新的明确 Owner 记录和当前实际证据为准。报告新增文档不改变产品或部署权限。原始冻结合同仍在 [#15](https://github.com/Skyline-Gazer/Suntory/issues/15)；V3 权威索引见 [Final Baseline](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7403355720)。v1.2 更新摘要，v1.2.1 另修正 08/12/13/14/17 分册的 PR review 文档问题；v1.2.2 仅同步 Owner 对 MCP 待办的范围裁决与 Raw 链接；Git-first/人工替代、限界必要性审查、强制链具体化与试点预算为待裁决建议，不能覆盖 06/08/09/11/13 中记录的既有冻结方案。未修改冻结合同、产品代码或运行配置。报告不包含账户私有库存、令牌、服务器路径或未经脱敏的运行日志。
