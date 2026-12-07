# 06 — 工作跟踪、状态收敛与 Progress Reporting

## 1. 一份逻辑工作包，多种视图

| 系统 | 权威字段 | 不应承担 |
| --- | --- | --- |
| Git 版本化合同 | SPEC/ATDD、适用 revision | 实时运行状态 |
| GitHub Issue | 业务 WP-ID、合同/CR/证据链接、正式处置 | 复制另一套规范性需求 |
| GitHub Projects | Issue 的组合管理视图、优先级/计划/报告 | 独立重复 backlog |
| GitHub PR/CI | 候选/merge/检查/实际产物 | 独立 QA 或 Owner 授权 |
| Multica | 承包者/Run/执行状态与异常 | 独立定义验收 |
| QA/Owner receipt | 独立验收、授权及残余风险处置 | 冒充实际合并 |

WP-ID 稳定。通常一 WP → 一正式 Issue、一 Project item 引用该 Issue、一已释放 Multica task、一或多个合同规定的 PR。Epic/Case Study/Incident/Research/TODO 是独立记录类型，不能自动分派为产品 WP；未释放 draft 无需运行 task。使用真实 Issue number、Project item ID、Multica task UUID、PR number、contract SHA 做映射；标题、分支名、PR 自动链接不能作为唯一身份。

## 2. 逻辑状态映射

| 逻辑状态 | GitHub Issue | GitHub Project | Multica（建议映射） | 触发条件 |
| --- | --- | --- | --- | --- |
| DRAFT/BACKLOG | Open | Backlog | 无 task 或 backlog | 起草 |
| READY | Open | Todo/Ready | todo，无无条件启动 | G0 contract+release ready |
| IN_PROGRESS | Open | In Progress | in_progress | 已合法分派，实际执行单独记录 |
| IN_REVIEW | Open | In Review | in_review | 候选证据可供独立 QA |
| BLOCKED/HOLD | Open | Blocked/标记 | blocked/现有等效状态 | 真实外部阻塞或授权 hold |
| ACCEPTED_PENDING_CLOSEOUT | Open | Closeout/标记 | 保留安全无启动的实际状态 | 已接受交付但必要收尾未完成 |
| DONE | Closed completed | Done | done | G5a 核验后合法提交终态转换，G5b 回读完成，最终 DoD |
| CANCELLED/SUPERSEDED | Closed not planned/相应原因 | Cancelled | closed 或等效 | 经授权终止，保留替代关系 |

上表是逻辑语义，不是必须新建八个原生状态；实际映射见章 11。状态字段有差异时记录明确 phase/disposition，而非发明字段或让 status 自动触发。若无法安全写状态，明确 pending reconciliation，不能伪造同步成功。

## 3. 收敛操作

由 GC 在发包、实质候选/验收/合并变化、依赖释放、terminal closeout 或恢复时处理受影响包。读回当前 Issue/Project/task/run/PR 与精确合同、Gates、authority；比较目标和实际状态，按已有权限仅补缺失转换；每个副作用记录对象 ID、预期旧状态、执行结果、actual readback 与证据。重复事件应收敛到相同目标，不重复启动；实际并发去重仍受串行所有权约束。部分同步失败保留已成功记录并安全重试缺失部分。G5a 验证允许关闭的业务/证据/安全条件（不预要求已经 Done），然后提交合法终态转换；G5b 读取实际终态并确认全部必要对象一致。若中途有 Issue 已关闭而 Project 或 Multica 未同步，保留真实状态及 pending reconciliation，不反复关闭/重开已正确对象或误触发新运行。依赖按合同指定 accepted-input 或完整 DoD 条件释放；依赖要求完整 DoD 时须先完成 G5b，不以未来下游 Run 作为上游关闭前置。

- 多 PR 工作包的 PR 用非关闭式关联直至实际 DoD；不能由任一合并自动关闭 Issue。终态关闭操作以 G5a 的已验证条件和适用授权为依据，G5b 回读后才确认完整 DoD。GitHub Projects 的 built-in automations 可由事件更新 Status，也可能在同步状态时改变 Issue。参见 [GitHub 官方说明](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-built-in-automations)。部署前核验已有规则，避免双向循环、自动 Done 或自动归档隐藏未完成工作。
- Multica 的 GitHub integration 文档说明读取关联 PR 与状态，不推送/评论/写 GitHub；不能假定它自动更新 GitHub Projects。若需要写入，核验授权的 GitHub API/CLI/连接能力；没有写能力则如实保留待收敛。
- 不以行政 Comment 当默认同步渠道，不假定 no-start、无 mention 或 status change 后一定无 run。历史意外启动见章 01；实际核验已配置 workflow、queue、wakeup、active run、timeline。出现未授权启动应停止冲突写入、记录并在合法权限内纠正，不重复启动。
- 当 Project/Issue、Multica、PR 有冲突：merged 但未 Done 先验全合同；Done 无必要 evidence 则标异常并纠正；failed Run 但成果已独立接受不重作；误关闭核验并修复；重复 item/task 按稳定身份和实际所有权收敛，保留历史；未接受/取消不能释放硬依赖。

建议 Project 视图：Roadmap、Backlog、Active Delivery、Review Queue、Blocked、Closeout、Completed、Engineering Debt。复用现有 Project，核验真实字段/选项/权限；不默认新建 Board 或自动化。

## 4. Progress Report

C 汇报真实里程碑：开工、可恢复 checkpoint/实质成果、提交 QA、真实阻塞、返工结论、terminal；不用每条内部指令/commit/Review Comment 通知 GC。长工作包的 liveness 优先用现有运行状态/真实 checkpoint，只有必要时按约定轻量心跳；不默认启用轮询/常驻报告 agent。

GC 项目报告（按 Owner 请求、约定 cadence、重大风险/决策或真实交付变化）：固定 snapshot 时刻/来源；已发包（报告范围内实际已释放 WP 总数，含已取消的历史释放）、已接受（含待收尾与已 Done 拆分）、尚未接受的已释放活跃/阻塞/待验收、已释放后取消/替代、未释放/held 分列；不得重复计数，未释放的取消另列。若采用排除取消的净交付分母，必须同时给出总释放数、取消数和口径；不能把已取消计成已交付，不能以 Agent 自报百分比代替需求证据；关键依赖路径和下一可交付成果；每个活跃/阻塞 WP 的 owner、actual run vs status、PR/head/base、CI/QA/merge、关键失败原因/下一动作、真正 Owner decision；风险/资源/配置变化与清理欠账、与上次相比的 delta。未知数据标 NOT_VERIFIED/last-known，不虚构 ETA。长篇日报不是生产任务。

## 5. Closeout receipt

WP-ID、Issue/Project/task/PR ID、contract revision、实际 accepted SHA/产物 digest、CI/QA/authority、最终 disposition、各系统状态与时间、实际依赖释放/接收方 Run readback、保留/归档资源和剩余欠账。报告本身不构成授权或派发。详细清理约束见章 07。
