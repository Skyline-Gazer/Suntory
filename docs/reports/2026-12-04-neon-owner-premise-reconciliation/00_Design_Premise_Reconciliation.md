# Suntory × Multica — Owner 设计前提对齐与最终架构答辩报告

**状态：`OWNER_PREMISE_RECONCILIATION_REVIEW_READY` / `DISCUSSION_ONLY / NO_NEW_EXECUTION_AUTHORIZATION`**  
**角色**：独立首席工程架构审核员（直接 Agent 会话，未通过 Multica 编排）  
**报告时间**：2026-12-04 09:46 UTC（17:46 UTC+8）  
**固定基线锚点**：
- Owner 讨论与新设计前提（`04` 册）：`c558ad64c4fb44f76965485150f7b14f2360bee7`（[04_Owner_Discussion_and_Design_Premise.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/c558ad64c4fb44f76965485150f7b14f2360bee7/docs/reports/2026-12-04-neon-audit-counterreview/04_Owner_Discussion_and_Design_Premise.md)）
- Neon Round 2 差分答辩：`9433e49a6b39814d749ad7f43eff41c88d8f301a`（[00_Rebuttal_Round2.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/9433e49a6b39814d749ad7f43eff41c88d8f301a/docs/reports/2026-12-04-neon-independent-audit-rebuttal-r2/00_Rebuttal_Round2.md)）
- 冻结规划与治理合同：`84e06ad5cce7da3546ef87e1f64fccbf1e654ebe`（[05-governance-and-recovery-contracts.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/84e06ad5cce7da3546ef87e1f64fccbf1e654ebe/docs/analysis/2026-12-02-round2-neon-planning-closeout/05-governance-and-recovery-contracts.md)、[02-corrected-execution-dag.json](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/84e06ad5cce7da3546ef87e1f64fccbf1e654ebe/docs/analysis/2026-12-02-round2-neon-planning-closeout/02-corrected-execution-dag.json)、[03-corrected-work-package-specifications.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/84e06ad5cce7da3546ef87e1f64fccbf1e654ebe/docs/analysis/2026-12-02-round2-neon-planning-closeout/03-corrected-work-package-specifications.md)）
- 候选产品主题基线：`921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`（独立于 `dev` `f3f1c085`）

**证据等级标记约定**：全文严格区分 `VERIFIED_RUNTIME`、`VERIFIED_LOCAL_READONLY`、`VERIFIED_REMOTE`、`STATIC_HYPOTHESIS`、`PROPOSED`、`NOT_VERIFIED`，不使用未经证实的时间、吞吐或成本比例支持裁决。

---

## 1. 对 Owner 新前提（D1–D5）的理解及必要的反对意见

### 1.1 共同隐含前提的反思（对 Neon 与 ChatGPT 自身的双重挑战）

重读 `04_Owner_Discussion_and_Design_Premise.md`（`VERIFIED_REMOTE`）后，我首先承认一个此前 **Neon 与 ChatGPT 双方共同落入的架构陷阱**：
- 在 Round 1 与 Round 2 中，双方都隐式接受了"必须保留**自动跨 Agent 接管与单任务高可用**"的旧前提；
- 在这一前提下，原团队走向了复杂且反复失稳的本地文件锁（LOCKFIX），而我在 Round 2 §4.2 中为了向旧 N7 交出"功能等价答卷"，又被迫设计了一套 **GitHub 受保护 Authority Ledger + 两阶段 `grant_id`/`run_uuid` 绑定 + `superseded_epochs` 推进**。
- Owner 的原话一针见血地击穿了这一共同假设：*"项目看的是整体进度，而不是某个特定执行 agent 的板块进度... 如果因为额度之类的停止了，那么直接阻塞并且告知回报，等待 owner 充钱之类的就好了... 因为不存在工程上的完美 loop 啊。"*

这一前提变化改变了目标函数：**我们要建设的不是"永不中断、自动换人接盘的单任务高可用 Loop"，而是"允许局部失败并可靠停住、让正常回转顺畅运行、确保正式交付物可信的项目级容错系统"。**

### 1.2 区分 Owner 原话与 ChatGPT 推导，并提出必要的工程护栏 / 反对意见

| 前提 | Owner 原话核心 | ChatGPT 技术推导 | Neon 立场与必要反对/护栏意见 |
|---|---|---|---|
| **D1 工程实验** | 单 Agent 开发 Suntory 同样遇阻，继续多 Agent 探索具有价值 | 同时关注产品进度与工程能力，不以未证实单 Agent 反事实否定实验 | **完全接受并撤回 Round 1 反事实效率预测**（`PROPOSED`）。**护栏**：实验价值必须通过"真实 W1 产品工作包产出"来验证，不能再以无止境的纯治理前戏替代产品推进。 |
| **D2 轻量闭环** | "轻量且回转，我不想太多的介入" | 正常派发、交接、复审、修复、终态报告自动完成 | **支持目标，但对隐含的"PR 评论自动监听"提出明确反对**（`VERIFIED_LOCAL_READONLY`）：实测 `multica 0.14.0` 原生事件列表（`multica issue wakeup events`）显示，PR 条件仅支持 `--until-pr checks|merged|conflicts`，**不支持 GitHub PR review comment 事件**。因此可自动覆盖"PR CI 完成时的一次性反馈收割"，但**CI 之后晚到的评论无法原生自动唤醒**，必须坦诚设置最小兜底（见 §4.3）。 |
| **D3 项目级容错** | 接受 Executor 局部阻塞；额度耗尽停止报告等 Owner 决策；异常尝试修复；不新增 Witness Agent | 默认不自动跨 Agent 接管；Owner 承担必要仲裁，同时需保证旧执行者无法继续污染正式交付 | **高度认同，但保留一条硬安全反对意见**（`VERIFIED_REMOTE` / `PROPOSED`）：**Owner 仲裁决定的是"意图所有权"，不能自动转化为"物理写入阻断"**。在当前宿主机共享 GitHub 凭据未拆离前，若旧执行者 A 状态不明，Owner 口头批准 B 接手并不能阻止 A 稍后推送。此时必须保持局部 `BLOCKED`，直至确认 A 已停机或确认存在独立写入隔离。 |
| **D4 需求驱动 TDD** | 精准需求反向导出质量验收；选择 TDD 为方法论 | 常规任务标准 TDD + 高风险任务独立验证；不新建重型质量平台 | **认同方向，反对将 TDD 泛化为唯一质量保障**（`PROPOSED`）：Builder 自写 TDD 证明的是"代码符合 Builder 对需求的理解"，无法消除安全边界（目录穿越、符号链接逃逸、跨包集成契约）的同源盲点。必须保留风险分级的独立复核与安全负向用例（见 §6）。 |
| **D5 Owner 控止损** | "depends on me，哪天我真的没消磨完耐心了就喊停" | 不用任意 48h/PR 数自动终止整个项目；局部循环仍需有界停止 | **完全接受并正式撤回 Round 1/2 的"48h 试跑自动终止规则"**（`PROPOSED`）。**必要拆分**：严格区分**局部有界熔断**（同根因连败 2 次、额度耗尽、`POLICY_BLOCKED` 立即停单上报，防止无限空转）与**项目级止损**（100% 由 Owner 随时裁决，所有效率指标仅作观测信息）。 |

---

## 2. 原 N7 机制的逐项必要性裁剪矩阵（Challenge A）

> 依据冻结治理合同 `05-governance-and-recovery-contracts.md` §6（`VERIFIED_REMOTE`）与 Owner 新前提 D3（不默认自动跨 Agent 接管、局部失败即停、Owner 仲裁），重新推导原 N7 全部 14 项机制的最小必要性。**声明**：本矩阵为最小 N7 Erratum 设计候选，未经 Owner 正式批准，不擅自删除任何现行冻结合同条款。

| # | 原 N7 机制 | 裁决 | 1. 原解决的问题 | 2. 新前提是否消除产生条件 | 3. 保留的独立价值 | 4. 删除/延期残余风险 | 5. 现有工具承载方式 | 6. 最小验证项 |
|---|---|---|---|---|---|---|---|---|
| 1 | **自动接管** | `REMOVE_WITH_OWNER_ERRATUM` | 执行者失联或耗尽额度时无人干预自动换人续跑 | **是**（D3 明确：额度耗尽/中断时停止、保存成果、等待 Owner 决定） | 在单人可控项目中负价值（引入脑裂与治理倒置） | 局部任务需等 Owner 决策，单任务墙钟拉长（D3 已显式接受） | Multica 任务置 `blocked` + 评论上报 Owner | 确认失联/额度耗尽后零自动重派其他 Agent |
| 2 | **Epoch 递增及最大三次尝试** | `SIMPLIFY` | 限制自动故障转移次数并区分多代写者 | **部分消除**（不再有自动多代接管，但仍有 Owner 批准的偶发重派及同执行者有界修复） | 仍需防止异常修复无限循环，以及区分 Owner 重派前后的两批提交 | 无固定上限时异常修复可能空转消耗额度 | 同执行者修复用"同根因最大 2 次修复即停"；Owner 重派时人工/评论递增新分支后缀（如 `-r2`） | 验证同根因连败 2 次后停止回转并上报 |
| 3 | **Lease（租约与过期宽限）** | `REMOVE_WITH_OWNER_ERRATUM` | 自动判定旧执行者超时死亡并允许新执行者抢占写入 | **是**（取消自动抢占，不再需要超时租约机制） | 无独立价值（本地文件锁租约正是 LOCKFIX 根源） | 无自动超时释放；依赖进程/Run 终态检查或分支隔离 | Multica `issue runs` 活跃状态 + Owner 显式重派确认 | 经 Owner Erratum 正式替代原 §6.2 租约检查 |
| 4 | **共享可变 Checkpoint（含 `flock`/`koffi`）** | `REMOVE_WITH_OWNER_ERRATUM` | 跨 Agent 自动接管时无 transcript 续跑与并发写防撕裂 | **是**（无并发写同一本地 checkpoint 文件的自动接管场景） | 阶段性进展记录有价值，但**无需共享可变锁文件** | 进程骤死时未提交改动可能丢失（本属尽力保全范畴） | **Git Commit**（分阶段小步提交到候选分支）+ Multica 终态评论摘要；明确标注未提交工作为未知 | 确认正常中断后可凭最新已推 Commit + 测试日志续接 |
| 5 | **独立 Authority Ledger（Round 2 拟议受保护分支账本）** | `REMOVE_WITH_OWNER_ERRATUM` | 在无锁条件下以单一受保护来源动态仲裁多代自动接管权 | **是**（D3 取消自动接管后，正常单执行者流程无需每单维护独立账本仓库分支） | 仅在高频自动并发切换时有价值；当前规模下属过度设计 | 需避免把可编辑评论当作正式晋升依据 | **GitHub Issue #15 批次授权 + PR/精确 Commit SHA + Multica Issue 当前唯一负责人**；仅异常重派时在 Issue 记录 Owner 授权评论 | 负控验证：候选自报评论不能触发晋升 |
| 6 | **两阶段 Grant / Run UUID 绑定** | `REMOVE_WITH_OWNER_ERRATUM` | 解决自动派发前未知 Run ID 导致旧 Run 冒充新授权 | **是**（不再自动并发派发替代 Run；常规工作包仅 1 名活跃责任方） | 仅在多 Run 竞速写同一任务时必要 | 若旧 Run 未停且共享凭据，仍有迟到推送风险（由 #8/#9/#10/#14 兜底） | Multica 原生 `run_id` 历史 + 晋升门禁绑定 PR `exact_head_sha` | 验证晋升只认经过独立复审的 `exact_head_sha` |
| 7 | **Superseded Epochs** | `DEFER` | 防止已淘汰代次的提交或评论在自动接管后被误晋升 | **大幅缩小**（仅当 Owner 罕见批准重派时才会出现"已淘汰旧分支"） | Owner 显式重派时，仍须确保旧分支不再被合并 | 若 Owner 重派后未关闭旧 PR/未标记旧分支作废，可能误合旧 PR | Owner 重派时**关闭旧 PR + 新建新候选分支**，并在 Issue 明确声明旧分支作废 | 重派流程检查清单：关闭旧 PR 后方开启新派发 |
| 8 | **Attempt / 候选隔离分支** | `KEEP`（可简化命名） | 禁止 Executor 直写正式 canonical 分支，保护历史与回滚 | **否**（即使单执行者正常开发，也绝不允许半成品直接污染 canonical 分支） | 极高：天然隔离在制品、支持干净 PR 复审与历史留痕 | 删除将导致未审半成品直接进入 canonical 谱系 | 每 WP 使用独立候选分支（如 `attempt/<wp>/<owner>-r1` 或 PR 源分支）向 L3a canonical branch 提 PR | 负控验证：Builder 无法直接 push 到 L3a canonical branch（`NOT_VERIFIED`） |
| 9 | **精确交付 SHA** | `KEEP` | 防止审核通过后代码漂移（TOCTOU）或把错误提交晋升 | **否**（D2/D4 闭环中审核与晋升异步发生，始终存在审核后新推提交的风险） | 核心不可替代：需求→测试→复审→晋升的唯一加密锚点 | 缺少精确 SHA 校验会导致未审代码搭便车合并 | GitHub PR `head.sha` + Reviewer 报告锚定完整 40 位 SHA + 晋升前核验一致 | 验证审核后追加新提交会使既有审批失效或被晋升门禁拒绝（`NOT_VERIFIED`） |
| 10 | **旧执行者隔离** | `KEEP`（触发条件收缩为"仅重派前"） | 防止旧执行者 A 恢复后覆盖新执行者 B 的工作或污染交付 | **部分改变**：日常不重派时不触发；**一旦 Owner 批准重派，问题依然真实存在** | 不可省略：Owner 仲裁不能物理拦截已启动的旧进程 | 若未确认 A 停止且 A/B 共用分支或凭据，A 恢复后会破坏 B 的分支或提交 | 重派硬门禁：**先确认 A 的 Multica Run 为终态（或成功取消）且本地无活跃子进程**，并为 B 开启独立新分支；若无法确认 A 已停且无凭据隔离，**维持 `BLOCKED`** | 重派前检查 Run 终态 + 独立新分支 + 关闭旧 PR |
| 11 | **迟到完成事件** | `SIMPLIFY` | 防止旧 Run 延迟到达的完成通知或评论驱动错误状态迁移 | **部分缩小**（减少但未归零：网络抖动、进程延迟退出或系统失败通知仍会迟到） | 保留轻量防御，避免无谓重复派发或覆盖已终结结论 | 可能触发一次多余 Coordinator 唤醒或干扰人工判断 | 依赖 Multica 原生工作流步骤绑定（`409 workflow_step_moved`）+ 评论/验收均绑定 `exact_head_sha` 与 `run_id`，过时事件只记日志不推进状态 | 验证旧 SHA/旧 Run 评论不改变当前验收结论 |
| 12 | **唯一有效责任方** | `KEEP` | 明确"谁背锅"，防止两个 Agent 同时改同一工作包 | **否**（正是 Owner D3 原话的核心） | 极高：单写者边界是项目级容错与低复杂度的基石 | 失去单写者会立即重演并发冲突与责任模糊 | Multica Issue 唯一 `assignee`（同一时刻仅 1 个活跃 Builder 负责该 WP） | 检查任意 W1 活跃单同时仅存在 1 个未终结 Builder Run |
| 13 | **独立 Reviewer** | `KEEP` | 防止作者自审（如 `THEB-46` 同模型 subagent 事故） | **否**（D4 要求基于同一需求独立验收） | 极高：是质量与安全可信度的核心防线 | 删除将退化为执行者自说自话 | 独立 Agent + 独立模型家族/路由（按 Tier-1/Tier-2 分级）+ 干净目录复测精确 SHA | 核对 `author != reviewer`、实际运行模型记录及独立复测日志 |
| 14 | **晋升权限与历史证据保全** | `KEEP` | 防止 Builder 绕过审核自行晋升，保护未恢复工作不被强清 | **否**（与是否自动接管无关，属于基本仓管与审计安全底线） | 极高：无此边界则所有审核门禁皆为软约定 | Builder 若持有 Admin/Owner 凭据可自批自合或强清现场 | 可信独立晋升主体（见 §3）+ GitHub Ruleset 禁删/禁强推 + 严禁 `git reset --hard`/`clean -fd` 自动清场 | 负控验证：Builder 凭据不可直推/自合 L3a/L1，不可删历史分支（`NOT_VERIFIED`） |

**核心裁剪结论**：在 D3 新前提下，原 N7 真正不可裁剪的内核仅剩 **6 条**（#8 隔离候选分支、#9 精确交付 SHA、#10 重派前确认旧执行者停止/隔离、#12 唯一有效责任方、#13 独立 Reviewer、#14 晋升权限分离与证据保全）外加 **2 条轻量简化项**（#2 有界修复次数、#11 迟到事件绑定 SHA 忽略）；其余 **6 条重型自动接管基础设施**（自动接管、Lease、共享可变文件锁 Checkpoint、独立 Authority Ledger、两阶段 Grant/Run UUID 绑定、自动化 Superseded Epochs）均可经由一份**最小 N7 Erratum** 正式裁剪或延期。

---

## 3. 自动编排与代码晋升解耦方案（Challenge B）

### 3.1 纠正 Round 2 的耦合谬误：引入混合方案 `H1`

ChatGPT 的指正完全准确：我在 Round 2 中把 **A1（建 GitHub App + E+ 自动编排）** 与 **A2（Fork/本地补丁 + Option D 人工串行）** 做成二选一，错误地把**"日常开发回转自动化程度"**与**"正式代码晋升授权方式"**绑死在一起。

拆解这两个正交维度后，新增并优先推荐第三种混合方案 **`H1`（Lightweight Automated Orchestration + Owner-authorized Promotion）**：
- **编排面（全自动轻量闭环，满足 D2）**：Owner 一次批量授权一组独立工作包（如 W1 的 `THEB-40/41/42`）后，Multica 内自动完成 Builder 派发 → 候选分支推送与开 PR → CI/Bot/Independent Reviewer 审查 → 发现问题由 Coordinator 打包回转 Builder 修复 → 复审通过后标记 `READY_FOR_PROMOTION` 并向 Owner 汇总精确 SHA 与证据链接。
- **晋升面（独立可信主体 + Owner 授权，满足 D3/安全底线）**：Builder 永远只写候选分支/开 PR，**不持有将代码晋升到 L3a canonical branch（及 `main`/`dev`）的权限**；正式晋升由独立可信主体（Owner 本人或凭据完全隔离的受控 Promoter）在验证精确 SHA 与复审收据后执行。

### 3.2 三种方案（A1 vs A2 vs H1）工程可实施性对比

| 维度 | **H1：轻量自动编排 + Owner 授权晋升（推荐首选，`PROPOSED`）** | **A1：独立 GitHub App + 全自动 E+ 晋升** | **A2：隔离 Fork/补丁 + Option D 全人工串行** |
|---|---|---|---|
| **是否需要每 WP 建独立 Authority Ledger** | **否**（批量授权 + 现有 Issue/PR/SHA；仅异常重派记一条 Owner 授权） | Round 2 曾要求，按新前提亦应移除 | 否 |
| **Owner 日常介入频次** | **低（每批次 1 次开工授权 + 每合格成果 1 次晋升确认 + 仅异常仲裁）** | 最低（但前期建 App/Promoter 自动化运维成本高） | 最高（Owner 沦为人肉中转站，违背 D2） |
| **无需新增 GitHub App 时能否保留自动回转** | **可以（前提是先切断 Builder 环境的 Owner 写凭据，经隔离 Fork 或只读受限令牌交付候选）** | 不能（强依赖新建 App） | 不能（放弃了自动回转） |
| **晋升安全边界** | 需先验证 Builder 确实无权直推/自合 L3a（见 §3.4） | 同左，额外需验证 App 与 Promoter 规则层分离 | 同样**不能预设天然安全**，必须实证 Builder 进程拿不到 Owner 上游写凭据 |
| **实施摩擦与风险** | **最小**：复用现有 Multica 编排，仅需解决"候选交付通道隔离 + Ruleset/凭据核验" | 中高：需维护双 App/短时令牌轮换及自动化晋升脚本 | 低但体验差，且违背 D1/D2 实验目标 |

### 3.3 逐项回答 Challenge B 五个核心问题

1. **是否必须在每个工作包启动前构建独立 Authority Ledger？**
   - **不需要**（`PROPOSED`）。D3 取消默认自动跨 Agent 接管后，正常 W1 推进中不存在多代写者自动争抢，GitHub 独立账本分支是纯粹多余的治理负担。
2. **能否用现有任务身份、固定候选分支及精确 SHA 管理正常执行，仅异常重派时记录 Owner 授权？**
   - **完全可以**（`PROPOSED`）。正常状态最小三元组为：`(Multica Issue 唯一 assignee, 候选分支名与 PR 链接, 最新经审 exact_head_sha)`；仅当任务阻塞且 Owner 批准换人时，在 Issue 写一条带理由的 Owner 授权记录、关闭旧 PR、开启新候选分支。
3. **能否批量授权一组独立工作包，而非每个 PR 重复请求开工授权？**
   - **可以**（`PROPOSED`）。对冻结 DAG 中 `owned_paths` 不相交、前置共同满足且无共享高危门禁冲突的同 Tier 工作包（例如 Tier-1 组：`THEB-40`、`THEB-41`、`THEB-42`），Owner 只需在 GH `#15` 签署一次**波次批次授权**，即可由 Multica 并行推进至各自 `READY_FOR_PROMOTION`。
4. **没有新增 GitHub App 时，能否保留自动 Review/Builder 回转并通过隔离交付通道完成正式交付？**
   - **能，但有一条硬前提**（`PROPOSED` / `NOT_VERIFIED`）：如果暂不建 GitHub App，必须采用**非 Admin 独立机器账号（仅对候选 Fork 有写权，对上游 `Skyline-Gazer/Suntory` 仅读权）**或**无上游写凭据的隔离候选通道**，让 Builder 自动推送到隔离 Fork 并向上游提跨仓 PR（CI 与独立 Reviewer 照常自动读取 PR 回转），而 Owner 在上游执行最终审批与晋升。**反例**：若不换主体、仍让 Builder 进程使用 `markd3ng`（Repo Admin）本机凭据，则无论叫 H1、A1 还是 A2，都无法满足真实权限隔离。
5. **何种权限隔离是真正必要的，何种只是旧自动接管模型的附加要求？**
   - **真正必要（永远保留）**：① Builder 不能直推或自合 `main`/`dev`、L2 冻结分支与 L3a canonical branches；② Builder 不能修改 Ruleset 或审批自己的 PR；③ 历史分支与未恢复工作不可被自动删除。
   - **旧自动接管附加要求（可裁剪）**：① 按 epoch 动态轮换 per-attempt 服务端细粒度 ACL；② 分布式租约撤销回执；③ 自动化 Promoter 无人值守高并发 CAS 竞态仲裁。

### 3.4 依据 GitHub 官方 Rulesets 文档修正 Round 2 六项技术漏洞

核对 GitHub 官方文档（[Available rules for rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)、[Creating rulesets for a repository](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository)，`VERIFIED_REMOTE`）及本仓 4 条活跃 Ruleset（`L1 28622917`、`L2 28622822`、`L3a 28622826`、`L3b 28622828`），正式修正 Round 2 中的 6 处技术不严谨之处：

1. **同 OS 用户下的 `GH_CONFIG_DIR`/`GIT_CONFIG_GLOBAL` 不是安全边界**：若 Builder Agent 拥有 `bash` 工具且与 Owner 运行在同一个 Linux 用户下，环境变量分离可被随意读取主目录凭据文件或覆写环境变量绕过。真正的凭据隔离必须满足以下之一（`NOT_VERIFIED`）：① **从运行 Multica Daemon 的主机/OS 用户中物理移除 Owner 的 Admin `gh`/SSH 凭据**（Owner 仅在另一台可信设备或受限独立账户执行审批与晋升）；② 以独立受限 OS 用户/容器运行 Builder Daemon，操作系统权限拒绝其访问 Owner 凭据目录。
2. **`bypass_actors` 具有规则集级穿透风险**：GitHub Rulesets 的 `bypass_actors` 作用于**整条 Ruleset 内的全部规则**——若把 Promoter/Admin 加入包含 `required_status_checks` 与 `required_review_thread_resolution` 的同一 Ruleset 的 `always` bypass 列表，该主体会同时获得绕过 CI 与未解决线程的能力。正确做法是将"谁能更新目标 ref（`update`/`pull_request`）"与"所有人不得绕过的检查（`deletion`/`non_fast_forward`/`required_status_checks`，`bypass_actors: []`）"拆分为**两层独立 Ruleset**，且避免使用 `always` 宽泛绕过。
3. **`Require PR`、`Required Approval` 与 `Unique Promoter` 语义互相独立，必须分别验证**：
   - `Require a pull request` 仅禁止直推，**不阻止拥有 `Contents: write` 的同一主体在 `required_approving_review_count=0` 时直接合并 PR**；
   - `required_approving_review_count >= 1`（配合 `dismiss_stale_reviews_on_push: true` 与 `require_last_push_approval: true`）阻止 PR 作者自批，但要求**PR 作者主体与审批者主体在 GitHub 上是两个不同账号/App**（仅靠同一账号两个 PAT 无法触发自批禁令）；
   - `Unique Promoter`（防止非授权写者合并已获批 PR）还需结合分支更新限制或仅由非写权限账号/Fork 提交 PR（Fork 贡献者对上游无 `Contents: write`，天然无法点击 Merge）。
4. **合并前读取 canonical SHA 不等于原子 CAS**：先 `GET /git/ref` 比对 `expected_canonical_sha`，再调用 `PUT /pulls/{n}/merge` 之间存在 TOCTOU 窗口；且 Merge API 的 `sha` 参数**只校验 PR head SHA，不校验 base 分支 SHA**。在 H1 模式下缓解方式为：**Owner/单一可信 Promoter 串行执行晋升**（消除并发写者），若从可信本地仓库推送则显式使用 `git push --force-with-lease=<canonical_ref>:<expected_old_sha>` 获得真实 Git 服务端原子 compare-and-swap。
5. **严禁混淆 GitHub PR 合并方式与本地 `ff-only` 更新**：GitHub PR Merge API 支持 `merge`（生成新 merge commit）、`squash`（生成新 squash commit）、`rebase`（重放并改写 committer/SHA），**三者均不同于保留原 commit SHA 的本地 `git push --ff-only`**。因此必须明确二选一约定：① 若走 GitHub PR 合并，晋升记录必须显式落盘 `candidate_reviewed_sha -> accepted_merge_sha` 双 SHA 映射，且在 L3a 统一固定一种合并模式（建议 `merge` commit 保留完整候选提交谱系）；② 若要求 SHA 字节一致，则由可信 Promoter 在验证全部 PR 门禁后以 `--ff-only` + `--force-with-lease` 推送至 L3a（前提是 L3a 未对 Promoter 封锁直推）。
6. **撤回"A2 天然安全等价"的草率表述**：即使采用 Fork/本地补丁（A2），只要 Builder 所在 OS 用户仍能访问 `markd3ng` 的本地 `gh` 令牌或 SSH 私钥，Builder 在技术上依然能够向 `Skyline-Gazer/Suntory` 推送。因此 **A2 同样必须经过实际凭据隔离负控验证**（`NOT_VERIFIED`），在未证实前不得宣称等价。

### 3.5 候选产品谱系保持不变（`VERIFIED_REMOTE`）

维持冻结规划 `84e06ad5` 规定的完整谱系，**绝不默认向 `dev` 合并**：
- 统一候选基线：`research/shared-poc-candidates@921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`
- 5 个 W1 L3a canonical branches（`owned_paths` 互不相交）：
  - `fix/r2-wp-tax-id-legacy`（`THEB-40`，Tier-1）
  - `fix/r2-wp-surfaces-feeds-index`（`THEB-41`，Tier-1）
  - `fix/r2-wp-pagefind`（`THEB-42`，Tier-1）
  - `fix/r2-wp-config-diag-sec`（`THEB-39`，Tier-2）
  - `fix/r2-wp-attach-contain`（`THEB-43`，Tier-2）
- 下游集成：`poc/r2-candidate-poc7`（`THEB-44` W2）→ `qualification/r2-qpkg-poc7`（`THEB-45` W3），所有制品均与 `dev`/`main` 严格隔离。

---

## 4. 最小项目级容错及正常回转设计（Challenge C）

### 4.1 四个必须严格区分的概念边界

1. **自动回转 ≠ 自动接管**：同一责任 Builder 的 `Builder → PR/CI → Reviewer → Builder 修复` 属于**正常自动回转**（D2 保留）；在未确认旧执行者停止前换另一个 Agent 接手同一工作包属于**自动接管**（D3 禁止）。
2. **事件重复 ≠ 任务重复**：由于平台系统通知或晚到事件，Coordinator 可能偶发被唤醒两次（事件重复）；只要 Coordinator 遵循幂等检查，不重复派发新的执行 Run，就不会酿成并发双写（任务重复）。
3. **任务完成 ≠ 任务验收**：Builder 的 Run `status=completed` 仅代表执行进程结束；只有独立 Reviewer 在干净环境复测 `exact_head_sha` 并通过必备检查后，才进入 `READY_FOR_PROMOTION`。
4. **局部阻塞 ≠ 项目级阻塞**：单个 W1 工作包因自身缺陷、策略拒绝或局部依赖停住时，仅该单进入 `blocked`，其他前置与资源均满足的独立 W1 包继续推进；同时必须显式识别**共同故障域**（如共用同一 Magpie 免费额度池、同一 `tmpfs` 临时分区、同一 GitHub Token 限流、同一上游服务宕机），共同故障域触发时不可伪装成"孤立单点问题"。

### 4.2 最小工作包状态机（`PROPOSED`）

```
[todo (批次已授权)]
   │ (Coordinator 一次派发，唯一 Builder 负责人)
   ▼
[in_progress: BUILDING] ──(额度耗尽 / POLICY_BLOCKED / Runtime 异常 / 需求矛盾 / 硬依赖未满足)──► [blocked (保留已推 SHA + 上报 Owner)]
   │ (Builder 推送候选分支、开/更新 PR，静默结束不 @Integrator)
   ▼
[in_review: CI_AND_REVIEW] ──(PR Bot / Reviewer 发现问题，且同根因返工 < 2 次)──► [in_progress: FIXING] (打包回转同一 Builder)
   │                                                                                     │
   │ (同根因返工 >= 2 次，或超出范围) ────────────────────────────────────────────────────┴──► [blocked (RCA 上报 Owner)]
   │ (独立 Reviewer 对 exact_head_sha 通过 + 必要检查全绿 + 无未处置阻塞线程)
   ▼
[in_review: READY_FOR_PROMOTION] ──(Owner 授权 + 可信主体核验 exact_head_sha 并晋升至 L3a)──► [done (记录 accepted SHA)]
```

### 4.3 全场景 12 类异常处理表（`PROPOSED`）

| # | 场景 | 默认自动动作 | 触发机制 | 是否换人 | 升级 Owner 条件 |
|---|---|---|---|---|---|
| 1 | **正常执行** | 唯一 Builder 在独立候选分支按 TDD 开发并小步提交 | Coordinator 一次派发 | 否 | 无需介入 |
| 2 | **Builder 完成** | Builder 提交推送并关联 PR，**不 `@Integrator`**；由单次 `terminal wakeup` 或 `--until-pr checks` 衔接下一步 | `task.completed` 单次 wakeup | 否 | 无需介入 |
| 3 | **Reviewer 审查** | 独立 Reviewer 检出精确 `head.sha`，在干净目录重跑测试并对照需求验收，输出带精确 SHA 的 `ACCEPT` / `REQUEST_CHANGES` | Coordinator 按单次触发派发独立 Reviewer | 否 | 仅当发现需求本身矛盾或缺少合规 Reviewer 路线时 |
| 4 | **PR Bot 发现问题** | `--until-pr checks` 触发 Coordinator 一次拉取全部 `reviewThreads`/`reviews`/`check_runs`，按 fingerprint 去重打包 | `--until-pr checks`（见 §4.4 第 5 条诚实边界） | 否 | 若晚到评论在 CI 后出现，由兜底检查或晋升前核验捕获 |
| 5 | **修复回转** | Coordinator 将 Reviewer + Bot 问题**一次性合并派发**给原 Builder 修复，禁止逐条评论触发 | 单次派发 + 单个 `terminal wakeup` | 否 | 无（进入正常循环） |
| 6 | **同根因重复失败** | 同一错误签名/同一验收项连续失败 **2 次**即触发局部有界熔断，停止自动回转 | Coordinator 对比前次失败签名 | 否 | 立即置 `blocked` 并呈报复现日志与根因假设，待 Owner 指示 |
| 7 | **模型额度耗尽** | 立即停止该任务，保全已推 Git Commit 与 Run 记录，标记 `QUOTA_EXHAUSTED` | `task.failed` / 运行日志错误码 | **绝不自动换人/绝不自动付费升配** | 置 `blocked` 上报 Owner，等待充额度、延后或显式批准替代路线 |
| 8 | **策略拒绝（`cyber_policy` 等）** | 立即 fail-closed 停止（依赖补齐 `omp-strict.yml`），标记 **`POLICY_BLOCKED`**，严禁静默降级或绕过 | Run 失败 + 明确错误码 | 否（严禁自动切模型绕过） | 置 `blocked` 上报 Owner（核查官方合规通道或人工处理，见 §5） |
| 9 | **Runtime 异常（如 `agy exit 2`）** | 立即停止且不自动重试，保留脱敏取证记录与已推 Commit | `task.failed` | 否 | 置 `blocked` 上报 Owner；若属共享 Runtime 故障域，同步暂停同 Runtime 新派发 |
| 10 | **旧执行者状态不明** | 拒绝派发任何新执行者，保护现存工作树与分支不被清理 | 派发前活跃 Run / 进程检查 | **严禁换人** | 保持 `blocked`，待 Owner 核验旧进程确已停止或确认写入隔离后再决定 |
| 11 | **真实硬依赖阻塞** | 下游单（如 W2 依赖全部 5 个 W1）自动维持阻塞；无依赖关系的平行单（如 `THEB-40` 与 `THEB-42`）**继续推进** | DAG 真实硬依赖 | 否 | 仅当关键路径阻塞需要调整范围或顺序时 |
| 12 | **所有可执行任务均阻塞** | 停止全部自动唤醒，输出项目级停滞摘要（逐单列出阻塞类型、共同故障域、已保存 SHA） | Coordinator 巡检全部授权单均非活跃 | 否 | 明确进入等待 Owner 裁决态（**不自动终止整个实验**，遵守 D5） |

### 4.4 直接回答 Challenge C 五个关键实现问题（基于 `multica 0.14.0` 实证）

1. **取消 Agent 交付评论中的 `@mention` 能否覆盖系统生成的失败通知？**
   - **不能**（`VERIFIED_RUNTIME`）。在 `THEB-28` 上，当子任务 `THEB-49` 失败时，Multica 平台自动以 `author=system:00000000-0000` 在父协调单发布系统失败通知评论（`01a2401c-709f`），这独立于 Agent 自身的评论，仍会触发 `THEB-28` 负责人。因此，取消 Agent `@mention` 解决的是 **`THEB-46`/`THEB-47` 类型的必现双触发**（100% 可消除）；而系统失败通知引起的偶发重入，必须靠下文第 4 条的"活 Run 预检幂等退出"吸收（事件重复 ≠ 任务重复）。
2. **现有 Multica `0.14.0` 具备哪些原生串行/去重保护，边界在哪里？**
   - 依据 `multica issue wakeup events` 与官方文档（`VERIFIED_LOCAL_READONLY` / `VERIFIED_REMOTE`）：
     - **排队合并去重**：同一智能体在同一任务上已有处于**等待开始（queued）**的 Run 时，新唤醒会并入该 Run；但**若已有 Run 正在运行（running）**，新触发仍会再排队一次（这正是 `THEB-46`/`THEB-47` 间隔 5–33 秒仍产生第 2 次 Run 的准确机制）。
     - **步骤栅栏**：命名工作流与带交接的默认工作流会在任务移离绑定步骤时拒绝陈旧状态推进（返回 `409 workflow_step_moved`）。
     - **原生熔断**：等待类唤醒链第三次经过自身（无人工介入）或 1 小时触发超过 12 次会自动暂停。
3. **Round 2 提议的账本幂等守卫是否存在两个 Run 同时读取未处理记录的竞态？**
   - **存在**（`STATIC_HYPOTHESIS`，诚实承认）。若 `Suntory Integrator` 配置 `max_concurrent_tasks: 3`（当前 `agents.json` 实读确为 `3`，`VERIFIED_LOCAL_READONLY`），当两个 Coordinator Run 并发读取同一条未更新的账本记录时，必然存在经典的 check-then-act 竞态。
4. **如何不建新 Scheduler、共享锁或复杂账本而减少重复派发？**
   - 采用三道零新基础设施防线（`PROPOSED`）：
     1. **源头减半**：有 `terminal wakeup` 时严禁执行器在终态评论 `@Coordinator`；
     2. **Coordinator 串行化**：经 Owner 授权后将 `Suntory Integrator` 的 `max_concurrent_tasks` 设为 **`1`**（消除同一 Coordinator 并发读写的竞态窗口；Coordinator 仅做轻量派发与归集，耗时短，串行化对产品吞吐几乎无损）；
     3. **派发前活状态预检**：Coordinator 在发出派发前，强制先调用 `multica issue runs <id> --output json` 与 `multica issue get <id> --output json`；若目标单已存在 `queued`/`running` 的执行 Run，或目标 `head_sha` 已被登记处置，直接静默退出不派发。
5. **PR Review 评论无原生自动唤醒时，Coordinator 实际如何获知新增反馈？**
   - 实测 `multica 0.14.0` 原生 `--until-pr` 仅支持 `checks | merged | conflicts`（`VERIFIED_LOCAL_READONLY`），**不存在原生 PR review comment webhook 事件**。绝不以"Coordinator 监听 PR"粉饰缺口，明确分两层处理（`PROPOSED`）：
     - **第一层（原生自动，覆盖绝大多数自动化 Bot）**：Builder 关联 PR 后，Coordinator 在该单注册一条 `--until-pr checks` 一次性唤醒；PR CI 结束时自动唤醒 Coordinator，一次性调用 `gh api` 拉取最新 `head.sha` 下的全部 `reviewThreads`、`reviews` 与 `check_runs`（Sourcery/Devin 等常规检查大多与 CI 同步落定），打包转交 Builder 或进入复审。
     - **第二层（坦诚承接 CI 之后晚到的评论）**：对 CI 结束**之后**才迟到的人工或慢速 Bot 评论，不强建常驻 Webhook Bridge 作为 W1 前置，采用两项极简兜底之一：① CI 后附加**至多 1 次**原生单次延迟定时检查（`multica issue wakeup create` 定时 + 原生 `checkin` 无新事静默退出）；② 最终晋升前，可信 Promoter/Owner 必做一次全量 `gh api` 实时核验（若有未处置新评论则退回，由 Owner 一句 `@Coordinator` 触发回转）。长期原生 PR comment 事件留待上游平台能力演进，不阻塞 Suntory。

---

## 5. `cyber_policy` 错误归因及 N5 的修订结论（Challenge D）

### 5.1 五层归因拆解与 `THEB-47` 本机证据精确边界

直读本机 `THEB-47` 会话 JSONL（L64/L65 与 L247/L248，仅提取非敏感元数据，不输出原始正文，`VERIFIED_RUNTIME`）并对照 OpenAI 官方文档（[Safety Checks — Cybersecurity](https://developers.openai.com/api/docs/guides/safety-checks/cybersecurity)、[Daybreak Trusted Access Troubleshooting](https://help.openai.com/en/articles/20001259-daybreak-trusted-access-troubleshooting)，`VERIFIED_REMOTE`）：

| 层次 | 机制主体 | 本轮证据观察 | 确证等级 |
|---|---|---|---|
| **L1 模型自身拒绝** | 模型权重安全训练产生的正常文本拒答 | **已排除**：L65/L248 均返回 `stopReason: "error"`、`content_types: []`、`usage: {input: 0, output: 0, totalTokens: 0}`，并非生成了拒答文本的 `stopReason: "stop"` | `VERIFIED_RUNTIME`（排除） |
| **L2 上游模型服务平台安全检查** | OpenAI API 自动网络安全策略分类器（`cyber_policy` / Daybreak Trusted Access） | L65/L248 显示 `api: "openai-responses"`、OpenAI Responses 格式的 `responseId`（`resp_0d6cf56c...` / `resp_06882d8e...`），以及明确指向 OpenAI 官方 Daybreak 申请页的报错文本（`Error Code cyber_policy: ... apply for Daybreak access via https://platform.openai.com/settings/organization/status-and-access`） | **高置信推断**（`STATIC_HYPOTHESIS`；无原始上游 HTTP 响应头前不作 100% 线缆级断言） |
| **L3 Magpie Gateway** | 代理网关透传、错误映射或二次包装 | 两条事件中 `provider` 字段均为 `"magpie"`；本机无 Magpie 服务端日志与原始 TLS/HTTP 报文，无法线缆级证明 Magpie 是否改写过状态码或仅原样透传 | `NOT_VERIFIED`（线缆级透传细节未证实） |
| **L4 OMP Fallback 策略** | OMP 运行时配置（全局 `modelFallback: true` + `fallbackOn: any` vs 缺失 `omp-strict.yml`） | L64/L247 明确记录 `type: "model_change"`, `role: "fallback"`, `resolvedModelIsFallback: true`, `fallback.from: "magpie/codex/gpt-6.2-sol:high"`, `fallback.trigger: "request-error"`, 目标切为 `magpie/group/free-glm`（`api: "openai-completions"`），随后 93/102 非错误轮次由 `free-glm` 执行 | **`VERIFIED_RUNTIME`**（100% 运行时证实） |
| **L5 Multica Agent Sandbox / 权限** | Multica Daemon / 角色工具权限 | `THEB-47` 两次报错均发生在 LLM API 请求阶段（工具未执行拦截），与 Multica 沙盒无关 | `VERIFIED_RUNTIME`（排除） |

### 5.2 逐项回答 Challenge D 六个问题

1. **现存错误事件能否确认 `cyber_policy` 的原始返回主体？**
   - **不能达到 100% 线缆级证实，但具有极高指向性**：`api: "openai-responses"`、`resp_...` 格式 ID、0 token 计费以及精确的 OpenAI Daybreak 官方链接，高度吻合 OpenAI 平台侧自动网络安全策略拦截；但因请求经由 `provider: "magpie"` 网关转发且无原始上游 HTTP 响应头/网关日志，我们诚实将其原始返回主体标注为**高置信上游平台拦截推断（网关透传细节 `NOT_VERIFIED`）**。
2. **是否存在已保存的非敏感证据区分上游服务错误与网关转换？**
   - 现存 JSONL 仅保存了 `api`、`provider`、`responseId`、`errorMessage`、`usage`、`stopReason`；**不存在**原始 HTTP 状态码、上游响应头（如 `x-request-id`/`openai-organization`）或 Magpie 网关审计日志，因此线缆级区分仍属 `NOT_VERIFIED`。
3. **哪些结论已得运行时证明，哪些仍属推断？**
   - **`VERIFIED_RUNTIME`**：① OMP 收到 `cyber_policy` 错误后触发了 `resolvedModelIsFallback: true`；② `Suntory Sol Reviewer` 缺失 `omp-strict.yml` 且全局开启 `modelFallback: true` / `fallbackOn: any`；③ 由此导致 `THEB-47` 中 93/102（91.2%）非错误轮次切至 `magpie/group/free-glm`；④ `THEB-46` 内部 subagent 同为 `free-glm`。
   - **推断 / `NOT_VERIFIED`**：① Magpie 网关是否完全原样透传上游报错；② 其他非对抗性任务（如 `THEB-40`、`THEB-44`）或官方 Daybreak Blue 账号下是否还会触发 `cyber_policy`。
4. **补齐 `omp-strict.yml` 解决的是哪一层问题？**
   - **仅解决 L4（OMP 静默降级层）**：通过 `retry.modelFallback: false` 强制任何请求错误 fail-closed 暴露出来，杜绝"名义 Sol、实跑 GLM"的静默身份污染。它**不解决** L2 的策略拦截，**不绕过**安全检查，也**不自动证明** L3 网关的 upstream attribution。
5. **如何确保策略拒绝、认证故障与额度耗尽被准确报告而非静默切换身份？**
   - 三项机制（`PROPOSED`，配置改动需另行授权）：① 所有承担独立审核职责的 OMP Agent 必须绑定严格配置（`retry.modelFallback: false`）；② Coordinator 在验收任何 Reviewer Run 前，必须核对 `issue runs` / usage 模型列表仅含**单一预期模型**（发现多模型立即判该次复审无效并报异常）；③ 明确错误分类标签：`POLICY_BLOCKED`（策略拒绝）、`QUOTA_EXHAUSTED`（额度耗尽）、`AUTH_FAILED`（认证失败），均立即停止当前任务并报告 Owner。
6. **修正 Round 2 过度外推：模型资格必须按 `(role × task_scope × actual_route × account_tier)` 限定**
   - **正式撤回 Round 2 第 7 节"由 `THEB-47` 两次失败推断 `Sol` 不适合所有 Tier-2 包"的过度概括**（`ACCEPT`）。`THEB-47` 含大量显式攻击向量文案（符号链接逃逸、竞态注入、凭据伪造），两次拦截仅证明"**当前非 Daybreak 路由上的 `THEB-47` 形态任务**触发了 `cyber_policy`"，**并不证明整个 `gpt-6.2-sol` 家族永久不适合 W2 包集成（`THEB-44`）、W3 Q-PKG（`THEB-45`）或获官方合规授权的防御性审查**。

### 5.3 安全策略拒绝的合规处置原则

- 严格尊重并保留所有安全策略限制，**严禁设计任何规避提示词、对抗改写或自动切换模型绕过策略检查的机制**；
- 触发策略拒绝时，任务立即停止并标记 **`POLICY_BLOCKED`**，绝不伪造 N5 `PASS` 或自动豁免；
- 若属于自有开源代码库上的合法防御性安全测试误拦，正确路径为：按 OpenAI 官方指引了解并在符合资格时申请 **Daybreak Blue（Trusted Access for Cyber，面向安全 SDLC 与授权防御性验证）**，或联系官方支持核查，或改由 Owner 人工独立终审该安全关键子任务。

---

## 6. 基于真实工作包的 Requirements-driven TDD 示例（Challenge E）

> 本节**零虚构需求**，全部条目直接取自冻结基线 `84e06ad5`（`02-corrected-execution-dag.json`、`03-corrected-work-package-specifications.md`）以及真实候选源码 `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`（`taxonomy.js`、`identity.js`、`content-tree.js`、`legacy.js`、`publication-selftest.mjs`）（均为 `VERIFIED_REMOTE`）。

### 6.1 主示例：`THEB-40`（`B2-W1-TAX-ID-LEGACY`，`TIER_1_ROUTINE`）

**现有代码基线实证（`921d3ec1`）**：
- `taxonomy.js:3-6`：遇到未注册 tag 直接抛出 `[TAXONOMY_UNKNOWN_TERM]`；
- `content-tree.js:160-164`：同样对未注册 tag 报错；
- `identity.js:53`：仍输出旧格式 ``urn:suntory:post:${declaredId ?? contentKey}:${locale}``；
- `content-tree.js:91-93`：`storageIdFromRelative` 对非默认 locale（如 `ja/hello.md`）返回 `ja/hello`，随后 `urlIdFrom` 再次拼接 `${locale}/${slug}`，产生真实的 **`ja/ja/hello` 双重前缀缺陷**；
- `content-tree.js:170-173`：仅检查 `urlId.split("/")[0]`，当非默认 locale 文件名为 `ja/admin.md` 时，`first` 为 `ja`（不在 `RESERVED` 集合内），导致**非默认 locale 保留段检查漏放**，且报错未列出完整 `RESERVED` 列表；
- `legacy.js:2-14`：仅实现加密/密码条目 fail-closed（`[LEGACY_ENCRYPTED_FAIL_CLOSED]`），尚无旧版相册（legacy gallery）逐条隔离 WARN 逻辑。

**最小"需求 → 测试 → 实现 → 验收"追溯矩阵（`PROPOSED`）**：

| Requirement ID | 原始冻结需求与约束 | 预期行为 | RED 测试（`tax-id-legacy-selftest.mjs` 先写先失败） | GREEN 实现目标（限定 `owned_paths`） | REFACTOR 边界 | 负向与回归测试 | Independent Reviewer 验收证据 | 失败后自动回转方式 |
|---|---|---|---|---|---|---|---|---|
| **OUT-0347** (`ICR-OD-06(a)` / `RC-01`) | 可选 taxonomy registry，未注册自由标签确定性回退为隐式 term | 未在 `taxonomies.tags` 登记的合法字符串 tag 不再抛 `TAXONOMY_UNKNOWN_TERM`，返回确定性 `{id, slug, label}` | 传入含未注册 tag `"Rust 2026"` 的文章调用 `termFor` 与 `assertContentTree`，断言不抛错且 `slug="rust-2026"`（在 `921d3ec1` 上必红） | 修改 `taxonomy.js` 与 `content-tree.js:160-164`：合法非空字符串回退为隐式 term | 抽取共享 term 规范化纯函数；**禁改** `config.js` 与 `views/**` | **负向**：非字符串/空串/纯空白 tag 仍 fail-closed；**回归**：已注册多语言 tag 保留原多语言 label/slug | 干净目录重跑 `tax-id-legacy-selftest.mjs` + 核对 `git diff --stat` 未越界 | 失败日志附用例名一次性回转原 Builder（同根因最多 2 次） |
| **BLK-02=A / OUT-0342 / OUT-0414** | 全 locale（含默认）统一 `urn:post:<declaredId>:<locale>`，BCP-47 小写、RFC 8141 编码；重复 `declaredId` 或规范化 URN 碰撞必拒并列出双路径；不静默重定义缺失 `declaredId` 回退 | 移动文件、改 `slug` 或切 `defaultLocale` 时已声明 `declaredId` 的 URN 不变；同 locale 碰撞报错同时点名两文件路径 | 1）断言默认 locale 输出 `urn:post:<id>:<default>`（`921d3ec1` 输出 `urn:suntory:post:...` 必红）；2）构造两文件同 `declaredId` 与大小写等价 locale 碰撞，断言报错含双路径 | 更新 `identity.js:53` 与 `content-tree.js` 碰撞检测 Map；保留缺失 `declaredId` 原有回退语义不静默篡改 | 抽取纯函数 `normalizeFeedUrn`；**禁改** `routes/**/rss.xml.js`（属 `THEB-41`） | **负向**：编码等价碰撞（如大小写/百分号等价）必须 fail-closed；**回归**：文件移动/改 slug 后 URN 保持不变 | Reviewer 独立构造移动/改 slug 夹具重跑验证 URN 不变量 | 同上 |
| **content-tree.js:92 bug** | 修复非默认 locale 省略 frontmatter `slug` 时 `urlIdFrom` 双重前缀 | `ja/hello.md`（无 `slug`）的 `urlId` 为 `ja/hello` 而非 `ja/ja/hello` | 用 `ja/hello.md`（无 `slug`）断言 `urlId === "ja/hello"`（`921d3ec1` 产出 `ja/ja/hello` 必红） | 修复 `content-tree.js:89-94`：当无显式 `data.slug` 时不再重复拼 `${locale}/` | 保持 `storageIdFromRelative` 与 `identity.js` 语义一致 | **回归**：默认 locale 无 slug、非默认 locale 显式 `slug: custom` 均保持原行为 | Reviewer 对照 `content-tree.js` diff 与单测输出确认 | 同上 |
| **OUT-0344** | 保留段报错须列出完整保留段列表，且覆盖非默认 locale | `ja/admin.md` 被拒绝，且错误信息包含完整 `RESERVED` 集合 | 传入 `ja/admin.md` 断言抛出 `CONTENT_RESERVED_SLUG` 且消息含全部保留词（`921d3ec1` 漏放必红） | `content-tree.js:170-173` 在剥离 locale 前缀后的首段上检查 `RESERVED`，并输出排序后的完整列表 | 仅重构 segment 提取函数 | **负向**：默认 locale `admin.md` 与非默认 `ja/tags.md`、`ja/rss.xml.md` 均拒；**回归**：既有 `fixtures/reserved` 仍拒 | Reviewer 检查错误文本与正负用例日志 | 同上 |
| **OUT-0361 & OUT-0266** (`OD-02/05`) | 旧版 gallery manifest/cover/metadata 逐条隔离并输出可行动 WARN；旧加密条目继续 fail-closed | 含 legacy gallery 元数据的文章隔离并产生 `OUT-0361` WARN（不崩溃全站）；含 `password`/`encrypted`/`cipher`/`:::encrypt` 仍报错终止 | 1）含 legacy gallery 条目断言返回结构化 WARN 且隔离该条目（`921d3ec1` 无此逻辑必红）；2）含 `password` 与 `:::encrypt` 条目仍抛 `LEGACY_ENCRYPTED_FAIL_CLOSED`（现有正确回归用例不必人为造红） | 扩展 `legacy.js` 区分 `legacyGalleryMarker`（WARN 隔离）与 `legacyMarker`（加密 fail-closed），在 `content-tree.js` 接入 | 保持两个检测器严格分离，避免降级混淆 | **负向**：同时含 gallery 与 `password` 的条目必须按更严格的 `LEGACY_ENCRYPTED_FAIL_CLOSED` 拒绝；**回归**：`fixtures/legacy` 与 `fixtures/legacy-page` 继续 fail-closed | Reviewer 验证加密条目绝不因 gallery WARN 逻辑被误放行 | 同上 |

### 6.2 补充示例：`THEB-42`（`B2-W1-PAGEFIND`，`TIER_1_ROUTINE`）

- **真实冻结需求（`RC-02`：`OUT-0398/0354/0496/0014/0479`）**：新建自包含 `poc/shared-poc/theme/src/search-pagefind.js` 与 `poc/shared-poc/scripts/pagefind-selftest.mjs`（**禁改任何已有 `src/*.js`、`index.js`、`package.json`**）。
- **最小 TDD 闭环**：
  - **RED**：在 `pagefind-selftest.mjs` 先写 4 组断言——① 构建输出确定性 `dist/_pagefind`；② 中/日（CJK）与拉丁词条经 Pagefind Node API 可检索命中；③ 带 `data-pagefind-ignore`（模拟 `noindex`/`unlisted`）的哨兵词页面返回 **0 命中**；④ 缺失 Pagefind 二进制/API 时构建以**非零码 fail-closed 退出**（绝不静默产出空索引）。
  - **GREEN / REFACTOR**：实现 `search-pagefind.js` 独立 hook 模块（不修改 `index.js`，接线留待 W2），在 npm 与 pnpm 消费者环境下均无 `postinstall` 脚本通过。
  - **Independent Reviewer 验收**：在干净临时目录独立复跑 CJK 正向查询 + `data-pagefind-ignore` 零命中负例 + 缺依赖 fail-closed 负例，核对 `git diff --stat` 仅含 2 个新文件。

### 6.3 区分 A（常规 TDD）与 B（安全关键独立测试），剥离 LOCKFIX 遗留复杂度

| 维度 | **A. 常规 W1 任务标准 TDD**（`THEB-40`、`THEB-41`、`THEB-42`） | **B. 安全关键与集成任务独立测试保护**（`THEB-39`、`THEB-43`、W2 `THEB-44`、W3 `THEB-45`） |
|---|---|---|
| **测试编写顺序** | Builder 直接按上述映射在 `owned_paths` 内写 RED 测试 → GREEN 实现 → REFACTOR | 除 Builder 自测外，**由独立 Reviewer（或 Owner 预审）先补充或核验不可削弱的关键安全负向用例**（如 `THEB-43` 的双编码 `%252e%252e%252f`、反斜杠、出界 symlink、受保护文章零字节泄露；`THEB-39` 的生产环境 `devPrivatePreview=true` 必拒与密钥脱敏） |
| **需要独立 Acceptance Deck / 受保护 Verifier Ref 吗？** | **不需要**。直接用代码库内 `*-selftest.mjs` + CI + Reviewer 干净目录复跑即可；不要强套重型 Deck | **按需轻量化保留**：W2/W3 的 `build-qpkg` / `verify-qpkg` 校验脚本与既有冻结 fixtures 必须从独立受保护基线核对（避免候选 PR 改弱断言），但**无需为每个安全包另建一套独立 Runner 服务**——Reviewer 在干净目录从受保护 ref 检出测试脚本/断言即可实现独立验证 |
| **哪些属于旧 LOCKFIX 遗留复杂度（应剥离）？** | 双写者微秒竞态注入、POSIX `flock` 死亡自动释放、rename 崩溃恢复、`suntory.checkpoint/v2` 多代锁状态机、多轮专用 18 项 A1–A9/B1–B9 Deck | 同左：仅在保留真实安全边界时复用"候选自报权威必拒"这一条普适负控思路，其余与共享本地文件锁绑定的专项测试随 LOCKFIX 一并退役 |

---

## 7. 原生 Skills / Squad 的针对性工程价值判断（Challenge F）

重读 Multica `0.14.0` 官方文档（[Skills](https://multica.ai/docs/zh/skills)、[Squads](https://multica.ai/docs/zh/squads)）与本机 CLI（`multica skill --help`、`multica squad --help`，`VERIFIED_LOCAL_READONLY` / `VERIFIED_REMOTE`）后，我**撤回 Round 2 第 7 节"在 `poc.7` 完整交付前冻结全部原生能力"的一刀切建议**。原因在于 ChatGPT 的第 5 条反驳成立：`poc.7` 依赖全部 5 个 W1 包及 W2/W3，可能因 Tier-2 资格长期推迟，把极低成本且能直接针对已发生故障（`THEB-46` 自审与双触发、TDD 规范）的最小实践绑定到遥远的 `poc.7` 上并不合理。

按实际投入与控制属性，将三类原生实践严格分层评估如下：

| 分层评估对象 | 原生支持 (`0.14.0`) | 能否直接改善已观察问题 | 控制性质（关键区分） | 是否引入新硬前置 | 能否嵌入真实 W1 验证 | 失败后退出路径 | 本轮裁决 |
|---|---|---|---|---|---|---|---|
| **1. 1–2 个最小 Role Skill**（如 `suntory-w1-tdd` + `suntory-handoff-guard`） | **是**（`multica skill create/import`，支持按 Agent 单独启用/停用与上下文回执） | **中（直接对症）**：把 TDD RED→GREEN 规范、"有 wakeup 时禁 `@Integrator`"、"禁内部 subagent 自签 N5"固化为单点复用说明，免于每次派发重复粘贴长提示词 | **软性行为引导**（官方文档明示：回执显示 `未验证` 说明已落盘但运行时是否严格遵守仍待确认；**绝非确定性安全门禁**） | **否**（单文件 `SKILL.md`，零新基础设施，不阻断 W1 开工） | **可以**（直接挂载在首批 Tier-1 W1 单 `THEB-40/42` 上并行观察） | 1 秒在 Agent 设置中停用绑定，零残留影响 | **`PROPOSED`（建议作为非阻塞轻量实践嵌入 W1）** |
| **2. 原生 Squad（含"成员直接交接"模式）** | **是**（`multica squad`，内置 3 轮双向交接上限、24h 20 次上限、失败回退队长、队长排队/已领取双态去重、`squad activity` 审计） | **部分改善，但存在明确局限**：① 可原生限制 Builder↔Reviewer 死循环与减少队长重复排队；② **但**官方文档明示*"工作范围明确时，直接分配给对应的智能体即可"*，且*"角色说明不会授予权限"*——**无法解决 `MC-21`（PR 评论无原生事件）与 N5 权限隔离**；③ Squad 分配与现有 `Suntory Engineering` 固定 `in_progress` handler 的交互仍属 `NOT_VERIFIED` | **半确定性编排辅助**（交接次数上限与去重由平台强制；但成员选人与专业职责仍是提示词引导） | 若作为 W1 前置会引入额外验证成本 | **可作为第二阶段独立小实验**：在首个直派 W1 单（如 `THEB-40`）跑通基线后，选 1 个独立 Tier-1 单（如 `THEB-41`）对照测试 Squad | 直接改回单 Agent 分配并归档 Squad，不影响代码与分支 | **`DEFER`（非 W1 前置；首个 W1 基线验证后再单点小范围试用）** |
| **3. 完整 7 套 Skills + 新建 Project + 复杂 Squad + 外部 Webhook Bridge** | 部分需自建外部服务 | 无证据表明相对第 1 层有正向边际收益，反而重演 V3 重型仪式与维护泥潭 | 重型流程基础设施 | **是**（强前置、高维护成本） | 不应嵌入 | 沉没成本高 | **`REMOVE / DEFER_INDEFINITELY`（坚决反对）** |

---

## 8. 修订后的最小实施路径及前置关系（Challenge G）

### 8.1 对 `EQ-01` 至 `EQ-07` 的新前提逐项重评

| 旧 EQ | 在 D1–D5 新前提下的定位 | 仍必要？ | 新前提已消除？ | 需正式 Erratum？ | 必须为 W1 写入前置？ | 可与产品并行？ | 独立延期？ | 已有充分历史证据无需复测？ |
|---|---|---|---|---|---|---|---|---|
| **EQ-01 真实身份隔离** | 保留为核心防线（防 Builder 直推/自合 L3a/L1） | **是** | 否 | 否（原 `BLK-07/BLK-10` 已有要求） | **是（硬前置）** | 否 | 否 | 否（`NOT_VERIFIED`，须在 disposable ref 实测） |
| **EQ-02 Attempt 与旧路径隔离** | **简化**：保留"禁止直写 L3a + 重派须确认旧 Run 已停并开新分支"，删除动态 per-epoch ACL/租约撤销 | 部分必要 | 自动接管部分已消除 | **是**（删除自动多代租约） | 候选分支禁直推 L3a 随 EQ-01 前置；重派检查为流程守卫 | 重派演练可延后至实际需要重派时 | 自动多代压力测试延期 | 否（L3a 禁直推随 EQ-01 一并验证） |
| **EQ-03 Grant & 有界恢复** | **大幅裁剪**：改为"GH #15 批次授权 + 单写者 + 同根因 2 次即停"，删除 Authority Ledger 与两阶段 `run_uuid` 绑定 | 仅保留批次授权与有界停止 | **大部分消除** | **是**（核心 N7 Erratum 项） | 批次授权是前置（文档动作，无代码测试） | 是 | 独立账本与两阶段绑定删除 | 是（`THEB-47` CLI-4 已证伪旧自报权威，无需再测旧脚本） |
| **EQ-04 晋升谱系与精确 SHA** | **保留并简化**：核验 `921d3ec1` 谱系、L3a 目标分支与 `exact_head_sha` 一致；合并模式显式定义，不假冒原子 CAS | **是** | 否 | 仅当变更合并方式时注明 | **晋升前必验**（无需在开工前建复杂自动化） | 可在首个 W1 PR 晋升前完成规则与清单核验 | 否 | 历史 `921d3ec1` 树与冻结 DAG 已核验；新晋升通道本身 `NOT_VERIFIED` |
| **EQ-05 独立测试与门禁** | **风险分层**：Tier-1 走标准 TDD + Reviewer 干净复跑；Tier-2 保留不可由候选削弱的独立负向断言 | **是** | 否（按 D4 精简化） | 否 | Tier-1 无需另建独立 Verifier Runner；Tier-2 须在进入安全包前落实 | **是**（Tier-2 独立断言可与 Tier-1 开发并行准备） | 否 | 否（各 WP 各自通过实跑测试验证） |
| **EQ-06 迟到/重复事件防护** | **简化**：单触发互斥 + `max_concurrent_tasks=1` + 活 Run 预检 + `exact_head_sha` 绑定 | 部分必要 | 自动接管脑裂已消除，但双触发仍需修 | 否 | **配置层极简修正**，可在 W1 前 1 次完成 | 观察优化可与 W1 并行 | 否 | 双触发根因已有 `THEB-46/47` 运行时实证，修正后在首个 W1 单顺带观察即可 |
| **EQ-07 卫生与可恢复性** | 保留脱敏扫描与禁强制清场；用 Git 小步提交替代共享可变 `checkpoint.json` 锁文件 | 核心保留，实现简化 | 共享文件锁已消除 | **是**（以 Git Commit + 脱敏检查替代 `suntory.checkpoint/v2` 锁写入） | 否（脱敏检查可复用于 PR 门禁） | **是** | 否 | `tmpfs` 与孤儿进程已由本轮只读 `df`/`ps` 实证 |

### 8.2 对 `OD-AUDIT-01` 至 `OD-AUDIT-06` 的新前提重评摘要

- **OD-AUDIT-01（旧 LOCKFIX 冻结与资产保全）**：仍必要且须前置决策；不预设 Owner 已批准关闭 `PR #45`，提供"保留未合并归档"与"关闭并摘取通用资产"两选项；`THEB-48` 维持不派发。
- **OD-AUDIT-02（最小 N7 Erratum 与 `H1` 晋升隔离）**：**核心重构项**——由"先证明全套 7 项 EQ 再替旧锁"精简为"签署最小 N7 Erratum 取消自动接管/本地锁 + 在 disposable ref 验证 **EQ-01/L3a 权限隔离**"，即可满足 W1 写入准入。
- **OD-AUDIT-03（`agy` 移出关键路径 + N5 风险分层）**：仍必要；修正为不把 `Sol` 永久排除出全部 Tier-2，先授权补齐 `omp-strict.yml` 防静默混路，Tier-1 先行，Tier-2 单独验证并尊重 `POLICY_BLOCKED` 合规路径。
- **OD-AUDIT-04（轻量回转 + 去重 + 1–2 个最小 Skill）**：吸收新前提——采用 `H1` 轻量自动回转、落地单触发互斥与 Coordinator `max_concurrent_tasks=1`，允许嵌入 1–2 个最小非阻塞 Role Skill，Squad 留作首个 W1 基线后的可选对照。
- **OD-AUDIT-05（本机 `tmpfs` 与孤儿进程有界清理 + 真实凭据隔离）**：仍必要；将"凭据物理隔离（不仅靠 `GH_CONFIG_DIR`）"明确列为 W1 写入前硬前置，`tmpfs`/进程清理按只读清单经授权分项执行，不改全局 Daemon GC。
- **OD-AUDIT-06（W0 历史账实核销）**：可与 W1 并行独立推进，不阻塞产品启动；保持不伪造 `THEB-35` PASS，先迁移活跃路由再归档 `THEB-28`。

### 8.3 最短可实施路径（明确区分"设计决策"与"实施步骤"，不预设已获授权）

> 以下 7 步为推荐执行顺序，**全部待 Owner 批准对应决策后方可启动**，当前不执行任何一步。

1. **步骤 1 — 旧路线冻结与证据保全**（前置决策：`OD-FINAL-01`）：Owner 显式确认暂停旧 LOCKFIX 编码路线（`THEB-48` 不启动），确定 `PR #45@d583a88d` 处置方式（保持未合并归档或关闭），保全 `THEB-38`/`PR #40`/`#43`/`THEB-47` deck v2 只读资产。
2. **步骤 2 — 最小权限与所有权治理**（前置决策：`OD-FINAL-02`、`OD-FINAL-05`，**W1 写入硬前置**）：
   - Owner 签署最小 N7 Erratum（正式取消默认自动跨 Agent 接管、本地 `flock` 锁、Lease 与共享可变 Checkpoint）；
   - 落地真实 Builder/Owner 凭据物理隔离（主机剥离 Owner Admin 凭据，改为非 Admin 独立机器账号/Fork 或受限 Builder GitHub App）与分层 Ruleset（分离 `bypass_actors` 作用域）；
   - 仅在 **disposable 测试分支**上完成 1 次负控+正控验证（证明 Builder 不可直推/自合 L3a/L1，Owner/Promoter 可核验 `exact_head_sha` 晋升）。
3. **步骤 3 — 最小回转修正**（前置决策：`OD-FINAL-04`）：经授权将 `Suntory Integrator` `max_concurrent_tasks` 调为 `1`；确立"单触发互斥"与"`--until-pr checks` 一次收割"约定；可选挂载 1–2 个极简非阻塞 `SKILL.md`（TDD + 交接边界）。
4. **步骤 4 — 现有工作包的 TDD 准备**（可与步骤 2–3 并行）：直接复用 §6 已从冻结基线与 `921d3ec1` 提取的 `THEB-40` 与 `THEB-42` 需求—测试映射，写入任务开工简报（无需新建重型文档平台）。
5. **步骤 5 — 风险分层的 Reviewer 资格**（前置决策：`OD-FINAL-03`）：正式将 Multica 内 `agy` 移出关键路径（保留 Direct Neon）；经授权为 `Suntory Sol Reviewer` 补齐 `omp-strict.yml` 并做 1 次最小正负核验确保 `modelFallback: false` 生效；Tier-1 合格即可放行常规包，Tier-2（`THEB-39/43/44/45`）继续 fail-closed 直至具备合规独立路线或由 Owner 独立终审。
6. **步骤 6 — 真实 W1 首批试点**：Owner 在 GH `#15` 一次性批量授权首批独立 Tier-1 工作包（建议 `THEB-40` + `THEB-42`，锚定 `921d3ec1` 谱系），在 `H1` 模式下验证完整 `TDD → PR/CI → 独立复审 → 回转修复 → Owner 授权晋升 L3a` 闭环。
7. **步骤 7 — 基于真实产出迭代（Owner 掌握全局止损权）**：收集真实运行观测指标（Accepted Increment、返工轮次、协调/执行比、局部阻塞原因、未知成本标注），由 Owner 决定是否扩展至 `THEB-41`、何时对照试用原生 Squad、如何推进 Tier-2 安全包以及整个实验的节奏与去留（**不设 48h 或 PR 数量自动终止规则**）。

---

## 9. ChatGPT vs Neon 已达成共识与剩余分歧

### 9.1 本轮新增达成的实质共识

1. **共同抛弃"自动跨 Agent 接管"旧假设**：接受 D1–D5，按"项目级容错、局部允许阻塞、正常自动回转"重塑 N7，取消 Round 2 拟议的独立 Authority Ledger 与两阶段 `run_uuid` 绑定。
2. **解耦编排与晋升（`H1`）**：日常回转自动化（D2）与正式晋升授权（Owner/可信主体）分离，支持对独立 W1 包批量授权。
3. **补齐 GitHub 与 OS 级权限隔离严谨性**：承认同 OS 用户下环境变量不是隔离边界、`bypass_actors` 须分层、`A2` 同样需实证凭据隔离、Merge API 不等于原子 CAS 或本地 `ff-only`。
4. **PR 评论与系统通知的诚实边界**：承认 Multica `0.14.0` 无原生 PR review comment 事件且取消 Agent `@mention` 不阻断系统失败评论，通过 `--until-pr checks` + `max_concurrent_tasks=1` + 活 Run 预检务实收敛。
5. **`cyber_policy` 审慎归因与合规边界**：确认 OMP 静默降级因果为 `VERIFIED_RUNTIME`，网关透传细节保留为 `NOT_VERIFIED`；撤回对整个 `Sol` 家族的永久 Tier-2 否定；严禁任何策略绕过，遇拦截停止记 `POLICY_BLOCKED`。
6. **原生能力务实分层**：放弃在 `poc.7` 前一刀切冻结，同意 1–2 个极简非阻塞 Skill 嵌入 W1，坚决拒绝 7 套 Skill/新 Project/Webhook Bridge。
7. **取消 48h 全局自动止损**：严格分离局部有界熔断（同根因 2 次失败即停）与 Owner 独享的项目级止损权。

### 9.2 仅存的 3 项轻微工程偏好差异（均无原则冲突，待 Owner 定夺）

| 差异点 | ChatGPT 倾向 | Neon 倾向 | 对工程交付的实际影响 |
|---|---|---|---|
| **1. `PR #45@d583a88d` 的最终处置** | 保留未合并或归档，保留 Track A/C 资产 | 若批准退役旧 LOCKFIX，建议直接关闭归档 `PR #45`（不追加独立 Reviewer Run），按需摘取通用脚本片段 | 极小：仅影响是否多消耗 1 次独立复审 Run 与 PR 列表整洁度 |
| **2. 原生 Squad 的切入时机** | 视为独立 ROI 决策，可评估对交接的改善 | 建议先用直接单 Agent 分配跑通**首个** W1 包（`THEB-40`）建立基线，再在第二个包（如 `THEB-41`）对照试用 Squad（避免叠加未验证的固定 `in_progress` handler 交互变量） | 控制实验变量，确保单次只引入一个变更 |
| **3. H1 隔离通道的具体载体（短期）** | 视实际仓库/主机条件选最小可验证隔离 | 优先在宿主机剥离 Owner Admin 凭据并改用**独立非 Admin 机器账号（或 Builder GitHub App）**；若 Owner 希望零新 App 注册，则用独立非 Admin 账号 + Fork 跨仓 PR（但仍须先剥离宿主机 Owner 凭据） | 决定步骤 2 的一次性一次性配置方式，两者均满足 `EQ-01` |

---

## 10. 最终 Owner Decision Register（供 Owner 逐项裁决）

> 所有决策均处于 **`PENDING_OWNER_DECISION`**，彼此松耦合，不打包强绑。

| 决策 ID | 映射原 ID | 待裁决事项与推荐选项 | 选项 A（推荐） | 选项 B（备选） | 生效前提与边界 |
|---|---|---|---|---|---|
| **OD-FINAL-01** | `OD-AUDIT-01` | 旧 LOCKFIX 路线与 `PR #45` 处置 | 冻结 `THEB-48` 不启动；关闭并归档 `PR #45@d583a88d`（不追加新 Run），保留 `THEB-47` deck v2 及 `THEB-38`/`#40`/`#43` 只读历史 | 冻结 `THEB-48`；保持 `PR #45` 打开未合并作为只读参考 | 不合并 `PR #45` 至 `dev`；不删任何历史分支/证据 |
| **OD-FINAL-02** | `OD-AUDIT-02` | 最小 N7 Erratum 与 `H1` 晋升权限模型 | 批准发布最小 N7 Erratum（正式取消自动接管、本地 `flock`、Lease、共享可变 Checkpoint 与独立账本）；采用 **`H1`（轻量自动编排 + Owner 授权晋升）**，并在 disposable ref 完成 `EQ-01`/L3a 权限隔离实测 | 暂不改 N7 合同，维持现状 `BLOCKED` | 任何 W1 写入释放前必须先通过 `EQ-01` 真实凭据隔离负控测试 |
| **OD-FINAL-03** | `OD-AUDIT-03` | `agy` 处置与 N5 风险分层资格 | 正式将 Multica 内 `agy` 移出产品关键路径（维持 `blocked`、不重试、不改二进制），保留 Direct Neon；授权给 `Sol Reviewer` 补齐 `omp-strict.yml` 并做 1 次正负对照；允许 Tier-1 先行，Tier-2 单独验证并遵守 `POLICY_BLOCKED` 合规路径 | 同左，但对 Tier-2 安全包暂由 Owner 人工独立终审以加速 W2 | 严禁自动 N5 waiver；严禁任何绕过 `cyber_policy` 的提示词/路由切换 |
| **OD-FINAL-04** | `OD-AUDIT-04` | 最小回转修正与轻量原生能力 | 授权将 `Suntory Integrator` `max_concurrent_tasks` 设为 `1`，落地单触发互斥 + `--until-pr checks` 一次收割；嵌入 **1–2 个极简非阻塞 Role Skill**（TDD + 交接边界）；Squad 留待首个 W1 基线跑通后再选 1 单对照 | 仅修正 `max_concurrent_tasks=1` 与单触发互斥，暂不创建任何 Skill/Squad | 严禁 Coordinator 自签 N5 `ACCEPT`；不建第 6 常驻 Agent / Webhook Bridge |
| **OD-FINAL-05** | `OD-AUDIT-05` | 宿主机凭据物理隔离与有界环境清理 | 制定并执行"宿主机剥离 Owner Admin 凭据 + Builder 仅持受限非 Admin 凭据"方案（W1 前置）；按只读清单经授权分项清理独立 `tmpfs` 与 5 个 `theb-9` 孤儿活进程；**不改全局 Daemon GC** | 仅先做凭据物理隔离，暂不清理 `tmpfs`/进程（W1 全程用根盘独立目录） | 严禁 `git reset --hard` 脏工作树；严禁仅靠同用户 `GH_CONFIG_DIR` 宣称隔离 |
| **OD-FINAL-06** | `OD-AUDIT-06` | W0 历史核销与首批 W1 批次授权 | 并行核销 `THEB-28/35/37`（不伪造 `THEB-35` PASS，迁出路由后再归档 `THEB-28`）；待步骤 2–5 完成后，一次性批量授权 `THEB-40` + `THEB-42`（锚定 `921d3ec1`）按 §6 TDD 启动 | 先仅批量授权单包 `THEB-40` 走通全闭环，再放行 `THEB-42` | 不设 48h 全局自动终止规则；局部同根因连败 2 次即停单上报 |

---

## 11. 证据索引、未验证项及残余风险

### 11.1 本轮直接核验的一手证据索引

| 证据类别 | 锚点 / 来源 | 证据级别 | 核心支撑内容 |
|---|---|---|---|
| **Owner 讨论与新前提** | `c558ad64c4fb44f76965485150f7b14f2360bee7` (`04_Owner_Discussion_and_Design_Premise.md`) | `VERIFIED_REMOTE` | D1–D5 Owner 原话与 ChatGPT 推导边界 |
| **Round 2 差分答辩** | `9433e49a6b39814d749ad7f43eff41c88d8f301a` (`00_Rebuttal_Round2.md`) | `VERIFIED_REMOTE` | Round 2 完整答辩、双触发与 `agy` 取证基线 |
| **冻结规划与 N7/N5 合同** | `84e06ad5cce7da3546ef87e1f64fccbf1e654ebe` (`05-governance-and-recovery-contracts.md`、`02-corrected-execution-dag.json`、`03-corrected-work-package-specifications.md`) | `VERIFIED_REMOTE` | 原 N7 §6 全部条款、W1–W3 谱系与 `THEB-40`/`THEB-42` 冻结验收条件 |
| **真实候选源码** | `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`（`taxonomy.js`、`identity.js`、`content-tree.js`、`legacy.js`、`publication-selftest.mjs`） | `VERIFIED_REMOTE` | §6 真实 RED 缺陷行级锚定（`taxonomy.js:3-6`、`identity.js:53`、`content-tree.js:92,170-173`、`legacy.js:2-14`） |
| **`THEB-47` 运行时 JSONL** | 会话 `01a23fe6-24bd-74be-aa23-22c26791e075` L64/L65、L247/L248 非敏感元数据 | `VERIFIED_RUNTIME` | `api=openai-responses`、`provider=magpie`、`responseId=resp_...`、0 token、`resolvedModelIsFallback=true` → `free-glm` |
| **Multica `0.14.0` 原生能力** | `multica version` (`0.14.0` `b4ea21496`)、`multica issue wakeup events`、`multica skill/squad/workflow --help` 及官方文档（`issue-wakeups`/`skills`/`squads`/`github-integration`） | `VERIFIED_LOCAL_READONLY` / `VERIFIED_REMOTE` | 确证 `--until-pr` 仅支持 `checks|merged|conflicts`、无原生 PR comment 事件、queued 合并去重、Skill 属软引导、Squad 内置 3 轮上限 |
| **外部官方文档** | GitHub Rulesets 官方文档；OpenAI Safety Checks (Cybersecurity) 与 Daybreak Trusted Access 文档 | `VERIFIED_REMOTE` | 修正 Ruleset bypass/approval/merge 语义与 `cyber_policy`/Daybreak 合规路径 |

### 11.2 明确未验证项清单（`NOT_VERIFIED`）

1. **宿主机与 GitHub 真实凭据物理隔离（`EQ-01`）**：尚未在 disposable ref 上实测非 Admin Builder 主体被拒直推/自合 L3a/L1，且尚未实测 Builder OS 进程无法触达 Owner 凭据。
2. **Magpie 网关对 `cyber_policy` 报错的线缆级透传细节**：缺少上游原始 HTTP 响应头与 Magpie 服务端日志。
3. **`Sol` 补齐 `omp-strict.yml` 后的正负行为及常规任务触发率**：未修改配置、未执行任何模型测试。
4. **Native Squad 与 `Suntory Engineering` 固定 `in_progress` handler 的交互兼容性**：未创建或分配任何 Squad。
5. **`H1` 下 `--until-pr checks` 唤醒与 `max_concurrent_tasks=1` 串行去重的真实端到端表现**：尚未在 W1 单上实测。
6. **Tier-2 安全包（`THEB-39/43/44/45`）合格独立自动化 Reviewer 路由**：尚未执行新的资格验证。

### 11.3 残余风险登记

- **R1（CI 后晚到 PR 评论遗漏窗口）**：在无原生 PR review comment 事件前，CI 结束后迟到的评论可能延迟至单次定时检查或晋升前核验才被发现（已通过晋升前强制 `gh api` 全量检查兜底，不会导致漏审合并）。
- **R2（共同故障域连带停滞）**：若多个独立 W1 包共享同一免费网关额度池或同一 `tmpfs` 分区，单个资源池耗尽仍可能同时阻塞多个包（已要求在状态上报中显式标注共同故障域，避免误判为单包故障）。
- **R3（Skill 软引导漂移）**：最小 Role Skill 不具备强制力，若 Agent 忽视规则再次尝试自审或重复 `@mention`，仍需依靠 Coordinator 活 Run 预检与晋升门禁做硬兜底。
- **R4（Owner 重派时的进程残留风险）**：若宿主机无法 100% 证明已失联旧执行者进程终止且未完成凭据物理隔离，重派必须保持 `BLOCKED`（以局部停顿换取零静默污染）。

### 11.4 零影响核验声明

本轮答辩严格在直接 Agent Session 的只读边界内完成，未通过 Multica 派发任务，未修改产品代码、冻结合同、现有 Issue/PR/Ruleset、OMP 配置或本地 Runtime，未触发任何新的 `agy` 或其他模型 Run。唯一写入仅为独立讨论分支 `review/neon-owner-premise-reconciliation-2026-12-04`（基于 `c558ad64c4fb44f76965485150f7b14f2360bee7`）下的本脱敏文档。

**最终状态：`OWNER_PREMISE_RECONCILIATION_REVIEW_READY`**  
**授权状态：`DISCUSSION_ONLY / NO_NEW_EXECUTION_AUTHORIZATION`**
