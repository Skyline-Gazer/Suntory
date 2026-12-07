# 10 — 三角色 Skills 与既有研究的取舍

## 1. 六层职责模型与注入方式（`SK-01`–`SK-05`）

采用六层逻辑指令/合同职责模型（`SK-01`）：(1) Owner Authority；(2) Repository Governance（`AGENTS.md`/rules/rulesets/CI）；(3) Agent Instructions；(4) Role Skills；(5) WP SPEC/ATDD；(6) Harness PLAN & Execution。这是避免重复定义与越权覆盖的职责边界模型，不是新软件，亦不构成绕过硬性仓库/安全控制的权限阶梯；冲突须显式裁决，冻结 SPEC 在现行规则与授权内约束包行为。

按 **`SK-02`** 仅构建三份核心 Role Skills（General Contractor、Contractor、Independent Supervisor），多名合格 Agent 可复用同一角色 Skill，不新增常驻专家或监控角色。按 **`SK-04` / `SK-05`**：角色 Skill 是可重复使用的方法和执行清单，不是强制安全控制；优先 Multica native per-agent Workspace Skills 与 Harness 原生注入，不默认自建分发器/适配器；使用经复核的固定内容版本和 digest 防止未授权刷新漂移；把硬边界和任务入口放在常驻 Agent Instructions，具体流程放 Skill，GitHub/权限/实际证据负责强制执行。参见 [Skills](https://multica.ai/docs/skills)、[providers](https://multica.ai/docs/providers)。

- **渐进式上下文披露（`SK-03` Progressive Disclosure）**：常规工作包执行默认仅加载对应角色的简洁 Role Skill + Git 固定的 WP 合同（Tier 1 紧凑合同或 Tier 2 正式合同）+ 现行仓库规则（`AGENTS.md` / `rules/quality.md` / `rules/safety.md`），以引用代替复制治理规则，不要求每次工作包加载全部 14 章治理规范；仅在遇到例外、CR、跨包冲突或需要查阅细则时按需引用完整规范章节。无论上下文加载策略如何，所有硬性安全、质量与授权约束始终生效。Tier 1 最小执行上下文须引用章 06 §3 的 G5a 前非关闭式关联规则，涵盖 PR 描述、提交及最终合并消息。
- 规则来源随工作范围固定在合同中。产品工作以章 00 §2、§4 的 `dev` 基线为例（`4b9519372c18311b7a09ed38feff980aeff5d714` 的 `AGENTS.md`、`rules/quality.md`、`rules/safety.md`、`docs/README.md`）；实际发包须读回适用 `dev` 版本并登记完整 SHA 和路径。过程文档采用 `audit-and-analysis@2d3be761df75c10dbc72c2dbb0c8573941d47c70` 的范围基线、章 00 §2 所列 `main:rules/project-rules.md` §13（本轮记录为 `923da07e4b897c3b0040c3647809bf9b6f302f09`，使用时记录完整适用 SHA 和路径）及 #42 的固定授权记录。已批准的 V3 文档、模板与 WP 合同均以确切 Git 版本引用；无法确认规则来源时先核实。
- **三态独立核验（`SK-05`）**：必须明确调用相关 Skill 的 trigger；实际 Runtime 可能自行选择是否加载。严格区分 `BOUND`（实际绑定至 Agent ID）、`DELIVERED`（实际 Run 接收到正确版本）与 `APPLIED`（执行中存在实际使用证据）三态（当前均为运行态 `NOT_VERIFIED`，本轮不制作、绑定或激活实机 Skill）；文件存在或未验证不等于合规使用。
- 不预设固定模型 slug、预算、内层 worker 数量。区分 Multica 外层选择 Harness/合约责任人与 Harness 内层自行分配模型；适用 QA 能力及权限是独立验收条件，而非默认限制分包内部。
- 方案只给出 Skill 候选内容合同，实际可导入包、路径、运行配置与绑定按章 11 经复审后制作/验证；本章不是可直接运行的配置。

## 2. General Contractor Skill — 候选内容

**trigger:** 收到授权的产品目标；合同编制/发包；实际 milestone/exception、progress、release、closeout。

**前置：** 核验最新适用 authority、产品 SPEC、基线、已有 Issue/Project/task/PR、active/queued run、所有权、依赖证据；必要实际版本和资源可用性。

**执行：**
1. 把目标拆为独立可验收 WP，定义 scope/排除、接口/依赖、验收 oracle 和资源/权限。
2. 与独立 QA 批量复核 DoR 合同部分；满足实际释放条件后以单协调人串行登记/发包，确认实际 run。
3. 不干预内层 PLAN、workers、普通 CI/review repair。只协调真正跨包、合同、资源、安全或恢复例外。
4. 核验独立 QA、实际准入、适用授权、实际合并/交付和后验结果；仅按冻结合同的就绪条件释放 accepted-input 依赖。完整 DoD 依赖继续阻塞，直到执行步骤 5 后取得 G5b 实际读回回执。
5. 收敛 Issue/Project/Multica，安全 archive/cleanup，输出真实 delta progress/closeout receipt。先通过 G5a，再依法执行终态转换并取得 G5b 实际读回；之后才可评估并释放满足条件的完整 DoD 依赖。

**结果：** 固定合同链接、WP binding、DoR/dispatch、真实风险/变更、验收/收敛和报告证据。**禁止：** 细粒度派发、自己批准 scope/spend/merge、重复启动、把 QA 或 CI 未证实标 PASS、由 GC 作为独立 QA 自审自己实施的成果。

## 3. Contractor Skill — 候选内容

**trigger:** 已获合法释放的完整 WP；收到同一 WP 的 QA 拒收或获授权恢复。

**前置：** 读固定 SPEC/ATDD、实际授权及基线/target、依赖、writer ownership、现有 Session/PR/checkpoint、适用 CI。发现实质矛盾仅阻塞受影响范围并明确报告。

**执行：**
1. 自己制定 PLAN、测试策略、内部工作分配；无需外层批准普通实现计划。
2. 强制行为变化 TDD Red–Green–Refactor，真实 CI、完整 scope 与测试覆盖。内层子任务数、模型及分工自主；控制共享写入和宿主安全。
3. 在同一 WP/PR 内持续修复有效 CI/bot/QC findings，保留原验收 oracle 与历史，新增必要回归。必须执行章 05 §1 的 Owner HOLD/授权读回：恢复执行、开始新的返工迭代、推送或交接前读取权威记录；已知 HOLD 时停止受影响动作，按 OD-V3-05 保留检查点之间的有限残余风险。
4. 提交可恢复 exact candidate、PR/CI/criteria mapping，提供独立 QA 需要的证据；实际停止冲突写入。QA 退回按原合同自主修复；未授权 scope 走 CR。
5. 按章 07 保留 checkpoint/evidence 并安全释放自身资源。

**结果：** PLAN（可变）、候选代码/测试/产物、EVIDENCE、实际 checkpoint/清理回执。**禁止：** 降低验收标准、变更强制门/权限、擅自合并、冒充 QA、重复 PR 掩盖 findings、损坏其他工作或未经授权付费。

## 4. Independent Supervisor Skill — 候选内容

**trigger:** 待释放 SPEC/ATDD adequacy，或精确候选提交验收，或适用集成/release 验收。

**前置：** 读冻结合同、权威授权、实际候选基线/head、CI/Review/evidence，确认独立性和适当能力、只读/隔离权限。

**执行：**
1. 合同前审查歧义、scope/依赖、需求追溯、oracle、正负/集成/风险覆盖、验收环境；不用审普通 PLAN。
2. 独立比较实际 diff/行为与原 SPEC；核验 TDD、可信验收源和云端 CI 真执行、bot 实质性意见及范围；适用时使用独立可复验负向/集成证据或可证静态分析。
3. 每项 AC 判定 PASS/FAIL/NOT_VERIFIED/N/A（有适用性证据）。总裁决 ACCEPT/REJECT/BLOCKED/CHANGE_REQUIRED；发现绑定 REQ/AC/现行规则及证据，不规定实现方式，不增加未授权需求。
4. head/base/contract 等漂移后重验受影响证据；核验必要实际交付、风险、配置、release/closeout。

**结果：** 独立 QA 回执、criterion-bound findings、残余和明确复验范围。**禁止：** 修改受验产品、作者自审、以 CI green/bot silence 代替 QA、批准降低门或自行合并。QA 内部 worker 自主组织；最终结论由独立监理负责。

## 5. pstack / PyBot / Legion 的取舍

历史研究来源 [pstack fixed snapshot](https://github.com/cursor/plugins/tree/ee0b0d82edfc0b352f78943a4703b7866d0f98e6/pstack)、[PyBot](https://github.com/huggingface/pybot)、[Legion](https://github.com/huggingface/legion)；此前 [#42 规划](https://github.com/Skyline-Gazer/Suntory/issues/42) 和 [#28 研究](https://github.com/Skyline-Gazer/Suntory/issues/28#issuecomment-7380791889) 为历史输入。此方案不是重新审计其全部源码，亦未复制其代码/Skill。

| 方法 | 取舍及放置 |
| --- | --- |
| pstack 需求/可验证单元、blast radius | Adapt → GC SPEC/依赖、QA 范围覆盖 |
| pstack TDD、bug-fix、verify-product、opening-a-pr | Adapt → C 自主交付/QC |
| pstack interrogation、review invalidation | Adapt → QA，接受可证静态发现，不以不能动态复现排除有效风险 |
| pstack session pickup、checkpoint、pause safely | Adapt → C 恢复、GC 接管证据 |
| PyBot/Legion lane ownership、leader exception、依赖前沿 | Adapt → GC 工作包级协调、真实收敛 |
| 外部 inner-task scheduler、固定角色模型、mandatory panel、常驻 polling、全自动 shipping | Defer/Not default；会增加复杂度或越过现行授权 |
| synthetic qualification suite / arena | Deferred；只有实际问题需要且另获授权时才考虑 |

实际提取任何第三方 Skill 内容前，需检查准确源 revision、许可证/归属及依赖，不能自动导入或覆盖。此章已定义原生方法合同，进一步 Trim 只为真实缺口，不能因此拖延产品。
